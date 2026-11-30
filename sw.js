/* El meu matí — service worker de l'app instal·lable.
   Sempre demana primer a la xarxa (el contingut canvia cada matí) i, si no n'hi ha o triga massa,
   serveix la darrera còpia desada. Els dies es desen tal com arriben: xifrats. */
const VERSIO = "bf04ec549555";
const CLOSCA = `emm-closca-${VERSIO}`;
const DIES = "emm-dies";
const FITXERS = ["./", "config.json", "assets/bg/dietista.svg", "assets/bg/entrenador.svg", "assets/bg/mercats.svg", "assets/bg/noticies.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "manifest.webmanifest", "marked.min.js"];
const ESPERA_MS = 6000;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CLOSCA).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("emm-closca-") && k !== CLOSCA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function xarxaPrimer(req, nom) {
  const mem = await caches.open(nom);
  const desada = () => mem.match(req, { ignoreSearch: true });
  const xarxa = fetch(req).then((r) => {
    if (r.ok) mem.put(req, r.clone());
    return r;
  });
  try {
    return await Promise.race([
      xarxa,
      new Promise((_, rebutja) => setTimeout(() => rebutja(new Error("massa lent")), ESPERA_MS)),
    ]);
  } catch {
    const copia = await desada();
    if (copia) return copia;
    try { return await xarxa; } catch { return Response.error(); }
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(xarxaPrimer(req, url.pathname.includes("/dies/") ? DIES : CLOSCA));
});
