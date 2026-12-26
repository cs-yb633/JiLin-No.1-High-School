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

;
/* 纸条格式 1。编号始终对应楼、层、开间，不随数据库排序或座位索引改变。
 * 六位数是公开的游戏选项和一个检错位。没有身份、照片、时间、自由文本或网络请求。
 * 所有约定值固定，升级只能扩充，不能改变顺序。 */
;(function(scope){
'use strict'
const rooms={"T1-1-02":[3252,243,-19.14],"T1-1-03":[3315,237,-9.49],"T1-1-04":[3367,230,0.14],"T1-1-06":[3424,218,19.2],"T1-1-07":[3485,212,28.75],"T1-1-08":[3536,206,38.28],"T1-1-09":[3591,200,47.79],"T1-1-10":[3640,194,57.33],"T1-1-11":[3697,188,66.85],"T1-2-02":[3820,242,-19.14],"T1-2-03":[3870,236,-9.48],"T1-2-04":[3927,230,0.16],"T1-2-06":[3990,218,19.2],"T1-2-07":[4047,212,28.75],"T1-2-08":[4102,206,38.25],"T1-2-09":[4153,200,47.79],"T1-2-10":[4210,194,57.31],"T1-2-11":[4266,188,66.84],"T1-3-02":[4381,248,-19.13],"T1-3-03":[4437,241,-9.5],"T1-3-04":[4494,236,0.14],"T1-3-06":[4558,225,19.22],"T1-3-07":[4613,219,28.72],"T1-3-08":[4670,213,38.24],"T1-3-09":[4727,207,47.79],"T1-3-10":[4782,201,57.3],"T1-3-11":[4840,195,66.85],"T1-4-02":[4956,255,-19.13],"T1-4-03":[5008,249,-9.51],"T1-4-04":[5059,243,0.12],"T1-4-06":[5127,233,19.19],"T1-4-07":[5178,227,28.75],"T1-4-08":[5233,221,38.25],"T1-4-09":[5285,215,47.8],"T1-4-10":[5349,209,57.3],"T1-4-11":[5401,202,66.85],"T1-5-02":[5509,263,-19.13],"T1-5-03":[5565,256,-9.52],"T1-5-04":[5621,251,0.17],"T1-5-06":[5685,241,19.2],"T1-5-07":[5735,235,28.71],"T1-5-08":[5792,229,38.26],"T1-5-09":[5849,223,47.81],"T1-5-10":[5905,216,57.3],"T1-5-11":[5960,210,66.81],"T2-1-02":[6315,246,-42.15],"T2-1-03":[6372,240,-32.5],"T2-1-04":[6423,234,-22.85],"T2-1-06":[6486,221,-3.92],"T2-1-07":[6541,215,5.52],"T2-1-08":[6599,209,14.95],"T2-1-09":[6648,203,24.33],"T2-1-10":[6706,197,33.79],"T2-2-02":[6815,253,-42.16],"T2-2-03":[6873,247,-32.48],"T2-2-04":[6930,240,-22.86],"T2-2-06":[6994,228,-3.92],"T2-2-07":[7045,222,5.52],"T2-2-08":[7104,216,14.91],"T2-2-09":[7161,210,24.34],"T2-2-10":[7217,204,33.78],"T2-3-02":[7337,258,-42.14],"T2-3-03":[7389,252,-32.5],"T2-3-04":[7447,246,-22.84],"T2-3-06":[7510,249,-3.9],"T2-3-07":[7561,245,5.54],"T2-3-08":[7618,239,14.92],"T2-3-09":[7674,233,24.35],"T2-3-10":[7732,227,33.79],"T2-4-02":[7856,266,-42.15],"T2-4-03":[7907,260,-32.51],"T2-4-04":[7963,254,-22.84],"T2-4-06":[8030,258,-3.89],"T2-4-07":[8087,253,5.53],"T2-4-08":[8137,247,14.95],"T2-4-09":[8193,241,24.34],"T2-4-10":[8248,235,33.79],"T2-5-02":[8356,274,-42.15],"T2-5-03":[8411,268,-32.48],"T2-5-04":[8472,263,-22.83],"T2-5-06":[8532,266,-3.9],"T2-5-07":[8590,261,5.5],"T2-5-08":[8647,255,14.92],"T2-5-09":[8702,249,24.35],"T2-5-10":[8759,242,33.77],"T3-1-02":[9092,247,-53.13],"T3-1-03":[9143,241,-43.48],"T3-1-04":[9199,235,-33.87],"T3-1-06":[9262,222,-14.38],"T3-1-07":[9319,216,-4.38],"T3-1-08":[9370,210,5.56],"T3-1-09":[9425,203,15.51],"T3-1-10":[9482,197,25.48],"T3-1-11":[9539,190,35.44],"T3-2-02":[9651,252,-53.14],"T3-2-03":[9702,246,-43.5],"T3-2-04":[9760,240,-33.86],"T3-2-06":[9829,230,-14.39],"T3-2-07":[9880,224,-4.4],"T3-2-08":[9937,218,5.56],"T3-2-09":[9993,211,15.5],"T3-2-10":[10049,205,25.47],"T3-2-11":[10099,199,35.44],"T3-3-02":[10214,260,-53.16],"T3-3-03":[10271,254,-43.51],"T3-3-04":[10320,249,-33.85],"T3-3-06":[10383,240,-14.39],"T3-3-07":[10439,234,-4.38],"T3-3-08":[10497,228,5.55],"T3-3-09":[10546,221,15.54],"T3-3-10":[10602,215,25.46],"T3-3-11":[10664,208,35.42],"T3-4-02":[10772,269,-53.14],"T3-4-03":[10828,262,-43.51],"T3-4-04":[10888,257,-33.86],"T3-4-06":[10948,249,-14.39],"T3-4-07":[10998,242,-4.43],"T3-4-08":[11054,236,5.55],"T3-4-09":[11110,230,15.54],"T3-4-10":[11166,223,25.46],"T3-4-11":[11223,216,35.45],"T3-5-02":[11334,277,-53.12],"T3-5-03":[11391,270,-43.5],"T3-5-04":[11446,265,-33.84],"T3-5-06":[11507,257,-14.38],"T3-5-07":[11565,250,-4.38],"T3-5-08":[11623,244,5.56],"T3-5-09":[11679,238,15.5],"T3-5-10":[11728,231,25.5],"T3-5-11":[11787,225,35.42]}
const slots=Object.keys(rooms).map(id=>{
 const [b,f,j]=id.slice(1).split('-').map(Number)
 return {id,b,f,j,slot:(b-1)*50+(f-1)*10+j-2,seat:rooms[id][0],sec:rooms[id][1],x:rooms[id][2]}
})
const index=new Map(slots.map(s=>[s.slot,s]))
const ids=new Map(slots.map(s=>[s.id,s]))
const row=(b,f)=>slots.filter(s=>s.b===b&&s.f===f).sort((a,b)=>a.x-b.x)
const title=s=>s.b+' 号楼 · '+s.f+' 层 · 西起第 '+(row(s.b,s.f).indexOf(s)+1)+' 间'
const lines=[
 '书包我拿开了，坐吧。',
 '你看着点老师，我看会儿窗外。',
 '桌上那条三八线，今天擦了吧。',
 '借你的那支笔，毕业了也没还。',
 '要是那天知道那是最后一节课就好了。',
 '咱俩好像还缺一张合影。'
]
const places=[
 {name:'鲤跃广场',verb:'下水抓鱼',clue:'鞋先放岸上。',icon:'fish',key:'fish'},
 {name:'学子湖边',verb:'去喂鸽子',clue:'这回记得带点谷子。',icon:'wing',key:'lake'},
 {name:'教学楼下',verb:'去看花',clue:'就在咱们那排窗户底下。',icon:'flower',key:'flowers'},
 {name:'体育馆',verb:'去投篮',clue:'输了的人捡球。',icon:'ball',key:'court'}
]
// 标准 Luhn 校验可发现所有单个数字的误输。先校验格式，再查本地座位与选项。
function digit(stem){
 let sum=0
 for(let i=0;i<5;i++){let n=+stem[i]*(i%2?1:2);sum+=n>9?n-9:n}
 return String((10-sum%10)%10)
}
function code(o){
 const r=ids.get(o?.id)
 if(!r||![o.note,o.to,o.sun,o.guess].every((x,i)=>Number.isInteger(x)&&x>=0&&x<[6,4,2,5][i]))return ''
 const s=String(12000+((((r.slot*6+o.note)*4+o.to)*2+o.sun)*5+o.guess))
 return s+digit(s)
}
function parse(k){
 if(typeof k!=='string'||!/^[0-9]{6}$/.test(k)||digit(k)!==k[5])return null
 let n=Number(k.slice(0,5))-12000
 if(n<0||n>=36000)return null
 const pop=v=>{let value=n%v;n=Math.floor(n/v);return value}
 const guess=pop(5),sun=pop(2),to=pop(4),note=pop(6),r=index.get(n)
 return r?{id:r.id,note,to,sun,guess}:null
}
function route(o,walk=false){
 const r=ids.get(o.id),k=code(o)
 if(!k)return ''
 return 'campus/?'+(walk?'walkto':'room')+'='+r.id+'&windowSeat='+r.seat+'#seat='+k
}
const match=k=>/^#seat=([0-9]{6})$/.exec(k||'')?.[1]||''
const api={publicHome:'https://cs-yb633.github.io/JiLin-No.1-High-School/',places,lines,slots,row,title,byId:x=>ids.get(x),code,parse,route,match}
if(typeof module==='object'&&module.exports)module.exports=api
else scope.JLSeatMail=api
})(typeof window==='object'?window:globalThis)


