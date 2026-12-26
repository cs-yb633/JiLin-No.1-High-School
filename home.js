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
