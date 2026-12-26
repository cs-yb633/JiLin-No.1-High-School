/* 由本人在角色页按需启动的独立线程。只从本站取固定的代码与模型。
   不接收地址、原文件、文件名、GPS、存储键或身份信息。完成或取消即销毁。 */
'use strict'
const base=new URL('.',self.location.href)
const files=Object.freeze({wasmLoaderPath:new URL('vision_wasm_internal.js',base).href,wasmBinaryPath:new URL('vision_wasm_internal.wasm',base).href})
async function weight(key){
 const name=key==='pose'?'pose.task':'face.tflite'
 const res=await fetch(new URL(name,base),{method:'GET',mode:'same-origin',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
 if(!res.ok)throw Error('weights')
 const b=await res.arrayBuffer()
 if(b.byteLength!==(key==='pose'?5777746:229746))throw Error('weights-size')
 return new Uint8Array(b)
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const pix=(p,W,H)=>[p.x*W,p.y*H,p.visibility??1]
function smallMask(mm){
 if(!mm)return null
 const v=mm.getAsFloat32Array(),w=mm.width,h=mm.height,n=Math.min(1,304/Math.max(w,h))
 const W=Math.round(n*w),H=Math.round(n*h),pixels=new Uint8Array(W*H)
 for(let j=0;j<H;j++){
  const row=Math.min(h-1,Math.floor((j+.5)*h/H))*w
  for(let i=0;i<W;i++)pixels[j*W+i]=Math.round(clamp(v[row+Math.min(w-1,Math.floor((i+.5)*w/W))],0,1)*255)
 }
 return {W,H,pixels}
}
async function positions(bmp,W,H){
 if(!self.OffscreenCanvas)throw Error('screen')
 const {FaceDetector,PoseLandmarker}=await import('./vision_bundle.mjs')
 const run=Object.freeze({runningMode:'IMAGE'})
 const pose=await PoseLandmarker.createFromOptions(files,{
  ...run,baseOptions:{modelAssetBuffer:await weight('pose'),delegate:'CPU'},numPoses:2,
  minPoseDetectionConfidence:.48,minPosePresenceConfidence:.43,outputSegmentationMasks:true
 })
 let bodies
 try{
  bodies=pose.detect(bmp)
  if(bodies.landmarks.length!==1)return {why:bodies.landmarks.length>1?'many':'empty'}
  const pts=bodies.landmarks[0].map(p=>pix(p,W,H)),mask=smallMask(bodies.segmentationMasks?.[0])
  bodies.close();bodies=null
  pose.close()
  postMessage({progress:'face'})
  const cx=(pts[2][0]+pts[5][0])*.5,cy=(pts[2][1]+pts[5][1])*.5
  let face=null,det
  try{
   // 只在单人头肩区域复核眼鼻。整身上双眼常只有二十几个像素。
   const span=clamp(Math.hypot(pts[7][0]-pts[8][0],pts[7][1]-pts[8][1])*2.16,.164*H,.65*H)
   const cv=new OffscreenCanvas(368,368),g=cv.getContext('2d')
   g.fillStyle='#ccc';g.fillRect(0,0,368,368);g.imageSmoothingQuality='high'
   const dx=bmp.width/W,dy=bmp.height/H
   g.drawImage(bmp,(cx-span*.5)*dx,(cy-span*.46)*dy,span*dx,span*dy,0,0,368,368)
   det=await FaceDetector.createFromOptions(files,{...run,baseOptions:{modelAssetBuffer:await weight('face'),delegate:'CPU'},minDetectionConfidence:.44})
   const found=det.detect(cv)
   if(found.detections.length===1)face=found.detections[0].keypoints.map(p=>[cx+(p.x-.5)*span,cy+(p.y-.46)*span])
  }catch{}finally{det?.close()}
  return {pts,mask,face}
 }finally{
  if(bodies){bodies.close();pose.close()}
 }
}
self.onmessage=async e=>{
 const {bitmap,W,H}=e.data
 try{
  if(!(bitmap instanceof ImageBitmap)||W>2160||H>2160||bitmap.width>1024||bitmap.height>1024)throw Error()
  postMessage({progress:'body'})
  const value=await positions(bitmap,W,H)
  postMessage({value},value.mask?[value.mask.pixels.buffer]:[])
 }catch{postMessage({value:{why:'manual'}})}
 finally{bitmap?.close();self.close()}
}
