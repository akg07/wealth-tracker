// Lets the installed app open without internet. site.mjs fills in the four values below for every publish.
const BUILD = 1798816756022, VERSION = "87d73ead3cf3", START = "42639347659f880300f7463d2cb561269f3039f32b3a6def2a27d77446b677f2", FILES = ["_next/static/chunks/0bt_eotdxgdgi.js","_next/static/chunks/0cz1d0mv5g_q7.js","_next/static/chunks/0pq6sf07mptjy.css","_next/static/chunks/0qf2hvqkebrf_.js","_next/static/chunks/0umhljdr4dr2c.js","_next/static/chunks/0w2ifjbg67nx6.js","_next/static/chunks/0x487mlf8ato4.js","_next/static/chunks/0yqdxqiidp7wp.js","_next/static/chunks/1c2e-534ihgi1.css","_next/static/chunks/21leirs8wl3s7.css","_next/static/chunks/24zu3gca46fwd.js","_next/static/chunks/2cl6xc1w7bm3a.js","_next/static/chunks/2cl_0s2s5r68e.js","_next/static/chunks/3kd0gwfm-w7nu.js","_next/static/chunks/3o_cpzj50_0-4.js","_next/static/chunks/turbopack-01aid-c_i2a48.js","_next/static/media/apple-icon.0fsdqjdx7q9el.png","_next/static/media/favicon.1pw71niono4iz.ico","_next/static/media/pdf.worker.min.0gr_tv91ogbln.mjs","_next/static/zHi8EP8yEpqbEtptoS8lf/_buildManifest.js","_next/static/zHi8EP8yEpqbEtptoS8lf/_clientMiddlewareManifest.js","_next/static/zHi8EP8yEpqbEtptoS8lf/_ssgManifest.js","favicon.ico","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","logos/airtel.svg","logos/apple.svg","logos/blinkit.svg","logos/broadband.svg","logos/cult.svg","logos/dth.svg","logos/google.svg","logos/googleone.svg","logos/grocery.svg","logos/gym.svg","logos/health.svg","logos/icloud.svg","logos/jio.svg","logos/jiohotstar.svg","logos/microsoft.svg","logos/milk.svg","logos/netflix.svg","logos/newspaper.svg","logos/prime.svg","logos/recharge.svg","logos/sonyliv.svg","logos/spotify.svg","logos/swiggy.svg","logos/vi.svg","logos/youtube.svg","logos/zee5.svg","logos/zepto.svg","logos/zomato.svg","manifest.webmanifest"];
const PREFIX = "wt-app-", CACHE = PREFIX + VERSION, HOME = new URL("./", self.location).href;
const hashed = (url) => url.includes("/_next/static/"); // the name changes with the content, so a saved copy is never out of date

// Saves one complete version of the app, or nothing: a half-saved one would open as a blank page.
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(["", ...FILES].map(async (f) => {
      const url = new URL(f, HOME).href;
      const res = (hashed(url) && (await caches.match(url))) || (await fetch(url, { cache: hashed(url) ? "default" : "reload" }));
      if (!res.ok || res.redirected) throw new Error(`Couldn't save ${url}`);
      // Right after a publish GitHub may still hand out the old start page, which needs other files.
      if (!f && (await sha(await res.clone().arrayBuffer())) !== START) throw new Error("The start page is from another version");
      await cache.put(url, res);
    }));
  } catch (err) { await caches.delete(CACHE); throw err; } // the browser tries again on a later visit
})()));
const sha = async (data) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map((b) => b.toString(16).padStart(2, "0")).join("");

// Runs once no page uses the version before it. Other sites on the same address keep their own saved files.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))));

// The app asks how new this version is, and tells it to take over when someone taps Update now.
self.addEventListener("message", (e) => { if (e.data === "build") e.ports[0]?.postMessage(BUILD); if (e.data === "update") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const r = e.request, url = r.url.split(/[?#]/)[0];
  if (r.method !== "GET" || !url.startsWith(HOME)) return; // Google Sheet requests go straight out
  if (r.mode === "navigate") { if (url === HOME || url === HOME + "index.html") e.respondWith(open()); return; }
  if (url.startsWith(HOME + "howto/")) { e.respondWith(picture(r, url)); return; }
  e.respondWith(hashed(url) ? saved(url).then((hit) => hit || fetch(r)) : fetch(r).catch(async (err) => { const hit = await saved(url); if (hit) return hit; throw err; }));
});
const saved = async (url) => (await caches.open(CACHE)).match(url);
/** The pictures of the guide aren't saved in advance. Each one that has been looked at stays for offline, until the next version. */
async function picture(r, url) {
  const hit = await saved(url); if (hit) return hit;
  const res = await fetch(r); if (res.ok) await caches.open(CACHE).then((c) => c.put(url, res.clone())).catch(() => {});
  return res;
}

/** The newest start page when there is internet; the saved one without, or when the connection takes over 3 seconds.
    Just after a publish GitHub may still send the page before it, whose files are gone, so an older page is never used. */
async function open() {
  const copy = await saved(HOME);
  const fresh = fetch(HOME, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok || r.redirected) throw new Error("No start page");
    if (copy && Number((await r.clone().text()).match(/name="build" content="(\d+)"/)?.[1] ?? 0) < BUILD) throw new Error("An older start page");
    return r;
  });
  return copy ? Promise.race([fresh.catch(() => copy), new Promise((ok) => setTimeout(ok, 3000, copy))]) : fresh;
}
