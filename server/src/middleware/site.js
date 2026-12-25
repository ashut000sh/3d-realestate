// Serves the built website from the same address as the API (SITE_DIR in server/.env).
// Not needed in development, where Vite serves the website on port 5173.
import path from "node:path";
import express from "express";

const DAY = 24 * 60 * 60 * 1000;
const API_PATHS = /^\/(api|uploads|share|socket\.io)(\/|$)/;

export function site(folder) {
  const root = path.resolve(folder);
  const files = express.static(root, {
    index: false,
    setHeaders(res, file) {
      const name = path.relative(root, file).replaceAll("\\", "/");
      // Vite puts a fingerprint in the names under assets/: such a file never changes
      if (name.startsWith("assets/"))
        res.set("Cache-Control", "public, max-age=31536000, immutable");
      else if (/^(tours|images|fonts)\//.test(name))
        res.set("Cache-Control", `public, max-age=${DAY / 1000}`);
      else res.set("Cache-Control", "no-cache");
    },
  });
  // Any other address is a page of the React app (/listings/7): it gets index.html.
  // A missing file (a name with a dot, such as tour.glb or .env) stays a 404.
  const page = (req, res, next) => {
    const isFile = req.path.split("/").at(-1).includes(".");
    const asksForPage = req.method === "GET" && !isFile && !API_PATHS.test(req.path);
    if (!asksForPage) return next();
    res.set("Cache-Control", "no-cache").sendFile(path.join(root, "index.html"));
  };
  return [files, page];
}
