// Makes a 3D tour smaller to download, usually to a third: shapes packed with Draco, pictures as WebP.
//
//   node scripts/pack-tour.mjs <tour.glb> <smaller.glb> [picture quality, default 84, or "lossless"]
//
// "lossless" keeps every point of the pictures as it is: about two thirds of the size of PNG.
// Run it last, on the finished .glb, and keep the unpacked file: packing twice loses quality.
// Node names, extras (start points, stops, floor maps) and materials stay as they are.
// Files that are packed already (KTX2 pictures, meshopt shapes) keep those parts.
// The viewer reads both, see makeLoader in client/src/pages/Tour/TourViewer.js.
// Nothing to install: the Draco encoder comes with three, sharp is used by the server.
/* global Buffer, URL, console, process -- Node.js script (eslint gives node globals only to server/ and shared/) */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

// Digits kept (in bits): a position on a plot of 60 m stays within 1 mm, a picture point within a quarter
const BITS = { POSITION: 16, TEXCOORD: 14, NORMAL: 10, COLOR: 8 };
const TRIANGLES = 4;
const COMPONENTS = {
  5120: { array: Int8Array, max: 127 },
  5121: { array: Uint8Array, max: 255 },
  5122: { array: Int16Array, max: 32767 },
  5123: { array: Uint16Array, max: 65535 },
  5125: { array: Uint32Array },
  5126: { array: Float32Array },
};
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

// three has the encoder as a plain script for the browser
function loadDraco() {
  const script = new URL(
    "../node_modules/three/examples/jsm/libs/draco/draco_encoder.js",
    import.meta.url,
  );
  const factory = new Function(`${readFileSync(script, "utf8")}; return DracoEncoderModule;`)();
  return new Promise((resolve) => {
    // Not awaited: this module is itself "thenable" and would be awaited for ever
    factory({ onModuleLoaded: (module) => resolve({ module }) });
  });
}

function readGlb(file) {
  const bytes = readFileSync(file);
  if (bytes.toString("latin1", 0, 4) !== "glTF") throw new Error(`${file} is not a .glb file`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength));
  const start = 20 + jsonLength + 8;
  const view = ({ byteOffset = 0, byteLength }) =>
    bytes.subarray(start + byteOffset, start + byteOffset + byteLength);
  return { json, view };
}

function writeGlb(file, json, parts) {
  const text = Buffer.from(JSON.stringify(json));
  const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
  const body = Buffer.concat(parts);
  const lengths = Buffer.alloc(28);
  lengths.write("glTF", 0, "latin1");
  lengths.writeUInt32LE(2, 4);
  lengths.writeUInt32LE(28 + head.length + body.length, 8);
  lengths.writeUInt32LE(head.length, 12);
  lengths.write("JSON", 16, "latin1");
  lengths.writeUInt32LE(body.length, 20);
  lengths.write("BIN\0", 24, "latin1");
  const out = Buffer.concat([lengths.subarray(0, 20), head, lengths.subarray(20, 28), body]);
  writeFileSync(file, out);
  return out.length;
}

// The numbers of one accessor, one after the other; whole numbers that stand for 0 to 1 become that
function readNumbers({ json, view }, index) {
  const {
    bufferView,
    byteOffset = 0,
    componentType,
    count,
    normalized,
    type,
  } = json.accessors[index];
  const size = SIZES[type];
  const { array: Numbers, max } = COMPONENTS[componentType];
  const source = json.bufferViews[bufferView];
  const bytes = view(source);
  const step = source.byteStride ?? size * Numbers.BYTES_PER_ELEMENT;
  const values = new Numbers(count * size);
  const target = new Uint8Array(values.buffer);
  const rowBytes = size * Numbers.BYTES_PER_ELEMENT;
  for (let row = 0; row < count; row++) {
    const from = byteOffset + row * step;
    target.set(bytes.subarray(from, from + rowBytes), row * rowBytes);
  }
  return normalized ? Float32Array.from(values, (value) => Math.max(value / max, -1)) : values;
}

