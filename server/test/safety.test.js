// What protects a server that strangers can open: limits on wrong tries, careful headers, and the
// website served from the same address as the API.
//   npm run test:server
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { ROLES } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "aawas-site-"));
fs.mkdirSync(path.join(folder, "assets"));
fs.writeFileSync(path.join(folder, "index.html"), "<title>Aawas</title>");
fs.writeFileSync(path.join(folder, "assets", "index-abc.js"), "1;");
process.env.SITE_DIR = folder;
process.env.TRUST_PROXY = "loopback";
process.env.HIDE_FROM_SEARCH = "yes";
process.env.DEMO_BUYER = "buyer1@example.test"; // the first buyer that addUser makes
process.env.DEMO_SELLER = "admin2@example.test"; // a wrong setting: this is an admin

let api;
before(async () => (api = await startTestApi("safety")));
after(async () => {
  await api.stop();
  fs.rmSync(folder, { recursive: true, force: true });
});

const from = (ip, method, url, body) =>
  fetch(api.base + url, {
    method,
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: body && JSON.stringify(body),
  });
const login = (ip, email) =>
  from(ip, "POST", "/api/auth/login", { email, password: "a wrong password" });

test("an account is closed for 15 minutes after 10 wrong passwords, from any address", async () => {
  for (let i = 0; i < 10; i++) {
    assert.equal((await login(`10.0.0.${i}`, "ram@example.com")).status, 401);
  }
  const res = await login("10.0.0.99", "RAM@example.com ");
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get("retry-after")) > 800);
  assert.match((await res.json()).error, /wait 15 minutes/);
  assert.equal((await login("10.0.0.99", "sita@example.com")).status, 401);
});

test("one address may be wrong 30 times, others go on", async () => {
  const tries = Array.from({ length: 31 }, (_, i) => login("10.1.1.1", `person${i}@example.com`));
  const codes = (await Promise.all(tries)).map((res) => res.status);
  assert.equal(codes.filter((code) => code === 401).length, 30);
  assert.equal(codes.filter((code) => code === 429).length, 1);
  // Made-up addresses in front of the real one do not help
  assert.equal((await login("9.9.9.9, 10.1.1.1", "new@example.com")).status, 429);
  assert.equal((await login("10.1.1.2", "new@example.com")).status, 401);
});

test("codes cannot be asked for without end", async () => {
  const ask = () =>
    from("10.2.2.2", "POST", "/api/auth/forgot-password", { email: "gita@example.com" });
  for (let i = 0; i < 8; i++) assert.equal((await ask()).status, 200);
  assert.equal((await ask()).status, 429);
});

test("changing the password: 10 wrong tries", async () => {
  const buyer = await api.addUser(ROLES.BUYER);
  const body = { currentPassword: "not this one", newPassword: "Another-one-1" };
  for (let i = 0; i < 10; i++) {
    const res = await api.call("POST", "/api/auth/change-password", { as: buyer, body });
    assert.notEqual(res.status, 429);
  }
  const res = await api.call("POST", "/api/auth/change-password", { as: buyer, body });
  assert.equal(res.status, 429);
});

test("careful headers on every answer", async () => {
  const { headers } = await fetch(`${api.base}/api/health`);
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(headers.get("x-powered-by"), null);
});

test("the website from the same address", async () => {
  for (const page of ["/", "/listings/7", "/search?q=patan"]) {
    const res = await fetch(api.base + page);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<title>Aawas/);
    assert.equal(res.headers.get("cache-control"), "no-cache");
  }
  const file = await fetch(`${api.base}/assets/index-abc.js`);
  assert.match(file.headers.get("cache-control"), /immutable/);
  // Missing files and unknown API paths are not the website
  for (const missing of [
    "/tours/none.glb",
    "/api/none",
    "/uploads/none",
    "/../server/.env",
    "/.env",
  ]) {
    assert.equal((await fetch(api.base + missing)).status, 404, missing);
  }
});

test("demo accounts: a buyer without a password, never an admin, and nobody can change them", async () => {
  const demo = (role) => api.call("POST", "/api/auth/demo-login", { body: { role } });
  await api.db.query(
    "INSERT INTO users (full_name, email, password_hash, role, is_verified) VALUES ('A', 'admin2@example.test', 'x', 'admin', true) ON CONFLICT DO NOTHING",
  );
  const { status, body } = await demo("buyer");
  assert.equal(status, 200);
  assert.equal(body.user.role, "buyer");
  assert.equal((await demo("seller")).status, 404);
  assert.equal((await demo("admin")).status, 400);
  const change = { as: { token: body.token }, body: { fullName: "Somebody else" } };
  assert.equal((await api.call("PATCH", "/api/auth/me", change)).status, 403);
});
