/* À chaque mise à jour, V change. La nouvelle version n'est activée que si TOUS les fichiers principaux portent ce même
   numéro : jamais de mélange entre anciens et nouveaux fichiers (sinon : textes sans style, clics sans effet). */
const V='biblio-v13';
const COEUR=['index.html','style.css','data.js','memoire.js','app.js'];
const AUTRES=['bandeau.jpg','manifest.json','zxing.min.js','fonts/cormorant-garamond-latin-500-normal.woff2','fonts/cormorant-garamond-latin-600-normal.woff2','fonts/cormorant-garamond-latin-700-normal.woff2','fonts/cormorant-garamond-latin-500-italic.woff2','fonts/eb-garamond-latin-400-normal.woff2','fonts/eb-garamond-latin-600-normal.woff2','fonts/eb-garamond-latin-400-italic.woff2','icon-32.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(V);
  for(const f of COEUR){
    const r=await fetch(f+'?v='+V+'&t='+Date.now(),{cache:'reload'});
    if(!r.ok||!(await r.clone().text()).includes(V))throw new Error('version incomplète : '+f); /* nouvel essai à la prochaine ouverture */
    await c.put(f,r);
  }
  await c.addAll(AUTRES.map(f=>new Request(f,{cache:'no-cache'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(V),nom=e.request.mode==='navigate'?'index.html':e.request;
    if(u.pathname.endsWith('/config.js')){ /* réglages : toujours la dernière version, sinon la copie */
      try{const r=await fetch(new Request(e.request.url,{cache:'no-cache'}));if(r.ok)c.put('config.js',r.clone());return r}catch(x){return await c.match('config.js')||Response.error()}
    }
    return await c.match(nom,{ignoreSearch:true})||fetch(e.request);
  })());
});