const canPack = (primitive, { json }) =>
  (primitive.mode ?? TRIANGLES) === TRIANGLES &&
  !primitive.extensions?.KHR_draco_mesh_compression &&
  !primitive.targets &&
  [primitive.indices, ...Object.values(primitive.attributes)].every((index) => {
    const accessor = json.accessors[index];
    const source = accessor && json.bufferViews[accessor.bufferView];
    return accessor && !accessor.sparse && source && !source.extensions;
  });

// One shape -> its packed bytes. Changes the accessors: they now only describe the numbers.
function packShape(draco, glb, primitive) {
  const { json } = glb;
  const encoder = new draco.Encoder();
  const builder = new draco.MeshBuilder();
  const mesh = new draco.Mesh();
  const ids = {};
  for (const [name, index] of Object.entries(primitive.attributes)) {
    const accessor = json.accessors[index];
    const kind = name.replace(/_\d+$/, "");
    const type = { POSITION: "POSITION", NORMAL: "NORMAL", TEXCOORD: "TEX_COORD", COLOR: "COLOR" };
    const numbers = Float32Array.from(readNumbers(glb, index));
    ids[name] = builder.AddFloatAttributeToMesh(
      mesh,
      draco[type[kind] ?? "GENERIC"],
      accessor.count,
      SIZES[accessor.type],
      numbers,
    );
    if (BITS[kind]) encoder.SetAttributeQuantization(draco[type[kind]], BITS[kind]);
  }
  const corners = readNumbers(glb, primitive.indices);
  builder.AddFacesToMesh(mesh, corners.length / 3, Uint32Array.from(corners));
  encoder.SetSpeedOptions(3, 5); // smaller rather than quick to pack, still quick to open
  encoder.SetTrackEncodedProperties?.(true);
  const packed = new draco.DracoInt8Array();
  const length = encoder.EncodeMeshToDracoBuffer(mesh, packed);
  if (!length) throw new Error("Draco could not pack a shape");
  const bytes = Buffer.alloc(length);
  for (let i = 0; i < length; i++) bytes[i] = packed.GetValue(i);

  const points = encoder.GetNumberOfEncodedPoints?.();
  const faces = encoder.GetNumberOfEncodedFaces?.();
  for (const index of Object.values(primitive.attributes)) {
    const { type, min, max, name } = json.accessors[index];
    const count = points || json.accessors[index].count;
    json.accessors[index] = { name, componentType: 5126, count, type, min, max };
  }
  const { count } = json.accessors[primitive.indices];
  json.accessors[primitive.indices] = {
    componentType: 5125,
    count: faces ? faces * 3 : count,
    type: "SCALAR",
  };
  [packed, mesh, builder, encoder].forEach((object) => draco.destroy(object));
  return { bytes, ids };
}

// exact: also the colour under see-through points stays, or leaves would get dark rims
async function packPicture(bytes, quality) {
  const options =
    quality === "lossless"
      ? { lossless: true, exact: true, effort: 4 }
      : { quality: Number(quality), effort: 6, smartSubsample: true };
  return sharp(bytes).webp(options).toBuffer();
}

const [input, output, quality = "84"] = process.argv.slice(2);
if (!input || !output || fileURLToPath(import.meta.url) === output) {
  console.error(
    "node scripts/pack-tour.mjs <tour.glb> <smaller.glb> [picture quality or lossless]",
  );
  process.exit(1);
}

const { module: draco } = await loadDraco();
const glb = readGlb(input);
const { json, view } = glb;
const before = readFileSync(input).length;
const parts = [];
const views = [];
let end = 0;
// Adds bytes to the new file, gives back the number of their buffer view
function add(bytes, more = {}) {
  const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
  views.push({ buffer: 0, byteOffset: end, byteLength: bytes.length, ...more });
  parts.push(bytes, padding);
  end += bytes.length + padding.length;
  return views.length - 1;
}

const required = new Set(json.extensionsRequired);
const used = new Set(json.extensionsUsed);
const need = (name) => [required, used].forEach((list) => list.add(name));

