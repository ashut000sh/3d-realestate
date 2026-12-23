// Starts the real API on a free port with its own, empty database, for the tests in this folder.
//   const api = await startTestApi("facts");   ...   after(() => api.stop());
//   const seller = await api.addUser(ROLES.SELLER);          -> { id, token }
//   const { status, body } = await api.call("GET", "/api/listings", { as: seller });
// agent: the User-Agent, a normal browser if left out (known bots are treated differently).
//
// The database is made for this run (aawas_test_facts_<process>) on the server of DATABASE_URL and
// dropped by stop(). The database in DATABASE_URL itself is never opened by the API or the tests.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import pg from "pg";

const SERVER_FOLDER = fileURLToPath(new URL("..", import.meta.url));

const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

export async function startTestApi(name) {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL (see server/.env.example)");
  const database = `aawas_test_${name}_${process.pid}`;
  const url = new URL(process.env.DATABASE_URL);
  const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${database}`);

  // config/env.js reads these when it is first imported, so set them before importing the app
  url.pathname = `/${database}`;
  process.env.DATABASE_URL = url.href;
  process.env.SMTP_HOST = ""; // a test never sends email
  execFileSync(process.execPath, ["db/migrate.js"], { cwd: SERVER_FOLDER, env: process.env });
  const { app } = await import("../src/app.js");
  const { signToken } = await import("../src/middleware/auth.js");
  const { closeDb } = await import("../src/config/db.js");

  const db = new pg.Client({ connectionString: url.href });
  await db.connect();
  const http = createServer(app);
  await new Promise((resolve) => http.listen(0, resolve));
  const base = `http://localhost:${http.address().port}`;

  let users = 0;
  return {
    db,
    base, // for pages that are not JSON

    async addUser(role) {
      users += 1;
      const { rows } = await db.query(
        `INSERT INTO users (full_name, email, password_hash, role, is_verified)
         VALUES ($1, $2, 'no login', $3, true) RETURNING id`,
        [`Test ${role} ${users}`, `${role}${users}@example.test`, role],
      );
      return { id: rows[0].id, token: signToken({ id: rows[0].id, role }) };
    },

    async call(method, path, { as, body, agent = BROWSER } = {}) {
      const res = await fetch(base + path, {
        method,
        headers: {
          "User-Agent": agent,
          ...(body && { "Content-Type": "application/json" }),
          ...(as && { Authorization: `Bearer ${as.token}` }),
        },
        body: body && JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    },

    async stop() {
      http.close();
      http.closeAllConnections();
      await Promise.all([db.end(), closeDb()]);
      await admin.query(`DROP DATABASE ${database}`);
      await admin.end();
    },
  };
}
