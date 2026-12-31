// The website's helper in the browser (registered by src/utils/installApp.js, not while developing).
//   /assets/* and the font files   have a new name in every version: kept, so the site opens faster
//   pages                          always from the network; without a connection offline.html
// Nothing else is kept: homes, prices and messages are always fresh, and the 3D files are too big.
const STORE = "aawas-1";
const OFFLINE = "/offline.html";
const MOST = 160; // files; a new version of the site brings about 60

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STORE)
      .then((store) => store.add(OFFLINE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== STORE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function keep(request) {
  const store = await caches.open(STORE);
  const known = await store.match(request);
  if (known) return known;
  const answer = await fetch(request);
  // A server that answers every wrong address with the start page must not end up in here
  if (answer.ok && !(answer.headers.get("content-type") ?? "").includes("text/html")) {
    await store.put(request, answer.clone());
    const all = await store.keys();
    const old = all.filter(({ url }) => !url.endsWith(OFFLINE)).slice(0, all.length - MOST);
    if (all.length > MOST) await Promise.all(old.map((entry) => store.delete(entry)));
  }
  return answer;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    return;
  }
  const url = new URL(request.url);
  const ours = url.origin === self.location.origin && url.pathname.startsWith("/assets/");
  if (ours || url.origin === "https://fonts.gstatic.com") event.respondWith(keep(request));
});
