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