// Shapes. An accessor that two shapes share is packed with each of them, so it is described twice.
const packedAccessors = new Set();
for (const { primitives } of json.meshes ?? []) {
  for (const primitive of primitives) {
    if (primitive.indices === undefined || !canPack(primitive, glb)) continue;
    const own = (index) => json.accessors.push({ ...json.accessors[index] }) - 1;
    primitive.indices = own(primitive.indices);
    for (const [name, index] of Object.entries(primitive.attributes)) {
      primitive.attributes[name] = own(index);
    }
    const { bytes, ids } = packShape(draco, glb, primitive);
    primitive.extensions = {
      ...primitive.extensions,
      KHR_draco_mesh_compression: { bufferView: add(bytes), attributes: ids },
    };
    [primitive.indices, ...Object.values(primitive.attributes)].forEach((index) =>
      packedAccessors.add(index),
    );
    need("KHR_draco_mesh_compression");
  }
}

// Pictures
const pictures = await Promise.all(
  (json.images ?? []).map(async (image) => {
    const source = json.bufferViews[image.bufferView];
    if (!source) return null;
    const bytes = view(source);
    if (!/^image\/(jpeg|png)$/.test(image.mimeType)) return bytes;
    const small = await packPicture(bytes, quality);
    if (small.length >= bytes.length) return bytes;
    image.mimeType = "image/webp";
    return small;
  }),
);
pictures.forEach((bytes, index) => {
  if (bytes) json.images[index].bufferView = add(bytes);
});
for (const texture of json.textures ?? []) {
  if (json.images[texture.source]?.mimeType !== "image/webp") continue;
  texture.extensions = { ...texture.extensions, EXT_texture_webp: { source: texture.source } };
  delete texture.source;
  need("EXT_texture_webp");
}

// Everything else moves over as it is; accessors that nothing uses any more go
const moved = new Map();
const inUse = new Set(packedAccessors);
for (const { primitives } of json.meshes ?? []) {
  for (const primitive of primitives) {
    [primitive.indices, ...Object.values(primitive.attributes)].forEach((i) => inUse.add(i));
    primitive.targets?.forEach((target) => Object.values(target).forEach((i) => inUse.add(i)));
  }
}
json.skins?.forEach((skin) => inUse.add(skin.inverseBindMatrices));
json.animations?.forEach(({ samplers }) =>
  samplers.forEach((sampler) => [sampler.input, sampler.output].forEach((i) => inUse.add(i))),
);
json.accessors = (json.accessors ?? []).map((accessor, index) => {
  if (!inUse.has(index)) return { componentType: 5126, count: 1, type: "SCALAR" };
  if (packedAccessors.has(index) || accessor.bufferView === undefined) return accessor;
  if (!moved.has(accessor.bufferView)) {
    const { byteOffset, byteLength, buffer, ...more } = json.bufferViews[accessor.bufferView];
    const packed = more.extensions?.EXT_meshopt_compression;
    if (packed) {
      const at = add(Buffer.from(view(packed)));
      const { byteOffset: from } = views.pop();
      more.extensions = {
        ...more.extensions,
        EXT_meshopt_compression: { ...packed, buffer: 0, byteOffset: from },
      };
      views.push({ buffer, byteOffset, byteLength, ...more });
      moved.set(accessor.bufferView, at);
    } else {
      moved.set(accessor.bufferView, add(view({ byteOffset, byteLength }), more));
    }
  }
  return { ...accessor, bufferView: moved.get(accessor.bufferView) };
});
if (packedAccessors.size && ![...inUse].some((index) => !packedAccessors.has(index))) {
  required.delete("KHR_mesh_quantization"); // packed numbers are whole again
  used.delete("KHR_mesh_quantization");
}
json.bufferViews = views;
json.buffers = [{ byteLength: end }];
json.extensionsUsed = [...used];
json.extensionsRequired = [...required];
if (!required.size) delete json.extensionsRequired;
if (!used.size) delete json.extensionsUsed;

const after = writeGlb(output, json, parts);
const megabytes = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
console.log(`${output}: ${megabytes(before)} -> ${megabytes(after)}`);
