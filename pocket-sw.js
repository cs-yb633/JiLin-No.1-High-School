/* 随身版只读取经用户点选并校验完的一套静态校园。照片、导出的合影及带参数的原始 URL 不入缓存。 */
'use strict'
const base=new URL(self.registration.scope),meta='jl1-pocket-v1-index',slot=new URL('_pocket_current_',base).href
const selected=/^jl1-pocket-v1-b[0-9a-f]{20}$/
const before=new URL('_pocket_before_',base).href,swap=new URL('_pocket_swap_',base).href
const intent=new URL('_pocket_target_',base).href
const immutable=url=>url.startsWith(base.href)&&/^campus\/(?:assets|run|roll|addons)\/[a-zA-Z0-9_-]+-([0-9a-f]{12})\.(?:js|css|bin|png|webp|jpg)$/.exec(url.slice(base.href.length))?.[1]
const record=async key=>(await caches.match(key,{cacheName:meta}))?.json()
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>{
 e.waitUntil(self.clients.claim())
 // 旧版主页开始更新后才接管时，可能已有新文件在暂存包中。
 e.waitUntil(rescue().catch(()=>{}))
})
async function lookup(key,entry){
 let stored=await caches.match(key,{cacheName:entry.name})
 if(!stored&&entry.kind==='walk'&&entry.slices&&key.startsWith(base.href+'campus/assets/')){
  const file=key.slice(base.href.length),part=entry.slices[file]
  if(!Array.isArray(part))return
  const [path,start,len,h]=part
  if(!/^campus\/assets\/(?:front[AB]|cloth)-[a-f0-9]{12}\.bin$/.test(path)||!Number.isSafeInteger(start)||!Number.isSafeInteger(len)||start<0||len<1||!/^[a-f0-9]{64}$/.test(h))return
  const owner=await caches.match(new URL(path,base).href,{cacheName:entry.name})
  if(!owner||owner.status!==200||!owner.headers.get('x-jl-checked')?.startsWith(immutable(new URL(path,base).href)))return
  const data=await owner.blob()
  if(start+len>data.size)return
  const type=file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':'application/octet-stream'
  stored=new Response(data.slice(start,start+len,type),{headers:{'Content-Type':type,'Content-Length':String(len),'X-JL-Checked':h,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }
 return stored
}
async function fileFromPack(key,range){
 const entry=await record(slot)
 if(!selected.test(entry?.name))return
 if(legacyName&&legacyName!==entry.name)clearSession()
 const fingerprint=immutable(key)
 let stored=await lookup(key,entry)
 // 页面、主页脚本和所有非指纹 URL 永远只读当前包。切片和范围请求同样可由上一版提供。
 if(!stored&&fingerprint){
  // 正好在读 slot 和取文件之间发生过切换时，兼容新旧包共用的资源。
  const live=await record(slot)
  if(!selected.test(live?.name))return
  if(live.name!==entry.name)stored=await lookup(key,live)
  const changing=!stored&&await record(swap)
  if(changing?.target===live.name&&selected.test(changing.old?.name))stored=await lookup(key,changing.old)
  if(!stored){
   const old=await record(before)
   if(selected.test(old?.name))stored=await lookup(key,{name:meta,kind:old.kind,slices:old.slices})
  }
 }
 const hash=stored?.headers.get('x-jl-checked')
 if(stored?.status!==200||!hash||fingerprint&&(!/^[a-f0-9]{64}$/.test(hash)||!hash.startsWith(fingerprint)))return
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
// 37 版主页已经载入时无法替换它的删除逻辑。它先复用本机文件，再发起带 verify 的
// 变更请求。只在已有校园页的旧版升级中，按同名异指纹把对应原件转存到原索引。
// waitUntil 不拦截校验请求，不探测网络，也不复制一整座校园。
let session,release,legacyName
function clearSession(){
 clearTimeout(release)
 session=legacyName=null
}
const stem=url=>url.replace(/-[0-9a-f]{12}(?=\.[a-z]+$)/,'')
async function legacy(){
 const flag=await caches.match(intent,{cacheName:meta})
 if(!flag)return
 if(flag.headers.has('x-jl-bridge'))return false
 const entry=await record(slot)
 if(!selected.test(entry?.name))return
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 if(!tabs.some(c=>[base.pathname+'campus/',base.pathname+'campus/index.html'].includes(new URL(c.url).pathname)))return false
 const cards=await caches.open(meta),old=await caches.open(entry.name)
 const files=new Map()
 for(const {url}of await old.keys())if(immutable(url))files.set(stem(url),url)
 return {cards,old,files,entry,size:0,tail:Promise.resolve()}
}
async function rescue(key){
 const work=session??=legacy()
 const state=await work
 if(session!==work)return
 clearTimeout(release)
 release=setTimeout(clearSession,30000)
 if(!state){if(state===undefined)clearSession();return}
 const {files,entry,old,cards}=state
 legacyName=entry.name
 if(!key){
  for(const name of await caches.keys())if(selected.test(name)&&name!==entry.name){
   for(const {url}of await (await caches.open(name)).keys())if(immutable(url))await rescue(url)
  }
  return
 }
 const url=files.get(stem(key))
 if(!url||url===key)return
 files.delete(stem(key))
 state.tail=state.tail.then(async()=>{
  const held=await old.match(url),h=held?.headers.get('x-jl-checked'),n=Number(held?.headers.get('content-length'))
  if(held?.status!==200||!/^[a-f0-9]{64}$/.test(h)||!h.startsWith(immutable(url))||!Number.isSafeInteger(n)||n<1||state.size+n>20*1024*1024)return
  if(!state.size){
   const prev=await record(before)
   if(prev?.name!==entry.name){
    for(const {url}of await cards.keys())if(immutable(url))await cards.delete(url)
    await cards.put(before,new Response(JSON.stringify({name:entry.name,kind:entry.kind,slices:entry.slices})))
   }
  }
  state.size+=n
  if((await cards.match(url))?.headers.get('x-jl-checked')!==h)await cards.put(url,held)
 }).catch(()=>{})
 return state.tail
}

const oldEntries50={"index.html":["1e104586fe839219157e5388323f655ef723f11f36363ebe07bad84ec243029a","32060435d5d624102fc2f54af4ad39e34cbdfa855617e1f2dee02132beae2678","f06fb6b070d2b067978852dbdc7b32a2e5cd0b4c85f155fba5a6def182f2188a","f8063b7d3990f866312d4203d87acfc5fcf9d4cad6bd92fbc97e7d57b2d19b9a","fb02f6083064e6b6189f933e3b306da5f1534dbab8063974a2f2d2d78dd70023","fe85df95cb9f33fc690a745e1b30fe5015918f7f9d5c5844a85cf8de47cd2801"],"pixel/index.html":["16e89c14c5812e23145a57b799a4582c8b0c847bfbd37f2b6d43234343e6f968","739322bc5b8cb24b47bbc76aefbd4e865007be764414dc3b58f1aa2d9f0e4c9e","88fadfe8828ac48a8620582cbd2a678cb657155a7bfa01217020a4543bd4f0ad","d9ee424a8094d5b72e0f92355de7e43f4072aee123b414bfb8266255f3a41a62"],"campus/index.html":["6054cc2f6f86ab73bc040d7fca81fc108537e6bd1ff70370ea3bdd8173a3feaf","773138fd988804f4e6cc2bf6b34720781171aa5b4eaeb2728d798cee4952ba50","87be09c1ff6614d57232a6bd66ee202e46ac76db23f8b999a2b64e5b66fc98bd","9c0b7586564ccc25c9c1f2ed7a860e90f81386c3a0299ec2b49b977af8b7c58e","e5532e7034ea380a0ce9da25cd2bf898e891505e7873cdc62510648439246436","ee956520a3cce27decef54e2b790a5b81f03bffa929b92448bbfabdfb1f8bf21"],"court/index.html":["059a92a331d6499e644fc5acb606f5b26fced53e9bd6b8fa8613eb09cf4e3141","551c243ca7fc41e7c3a7cc6eab3b41eb2e00c2f63ff530645e8e5fc9df04b98b","c026d82c4baf6c3c964c02a1d0ec1e9d426607614b722203756b6b8ad3c5f198"],"court/east.html":["51b03566d376852d6601164d306d8a079404a324ee4b8f650ad6576ade14d99c","667b738c0e93900325c4c8d535e26dceaf42a1bfdfbb8c871b2ac6b5e861ad8b","93e19923f81eb348ea2b4ad8111008ba31393310131ae632cf0637031b23c889"],"court/west.html":["4f149c56efdeff1e840a0f2dbcf22355c7717bd9b4efbef07ab36732d51b444d","7c5352c4eb97d3ad9a8b5841d9f53a1f86e4fa3b3ac13e887633f949dd28adb5","db95d4daa1d60b616a077e15ec5ed2b4d0619bf84de86e8d4ecb34682c976340"]}
async function onlineEntry42(name){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),name.startsWith('court/')?20000:10500)
 try{
  const page=await fetch(new URL(name,base).href,{mode:'same-origin',credentials:'omit',redirect:'error',
   cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal})
  if(page.status!==200||!/^text\/html(?:\s*;|$)/i.test(page.headers.get('content-type')||''))return
  // 读完再交给浏览器，断流、错误页、登录拦截或发布未就绪时仍能回到旧版。
  const text=await page.text()
  if(!/<\/html>\s*$/i.test(text))return
  if(name==='index.html'&&!text.includes('id="start42"'))return
  if(name==='pixel/index.html'&&!text.includes('data-pixel="'))return
  if(name==='campus/index.html'&&!/src="run\/play-[0-9a-f]{12}\.js"/.test(text))return
  if(name.startsWith('court/')&&!text.includes('id="dvLogin50"'))return
  const headers=new Headers(page.headers)
  headers.delete('content-encoding')
  headers.delete('content-length')
  headers.set('cache-control','no-store')
  return new Response(text,{headers})
 }catch{return}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET')return
 const u=new URL(req.url)
 if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return
 let name=u.pathname.slice(base.pathname.length)
 if(req.headers.get('x-jl-load')==='verify'){
  if(name==='pocket-index.json')clearSession()
  const key=base.href+name
  if(immutable(key))e.waitUntil(rescue(key).catch(()=>{}))
  return
 }
 if(!name||name.endsWith('/'))name+='index.html'
 if(!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name)||name.includes('..')||['pocket-index.json','pocket-sw.js'].includes(name))return
 const key=new URL(name,base).href
 e.respondWith(fileFromPack(key,req.headers.get('range')).catch(()=>undefined).then(async found=>{
  if(req.mode==='navigate'&&!req.headers.has('range')){
   if(found&&Object.hasOwn(oldEntries50,name)&&oldEntries50[name].includes(found.headers.get('x-jl-checked'))&&
      u.searchParams.get('need')!=='pixel'&&self.navigator.onLine!==false){
    return await onlineEntry42(name)||found
   }
   if(name==='pixel/index.html'&&!found){
    const home=await fileFromPack(new URL('index.html',base).href).catch(()=>undefined)
    if(home)return await onlineEntry42(name)||Response.redirect(new URL('index.html?need=pixel#pocket',base).href,302)
   }
   if(found&&(name==='index.html'||name==='campus/index.html')&&u.searchParams.get('need')!=='pixel'){
    const pixel=await fileFromPack(new URL('pixel/index.html',base).href).catch(()=>undefined)
    if(!pixel)return await onlineEntry42(name)||found
   }
  }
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
