/* Bump the version whenever the course or its assets change. */
const scope = self.registration.scope;
const prefix = "fullstop:" + new URL(scope).pathname + ":";
const assetVersion = prefix + "academy-20261130-voice4";
const version = prefix + "academy-20261202-original-paper-login";
const page = new URL("index.html", scope).href;
const releaseEntry = new URL("release-entry.js", scope).href;
const resources = [
  "index.html", "study.html", "exam.html", "release-entry.js", "style.css", "app.js", "course.js", "exam.js", "app.webmanifest",
  "lexicon.js", "voice-index.js", "voice-player.js", "grammar-bank.js", "grammar-ui.js",
  "cet-resources.js", "hubei-papers.js", "expanded-papers.js",
  "academy.js", "academy.css", "words.js", "word-audio.js", "words-ui.js", "words.css",
  "patterns.js", "patterns-ui.js", "patterns.css", "papers.js", "papers-ui.js", "papers.css", "writing.js", "offline-practice.js", "boot.js",
  "punctuation.webp", "icon-192.png", "icon-512.png",
  ...Array.from({ length: 7 }, (_, index) => "audio/day-" + (index + 1) + ".mp3")
].map(path => new URL(path, scope).href);
const included = new Set(resources);
// This release changes only these files. Reuse the previous complete asset cache
// for unchanged audio, vocabulary and exercises, and populate it on fresh installs.
const changed = new Set(["index.html", "study.html", "exam.html", "release-entry.js", "academy.css", "academy.js", "papers-ui.js"]
  .map(path => new URL(path, scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const assets = await caches.open(assetVersion);
    const cachedUrls = new Set((await assets.keys()).map(request => request.url));
    const missing = resources.filter(url => !changed.has(url) && !cachedUrls.has(url));
    if (missing.length) await assets.addAll(missing.map(url => new Request(url, { cache: "reload" })));
    const shell = await caches.open(version);
    await shell.addAll(Array.from(changed, url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== version && name !== assetVersion)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function readAudioRange(cached, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const audio = await cached.arrayBuffer();
  const start = match[1] ? Number(match[1]) : Math.max(0, audio.byteLength - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), audio.byteLength - 1) : audio.byteLength - 1;
  if (start > end || start >= audio.byteLength) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + audio.byteLength } });
  }
  return new Response(audio.slice(start, end + 1), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Type": "audio/mpeg",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + audio.byteLength
    }
  });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const location = new URL(request.url);
  location.search = "";
  location.hash = "";
  const key = location.href === scope ? page : location.href;
  if (!included.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(changed.has(key) ? version : assetVersion);
    if (key === releaseEntry) {
      // The fixed learning link must see a newly enabled login on its next visit,
      // even if the installed worker and the rest of the course did not change.
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2400);
      try {
        const response = await fetch(releaseEntry, {cache:"no-cache", signal:controller.signal});
        if (response.ok && /(?:java|ecma)script/i.test(response.headers.get("Content-Type") || "")) {
          // Wait for the small response body as well as its headers before replacing the offline copy.
          await response.clone().arrayBuffer();
          await cache.put(key, response.clone()).catch(() => {});
          return response;
        }
      } catch {} finally { clearTimeout(timeout); }
    }
    const cached = await cache.match(key);
    if (!cached) return fetch(request);
    const range = request.headers.get("Range");
    return range && location.pathname.endsWith(".mp3") ? readAudioRange(cached, range) : cached;
  })());
});
