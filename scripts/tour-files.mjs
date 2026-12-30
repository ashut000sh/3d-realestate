// The big files of the sample tours (3D models, 360° photos, film) are not in git. They wait in a release
// of the project on GitHub, packed in a few archives; scripts/tour-files.json lists them.
//
//   npm run tours:get      after a clone: downloads what is missing into client/public/tours
//   npm run tours:check    only says what is missing
//   node scripts/tour-files.mjs pack <folder> <release>
//                          after changing a file: writes the archives into the folder and the new list,
//                          and prints the command that publishes them (needs the GitHub CLI)
//
// Needs no login: the project is public. TOUR_FILES_URL downloads from another address.
/* global Buffer, URL, console, fetch, process -- Node.js script (eslint gives node globals only to server/ and shared/) */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const TOURS = fileURLToPath(new URL("../client/public/tours/", import.meta.url));
const LIST = fileURLToPath(new URL("tour-files.json", import.meta.url));
const REPOSITORY = "ashut000sh/3d-realestate";

// What belongs into which archive
const ARCHIVES = {
  "nepali-house.tar": [/^aawas-nepali-house.*\.(glb|mp4)$/],
  "nepali-house-360.tar": [/^nepali-house-360\/.*\.jpg$/],
  "farm-house.tar": [/^aawas-farm-house.*\.(glb|mp4)$/],
  "farm-house-360.tar": [/^farm-house-360\/.*\.jpg$/],
  "office-building.tar": [/^aawas-office-building.*\.glb$/],
  "office-360.tar": [/^office-360\/.*\.jpg$/],
  "eco-house.tar": [/^aawas-eco-house.*\.glb$/],
  "eco-house-360.tar": [/^eco-house-360\/.*\.jpg$/],
  "sarangkot-cottage.tar": [/^aawas-sarangkot-cottage.*\.glb$/],
  "sarangkot-cottage-360.tar": [/^sarangkot-cottage-360\/.*\.(jpg|webp)$/],
  "studio-flat.tar": [/^aawas-studio-flat.*\.glb$/],
  "studio-360.tar": [/^studio-360\/.*\.jpg$/],
};

const megabytes = (bytes) => `${Math.round(bytes / 1048576)} MB`;
const readList = () => JSON.parse(readFileSync(LIST, "utf8"));
const isThere = ({ name, size }) =>
  existsSync(path.join(TOURS, name)) && statSync(path.join(TOURS, name)).size === size;

async function sha256(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

// Which archives hold something that is not here (or is an older version)
const missing = () =>
  readList()
    .archives.map((archive) => ({ ...archive, gone: archive.files.filter((f) => !isThere(f)) }))
    .filter(({ gone }) => gone.length > 0);

async function download(url, file, size) {
  const answer = await fetch(url);
  if (answer.status === 404) throw new Error(`${url} is not published yet. Ask the team for it.`);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  let bytes = 0;
  let shown = 0;
  const count = new Transform({
    transform(chunk, _, done) {
      bytes += chunk.length;
      const part = Math.floor((bytes / size) * 10);
      if (part > shown) process.stdout.write(` ${(shown = part) * 10}%`);
      done(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(answer.body), count, createWriteStream(file));
  process.stdout.write("\n");
}

async function get() {
  const { release } = readList();
  const from =
    process.env.TOUR_FILES_URL ?? `https://github.com/${REPOSITORY}/releases/download/${release}`;
  const todo = missing();
  if (todo.length === 0) return console.log("All tour files are here.");
  for (const { name, size, sha256: expected, gone } of todo) {
    process.stdout.write(`${name}: ${gone.length} files to get, ${megabytes(size)}:`);
    const file = path.join(TOURS, name);
    try {
      await download(`${from}/${name}`, file, size);
      if ((await sha256(file)) !== expected) throw new Error(`${name} arrived damaged, try again`);
      execFileSync("tar", ["-xf", name], { cwd: TOURS, stdio: "inherit" });
    } finally {
      rmSync(file, { force: true });
    }
  }
  const left = missing();
  if (left.length) throw new Error(`Still missing: ${left.map(({ name }) => name).join(", ")}`);
  return console.log("All tour files are here.");
}

function check() {
  const todo = missing();
  if (todo.length === 0) return console.log("All tour files are here.");
  todo.forEach(({ name, gone }) =>
    console.log(`${name}: ${gone.length} missing, for example ${gone[0].name}`),
  );
  return console.log("Get them with: npm run tours:get");
}

// One file in a .tar archive. Written here and not by the tar program, because that adds the name of
// the computer account of whoever packs the files, and the archives are public.
function tarEntry(name, bytes, seconds) {
  const head = Buffer.alloc(512);
  const octal = (value, at, digits) => head.write(value.toString(8).padStart(digits, "0"), at);
  if (Buffer.byteLength(name) > 100) throw new Error(`${name}: the name is too long for a .tar`);
  head.write(name, 0);
  octal(0o644, 100, 7); // everybody may read it
  octal(0, 108, 7); // no owner
  octal(0, 116, 7); // no group
  octal(bytes.length, 124, 11);
  octal(seconds, 136, 11);
  head.write("        ", 148); // the sum below counts its own place as spaces
  head.write("0", 156); // an ordinary file
  head.write("ustar\u000000", 257);
  const sum = head.reduce((total, byte) => total + byte, 0);
  octal(sum, 148, 6);
  head[154] = 0;
  return [head, bytes, Buffer.alloc((512 - (bytes.length % 512)) % 512)];
}

async function pack(folder, release) {
  if (!folder || !release) throw new Error("pack needs a folder and the name of the new release");
  const out = path.resolve(folder);
  mkdirSync(out, { recursive: true });
  const all = readdirSync(TOURS, { recursive: true }).map((name) => name.replaceAll("\\", "/"));
  const archives = [];
  for (const [name, patterns] of Object.entries(ARCHIVES)) {
    const files = all.filter((file) => patterns.some((pattern) => pattern.test(file))).sort();
    if (files.length === 0) continue;
    const entries = files.flatMap((file) => {
      const from = path.join(TOURS, file);
      return tarEntry(file, readFileSync(from), Math.floor(statSync(from).mtimeMs / 1000));
    });
    const bytes = Buffer.concat([...entries, Buffer.alloc(1024)]);
    writeFileSync(path.join(out, name), bytes);
    archives.push({
      name,
      size: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      files: files.map((file) => ({ name: file, size: statSync(path.join(TOURS, file)).size })),
    });
    console.log(`${name}: ${files.length} files, ${megabytes(bytes.length)}`);
  }
  writeFileSync(LIST, Buffer.from(`${JSON.stringify({ release, archives }, null, 2)}\n`));
  const names = archives.map(({ name }) => `"${path.join(out, name)}"`).join(" ");
  console.log(
    `\nPublish them with:\ngh release create ${release} --repo ${REPOSITORY} ` +
      `--title "3D tour files" --notes "Files for npm run tours:get" ${names}`,
  );
}

const [what = "get", ...rest] = process.argv.slice(2);
const jobs = { get, check, pack };
try {
  if (!jobs[what]) throw new Error(`Unknown: ${what}. Use get, check or pack`);
  await jobs[what](...rest);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
