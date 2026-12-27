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
 let stored=await caches.match(key,{cacheName:entry.name})
 if(!stored&&entry.kind==='walk'&&entry.slices&&key.startsWith(base.href+'campus/assets/')){
  const file=key.slice(base.href.length),part=entry.slices[file]
  if(!Array.isArray(part))return
  const [path,start,len,h]=part
  if(!/^campus\/assets\/(?:front[AB]|cloth)-[a-f0-9]{12}\.bin$/.test(path)||!Number.isSafeInteger(start)||!Number.isSafeInteger(len)||start<0||len<1||!/^[a-f0-9]{64}$/.test(h))return
  const owner=await caches.match(new URL(path,base).href,{cacheName:entry.name})
  if(!owner||owner.status!==200||!owner.headers.has('x-jl-checked'))return
  const data=await owner.blob()
  if(start+len>data.size)return
  const type=file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':'application/octet-stream'
  stored=new Response(data.slice(start,start+len,type),{headers:{'Content-Type':type,'Content-Length':String(len),'X-JL-Checked':h,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }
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
 e.respondWith(fileFromPack(key,req.headers.get('range')).catch(()=>undefined).then(async found=>{
  if(found)return found
  if(req.mode!=='navigate'||!/^court\/(?:index|east|west)\.html$/.test(name))return fetch(req)
  // Wi-Fi 仍连着但互联网断开时，navigator.onLine 也可能为真。无需先发探测请求。
  try{
   const result=await fetch(req)
   if(result.status<500)return result
  }catch{}
  const back=await fileFromPack(new URL('index.html',base).href)
  if(back)return Response.redirect(new URL('?need=court#pocket',base).href,302)
  return Response.error()
 }))
})
