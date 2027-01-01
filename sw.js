const V='biblio-v12',FICHIERS=['./','index.html','bandeau.jpg','style.css','config.js','data.js','app.js','memoire.js','manifest.json','zxing.min.js','fonts/cormorant-garamond-latin-500-normal.woff2','fonts/cormorant-garamond-latin-600-normal.woff2','fonts/cormorant-garamond-latin-700-normal.woff2','fonts/cormorant-garamond-latin-500-italic.woff2','fonts/eb-garamond-latin-400-normal.woff2','fonts/eb-garamond-latin-600-normal.woff2','fonts/eb-garamond-latin-400-italic.woff2','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  /* toujours demander la dernière version au serveur (pas le cache du navigateur) */
  const req=e.request.mode==='navigate'?e.request:new Request(e.request.url,{cache:'no-cache'});
  e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
