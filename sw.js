const cacheName='wordtide-v4.1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['/','/manifest.webmanifest','/192.png','/512.png'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(list=>Promise.all(list.filter(k=>k.startsWith('wordtide-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const u=new URL(e.request.url)
if(e.request.method!=='GET'||u.origin!==location.origin||!['/','/manifest.webmanifest','/192.png','/512.png'].includes(u.pathname))return
e.respondWith((async()=>{let c=await caches.open(cacheName)
try{let r=await fetch(e.request);if(r.ok)await c.put(u.pathname,r.clone());return r}catch{return await c.match(u.pathname)||Response.error()}})())})