;
/* 两端共用。只读写这部设备上的近期纸条，只在明确点击「复制」时写剪贴板。 */
;(function(M){
'use strict'
const {slots,byId,row,title,places,lines,code,parse,route}=M
const storage='JL1-SchoolDesk-v1'
function recent(){
 try{
  const a=JSON.parse(localStorage.getItem(storage)||'[]')
  return Array.isArray(a)?[...new Set(a.filter(k=>parse(k)))].slice(0,6):[]
 }catch{return []}
}
function save(o){
 const k=code(o)
 if(!k)return
 try{localStorage.setItem(storage,JSON.stringify([k,...recent().filter(v=>v!==k)].slice(0,6)))}catch{}
}
function fromText(v){
 const s=v.trim().replace(/[０-９]/g,ch=>String(ch.charCodeAt(0)-65296))
 if(/^\d{3}[ -]?\d{3}$/.test(s))return s.replace(/[ -]/g,'')
 const candidates=[...s.matchAll(/(?:^|[^0-9])([0-9]{6})(?![0-9])/g)].map(a=>a[1])
 return new Set(candidates).size===1?candidates[0]:''
}
const copyLabel='复制短码'
function copyText(s){
 // WebView 不一定提供 Clipboard API。先尝试同步复制选区，拒绝时保留可手选的号码。
 const copy=document.createElement('textarea')
 copy.readOnly=true;copy.value=s;copy.tabIndex=-1
 copy.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px'
 const active=document.activeElement
 const parent=document.getElementById('mailDesk')
 parent.append(copy)
 let ok=false
 try{copy.focus({preventScroll:true});copy.select();copy.setSelectionRange(0,s.length);ok=!!document.execCommand('copy')}catch{}
 copy.remove()
 active?.focus?.({preventScroll:true})
 if(ok)return Promise.resolve(true)
 try{if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(s).then(()=>true,()=>false)}catch{}
 return Promise.resolve(false)
}
const glyph={
 fish:'<path d="M4 7l6 5-6 5zM10 12q6-9 13 0-7 9-13 0Zm4-4-2-3m2 11-2 3"/><circle cx="18" cy="11" r=".7"/>',
 wing:'<path d="M3 18c4-4 3-7 7-7L5 4c5 1 8 4 10 7 2-4 5-5 6-1l2 1-3 1q-2 8-14 6zM10 11q1 3 5 3"/>',
 flower:'<path d="M11 22q1-8 5-13m-4 9q3-7 10-5-2 6-10 5Zm-1 1q-7-1-8-7 6-1 8 7Z"/><circle cx="13" cy="6" r="3"/><circle cx="17" cy="5" r="3"/><circle cx="18" cy="9" r="2.6"/>',
 ball:'<circle cx="12" cy="12" r="9.5"/><path d="m5 5 14 14M5 19 19 5M3 12q9-1 9-9m0 18q1-9 9-9"/>',
 envelope:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 7 9-7M3 18l6-6m12 6-6-6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 prev:'<path d="M20 12H4m7 7-7-7 7-7"/>',
 arrow:'<path d="M4 12h16m-7 7 7-7-7-7"/>',
 ticket:'<path d="M5 4h14v16H5zm3 5h8m-8 4h5m-5 4h4"/>',
 check:'<path d="M4 13l5 5L20 6"/>'
}
function icon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+glyph[key]+'</svg>'}
function btn(k,label,cls='',attrs=''){return '<button type="button" data-ml="'+k+'" class="'+cls+'" '+attrs+'>'+label+'</button>'}
function panel(ops){
 const area=ops.root
 let o=null,step='',back=null,buffer='',clearStep=false,access='write',last=[]
 const el=q=>area.querySelector(q)
 function metrics(){
  const width=area.clientWidth,height=area.clientHeight
  if(!width||!height)return
  area.classList.toggle('ml-slim',width<534)
  area.classList.toggle('ml-shortpage',height<=462&&width>=534)
  area.classList.toggle('ml-tiny',height<=359||width<654)
 }
 new ResizeObserver(metrics).observe(area)
 const line=s=>'<div class="ml-actions">'+s+'</div>'
 const tag=s=>'<span class="ml-tag">'+s+'</span>'
 const info=s=>'<p class="ml-info">'+s+'</p>'
 const active=(a,b)=>'aria-pressed="'+(a===b)+'"'
 const choose=(n,x,suffix,field)=>Array.from({length:n},(_,i)=>btn(field+(i+1),i+1+suffix,'',active(i+1,x))).join('')
 const seat=o=>byId(o.id)
 const shade=o=>o.sun?'黄昏':'白天'
 const msg=(s='')=>{const box=el('.ml-status');if(box)box.textContent=s}
 function sheet(id,head,side,main,prev='',sub=''){
  area.classList.toggle('ml-same',step===id)
  step=id;back=prev;buffer='';clearStep=false
  metrics()
  area.dataset.step=id
  area.innerHTML='<div class="ml-paper">'+
   '<div class="ml-bar">'+(prev?btn('prev',icon('prev'),'ml-flat','aria-label="上一步"'):icon('envelope'))+
   '<div><b id="mlTitle" tabindex="-1">'+head+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+
   btn('close',icon('close'),'ml-flat','aria-label="关闭纸条"')+'</div>'+
   '<div class="ml-split"><div class="ml-side">'+side+'</div><div class="ml-main">'+main+'</div></div></div>'
  area.scrollTop=0
  el('#mlTitle').focus({preventScroll:true})
 }
 function badge(v){
  const r=seat(v)
  return '<div class="ml-ticket">'+tag('松江南路 1 号')+'<b>'+r.b+' 号教学楼</b><span>'+r.f+' 层　·　西起第 '+(row(r.b,r.f).indexOf(r)+1)+' 间</span><em>靠窗后排　/　'+shade(v)+'</em></div>'
 }
 function init(id){
  const selected=byId(id)||byId('T3-3-10')||slots[0]
  o={id:selected.id,note:0,to:0,sun:0,guess:0}
  access='write'
 }
 function compose(id){
  init(id)
  classroom()
 }
 function classroom(focus){
  const r=seat(o),seq=row(r.b,r.f)
  const side='<div class="ml-group"><label>教学楼</label><div>'+choose(3,r.b,' 号','b')+'</div></div>'+
   '<div class="ml-group"><label>楼层</label><div>'+choose(5,r.f,'','f')+'</div></div>'+
   '<div class="ml-group"><label>想让同桌看到</label><div>'+btn('s0','白天','',active(0,o.sun))+btn('s1','黄昏','',active(1,o.sun))+'</div></div>'
  const dots=seq.map((v,i)=>btn('r'+i,String(i+1),'ml-room',active(v.id,r.id)+' aria-label="西起第 '+(i+1)+' 间"')).join('')
  const main='<div class="ml-room-box"><div class="ml-room-title"><span>选一间教室</span>西 → 东</div><div class="ml-row">'+dots+'</div></div>'+
   '<div class="ml-picked"><b>'+title(r)+'</b><span>座位在靠窗后排。数字按模型里的教室排序，和班号无关。</span></div>'+
   line(btn('next','挑一张纸条 '+icon('arrow'),'ml-go'))
  sheet('classroom','给同桌留座',side,main,'','1 / 3')
  if(focus)el('[data-ml="'+focus+'"]')?.focus({preventScroll:true})
 }
 function letter(){
  sheet('letter','写给同桌',badge(o)+info('选一句，等对方坐下再看。'),'<div class="ml-line-list">'+lines.map((s,i)=>btn('n'+i,s+icon('arrow'),'')).join('')+'</div>',classroom,'2 / 3')
 }
 function meetOptions(){
  return '<div class="ml-meet">'+places.map((p,i)=>btn('t'+i,icon(p.icon)+'<span><b>'+p.name+'</b><small>'+p.verb+'</small></span>')).join('')+'</div>'
 }
 function destination(){
  sheet('destination','放学去哪儿？',tag('你的纸条')+'<p class="ml-hand">'+lines[o.note]+'</p>'+info('选一个地方，让同桌猜。短码里会藏着你的答案。'),meetOptions(),letter,'3 / 3')
 }
 function result(){
  const k=code(o),reply=o.guess!==0
  save(o)
  const linkOK=ops.web
  sheet('ready',reply?'把回信递过去':'座位留好了',badge(o)+info(reply?'对方输入回信码，坐下就能看见你猜的地方。':'把短码发给同桌。在新版首页点「收纸条」，输入这六位数。'),
    '<div class="ml-codebox">'+tag(reply?'回信码':'留座码')+'<output class="ml-code" aria-label="'+(reply?'回信码':'留座码')+'" tabindex="0">'+k+'</output></div>'+
    line(btn('copy',copyLabel,'ml-go')+(linkOK?btn('link',reply?'复制回信':'复制邀请'):'')+(reply?btn('visit',places[o.to].verb):btn('preview','递手机玩')))+
    '<p class="ml-status" aria-live="polite">'+(linkOK?'复制的文字里有网页链接和短码，需自己发送。':'只含游戏选项，不含照片或身份信息。')+'</p>',
    reply?answered:destination)
 }
 function read(){
  access='read';o=null
  const a=recent()
  sheet('read','收纸条',tag('留座码或回信码')+'<div class="ml-number"><input id="mlDigits" aria-label="输入六位数字" inputmode="none" maxlength="7" autocomplete="off" spellcheck="false" placeholder="· · · · · ·"></div>'+
    '<p class="ml-status" role="status">输入同桌给你的六位数。</p>'+
    '<div class="ml-short">'+btn('sample','试玩一张')+(a.length?btn('recent','最近的纸条'):'')+'</div>',
    '<div class="ml-pad">'+[1,2,3,4,5,6,7,8,9].map(n=>btn('p'+n,n)).join('')+btn('del','退格','ml-soft')+btn('p0','0')+btn('accept','找座','ml-go')+'</div>')
 }
 function refresh(v){
  buffer=v.slice(0,6)
  const input=el('#mlDigits')
  if(input&&input.value!==buffer)input.value=buffer
  msg(buffer.length<6?'输入同桌给你的六位数。':parse(buffer)?'短码有效，点「找座」打开。':'这张纸条找不到，核对一下数字。')
 }
 function history(){
  last=recent()
  if(!last.length){read();return}
  const items=last.map((s,i)=>{const v=parse(s);return btn('h'+i,'<span>'+s+'</span><span>'+title(seat(v))+'</span><small>'+(v.guess?'回信':'留座')+'</small>')}).join('')
  sheet('history','最近的纸条',info('这台设备只记最近 6 张。清空会移除本机列表，已分享的短码仍可用。')+btn('clear','清空记录','ml-soft')+'<div class="ml-status" role="status"></div>','<div class="ml-history">'+items+'</div>',read)
 }
 function receipt(v,before=read){
  o={...v};access='receive'
  const mins=Math.floor(seat(o).sec/60),sec=String(seat(o).sec%60).padStart(2,'0')
  sheet('receipt',o.guess?'收到同桌的回信':'同桌给你留了个座',badge(o),
    '<div class="ml-delivery"><b>纸条就在课桌上。</b><span>坐下后，点「拆纸条」。</span></div>'+
    '<div class="ml-stack">'+btn('enter','直接坐到窗边 '+icon('arrow'),'ml-go')+btn('walk','从东门走过去 <small>约 '+mins+' 分 '+sec+' 秒</small>')+'</div><p class="ml-status" role="status"></p>',
    before)
 }
 function invalid(){
  read();msg('找不到这个座位。请重新输入六位数。')
 }
 function arrived(v){
  access='receive';o={...v}
  if(o.guess)answered()
  else sheet('guess','猜猜放学去哪儿？',tag('同桌的纸条')+'<p class="ml-hand">'+lines[o.note]+'</p>'+info('猜对猜错，都可以去赴约。'),meetOptions())
 }
 function answered(){
  const p=places[o.to],g=places[o.guess-1],same=g===p
  const reply=access==='reply'
  const message=reply?(same?'你猜中了，还是老地方！':'你选了'+g.name+'，同桌约在'+p.name+'。'):(same?'同桌也选了'+p.name+'。':'同桌猜的是'+g.name+'。')
  sheet('answer',same?'想到一块儿了':'换个地方等你',
   tag('放学后 · '+p.name)+'<p class="ml-hand">'+p.clue+'</p><div class="ml-hint">'+message+'</div>',
   '<div class="ml-stack">'+(reply?btn('reply','生成回信码','ml-go'):'')+btn('visit',icon(p.icon)+' '+p.verb,reply?'':'ml-go')+
    btn('write','我也留个座','ml-soft')+'</div><p class="ml-status" role="status"></p>')
 }
 function click(k){
  if(k==='close')return ops.close()
  if(k==='prev'&&back)return back()
  if(k==='next')return letter()
  if(step==='classroom'&&/^[bfrs]\d$/.test(k)){
   let r=seat(o),i=+k[1]
   if(k[0]==='s')o.sun=i
   else if(k[0]==='r')o.id=row(r.b,r.f)[i].id
   else {
    const levels=row(k[0]==='b'?i:r.b,k[0]==='f'?i:r.f)
    o.id=(levels.find(v=>v.j===r.j)||levels.at(-1)).id
   }
   return classroom(k)
  }
  if(/^n\d$/.test(k)&&step==='letter'){o.note=+k[1];return destination()}
  if(/^t\d$/.test(k)){
   if(step==='destination'){o.to=+k[1];return result()}
   if(step==='guess'){o.guess=+k[1]+1;access='reply';return answered()}
   return
  }
  if(k==='copy'||k==='link'){
   const s=code(o),output=el('.ml-code')
   const intro=o.guess?'给你的回信在老地方，回教室看看吧。':'给你留了最后一排靠窗的位置。猜猜放学去哪儿？'
   const data=k==='link'?'回到吉林一中 · '+intro+'\n'+(o.guess?'回信码 ':'留座码 ')+s+'\n'+ops.web+'#seat='+s:s
   return copyText(data).then(ok=>{if(output!==el('.ml-code'))return
    if(!ok){const rr=document.createRange();rr.selectNodeContents(output);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(rr)}
    msg(ok?(k==='link'?'文字和链接已复制，发给同桌吧。':'短码已复制。让同桌点「收纸条」。'):'长按上面的六位数复制，也可以直接截图。')
   })
  }
  if(k==='preview')return receipt(o,result)
  if(k==='sample')return receipt({id:'T3-3-10',note:1,to:0,sun:1,guess:0})
  if(/^p\d$/.test(k))return refresh((buffer.length===6?'':buffer)+k[1])
  if(k==='del')return refresh(buffer.slice(0,-1))
  if(k==='accept'){
   const v=parse(buffer)
   if(v)return receipt(v)
   msg(buffer.length===6?'请核对六位数，再试一次。':'还差 '+(6-buffer.length)+' 位。');return
  }
  if(k==='recent')return history()
  if(/^h\d$/.test(k))return receipt(parse(last[+k[1]]),history)
  if(k==='clear'){
   if(!clearStep){clearStep=true;el('[data-ml=clear]').textContent='确认清空';return}
   try{localStorage.removeItem(storage);read();msg('本机的纸条列表已清空。')}catch{msg('请检查是否允许本机存储。')}
   return
  }
  if(k==='enter'||k==='walk'){
   save(o)
   return ops.enter({...o},k==='walk')
  }
  if(k==='visit')return ops.visit({...o})
  if(k==='reply')return result()
  if(k==='write')return compose(o?.id)
 }
 function key(e){
  if(step!=='read'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
  const val=e.key
  if(val==='Enter'&&e.target?.closest('button'))return
  if(!/^\d$/.test(val)&&!['Backspace','Delete','Enter'].includes(val))return
  e.preventDefault();e.stopPropagation()
  click(val==='Enter'?'accept':val==='Delete'||val==='Backspace'?'del':'p'+val)
 }
 area.addEventListener('input',e=>{if(e.target.id==='mlDigits')refresh(e.target.value.replace(/[^0-9]/g,''))})
 area.addEventListener('paste',e=>{
  if(step!=='read')return
  e.preventDefault()
  const v=fromText(e.clipboardData?.getData('text/plain')||'')
  if(v)refresh(v)
  else msg('请只粘贴一张纸条的六位码。')
 })
 area.addEventListener('keydown',key)
 area.addEventListener('click',e=>{
  const b=e.target.closest('[data-ml]')
  if(!b)return
  e.preventDefault()
  const done=click(b.dataset.ml)
  done?.catch?.(()=>msg('暂时没能打开，请重试。'))
 })
 return {read,receipt,invalid,compose,arrived,reset(){buffer='';o=null;step='';back=null;last=[]}}
}
Object.assign(M,{panel,icon,save})
})(window.JLSeatMail)


