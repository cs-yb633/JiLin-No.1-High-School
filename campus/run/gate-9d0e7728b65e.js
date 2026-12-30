/* 低版本浏览器也要看到明确提示。网络慢时允许在原处继续等。 */
(function(){
 var box=document.getElementById('loading'),note=document.getElementById('loadingText')
 if(!box||!note)return
 var timer=0,obs,retry=document.createElement('a')
 try{
  var route=new URL(location.href)
  route.searchParams.set('quality','0')
  retry.href=route.href
 }catch(e){retry.href='./?quality=0&recover=1'}
 retry.textContent='用流畅画质重试'
 function stop(){window.removeEventListener('jl-progress-51',reset);clearTimeout(timer);if(obs)obs.disconnect()}
 function fail(text){
  if(box.hidden||document.getElementById('restHelp'))return stop()
  if(text){stop();note.textContent=text}
  if(window.JLHttp&&window.JLHttp.retry)retry.href=window.JLHttp.retry()
  if(!box.contains(retry))box.appendChild(retry)
 }
 function reset(){
  clearTimeout(timer)
  if(box.hidden||document.getElementById('restHelp'))return stop()
  if(box.contains(retry))retry.remove()
  timer=setTimeout(function(){fail()},17500)
 }
 // 初次进入时大文件可能比网络提示脚本晚数十秒。读到等候面板后就能转入像素版。
 var quick=document.getElementById('quickPixel51'),line=document.getElementById('gateInfo51')
 function earlier54(){
  if(!quick||!line||!quick.hidden||box.hidden)return
  if(!route||route.searchParams.get('start')!=='go'||route.searchParams.has('solo'))return
  var guest=route.searchParams.get('online')==='0'
  quick.href='../pixel/?online='+(guest?'0':'1')+'&v=54'+(quick.hasAttribute('data-map-ready')?'&map=ready':'')
  quick.hidden=false
  quick.textContent=guest?'先玩单机像素版':'先用像素进校'
  line.hidden=false
  line.textContent=guest?'正在下载原画校园':'地图和校舍就绪后才会连接同学'
 }
 // 从俯视版切来，又在原画下载期间返回。仅重用同一个标签页刚才留下的一次性落点。
 if(quick&&route&&route.searchParams.get('transfer')==='1')quick.addEventListener('click',function(e){
  if(e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button>0||box.hidden)return
  try{
   var key='JL41-view-transfer',stored=sessionStorage.getItem(key)
   if(!stored||stored.length>400)return
   var prev=JSON.parse(stored),began=performance.timeOrigin||Date.now()-performance.now()
   if(!prev||prev.from!=='pixel'||!Number.isInteger(prev.t)||Math.abs(began-prev.t)>40000)return
   var back=new URL(quick.href)
   if(back.origin!==location.origin)return
   prev.t=Date.now();prev.from='campus'
   sessionStorage.setItem(key,JSON.stringify(prev))
   back.searchParams.set('transfer','1');quick.href=back.href
  }catch(e){}
 })
 setTimeout(earlier54,3800)
 if(!window.WebGL2RenderingContext||!window.DecompressionStream||!window.fetch){
  fail('请在新版 Safari、Chrome 或 Edge 中打开，并启用硬件加速。')
  return
 }
 window.addEventListener('jl-progress-51',reset)
 if(window.MutationObserver){
  obs=new MutationObserver(reset)
  obs.observe(note,{childList:true,subtree:true,characterData:true})
  obs.observe(box,{attributes:true,attributeFilter:['hidden']})
 }
 reset()
})()
