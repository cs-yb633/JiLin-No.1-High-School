'use strict'
;(function(){
 function resume(){
  try{
   document.getElementById('continue').hidden=localStorage.getItem('JL1-LastStop')!=='yes'
  }catch{}
 }
 resume()
 window.addEventListener('pageshow',resume)
})()

// 仅在浏览器明确提供安装入口时启用按钮。手动添加说明无需脚本。
;(function(){
 const row=document.getElementById('desk'),button=document.getElementById('deskInstall'),result=document.getElementById('deskResult')
 if(!row||!button||!result)return
 const mode=window.matchMedia?.('(display-mode: standalone)')
 let pending=null,installed=false
 function refresh(){
  row.hidden=!!(window.navigator?.standalone||mode?.matches||installed)
  if(row.hidden)pending=null
  button.hidden=!pending
 }
 function note(text){result.textContent=text;result.hidden=!text}
 window.addEventListener('beforeinstallprompt',event=>{
  if(row.hidden||typeof event.prompt!=='function')return
  event.preventDefault()
  pending=event
  note('');refresh()
 })
 button.addEventListener('click',async()=>{
  const event=pending
  if(!event||row.hidden)return
  pending=null;refresh()
  try{
   const answer=await event.prompt()
   const choice=answer?.outcome?answer:await event.userChoice
   if(!installed)note(choice?.outcome==='accepted'?'已确认请求，请查看系统提示。':'仍可直接从网页进校园。')
  }catch{note('请按下方步骤从浏览器菜单添加。')}
 })
 window.addEventListener('appinstalled',()=>{installed=true;refresh()})
 window.addEventListener('pageshow',refresh)
 mode?.addEventListener?.('change',refresh)
 refresh()
})()

// 由访客自选的纪念编号。只读本游戏在当前浏览器已有的进度，无指纹、无登录请求。
;(function(){
 const $=k=>document.getElementById(k)
 const ticket='JL1-ReturnCard-v1',letters='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
 const draw=$('getPass'),drop=$('dropPass'),keep=$('keepPass'),msg=$('passMessage')
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const valid=c=>c&&typeof c.id==='string'&&/^[2-9A-HJ-NP-Z]{10}$/.test(c.id)&&Number.isSafeInteger(c.at)&&c.at>0&&c.at<9e13
 const print=c=>'JL · '+c.id.slice(0,5)+' '+c.id.slice(5)
 let confirm=''
 function render(){
  const c=read(ticket),exists=valid(c)
  $('ticketNumber').textContent=exists?print(c):'访客'
  $('ticketWhen').textContent=exists?'于 '+new Date(c.at).toLocaleDateString('zh-CN')+' 返校':'松江南路 1 号'
  $('cardBrief').textContent=exists?print(c):'本机进度'
  draw.hidden=!!exists;drop.hidden=!exists;keep.hidden=true
  drop.textContent='移除卡号';confirm=''
  const spots=read('JL-Campus-notebook-1-places'),k=read('JL1-Koi')
  const count=Number.isSafeInteger(k?.count)&&k.count>=0?k.count:0
  const found=['红鲤','金鲤','白锦鲤'].filter((_,i)=>k?.gold&(1<<i))
  $('schoolRecord').textContent=(found.length===3?'摸鱼证已点亮':'回校足迹')+'　·　收藏 '+(Array.isArray(spots)?Math.min(spots.length,8):0)+' 处'
  $('fishProgress').textContent=count?'抓到过 '+count+' 尾，已放回池中。集齐 '+found.length+' / 3 种'+(found.length?'　'+found.join('、'):''):'到鲤跃广场找找三种锦鲤。'
  $('passTicket').classList.toggle('koiCard',found.length===3)
 }
 draw.addEventListener('click',()=>{
  try{
   if(valid(read(ticket))){render();return}
   const id=Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>letters[v%letters.length]).join('')
   localStorage.setItem(ticket,JSON.stringify({id,at:Date.now()}))
   if(read(ticket)?.id!==id)throw Error('storage')
   msg.textContent='已保存在这个浏览器里。';render()
  }catch{msg.textContent='当前浏览器无法保存卡号，仍可直接游览。'}
 })
 drop.addEventListener('click',()=>{
  const c=read(ticket)
  if(!valid(c)){render();return}
  if(!confirm||c.id!==confirm){
   confirm=c.id;keep.hidden=false;drop.textContent='确认移除'
   msg.textContent='旧卡号无法找回。原来的游戏进度和形象会保留。';return
  }
  try{localStorage.removeItem(ticket);msg.textContent='已移除卡号。';render()}
  catch{msg.textContent='当前浏览器未允许移除卡号。'}
 })
 keep.addEventListener('click',()=>{msg.textContent='';render()})
 $('schoolCard').addEventListener('toggle',()=>{if(!$('schoolCard').open)msg.textContent='';render()})
 window.addEventListener('pageshow',render)
 window.addEventListener('storage',e=>{if(e.key===ticket||e.key==='JL1-Koi'||e.key===null){msg.textContent='';render()}})
 render()
})()