;
;(function(M){
'use strict'
if(!document.getElementById('mailHome')||!M)return
const app=location.hostname==='appassets.androidplatform.net'
const area=document.createElement('dialog')
area.id='mailDesk';area.setAttribute('aria-labelledby','mlTitle')
document.body.append(area)
const url=new URL('./',location.href).href
let origin=null
const ui=M.panel({root:area,home:true,web:app?M.publicHome:url,enter(o,walk){
 const to=M.route(o,walk)
 if(to)location.assign(to)
},close:dismiss})
function present(){
 if(!area.open){
  origin=document.activeElement
  area.showModal()
  document.documentElement.classList.add('ml-show')
 }
}
function dismiss(){
 if(!area.open)return false
 area.close()
 return true
}
function intake(){
 if(!location.hash.startsWith('#seat='))return
 const o=M.parse(M.match(location.hash))
 present()
 if(o)ui.receipt(o)
 else ui.invalid()
 // 分享码不留在刷新的地址栏，也不向服务器发送。
 try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
}
area.addEventListener('close',()=>{
 if(area.open)return
 ui.reset();area.replaceChildren()
 document.documentElement.classList.remove('ml-show')
 origin?.focus?.({preventScroll:true});origin=null
})
area.addEventListener('click',e=>{if(e.target===area)dismiss()})
document.getElementById('mailWrite').addEventListener('click',()=>{present();ui.compose()})
document.getElementById('mailRead').addEventListener('click',()=>{present();ui.read()})
window.addEventListener('hashchange',intake)
if(app)window.JL1CloseLetter=dismiss
intake()
})(window.JLSeatMail)

