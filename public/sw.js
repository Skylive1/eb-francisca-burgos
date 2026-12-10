// Cache only the public shell and fingerprinted static files. Never store API or authenticated responses.
const CACHE_NAME='francisca-elena-v2';
self.addEventListener('install',event=>event.waitUntil(
 caches.open(CACHE_NAME).then(c=>c.addAll(['/','/manifest.json','/favicon.ico','/logo192.png'])).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('francisca-elena-v')&&n!==CACHE_NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||req.headers.has('authorization')||url.search)return;
 const navigation=req.mode==='navigate'&&!/^\/(api|rest|auth|storage|functions)(\/|$)/.test(url.pathname);
 if(!navigation&&!url.pathname.startsWith('/assets/')&&!['/manifest.json','/favicon.ico','/logo192.png'].includes(url.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const key=navigation?'/':req;
  if(!navigation){const hit=await cache.match(key);if(hit)return hit}
  try{
   const response=await fetch(req);
   if(response.ok&&response.type==='basic'&&(!navigation||url.pathname==='/')&&!/private|no-store/i.test(response.headers.get('cache-control')||'')){
    try{await cache.put(key,response.clone())}catch{/* A full cache must not interrupt navigation. */}
   }
   return response;
  }catch{return (await cache.match(key))||Response.error()}
 })());
});