// Vocabulary 1.36: code cache only. Dictionary data lives in localStorage + IndexedDB.
const APP_CACHE='vocabulary-industrial-v136';
const CACHE_PREFIX='vocabulary-industrial-';
const PRECACHE=['./index.html','./manifest.webmanifest','./icon-192-v128.png','./icon-512-v128.png'];
const appURL=rel=>new URL(rel,self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(APP_CACHE);
  for(const path of PRECACHE){
    const request=new Request(appURL(path),{cache:'reload'});
    const response=await fetch(request);
    if(!response.ok)throw new Error('Cannot pre-cache '+path);
    await cache.put(appURL(path),response);
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(n=>n.startsWith(CACHE_PREFIX)&&n!==APP_CACHE).map(n=>caches.delete(n)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  // Always check latest published version; never cache the update manifest.
  if(url.pathname.endsWith('/version.json')){
    event.respondWith(fetch(event.request,{cache:'no-store'}));return;
  }
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(APP_CACHE);
      try{
        const response=await fetch(event.request,{cache:'no-store'});
        if(response.ok){event.waitUntil(cache.put(appURL('./index.html'),response.clone()));return response}
      }catch(e){}
      return (await cache.match(appURL('./index.html')))||Response.error();
    })());return;
  }
  // App icons, manifest and script use the new cache only. Runtime network for other requests.
  if(PRECACHE.some(path=>url.pathname===new URL(path,self.registration.scope).pathname)){
    event.respondWith((async()=>{
      const cached=await caches.match(event.request,{cacheName:APP_CACHE,ignoreSearch:true});
      return cached||(await fetch(event.request));
    })());
  }
});
