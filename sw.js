// Rede primeiro (para receber atualizações), cópia guardada quando não há sinal.
const CACHE = 'listando-v5', ARQ = ['./', 'index.html', 'style.css', 'nunito.woff2', 'aparencia.js', 'logica.js', 'gatos.js', 'app.js', 'gatos/lottie.min.js', 'gatos/preto.json', 'gatos/branco.json', 'gatos/andando.json', 'gatos/patas.json', 'gatos/abraco.json', 'gatos/miado.json', 'nuvem.js', 'firebase/firebase-app.js', 'firebase/firebase-auth.js', 'firebase/firebase-firestore.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('list') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(e.request, c))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
