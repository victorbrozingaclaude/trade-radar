// Trade Radar: guarda as páginas no aparelho para abrir sem internet. Versão d4e2acbe86
const CACHE = 'csr-d4e2acbe86';
const CORE = ["./","index.html","pt.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('csr-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// página: tenta a versão nova (até 3 s); sem internet ou lenta, abre a guardada (cada língua na sua gaveta: index.html × pt.html)
function pagina(req) {
  const key = /\/pt\.html$/.test(new URL(req.url).pathname) ? 'pt.html' : 'index.html';
  return caches.open(CACHE).then(c => new Promise(resolve => {
    let done = false;
    const fallback = () => c.match(key).then(r => r || (key === 'index.html' ? c.match('./') : null));
    const t = setTimeout(() => fallback().then(r => { if (r && !done) { done = true; resolve(r); } }), 3000);
    fetch(req).then(r => {
      if (r && r.ok && !r.redirected) c.put(key, r.clone());
      if (!done) { done = true; clearTimeout(t); resolve(r); }
    }).catch(() => fallback().then(r => { if (!done) { done = true; clearTimeout(t); resolve(r || Response.error()); } }));
  }));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fora do próprio site, só as fontes do Google são guardadas; preços, livros e listas vão direto à fonte
  const own = url.origin === location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
  if (req.mode === 'navigate' && own) { e.respondWith(pagina(req)); return; }
  if (own || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    }))));
  }
});