/* 离线校园。用户主动下载才申请服务工作线程。整包验证成功后一次切换当前版本。
   与校友卡、照片工坊的存储隔离。不会向下载清单加入任何访客选择过的文件。 */
;(()=>{
'use strict'
const $=id=>document.getElementById(id)
const panel=$('pocket'),desk=$('desk')
if(!panel)return
const btn=$('packSave'),cancel=$('packCancel'),drop=$('packRemove'),keep=$('packStay'),play=$('packWalk')
const intro=$('packIntro'),line=$('packBar').parentElement
const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const wechat=/MicroMessenger|wxwork/i.test(ua)
const standalone=!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)
const initial=location.hash==='#pocket'||new URLSearchParams(location.search).get('install')==='1'
const base=new URL('./',location.href)
const report=s=>{$('packStatus').textContent=s}
const note=s=>{$('deskResult').textContent=s;$('deskResult').hidden=false}
const safari=ios&&!wechat&&!/CriOS|FxiOS|EdgiOS|QQBrowser|UCBrowser|DingTalk|Lark|Feishu/i.test(ua)&&/Safari\//.test(ua)
if(ios){
 desk.classList.add('iosSteps')
 $('appleSteps').hidden=false
 $('appleSafari').hidden=safari
 if(!wechat&&!safari)$('appleSafari').querySelector('span').textContent='复制下方链接，粘贴到 Safari 里打开。'
}
const guide=desk.querySelectorAll('.deskGuide>ol>li')
guide[wechat?0:ios?1:2]?.toggleAttribute('data-this',wechat||ios||/Android/.test(ua))
$('packPhone').hidden=standalone||!ios
const copy=$('copyInstall')
copy.hidden=safari||!navigator.clipboard?.writeText
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(new URL('?install=1',base).href);note('安装链接已复制，在系统浏览器中打开就行。')}
 catch{note('浏览器无法复制，请在地址栏手动复制链接。')}
}
if(initial){
 const to=standalone||location.hash==='#pocket'?panel:desk
 to.open=true
 if(!standalone&&to===desk)panel.open=!ios&&!wechat
 const target=()=>requestAnimationFrame(()=>to.scrollIntoView({block:'start'}))
 if(document.readyState==='complete')target()
 else window.addEventListener('load',target,{once:true})
}
if(wechat||!window.isSecureContext||!('serviceWorker' in navigator)||!('caches' in window)||!self.crypto?.subtle){
 btn.hidden=true
 report(wechat?'请先从右上角菜单用系统浏览器打开。':'当前浏览器暂不支持离线保存。请用新版 Safari 或 Chrome 打开。')
 return
}
const start='jl1-pocket-v1-',meta=start+'index',slot=new URL('_pocket_current_',base).href
const ours=name=>/^jl1-pocket-v1-b[0-9a-f]{20}$/.test(name)
const stamp=()=>Date.now().toString(36)
let state=null,busy=false,confirm=false,manual=false,partial=false,active=null,refreshing=0
const mb=n=>(n/1000000).toFixed(1)
function buttons(){
 btn.hidden=busy||confirm
 btn.disabled=busy
 btn.textContent=partial?'继续下载':state?'检查并更新':'下载离线包'
 cancel.hidden=!busy;drop.hidden=busy||!(partial||state);keep.hidden=!confirm
 drop.textContent=confirm?'确认移除':'移除离线包'
 play.hidden=busy||confirm||!state
 panel.toggleAttribute('data-saved',!!state)
 $('packBrief').textContent=busy?'保存中':partial?'尚未下完':state?'已保存 · '+mb(state.bytes)+' MB':'校园和球场 · 约 98 MB'
 $('packTitle').textContent=busy?'正在保存校园':partial?'上次还没下完':state?'没网也能回学校':'把校园装进口袋'
}
const current=async()=>{
 const saved=await caches.match(slot,{cacheName:meta})
 if(!saved)return null
 const status=await saved.json()
 if(!ours(status.name)||!Number.isSafeInteger(status.bytes)||!Number.isSafeInteger(status.count))return null
 return status
}
async function showState(){
 if(busy||confirm)return
 const seq=++refreshing
 try{
  const saved=await current(),all=(await caches.keys()).filter(ours)
  const intact=saved&&all.includes(saved.name)&&(await (await caches.open(saved.name)).keys()).length===saved.count
  if(seq!==refreshing||busy||confirm)return
  state=intact?saved:null
  partial=all.some(v=>!state||v!==state.name)
  buttons()
  if(standalone&&!state&&!location.hash&&!initial&&!panel.hasAttribute('data-intro')){
   panel.dataset.intro='1'
   panel.open=true
  }
  if(state){
   report(partial?'原来的版本仍能玩。继续下载即可完成更新。':'保存于 '+new Date(state.time).toLocaleDateString('zh-CN')+'。更新时只重新下载有变动的资源。')
   intro.textContent='校园、球场、地图和人物工具都在本机。离线包与校友卡分开保存。'
  }else{
   intro.textContent='下载后，没网也能逛校园、做人物、合影和投篮。只下载游戏资源，照片始终留在本机。'
   report(partial?'保留了已经下好的文件，联网后继续即可。':'建议使用 Wi-Fi，下载时请保持本页打开。')
  }
 }catch{
  btn.disabled=true;report('浏览器未开放本机存储，请退出无痕模式或使用系统浏览器。')
 }
}
async function digest(bytes){
 const raw=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
 return Array.from(raw,v=>v.toString(16).padStart(2,'0')).join('')
}
const stop=()=>{if(active?.signal.aborted)throw Error('paused')}
function timeout(p,t){
 let id
 return Promise.race([p,new Promise((_,bad)=>{id=setTimeout(()=>bad(Error('timeout')),t)})]).finally(()=>clearTimeout(id))
}
async function read(url,limit){
 stop()
 const ctrl=new AbortController(),parent=active.signal
 const abort=()=>ctrl.abort(),timer=setTimeout(abort,limit)
 parent.addEventListener('abort',abort,{once:true})
 try{
  const r=await fetch(url,{signal:ctrl.signal,cache:'no-store',redirect:'error',credentials:'omit',mode:'same-origin',headers:{'X-JL-Load':'verify'}})
  if(r.status!==200)throw Error('connection')
  const b=await r.arrayBuffer()
  return b
 }finally{parent.removeEventListener('abort',abort);clearTimeout(timer)}
}
async function catalog(){
 const u=new URL('pocket-index.json',base)
 u.searchParams.set('check',stamp())
 let bytes
 for(let retry=0;retry<3;retry++){
  try{bytes=await read(u,25000);break}
  catch(e){
   stop()
   if(retry===2||navigator.onLine===false)throw e
   await new Promise(r=>setTimeout(r,450*(retry+1)))
   u.searchParams.set('check',stamp())
  }
 }
 if(bytes.byteLength>185000)throw Error('format')
 const data=JSON.parse(new TextDecoder().decode(bytes))
 if(data.schema!==1||!Array.isArray(data.entries)||data.entries.length>1100)throw Error('format')
 const seen=new Set()
 let total=0
 for(const [f,size,hash]of data.entries){
  if(typeof f!=='string'||!/^([A-Za-z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(f)||f.includes('..')||seen.has(f)||
    !Number.isSafeInteger(size)||size<1||size>18000000||!/^[a-f0-9]{64}$/.test(hash))throw Error('format')
  total+=size;seen.add(f)
 }
 if(total!==data.bytes||total>240000000||!['index.html','campus/index.html','court/index.html','map.html','floors.html'].every(p=>seen.has(p)))throw Error('format')
 const claimed=new Set()
 data.pieces??=[]
 if(!Array.isArray(data.pieces)||data.pieces.length>80)throw Error('format')
 for(const [path,n,h,ids]of data.pieces){
  if(typeof path!=='string'||typeof h!=='string'||!/^[a-f0-9]{64}$/.test(h)||path!=='offline/piece-'+h.slice(0,16)+'.bin'||seen.has(path)||
   !Number.isSafeInteger(n)||n<3||n>1048576||!Array.isArray(ids)||ids.length<3||ids.length>52)throw Error('format')
  seen.add(path)
  let length=0
  for(const id of ids){
   if(!Number.isSafeInteger(id)||id<0||id>=data.entries.length||claimed.has(id))throw Error('format')
   const [key,size]=data.entries[id]
   if(!/\.(png|jpg|webp|bin)$/.test(key)||size>196608||key.startsWith('offline/'))throw Error('format')
   claimed.add(id)
   length+=size
  }
  if(length!==n)throw Error('format')
 }
 return {...data,name:start+'b'+(await digest(bytes)).slice(0,20)}
}
const types={js:'text/javascript',mjs:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',html:'text/html',wasm:'application/wasm',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',mp3:'audio/mpeg',ogg:'audio/ogg',json:'application/json',woff2:'font/woff2',txt:'text/plain',md:'text/plain'}
async function tasks(pack,target,prev){
 const jobs=[],grouped=new Set()
 // 更新或续传时只拉未命中的文件。旧副本和本次已有的副本仍需逐个比对摘要。
 if(pack.pieces.length){
  const known=new Set()
  for(const c of [target,prev])if(c)for(const q of await c.keys())known.add(q.url)
  for(const piece of pack.pieces){
   const indices=piece[3]
   if(indices.some(i=>known.has(new URL(pack.entries[i][0],base).href)))continue
   jobs.push({piece})
   for(const i of indices)grouped.add(i)
  }
 }
 for(const [i,entry]of pack.entries.entries())if(!grouped.has(i))jobs.push({entry})
 return jobs
}
async function fetchPiece([path,n,h]){
 const url=new URL(path,base).href
 const b=await read(url+'?v='+h.slice(0,12),45000)
 stop()
 if(b.byteLength!==n||await digest(b)!==h)throw Error('digest')
 return b
}
async function storeOne(target,prev,[f,size,hash],slice){
 const key=new URL(f,base).href
 let data
 for(const [i,c]of [target,prev].entries()){
  if(!c)continue
  const held=await c.match(key)
  if(held&&held.headers.get('x-jl-checked')===hash){
   const b=await held.arrayBuffer()
   if(b.byteLength===size&&await digest(b)===hash){
    if(!i)return 0
    data=b;break
   }
  }
 }
 const local=!!data
 if(!local&&slice){
  if(slice.byteLength!==size||await digest(slice)!==hash)throw Error('digest')
  data=slice
 }
 for(let retry=0;!data&&retry<3;retry++){
  stop()
  try{
   const b=await read(key+'?v='+hash.slice(0,12)+(retry?'&try='+stamp():''),75000)
   if(b.byteLength!==size||await digest(b)!==hash)throw Error('digest')
   data=b
  }catch(e){
   stop()
   if(retry===2||navigator.onLine===false)throw e
   await new Promise(r=>setTimeout(r,400*(retry+1)))
  }
 }
 stop()
 const headers={'Content-Type':types[f.split('.').pop()]||'application/octet-stream','Content-Length':String(size),'X-JL-Checked':hash,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 await target.put(key,new Response(data,{headers}))
 return local?0:size
}

async function exclusive(fn){
 if(navigator.locks?.request){
  return navigator.locks.request(start+'action',{ifAvailable:true},async lock=>{if(!lock)throw Error('occupied');return fn()})
 }
 return fn()
}
async function prune(except){
 for(const n of await caches.keys())if(ours(n)&&n!==except)await caches.delete(n)
}
async function install(){
 if(busy)return
 busy=true;confirm=manual=false;active=new AbortController()
 let message=''
 buttons();report('正在检查这台设备上的资源…')
 try{
  await exclusive(async()=>{
   const prev=await current()
   const pack=await catalog()
   stop()
   const worker=new URL('pocket-sw.js',base).href
   const existing=await navigator.serviceWorker.getRegistration(base.href)
   if(existing&&existing.scope===base.href&&[existing.active,existing.installing,existing.waiting].some(w=>w&&w.scriptURL!==worker))throw Error('other')
   await timeout(navigator.serviceWorker.register(worker,{scope:base.href,updateViaCache:'none'}),27000)
   const reg=await timeout(navigator.serviceWorker.ready,26000)
   if(reg.scope!==base.href||reg.active?.scriptURL!==worker)throw Error('other')
   stop()
   const target=await caches.open(pack.name)
   const old=prev&&prev.name!==pack.name?await caches.open(prev.name):null
   const jobs=await tasks(pack,target,old)
   let index=0,bytes=0,load=0,count=0,failure
   line.hidden=false;$('packBar').value=0;$('packAmount').textContent='0 / '+mb(pack.bytes)+' MB'
   report('正在核验校园和球场，切到后台可能会暂停。')
   async function one(entry,slice){
    stop()
    const got=await storeOne(target,old,entry,slice)
    load+=got;bytes+=entry[1];count++
    $('packBar').value=bytes*100/pack.bytes
    $('packAmount').textContent=mb(bytes)+' / '+mb(pack.bytes)+' MB'
   }
   async function lane(){
    try{
     while(index<jobs.length&&!failure){
      stop()
      const {entry,piece}=jobs[index++]
      if(entry){await one(entry);continue}
      const entries=piece[3].map(i=>pack.entries[i])
      let group
      try{group=await fetchPiece(piece)}
      catch(e){
       stop()
       if(navigator.onLine===false)throw e
       // CDN 上的分组还没更新或校验失败时，恢复按原文件逐项下载。
       for(const item of entries)jobs.push({entry:item})
       continue
      }
      let offset=0
      for(const item of entries){
       await one(item,group.slice(offset,offset+item[1]))
       offset+=item[1]
      }
     }
    }catch(e){
     if(!failure)failure=e
     active.abort()
    }
   }
   await Promise.all([lane(),lane(),lane()])
   if(failure)throw failure
   stop()
   // 切换前逐个检查实际回读，避免空间不足清掉最前面一批文件仍被报作成功。
   const actual=new Set((await target.keys()).map(q=>q.url))
   if(count!==pack.entries.length||bytes!==pack.bytes||actual.size!==count||pack.entries.some(([f])=>!actual.has(new URL(f,base).href)))throw Error('evicted')
   const next={name:pack.name,bytes,count,time:Date.now()}
   const cards=await caches.open(meta)
   await cards.put(slot,new Response(JSON.stringify(next),{headers:{'Content-Type':'application/json'}}))
   if((await current())?.name!==pack.name)throw Error('evicted')
   await prune(pack.name)
   message=!load?'已核对，当前是最新版。':prev?'已更新。重新进入校园就能用新版。':'已保存，可以关掉网络试试。下次从同一图标进入。'
  })
 }catch(e){
  message=manual?'已暂停，下次会接着保存。':e.message==='occupied'?'另一个页面正在下载，请在那里查看进度。':
   e.message==='other'?'请回到吉林一中首页重新打开。':
   e.name==='QuotaExceededError'||e.message==='evicted'?'本机存储空间不足，请腾出空间后继续下载。':
   e.message==='digest'||e.message==='format'?'网站版本正在切换，请过一会儿继续下载。':'网络暂时接不上。连上 Wi-Fi 后再试，已经下好的资源可以复用。'
 }finally{
  busy=false;active=null;line.hidden=true
  buttons();await showState();report(message)
 }
}
btn.onclick=install
cancel.onclick=()=>{if(active){manual=true;active.abort();report('正在暂停…')}}
keep.onclick=()=>{confirm=false;buttons();showState()}
drop.onclick=async()=>{
 if(busy)return
 if(!confirm){confirm=true;buttons();report('只移除离线游戏资源，保留校友卡、进度和本机形象。');return}
 confirm=false;busy=true
 drop.disabled=true
 try{
  await exclusive(async()=>{
   await caches.delete(meta)
   await prune(null)
   const reg=await navigator.serviceWorker.getRegistration(base.href)
   if(reg?.scope===base.href&&reg.active?.scriptURL===new URL('pocket-sw.js',base).href)await reg.unregister()
  })
  busy=false;await showState()
  report('离线包已移除，仍能联网玩。')
 }catch{
  busy=false;await showState();report('暂时没能全部移除，请稍后再试。')
 }finally{drop.disabled=false;buttons()}
}
window.addEventListener('pageshow',showState)
panel.addEventListener('toggle',()=>{if(panel.open)showState()})
showState()
})()
