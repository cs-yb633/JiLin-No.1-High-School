/* 随身版只读取经用户点选并校验完的一套静态校园。照片、导出的合影及带参数的原始 URL 不入缓存。 */
'use strict'
const base=new URL(self.registration.scope),meta='jl1-pocket-v1-index',slot=new URL('_pocket_current_',base).href
const selected=/^jl1-pocket-v1-b[0-9a-f]{20}$/
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
async function fileFromPack(key,range){
 const state=await caches.match(slot,{cacheName:meta})
 if(!state)return
 const entry=await state.json()
 if(!selected.test(entry.name))return
 const stored=await caches.match(key,{cacheName:entry.name})
 if(!stored||stored.status!==200||!stored.headers.has('x-jl-checked'))return
 if(!range)return stored
 const part=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!part||!(part[1]||part[2]))return
 const blob=await stored.blob(),n=blob.size
 const start=part[1]?Number(part[1]):Math.max(0,n-Number(part[2]))
 const end=!part[1]||!part[2]?n-1:Math.min(n-1,Number(part[2]))
 if(start>end||start>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 const headers=new Headers(stored.headers)
 headers.set('Content-Range','bytes '+start+'-'+end+'/'+n)
 headers.set('Content-Length',String(end-start+1))
 return new Response(blob.slice(start,end+1),{status:206,headers})
}
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||req.headers.get('x-jl-load')==='verify')return
 const u=new URL(req.url)
 if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return
 let name=u.pathname.slice(base.pathname.length)
 if(!name||name.endsWith('/'))name+='index.html'
 if(!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name)||name.includes('..')||['pocket-index.json','pocket-sw.js'].includes(name))return
 const key=new URL(name,base).href
 e.respondWith(fileFromPack(key,req.headers.get('range')).catch(()=>undefined).then(found=>found||fetch(req)))
})
