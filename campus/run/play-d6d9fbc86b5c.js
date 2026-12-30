// 校园、三个球场与首页共享偏好。仅玩家主动选择时写入，旧存档和画质值各自独立。
;(function(global){
 'use strict'
 const key='JL1-visual-style',doc=document,root=doc.documentElement
 const read=(k=key)=>{try{return localStorage.getItem(k)}catch{return null}}
 const preview=new URLSearchParams(location.search).get('art')
 const styles=['natural','pixel','candy'],label={natural:'自然',pixel:'像素',candy:'软糖像素'}
 const valid=k=>styles.includes(k)?k:'natural'
 let value=valid(styles.includes(preview)?preview:read())
 let prevPixel=value==='natural'?(read(key+'-pixel')==='candy'||read()==='candy'?'candy':'pixel'):value
 // file: 的 origin 可能同为 null，链接还须核对协议、主机与本包路径。
 const appRoot=new URL(/\/(campus|court)\/(?:\w+\.html)?$/.test(location.pathname)?'../':'./',location.href)
 const local=dest=>dest.protocol===appRoot.protocol&&dest.host===appRoot.host&&dest.origin===appRoot.origin&&!dest.username&&!dest.password
 function carry(href){
  const dest=new URL(href,location.href)
  if(local(dest)&&(styles.includes(preview)||location.protocol==='file:'||valid(read())!==value||dest.searchParams.has('art')))dest.searchParams.set('art',value)
  return dest.href
 }
 function gameLink(e){
  if(e.defaultPrevented)return
  const a=e.target.closest?.('a[href]')
  if(!a||typeof a.href!=='string'||a.hasAttribute('download')||a.relList?.contains('external'))return
  const href=a.getAttribute('href').trim()
  if(!href||href.startsWith('#')||href.startsWith('?'))return
  let dest
  try{dest=new URL(a.href,location.href)}catch{return}
  if(!local(dest)||!dest.pathname.startsWith(appRoot.pathname))return
  const path=dest.pathname.slice(appRoot.pathname.length)
  if(!/^(?:campus\/(?:index\.html)?|court\/(?:(?:index|east|west)\.html)?)$/.test(path))return
  if(dest.hash&&dest.pathname===location.pathname&&dest.search===location.search)return
  const next=carry(dest)
  if(next!==dest.href)a.href=next
 }
 let update,toastTimer=0,lastSaved=read()
 function sync(){
  root.classList.toggle('jl-pixel',value!=='natural')
  root.classList.toggle('jl-candy',value==='candy')
  root.dataset.art=value
  for(const b of doc.querySelectorAll('[data-jl-art]')){
   b.setAttribute('aria-pressed',String(b.dataset.jlArt===value))
  }
  for(const c of doc.querySelectorAll('[data-artselect]'))c.value=value
  const element=doc.getElementById('artState')
  if(element)element.textContent=label[value]
 }
 function flash(text){
  let msg=doc.getElementById('artNote41')
  if(!msg){msg=doc.createElement('div');msg.id='artNote41';msg.setAttribute('role','status');doc.body.appendChild(msg)}
  msg.textContent=text;msg.hidden=false;clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{msg.hidden=true},1550)
 }
 function set(on,write=false,tell=false){
  const prev=value
  value=valid(on);sync()
  if(prev!==value&&update){
   try{
    if(update(value)===false)throw Error('本次未能切换画风')
   }catch(e){
    console.warn('画风切换',e.message)
    value=prev;sync()
    try{update(value)}catch{}
    flash('图形资源不足，保留原有画风')
    return false
   }
  }
  if(write){
   if(styles.includes(preview)){
    try{history.replaceState(history.state,'',carry(location.href))}catch{}
   }
   try{
    localStorage.setItem(key,value);lastSaved=value
    if(value!=='natural')localStorage.setItem(key+'-pixel',value)
   }
   catch{flash('本次已切换，浏览器没有保存偏好');return true}
  }
  if(value!=='natural')prevPixel=value
  if(tell)flash(value==='candy'?label[value]:label[value]+'画风')
  return true
 }
 global.JLArt={
  sync,carry,
  quiet:!!global.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  get pixel(){return value!=='natural'},
  get style(){return value},
  get candy(){return value==='candy'},
  choose:style=>set(style,true),
  bind:fn=>{update=fn;sync()},
  fallback:()=>{value='natural';sync();flash('图形资源不足，暂用自然画风')},
  // 以逻辑短边控制像素大小。不受系统缩放和物理转屏影响。
  fit(w,h,q,scale=1){
   if(!(w>0&&h>0&&Number.isFinite(w+h)))return [768,432]
   const short=Math.min(w,h),ratio=Math.max(w,h)/short
   const wish=[218,240,270][q]||240,normal=Math.max(1,Math.round(short/wish))
   const fit=short/normal
   let size=fit>=wish*.91&&fit<=wish*1.11?fit:wish
   size=Math.max(112,Math.min(short,Math.round(size*Math.max(.75,scale)),Math.round(720/ratio)))
   return [w,h].map(v=>2*Math.max(1,Math.min(720,Math.round(v*size/short))))
  },
  still(source){
   if(value==='natural')return source
   const copy=doc.createElement('canvas'),factor=Math.max(1,Math.min(5,Math.floor(1940/Math.max(source.width,source.height))))
   copy.width=source.width*factor;copy.height=source.height*factor
   const g=copy.getContext('2d',{alpha:false});g.imageSmoothingEnabled=false
   g.drawImage(source,0,0,copy.width,copy.height)
   return copy
  }
 }
 // 画风直达链接不写存档。首页进入游戏、在 file: 页面切换入口时保留预览。
 doc.addEventListener('click',e=>{
  gameLink(e)
  const b=e.target.closest?.('[data-jl-art]')
  if(!b)return
  e.stopPropagation();set(b.dataset.jlArt,true)
 },true)
 doc.addEventListener('change',e=>{
  if(e.target.matches('[data-artselect]'))set(e.target.value,true)
 })
 global.addEventListener('keydown',e=>{
  if(e.code!=='KeyP'||!e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||
   e.target.closest?.('input:not([type=button]),textarea,[contenteditable="true"]')||doc.querySelector('#piano:not([hidden])'))return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)set(value==='natural'?prevPixel:'natural',true,true)
 },true)
 global.addEventListener('storage',e=>{
  if(e.key===key){lastSaved=e.newValue;set(lastSaved)}
 })
 global.addEventListener('pageshow',()=>{
  const s=read()
  if(lastSaved!==s){lastSaved=s;set(s)}
  sync()
 })
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',sync,{once:true})
 sync()
})(window)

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
window.JLFrames={"gate":"roll/gate-3b85cd9f3228.jpg","badge":"roll/badge-52d019e047c5.jpg","sky":"roll/sky-cb04d76aca13.jpg","arc":"roll/arc-bc6f14f2ef20.jpg","hall":"roll/hall-defb3fea09e4.jpg","desk":"roll/desk-a82af58680be.jpg","note":"roll/note-d36bece36cff.jpg","between":"roll/between-e7fbc0085ae6.jpg","canopy":"roll/canopy-0ee0f0802995.jpg","bridge":"roll/bridge-3587fe1968ee.jpg","physics":"roll/physics-306efb4b62f0.jpg","west":"roll/west-3bdde3b930fe.jpg","shelves":"roll/shelves-71e88b537360.jpg","lunch":"roll/lunch-b0fa911fe3c2.jpg","prints":"roll/prints-58b986e74259.jpg","dome":"roll/dome-bb7c46ef6972.jpg","water":"roll/water-e84afdf86c4d.jpg","red":"roll/red-d58eba662aa8.jpg","shuttle":"roll/shuttle-0a69e6e1de30.jpg","spin":"roll/spin-23df7f824c0b.jpg","hoops":"roll/hoops-9226d91a5672.jpg","field":"roll/field-9452ab19be59.jpg","stage":"roll/stage-c24b0ea92014.jpg","sunset":"roll/sunset-7d933db9cec8.jpg"}
;
window.JLCatalog={"bins":{"manifest":["assets/manifest-08a7145e7581.bin",12227777,1],"E_shell":["assets/E_shell-a1998370ec2f.bin",677560,1],"E_f1":["assets/E_f1-ee2d9497e4ab.bin",42944,1],"furniture":["assets/furniture-2d483b63a7e6.bin",5874788,1],"G_shell":["assets/G_shell-e88c2b5da3bb.bin",4638176,1],"windows":["assets/windows-dd1c7949e0c2.bin",2138888,1],"land":["assets/land-bcae32acd604.bin",23157672,1],"kit":["assets/kit-c5bb9daacbe0.bin",6447428,1],"G_f1":["assets/G_f1-a3a157037f68.bin",1081760,1],"books":["assets/books-c4593c4475ae.bin",11409312,1],"G_f2":["assets/G_f2-4ac9a874aad1.bin",1074304,1],"G_f3":["assets/G_f3-7df1b0bbe8bd.bin",1063792,1],"G_f4":["assets/G_f4-0f1212aae71e.bin",1127216,1],"G_f5":["assets/G_f5-d94da9ad8145.bin",816240,1],"L_shell":["assets/L_shell-f39cab66b91c.bin",1810864,1],"L_f1":["assets/L_f1-53c56c35c13f.bin",463728,1],"L_f2":["assets/L_f2-4db6ecc22a98.bin",328744,1],"L_f3":["assets/L_f3-20e39efbc2eb.bin",327064,1],"L_f4":["assets/L_f4-e86d15eb01e8.bin",465320,1],"L_f5":["assets/L_f5-893f3b1e95f1.bin",174792,1],"T1_shell":["assets/T1_shell-cab49695e0f0.bin",2229920,1],"T1_f1":["assets/T1_f1-7a9307dc3347.bin",890624,1],"T1_f2":["assets/T1_f2-5b8898b1ee65.bin",926544,1],"T1_f3":["assets/T1_f3-920d0c08a342.bin",793424,1],"T1_f4":["assets/T1_f4-380306815ec9.bin",798296,1],"T1_f5":["assets/T1_f5-884b81b36806.bin",762792,1],"T2_shell":["assets/T2_shell-1f50ae01b69e.bin",2276432,1],"T2_f1":["assets/T2_f1-b796a186674c.bin",1070960,1],"T2_f2":["assets/T2_f2-ec192e0df828.bin",1337264,1],"T2_f3":["assets/T2_f3-e1c23ffa7599.bin",719712,1],"T2_f4":["assets/T2_f4-ffbd3e810665.bin",1166856,1],"T2_f5":["assets/T2_f5-bbff9bd279c3.bin",672080,1],"T3_shell":["assets/T3_shell-9b3c51dae3f5.bin",2257664,1],"T3_f1":["assets/T3_f1-f07b5c9d95dc.bin",927720,1],"T3_f2":["assets/T3_f2-78a2c4c73690.bin",966496,1],"T3_f3":["assets/T3_f3-ac92bce8235a.bin",843168,1],"T3_f4":["assets/T3_f4-02e2f60a9110.bin",848696,1],"T3_f5":["assets/T3_f5-6b05872696f6.bin",758984,1],"X_shell":["assets/X_shell-482d0a6ea54f.bin",2328376,1],"X_f1":["assets/X_f1-5926b83e2489.bin",783000,1],"X_f2":["assets/X_f2-7a94e5bad0cb.bin",985384,1],"X_f3":["assets/X_f3-180a23e3aa66.bin",805744,1],"X_f4":["assets/X_f4-fd9ca8d6f3a9.bin",857184,1],"D_shell":["assets/D_shell-078dc4766f8b.bin",866360,1],"D_f1":["assets/D_f1-1cae55fbb240.bin",1625996,1],"D_f2":["assets/D_f2-a688d83cef8c.bin",492328,1],"D_f3":["assets/D_f3-46dc8b3e0055.bin",463016,1],"N_shell":["assets/N_shell-8c8f39b21583.bin",1749120,1],"N_f1":["assets/N_f1-55dd14aadd89.bin",337280,1],"N_f2":["assets/N_f2-87f2fab56f6d.bin",355752,1],"N_f3":["assets/N_f3-3eaf342ae2c4.bin",369736,1],"N_f4":["assets/N_f4-7810006da1ee.bin",393624,1],"N_f5":["assets/N_f5-67eb3ce8579c.bin",387256,1],"S_shell":["assets/S_shell-b459b9c5529f.bin",1553280,1],"S_f1":["assets/S_f1-1ae388db2ddb.bin",312800,1],"S_f2":["assets/S_f2-f47f7e6160ee.bin",331272,1],"S_f3":["assets/S_f3-58df4b7376dd.bin",345256,1],"S_f4":["assets/S_f4-a30b830c4e28.bin",369144,1],"S_f5":["assets/S_f5-92883ba290c0.bin",362776,1],"A_shell":["assets/A_shell-cd4f8cbaf9a6.bin",954664,1],"A_f1":["assets/A_f1-b8c45faf37f4.bin",247768,1],"A_f2":["assets/A_f2-6683af5ad50a.bin",292968,1],"A_f3":["assets/A_f3-441dd5c7bfe7.bin",376824,1],"A_f4":["assets/A_f4-cff6e30afd1f.bin",270960,1],"C_shell":["assets/C_shell-1097c336e4d9.bin",206344,1],"C_f1":["assets/C_f1-a3bc94e6967b.bin",38048,1],"P_f1":["assets/P_f1-9d3dd74d90a0.bin",42160,1],"P_shell":["assets/P_shell-ad4f3e85f3b7.bin",1535736,1],"P_f2":["assets/P_f2-a25d44b1616e.bin",29552,1],"P_f3":["assets/P_f3-b3cfb54e3bb6.bin",95504,1],"K_shell":["assets/K_shell-3eba4a17abd3.bin",1846032,1],"K_f1":["assets/K_f1-514521189ddb.bin",1449056,1],"K_f2":["assets/K_f2-9c4f82a4e2ce.bin",511648,1],"KW_shell":["assets/KW_shell-0f124bece262.bin",283776,1],"KW_f1":["assets/KW_f1-988a0ec2a57a.bin",1605864,1],"KE_shell":["assets/KE_shell-09f71dcb4b58.bin",219992,1],"KE_f1":["assets/KE_f1-a3dd53538caa.bin",539296,1],"Y_shell":["assets/Y_shell-3402ee99ad56.bin",692544,1],"Y_f1":["assets/Y_f1-6ac1425589a1.bin",412528,1],"Y_f2":["assets/Y_f2-4b57994e8976.bin",159776,1],"H_shell":["assets/H_shell-47fac904fdf6.bin",1044944,1],"H_f1":["assets/H_f1-756bc1bc134b.bin",187352,1],"H_f2":["assets/H_f2-9d834ae0c00e.bin",15504,1],"F_shell":["assets/F_shell-881650d1ed97.bin",366192,1],"F_f1":["assets/F_f1-031075c2cf9f.bin",205888,1],"U_shell":["assets/U_shell-574e2fcb3273.bin",194480,1],"U_f1":["assets/U_f1-12731f10c409.bin",54368,1],"B_f1":["assets/B_f1-57ad784b26e9.bin",475320,1],"B_shell":["assets/B_shell-96b8f7480661.bin",1149792,1],"B_f2":["assets/B_f2-7f79cd38419c.bin",10608,1],"R_shell":["assets/R_shell-eae54ff265ef.bin",3943152,1],"R_f2":["assets/R_f2-fcec5e55273c.bin",148056,1],"R_f1":["assets/R_f1-4c6df5a1934e.bin",1304488,1],"R_f5":["assets/R_f5-da2207d3248d.bin",4080,1],"R_f3":["assets/R_f3-2c28b7f9c949.bin",89104,1],"R_f4":["assets/R_f4-c2f9df501680.bin",39440,1],"trees":["assets/trees-f6c12f102355.bin",1446796,1],"distance":["assets/distance-505d4f61f7fc.bin",2487452,1],"bake":["assets/bake-357f30d7e2b7.bin",16777216,1],"paint8":["assets/paint8-f4f82def4992.bin",4194304,1],"mate-flight":["assets/mate-flight-a391981426c6.bin",41916,1],"mate-frog":["assets/mate-frog-4968d9cd290f.bin",587352,1],"mate-student":["assets/mate-student-9604cd062639.bin",256972,1],"mate-pigeon":["assets/mate-pigeon-b74269105286.bin",498272,1],"mate-host4":["assets/mate-host4-d0bed139e3b2.bin",2560824,1],"mate-easy4":["assets/mate-easy4-e1dafc47606a.bin",1443064,1],"mate-host5":["assets/mate-host5-d338a0d3b5a3.bin",1828912,1],"mate-easy5":["assets/mate-easy5-d338a0d3b5a3.bin",1828912,1],"mate-host6":["assets/mate-host6-712d1c00cbca.bin",4508104,1],"mate-easy6":["assets/mate-easy6-8b4438763567.bin",2542464,1],"mate-host7":["assets/mate-host7-981d4d181f9e.bin",2707296,1],"mate-easy7":["assets/mate-easy7-4dbd6aa4049d.bin",1532704,1],"mate-host8":["assets/mate-host8-ecf8d4f10f56.bin",4152304,1],"mate-easy8":["assets/mate-easy8-195fdeb4c2a3.bin",2403272,1],"mate-host224":["assets/mate-host224-6d9048969ec8.bin",2709864,1],"mate-easy224":["assets/mate-easy224-7ac777f5108d.bin",1508856,1],"mate-host226":["assets/mate-host226-485b5a47f469.bin",4657144,1],"mate-easy226":["assets/mate-easy226-903005266a7f.bin",2608256,1],"mate-host254":["assets/mate-host254-82963dd6626c.bin",2560824,1],"mate-easy254":["assets/mate-easy254-88ce216bed51.bin",1443064,1],"mate-host256":["assets/mate-host256-5aa41152e8f7.bin",4508104,1],"mate-easy256":["assets/mate-easy256-602ebce74371.bin",2542464,1],"mate-host257":["assets/mate-host257-70523c842329.bin",2707296,1],"mate-easy257":["assets/mate-easy257-46ed100fdf84.bin",1532704,1],"mate-host258":["assets/mate-host258-1f47ee3cc62c.bin",4152304,1],"mate-easy258":["assets/mate-easy258-76325648a8a9.bin",2403272,1],"mate-host2504":["assets/mate-host2504-e8f6df30feab.bin",2709864,1],"mate-easy2504":["assets/mate-easy2504-23041bd0f201.bin",1508856,1],"mate-host2506":["assets/mate-host2506-3fa97879da01.bin",4657144,1],"mate-easy2506":["assets/mate-easy2506-2eb6152c3c2b.bin",2608256,1],"mate-host204":["assets/mate-host204-27edeeba4fc9.bin",2560824,1],"mate-easy204":["assets/mate-easy204-d48a3453138f.bin",1443064,1],"mate-host206":["assets/mate-host206-3c58c58874fa.bin",4508104,1],"mate-easy206":["assets/mate-easy206-de47bd3a4ba1.bin",2542464,1],"mate-host207":["assets/mate-host207-4dae48666251.bin",2707296,1],"mate-easy207":["assets/mate-easy207-0c77e88397b7.bin",1532704,1],"mate-host208":["assets/mate-host208-f04d172de168.bin",4152304,1],"mate-easy208":["assets/mate-easy208-341d4e8965ae.bin",2403272,1],"mate-host2204":["assets/mate-host2204-7ea13f265615.bin",2560824,1],"mate-easy2204":["assets/mate-easy2204-ab962faa75ec.bin",1443064,1],"mate-host2206":["assets/mate-host2206-649622493497.bin",4508104,1],"mate-easy2206":["assets/mate-easy2206-2a2afb347bfb.bin",2542464,1],"mate-host2207":["assets/mate-host2207-bdc6df808d5e.bin",2707296,1],"mate-easy2207":["assets/mate-easy2207-0b6dddc266c3.bin",1532704,1],"mate-host2208":["assets/mate-host2208-d40c600c53f1.bin",4152304,1],"mate-easy2208":["assets/mate-easy2208-443ee1b8ca9c.bin",2403272,1],"mate-host234":["assets/mate-host234-0fbb48e0b4e3.bin",2560824,1],"mate-easy234":["assets/mate-easy234-cd07d00a11d7.bin",1443064,1],"mate-host236":["assets/mate-host236-4443b7c59a0a.bin",4508104,1],"mate-easy236":["assets/mate-easy236-e0cc0789eb65.bin",2542464,1],"mate-host237":["assets/mate-host237-4dae48666251.bin",2707296,1],"mate-easy237":["assets/mate-easy237-0c77e88397b7.bin",1532704,1],"mate-host238":["assets/mate-host238-f04d172de168.bin",4152304,1],"mate-easy238":["assets/mate-easy238-341d4e8965ae.bin",2403272,1],"mate-host2307":["assets/mate-host2307-4dae48666251.bin",2707296,1],"mate-easy2307":["assets/mate-easy2307-0c77e88397b7.bin",1532704,1],"mate-host2308":["assets/mate-host2308-f04d172de168.bin",4152304,1],"mate-easy2308":["assets/mate-easy2308-341d4e8965ae.bin",2403272,1],"mate-host244":["assets/mate-host244-bad484f7473a.bin",2560824,1],"mate-easy244":["assets/mate-easy244-676043c9f74e.bin",1443064,1],"mate-host246":["assets/mate-host246-5c802a2e4a00.bin",4508104,1],"mate-easy246":["assets/mate-easy246-005795594e3d.bin",2542464,1],"mate-host247":["assets/mate-host247-54e1e37d475b.bin",2707296,1],"mate-easy247":["assets/mate-easy247-cdea63c99c98.bin",1532704,1],"mate-host248":["assets/mate-host248-de064a43aee7.bin",4152304,1],"mate-easy248":["assets/mate-easy248-7b43f431f6c0.bin",2403272,1],"mate-host2407":["assets/mate-host2407-54e1e37d475b.bin",2707296,1],"mate-easy2407":["assets/mate-easy2407-cdea63c99c98.bin",1532704,1],"mate-host2408":["assets/mate-host2408-de064a43aee7.bin",4152304,1],"mate-easy2408":["assets/mate-easy2408-7b43f431f6c0.bin",2403272,1],"audio":["assets/audio-e1fdcd156e66.bin",1206621,0],"mate-calls":["assets/mate-calls-c110c4364752.bin",36612,0]},"images":{"tiles":["assets/tiles0-f39d446943da.webp","assets/tiles1-0a68824cad1b.webp","assets/tiles2-626f4f97352c.webp","assets/tiles3-fee3fc2c91ac.webp","assets/tiles4-0f49244e9408.webp","assets/tiles5-4516bf59996f.webp","assets/tiles6-3e2d0f7477a8.webp","assets/tiles7-af873588dfea.webp","assets/tiles8-24888dad15fd.webp","assets/tiles9-776cb3c60907.webp","assets/tiles10-8cab569e8169.webp"],"graphic":["assets/graphic0-4e46a346b72f.webp","assets/graphic1-986f2bfea743.webp","assets/graphic2-f5b16536b1b9.webp"],"foliage":["assets/foliage0-5bcb77c04965.webp","assets/foliage1-ee9070dabd3e.webp"],"paint":["assets/paint0-5b1de559e8df.png"],"mate-crest4":"assets/mate-crest4-a940c5d20500.png","mate-crest6":"assets/mate-crest6-c3223ce799e0.png","mate-crest7":"assets/mate-crest7-91b0eec4b2ad.png","mate-crest8":"assets/mate-crest8-33592f27f1ba.png","mate-crest224":"assets/mate-crest224-208eb83ae72b.png","mate-crest226":"assets/mate-crest226-2b6c3c8a323e.png","mate-crest254":"assets/mate-crest254-41f87c4b47eb.png","mate-crest256":"assets/mate-crest256-6d3e5e058d3a.png","mate-crest257":"assets/mate-crest257-46f34de5a457.png","mate-crest258":"assets/mate-crest258-041288bd61a1.png","mate-crest2504":"assets/mate-crest2504-67fc50148579.png","mate-crest2506":"assets/mate-crest2506-da47c8896f88.png","mate-crest204":"assets/mate-crest204-dd4b2f871aff.png","mate-crest206":"assets/mate-crest206-61b27309578e.png","mate-crest207":"assets/mate-crest207-568c79499eda.png","mate-crest208":"assets/mate-crest208-923734def2d2.png","mate-crest2204":"assets/mate-crest2204-97dca7ea9c38.png","mate-crest2206":"assets/mate-crest2206-0ebee6fae793.png","mate-crest2207":"assets/mate-crest2207-101a6cec4bda.png","mate-crest2208":"assets/mate-crest2208-848cc98de07e.png","mate-crest234":"assets/mate-crest234-5f1d2ab7402a.png","mate-crest236":"assets/mate-crest236-2fc30f26da61.png","mate-crest237":"assets/mate-crest237-81ee2cb8cc46.png","mate-crest238":"assets/mate-crest238-09bd9a31ba31.png","mate-crest2307":"assets/mate-crest2307-1c3bbc04cebd.png","mate-crest2308":"assets/mate-crest2308-c6b0a39fe3a5.png","mate-crest244":"assets/mate-crest244-c35e73d5ca4a.png","mate-crest246":"assets/mate-crest246-0c45b811b57d.png","mate-crest247":"assets/mate-crest247-9db746e02f88.png","mate-crest248":"assets/mate-crest248-e29f9441b6d6.png","mate-crest2407":"assets/mate-crest2407-4ee4dc91c2a9.png","mate-crest2408":"assets/mate-crest2408-c3de08dbc6a8.png"},"sounds":{"audio":[["yard",0,600547],["room",600547,348569],["sole0",949116,4014],["sole1",953130,4014],["sole2",957144,4014],["sole3",961158,4014],["sole4",965172,4014],["sole5",969186,4014],["sole6",973200,4014],["sole7",977214,4014],["door",981228,8821],["close",990049,7567],["light",997616,4432],["off",1002048,5477],["curtain",1007525,13000],["book",1020525,11119],["page",1031644,11537],["seat",1043181,12582],["stand",1055763,10075],["chalk",1065838,2551],["wipe",1068389,5268],["bell",1073657,75233],["laugh",1148890,57731]],"mate-calls":[["coo",0,19628],["wings",19628,10604],["seeds",30232,6380]]},"groups":{"assets/frontA-25f285159786.bin":[980763,[["assets/G_shell-e88c2b5da3bb.bin",0,270008],["assets/R_shell-eae54ff265ef.bin",270008,154862],["assets/L_shell-f39cab66b91c.bin",424870,111106],["assets/T1_shell-cab49695e0f0.bin",535976,102192],["assets/P_shell-ad4f3e85f3b7.bin",638168,93492],["assets/H_shell-47fac904fdf6.bin",731660,76280],["assets/E_shell-a1998370ec2f.bin",807940,54081],["assets/A_shell-cd4f8cbaf9a6.bin",862021,50599],["assets/D_shell-078dc4766f8b.bin",912620,36410],["assets/KW_shell-0f124bece262.bin",949030,17554],["assets/KE_shell-09f71dcb4b58.bin",966584,14179]]],"assets/frontB-017628caef51.bin":[812649,[["assets/K_shell-3eba4a17abd3.bin",0,194912],["assets/X_shell-482d0a6ea54f.bin",194912,124696],["assets/T2_shell-1f50ae01b69e.bin",319608,109192],["assets/T3_shell-9b3c51dae3f5.bin",428800,101044],["assets/N_shell-8c8f39b21583.bin",529844,76456],["assets/S_shell-b459b9c5529f.bin",606300,72892],["assets/B_shell-96b8f7480661.bin",679192,50729],["assets/Y_shell-3402ee99ad56.bin",729921,37582],["assets/F_shell-881650d1ed97.bin",767503,18785],["assets/C_shell-1097c336e4d9.bin",786288,15505],["assets/U_shell-574e2fcb3273.bin",801793,10856]]],"assets/cloth-e8b8c464d0ee.bin":[1157990,[["assets/tiles0-f39d446943da.webp",0,526],["assets/tiles1-0a68824cad1b.webp",526,4112],["assets/tiles2-626f4f97352c.webp",4638,78894],["assets/tiles3-fee3fc2c91ac.webp",83532,83254],["assets/tiles4-0f49244e9408.webp",166786,74562],["assets/tiles5-4516bf59996f.webp",241348,23818],["assets/tiles6-3e2d0f7477a8.webp",265166,52020],["assets/tiles7-af873588dfea.webp",317186,63320],["assets/tiles8-24888dad15fd.webp",380506,81756],["assets/tiles9-776cb3c60907.webp",462262,50442],["assets/tiles10-8cab569e8169.webp",512704,10368],["assets/graphic1-986f2bfea743.webp",523072,30930],["assets/graphic2-f5b16536b1b9.webp",554002,5300],["assets/foliage0-5bcb77c04965.webp",559302,527944],["assets/foliage1-ee9070dabd3e.webp",1087246,70744]]]},"diffs":{"mate-host254":"mate-host4","mate-easy254":"mate-easy4","mate-host256":"mate-host6","mate-easy256":"mate-easy6","mate-host257":"mate-host7","mate-easy257":"mate-easy7","mate-host258":"mate-host8","mate-easy258":"mate-easy8","mate-host2504":"mate-host224","mate-easy2504":"mate-easy224","mate-host2506":"mate-host226","mate-easy2506":"mate-easy226","mate-host204":"mate-host4","mate-easy204":"mate-easy4","mate-host206":"mate-host6","mate-easy206":"mate-easy6","mate-host207":"mate-host7","mate-easy207":"mate-easy7","mate-host208":"mate-host8","mate-easy208":"mate-easy8","mate-host2204":"mate-host4","mate-easy2204":"mate-easy4","mate-host2206":"mate-host6","mate-easy2206":"mate-easy6","mate-host2207":"mate-host7","mate-easy2207":"mate-easy7","mate-host2208":"mate-host8","mate-easy2208":"mate-easy8","mate-host234":"mate-host4","mate-easy234":"mate-easy4","mate-host236":"mate-host6","mate-easy236":"mate-easy6","mate-host237":"mate-host7","mate-easy237":"mate-easy7","mate-host238":"mate-host8","mate-easy238":"mate-easy8","mate-host2307":"mate-host7","mate-easy2307":"mate-easy7","mate-host2308":"mate-host8","mate-easy2308":"mate-easy8","mate-host244":"mate-host4","mate-easy244":"mate-easy4","mate-host246":"mate-host6","mate-easy246":"mate-easy6","mate-host247":"mate-host7","mate-easy247":"mate-easy7","mate-host248":"mate-host8","mate-easy248":"mate-easy8","mate-host2407":"mate-host7","mate-easy2407":"mate-easy7","mate-host2408":"mate-host8","mate-easy2408":"mate-easy8"}}
;
/* GitHub Pages 只读分区。带内容摘要的文件可以跨页面复用浏览器缓存。
   流式读取按进度续时，移动 WebKit 给大分区留出单独的下载时间。 */
(function(scope){
'use strict'
const {images,bins,sounds}=scope.JLCatalog
const inflight=new Map(),recovering=new Set(),progress=new Map()
const loading=document.getElementById('loading')
let note=null,last=0,first=performance.now(),hidden=false
function show(force=false){
 if(hidden)return
 if(!loading||loading.hidden||document.getElementById('restHelp')){
  progress.clear();hidden=true;return
 }
 const now=performance.now()
 if(!force&&(now-last<300||now-first<1100))return
 last=now
 if(!note){
  note=document.createElement('small')
  note.id='netProgress'
  note.setAttribute('aria-live','off')
  loading.appendChild(note)
 }
 let got=0
 for(const bytes of progress.values())got+=bytes
 const amount=got>0?('已读取 '+(got/1048576).toFixed(1)+' MB'):'正在连接'
 if(!note.isConnected)loading.appendChild(note)
 scope.dispatchEvent(new Event('jl-progress-51'))
 note.textContent=waiting51?'下载已暂停，已读取的部分会保留　·　'+amount:navigator.onLine===false?(recovering.size?'有资源没找到，正在重试':'正在读取本机资源　·　'+amount):recovering.size?'网络有波动，正在重试　·　'+amount:amount
}
function pause(ms,watch=false){
 return new Promise(resolve=>{
  let t=setTimeout(done,ms)
  function done(){
   clearTimeout(t);scope.removeEventListener('online',done);resolve()
  }
  if(watch)scope.addEventListener('online',done,{once:true})
 })
}
// 大网格的清单含准确解压长度。分块写入最终缓冲，不用 Response 在
// 连续切楼时再拼出一整份楼层、地形或光照。超长、截断、校验失败一律重试。
async function collectBytes(stream,n){
 if(!n||n<131072||typeof stream.getReader!=='function')return new Response(stream).arrayBuffer()
 if(!Number.isSafeInteger(n)||n>67108864)throw Error('资源长度异常')
 const out=new Uint8Array(n),reader=stream.getReader()
 let offset=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(value.byteLength>n-offset)throw Error('传输超出清单')
   out.set(value,offset);offset+=value.byteLength
  }
  if(offset!==n)throw Error('传输未完成')
  return out.buffer
 }catch(e){reader.cancel().catch(()=>{});throw e}
 finally{reader.releaseLock()}
}
// 单独处理 iPhone 和 iPad 的分区，避免下载流与原生解压流组合时的停顿。
// 单块写入目标缓冲，耗时较长时把主线程交回页面处理触控和绘制。
const apple=!!scope.navigator&&(/iP(?:hone|ad|od)/i.test(scope.navigator.userAgent)||
 (scope.navigator.platform==='MacIntel'||/Macintosh/.test(scope.navigator.userAgent))&&scope.navigator.maxTouchPoints>1)
/*
(The MIT License)

Copyright (C) 2014-2017 by Vitaly Puzrin and Andrei Tuputcyn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
// (C) 1995-2013 Jean-loup Gailly and Mark Adler
// (C) 2014-2017 Vitaly Puzrin and Andrey Tupitsin
//
// This software is provided 'as-is', without any express or implied
// warranty. In no event will the authors be held liable for any damages
// arising from the use of this software.
//
// Permission is granted to anyone to use this software for any purpose,
// including commercial applications, and to alter it and redistribute it
// freely, subject to the following restrictions:
//
// 1. The origin of this software must not be misrepresented; you must not
//   claim that you wrote the original software. If you use this software
//   in a product, an acknowledgment in the product documentation would be
//   appreciated but is not required.
// 2. Altered source versions must be plainly marked as such, and must not be
//   misrepresented as being the original software.
// 3. This notice may not be removed or altered from any source distribution.
const JLInflator=apple&&(function(module,exports){
/*! pako 2.1.0 (github.com/nodeca/pako) @license (MIT AND Zlib) · header adapted for offline bundle */
!function(e,t){"object"==typeof exports&&"undefined"!=typeof module?t(exports):"function"==typeof define&&define.amd?define(["exports"],t):t((e="undefined"!=typeof globalThis?globalThis:e||self).pako={})}(this,(function(e){"use strict";var t=(e,t,i,n)=>{let a=65535&e|0,r=e>>>16&65535|0,o=0;for(;0!==i;){o=i>2e3?2e3:i,i-=o;do{a=a+t[n++]|0,r=r+a|0}while(--o);a%=65521,r%=65521}return a|r<<16|0};const i=new Uint32Array((()=>{let e,t=[];for(var i=0;i<256;i++){e=i;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[i]=e}return t})());var n=(e,t,n,a)=>{const r=i,o=a+n;e^=-1;for(let i=a;i<o;i++)e=e>>>8^r[255&(e^t[i])];return-1^e};const a=16209;var r=function(e,t){let i,n,r,o,s,l,d,f,c,h,u,w,b,m,k,_,g,p,v,x,y,E,R,A;const Z=e.state;i=e.next_in,R=e.input,n=i+(e.avail_in-5),r=e.next_out,A=e.output,o=r-(t-e.avail_out),s=r+(e.avail_out-257),l=Z.dmax,d=Z.wsize,f=Z.whave,c=Z.wnext,h=Z.window,u=Z.hold,w=Z.bits,b=Z.lencode,m=Z.distcode,k=(1<<Z.lenbits)-1,_=(1<<Z.distbits)-1;e:do{w<15&&(u+=R[i++]<<w,w+=8,u+=R[i++]<<w,w+=8),g=b[u&k];t:for(;;){if(p=g>>>24,u>>>=p,w-=p,p=g>>>16&255,0===p)A[r++]=65535&g;else{if(!(16&p)){if(0==(64&p)){g=b[(65535&g)+(u&(1<<p)-1)];continue t}if(32&p){Z.mode=16191;break e}e.msg="invalid literal/length code",Z.mode=a;break e}v=65535&g,p&=15,p&&(w<p&&(u+=R[i++]<<w,w+=8),v+=u&(1<<p)-1,u>>>=p,w-=p),w<15&&(u+=R[i++]<<w,w+=8,u+=R[i++]<<w,w+=8),g=m[u&_];i:for(;;){if(p=g>>>24,u>>>=p,w-=p,p=g>>>16&255,!(16&p)){if(0==(64&p)){g=m[(65535&g)+(u&(1<<p)-1)];continue i}e.msg="invalid distance code",Z.mode=a;break e}if(x=65535&g,p&=15,w<p&&(u+=R[i++]<<w,w+=8,w<p&&(u+=R[i++]<<w,w+=8)),x+=u&(1<<p)-1,x>l){e.msg="invalid distance too far back",Z.mode=a;break e}if(u>>>=p,w-=p,p=r-o,x>p){if(p=x-p,p>f&&Z.sane){e.msg="invalid distance too far back",Z.mode=a;break e}if(y=0,E=h,0===c){if(y+=d-p,p<v){v-=p;do{A[r++]=h[y++]}while(--p);y=r-x,E=A}}else if(c<p){if(y+=d+c-p,p-=c,p<v){v-=p;do{A[r++]=h[y++]}while(--p);if(y=0,c<v){p=c,v-=p;do{A[r++]=h[y++]}while(--p);y=r-x,E=A}}}else if(y+=c-p,p<v){v-=p;do{A[r++]=h[y++]}while(--p);y=r-x,E=A}for(;v>2;)A[r++]=E[y++],A[r++]=E[y++],A[r++]=E[y++],v-=3;v&&(A[r++]=E[y++],v>1&&(A[r++]=E[y++]))}else{y=r-x;do{A[r++]=A[y++],A[r++]=A[y++],A[r++]=A[y++],v-=3}while(v>2);v&&(A[r++]=A[y++],v>1&&(A[r++]=A[y++]))}break}}break}}while(i<n&&r<s);v=w>>3,i-=v,w-=v<<3,u&=(1<<w)-1,e.next_in=i,e.next_out=r,e.avail_in=i<n?n-i+5:5-(i-n),e.avail_out=r<s?s-r+257:257-(r-s),Z.hold=u,Z.bits=w};const o=15,s=new Uint16Array([3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0]),l=new Uint8Array([16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,72,78]),d=new Uint16Array([1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0]),f=new Uint8Array([16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64]);var c=(e,t,i,n,a,r,c,h)=>{const u=h.bits;let w,b,m,k,_,g,p=0,v=0,x=0,y=0,E=0,R=0,A=0,Z=0,S=0,T=0,O=null;const U=new Uint16Array(16),D=new Uint16Array(16);let I,B,N,C=null;for(p=0;p<=o;p++)U[p]=0;for(v=0;v<n;v++)U[t[i+v]]++;for(E=u,y=o;y>=1&&0===U[y];y--);if(E>y&&(E=y),0===y)return a[r++]=20971520,a[r++]=20971520,h.bits=1,0;for(x=1;x<y&&0===U[x];x++);for(E<x&&(E=x),Z=1,p=1;p<=o;p++)if(Z<<=1,Z-=U[p],Z<0)return-1;if(Z>0&&(0===e||1!==y))return-1;for(D[1]=0,p=1;p<o;p++)D[p+1]=D[p]+U[p];for(v=0;v<n;v++)0!==t[i+v]&&(c[D[t[i+v]]++]=v);if(0===e?(O=C=c,g=20):1===e?(O=s,C=l,g=257):(O=d,C=f,g=0),T=0,v=0,p=x,_=r,R=E,A=0,m=-1,S=1<<E,k=S-1,1===e&&S>852||2===e&&S>592)return 1;for(;;){I=p-A,c[v]+1<g?(B=0,N=c[v]):c[v]>=g?(B=C[c[v]-g],N=O[c[v]-g]):(B=96,N=0),w=1<<p-A,b=1<<R,x=b;do{b-=w,a[_+(T>>A)+b]=I<<24|B<<16|N|0}while(0!==b);for(w=1<<p-1;T&w;)w>>=1;if(0!==w?(T&=w-1,T+=w):T=0,v++,0==--U[p]){if(p===y)break;p=t[i+c[v]]}if(p>E&&(T&k)!==m){for(0===A&&(A=E),_+=x,R=p-A,Z=1<<R;R+A<y&&(Z-=U[R+A],!(Z<=0));)R++,Z<<=1;if(S+=1<<R,1===e&&S>852||2===e&&S>592)return 1;m=T&k,a[m]=E<<24|R<<16|_-r|0}}return 0!==T&&(a[_+T]=p-A<<24|64<<16|0),h.bits=E,0},h={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_MEM_ERROR:-4,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8};const{Z_FINISH:u,Z_BLOCK:w,Z_TREES:b,Z_OK:m,Z_STREAM_END:k,Z_NEED_DICT:_,Z_STREAM_ERROR:g,Z_DATA_ERROR:p,Z_MEM_ERROR:v,Z_BUF_ERROR:x,Z_DEFLATED:y}=h,E=16180,R=16190,A=16191,Z=16192,S=16194,T=16199,O=16200,U=16206,D=16209,I=e=>(e>>>24&255)+(e>>>8&65280)+((65280&e)<<8)+((255&e)<<24);function B(){this.strm=null,this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new Uint16Array(320),this.work=new Uint16Array(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}const N=e=>{if(!e)return 1;const t=e.state;return!t||t.strm!==e||t.mode<E||t.mode>16211?1:0},C=e=>{if(N(e))return g;const t=e.state;return e.total_in=e.total_out=t.total=0,e.msg="",t.wrap&&(e.adler=1&t.wrap),t.mode=E,t.last=0,t.havedict=0,t.flags=-1,t.dmax=32768,t.head=null,t.hold=0,t.bits=0,t.lencode=t.lendyn=new Int32Array(852),t.distcode=t.distdyn=new Int32Array(592),t.sane=1,t.back=-1,m},z=e=>{if(N(e))return g;const t=e.state;return t.wsize=0,t.whave=0,t.wnext=0,C(e)},F=(e,t)=>{let i;if(N(e))return g;const n=e.state;return t<0?(i=0,t=-t):(i=5+(t>>4),t<48&&(t&=15)),t&&(t<8||t>15)?g:(null!==n.window&&n.wbits!==t&&(n.window=null),n.wrap=i,n.wbits=t,z(e))},L=(e,t)=>{if(!e)return g;const i=new B;e.state=i,i.strm=e,i.window=null,i.mode=E;const n=F(e,t);return n!==m&&(e.state=null),n};let M,H,j=!0;const K=e=>{if(j){M=new Int32Array(512),H=new Int32Array(32);let t=0;for(;t<144;)e.lens[t++]=8;for(;t<256;)e.lens[t++]=9;for(;t<280;)e.lens[t++]=7;for(;t<288;)e.lens[t++]=8;for(c(1,e.lens,0,288,M,0,e.work,{bits:9}),t=0;t<32;)e.lens[t++]=5;c(2,e.lens,0,32,H,0,e.work,{bits:5}),j=!1}e.lencode=M,e.lenbits=9,e.distcode=H,e.distbits=5},P=(e,t,i,n)=>{let a;const r=e.state;return null===r.window&&(r.wsize=1<<r.wbits,r.wnext=0,r.whave=0,r.window=new Uint8Array(r.wsize)),n>=r.wsize?(r.window.set(t.subarray(i-r.wsize,i),0),r.wnext=0,r.whave=r.wsize):(a=r.wsize-r.wnext,a>n&&(a=n),r.window.set(t.subarray(i-n,i-n+a),r.wnext),(n-=a)?(r.window.set(t.subarray(i-n,i),0),r.wnext=n,r.whave=r.wsize):(r.wnext+=a,r.wnext===r.wsize&&(r.wnext=0),r.whave<r.wsize&&(r.whave+=a))),0};var Y={inflateReset:z,inflateReset2:F,inflateResetKeep:C,inflateInit:e=>L(e,15),inflateInit2:L,inflate:(e,i)=>{let a,o,s,l,d,f,h,B,C,z,F,L,M,H,j,Y,G,X,W,q,J,Q,V=0;const $=new Uint8Array(4);let ee,te;const ie=new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);if(N(e)||!e.output||!e.input&&0!==e.avail_in)return g;a=e.state,a.mode===A&&(a.mode=Z),d=e.next_out,s=e.output,h=e.avail_out,l=e.next_in,o=e.input,f=e.avail_in,B=a.hold,C=a.bits,z=f,F=h,Q=m;e:for(;;)switch(a.mode){case E:if(0===a.wrap){a.mode=Z;break}for(;C<16;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(2&a.wrap&&35615===B){0===a.wbits&&(a.wbits=15),a.check=0,$[0]=255&B,$[1]=B>>>8&255,a.check=n(a.check,$,2,0),B=0,C=0,a.mode=16181;break}if(a.head&&(a.head.done=!1),!(1&a.wrap)||(((255&B)<<8)+(B>>8))%31){e.msg="incorrect header check",a.mode=D;break}if((15&B)!==y){e.msg="unknown compression method",a.mode=D;break}if(B>>>=4,C-=4,J=8+(15&B),0===a.wbits&&(a.wbits=J),J>15||J>a.wbits){e.msg="invalid window size",a.mode=D;break}a.dmax=1<<a.wbits,a.flags=0,e.adler=a.check=1,a.mode=512&B?16189:A,B=0,C=0;break;case 16181:for(;C<16;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(a.flags=B,(255&a.flags)!==y){e.msg="unknown compression method",a.mode=D;break}if(57344&a.flags){e.msg="unknown header flags set",a.mode=D;break}a.head&&(a.head.text=B>>8&1),512&a.flags&&4&a.wrap&&($[0]=255&B,$[1]=B>>>8&255,a.check=n(a.check,$,2,0)),B=0,C=0,a.mode=16182;case 16182:for(;C<32;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.head&&(a.head.time=B),512&a.flags&&4&a.wrap&&($[0]=255&B,$[1]=B>>>8&255,$[2]=B>>>16&255,$[3]=B>>>24&255,a.check=n(a.check,$,4,0)),B=0,C=0,a.mode=16183;case 16183:for(;C<16;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.head&&(a.head.xflags=255&B,a.head.os=B>>8),512&a.flags&&4&a.wrap&&($[0]=255&B,$[1]=B>>>8&255,a.check=n(a.check,$,2,0)),B=0,C=0,a.mode=16184;case 16184:if(1024&a.flags){for(;C<16;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.length=B,a.head&&(a.head.extra_len=B),512&a.flags&&4&a.wrap&&($[0]=255&B,$[1]=B>>>8&255,a.check=n(a.check,$,2,0)),B=0,C=0}else a.head&&(a.head.extra=null);a.mode=16185;case 16185:if(1024&a.flags&&(L=a.length,L>f&&(L=f),L&&(a.head&&(J=a.head.extra_len-a.length,a.head.extra||(a.head.extra=new Uint8Array(a.head.extra_len)),a.head.extra.set(o.subarray(l,l+L),J)),512&a.flags&&4&a.wrap&&(a.check=n(a.check,o,L,l)),f-=L,l+=L,a.length-=L),a.length))break e;a.length=0,a.mode=16186;case 16186:if(2048&a.flags){if(0===f)break e;L=0;do{J=o[l+L++],a.head&&J&&a.length<65536&&(a.head.name+=String.fromCharCode(J))}while(J&&L<f);if(512&a.flags&&4&a.wrap&&(a.check=n(a.check,o,L,l)),f-=L,l+=L,J)break e}else a.head&&(a.head.name=null);a.length=0,a.mode=16187;case 16187:if(4096&a.flags){if(0===f)break e;L=0;do{J=o[l+L++],a.head&&J&&a.length<65536&&(a.head.comment+=String.fromCharCode(J))}while(J&&L<f);if(512&a.flags&&4&a.wrap&&(a.check=n(a.check,o,L,l)),f-=L,l+=L,J)break e}else a.head&&(a.head.comment=null);a.mode=16188;case 16188:if(512&a.flags){for(;C<16;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(4&a.wrap&&B!==(65535&a.check)){e.msg="header crc mismatch",a.mode=D;break}B=0,C=0}a.head&&(a.head.hcrc=a.flags>>9&1,a.head.done=!0),e.adler=a.check=0,a.mode=A;break;case 16189:for(;C<32;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}e.adler=a.check=I(B),B=0,C=0,a.mode=R;case R:if(0===a.havedict)return e.next_out=d,e.avail_out=h,e.next_in=l,e.avail_in=f,a.hold=B,a.bits=C,_;e.adler=a.check=1,a.mode=A;case A:if(i===w||i===b)break e;case Z:if(a.last){B>>>=7&C,C-=7&C,a.mode=U;break}for(;C<3;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}switch(a.last=1&B,B>>>=1,C-=1,3&B){case 0:a.mode=16193;break;case 1:if(K(a),a.mode=T,i===b){B>>>=2,C-=2;break e}break;case 2:a.mode=16196;break;case 3:e.msg="invalid block type",a.mode=D}B>>>=2,C-=2;break;case 16193:for(B>>>=7&C,C-=7&C;C<32;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if((65535&B)!=(B>>>16^65535)){e.msg="invalid stored block lengths",a.mode=D;break}if(a.length=65535&B,B=0,C=0,a.mode=S,i===b)break e;case S:a.mode=16195;case 16195:if(L=a.length,L){if(L>f&&(L=f),L>h&&(L=h),0===L)break e;s.set(o.subarray(l,l+L),d),f-=L,l+=L,h-=L,d+=L,a.length-=L;break}a.mode=A;break;case 16196:for(;C<14;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(a.nlen=257+(31&B),B>>>=5,C-=5,a.ndist=1+(31&B),B>>>=5,C-=5,a.ncode=4+(15&B),B>>>=4,C-=4,a.nlen>286||a.ndist>30){e.msg="too many length or distance symbols",a.mode=D;break}a.have=0,a.mode=16197;case 16197:for(;a.have<a.ncode;){for(;C<3;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.lens[ie[a.have++]]=7&B,B>>>=3,C-=3}for(;a.have<19;)a.lens[ie[a.have++]]=0;if(a.lencode=a.lendyn,a.lenbits=7,ee={bits:a.lenbits},Q=c(0,a.lens,0,19,a.lencode,0,a.work,ee),a.lenbits=ee.bits,Q){e.msg="invalid code lengths set",a.mode=D;break}a.have=0,a.mode=16198;case 16198:for(;a.have<a.nlen+a.ndist;){for(;V=a.lencode[B&(1<<a.lenbits)-1],j=V>>>24,Y=V>>>16&255,G=65535&V,!(j<=C);){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(G<16)B>>>=j,C-=j,a.lens[a.have++]=G;else{if(16===G){for(te=j+2;C<te;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(B>>>=j,C-=j,0===a.have){e.msg="invalid bit length repeat",a.mode=D;break}J=a.lens[a.have-1],L=3+(3&B),B>>>=2,C-=2}else if(17===G){for(te=j+3;C<te;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}B>>>=j,C-=j,J=0,L=3+(7&B),B>>>=3,C-=3}else{for(te=j+7;C<te;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}B>>>=j,C-=j,J=0,L=11+(127&B),B>>>=7,C-=7}if(a.have+L>a.nlen+a.ndist){e.msg="invalid bit length repeat",a.mode=D;break}for(;L--;)a.lens[a.have++]=J}}if(a.mode===D)break;if(0===a.lens[256]){e.msg="invalid code -- missing end-of-block",a.mode=D;break}if(a.lenbits=9,ee={bits:a.lenbits},Q=c(1,a.lens,0,a.nlen,a.lencode,0,a.work,ee),a.lenbits=ee.bits,Q){e.msg="invalid literal/lengths set",a.mode=D;break}if(a.distbits=6,a.distcode=a.distdyn,ee={bits:a.distbits},Q=c(2,a.lens,a.nlen,a.ndist,a.distcode,0,a.work,ee),a.distbits=ee.bits,Q){e.msg="invalid distances set",a.mode=D;break}if(a.mode=T,i===b)break e;case T:a.mode=O;case O:if(f>=6&&h>=258){e.next_out=d,e.avail_out=h,e.next_in=l,e.avail_in=f,a.hold=B,a.bits=C,r(e,F),d=e.next_out,s=e.output,h=e.avail_out,l=e.next_in,o=e.input,f=e.avail_in,B=a.hold,C=a.bits,a.mode===A&&(a.back=-1);break}for(a.back=0;V=a.lencode[B&(1<<a.lenbits)-1],j=V>>>24,Y=V>>>16&255,G=65535&V,!(j<=C);){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(Y&&0==(240&Y)){for(X=j,W=Y,q=G;V=a.lencode[q+((B&(1<<X+W)-1)>>X)],j=V>>>24,Y=V>>>16&255,G=65535&V,!(X+j<=C);){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}B>>>=X,C-=X,a.back+=X}if(B>>>=j,C-=j,a.back+=j,a.length=G,0===Y){a.mode=16205;break}if(32&Y){a.back=-1,a.mode=A;break}if(64&Y){e.msg="invalid literal/length code",a.mode=D;break}a.extra=15&Y,a.mode=16201;case 16201:if(a.extra){for(te=a.extra;C<te;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.length+=B&(1<<a.extra)-1,B>>>=a.extra,C-=a.extra,a.back+=a.extra}a.was=a.length,a.mode=16202;case 16202:for(;V=a.distcode[B&(1<<a.distbits)-1],j=V>>>24,Y=V>>>16&255,G=65535&V,!(j<=C);){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(0==(240&Y)){for(X=j,W=Y,q=G;V=a.distcode[q+((B&(1<<X+W)-1)>>X)],j=V>>>24,Y=V>>>16&255,G=65535&V,!(X+j<=C);){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}B>>>=X,C-=X,a.back+=X}if(B>>>=j,C-=j,a.back+=j,64&Y){e.msg="invalid distance code",a.mode=D;break}a.offset=G,a.extra=15&Y,a.mode=16203;case 16203:if(a.extra){for(te=a.extra;C<te;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}a.offset+=B&(1<<a.extra)-1,B>>>=a.extra,C-=a.extra,a.back+=a.extra}if(a.offset>a.dmax){e.msg="invalid distance too far back",a.mode=D;break}a.mode=16204;case 16204:if(0===h)break e;if(L=F-h,a.offset>L){if(L=a.offset-L,L>a.whave&&a.sane){e.msg="invalid distance too far back",a.mode=D;break}L>a.wnext?(L-=a.wnext,M=a.wsize-L):M=a.wnext-L,L>a.length&&(L=a.length),H=a.window}else H=s,M=d-a.offset,L=a.length;L>h&&(L=h),h-=L,a.length-=L;do{s[d++]=H[M++]}while(--L);0===a.length&&(a.mode=O);break;case 16205:if(0===h)break e;s[d++]=a.length,h--,a.mode=O;break;case U:if(a.wrap){for(;C<32;){if(0===f)break e;f--,B|=o[l++]<<C,C+=8}if(F-=h,e.total_out+=F,a.total+=F,4&a.wrap&&F&&(e.adler=a.check=a.flags?n(a.check,s,F,d-F):t(a.check,s,F,d-F)),F=h,4&a.wrap&&(a.flags?B:I(B))!==a.check){e.msg="incorrect data check",a.mode=D;break}B=0,C=0}a.mode=16207;case 16207:if(a.wrap&&a.flags){for(;C<32;){if(0===f)break e;f--,B+=o[l++]<<C,C+=8}if(4&a.wrap&&B!==(4294967295&a.total)){e.msg="incorrect length check",a.mode=D;break}B=0,C=0}a.mode=16208;case 16208:Q=k;break e;case D:Q=p;break e;case 16210:return v;default:return g}return e.next_out=d,e.avail_out=h,e.next_in=l,e.avail_in=f,a.hold=B,a.bits=C,(a.wsize||F!==e.avail_out&&a.mode<D&&(a.mode<U||i!==u))&&P(e,e.output,e.next_out,F-e.avail_out),z-=e.avail_in,F-=e.avail_out,e.total_in+=z,e.total_out+=F,a.total+=F,4&a.wrap&&F&&(e.adler=a.check=a.flags?n(a.check,s,F,e.next_out-F):t(a.check,s,F,e.next_out-F)),e.data_type=a.bits+(a.last?64:0)+(a.mode===A?128:0)+(a.mode===T||a.mode===S?256:0),(0===z&&0===F||i===u)&&Q===m&&(Q=x),Q},inflateEnd:e=>{if(N(e))return g;let t=e.state;return t.window&&(t.window=null),e.state=null,m},inflateGetHeader:(e,t)=>{if(N(e))return g;const i=e.state;return 0==(2&i.wrap)?g:(i.head=t,t.done=!1,m)},inflateSetDictionary:(e,i)=>{const n=i.length;let a,r,o;return N(e)?g:(a=e.state,0!==a.wrap&&a.mode!==R?g:a.mode===R&&(r=1,r=t(r,i,n,0),r!==a.check)?p:(o=P(e,i,n,n),o?(a.mode=16210,v):(a.havedict=1,m)))},inflateInfo:"pako inflate (from Nodeca project)"};const G=(e,t)=>Object.prototype.hasOwnProperty.call(e,t);var X=function(e){const t=Array.prototype.slice.call(arguments,1);for(;t.length;){const i=t.shift();if(i){if("object"!=typeof i)throw new TypeError(i+"must be non-object");for(const t in i)G(i,t)&&(e[t]=i[t])}}return e},W=e=>{let t=0;for(let i=0,n=e.length;i<n;i++)t+=e[i].length;const i=new Uint8Array(t);for(let t=0,n=0,a=e.length;t<a;t++){let a=e[t];i.set(a,n),n+=a.length}return i};let q=!0;try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(e){q=!1}const J=new Uint8Array(256);for(let e=0;e<256;e++)J[e]=e>=252?6:e>=248?5:e>=240?4:e>=224?3:e>=192?2:1;J[254]=J[254]=1;var Q=e=>{if("function"==typeof TextEncoder&&TextEncoder.prototype.encode)return(new TextEncoder).encode(e);let t,i,n,a,r,o=e.length,s=0;for(a=0;a<o;a++)i=e.charCodeAt(a),55296==(64512&i)&&a+1<o&&(n=e.charCodeAt(a+1),56320==(64512&n)&&(i=65536+(i-55296<<10)+(n-56320),a++)),s+=i<128?1:i<2048?2:i<65536?3:4;for(t=new Uint8Array(s),r=0,a=0;r<s;a++)i=e.charCodeAt(a),55296==(64512&i)&&a+1<o&&(n=e.charCodeAt(a+1),56320==(64512&n)&&(i=65536+(i-55296<<10)+(n-56320),a++)),i<128?t[r++]=i:i<2048?(t[r++]=192|i>>>6,t[r++]=128|63&i):i<65536?(t[r++]=224|i>>>12,t[r++]=128|i>>>6&63,t[r++]=128|63&i):(t[r++]=240|i>>>18,t[r++]=128|i>>>12&63,t[r++]=128|i>>>6&63,t[r++]=128|63&i);return t},V=(e,t)=>{const i=t||e.length;if("function"==typeof TextDecoder&&TextDecoder.prototype.decode)return(new TextDecoder).decode(e.subarray(0,t));let n,a;const r=new Array(2*i);for(a=0,n=0;n<i;){let t=e[n++];if(t<128){r[a++]=t;continue}let o=J[t];if(o>4)r[a++]=65533,n+=o-1;else{for(t&=2===o?31:3===o?15:7;o>1&&n<i;)t=t<<6|63&e[n++],o--;o>1?r[a++]=65533:t<65536?r[a++]=t:(t-=65536,r[a++]=55296|t>>10&1023,r[a++]=56320|1023&t)}}return((e,t)=>{if(t<65534&&e.subarray&&q)return String.fromCharCode.apply(null,e.length===t?e:e.subarray(0,t));let i="";for(let n=0;n<t;n++)i+=String.fromCharCode(e[n]);return i})(r,a)},$=(e,t)=>{(t=t||e.length)>e.length&&(t=e.length);let i=t-1;for(;i>=0&&128==(192&e[i]);)i--;return i<0||0===i?t:i+J[e[i]]>t?i:t},ee={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"};var te=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0};var ie=function(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1};const ne=Object.prototype.toString,{Z_NO_FLUSH:ae,Z_FINISH:re,Z_OK:oe,Z_STREAM_END:se,Z_NEED_DICT:le,Z_STREAM_ERROR:de,Z_DATA_ERROR:fe,Z_MEM_ERROR:ce}=h;function he(e){this.options=X({chunkSize:65536,windowBits:15,to:""},e||{});const t=this.options;t.raw&&t.windowBits>=0&&t.windowBits<16&&(t.windowBits=-t.windowBits,0===t.windowBits&&(t.windowBits=-15)),!(t.windowBits>=0&&t.windowBits<16)||e&&e.windowBits||(t.windowBits+=32),t.windowBits>15&&t.windowBits<48&&0==(15&t.windowBits)&&(t.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new te,this.strm.avail_out=0;let i=Y.inflateInit2(this.strm,t.windowBits);if(i!==oe)throw new Error(ee[i]);if(this.header=new ie,Y.inflateGetHeader(this.strm,this.header),t.dictionary&&("string"==typeof t.dictionary?t.dictionary=Q(t.dictionary):"[object ArrayBuffer]"===ne.call(t.dictionary)&&(t.dictionary=new Uint8Array(t.dictionary)),t.raw&&(i=Y.inflateSetDictionary(this.strm,t.dictionary),i!==oe)))throw new Error(ee[i])}function ue(e,t){const i=new he(t);if(i.push(e),i.err)throw i.msg||ee[i.err];return i.result}he.prototype.push=function(e,t){const i=this.strm,n=this.options.chunkSize,a=this.options.dictionary;let r,o,s;if(this.ended)return!1;for(o=t===~~t?t:!0===t?re:ae,"[object ArrayBuffer]"===ne.call(e)?i.input=new Uint8Array(e):i.input=e,i.next_in=0,i.avail_in=i.input.length;;){for(0===i.avail_out&&(i.output=new Uint8Array(n),i.next_out=0,i.avail_out=n),r=Y.inflate(i,o),r===le&&a&&(r=Y.inflateSetDictionary(i,a),r===oe?r=Y.inflate(i,o):r===fe&&(r=le));i.avail_in>0&&r===se&&i.state.wrap>0&&0!==e[i.next_in];)Y.inflateReset(i),r=Y.inflate(i,o);switch(r){case de:case fe:case le:case ce:return this.onEnd(r),this.ended=!0,!1}if(s=i.avail_out,i.next_out&&(0===i.avail_out||r===se))if("string"===this.options.to){let e=$(i.output,i.next_out),t=i.next_out-e,a=V(i.output,e);i.next_out=t,i.avail_out=n-t,t&&i.output.set(i.output.subarray(e,e+t),0),this.onData(a)}else this.onData(i.output.length===i.next_out?i.output:i.output.subarray(0,i.next_out));if(r!==oe||0!==s){if(r===se)return r=Y.inflateEnd(this.strm),this.onEnd(r),this.ended=!0,!0;if(0===i.avail_in)break}}return!0},he.prototype.onData=function(e){this.chunks.push(e)},he.prototype.onEnd=function(e){e===oe&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=W(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg};var we=he,be=ue,me=function(e,t){return(t=t||{}).raw=!0,ue(e,t)},ke=ue,_e=h,ge={Inflate:we,inflate:be,inflateRaw:me,ungzip:ke,constants:_e};e.Inflate=we,e.constants=_e,e.default=ge,e.inflate=be,e.inflateRaw=me,e.ungzip=ke,Object.defineProperty(e,"__esModule",{value:!0})}));

return exports.Inflate
})({},{});
async function expandPart(payload,n){
 if(!Number.isSafeInteger(n)||n<1||n>67108864)throw Error('资源长度异常')
 const out=new Uint8Array(n),d=new JLInflator({windowBits:15,chunkSize:65536})
 let done=0
 d.onData=buf=>{
  if(buf.byteLength>n-done)throw Error('传输超出清单')
  out.set(buf,done);done+=buf.byteLength
 }
 const input=payload instanceof Uint8Array?payload:new Uint8Array(payload)
 let at=0,t=performance.now()
 while(at<input.length){
  const next=Math.min(input.length,at+49152)
  if(!d.push(input.subarray(at,next),next===input.length)||d.err)throw Error('分区解压失败')
  at=next
  if(performance.now()-t>8&&at<input.length){
   await new Promise(ok=>setTimeout(ok,0))
   t=performance.now()
  }
 }
 if(!d.ended||d.strm.avail_in||done!==n)throw Error('分片长度异常')
 return out.buffer
}
// 第 51 批。只接收同目录清单内有长度和摘要的资源。进度只留在本页内存。
const refs51={"assets/D_f1-1cae55fbb240.bin":[115621,"1cae55fbb2400101194b01fb889911e14a1ad2c958f86d0476e7439a4716d335"],"assets/G_f1-a3a157037f68.bin":[123004,"a3a157037f68dafb9a8cd9f176e1f4135b9ba753e6ea9dbb02043b1c2d2db334"],"assets/G_shell-e88c2b5da3bb.bin":[270008,"e88c2b5da3bb61421bf46393055f577297d6c41115d12399e685417d1597f56c"],"assets/K_shell-3eba4a17abd3.bin":[194912,"3eba4a17abd3f42e38f65a8f6dd7e85518b7ec1c4dedc608d7646cde53ddcaa5"],"assets/L_shell-f39cab66b91c.bin":[111106,"f39cab66b91ca51f8bda25216b7e745a5cf4215203bcac3a2f3133fdebeee2e7"],"assets/R_shell-eae54ff265ef.bin":[154862,"eae54ff265ef4f1c14413083844991f520346a13e02ba6f7545e89888ca307b8"],"assets/T1_shell-cab49695e0f0.bin":[102192,"cab49695e0f0dac546bae47ee507044250a4a8626300ac1b86281cd9311b1121"],"assets/T2_shell-1f50ae01b69e.bin":[109192,"1f50ae01b69ea0466b9fcc6c98581a6ca2a540305d6a9fb36d84759110bdcdf1"],"assets/T3_shell-9b3c51dae3f5.bin":[101044,"9b3c51dae3f548d4b5f5960e8f7e0ee79dec4261dd21139d5db73e45cf8fb7a4"],"assets/X_shell-482d0a6ea54f.bin":[124696,"482d0a6ea54fddea82e06929374e60160b5fb8fdb9779b97d630a53b9e54962b"],"assets/audio-e1fdcd156e66.bin":[1206621,"e1fdcd156e6626e552980b9c8d4f4ef575a0562554c44d4a1ac5f63a4af6ad78"],"assets/bake-357f30d7e2b7.bin":[2050835,"357f30d7e2b7bf0c781fd4fb7170933709bfba844b91cd37f2467ac5a2a2e696"],"assets/books-c4593c4475ae.bin":[867342,"c4593c4475ae84d5231f74d8573bafed5d6def3935fc78b596490590be8e84de"],"assets/cloth-e8b8c464d0ee.bin":[1157990,"e8b8c464d0eef08c4809d5913dda219d4dd81b3df1ec2d09fe02982fd0bc6d8d"],"assets/distance-505d4f61f7fc.bin":[313610,"505d4f61f7fcd9e7ff5d3b0aafa6017529e189c1321e9dadc387e4f72b16e00b"],"assets/foliage0-5bcb77c04965.webp":[527944,"5bcb77c0496597acfa709dd7c4992a84e1ff3cc603f20d23995f29c0e931ed04"],"assets/foliage1-ee9070dabd3e.webp":[70744,"ee9070dabd3ed6c9529a7d606b30403dea290215b0514164128bbe201556345a"],"assets/frontA-25f285159786.bin":[980763,"25f285159786dda8c1b655e675690506c087dc0c89e74b9a865cf93137ec1a91"],"assets/frontB-017628caef51.bin":[812649,"017628caef5114a1e127626955d9f0397468dc07bad6b1fcd18edf28f6f0a2c1"],"assets/furniture-2d483b63a7e6.bin":[751011,"2d483b63a7e6964da6c47e224e611b0768ff298abebcb9b5613c13d95f6c8c45"],"assets/graphic0-4e46a346b72f.webp":[844440,"4e46a346b72f10b67fd08bc87317bcfcd672d231d7b38ff3b89436f0e620e715"],"assets/graphic1-986f2bfea743.webp":[30930,"986f2bfea74376d41b74ee035fc3d39ad4723d0b95075d33e73d412b2ae80b8f"],"assets/graphic2-f5b16536b1b9.webp":[5300,"f5b16536b1b912bc4bb7b919f6f8a6d4d9856e8e48440872248edda7bde45961"],"assets/kit-c5bb9daacbe0.bin":[434900,"c5bb9daacbe0d40198f35beda9f11a2ebc064d10959301d3377815890fdfbcb8"],"assets/land-bcae32acd604.bin":[3477770,"bcae32acd6046bb608e576230a50eaab69d65968fe93798b0cc0e5a9f652a3ed"],"assets/manifest-08a7145e7581.bin":[1837482,"08a7145e7581a8b379e413e4faa2e9cbdd09aca478256e8456e4d996d9157b42"],"assets/mate-crest4-a940c5d20500.png":[137819,"a940c5d20500acaff76cfff859e0f079fa0c1966bb02c5008ca1a0bddfadacd7"],"assets/mate-crest6-c3223ce799e0.png":[165463,"c3223ce799e0d5eb227185b15636d75c0bf21b604257161b8cea3903b932346a"],"assets/mate-easy224-7ac777f5108d.bin":[318767,"7ac777f5108d17ecd44a89b51bbff79bd066adcd1106bbf39b0b33744f2b09f8"],"assets/mate-easy226-903005266a7f.bin":[528381,"903005266a7f12e7da54369155963dccf2094731667ef5ecdc04af6076bd6eff"],"assets/mate-easy4-e1dafc47606a.bin":[305302,"e1dafc47606a454df18f3124f4e11dd042933268ce8c4b105fa802a5667f8502"],"assets/mate-easy5-d338a0d3b5a3.bin":[482007,"d338a0d3b5a33bbbd33670218649144604bc4dbe0eade2943e00860ac2e76c2a"],"assets/mate-easy6-8b4438763567.bin":[521070,"8b443876356718cfd5bbdb704668e4e9d5073fbca9210baa4a977360905147c5"],"assets/mate-easy7-4dbd6aa4049d.bin":[314250,"4dbd6aa4049d5a1fc4c73e59f205d8835d6f6a8e2acf750e69d2862ba53d5242"],"assets/mate-easy8-195fdeb4c2a3.bin":[495087,"195fdeb4c2a372db6042c9d252380eca7433a3cbd9f33d8a2fb6b7ae4ae2f49d"],"assets/mate-frog-4968d9cd290f.bin":[477886,"4968d9cd290f164f0b6e2ab29e5717a4bd07e6abaa58209b3331a043d47c2280"],"assets/mate-host224-6d9048969ec8.bin":[575231,"6d9048969ec8b6237d3ff89fb7542222982053a6356809fd92aa0222cee2e389"],"assets/mate-host226-485b5a47f469.bin":[903132,"485b5a47f46971642f726d8d9acd542b46cd729c4a533b13e35c246028710bfa"],"assets/mate-host4-d0bed139e3b2.bin":[539895,"d0bed139e3b295b89997089cf102d2b779eb88bbd739df13f00e88327659fdaa"],"assets/mate-host5-d338a0d3b5a3.bin":[482007,"d338a0d3b5a33bbbd33670218649144604bc4dbe0eade2943e00860ac2e76c2a"],"assets/mate-host6-712d1c00cbca.bin":[878251,"712d1c00cbca24a4fe463102be74f64ca699340815996b5bf0f216436be4319e"],"assets/mate-host7-981d4d181f9e.bin":[559468,"981d4d181f9ea0ed7286b0ec5d52e4555d205cf78057622fbf130b41fd190fc8"],"assets/mate-host8-ecf8d4f10f56.bin":[815193,"ecf8d4f10f56d64fe28b6097e82b0a56653f600b32d6ab556210e894fd7d8eaf"],"assets/mate-student-9604cd062639.bin":[187500,"9604cd062639cf9a4e869b7f8c9209b7bf1a72cbd250d32358210779139d3dce"],"assets/paint0-5b1de559e8df.png":[164831,"5b1de559e8df4c4397aeaa75a395a5700503937bdefc3793e32d37bf40064c38"],"assets/paint8-f4f82def4992.bin":[152960,"f4f82def499275dbbe390d57b79f152d317dd8a7f8b7f253b9dd3849923ec748"],"assets/tiles0-f39d446943da.webp":[526,"f39d446943da2925101b92b7253f94339fef926c88b80abf48e9e40309188869"],"assets/tiles1-0a68824cad1b.webp":[4112,"0a68824cad1b99657205725bfa421e45f4de7d4525dad250c4b4c9e6ac277e6e"],"assets/tiles10-8cab569e8169.webp":[10368,"8cab569e81697bac19f437a438b044bccbeceda14773270089d109507da1b140"],"assets/tiles2-626f4f97352c.webp":[78894,"626f4f97352cc50b162c97abf855a4694a461d206b98d320566388498ec16b83"],"assets/tiles3-fee3fc2c91ac.webp":[83254,"fee3fc2c91ac67568bf3fb04ab57f26ae924457768b97165d2fad15c01d20474"],"assets/tiles4-0f49244e9408.webp":[74562,"0f49244e9408c0080920475fa670dc210b2b353b942d83810c327cee1e1594ae"],"assets/tiles5-4516bf59996f.webp":[23818,"4516bf59996f722817c1786cf62b40382f46b9b09cea865e55ac049f9a9e6011"],"assets/tiles6-3e2d0f7477a8.webp":[52020,"3e2d0f7477a8df0e4f708ed7f08b45938dd019aef46a7c0e13c0c64c92b2cb51"],"assets/tiles7-af873588dfea.webp":[63320,"af873588dfea97742fecea3f7b5992f7a022f48e652378faf472c77de5ef6351"],"assets/tiles8-24888dad15fd.webp":[81756,"24888dad15fdddd60f19895bf08716cd2722b4de3e63d67f3dfea432c7908a23"],"assets/tiles9-776cb3c60907.webp":[50442,"776cb3c60907096c74bd627d0625bc80d9a55d3eb72a5a9c22767684c14fa795"],"assets/trees-f6c12f102355.bin":[544377,"f6c12f10235551d9c75d052f5a09fd6077da8f8f9e56ba83efa89bfdc580958d"],"assets/windows-dd1c7949e0c2.bin":[243210,"dd1c7949e0c2db9738ec4b46ba560c4753b99779d37eb1215d4585346364aa94"],"assets/D_f1-4e589a1211a0.bin":[118140,"4e589a1211a03bdaa7fc5718ec0098664c538f99fe38eeced003f7e765b20d2b"]}
const network51=scope.navigator.connection
const saver51=!!network51?.saveData||/2g|3g/.test(network51?.effectiveType||'')
let jobs51=0,width51=saver51?2:3,lastData51=0
let waiting51=null,restore51=null,slow51=false,ready54=false
const line51=[],meter51=document.getElementById('resumeData51'),small51=document.getElementById('quickPixel51')
const onGate51=()=>!!loading&&!loading.hidden&&!hidden&&!document.getElementById('restHelp')
function drain51(){
 while(line51.length&&jobs51<width51&&!waiting51){
  jobs51++
  line51.shift()()
 }
}
async function queued51(read,url=''){
 await new Promise(resolve=>{
  if(!onGate51()&&/^assets\/mate-(?:crest[46]-|easy[456]-|host[46]-|student-|frog-)/.test(url))line51.unshift(resolve)
  else line51.push(resolve)
  drain51()
 })
 try{return await read()}
 finally{jobs51--;drain51()}
}
function note51(){
 const q=new URLSearchParams(location.search),guest=q.get('online')==='0'
 if(!small51||q.get('start')!=='go'||q.has('solo')||!onGate51())return
 small51.href='../pixel/?online='+(guest?'0':'1')+'&v=54'+(ready54?'&map=ready':'')
 small51.hidden=false
 small51.textContent=guest?'先玩单机像素版':'先用像素进校'
 const txt=document.getElementById('gateInfo51')
 if(txt){
  txt.hidden=false
  txt.textContent=guest?'正在加载单机校园':'地图和校舍就绪后才会连接同学'
 }
}
setTimeout(note51,6200)
function back51(){
 if(!waiting51)return
 const resolve=restore51
 restore51=waiting51=null
 if(meter51)meter51.hidden=true
 scope.removeEventListener('online',back51)
 show(true);resolve();drain51()
}
function hold51(){
 if(!meter51||!onGate51())return Promise.reject(Error('正在等待网络连接'))
 if(!waiting51){
  waiting51=new Promise(ok=>{restore51=ok})
  meter51.hidden=false;meter51.onclick=back51
  scope.addEventListener('online',back51,{once:true})
  note51();show(true)
  const step=waiting51
  if(slow51&&navigator.onLine!==false)setTimeout(()=>{
   if(step!==waiting51||meter51.hidden||navigator.onLine===false||document.hidden)return
   back51()
  },22000)
 }
 return waiting51
}
// 页面在后台时不要反复开始失败的请求。已命中随身版的文件不受影响。
async function foreground51(){
 if(!document.hidden)return
 await new Promise(resolve=>{
  const resume=()=>{
   if(document.hidden)return
   document.removeEventListener('visibilitychange',resume);resolve()
  }
  document.addEventListener('visibilitychange',resume)
  resume()
 })
}
function digest51(data){
 return crypto.subtle.digest('SHA-256',data).then(buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join(''))
}
async function expand51(packed,bytes){
 if(apple)return expandPart(packed,bytes)
 let done=0
 const input=new ReadableStream({pull(ctrl){
  if(done>=packed.length)return ctrl.close()
  const end=Math.min(done+65536,packed.length)
  ctrl.enqueue(packed.subarray(done,end));done=end
 }})
 return collectBytes(input.pipeThrough(new DecompressionStream('deflate')),bytes)
}
async function read51(url){
 const [total,hash]=refs51[url],payload=new Uint8Array(total)
 let offset=0,turn=0,recoveries=0,initial=performance.now(),fail=0
 for(;;){
  if(turn){
   await foreground51()
   if(navigator.onLine===false&&onGate51())await hold51()
   if(waiting51)await waiting51
  }
  const ctrl=new AbortController()
  let alarm,reader,bad=false,missing=false,clean=true
  const from=offset
  function arm(){
   clearTimeout(alarm)
   const at=performance.now()
   // 浏览器在 HTTP/2 上可能只给一份并行文件发送数据。整条线路还在前进时，多留一段时间。
   function check(){
    const now=performance.now()
    if(now-at<78000&&(document.hidden||now-lastData51<12000)){
     alarm=setTimeout(check,7500);return
    }
    ctrl.abort()
   }
   alarm=setTimeout(check,onGate51()?(turn?36800:25600):14500)
  }
  function receive(data){
   if(!data.byteLength)return
   if(data.byteLength>total-offset){bad=true;throw Error('分段超出清单')}
   lastData51=performance.now()
   payload.set(data,offset);offset+=data.byteLength
   if(!hidden){progress.set(url,offset);show()}
  }
  try{
   arm()
   const res=await fetch(url,{mode:'cors',credentials:'same-origin',redirect:'error',
    cache:turn?'reload':'force-cache',headers:from?{Range:'bytes='+from+'-'}:{},signal:ctrl.signal})
   const encoding=res.headers.get('content-encoding')
   clean=!encoding||/^identity$/i.test(encoding)
   if(res.status===200)offset=0
   else if(!from||res.status!==206||!clean||
       res.headers.get('content-range')!=='bytes '+from+'-'+(total-1)+'/'+total){
    missing=res.status===404||res.status===410
    bad=res.status===206||res.status===416
    throw Error('分段不匹配')
   }
   if(res.body?.getReader){
    reader=res.body.getReader()
    for(;;){
     arm()
     const part=await reader.read()
     if(part.done)break
     receive(part.value)
    }
   }else{
    clearTimeout(alarm);alarm=setTimeout(()=>ctrl.abort(),Math.max(60000,total/12))
    receive(new Uint8Array(await res.arrayBuffer()))
   }
   clearTimeout(alarm)
   if(offset!==total)throw Error('资源没有收完')
   if(await digest51(payload)!==hash){bad=true;throw Error('资源版本不符')}
   // 地图是引擎读取的首个分区。慢网只同时取两件，快网可并行四件。
   if(url===bins.manifest[0]){
    const ms=performance.now()-initial
    width51=saver51||turn||ms>4950?2:ms<1260?4:3
    slow51=width51===2
    ready54=true
    if(small51){small51.setAttribute('data-map-ready','');if(!small51.hidden)note51()}
   }
   return payload
  }catch(err){
   ctrl.abort()
   clearTimeout(alarm)
   if(reader){try{reader.releaseLock()}catch{}reader=null}
   if(bad||offset===total||!clean)offset=0
   if(!hidden)progress.set(url,offset)
   turn++
   if(!offset||offset<=from)fail++
   if(missing||bad&&turn>2||!onGate51()&&turn>=3)throw Error('校园资源传输没有完成，稍后可重试。')
   width51=Math.min(width51,2)
   recovering.add(url);show(true)
   if(fail>=3||turn>=5){
    if(!onGate51()||recoveries>=3)throw Error('资源连接中断，可以重新进校。')
    // 同一个下载批次共享按钮，恢复时保留解压好的数据和半途停下的压缩前缀。
    recoveries++
    await hold51()
    turn=1;fail=0
   }else await pause(Math.min(1700,turn*432),true)
  }finally{
   clearTimeout(alarm)
   if(reader)try{reader.releaseLock()}catch{}
  }
 }
}
async function transfer(url,bytes,expand,image=false,attempts=3){
 if(!Object.hasOwn(refs51,url)||!scope.crypto?.subtle||!scope.ReadableStream)
  return queued51(()=>ordinary51(url,bytes,expand,image,attempts),url)
 let packed
 try{packed=await queued51(()=>read51(url),url)}
 finally{if(recovering.delete(url))show(true)}
 if(image)return imageFromBytes(url,packed.buffer)
 if(expand)return expand51(packed,bytes)
 if(bytes&&bytes!==packed.length)throw Error('分区长度异常')
 return packed.buffer
}
async function ordinary51(url,bytes,expand,image=false,attempts=3){
 try{
  for(let i=0;i<attempts;i++){
   // 手机离线资源和浏览器缓存即便飞行模式也可读。首次总是直接取，只有读取失败才等网络。
   if(i>0&&navigator.onLine===false){
    show(true)
    await pause(i===1?1400:3100,true)
   }
   const ctrl=new AbortController()
   let alarm,seen=0
   function renew(){
    clearTimeout(alarm)
    alarm=setTimeout(()=>ctrl.abort(),[8500,12000,18000][i])
   }
   function tick(count){
    renew()
    if(hidden)return
    seen+=count;progress.set(url,Math.max(seen,progress.get(url)||0));show()
   }
   try{
    renew()
    const res=await fetch(url,{signal:ctrl.signal,credentials:'same-origin',mode:'cors',redirect:'error',cache:i?'reload':'force-cache'})
    if(!res.ok||res.status!==200)throw Error('HTTP '+res.status)
    if(apple){
     // 下载有首包后给慢网留出时间。只有单个请求受限，入口和重试都能继续。
     clearTimeout(alarm)
     alarm=setTimeout(()=>ctrl.abort(),[35000,55000,85000][i])
     const payload=await res.arrayBuffer()
     if(!payload.byteLength||payload.byteLength>67108864)throw Error('资源长度异常')
     tick(payload.byteLength);clearTimeout(alarm)
     const data=expand?await expandPart(payload,bytes):payload
     if(!data.byteLength||bytes&&data.byteLength!==bytes)throw Error('传输未完成')
     if(image)return await imageFromBytes(url,data)
     return data
    }
    let stream=res.body
    if(!stream)stream=(await res.blob()).stream()
    if(scope.TransformStream){
     stream=stream.pipeThrough(new TransformStream({
      transform(chunk,target){tick(chunk.byteLength);target.enqueue(chunk)}
     }))
    }else{
     clearTimeout(alarm);alarm=setTimeout(()=>ctrl.abort(),60000)
    }
    if(expand)stream=stream.pipeThrough(new DecompressionStream('deflate'))
    const data=await collectBytes(stream,bytes)
    if(!data.byteLength||bytes&&data.byteLength!==bytes)throw Error('传输未完成')
    if(!seen)tick(+res.headers.get('content-length')||data.byteLength)
    if(image)return await imageFromBytes(url,data)
    return data
   }catch(err){
    ctrl.abort()
    if(i+1===attempts)throw Error('校园资源暂时没能载入。检查网络后可以从原入口重试。')
    recovering.add(url);show(true)
    await pause(i?1050:360,true)
   }finally{clearTimeout(alarm)}
  }
 }finally{
  if(recovering.delete(url))show(true)
 }
}
// 同一批要用的文件共享请求。逐块解压，按原来的顺序交给渲染器。
// 不长期保存合并文件。遇到校园网缓存损坏或旧节点 404，就重取单个文件。
const groups=new Map(),blocks=new Map(),badBundle=new Set()
for(const [name,[size,parts]] of Object.entries(scope.JLCatalog.groups||{})){
 for(const [key,start,len] of parts)blocks.set(key,{name,start,len,size,n:parts.length})
}
async function imageFromBytes(url,data){
 const src=URL.createObjectURL(new Blob([data],{type:url.endsWith('.png')?'image/png':'image/webp'}))
 try{
  const im=new Image()
  im.src=src
  await im.decode()
  return im
 }finally{URL.revokeObjectURL(src)}
}
async function shared(url,bytes,expand,image=false){
 const part=blocks.get(url)
 if(!part||badBundle.has(part.name))return transfer(url,bytes,expand,image)
 const {name,size,start,len,n}=part
 if(!groups.has(name)){
  const job=transfer(name,size,false,false,1)
  groups.set(name,{job,used:new Set()})
 }
 const entry=groups.get(name)
 try{
  const source=await entry.job
  entry.validated=Object.hasOwn(refs51,name)&&!!scope.crypto?.subtle&&!!scope.ReadableStream
  if(start<0||len<=0||start+len>source.byteLength)throw Error('分片越界')
  const data=new Uint8Array(source,start,len)
  if(image)return await imageFromBytes(url,data)
  let raw
  if(expand&&apple)raw=await expandPart(data,bytes)
  else if(expand)raw=await collectBytes(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate')),bytes)
  else raw=data.slice().buffer
  if(raw.byteLength!==bytes)throw Error('分片长度异常')
  return raw
 }catch{
  if(!entry.validated){
   badBundle.add(name)
   progress.delete(name)
  }
  return transfer(url,bytes,expand,image)
 }finally{
  entry.used.add(url)
  if((entry.used.size===n||badBundle.has(name))&&groups.get(name)===entry)groups.delete(name)
 }
}
// 先等两件资源到齐，再还原变体。换装和同框的人物可能同时引用同一块数据。
async function variant(key,base){
 const [url,bytes]=bins[key]
 const [source,delta]=await Promise.all([download(base),transfer(url,bytes,true)])
 if(source.byteLength!==bytes||bytes%4||scope.JLCatalog.diffs[base])throw Error('校服数据不完整')
 const a=new Uint32Array(source),b=new Uint32Array(delta)
 // 只改这个变体的临时补丁，绝不写共享基准。这里的 delta 不会用于其他变体。
 for(let i=0;i<b.length;i++)b[i]^=a[i]
 if(b[0]!==0x31414c4a||16+80*b[1]+4*b[2]!==bytes)throw Error('校服数据异常')
 return delta
}
function download(key){
 const info=bins[key]
 if(!info)return Promise.reject(Error('当前版本缺少分区 '+key))
 if(!inflight.has(key)){
  const [url,n,enc]=info
  const base=scope.JLCatalog.diffs?.[key]
  const job=(base?variant(key,base):shared(url,n,enc)).finally(()=>inflight.delete(key))
  inflight.set(key,job)
 }
 return inflight.get(key)
}
async function loadFile(key){
 if(Object.hasOwn(images,key))return images[key]
 if(Object.hasOwn(sounds,key)){
  const buf=await download(key)
  return Object.fromEntries(sounds[key].map(([s,k,n])=>[s,new Uint8Array(buf.slice(k,k+n))]))
 }
 throw Error('无法找到 '+key+'。请刷新页面。')
}
/* 原有纹理数组的次序对应材质下标，分流读取也必须原序返回。 */
const waiting=[]
let active=0
async function picture(url){
 if(active>=4)await new Promise(resolve=>waiting.push(resolve))
 else active++
 try{return await shared(url,0,false,true)}
 finally{if(waiting.length)waiting.shift()();else active--}
}
function retry(){
 const u=new URL(scope.location.href)
 u.searchParams.set('quality','0')
 if(!['trip','start','room','building','spot','from','shot','point','walkto','solo'].some(k=>u.searchParams.has(k)))u.searchParams.set('recover','1')
 return u.href
}
const entry54=new URLSearchParams(location.search)
const holdAudio54=()=>slow51&&entry54.get('start')==='go'&&entry54.get('online')!=='0'&&!entry54.has('solo')&&!scope.JLVisit41?.online
scope.JLHttp=Object.freeze({loadFile,download,picture,retry,holdAudio54})
})(window)

;
window.JLShaders={"cine.frag":"//COMMON\nin vec2 tex;\nuniform sampler2D linearHDR;\nuniform sampler2D geometry;\nuniform mat3 basis;\nuniform vec2 inverse;\nuniform float farfield;\nuniform float samplePhase;\nuniform float weight;\nout vec4 pixel;\nvec3 positionOf(vec2 at,float d){return normalize(basis*vec3(at*2.-1.,1.))*d;}\nvoid main(){\n vec3 a=texture(linearHDR,tex).rgb;\n vec4 g=texture(geometry,tex);\n float d=g.w;\n float h=dot(a,vec3(.22,.7,.08));\n vec3 ao=vec3(1.);\n if(d>0.02 && d<391.&&length(g.xyz)>.46){\n  vec3 n=normalize(g.xyz),p=positionOf(tex,d);\n  float occ=0.,ct=0.;\n  float rnd=hashP(floor(tex/inverse))+samplePhase;\n  vec2 rot=vec2(cos(rnd*2.*PI),sin(rnd*2.*PI));\n  float span=clamp(.315+d*.0158,.315,4.3);\n  float rmax=clamp(span/max(.0001,d*length(basis[1])*2.),2.3*inverse.y,.144);\n  vec3 back=vec3(.0);\n#if LEVEL < 1\n  const int NT=8;\n#elif LEVEL < 2\n  const int NT=11;\n#elif LEVEL < 3\n  const int NT=17;\n#else\n  const int NT=24;\n#endif\n  for(int i=0;i<NT;i++){\n   float r=(float(i)+.617)/float(NT);\n   vec2 v=tex+rot*vec2(inverse.x/inverse.y,1.)*(r*rmax*r+1.13*inverse.y);\n   float z=textureLod(geometry,v,0.).w;\n   vec3 q=positionOf(v,z);\n   vec3 u=q-p;\n   float ulen=max(.001,length(u));\n   float delta=dot(n,u)/ulen;\n   float w=1.-smoothstep(span*.31,span,ulen);\n   float o=clamp(delta-.043-(.0018+.00029*d)/ulen,0.,1.)*w;\n   occ+=o;\n#if LEVEL >= 2\n   vec4 color=textureLod(linearHDR,v,0.);\n   back+=o*min(color.rgb,vec3(2.7));\n#endif\n   ct+=1.;\n   rot=mat2(-.737368878,.675490294,-.675490294,-.737368878)*rot;\n  }\n  float factor=1.-smoothstep(169.,394.,d);\n  ao*=1.-factor*min(.655,3.417*occ/ct);\n  a*=ao;\n  a+=back*factor*min(vec3(.411),vec3(.136)+a*.644)/ct;\n }\n float corner=dot(tex-.5,tex-.5);\n a*=1.-corner*(.184+.27*corner);\n pixel=vec4(min(vec3(16.),max(vec3(0.),a*exposure))*weight,weight);\n}\n\n","common.glsl":"const float PI=3.14159265359;\nuniform vec3 cam;\nuniform float time;\nuniform float dusk;\nuniform vec3 sun;\nuniform sampler2D sky;\nuniform float exposure;\nuniform float weather;\nvec3 enviro(vec3 d,float lod){\n vec2 tc=vec2(atan(d.y,d.x)*.159154943+.7582,asin(clamp(d.z,-.99999,.99999))*.318309886+.5);\n vec3 s=textureLod(sky,tc,lod).rgb;\n vec3 a=s*s;\n a=vec3(.019)+a*vec3(.798,1.098,1.482)*1.306;\n float luma=dot(a,vec3(.26,.66,.08));\n a=mix(a,vec3(luma)*vec3(.986,1.,1.06),smoothstep(.556,.873,luma)*.39);\n a+=vec3(.135,.108,.089)*(1.-smoothstep(.0,.16,abs(d.z)));\n float g=max(0.,dot(sun,d));\n a+=vec3(1.,.946,.838)*(.29*pow(g,9.)+.46*pow(g,44.)+1.42*pow(g,588.)+3.6*smoothstep(.99989,.99998,g));\n vec3 evening=mix(vec3(1.57,.553,.239),vec3(.103,.181,.368),smoothstep(-.04,.276,d.z));\n evening*=vec3(.39,.45,.52)+s*.63;\n evening+=vec3(1.3,.49,.208)*(1.565*pow(g,34.)+2.84*pow(g,512.));\n\n float air=smoothstep(.022,.53,d.z);\n a*=mix(vec3(1.),vec3(.762,.942,1.127),air);\n evening+=vec3(.339,.19,.079)*(1.-smoothstep(.035,.184,abs(d.z)))*(.289+.711*g);\n return mix(a,evening,dusk);\n}\nvec3 viewColor(vec3 rgb){\n vec3 x=max(rgb*exposure,vec3(0.));\n // 中间调线性过渡，高光肩部保留层次\n vec3 a=(x*(1.873*x+.196)+.000615)/(x*(1.768*x+.697)+.256);\n a=pow(clamp(a,0.,1.),vec3(.47));\n float y=dot(a,vec3(.222,.694,.084));\n return clamp(mix(vec3(y),a,1.113),0.,1.);\n}\nfloat hashP(vec2 p){\n vec3 p3=fract(p.xyx*.1031);\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\n","depth.frag":"in vec2 uv;\nflat in float kind;\nflat in float tx;\nuniform sampler2D leafMap;\nvoid main(){\n if(kind==3.||kind==10.||tx==14.)discard;\n if(kind==6.&&texture(leafMap,uv).a<.5)discard;\n}\n","depth.vert":"layout(location=0) in vec3 inPos;\nlayout(location=1) in uvec4 inN;\nlayout(location=2) in vec2 inUV;\nlayout(location=4) in vec4 inTr;\nlayout(location=5) in vec4 inScale;\nuniform mat4 VP;\nuniform sampler2D lut;\nout vec2 uv;\nflat out float kind;\nflat out float tx;\nvoid main(){\n vec2 r=vec2(cos(inTr.w),sin(inTr.w));\n mat2 T=mat2(r,vec2(-r.y,r.x));\n vec3 p=inPos*inScale.xyz;\n p.xy=T*p.xy;\n p+=inTr.xyz;\n vec4 m=texelFetch(lut,ivec2(int(inN.w),1),0);\n kind=m.a; tx=m.x;\n uv=inUV;\n gl_Position=VP*vec4(p,1.);\n}\n","drops.frag":"in vec2 pos;\nin vec4 art;\nlayout(location=0)out vec4 pixel;\nvoid main(){\n if(art.w<.0){\n  float r=length(pos);\n  pixel=vec4(art.rgb*(.876+.26*pos.y),.993*(1.-smoothstep(.63,1.,r)));\n }else{\n  vec2 p=vec2(abs(pos.x)-.21,pos.y);\n  float w=exp(-dot(pos*pos,vec2(4.6,5.9)));\n  float tap=exp(-dot(p*p,vec2(24.,12.)));\n  pixel=vec4(.026,.039,.054,art.w*(.6*tap+.79*w)*smoothstep(.0,.22,1.-max(abs(pos.x),abs(pos.y))));\n }\n}\n","drops.vert":"layout(location=0)in vec4 item;\nlayout(location=1)in vec4 style;\nuniform mat4 VP;\nuniform vec3 right0;\nuniform vec3 up0;\nout vec2 pos;\nout vec4 art;\nvoid main(){\n vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;\n vec3 t;\n if(style.w<.0)t=(right0*p.x+up0*p.y)*item.w;\n else{\n  vec2 y=style.xy;\n  t=vec3((y*p.y+vec2(-y.y,y.x)*p.x*style.z)*item.w,.0);\n }\n gl_Position=VP*vec4(t+item.xyz,1.);\n art=style;\n pos=p;\n}\n","finish.frag":"//COMMON\nin vec2 tex;\nuniform sampler2D accum;\nuniform sampler2D geometry;\nuniform sampler2D desktop;\nuniform vec2 inverse;\nuniform float sampleCount;\nuniform float stock;\nuniform float lineframe;\nuniform float opacity;\nuniform float bloom;\nuniform float grain;\nuniform float barrel;\nuniform float edgeMix;\nuniform float white;\nuniform vec3 tint;\nout vec4 pixel;\nfloat luma(vec3 a){return dot(a,vec3(.213,.716,.071));}\nvec3 develop(vec3 rgb){\n // 中性灰点与亮部的软肩。对偏色高光使用同一亮度相关系数。\n vec3 c=max(vec3(0.),rgb*tint);\n float m=luma(c);\n vec3 v=(c*(1.769*c+.213)+.00073)/(c*(1.761*c+.682)+.285);\n float y=(m*(1.769*m+.213)+.00073)/(m*(1.761*m+.682)+.285);\n float sat=mix(1.024,.827,smoothstep(.48,2.46,m));\n v=mix(vec3(y),v,sat);\n v=mix(v,vec3(min(1.,y)),.226*smoothstep(.6,1.,y));\n v=pow(clamp(v,0.,1.),vec3(.469));\n vec3 u=v*(1.041-.049*v);\n u+=vec3(.003,.008,.019)*(1.-y)*(1.-y)+vec3(.009,.001,-.017)*y*(1.-y);\n return clamp(u,0.,1.);\n}\nfloat border(vec2 st,vec4 mid,vec3 al){\n vec4 n=texture(geometry,st);\n float x=abs(n.w-mid.w)/max(.002,mid.w);\n float a=smoothstep(.083,.65,length(n.xyz-mid.xyz));\n float j=length(textureLod(accum,st,0.).rgb-al);\n return max(max(.91*a,smoothstep(.015,.055,x)),.744*smoothstep(.129,.23,j));\n}\nvoid main(){\n vec2 u=tex-.5;\n vec2 uv=u*(1.-barrel*(.74-dot(u,u)))+.5;\n vec3 a=textureLod(accum,uv,0.).rgb;\n vec3 x=textureLod(accum,uv+vec2(inverse.x,0.),0.).rgb;\n vec3 y=textureLod(accum,uv+vec2(0.,inverse.y),0.).rgb;\n vec3 z=textureLod(accum,uv-vec2(inverse.x,0.),0.).rgb;\n vec3 w=textureLod(accum,uv-vec2(0.,inverse.y),0.).rgb;\n vec3 lo=(x+y+z+w)*.25;\n vec3 high=a-lo;\n float diff=length(high);\n float edge=smoothstep(.076,.533,diff);\n float contrast=edgeMix*mix(.158,.064,edge);\n vec3 q=max(vec3(.0),a+contrast*clamp(high,vec3(-.136),vec3(.235)));\n if(sampleCount<1.9)q=mix(q,lo,.308*edge);\n vec3 near=textureLod(accum,uv,1.65).rgb;\n vec3 ave=textureLod(accum,uv,3.43).rgb;\n vec3 far=textureLod(accum,uv,5.07).rgb;\n vec3 wide=textureLod(accum,uv,6.75).rgb;\n vec3 diffusion=near*.22+ave*.38+far*.243+wide*.157;\n vec3 glare=max(diffusion-.644,vec3(.0));\n vec3 hdr=mix(q,diffusion,bloom*.036)+bloom*(glare*.093+wide*.013);\n vec3 rgb=develop(hdr);\n if(lineframe>0.){\n  vec4 mid=texture(geometry,uv);\n  float ed=0.;\n  for(int i=0;i<4;i++){\n   vec2 delta=vec2(float((i&1)*2-1),float((i>>1)*2-1))*vec2(.651,.711)*inverse;\n   ed+=border(uv+delta,mid,a);\n  }\n  float f=clamp(ed*.369,0.,1.);\n  float d=clamp(1.-smoothstep(58.,239.,mid.w),.094,1.);\n  vec3 sheet=vec3(.955,.96,.979);\n  vec3 ink=mix(vec3(.135,.157,.213),vec3(.28,.117,.477),smoothstep(.1,.9,tex.x));\n  float sweep=1.-smoothstep(.0,.133,abs(lineframe-.63*tex.x-.211*(1.-tex.y)-.074));\n  ink=mix(ink,vec3(.419,.293,.86),sweep);\n  float seen=smoothstep(-.144,.017,lineframe-.515*tex.x-.205*(1.-tex.y));\n  sheet-=.051*d*(1.-min(1.,luma(a)));\n  sheet=mix(sheet,ink,f*d);\n  float real=smoothstep(.0,.423,lineframe-.729-.261*tex.x-.19*(1.-tex.y));\n  rgb=mix(mix(vec3(.994),sheet,seen),rgb,real);\n  if(opacity>0.)rgb=mix(rgb,textureLod(desktop,tex,0.).rgb,opacity);\n }\n float s=(hashP(gl_FragCoord.xy+fract(time*vec2(.853,3.711))*8192.)-.5);\n rgb+=grain*s*mix(.61,1.,smoothstep(.09,.34,luma(rgb)));\n pixel=vec4(mix(clamp(rgb,0.,1.),vec3(.018,.023,.033),stock),1.);\n}\n","grade.frag":"// 输出分辨率下的边缘平滑。只在有亮度落差的位置付出斜向采样代价。\n// 保留近处校名、制服字样和黑板线条。接触暗部统计使用同一份不透明深度。\nin vec2 tex;\nuniform sampler2D scene;\nuniform sampler2D depthBuf;\nuniform vec2 invSize;\nuniform vec2 zf;\nuniform float quality;\nout vec4 pixel;\nfloat depth(vec2 p){\n float z=texture(depthBuf,p).r;\n return zf.x/(1.-z*(1.-zf.x/zf.y));\n}\nfloat Y(vec3 a){return dot(a,vec3(.258,.63,.112));}\nvec3 coverage(vec3 a,vec3 l,vec3 r,vec3 b,vec3 t){\n float m=Y(a),L=Y(l),R=Y(r),B=Y(b),T=Y(t);\n float hi=max(m,max(max(L,R),max(B,T)));\n float lo=min(m,min(min(L,R),min(B,T)));\n vec3 avg=.25*(l+r+b+t);\n float range=hi-lo;\n // 色差低的地方适量保留木纹和布纹，不在深浅交界画亮边。\n vec3 fine=clamp((a-avg)*.213,vec3(-.019),vec3(.019));\n if(range<max(.042,hi*.101))return a+fine;\n vec2 gradient=vec2(T-B,L-R);\n float magnitude=max(abs(gradient.x),abs(gradient.y));\n float iso=smoothstep(.19,.59,magnitude/max(.001,range));\n vec2 d=invSize*gradient/max(.037,magnitude);\n vec3 along=(texture(scene,tex+.629*d).rgb+texture(scene,tex-.629*d).rgb)*.5;\n vec3 slow=(texture(scene,tex+1.445*d).rgb+texture(scene,tex-1.445*d).rgb)*.5;\n float k=1.-smoothstep(.08,.48,abs(Y(slow)-m)/max(.02,range));\n vec3 filterC=mix(along,slow,.317*k);\n float edge=smoothstep(.053,.34,range);\n float jag=smoothstep(.088,.419,abs(m-Y(avg))/range);\n float mixW=.284*edge*mix(.54,1.,jag);\n vec3 coarse=mix(a,avg,mixW);\n return mix(coarse,mix(a,filterC,(.451+.369*jag)*edge),iso);\n}\nvoid main(){\n vec3 a=texture(scene,tex).rgb;\n vec2 X=vec2(invSize.x,0.),V=vec2(0.,invSize.y);\n vec3 l=texture(scene,tex-X).rgb,r=texture(scene,tex+X).rgb;\n vec3 b=texture(scene,tex-V).rgb,t=texture(scene,tex+V).rgb;\n vec3 outC=coverage(a,l,r,b,t);\n float z=depth(tex);\n float f=0.;\n if(z<82.&&quality>.55){\n  float rad=clamp((.175/invSize.y)/z,2.33,23.);\n  vec2 sh=vec2(.83,.56);\n  int count=quality>1.5?6:3;\n  for(int i=0;i<6;i++){\n   if(i>=count)break;\n   float stepLen=quality>1.5?.133+.152*float(i):.169+.336*float(i);\n   vec2 delta=sh*stepLen*rad*invSize;\n   float p=depth(tex+delta);\n   float q=depth(tex-delta);\n   float a1=z-min(p,q);\n   float edge=clamp((2.*z-p-q)*.75/max(a1,.0001),0.,1.);\n   float s=max(.004,z*.0016);\n   f+=smoothstep(s*.39,s*2.76,a1)*(1.-smoothstep(s*31.+.049,s*77.+.23,a1))*(.282+.718*edge);\n   sh=mat2(-.7374,.6755,-.6755,-.7374)*sh;\n  }\n  f*=quality>1.5?.042:.071;\n }\n outC*=1.-min(.217,f);\n vec2 tc=tex*(1.-tex.yx);\n float vig=tc.x*tc.y*16.;\n outC*=.939+.061*smoothstep(0.,.96,vig);\n outC=outC*vec3(1.01,1.003,.988)+vec3(.003,.004,.007);\n pixel=vec4(outC,1.);\n}\n","ink.frag":"in vec2 tex;\nuniform sampler2D board;\nuniform float dusk;\nout vec4 pixel;\nvoid main(){\n vec4 a=texture(board,tex);\n if(a.a<.026)discard;\n pixel=vec4(a.rgb*(1.-dusk*.32),a.a*.926);\n}\n","ink.vert":"layout(location=0) in vec3 inPos;\nlayout(location=1) in vec2 inUV;\nuniform mat4 VP;\nout vec2 tex;\nvoid main(){\n tex=inUV;gl_Position=VP*vec4(inPos,1.);\n}\n","mate.frag":"in vec3 rest;\nin vec3 world_normal;\nin vec3 eye_direction;\nin vec4 dye;\nin vec2 coord;\nin float facingCloth;\nuniform float likeness;\nuniform vec2 portrait_info;\nuniform vec4 face;\nuniform float dusk;\nuniform float indoors;\nuniform vec3 bird_color;\nuniform vec3 key_light;\nuniform sampler2D print_map;\nlayout(location=0)out vec4 pixel;\n// 奶蛙的表皮与脸共用材质。基础形取自三视图，闭眼与开口取录屏的前俯、后仰帧。\n// 正面 +X，+Y 是角色的左侧，所有坐标单位都是米。\nfloat f_ink(float d,float aa){\n\treturn 1.-smoothstep(-aa,aa,d);\n}\nvec3 frog_light(vec3 dye,vec3 p,vec3 n,vec3 l,vec3 v,float dusk0,float room,float blocked,float occlusion){\n\tfloat ln=dot(l,n);\n\tfloat vn=clamp(dot(v,n),0.,1.);\n\tfloat sky=clamp(.51+.49*n.z,0.,1.);\n\tfloat diffuse=clamp((ln+.51)/1.51,0.,1.);\n\tfloat warm=clamp(.5+.5*ln,0.,1.);\n\tfloat facing=pow(1.-vn,3.);\n\tfloat soft=pow(max(.0,dot(normalize(v+l),n)),14.);\n\tfloat upward=clamp(.51+.49*reflect(-v,n).z,0.,1.);\n\tfloat shadow=clamp(blocked,.0,1.);\n\t// 罩在漫射层上的微暖反弹。球馆灯与日光的色温、边缘反射各自保留。\n\tvec3 ambient=mix(vec3(.451,.362,.295),vec3(.797,.852,.978),sky);\n\tvec3 key=mix(vec3(1.,.982,.918),vec3(.928,.838,.738),room);\n\tkey*=mix(vec3(1.),vec3(1.075,.629,.356),dusk0);\n\tambient*=mix(vec3(1.),vec3(.623,.633,.681),dusk0);\n\tambient*=1.-.081*room;\n\tvec3 hue=dye;\n\t// 近景用连续方程复原腹斑，消除跨过稀疏三角形的锯齿。\n\tfloat z=(p.z-1.016)/(p.z>1.016?.377:.214);\n\tfloat h=p.y/.402;\n\tfloat body=(1.-smoothstep(.926,1.098,z*z+h*h))*smoothstep(.35,.624,dye.b);\n\tfloat front=smoothstep(.01,.142,p.x)*(1.-smoothstep(.336,.39,abs(p.y)));\n\tvec3 yellow=mix(vec3(.935,.694,.294),vec3(1.,.918,.417),smoothstep(.36,1.816,p.z));\n\tvec3 belly=mix(yellow,vec3(1.,.946,.854),body);\n\tfloat ventral=smoothstep(.58,.763,p.z)*(1.-smoothstep(1.392,1.493,p.z))*front;\n\thue=mix(hue,belly,.769*ventral);\n\tfloat foot=.766+.234*smoothstep(.017,.214,p.z);\n\tfloat ao=foot*(1.-1.038*occlusion);\n\tvec3 light=ambient*(.714+.125*warm)+key*(.62*diffuse)*mix(.453,1.,shadow);\n\tvec3 radiance=hue*hue*light*ao;\n\tradiance+=vec3(.08,.058,.027)*diffuse*diffuse*mix(.264,1.,shadow)*ao;\n\tradiance+=key*soft*(.065+.018*room)*(.32+.68*shadow);\n\tradiance+=vec3(.098,.13,.179)*upward*(.1+.9*facing);\n\tradiance+=vec3(.097,.046,.013)*max(0.,-ln)*(.13+.87*facing);\n\tradiance+=vec3(.05,.025,.001)*(.9-.63*sky)*ao*smoothstep(.38,.693,p.z);\n\t// 高光柔和滚降，同时给眼窝、手指间留明暗。\n\tvec3 x=max(vec3(.0),radiance);\n\treturn clamp(sqrt(x*1.182/(1.+.293*x))*.992,vec3(.003),vec3(1.));\n}\nvec3 frog_color(vec3 base,vec3 bindpos,vec4 mood,float sunset,float room){\n\tfloat h=abs(bindpos.y);\n\tfloat pz=bindpos.z;\n\tfloat px=clamp(max(fwidth(bindpos.y),fwidth(pz))*.571,.00031,.027);\n\tvec3 light=mix(vec3(1.),vec3(.924,.742,.634),sunset)*mix(1.,.937,room);\n\tvec3 c=base;\n\tif(bindpos.x<.016||pz<1.438||pz>1.916)return c;\n\tfloat sleepy=clamp(-mood.w,0.,1.);\n\tfloat blink=smoothstep(.062,.975,mood.y);\n\tfloat laugh=smoothstep(.317,.944,mood.x);\n\t// 眼心距约 83 像素，外缘宽约 32 像素。仅保留眼球表面的弱窗光。\n\tfloat yy=pz-1.8004;\n\tfloat xx=h-.11665+.198*yy;\n\tfloat angle=mix(.011,-.009,sleepy);\n\tfloat arch=angle*(1.-pow(clamp(abs(xx)/.04,0.,1.),2.))-.002;\n\tfloat height=max(.00062,.0517*(1.-blink));\n\tvec2 uv=vec2(xx/.044,(yy-arch*blink)/height);\n\tfloat radius=length(uv);\n\tfloat aa=clamp(px/max(.004,height),.006,1.73);\n\tfloat mask=f_ink(radius-1.,aa)*(1.-smoothstep(.772,.966,blink));\n\tfloat cap=smoothstep(-.923,.886,uv.y-.26*uv.x);\n\tvec3 iris=mix(vec3(.368,.532,.225),vec3(.62,.797,.402),cap);\n\tiris*=.73+.27*f_ink(radius-.921,max(aa,.106));\n\tfloat pupil=length((uv+vec2(.039,.067))*vec2(1.,.973));\n\tiris=mix(iris,vec3(.018,.025,.009),f_ink(pupil-.536,aa));\n\tvec2 gl=vec2(bindpos.y<0.?-uv.x:uv.x,uv.y);\n\tfloat shine=length((gl-vec2(.241,.211))*vec2(.94,1.34));\n\tiris+=vec3(.314,.362,.391)*exp(-shine*shine*118.)*(1.-smoothstep(.078,.356,aa));\n\tiris+=vec3(.086,.102,.139)*exp(-shine*shine*9.)+.051*cap*cap;\n\tfloat ao=1.-smoothstep(.961,1.23+aa,radius);\n\tc*=1.-.166*ao*(1.-blink);\n\tc=mix(c,iris*mix(vec3(1.),light,.72),mask);\n\tfloat line=length(vec2(max(abs(xx)-.037,0.),yy-arch));\n\tfloat eyelid=exp(-line*line/.000468)*smoothstep(.171,.931,blink);\n\tc=mix(c,c*vec3(.916,.81,.69),eyelid);\n\tc=mix(c,vec3(.189,.164,.048)*light,f_ink(line-.0048,px)*smoothstep(.65,.974,blink));\n\t// 原貌嘴线约 3 像素弧高。下巴随表情目标下沉，齿缘贴合嘴角。\n\tfloat w=.082+.036*laugh;\n\tfloat x=h/w;\n\tfloat u=min(x,1.);\n\tfloat q=max(.0,1.-u*u);\n\tfloat lip=1.6968+.0087*u*u+(.001-.009*q)*laugh;\n\tfloat gap=.151*laugh*pow(q,.655);\n\tfloat md=length(vec2(max(h-w,0.),pz-lip+gap*.5))-.5*gap;\n\tfloat width=.0005+.0031*pow(q,.67);\n\tfloat soft=q*(1.-laugh);\n\tfloat shade=(pz-lip-.0005)/.0066;\n\tfloat bright=(pz-lip+.0066)/.0066;\n\tc=mix(c,vec3(1.,.894,.517)*light,.326*exp(-bright*bright)*soft);\n\tc=mix(c,vec3(.51,.254,.041)*light,.36*exp(-shade*shade)*soft);\n\tc*=1.-.234*exp(-md*md/.000148)*laugh;\n\tfloat ink=f_ink(md-width,max(px,.0016));\n\tif(px>.0046&&laugh<.001)ink*=clamp(.0065/px,.22,1.);\n\tfloat depth=clamp((lip-pz)/max(gap,.0001),0.,1.);\n\tvec3 mouth=mix(vec3(.203,.086,.018),mix(vec3(.047,.021,.019),vec3(.157,.067,.062),depth*depth),laugh);\n\tfloat teeth=smoothstep(.371,.872,laugh);\n\tfloat rise=lip-pz;\n\tfloat ftop=gap*.159+.0011*cos(23.*u);\n\tfloat top=f_ink(rise-ftop,px)*smoothstep(.0001,.0041+px,rise)*smoothstep(.0,.049,gap);\n\tfloat low=f_ink(gap-rise-.164*gap,px)*smoothstep(.001,.006+px,gap-rise);\n\tlow*=1.-smoothstep(.645,.833,u);\n\tfloat tongue=smoothstep(.619,.873,depth-.16*u*u)*f_ink(u-.65,max(.091,aa*.4));\n\tmouth=mix(mouth,vec3(.466,.177,.168),tongue*teeth);\n\tmouth=mix(mouth,mix(vec3(.632,.566,.463),vec3(.996,.955,.813),q),teeth*max(top,low*.825));\n\tc=mix(c,mouth*light,ink);\n\treturn c;\n}\n\n// 校友眼球的局部坐标以毫米标定，左右眼上方由眼睑投下一层浅影。\nvec3 eye_studio(vec2 uv,vec3 rest,vec3 n,vec3 v,vec3 l,float eve,float room,float blink){\n vec2 p=uv-vec2(.499,.502);\n float aa=clamp(max(fwidth(uv.x),fwidth(uv.y))*.523,.001,.28);\n float d=length(p);\n float r=clamp(d/.18,.0,1.);\n float a=atan(p.y,p.x+.00001);\n vec3 sclera=vec3(.838,.786,.725);\n float haze=clamp(.663+.306*dot(l,n)+.125*n.z,.29,1.);\n vec3 c=sclera*haze;\n float iris=f_ink(d-.18,aa);\n float filaments=(.067*sin(a*41.+sin(a*11.))+.041*sin(a*71.+r*3.))*(1.-smoothstep(.016,.05,aa));\n vec3 chestnut=mix(vec3(.121,.076,.052),vec3(.334,.197,.112),.6-.38*sin(a)+filaments);\n vec3 center=mix(vec3(.076,.045,.027),chestnut,1.-smoothstep(.746,1.001,r));\n center=mix(center,vec3(.025,.019,.02),f_ink(d-.091,aa));\n c=mix(c,center,iris);\n c*=.726+.274*(1.-smoothstep(-.036,.171,p.y+.21*blink));\n c*=1.-.222*smoothstep(.223,.54,abs(p.x));\n vec2 u=vec2((rest.y<0.?-1.:1.)*p.x,p.y);\n float glint=length((u-vec2(.039,.014))*vec2(.89,1.37));\n float reflection=.934*f_ink(glint-.028,aa)+.218*exp(-glint*glint/.0033);\n reflection*=1.-smoothstep(.047,.099,aa);\n c+=vec3(.874,.954,1.)*(reflection+.058*max(.0,dot(l,n))*(1.-r));\n c=mix(c,c*vec3(.814,.696,.591),eve)*mix(1.,.878,room);\n return c;\n}\n\nfloat jlsq(float v){return v*v;}\nfloat pupil_noise(vec2 p){\n vec3 h=fract(p.xyx*vec3(.1423,.1231,.1307));\n h+=dot(h,h.yzx+21.813);\n return fract((h.x+h.y)*h.z);\n}\n// 服装近景的同一张脸。校友的五官按合成人体绑定空间着色。\nvec3 student_skin(vec3 tint,vec3 p,vec3 n,vec3 v,vec3 l,float night,float room,float shade,float wink,float happy){\n float is_head=smoothstep(1.629,1.72,p.z);\n float mask=smoothstep(.044,.08,p.x)*is_head;\n float scale=max(.00017,fwidth(p.z)*.571);\n float y=abs(p.y),z=p.z;\n vec3 skin=tint;\n float eye_d=y-.033;\n float cheek=exp(-jlsq((z-1.783)/.026)-jlsq((y-.049)/.025));\n float temple=smoothstep(.045,.085,y)*(1.-smoothstep(1.78,1.83,z));\n float reddening=mask*cheek+.584*temple*is_head;\n skin*=mix(vec3(1.),vec3(1.007,.939,.955),reddening);\n float shadow_eye=exp(-eye_d*eye_d/.00048-(z-1.817)*(z-1.817)/.000139)*mask;\n float forehead=smoothstep(1.815,1.873,z-.012*sin(95.*p.y))*(1.-.12*n.z);\n float jaw=1.-smoothstep(1.677,1.712,z);\n float occlusion=1.-.105*shadow_eye-.31*forehead-.231*jaw*smoothstep(1.567,1.67,z);\n float rim=max(.0,dot(n,l));\n float sky=clamp(n.z*.52+.48,0.,1.);\n float diffuse=clamp((dot(n,l)+.378)/1.378,.0,1.);\n vec3 warm=mix(vec3(1.06,.943,.85),vec3(.961,.872,.821),room);\n vec3 side=mix(vec3(.36,.286,.281),vec3(.647,.718,.862),sky);\n side*=mix(vec3(1.),vec3(.45,.497,.647),night);\n warm*=mix(vec3(1.),vec3(1.081,.571,.327),night);\n float gloss=pow(max(.0,dot(normalize(v+l),n)),27.);\n float edge=pow(1.-clamp(dot(v,n),.0,1.),3.7);\n float fleck=pupil_noise(floor(vec2(p.y*2430.+p.x*847.,p.z*2657.)));\n skin*=1.+(fleck-.5)*.051*(1.-smoothstep(.00025,.00116,scale));\n vec3 energy=skin*skin*(.829*side+warm*diffuse*.811*mix(.259,1.,shade))*occlusion;\n energy+=warm*.047*gloss*(.41+.59*shade);\n energy+=vec3(.055,.059,.073)*edge*(.36+.64*sky)+vec3(.162,.02,.01)*max(.0,-dot(l,n))*edge;\n vec3 c=sqrt(max(vec3(.001),energy*1.167/(1.+energy*.364)));\n if(mask>.01){\n  float u=clamp((y-.011)/.049,0.,1.);\n  float raised=sin(.865*3.141593*u);\n  float base=1.824+.0039*raised-.0027*u*u+.0027*happy+.0013*(p.y<.0?u:1.-u);\n  float hairs=sin((y-.41*(z-base)) * 6319.+sin(y*359.))*(1.-smoothstep(.00019,.00061,scale));\n  float width=(.0033+.00069*raised)*(1.-.787*pow(u,2.94))*(1.+.098*hairs);\n  float brow=smoothstep(.009,.016,y)*(1.-smoothstep(.054,.062,y))*f_ink(abs(z-base)-width,.00128+scale);\n  float arch=exp(-.5*jlsq((z-base)/.006))*smoothstep(.007,.016,y)*(1.-smoothstep(.049,.066,y));\n  c*=1.-.136*arch*mask;\n  vec3 ink=vec3(.103,.069,.06)*(.956+.2*hairs+.103*rim);\n  c=mix(c,ink,.87*brow*mask);\n  float d=abs(eye_d)/.016;\n  float h=1.808+.00416*(1.-d*d)+.095*eye_d-.0069*wink;\n  float fold=f_ink(abs(z-h)-.00079,.00051+scale)*(1.-smoothstep(.76,1.139,d));\n  c=mix(c,ink,.542*fold*mask);\n  c*=1.-.13*exp(-jlsq((z-h-.0032)/.00129))*mask*(1.-smoothstep(.74,1.21,d))*(1.-wink);\n }\n return clamp(c,.001,1.);\n}\nvec3 student_hair(vec3 base,vec2 uv,vec3 n,vec3 v,vec3 l,float night,float room,float shade){\n float x=fract(uv.x),y=uv.y,k=floor(uv.x);\n float a=x+.046*sin(3.7*y+.77*k)+.015*cos(y*4.62+1.37*k);\n float f=fwidth(uv.x);\n float ripple=(1.-smoothstep(.042,.218,f))*(.059*sin(42.*a+3.*k)+.104*cos(21.3*a+k));\n ripple+=.139*sin(134.*a+2.91*k)*(1.-smoothstep(.014,.047,f));\n float nL=max(.0,dot(l,n)),t=clamp(.41+.59*n.z,0.,1.);\n float gloss=pow(max(.0,dot(v,reflect(-l,n))),5.);\n float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);\n vec3 c=base*(.571+.361*nL+.393*t)*(1.+ripple);\n c+=vec3(.106,.108,.125)*(.28+.72*shade)*(gloss+.39*t*t)*(.73+.27*sin(12.*a+k));\n c+=vec3(.085,.107,.157)*edge*(.16+.84*t);\n return c*mix(vec3(1.),vec3(.829,.659,.544),night)*mix(1.,.944,room);\n}\n\n// 校服和鸽羽，实时相机和试衣镜共用。输入和返回值采用 sRGB。\nvec3 finish_cloth(vec3 src,vec3 n,vec3 eyevec,vec3 lightdir,vec3 vbind,float tag,vec4 outfit,float day_end,float shelter,vec4 delight,vec3 plumage,vec2 coord01){\n\tvec3 v=normalize(eyevec);\n\tvec3 l=normalize(lightdir);\n\tn=normalize(n);\n\tif(dot(n,v)<-.021&&tag!=8.)n=-n;\n\tfloat facing=max(.0,dot(n,v));\n\tfloat edge=pow(1.-min(1.,facing),3.2);\n\tfloat up=clamp(.5+n.z*.5,0.,1.);\n\tif(tag==1.)return student_skin(src,vbind,n,v,l,day_end,shelter,1.,delight.y,delight.x);\n\tif(tag==4.)return student_hair(src,vec2(coord01.x,1.-coord01.y),n,v,l,day_end,shelter,1.);\n\tif(tag==14.)return eye_studio(vec2(coord01.x,1.-coord01.y),vbind,n,v,l,day_end,shelter,delight.y);\n\tbool bird=tag>=15.;\n\tbool frog=tag==8.;\n\tbool eye=tag==9.||tag==10.||tag==19.;\n\tbool fabric=tag==2.||tag==5.||tag==7.;\n\tbool skin=tag==1.;\n\tvec3 c=src;\n\tif(tag==7.)c=mix(src,outfit.rgb,outfit.a);\n\tif(frog){\n\t\tvec3 surface=frog_light(src,vbind,n,l,v,day_end,shelter,1.,.0);\n\t\treturn frog_color(surface,vbind,delight,day_end,shelter);\n\t}\n\t\n\tif(fabric){\n\t\tfloat px=length(fwidth(vbind));\n\t\tvec2 t=vec2(vbind.y*383.+vbind.x*325.,(vbind.z+.13*vbind.y)*364.);\n\t\tfloat weave=sin(t.x*6.283)*cos(t.y*6.283);\n\t\tc*=1.+weave*.062*(1.-smoothstep(.00051,.0021,px));\n\t}\n\tif(bird){\n\t\tif(tag==16.){\n\t\t\tvec3 pearl=mix(vec3(.594,.346,.647),vec3(.138,.727,.56),smoothstep(.034,.675,facing+.29*n.z-.115*n.x));\n\t\t\tc=mix(c,mix(pearl*.51,pearl,.684),plumage.x*.629);\n\t\t}\n\t\tif(tag==17.)c=mix(c,c*plumage.y,.749);\n\t\tif(tag<18.)c=mix(c,vec3(.985,.943,.873)*(.445+.653*c.r),plumage.z);\n\t}\n\tfloat k=dot(l,n);\n\tfloat wrap=frog?.292:(skin?.154:.119);\n\tfloat diffuse=clamp((k+wrap)/(1.+wrap),.0,1.);\n\tif(frog||bird)diffuse=.44*diffuse+.37*smoothstep(-.126,.15,k)+.19*smoothstep(.39,.924,k);\n\tvec3 ambient=mix(vec3(.307,.266,.266),vec3(.59,.665,.796),up);\n\tvec3 direct=mix(vec3(1.066,.962,.796),vec3(1.27,.686,.346),day_end);\n\tdirect*=mix(1.,.445,shelter);\n\tambient*=mix(vec3(1.),vec3(.53,.586,.736),day_end);\n\tfloat occ=1.;\n\tif(!bird){\n\t\tocc*=.694+.306*smoothstep(.024,.38,vbind.z);\n\t\tif(tag==7.)occ*=1.-.16*smoothstep(1.335,1.496,vbind.z);\n\t\tif(frog)occ*=.79+.21*smoothstep(1.472,1.667,vbind.z);\n\t}\n\tvec3 h=normalize(v+l);\n\tfloat spec=pow(max(.0,dot(n,h)),eye?114.:(fabric?21.:(frog?33.:38.)));\n\tfloat intensity=eye?.32:(frog?.048:(skin?.034:(fabric?.009:.019)));\n\tvec3 rgb=c*c*(ambient+direct*diffuse)*occ;\n\trgb+=direct*intensity*spec;\n\trgb+=edge*(mix(vec3(.152,.181,.237),vec3(.44,.394,.305),up))*(eye?.118:(fabric?.113:.294))*(1.-.46*day_end);\n\tif(eye){\n\t\trgb+=vec3(.066,.102,.113)*smoothstep(.36,.96,reflect(-v,n).z);\n\t}\n\tif(frog||skin)rgb+=vec3(.062,.016,.007)*edge*max(.0,-dot(l,v));\n\tvec3 result=sqrt(max(vec3(.00004),rgb*1.131/(1.+.407*rgb)));\n\t\n\treturn clamp(result,vec3(.0),vec3(1.));\n}\n\nvoid main(){\n float tag=floor(dye.a*255.+.5);\n vec4 patch0=texture(print_map,likeness==2.?vec2(.390625,0.)+coord*.609375:coord);\n if(likeness==1.)patch0.a*=facingCloth;\n vec3 col=finish_cloth(dye.rgb,world_normal,eye_direction,key_light,rest,floor(dye.a*255.+.5),patch0,dusk,indoors,face,bird_color,coord);\n if(likeness>.5&&(tag==1.||tag==14.)&&rest.z>1.661&&rest.x>.016){\n  // 原正面头部取样坐标系，以瞳孔间距及双眼高度对齐。绕到耳后渐隐。\n  // 两套头型的瞳距分别为 65.06 与 61.16 mm，越过面颊后自然过渡。\n  float aperture=portrait_info.x;\n  float sharp=portrait_info.y;\n  vec2 metric=vec2(rest.y*aperture,1.80835-rest.z);\n  // 第二套头型的鼻底和唇缝距眼轴更近，使用分段的纵向收缩，避免叠出第二道嘴。\n  float compactHead=smoothstep(1.01,1.05,aperture);\n  float jaw=smoothstep(.011,.062,metric.y);\n  float yMap=metric.y*(1.+compactHead*(.092+.125*jaw)*smoothstep(-.009,.028,metric.y));\n  vec2 mapUV=vec2(.5,.4)+vec2(metric.x,yMap)/vec2(.17134,.23725);\n  vec4 front=texture(print_map,(vec2(8.)+clamp(mapUV,vec2(.004),vec2(.996))*376.)/1024.);\n  float w=front.a*smoothstep(.026,.071,rest.x)*(1.-smoothstep(.052,.079,abs(rest.y)));\n  vec3 n=normalize(world_normal),v=normalize(eye_direction),l=normalize(key_light);\n  if(dot(n,v)<0.)n=-n;\n  float key=clamp(.27+.73*dot(n,l),0.,1.);\n  vec3 light=vec3(.834,.86,.915)*(.958+.075*n.z)+vec3(.254,.223,.175)*mix(key,.47,indoors);\n  light*=mix(vec3(1.),vec3(.88,.784,.787),dusk);\n  vec3 clean=min(vec3(1.),front.rgb*light);\n  // 保留原有虹膜、眼球高光、唇缝和眨眼。照片细节不足时让三维表面承担更多的光照。\n  vec2 dEye=vec2(abs(metric.x)-.03253,metric.y);\n  float eyeZone=1.-smoothstep(.009,.024,length(dEye*vec2(.705,1.29)));\n  float lid=1.-smoothstep(.12,.83,face.y);\n  float colorMix=mix(.627,.92,sharp);\n  colorMix*=mix(1.,.52+.33*sharp,eyeZone)*(1.-eyeZone*(1.-lid));\n  if(tag==14.)colorMix=lid*mix(.105,.35,sharp);\n  // 照片中的刘海不会在模型的发际线下再出现一层。\n  float edge=smoothstep(1.672,1.713,rest.z)*(1.-smoothstep(.008,.025,-metric.y));\n  float centerBrow=1.-smoothstep(.010,.022,abs(metric.x));\n  edge*=1.-.98*centerBrow*smoothstep(.005,.014,-metric.y);\n  col=mix(col,clean,colorMix*w*edge);\n }\n pixel=vec4(col,1.);\n}\n","mate.vert":"layout(location=0)in vec3 vertex0;\nlayout(location=1)in vec3 normal0;\nlayout(location=2)in vec4 tint;\nlayout(location=3)in vec4 joints;\nlayout(location=4)in vec2 st;\nlayout(location=5)in vec4 delta;\nuniform mat4 VP;\nuniform vec3 cam;\nuniform vec4 bones[78];\nuniform vec4 face;\nuniform vec4 place;\nuniform vec2 angle;\nout vec3 rest;\nout vec3 world_normal;\nout vec3 eye_direction;\nout vec4 dye;\nout vec2 coord;\nuniform float likeness;\nout float facingCloth;\n// 奶蛙的弧形截面目标。权重在短袖、秋装、原貌三套网格间共用。\nvec3 round_face_vec(vec3 p,vec2 lip,float tag,float mouthex,float wink){\n if(abs(tag-8.)>.35)return vec3(0.);\n float a=p.z>1.748?wink:mouthex;\n return vec3(lip.x,.053*p.y*clamp(-lip.x*16.,0.,1.),lip.y)*a;\n}\nvec3 round_target(vec3 pos,vec4 goal,vec3 lip,float breath){\n float t=smoothstep(.652,.866,pos.z)*(1.-smoothstep(1.068,1.48,pos.z))*smoothstep(-.036,.33,pos.x);\n vec3 a=vec3(goal.x+.029*breath*t+lip.z,pos.y*(1.+.041*breath*t)+lip.y,goal.y-lip.x);\n // 下巴回收时，略向左肩偏头。嘴和眼在弯腰的三分之四视角仍然可见。\n float nod=-.529*smoothstep(1.405,1.725,pos.z)*smoothstep(-.243,.064,pos.x);\n vec2 q=a.xz-vec2(.654,1.24);\n a.xz=vec2(.654,1.24)+vec2(q.x*cos(nod)+q.y*sin(nod),q.y*cos(nod)-q.x*sin(nod));\n float turn=.556*smoothstep(1.382,1.777,pos.z)*smoothstep(-.365,-.061,pos.x);\n float c=cos(turn),s=sin(turn);\n float z=a.z-1.244;\n return vec3(a.x,c*a.y-s*z,1.244+s*a.y+c*z);\n}\nvec3 round_normal(vec3 n,float turn,float h){\n float nod=turn-.361*smoothstep(1.405,1.733,h);\n float s=sin(nod),c=cos(nod);\n float z=c*n.z-s*n.x;\n float tilt=.423*smoothstep(1.382,1.777,h);\n return vec3(c*n.x+s*n.z,cos(tilt)*n.y-sin(tilt)*z,sin(tilt)*n.y+cos(tilt)*z);\n}\n\nvoid main(){\n int i=int(joints.x+.1),j=int(joints.y+.1);\n vec4 x=mix(bones[3*i],bones[3*j],joints.z);\n vec4 y=mix(bones[3*i+1],bones[3*j+1],joints.z);\n vec4 z=mix(bones[3*i+2],bones[3*j+2],joints.z);\n float part=floor(tint.a*255.+.5);\n rest=vertex0;\n float mouth=part==8.?smoothstep(.32,.93,face.x):face.x;\n\tvec3 lip=joints.w>=4.?round_face_vec(vertex0,vec2(st.x,1.-st.y),part,mouth,face.y):delta.xyz*(joints.w>1.5?face.y:mouth);\n facingCloth=1.;\n if(likeness==1.&&part==7.){\n  lip=vec3(0.);facingCloth=delta.x;\n }\n vec3 p=vertex0+lip;\n if(part==13.&&face.w<.0){\n  float u=2.*st.x-1.;\n  p+=vec3(.011,.0085*sign(p.y),-.025)*(1.-u*u)*(-face.w);\n }else if(joints.w>1.5&&joints.w<3.5&&face.w<.0)p.x+=.024*face.w;\n if(i<=1){\n  float amt=smoothstep(.66,.978,p.z)*(1.-smoothstep(1.07,1.44,p.z))*smoothstep(.04,.34,p.x);\n  p.xy*=1.+.022*face.z*amt;\n }\n vec4 q=vec4(p,1.);\n vec3 body=vec3(dot(x,q),dot(y,q),dot(z,q));\n vec3 n=vec3(dot(x.xyz,normal0),dot(y.xyz,normal0),dot(z.xyz,normal0));\n if(joints.w>=4.&&face.w>1.){\n  float f=clamp(face.w-1.,0.,1.)*(joints.w-4.);\n  vec4 tar=vec4(round_target(vertex0,vec4(delta.xyz,joints.w),lip,face.z),1.);\n  vec3 bend_n=round_normal(normal0,delta.z,vertex0.z);\n  body=mix(body,vec3(dot(bones[0],tar),dot(bones[1],tar),dot(bones[2],tar)),f);\n  n=mix(n,vec3(dot(bones[0].xyz,bend_n),dot(bones[1].xyz,bend_n),dot(bones[2].xyz,bend_n)),f);\n }\n if((i==10||i==13)&&j==i+1){\n  float shrink=clamp(1.-length(n),0.,.83);\n  body+=n*(part==8.?.061:.047)*shrink/max(.225,1.-shrink);\n }\n mat2 xy=mat2(angle,vec2(-angle.y,angle.x));\n vec3 pt=place.xyz+vec3(xy*body.xy,body.z)*place.w;\n world_normal=vec3(xy*n.xy,n.z);\n eye_direction=cam-pt;\n dye=tint;\n coord=st;\n gl_Position=VP*vec4(pt,1.);\n}\n","ripples.frag":"in float alpha;\nin float pearl;\nuniform float dusk;\nout vec4 color;\nvoid main(){\n color=vec4(mix(vec3(.57,.89,.86),vec3(.98,.99,.967),pearl)*(1.-.35*dusk),alpha);\n}\n","ripples.vert":"layout(location=0) in vec4 splash;\nuniform mat4 VP;\nuniform float swell;\nout float alpha;\nout float pearl;\nvec2 turn(float a){return vec2(cos(a),sin(a));}\nvoid main(){\n int j=gl_VertexID/6,corner=gl_VertexID%6;\n int c=corner==3?0:corner>3?corner-2:corner;\n float rim=(c==2||c==3)?1.:0.;\n float u=(c==1||c==2)?1.:0.;\n float t=splash.z,gain=abs(splash.w);\n vec3 pt=vec3(splash.xy,splash.w<0.?-.307:-.273);\n if(splash.w< -1.99){\n  // 两道碎白浪沿肩后展开。方向取实际速度，u 和 rim 分别为沿程与横向。\n  float side=j<62?-1.:1.;\n  float q=(mod(float(j),62.)+u)/62.;\n  float strength=-splash.w-2.;\n  float pulse=6.283185*(3.*q-swell*1.82)+side*.67;\n  vec2 dir=turn(splash.z);\n  float band=.046+.032*strength;\n  float wing=.303+q*(.52+.288*strength)+.027*cos(pulse*2.)+.016*sin(31.416*q+side*swell);\n  float back=.159-(.92+.98*strength)*q+.033*sin(pulse);\n  pt.xy+=back*dir+side*(wing+rim*band)*vec2(-dir.y,dir.x);\n  pearl=.72+.235*cos(pulse-.13);\n  alpha=(.49+.24*cos(pulse)+.125*sin(79.*q))*(1.-smoothstep(.13,1.,q))*(1.-.76*rim)*strength;\n }else if(j<112){\n  float second=step(56.,float(j));\n  float d=max(0.,t-second*.158);\n  float a=(float(j)+u)*.11219974;\n  float radius=.043+gain*(.95-.9*exp(-2.49*d));\n  radius+=.015*sin(4.*a+gain)+.009*cos(9.*a+t*3.);\n  pt.xy+=turn(a)*(radius+rim*(splash.w<0.?.031+.019*gain:.013+.012*gain)*(1.-t*.69));\n  alpha=mix(.39,.22,second)*smoothstep(0.,.09,d)*(1.-smoothstep(.18,1.,d))*(1.-.77*rim);\n  pearl=(splash.w<0.?.61:.22)+sin(a*5.)*.179;\n  if(splash.w<0.)alpha*=1.57+.38*sin(13.*a+5.*t);\n }else{\n  float k=float(j-112);\n  float rand=fract(k*.7597+.326);\n  float d=max(0.,t-.064*rand)*(1.871+fract(k*.363));\n  float speed=.129+.34*fract(k*.9917+k*.34);\n  vec2 v=turn(k*2.39996);\n  pt.xy+=v*(.049+.138*rand*gain+speed*gain*d)+.015*(u-.5)*vec2(-v.y,v.x);\n  pt.z+=max(0.,d-d*d)*(.66+.93*fract(k*4.142))*gain+rim*.026*(1.-d);\n  alpha=.75*smoothstep(0.,.06,d)*(1.-smoothstep(.5,1.,d));\n  pearl=1.;\n }\n gl_Position=VP*vec4(pt,1.);\n}\n","screen.vert":"out vec2 tex;\nvoid main(){\n tex=vec2((gl_VertexID<<1)&2,gl_VertexID&2);\n gl_Position=vec4(tex*2.-1.,1.,1.);\n}\n","sky.frag":"//COMMON\nin vec2 tex;\nuniform mat3 basis;\nlayout(location=0) out vec4 pixel;\n#ifdef MOVIE\nlayout(location=1) out vec4 gbuf;\n#endif\nvoid main(){\n vec3 dir=normalize(basis*vec3(tex*2.-1.,1.));\n vec3 color=enviro(dir,0.);\n float haze=exp(-max(dir.z,0.)*11.);\n color=mix(color,mix(vec3(.748,.904,1.215),vec3(1.029,.526,.326),dusk),haze*.482);\n#ifdef MOVIE\n pixel=vec4(color,1.);\n gbuf=vec4(0.,0.,0.,1.e4);\n#else\n pixel=vec4(viewColor(color),1.);\n#endif\n}\n","world.frag":"//COMMON\nin vec3 pt;\nin vec3 nor;\nin vec2 uv;\nin vec4 variation;\nflat in vec4 surf;\nflat in vec4 opt;\nflat in vec4 pbr;\nflat in vec4 extra;\nflat in vec4 obj;\nflat in vec2 variationUV;\nuniform highp sampler2DArray tiles;\nuniform sampler2D atlas;\nuniform sampler2D leafMap;\nuniform sampler2D paintMap;\nuniform sampler2D grassMap;\nuniform sampler2D flagMap;\nuniform highp sampler2DShadow shadowTex;\nuniform highp sampler2DShadow zoneTex;\nuniform mat4 shadowVP;\nuniform mat4 zoneVP;\nuniform vec4 shInfo;\nuniform vec4 spot;\nuniform vec4 spotEx;\nuniform float quality;\nuniform vec4 bound;\nuniform float passGlass;\nuniform float focusDist;\nuniform float mirrored;\nuniform mat4 mirrorVP;\nuniform vec4 mirrorPlane;\nuniform sampler2D reflectMap;\nuniform sampler2D bounceMap;\nuniform sampler2D probeLut;\nuniform float probeStep;\nuniform float diningSlot;\nvec4 fieldAt(vec3 pp,int idx,out float ok){\n vec4 a=texelFetch(probeLut,ivec2(0,idx),0);\n vec4 b=texelFetch(probeLut,ivec2(1,idx),0);\n vec2 uv=(pp.xy-a.xy)*a.z;\n vec2 bd=b.zw-uv-1.;\n float edge=min(min(uv.x,uv.y),min(bd.x,bd.y));\n ok=smoothstep(.0,1.88,edge);\n uv=clamp(uv,vec2(.0),b.zw-vec2(1.))+.5+b.xy;\n if(idx==0)return textureLod(bounceMap,uv*probeStep,0.);\n vec4 h=texelFetch(probeLut,ivec2(2,idx),0);\n float z=pp.z-a.w;\n ok*=1.-smoothstep(h.w+.371,h.w+1.833,z);\n vec3 bracket=clamp((vec3(z)-h.xyz)/(h.yzw-h.xyz),0.,1.);\n float height=bracket.x+bracket.y+bracket.z;\n float left=min(2.,floor(height));\n vec2 lo=vec2(mod(left,2.),floor(left*.5));\n vec2 hi=vec2(1.-lo.x,floor((left+1.)*.5));\n vec4 x=textureLod(bounceMap,(uv+lo*b.zw)*probeStep,0.);\n vec4 y=textureLod(bounceMap,(uv+hi*b.zw)*probeStep,0.);\n return mix(x,y,height-left);\n}\nvec3 undoView(vec3 c){\n#ifdef MOVIE\n return c;\n#else\n // 求解曝光映射的正根，得到同单位的线性反照度\n float y=dot(c,vec3(.222,.694,.084));\n vec3 f=pow(max(vec3(.0),mix(vec3(y),c,.89847)),vec3(2.12766));\n vec3 a=vec3(1.873)-1.768*f;\n vec3 b=vec3(.196)-.697*f;\n vec3 k=vec3(.000615)-.256*f;\n return max(vec3(0.),(sqrt(max(vec3(0.),b*b-4.*a*k))-b)/(2.*a*exposure));\n#endif\n}\nvec4 planar(vec3 normal,vec3 N,vec3 world,bool pool){\n vec4 u=mirrorVP*vec4(world,1.);\n vec2 screen=u.xy/max(u.w,.0001)*.5+.5;\n if(pool){\n  screen.y+=.193*N.y+.0021*sin(3.92*world.x-3.*time);\n  screen.x+=.082*N.x;\n }else{\n  vec2 c=vec2(uv.x*3.076,uv.y*2.717);\n  screen+=vec2(sin(c.x+.321*sin(c.y)),sin(c.y+.458*sin(c.x)))*vec2(.0024,.0031);\n }\n float confidence=1.-smoothstep(.426,.5,max(abs(screen.x-.5),abs(screen.y-.5)));\n confidence*=step(.02,u.w)*step(.975,abs(dot(mirrorPlane.xyz,normal)));\n confidence*=1.-smoothstep(pool?.051:.184,pool?.397:1.38,abs(dot(mirrorPlane.xyz,world)-mirrorPlane.w));\n return vec4(undoView(texture(reflectMap,screen).rgb),confidence);\n}\nlayout(location=0) out vec4 pixel;\n#ifdef MOVIE\nlayout(location=1) out vec4 gbuf;\n#endif\nvec3 planeUV(vec3 p,vec3 n){\n vec3 ax=abs(n);\n if(ax.z>max(ax.x,ax.y))return vec3(p.xy,0.);\n return ax.x>ax.y?vec3(p.yz,1.):vec3(p.xz,2.);\n}\nfloat shadowRead(highp sampler2DShadow tex,vec3 p,float radius,float bias){\n vec3 t=p*.5+.5;\n t.z-=bias;\n#ifdef MOVIE\n vec2 ax=vec2(.79,.43)*radius;\n vec2 ay=vec2(-ax.y,ax.x);\n vec2 bx=vec2(.173,-.521)*radius;\n vec2 by=vec2(-bx.y,bx.x);\n return (texture(tex,t+vec3(ax,0.))+texture(tex,t-vec3(ax,0.))+texture(tex,t+vec3(ay,0.))+texture(tex,t-vec3(ay,0.))+texture(tex,t+vec3(bx,0.))+texture(tex,t-vec3(bx,0.))+texture(tex,t+vec3(by,0.))+texture(tex,t-vec3(by,0.)))*.125;\n#else\n if(quality<1.5)return texture(tex,t);\n vec2 ax=vec2(.442,.231)*radius;\n vec2 ay=vec2(-ax.y,ax.x);\n return .25*(texture(tex,t+vec3(ax,0.))+texture(tex,t-vec3(ax,0.))+texture(tex,t+vec3(ay,0.))+texture(tex,t-vec3(ay,0.)));\n#endif\n}\nfloat sd(vec3 P,vec3 N,float nl){\n float mul=sqrt(max(0.,1.-nl*nl));\n vec3 a=(shadowVP*vec4(P+N*(shInfo.z*(.38+.94*mul)),1.)).xyz;\n float edge=max(abs(a.x),abs(a.y));\n float close=1.;\n if(edge<.998&&a.z<1.&&a.z>-.998){\n  close=shadowRead(shadowTex,a,shInfo.x,.000012+.0027*shInfo.z);\n  if(edge<.87)return close;\n }\n vec3 b=(zoneVP*vec4(P+N*shInfo.w*(.34+.82*mul),1.)).xyz;\n float farShadow=1.;\n if(max(max(abs(b.x),abs(b.y)),abs(b.z))<.999)farShadow=shadowRead(zoneTex,b,shInfo.y,.000052+.00034*shInfo.w);\n return mix(close,farShadow,smoothstep(.87,.998,edge));\n}\n// 使用几何导数建立切向基。墙、桌面和树干分别沿投影、模型 UV 和周向纹理取样。\nvec3 grainNormal(vec3 n,vec3 dp,vec3 dq,vec2 dt,vec2 ds,vec2 slope){\n vec3 a=cross(dq,n),b=cross(n,dp);\n vec3 T=a*dt.x+b*ds.x,B=a*dt.y+b*ds.y;\n float q=inversesqrt(max(max(dot(T,T),dot(B,B)),1.e-18));\n return normalize(n+(T*slope.x+B*slope.y)*q);\n}\nfloat seam(vec2 u,float width){\n vec2 d=abs(fract(u+.5)-.5);\n vec2 w=fwidth(u)*.813;\n vec2 n=1.-smoothstep(vec2(width)-w,vec2(width)+w,d);\n return max(n.x,n.y)*clamp(1.-.93*max(w.x,w.y),0.,1.);\n}\n#ifndef MOVIE\nfloat thinBar(float gap,float width,float pixelFoot){\n float a=max(.00001,.58*pixelFoot);\n return clamp((width+a-gap)*.5/a,0.,min(1.,width/a));\n}\nfloat mullions(vec4 par){\n float n=par.x-1.;\n vec2 bw=par.zw;\n vec2 d=fwidth(uv);\n vec2 span=max(vec2(.0001),1.-bw);\n vec2 u=(uv-.5*bw)/span;\n float y=min(uv.y,1.-uv.y);\n float post=abs(fract(u.x*n+.5)-.5)*span.x/n;\n float w=thinBar(post,bw.x*.56,d.x);\n float z=thinBar(y,bw.y,d.y);\n if(par.y<0.){\n  float r=abs(par.y);\n  z=max(z,thinBar(abs(fract(uv.y*r+.5)-.5)/r,bw.y*.5,d.y));\n }else if(par.y>0.)z=max(z,thinBar(abs(uv.y-par.y),bw.y*.56,d.y));\n return w+(1.-w)*z;\n}\n#endif\n#ifndef MOVIE\nuniform sampler2D inkPage;\nuniform float showTally;\nbool displayBoard(vec3 place,vec3 face,out vec4 col){\n if(showTally<.5)return false;\n vec3 p=place-vec3(-312.175,17.625,7.483);\n if(abs(p.x)>4.67||abs(p.z)>2.29||abs(abs(p.y)-27.847)>.049||abs(face.y)<.97)return false;\n vec2 st=vec2(p.x*sign(p.y)/9.316,p.z/4.53)+.5;\n vec3 base=texture(inkPage,st).rgb;\n col=vec4(base*(1.-.094*abs(st.y-.51))+vec3(.017,.028,.036),1.);\n return true;\n}\n#endif\n// 北廊釉砖，按灯盘和靠窗侧的实际平面位置求反射点。粗糙度只保留朦胧亮斑。\n// 与教学楼三条北廊同一坐标；不增渲染通道也不采集学生照片。\nvec3 corridorSheen(vec3 p,vec3 r,float lamps,float day,float gloss){\n vec3 info=p.y<67.?vec3(-47.,75.,42.):p.y<121.?vec3(-70.,46.,94.):vec3(-81.,43.,148.);\n float fromGlass=info.z-p.y;\n if(p.x<info.x||p.x>info.y||fromGlass<.125||fromGlass>3.286||r.z<.061)return vec3(0.);\n float reach=3.038/r.z;\n vec2 hit=p.xy+r.xy*reach;\n float count=floor((info.y-info.x)/3.88+.5);\n float pitch=(info.y-info.x-1.747)/count;\n float u=abs(fract((hit.x-info.x-.747)/pitch)-.5)*pitch;\n float spread=.127+min(1.3,reach*.017);\n float square=max(u,abs(info.z-1.67-hit.y));\n float cone=1.-smoothstep(.205,.291+spread,square);\n cone*=smoothstep(info.x,info.x+.6,hit.x)*(1.-smoothstep(info.y-.6,info.y,hit.x));\n vec3 color=vec3(.138,.138,.146)*cone*lamps*(1.-smoothstep(7.,23.,reach));\n if(r.y>.002){\n  float d=fromGlass/r.y;\n  float z=r.z*d;\n  float edge=clamp(.061+d*.036,.065,.54);\n  float b=smoothstep(.916-edge,.98+edge,z)*(1.-smoothstep(2.626-edge,2.675+edge,z));\n  float rel=p.x+r.x*d-info.x;\n  float width=rel<43.544?5.443:info.z<67.?4.87133:info.z<121.?4.187:4.65046;\n  float t=abs(fract((rel-(rel<43.544?0.:63.544))/width)-.5);\n  float pane=1.-smoothstep(.171,.369,t);\n  float side=smoothstep(-.25,.35,rel)*(1.-smoothstep(info.y-info.x-.36,info.y-info.x+.25,rel));\n  color+=vec3(.153,.169,.192)*b*side*day*mix(.19,1.,pane)*(1.-smoothstep(8.,26.,d));\n }\n return color*gloss;\n}\n// 阴影与光泽都在米制世界坐标求值，移动时不在屏幕上滑动。\n// 教室西侧为绿板，南侧两组窗，西南角为本地原点。参照 teaching.klass。\nuniform sampler2D localField41;\nuniform vec3 fieldState41;\nfloat openPane41(vec2 x,vec2 halfSize, float blur){\n vec2 aperture=1.-smoothstep(halfSize-vec2(blur),halfSize+vec2(blur),abs(x));\n return aperture.x*aperture.y;\n}\nvec3 classroom41(vec3 C,vec3 albedo,vec3 N,vec3 R,float lamps,float occ,float wood,float board,float fabric,float dist){\n vec3 p=pt-vec3(bound.x,bound.z,spot.z-1.849);\n vec2 size=vec2(bound.y-bound.x,bound.w-bound.z);\n vec2 w=size.x*vec2(.267,.733);\n vec2 dx=w-p.x;\n float d=max(0.,p.y-.22);\n vec2 trans=.155+.845*fieldState41.yz;\n vec2 fall=1./(1.+.133*d*d+.318*dx*dx);\n float toGlass=dot(fall,trans);\n float curtain=dot(trans,fall)/max(.001,fall.x+fall.y);\n float day=1.-weather*.44;\n vec3 skyLight=mix(vec3(.89,1.017,1.204),vec3(.96,.46,.28)*.59,dusk)*day;\n vec3 south=normalize(vec3(dot(fall*trans,dx),-max(.24,d)*toGlass,(2.03-p.z)*toGlass));\n float side=max(0.,dot(south,N));\n float up=max(0.,N.z);\n float diff=.196+.634*side+.152*up;\n float fromWindow=toGlass*diff;\n float corner=min(min(p.x,p.y),min(size.x-p.x,size.y-p.y));\n float wallFoot=1.-smoothstep(.031,.412,p.z);\n float underDesk=1.-smoothstep(.51,.764,p.z);\n float upCeiling=smoothstep(3.28,3.84,p.z);\n vec3 bounce=mix(vec3(1.,.834,.665),vec3(1.,.664,.456),dusk);\n // 只削弱窗侧原有的漫射，保留灯光开关的贡献。\n C*=1.-(1.-curtain)*(.42-.233*lamps);\n C+=albedo*occ*(skyLight*(.409*fromWindow+.045*curtain*(.28+.72*up))+\n    bounce*(.012+.076*toGlass)*(.87-.34*N.z)*mix(1.,.448,dusk));\n vec2 pitch=(size-vec2(1.61,1.45))/3.;\n vec2 lid=abs(fract((p.xy-vec2(.98,.78))/pitch)-.5)*pitch;\n float overhead=1./(1.+dot(lid,lid)*(.65+upCeiling*4.));\n vec3 tube=vec3(1.,.969,.887)*lamps;\n C+=albedo*occ*tube*((.025+.132*overhead)*(.41+.59*up)+.297*upCeiling*overhead);\n // 天花、墙角、桌下与踢脚线相交处的遮光。\n float border=(1.-smoothstep(.032,.71,corner))*(.106+.259*wallFoot+.116*upCeiling);\n C*=1.-border-.203*wallFoot*(1.-up)-.209*underDesk*(1.-up);\n if(p.y<.518&&p.z>.611&&p.z<3.381){\n  // teaching.klass 的两组窗及 termroom.wallstrip 的石窗台。\n  float x=min(abs(dx.x),abs(dx.y));\n  float halfWidth=size.x*.1735;\n  float cornerW=min(halfWidth-x,min(p.z-.898,3.121-p.z));\n  float reveal=1.-smoothstep(.006,.139,abs(cornerW));\n  float interior=1.-smoothstep(.138,.352,p.y);\n  C*=1.-.275*reveal*interior;\n  float lampShade=smoothstep(.13,.39,p.y)*(1.-smoothstep(.09,.645,abs(p.z-.855)));\n  C*=1.-.13*lampShade*up;\n  if(p.z>.887&&p.z<.901&&up>.68&&p.y<.311){\n   vec4 sill=textureLod(localField41,p.xy/size,0.);\n   C*=1.-max(sill.a*(1.-smoothstep(6.,9.,dist)),sill.b)*.674;\n  }\n  if(p.y<.084&&cornerW>-.02){\n   float pitchX=(halfWidth*2.-.049)/3.;\n   float rail=abs(fract((x+.5*pitchX)/pitchX+.5)-.5)*pitchX;\n   float bead=min(min(rail,abs(p.z-2.606)),abs(cornerW-.0245));\n   float windowEdge=smoothstep(.004,.027,bead);\n   C*=1.-.158*windowEdge;\n   C+=skyLight*(.032+.053*max(0.,R.z))*(1.-windowEdge);\n  }\n }\n if(fabric>.5&&p.y<.56){\n  float hem=smoothstep(.4,.93,p.z)*(1.-smoothstep(2.87,3.41,p.z));\n  C+=albedo*skyLight*(.096+.204*hem)*(.683+.317*abs(N.y));\n }\n if(board>.5){\n  float sheen=pow(max(.0,-R.y),3.)+.16*(1.-abs(N.z));\n  C+=skyLight*(.009+.102*toGlass)*sheen+.009*tube*overhead;\n  vec2 wipe=vec2(pt.x+pt.y,pt.z)*vec2(.216,1.75);\n  float smear=texture(tiles,vec3(wipe,2.)).r;\n  C+=vec3(.017,.019,.018)*smoothstep(.45,.71,smear)*(.39+.61*toGlass);\n }\n if(p.z<.963){\n  vec4 map=textureLod(localField41,p.xy/size,0.);\n  float shadow=map.g*(.281+.172*lamps+.103*curtain)*(1.-smoothstep(.21,.78,p.z));\n  shadow+=map.r*.536*(1.-smoothstep(.002,.123,p.z));\n  C*=max(.136,1.-shadow);\n  if(up>.51&&(wood>.5||p.z<.039)){\n   vec3 gleam=vec3(0.);\n   float glossy=1.-smoothstep(.44,.97,abs(R.z));\n   float t=max(.05,d)/max(.042,-R.y);\n   vec2 hit=vec2(p.x,p.z)+R.xz*t;\n   float blur=.095+.077*t;\n   vec2 delta=abs(w-hit.x);\n   vec2 pane=(1.-smoothstep(vec2(size.x*.171-blur),vec2(size.x*.171+blur),delta))*trans;\n   float lintel=1.-smoothstep(.974-blur,1.19+blur,abs(hit.y-1.976));\n   float panels=(pane.x+pane.y)*lintel*smoothstep(.045,.237,-R.y);\n   gleam+=skyLight*(.132*panels+.011*toGlass)*(.466+.534*glossy);\n   if(quality>.5&&lamps>.001&&R.z>.079){\n    float reach=(3.296-p.z)/R.z;\n    vec2 spotXY=p.xy+reach*R.xy;\n    vec2 m=abs(fract((spotXY-vec2(.98,.78))/pitch)-.5)*pitch;\n    float valid=openPane41(spotXY-size*.5,size*.5,.398);\n    gleam+=.116*tube*valid*openPane41(m,vec2(.599,.135),.132+.037*reach);\n   }\n   if(wood>.5&&abs(p.z-.769)<.025){\n    float pile=max(map.b*(1.-smoothstep(6.,9.,dist)),map.a*(1.-smoothstep(6.,8.,dist)));\n    C=(C+gleam*occ)*max(.22,1.-pile*(.586+.126*curtain));\n   }else if(p.z<.039)C+=gleam*occ*max(0.,.643-shadow);\n  }\n }\n return C;\n}\n// 教学楼北廊。顶灯和北窗的反光沿用原窗列，补上对面墙和窗下柔光。\nvec3 hallway41(vec3 C,vec3 albedo,vec3 N,vec3 R,float lamps,float z,float gloss,float occ,float dist){\n vec3 info=pt.y<67.?vec3(-47.,75.,42.):pt.y<121.?vec3(-70.,46.,94.):vec3(-81.,43.,148.);\n float y=info.z-pt.y;\n float x=pt.x-info.x;\n if(x<0.||x>info.y-info.x||y<.089||y>3.412||z<-.03||z>3.28)return C;\n float width=x<43.544?5.443:info.z<67.?4.87133:info.z<121.?4.187:4.65046;\n float t=abs(fract((x-(x<43.544?0.:63.544))/width)-.5);\n float band=1.-smoothstep(.164,.356+.061*y,t);\n float portal=(.164+.836*band)*(.387+.613*max(N.y,.0)+.456*max(N.z,.0));\n vec3 light=mix(vec3(.203,.265,.349),vec3(.137,.093,.085),dusk)*portal;\n C+=albedo*occ*(light*(.77+.23*max(0.,1.-y*.33))+.04*lamps);\n float edge=min(y,3.35-y);\n C*=1.-(1.-smoothstep(.048,.642,edge))*(.089+.182*(1.-smoothstep(.01,.402,z)));\n if(gloss>.01&&N.z>.81&&abs(z)<.06){\n  vec2 grain=texture(tiles,vec3(pt.xy*.34,2.)).rg-.5;\n  vec3 r=R+vec3(grain*.058,0.);\n  C+=corridorSheen(pt,r,lamps,1.-.78*dusk,gloss*occ)*(.598+.402*band)*(1.-smoothstep(14.,25.,dist));\n }\n return C;\n}\n// 背光玻璃的顶部天空和低处树影，日落透出室内暖色。按同窗型的\n// 实例原点分配差异，禁止用屏幕像素或时间，避免旋转时跳色。\nvec3 glass41(vec3 R,vec3 env,float fres,float variation0){\n float horizon=smoothstep(-.184,.217,R.z);\n float above=smoothstep(-.18,.11,R.z);\n float branch=sin(R.x*46.+R.y*31.)+sin(R.y*84.-R.z*18.);\n float canopy=1.-smoothstep(-.074,.046,R.z+.023*branch+.042);\n float trans=.55+.45*variation0;\n vec3 tint=mix(vec3(.045,.097,.121),vec3(.096,.161,.246),horizon);\n vec3 reflected=env*(tint*(.473+.271*above)+.085*fres);\n reflected=mix(reflected,vec3(.023,.052,.037)*(.733+.106*branch)*(1.-dusk*.74),canopy*.716);\n vec3 evening=vec3(.302,.162,.074)*dusk*smoothstep(.571,.833,variation0);\n return reflected*trans+evening;\n}\n// 与 splitstairs.py 的中跑、回跑、半层窗和 humanstairs.py 的沙盘同坐标。\nvec3 landing41(vec3 C,vec3 albedo,vec3 N,vec3 R,float occ,float gloss,float z){\n if(pt.y>102.&&pt.y<150.&&pt.x>46.&&pt.x<91.&&pt.z<20.){\n  vec2 b=pt.xy-vec2(70.5,126.);\n  float courtyard=openPane41(b,vec2(15.5,20.),3.74);\n  vec3 dome=mix(vec3(.202,.277,.347),vec3(.11,.068,.047),dusk);\n  C+=dome*albedo*occ*courtyard*(.25+.75*max(.0,N.z));\n  if(pt.z<.198&&pt.z>.16&&N.z>.8){\n   vec2 sand=abs(pt.xy-vec2(71.814,126.))-vec2(3.6325,2.505);\n   float contact=length(max(sand,vec2(0.)));\n   C*=1.-.582*(1.-smoothstep(.0,.638,contact));\n   if(R.z>.15){\n    vec2 q=b+R.xy*(21.45/R.z);\n    float light=openPane41(q,vec2(15.5,20.),3.75);\n    float grid=smoothstep(.04,.379,abs(fract(q.y*.10+.624)-.5));\n    C+=dome*gloss*occ*light*(.324+.41*grid);\n   }\n  }\n  return C;\n }\n float wall=pt.y<67.?42.:pt.y<121.?94.:148.;\n float t=pt.y-wall;\n float x=abs(pt.x-(wall<67.?6.544:wall<121.?-16.456:-27.456));\n if(x>4.84||t< -2.43||t>7.2)return C;\n float stepY=t-.422;\n float head=smoothstep(-2.43,5.83,t);\n float center=1.-smoothstep(3.58,4.814,x);\n float side=max(.0,N.y*.766+N.z*.643);\n vec3 north=mix(vec3(.374,.513,.694),vec3(.19,.121,.089),dusk);\n C+=north*albedo*occ*head*(.226+.774*center)*(.34+.66*side);\n if(stepY>-.02&&stepY<3.597){\n  float s=x<2.586?stepY:3.597-stepY;\n  float back=fract((s+.018)/.327);\n  float edge=1.-smoothstep(.023,.184,abs(x-2.655));\n  float stone=x<2.586?smoothstep(2.297,2.337,x):1.-smoothstep(2.844,2.875,x);\n  C+=north*.047*stone;\n  if(N.z>.84){\n   float seamD=smoothstep(.643,.96,back);\n   C*=1.-.243*seamD-.263*edge;\n   C+=north*occ*head*(.156+.152*(1.-smoothstep(.02,.17,back)));\n  }else if(abs(N.y)>.85){\n   float under=smoothstep(.434,.79,fract(z/.165));\n   C*=1.-.253*under;\n  }\n }\n if(gloss>.1&&N.z>.78&&R.y>.058){\n  float d=(7.2-t)/R.y;\n  vec2 q=vec2(pt.x-(wall<67.?6.544:wall<121.?-16.456:-27.456)+d*R.x,z+d*R.z);\n  float pane=openPane41(vec2(q.x,mod(q.y-3.,3.96)-1.78),vec2(4.6,.685),.349+.03*d);\n  C+=north*occ*pane*gloss*.423*center;\n }\n return C;\n}\n// 沿反射方位取真实岸线，水至岸的水平距离乘反射坡度，求对岸反射高度。\nvec3 bankHouse41(vec3 result,vec4 raw,float slope,float radius,float blur,vec2 axis){\n vec4 h=raw*255.;\n float dz=h.x-radius,z=max(0.,dz*slope-.31);\n float cover=(1.-smoothstep(h.y*.25-blur,h.y*.25+blur,z))*smoothstep(-.8,.81,dz);\n if(cover<.01||h.x<.01)return result;\n // 反射波段大于一层时让窗列与粉墙趋于中间色，避免远水产生整齐横线。\n vec2 hit=cam.xy+axis*h.x;\n float rib=abs(fract(dot(hit,vec2(.376,-.447)))-.5);\n float band=abs(fract((z-.146)*.252525)-.5);\n float pane=(1.-smoothstep(.138,.36,band))*(1.-smoothstep(.24,.574,rib));\n pane=mix(pane,.36,smoothstep(.44,2.75,blur)*.74);\n vec3 wall=mix(vec3(.678,.71,.671),vec3(.543,.284,.264),dusk);\n vec3 glass=mix(vec3(.122,.206,.253),vec3(.109,.095,.142),dusk);\n vec3 color=mix(wall,glass,pane);\n if(h.z>194.)color=mix(wall,glass,.129+.475*pane);\n else if(h.z>139.)color=mix(wall,vec3(.466,.073,.042),.816);\n return mix(result,color*(.443+.876*raw.w),cover*(.96-.255*smoothstep(21.,145.,dz)));\n}\nvec3 coast41(vec3 skyColor,float angle,float slope,float radius,vec2 axis,float row,out float bank){\n bank=0.;\n vec4 rim=textureLod(localField41,vec2(angle,row+.0833333),0.);\n float distanceLeft=rim.r*255.-radius;\n if(distanceLeft< -4.)return skyColor;\n float width=.476+.341*abs(slope)+.029*max(0.,distanceLeft);\n vec3 reflected=bankHouse41(skyColor,textureLod(localField41,vec2(angle,row+.4166667),0.),slope,radius,width,axis);\n reflected=bankHouse41(reflected,textureLod(localField41,vec2(angle,row+.25),0.),slope,radius,width,axis);\n float z=max(0.,(rim.g*255.-radius)*slope-.32);\n float trees=(1.-smoothstep(rim.b*63.75-width,rim.b*63.75+width,z))*smoothstep(-.2,.81,rim.g*255.-radius);\n vec3 crown=mix(vec3(.052,.084,.047),vec3(.221,.302,.154),rim.a*rim.a+z*.019);\n crown*=mix(vec3(1.),vec3(.467,.39,.61),dusk);\n reflected=mix(reflected,crown,trees*.869);\n float h=max(0.,distanceLeft*slope-.28);\n float rimLight=1.-smoothstep(.14,.612+width*.64,h);\n bank=1.-smoothstep(.2,3.25,abs(distanceLeft));\n reflected=mix(reflected,mix(vec3(.113,.155,.12),vec3(.057,.051,.073),dusk),rimLight*.637);\n return mix(skyColor,reflected,smoothstep(-4.,0.,distanceLeft));\n}\nvec3 shore41(vec3 skyColor,vec3 ray,vec3 N,float radius,out float bank){\n bank=0.;\n if(fieldState41.x<1.5||pt.z<-.52)return skyColor;\n float jitter=dot(N.xy,vec2(.749,-.59));\n float angle=atan(ray.y,ray.x)*.159154943+.5/768.+jitter*.223;\n float slope=max(0.,ray.z)/max(.042,length(ray.xy));\n vec2 axis=normalize(ray.xy+vec2(.00001));\n vec3 reflected=coast41(skyColor,angle,slope,radius,axis,0.,bank);\n if(fieldState41.y<.999){\n  float oldBank;\n  vec3 previous=coast41(skyColor,angle,slope,radius,axis,.5,oldBank);\n  reflected=mix(previous,reflected,fieldState41.y);\n  bank=mix(oldBank,bank,fieldState41.y);\n }\n float glitter=clamp(.086+N.x*4.1-N.y*2.3,.013,.283);\n return mix(reflected,skyColor,glitter);\n}\nvoid main(){\n #ifndef SOLID_PASS\n if(mirrored<-.5 && (dot(pt,mirrorPlane.xyz)-mirrorPlane.w<.02||opt.a==2.||pbr.a==5.))discard;\n #endif\n vec3 ray=cam-pt;\n float dist=max(.00001,length(ray));\n vec3 V=ray/dist;\n vec3 N=normalize(nor);\n if(dot(V,N)<0.) N=-N;\n float nl=clamp(dot(N,sun),0.,1.);\n float nv=max(.003,dot(N,V));\n vec3 ref=reflect(-V,N);\n vec3 base=surf.rgb;\n #ifndef MOVIE\n if(displayBoard(pt,N,pixel))return;\n if(opt.w==11.){\n  float rail=mullions(obj);\n  float fres=pow(max(0.,1.-nv),4.32);\n  float skyH=smoothstep(-.26,.21,ref.z);\n  vec3 env=enviro(ref,1.74)*mix(vec3(.566,.686,.822),vec3(1.),smoothstep(-.29,.38,ref.z));\n  vec3 skyTint=mix(vec3(.433,.547,.539),vec3(.54,.69,.951),skyH);\n  vec3 glass=mix(vec3(.085,.147,.176),base*base,vec3(.42,.363,.351))*(.021+.05*skyH)*(1.-.86*dusk);\n  glass+=glass41(ref,env,fres,variationUV.x);\n  glass+=vec3(.009,.013,.015)*(.775+.65*variationUV.x);\n  vec3 light=mix(vec3(.208,.256,.334),vec3(.092,.098,.151),dusk);\n  float vis=sd(pt,N,nl);\n  light+=mix(vec3(1.681,1.503,1.233),vec3(1.312,.48,.19),dusk)*nl*vis;\n  vec3 frame=variation.rgb*variation.rgb*light;\n  vec3 C=mix(glass,frame,rail);\n  float hazeD=1.-exp(-dist*(.000265+weather*.000788));\n  vec3 hazeG=mix(vec3(.694,.8,.97),vec3(.581,.338,.33),dusk);\n  C=mix(C,hazeG,clamp(hazeD*hazeD*.759+hazeD*.364,0.,.862));\n  pixel=vec4(viewColor(C),1.);return;\n }\n #endif\n float alpha=surf.a;\n float tx=opt.x,sc=opt.y,amount=opt.z,kind=opt.a;\n float rough=pbr.r,metal=pbr.g,emit=pbr.b,effect=pbr.a;\n vec3 macroNormal=N;float facadePixel41=fwidth(pt.z);\n float specularExtra=0.;\n float glazeTile=0.;\n\n float fading=smoothstep(44.,120.,dist);\n bool koi=(kind==1.&&effect==5.);\n bool glaze=kind==1.&&!koi;\n bool water=kind==2.||koi;\n bool leaf=kind==6.||kind==4.;\n #ifndef SOLID_PASS\n if(kind==10.){vec2 a=vec2(uv.x+uv.y,uv.x-uv.y)*9.374;float v=seam(a,.034);if(v<.319||dist>68.)discard;}\n if(kind==3.){\n  vec4 g=texture(atlas,uv);\n  if(g.a<.357)discard;\n  base=g.rgb;\n }else\n #endif\n if(kind==7.&&tx==15.){\n  base=texture(flagMap,uv).rgb;\n }\n #ifndef SOLID_PASS\n else if(kind==6.){\n  bool groundLeaf=tx==14.;\n  vec4 c=groundLeaf?texture(grassMap,uv):texture(leafMap,uv);\n  // arbor.fuv 的安全嵌边。侧缘渐收，保留草根及垂柳下梢，不使用屏幕噪声。\n  vec2 tileUV=fract(uv*(groundLeaf?vec2(2.):vec2(4.,8.)));\n  float edge=min(tileUV.x,1.-tileUV.x);\n  if(!groundLeaf)edge=min(edge,min(tileUV.y,1.-tileUV.y));\n  float cut=mix(.386,.324,smoothstep(6.,64.,dist));\n  // 侧看的枝梢沿叶卡宽度显得锐利。按两个屏幕方向上纹理的面积比衰减，保留垂柳长梢。\n  if(!groundLeaf&&uv.y>.75){\n   vec2 a=dFdx(uv)*vec2(4.,8.),b=dFdy(uv)*vec2(4.,8.);\n   float aspect=abs(a.x*b.y-a.y*b.x)/max(.0000000001,dot(a,a)+dot(b,b));\n   float fringe=smoothstep(.053,.202,aspect);\n   if(uv.x>.75&&uv.y>.875)fringe=smoothstep(.006,.047,aspect);\n   c.a*=mix(fringe,1.,smoothstep(16.,31.,dist));\n  }\n  if(c.a*smoothstep(.011,.039,edge)<cut)discard;\n  base*=c.rgb;\n  if(groundLeaf){\n   // lotuswalk.stonewalk 石铺面及压顶范围。丛中心留在草地，但少数外伸叶片跨过了路缘。\n   if(abs(pt.x-152.)<4.3&&abs(pt.y+58.34)<8.4&&pt.z<.731){\n    vec2 p=pt.xy-vec2(152.0074,-58.34699);\n    vec2 deck=abs(vec2(dot(p,vec2(.366846,-.930282)),dot(p,vec2(.930282,.366846))));\n    if(deck.x<8.203&&deck.y<1.097)discard;\n   }\n   float tip=smoothstep(.07,.84,tileUV.y);\n   float colored=1.-step(.5,uv.y);\n   vec3 root=mix(vec3(.949,.966,.948),vec3(.866,.931,.977),colored);\n   vec3 light=mix(vec3(1.157,1.086,.914),vec3(1.07,1.046,1.008),colored);\n   base*=mix(root,light,tip);\n  }else{\n   float vein=smoothstep(.37,.76,c.a);\n   base*=mix(vec3(1.109,1.043,.987),vec3(1.),vein);\n  }\n }\n #endif\n else if(tx>0.&&tx<11.){\n  vec3 proj=planeUV(pt,N);\n  vec2 m=proj.xy;\n  if(tx==7.||tx==9.)m=uv;\n  if(tx==6.)m=uv;\n  // 大片重复的课桌面有不同的裁板位置。书页、标语与板书保持原 UV。\n  vec2 tc=m/sc;\n  if(tx==7.)tc+=variationUV;\n  vec3 tex=texture(tiles,vec3(tc,tx)).rgb;\n  base*=mix(vec3(1.),tex*1.992,amount);\n  if(textureSize(tiles,0).z>=21&&quality>.5&&mirrored>=0.&&dist<42.){\n   vec3 mic=texture(tiles,vec3(tc,tx+10.)).rgb-.501961;\n   float f=(1.-smoothstep(8.,41.,dist))*smoothstep(.02,.39,amount);\n   if(effect==1.)f=.58*(1.-smoothstep(4.,20.,dist));\n   vec2 slope=mic.rg*f*1.415;\n   if(tx==7.)slope*=1.45;\n   N=grainNormal(N,dFdx(pt),dFdy(pt),dFdx(tc),dFdy(tc),slope);\n   nv=max(.003,dot(N,V));\n   ref=reflect(-V,N);\n   rough=clamp(rough+mic.b*1.15*f,.104,.97);\n   nl=clamp(dot(N,sun),0.,1.);\n  }\n  if(tx==7.){\n   float variation0=hashP(floor(variationUV*31.));\n   base*=mix(vec3(.982,.946,.895),vec3(1.008,1.008,1.027),variation0);\n   rough=clamp(rough+.093*(variation0-.45),.174,.92);\n   specularExtra=.034;\n  }\n  if(tx==1.&&sc>2.7&&obj.x<.05&&abs(N.z)<.4){\n   // 泛水、楼板和地脚的局部遮光均沿实际立面，不产生新的洞口或水平分缝。\n   float grime=1.-smoothstep(.04,1.42,pt.z);\n   float rain=texture(tiles,vec3(m*vec2(.169,.054),2.)).r-.5;\n   base*=1.-grime*vec3(.145,.124,.113)+rain*.127;\n   if(dist<42.&&abs(N.y)>.92){\n    float north=pt.y<67.?42.:pt.y<121.?94.:148.;\n    float offset=abs(pt.y-north+12.);\n    float h=mod(pt.z-.18,3.96);\n    if(offset<.221&&pt.x<75.&&pt.x>-81.){\n     float lip=1.-smoothstep(.024,.17,abs(h-3.781));\n     base*=1.-.098*lip*(1.-smoothstep(22.,42.,dist));\n    }\n   }\n  }\n  bool strip41=tx==2.&&abs(surf.r-.255)<.004;\n  bool brick41=tx==1.&&abs(surf.r-.91)<.004&&macroNormal.y>.993;\n  if((strip41||brick41)&&obj.x<.05&&pt.x> -81.1&&pt.x<75.1){\n   // teaching.klass 三条 19 mm 线。以同一像素覆盖率着色接缝和墙底，避免亚像素断线。\n   float north=pt.y<67.?42.:pt.y<121.?94.:148.;\n   if(abs(pt.y-north-.125)<.008){\n    float h=mod(pt.z-.18,3.96);\n    vec3 gap=abs(vec3(.4285,3.5115,3.9125)-h);\n    float dd=min(gap.x,min(gap.y,gap.z));\n    float span=max(.019,facadePixel41);\n    float coverage=.019/span*(1.-smoothstep(.0,span,dd));\n    if(strip41)base=vec3(.91,.906,.855);\n    base*=1.-coverage*mix(.557,.24,smoothstep(7.,29.,dist));\n   }\n  }\n  if(tx==1.&&abs(sc-1.15)<.01&&obj.x<.05&&abs(surf.r-.969)<.007&&dist<23.){\n   float edge=min(abs(uv.x),abs(uv.y));\n   base*=1.-.109*(1.-smoothstep(.001,.016,edge))*(1.-smoothstep(8.,23.,dist));\n  }\n  // Portico41。Y012 的内壁与横向色带仅作配色对照，保留 V03 的深蓝外缘和淡黄竖档。\n  if(tx==1.&&obj.x<.05&&pt.x>90.99&&pt.x<103.29&&pt.z<25.05){\n   float y41=abs(pt.y-126.);\n   if(abs(y41-19.06)<.003&&abs(macroNormal.y)>.996&&abs(surf.r-.27843)<.003&&abs(surf.b-.52549)<.003){\n    base*=vec3(1.59,1.565,1.32);\n   }else if(abs(pt.x-91.122)<.004&&y41<14.649&&macroNormal.x>.996&&abs(surf.r-.92941)<.003&&abs(surf.g-.75686)<.003){\n    vec3 edge41=abs(vec3(8.1685,12.1285,16.0885)-pt.z);\n    if(min(edge41.x,min(edge41.y,edge41.z))<.5775)base*=vec3(1.004,.846,.73);\n   }\n  }\n  // 东阶的两跑和防滑条已有实体，沿实物表面做近距离遮光。平台、侧墙和花盆不参与。\n  if(obj.x<.05&&pt.x>95.674&&pt.x<106.016&&abs(pt.y-126.)<14.55&&pt.z>.006&&pt.z<4.145&&dist<60.){\n   float o41=pt.x>100.864?106.:100.11;\n   float z41=pt.x>100.864?0.:2.07;\n   const float d41=4.42/12.,h41=2.07/12.;\n   float u41=o41-pt.x;\n   float lift41=(pt.z-z41)/h41;\n   float step41=clamp(floor(lift41-.0601),0.,11.);\n   float edge41=u41-step41*d41;\n   if(u41>-.014&&u41<4.42&&lift41>-.04&&lift41<12.02){\n    float w41=1.-smoothstep(24.,60.,dist);\n    if(macroNormal.x>.995){\n     if(tx==1.&&abs(surf.r-.78039)<.003&&abs(surf.g-.8)<.003){\n      // 踏鼻投下窄阴影，下沿接地。远处合并细带，转动时避免花纹闪烁。\n      float t41=fract(lift41);\n      float a41=1.-smoothstep(.01,.27,t41);\n      float b41=smoothstep(.46,.8,t41);\n      float face41=.689-(a41*.189+b41*.205)*(1.-smoothstep(.023,.098,facadePixel41));\n      base*=mix(vec3(1.),vec3(.946,.981,1.059)*face41,w41);\n     }else if(tx==10.&&abs(surf.r-.72157)<.003){\n      float lip41=smoothstep(.81,.98,fract(lift41));\n      base*=mix(vec3(1.),vec3(1.014,1.,.966)*(.764+lip41*.373),w41);\n     }\n    }else if(macroNormal.z>.995&&edge41>-.013&&edge41<.37){\n     if(tx==10.&&abs(surf.r-.72157)<.003){\n      float seam41=smoothstep(.224,.372,edge41);\n      base*=mix(vec3(1.),vec3(1.054,1.035,.996)*(1.-.406*seam41),w41);\n     }else if(tx==2.&&abs(surf.r-.67451)<.003)base*=1.-.389*w41;\n    }\n   }\n  }\n  if(tx==10.)base*=1.-.159*seam(m/vec2(.624,.343),.013);\n  if(tx==8.)base*=1.-.179*seam(m/vec2(5.441,5.436),.0045);\n  if(tx==3.)base*=mix(.943,1.067,texture(tiles,vec3(m*.0231,tx)).g);\n  if(tx==4.&&kind!=4.){\n   vec2 meadow=mat2(.845,.535,-.535,.845)*m;\n   float deep=texture(tiles,vec3(meadow*.00325,4.)).g-.5;\n   float edge=texture(tiles,vec3(m*.0107,4.)).g-.5;\n   float damp=clamp(2.21*deep+1.62*edge,-.21,.184);\n   base*=1.+damp*vec3(1.08,.86,.595);\n   base+=vec3(.008,.006,.004)*smoothstep(.04,.14,damp);\n  }\n  if(effect==1.){\n   vec2 ss=m/(proj.z<.51?.797:.462);\n   float line=seam(ss,.0038);\n   vec2 f=floor(ss);\n   float landingTile=step(1.,obj.w)*step(.83,abs(N.z))*step(.0,pt.x+81.)*step(pt.x,75.)*step(38.,pt.y);\n   base*=1.-mix(.207,.105,landingTile)*line-.026*hashP(f);\n   rough+=.13*line;\n   glazeTile=1.-line*.8;\n   specularExtra=.069*glazeTile;\n  }\n  if(effect==2.)base*=.978+.016*sin(uv.y*180.);\n  if(effect==3.)base*=.944+.09*texture(tiles,vec3(uv*.54,2.)).g;\n }\n if(effect==10.&&abs(N.z)<.25){\n  vec2 v=uv/vec2(3.075,3.);\n  vec2 f=abs(fract(v)-.5);\n  vec2 m=(1.-smoothstep(vec2(.255,.26)-fwidth(v)*.514,vec2(.255,.26)+fwidth(v)*.514,f));\n  float b=m.x*m.y;\n  float band=seam(vec2(v.x/42.+.61,v.y),.025);\n  vec3 win=vec3(.203,.252,.289)*(.488+hashP(floor(v)+floor(pt.xy*.011))*.499);\n  base=mix(base*(.99-.139*band),win,b);\n }\n if(water){\n  // 沿两条风向的波列，细波从两张互不相关的平铺原图取样。\n  vec2 uv0=pt.xy;\n  vec2 swell=mat2(.819,.574,-.574,.819)*uv0;\n  float small=1.-smoothstep(12.,76.,dist);\n  float a=texture(tiles,vec3(swell*vec2(.173,.127)+time*vec2(.023,.031),3.)).r-.5;\n  float b=texture(tiles,vec3(uv0*vec2(.253,.368)-time*vec2(.018,.057),2.)).g-.5;\n  float s=sin(1.33*swell.x+1.73*swell.y+time*1.211+b*5.6);\n  float t=sin(2.11*uv0.y-1.07*uv0.x-time*1.396+a*4.);\n  vec2 normal=vec2(a-.18*b,b+.27*a)*(.075+small*.123)+vec2(.0063*s-.0042*t,.0052*s+.0072*t);\n  N=normalize(vec3(normal*(koi?.541:1.)*(.397+.603*small),1.));\n  ref=reflect(-V,N);nv=max(.003,dot(N,V));\n }\n if(extra.x==1.&&pt.z>.018&&pt.z<.04){\n  vec2 a=pt.xy;\n  if(a.x>190.)a+=vec2(-530.,15.);\n  vec2 tc=(a+vec2(350.,85.))/vec2(280.,256.);\n  float v=texture(paintMap,tc).r;\n  float cov=smoothstep(.037,.85,v);\n  base=mix(base,vec3(.967,.971,.924),clamp(v*1.08+(cov-v)*.41,0.,1.));\n }\n base*=variation.rgb;\n base=base*base;\n float occ=clamp(variation.a,.197,1.);\n float indoor=clamp(obj.r,0.,1.);\n // 即使是和主体合批的内廊铺面，仍取所在楼层的室内照度，避免背光处泛蓝。\n if(effect==1.&&obj.w>.1)indoor=max(indoor,.847);\n float lamps=clamp(obj.g,0.,1.);\n float diff=sd(pt,macroNormal,clamp(dot(macroNormal,sun),0.,1.));\n float fres=pow(1.-clamp(nv,0.,1.),4.32);\n float against=max(dot(-V,sun),.0);\n float lightH=clamp(.54+.46*N.z,0.,1.);\n vec3 diffuseLight=mix(vec3(.143,.124,.105),vec3(.353,.456,.657),lightH)*(.76+.24*clamp(N.y*.57+N.x*.43+.73,0.,1.));\n vec3 warm=mix(vec3(1.01,.903,.738),vec3(1.423,.468,.154),dusk);\n float outdoorTint=1.-dusk*.78;\n diffuseLight*=mix(vec3(1.),vec3(.361,.444,.713),dusk);\n vec3 sunlight=warm*mix(1.665,.958,dusk)*(1.-weather*.66);\n // 基于窗光、天光、可操作灯具及实际前后墙距离的室内照明\n bool classroom=false;float roomLamp=lamps;\n if(bound.x<bound.y&&abs(pt.z-spot.z)<1.99){\n  vec2 dp=pt.xy-spot.xy;\n  vec2 local=abs(vec2(dot(spotEx.xy,dp),dot(vec2(-spotEx.y,spotEx.x),dp)));\n  bool belongs=spotEx.z>0.?all(lessThan(local,spotEx.zw)):(pt.x>bound.x&&pt.x<bound.y&&pt.y>bound.z&&pt.y<bound.w);\n  if(belongs){indoor=1.;roomLamp=spot.w;classroom=fieldState41.x==1.;}\n }\n float lowZ=pt.z-obj.z;\n float ao=1.;\n if(indoor>.001){\n  float L=clamp(1.-max(0.,lowZ-2.22)*.345,0.,1.);\n  vec3 ambient=mix(vec3(.136,.115,.101),vec3(.239,.259,.327),lightH)*outdoorTint;\n  vec3 ceilLight=vec3(.324,.306,.277)*(.676+.324*lightH)*roomLamp;\n  diffuseLight=mix(diffuseLight,ambient+ceilLight,indoor);\n  ao=mix(.832,1.,smoothstep(.017,.382,lowZ)+max(0.,N.z)*.85);\n  ao=min(ao,1.);\n }\n // 光照场按楼层寻址。在墙边从实际可见面内侧取值，近物保留几何和贴图的接触遮挡。\n if(probeStep>0.&&indoor>.01&&obj.w>.1&&!water&&!glaze){\n  float valid;\n  vec4 v=fieldAt(pt+N*vec3(.215,.215,.238),int(obj.w+.5),valid);\n  float visibility=.315+.759*v.r;\n  float day=v.g*(.664+.768*v.g);\n  float bounce=v.b*(.438+.606*v.b);\n  vec3 skylight=vec3(.392,.562,.828)*day+vec3(.061,.069,.094);\n  vec3 inter=skylight*outdoorTint*(.831+.169*lightH);\n  inter+=bounce*warm*(1.-weather*.583)*(.844-.458*dusk);\n  inter+=vec3(.511,.485,.432)*(.125+v.a*.887)*roomLamp*(.724+.276*lightH);\n  float f=valid*min(1.,indoor*1.254);\n  if(classroom)inter*=.935;\n  diffuseLight=mix(diffuseLight,inter*visibility,f);\n  ao=mix(ao,1.,f*.815);\n }else if(probeStep>0.&&pt.z<2.6&&!water&&!glaze){\n  float valid;\n  vec4 v=fieldAt(pt+N*.167,0,valid);\n  float f=(1.-smoothstep(.071,2.48,pt.z))*valid;\n  diffuseLight*=mix(vec3(1.),(vec3(.246,.236,.278)+v.r*.317+v.g*v.g*vec3(.479,.485,.478)),f);\n  ao*=mix(1.,.754+.246*v.r,f);\n }\n // 薄叶近似透射，背光方向保留一层绿色\n if(leaf){\n  // 同一株近网格与远树冠用实例原点取色，保留原叶图和镂空。\n  float scatter=against*against*against;\n  if(tx==14.){\n   float tip=smoothstep(.028,.74,fract(uv.y*2.));\n   float summerGrass=step(.5,uv.y);\n   diffuseLight*=1.177+tip*.155;\n   diffuseLight+=vec3(.137,.188,.083)*outdoorTint*(.53+.47*tip);\n   sunlight*=1.+scatter*.33*summerGrass;\n   nl=.29+.441*abs(dot(N,sun));\n   occ*=.841+.192*tip;\n  }else if(kind==4.&&uv.x< -62.){\n   // 不透明弧叶，主脉和斜脉随采样宽度淡出，远景只留下明暗分面。\n   float blade=uv.x+64.;\n   float side=abs(uv.y);\n   float pixelWidth=fwidth(uv.y);\n   float vein=1.-smoothstep(.006,.043+pixelWidth,side);\n   float veinStep=abs(fract((blade-.133*side)*8.)-.5);\n   float stripes=(1.-smoothstep(.025,.124+pixelWidth,veinStep))*(1.-smoothstep(.0,.119,pixelWidth));\n   float trace=vein*(1.-smoothstep(.036,.261,pixelWidth))+.37*stripes;\n   base*=mix(vec3(.652,.773,.896),vec3(1.18,1.116,.786),blade)*(1.+.298*trace);\n   diffuseLight+=vec3(.076,.119,.053)*outdoorTint;\n   nl=.203+abs(dot(N,sun))*.603;\n   sunlight*=vec3(.894,.958,.835)*(1.+.183*scatter);\n  }else{\n   float season=dot(variationUV,vec2(.61,.39));\n   float crown=smoothstep(.28,9.73,pt.z+season*1.74);\n   float gold=season*.69+.31*crown;\n   vec3 coolGreen=vec3(.694,.892,1.142),springGreen=vec3(1.157,1.074,.845);\n   base*=mix(coolGreen,springGreen,gold);\n   float translucent=(.259+.741*scatter)*(.231+.769*crown);\n   diffuseLight*=vec3(1.108,1.169,1.088);\n   diffuseLight+=vec3(.177,.236,.091)*(translucent+.26)*outdoorTint;\n   nl=.221+abs(dot(N,sun))*.581;\n   sunlight*=mix(vec3(.884,.928,.956),vec3(1.506,1.412,.892),translucent);\n   occ*=mix(.842,1.08,crown);\n   if(tx==12.&&dist<48.){\n    vec2 cluster=pt.xy*.066+vec2(pt.z*.141,-pt.z*.103);\n    float shade=texture(tiles,vec3(cluster,4.)).g-.5;\n    base*=1.+clamp(shade*1.09,-.224,.223)*(1.-smoothstep(29.,48.,dist));\n   }\n  }\n }\n float L=max(.0,dot(N,normalize(sun+V)));\n float sh=pow(L,max(4.,2./(rough*rough*rough+.004)-2.));\n float fi=(.039+.69*metal)*(.133+.867*pow(1.-rough,1.2));\n\n vec3 radiance=base*diffuseLight*occ*ao;\n if(classroom&&!glaze&&!water&&kind!=5.){\n  radiance=classroom41(radiance,base,N,ref,roomLamp,occ,tx==7.?1.:0.,effect==3.?1.:0.,effect==2.?1.:0.,dist);\n  sunlight*=vec3(1.084,1.,.892);\n }\n radiance+=base*sunlight*nl*diff*occ*ao;\n // 一楼餐厅的连续侧窗。旧照度场按空厅生成，补回木格两侧窗光与顶灯的漫反射。\n // 用楼层槽索引约束，夜色和关灯仍会压暗本层；不增加反射贴图或渲染通道。\n if(diningSlot>.5&&pt.z>.174&&pt.z<4.019&&!glaze&&\n     (obj.w==diningSlot||(obj.w==diningSlot+1.&&pt.z>3.81&&macroNormal.z<-.76))){\n  vec2 axis=vec2(.874619707,.48480962);\n  vec2 crossAxis=vec2(-axis.y,axis.x);\n  vec2 local=vec2(dot(pt.xy+vec2(72.,81.),axis),dot(pt.xy+vec2(72.,81.),crossAxis));\n  float east=smoothstep(-12.,31.6,local.x);\n  float side=max(0.,dot(axis,N.xy));\n  float daylight=outdoorTint*(1.-.21*weather);\n  float row=(.189+.443*east)*(.562+.482*side+.253*lightH);\n  float spill=roomLamp*.101*(.875+.125*lightH);\n  vec3 fill=vec3(1.03,.949,.837)*daylight*row+vec3(1.,.963,.897)*spill;\n  float insideWeight=max(min(1.,indoor*1.58),max(.32*smoothstep(.05,.46,dot(N.xy,normalize(vec2(-72.,-81.)-pt.xy+vec2(.001)))),step(.82,-macroNormal.z)));\n\n  float alcove=smoothstep(3.24,3.66,pt.z);\n  float edgeLit=.665+.335*(east*.557+side*.443);\n  radiance+=base*fill*occ*ao*insideWeight*(1.-.348*alcove)*edgeLit;\n  if(abs(pt.z-.96)<.017&&macroNormal.z>.8&&tx==1.&&dist<18.){\n   vec2 lid=local+ref.xy*2.42/max(.051,ref.z);\n   vec2 grid=abs(fract((lid-vec2(1.62,1.326))/vec2(5.213,5.06)+.5)-.5);\n   float bar=openPane41(grid,vec2(.048,.316),.076);\n   float mirrorWindow=smoothstep(.032,.126,ref.z)*(1.-smoothstep(.186,.48,ref.z))*max(0.,dot(ref.xy,axis));\n   radiance+=vec3(.056,.067,.078)*mirrorWindow*daylight+vec3(.038,.037,.032)*bar*roomLamp;\n  }else if(pt.z>.24&&pt.z<1.045&&tx==1.){\n   float top=smoothstep(.646,1.069,pt.z);\n   float roll=max(0.,dot(N.xy,axis)-.26*N.z);\n   radiance*=.71+.281*top+.107*roll;\n   radiance+=vec3(.026,.03,.039)*daylight*(roll*.299+top*(.26+.645*fres));\n  }\n  if(macroNormal.z>.94&&abs(pt.z-.18)<.014&&dist<31.){\n   // 复用室内四人桌的行列间距估算软接触阴影，不占纹理内存，过道、楼梯及小店留空。\n   vec4 dx=min(abs(local.x-vec4(-31.507,-26.531,-21.616,-18.854)),abs(local.x-vec4(-9.896,-6.743,.912,3.691)));\n   dx=min(dx,abs(local.x-vec4(11.029,13.802,20.564,23.459)));\n   vec4 dy=min(abs(local.y-vec4(-11.248,-8.194,-3.493,-.47)),abs(local.y-vec4(2.521,8.713,11.776,14.396)));\n   vec2 edge=vec2(min(min(dx.x,dx.y),min(min(dx.z,dx.w),abs(local.x-29.652))),min(min(dy.x,dy.y),min(dy.z,dy.w)));\n   bool under=!(local.x< -15.&&local.y< -6.||local.x< -25.&&local.y>5.||local.x>22.1&&(local.y>5.||local.y< -6.)||local.x>19.&&local.y< -6.);\n   if(under){\n    float bench=1.-smoothstep(.27,1.19,length(edge*vec2(1.03,.96)));\n    float foot=1.-smoothstep(.025,.23,length(edge-vec2(.649,.629)));\n    float seat=1.-smoothstep(.08,.5195,length(edge-vec2(.411,.629)));\n    \n    float pad=1.-smoothstep(.03,.095,length(edge-vec2(.649,.629)));\n    radiance*=(1.-.561*bench)*(1.-.528*foot)*(1.-.419*seat)*(1.-.48*pad);\n   }\n  }\n  if(quality>.5&&macroNormal.z>.92&&abs(pt.z-.18)<.055&&dist<17.){\n   vec3 rr=vec3(dot(ref.xy,axis),dot(ref.xy,crossAxis),max(.012,ref.z));\n   vec2 lid=local+rr.xy*(3.15/rr.z);\n   vec2 uvLamp=abs(fract((lid-vec2(1.62,1.326))/vec2(5.213,5.06)+.5)-.5);\n   float lamp=(1.-smoothstep(.004,.102,uvLamp.x))*(1.-smoothstep(.373,.49,uvLamp.y));\n   float t=(33.46-local.x)/max(.055,rr.x);\n   vec2 box=vec2(local.y,.18)+t*rr.yz;\n   float pane=smoothstep(.5,.978,box.y)*(1.-smoothstep(2.66,3.56,box.y))*(1.-smoothstep(19.,24.,abs(box.x)));\n   pane*=.42+.58*smoothstep(.018,.24,abs(fract((box.x+.44)/3.8)-.5));\n   float polish=(.52+.48*fres)*(.43+.57*glazeTile)*occ*(1.-smoothstep(9.,17.,dist));\n   radiance+=polish*(vec3(.296,.324,.373)*pane*daylight+vec3(.146,.135,.127)*lamp*roomLamp);\n  }\n }\n if(!glaze&&!water&&kind!=5.){\n  if(!classroom&&indoor>.1&&dist<26.&&obj.w>.1){\n   radiance=hallway41(radiance,base,N,ref,roomLamp,lowZ,glazeTile,occ,dist);\n   radiance=landing41(radiance,base,N,ref,occ,glazeTile,lowZ);\n  }\n }\n radiance+=sunlight*(sh*(.049+metal*.44)*(1.78-rough))*diff*nl;\n vec3 haze=mix(vec3(.694,.8,.97),vec3(.581,.338,.33),dusk);\n if(kind==3.&&emit>0.)radiance+=base*emit;\n if(kind==5.)radiance=base*(emit*(.018+.982*roomLamp)+.253);\n if(kind==9.)radiance+=base*(.063+2.4*dusk);\n if(glaze||water||kind==8.){\n  vec3 r=enviro(ref,glaze?1.737:2.1);\n  r*=mix(vec3(.566,.686,.822),vec3(1.),smoothstep(-.29,.38,ref.z));\n  float bank=0.;\n  if(water)r=shore41(r,ref,N,length(pt.xy-cam.xy),bank);\n  if(mirrored>.5&&(water||glaze||kind==8.)){\n   vec4 reflected=planar(water?vec3(0.,0.,1.):N,N,pt,water);\n   r=mix(r,reflected.rgb,reflected.a);\n  }\n  if(effect==9.)r*=.055;\n  float refl=.174+fres*.73;\n  if(glaze){\n   // 背光看向窗外，透光占主要部分。逆向看室内，室内相对曝光降低并反射周边天空\n   float back=smoothstep(.0,.26,dot(nor,V));\n   float outdoorPane=1.-smoothstep(.02,.78,indoor);\n   float mirror=smoothstep(3.1,24.,dist);\n   float exterior=(effect==7.?0.:outdoorPane)*max(mirror*.868,back);\n   float ground=smoothstep(-.26,.21,ref.z);\n   float lineNoise=.958+.042*cos(uv.x*5.+uv.y*.23);\n   float reflectivity=mix(.012,.039,ground)+.061*fres;\n   vec3 envTint=mix(vec3(.433,.547,.539),vec3(.54,.69,.951),ground);\n   vec3 tint=mix(vec3(.085,.147,.176),base,vec3(.42,.363,.351));\n   vec3 outside=tint*(.021+.05*ground)*(1.-.86*dusk)+glass41(ref,r,fres,variationUV.x);\n   vec3 through=mix(base*.193,r*.39,.13+fres*.39);\n   radiance=mix(through,outside*lineNoise,exterior);\n   radiance+=sunlight*sh*diff*.262;\n   alpha=mix(clamp(alpha*.601+fres*.286,.043,.54),.339+mirror*.587+.12*alpha+.128*fres,exterior);\n   alpha=clamp(alpha,.038,.958);\n  }else if(water){\n   // 远处掠角压低白色亮膜，保留蓝绿色底光。高档优先已有平面镜像。\n   float wave=clamp(.46+9.6*N.y+3.3*N.x,0.,1.);\n   vec3 floorColor=base*mix(vec3(.674,.91,.952),vec3(.304,.368,.489),dusk);\n   floorColor*=mix(.63,1.07,diff)*(.813+.26*wave);\n   float fresnel=.081+.71*fres;\n   float reflectedWeight=clamp(fresnel+(koi?.058:.09),.0,.836);\n   radiance=mix(floorColor,r*mix(vec3(.552,.752,.812),vec3(.912,.729,.72),dusk),reflectedWeight);\n   radiance*=1.-bank*.194;\n   if(koi)alpha=clamp(.436+.607*fres,.42,.926);\n   float spark=max(dot(sun,ref),0.);\n   radiance+=sunlight*diff*(pow(spark,194.)*.233+pow(spark,994.)*1.925);\n  }else if(effect==11.){\n   float vign=clamp(.931+.058*sin(3.2*uv.x+.1)*cos(2.6*uv.y-.4),.83,1.);\n   vec3 behind=base*mix(.119,.193,smoothstep(.06,.256,ref.z))*(1.-dusk*.72);\n   vec3 film=mix(vec3(.076,.165,.205),vec3(.099,.201,.304),smoothstep(-.07,.25,ref.z));\n   radiance=(behind+r*film*(.733+fres*.565))*.751*vign;\n   radiance+=sunlight*sh*diff*.478;\n  }else radiance=mix(radiance*.46,r*(.251+base*.616),clamp(.362+fres*.43,0.,1.));\n }else if(metal>.22||specularExtra>.01||tx==9.){\n  vec3 env=enviro(ref,rough*5.+1.);\n  radiance+=env*((fi+specularExtra)*mix(.316,1.,fres))*(1.-indoor*.682);\n  if(indoor>.1){\n   float gloss=smoothstep(.02,.61,1.-rough);\n   vec3 H=normalize(vec3(.036,-.276,.92)+V);\n   float lobe=pow(max(.0,dot(N,H)),max(7.,2./max(.001,rough*rough*rough)));\n   radiance+=vec3(.054,.052,.049)*lobe*roomLamp*gloss*indoor;\n  }\n }\n float pathDist=min(1550.,dist)+max(0.,dist-1550.)*.107;\n float f=1.-exp(-pathDist*(.000265+weather*.000788));\n radiance=mix(radiance,haze,clamp(f*f*.759+f*.364,.0,.862));\n#ifdef MOVIE\n pixel=vec4(radiance,alpha);\n gbuf=vec4(N,dist);\n#else\n pixel=vec4(viewColor(radiance),alpha);\n#endif\n}\n","world.vert":"layout(location=0) in vec3 inPos;\nlayout(location=1) in uvec4 inN;\nlayout(location=2) in vec2 inUV;\nlayout(location=3) in vec4 inTint;\nlayout(location=4) in vec4 inTr;\nlayout(location=5) in vec4 inScale;\nlayout(location=6) in vec4 inParams;\nuniform mat4 VP;\nuniform vec3 cam;\nuniform sampler2D lut;\nuniform float time;\nuniform float autumn;\nuniform vec4 netHit;\nout vec3 pt;\nout vec3 nor;\nout vec2 uv;\nout vec4 variation;\nflat out vec4 surf;\nflat out vec4 opt;\nflat out vec4 pbr;\nflat out vec4 extra;\nflat out vec4 obj;\nflat out vec2 variationUV;\nvoid main(){\n vec3 ss=inScale.xyz;\n vec2 r=vec2(cos(inTr.w),sin(inTr.w));\n mat2 T=mat2(r,vec2(-r.y,r.x));\n vec3 p=inPos*ss;\n p.xy=T*p.xy;\n p+=inTr.xyz;\n int slot=int(inN.w);\n vec3 n=vec3(inN.xyz);\n n=(n-256.*step(vec3(128.),n))*.007874016;\n n/=max(abs(ss),vec3(.001));\n n.xy=T*n.xy;\n nor=normalize(n);\n uv=inUV;\n obj=inParams;\n variationUV=fract(inTr.xy*vec2(.83727,.70824)+inTr.z*vec2(.4358,.9262));\n variation=inTint*vec4(inScale.www,1.);\n surf=texelFetch(lut,ivec2(slot,0),0);\n opt=texelFetch(lut,ivec2(slot,1),0);\n pbr=texelFetch(lut,ivec2(slot,2),0);\n extra=texelFetch(lut,ivec2(slot,3),0);\n #ifndef MOVIE\n // 远景窗只有一个共用网格。保留实测开口、颜色、扇数和横档，减轻窄边闪烁。\n if(inParams.x>1.5){\n  surf=texelFetch(lut,ivec2(int(inScale.w)-1,0),0);\n  variation=texelFetch(lut,ivec2(int(inScale.y)-1,0),0);\n  opt.a=11.;extra=vec4(0.);\n  pt=p;gl_Position=VP*vec4(p,1.);return;\n }\n #endif\n // 局部摆动只作用在植物尖端及独立悬挂旗帜\n if(pbr.a==6.){\n  float phase=inScale.x*33.1+inScale.w*17.;\n  float tail=1.-smoothstep(-.285,.058,inPos.x);\n  p.xy+=T*vec2(.009*sin(time*2.3+phase),(.007+.044*tail)*sin(inPos.x*10.+time*7.5+phase));\n }\n if(opt.a==6.){\n  float f=clamp(inPos.z*.15,0.,1.);\n  float breeze=sin(time*2.14+p.x*.385+p.y*.217+p.z*1.845);\n  if(opt.x==14.){\n   float blade=smoothstep(.017,.876,fract(inUV.y*2.));\n   p.xy+=blade*vec2(.012,.007)*breeze;\n  }else{\n   // 近树分枝图集占最上两行。远树的两张侧视片在树根共用同一风相位。\n   float close=step(.75,inUV.y);\n   float tip=fract(inUV.y*8.);\n   float edge=smoothstep(.39,3.41,length(inPos.xy));\n   float sunlit=clamp(.47+.147*(p.x-inTr.x)-.177*(p.y-inTr.y),0.,1.);\n   float fringe=edge*(.451+.549*sunlit);\n   variation.rgb*=mix(vec3(.942,.956,.979),vec3(1.061,1.042,.973),fringe);\n   variation.a*=mix(1.,.826+.136*fringe+.038*f,close);\n   vec2 wind=vec2(.034,.021)*breeze*f;\n   wind+=vec2(.012,.009)*f*tip*close*sin(2.87*time+.861*p.x+1.561*p.y+2.137*p.z);\n   p.xy+=wind;\n  }\n }\n if(opt.a==7. && opt.x==15. && (inParams.z>1.5||inPos.z>8.)){\n  p.y+=.104*sin(6.*inUV.x-time*4.)*inUV.x;\n  p.z+=.056*sin(10.11*inUV.x-time*4.)*inUV.x;\n }\n if(netHit.w>0. && p.z<netHit.z-.018&&p.z>netHit.z-.425){\n  vec2 off=p.xy-netHit.xy;\n  if(dot(off,off)<.0605){\n   float t=netHit.w,dep=smoothstep(.0,.411,netHit.z-p.z);\n   float swing=sin(t*18.74)*exp(-5.3*t);\n   float bulge=exp(-136.*(netHit.z-p.z-3.64*t)*(netHit.z-p.z-3.64*t));\n   p.xy+=dep*(off*(bulge*.277+.142*swing)+vec2(-.061,.041)*swing);\n   p.z-=dep*.146*swing;\n  }\n }\n pt=p;\n gl_Position=VP*vec4(p,1.);\n // 高空使用同一枝叶俯投的轮廓，地面视点隐藏顶层切口\n if(opt.a==6.&&opt.x==12.&&inUV.y<.7498&&abs(n.z)>.995){\n  vec3 dc=cam-inTr.xyz;\n  if(abs(dc.z)<.656*length(dc.xy))gl_Position=vec4(0.,0.,2.,1.);\n }\n // 线漆与大面积平面在远景的深度差通常小于 1 个量化步长。\n if(p.z>.02683&&p.z<.0543&&inParams.z==0.){\n  gl_Position.z-=gl_Position.w*(.00000054+clamp((p.z-.027)*52.,0.,1.)*.00000047);\n }\n if(extra.x==2.&&p.z>.0269&&p.z<.0461&&(p.x< -74.&&p.x> -344.&&p.y> -71.&&p.y<111.||p.x>190.&&p.x<285.&&p.y>115.&&p.y<142.)){\n  gl_Position=vec4(0.,0.,2.,1.);\n }\n // 远景贴字独立于背板的深度值，在深度精度变差时仍保留刻度与校名\n if(opt.a==3.){\n  float w=gl_Position.w;\n  gl_Position.z-=min(.000000197*w,.000064);\n }\n}\n","carp.vert":"layout(location=0) in vec3 rest;\nlayout(location=1) in vec3 normal0;\nlayout(location=2) in vec3 part;\nuniform mat4 VP;\nuniform vec4 seat;\nuniform vec4 motion;\nuniform vec3 view0;\nout vec3 vRest;\nout vec3 vPart;\nout vec3 vEye;\nout vec3 vNormal;\nout float depth;\nvoid main(){\n float a=motion.x,t=motion.y,pulse=motion.z,dive=motion.w;\n float w=22.36*t-6.48*rest.x;\n float lean=(.074+.175*pulse)*sin(w-.44)+.045*cos(17.52*t);\n float pull=smoothstep(-.024,.286,-rest.x);\n float swing=(.195+.337*pulse)*sin(w)*pull;\n float flap=part.z==3.?(.44+.17*pulse)*sin(21.*t+part.y*1.34)*part.x:0.;\n float roll=lean+flap*sign(rest.y);\n mat3 tilt=mat3(1,0,0,0,cos(roll),sin(roll),0,-sin(roll),cos(roll));\n mat3 twist=mat3(cos(swing),sin(swing),0,-sin(swing),cos(swing),0,0,0,1);\n mat3 pitch=mat3(cos(dive),0,sin(dive),0,1,0,-sin(dive),0,cos(dive));\n mat3 move=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1)*pitch;\n vec3 bend=vec3(-.098,0.,.007);\n vec3 body=move*(twist*(tilt*rest-bend)+bend);\n vec3 pos=seat.xyz+seat.w*body;\n depth=pos.z;\n vRest=rest;\n vPart=part;\n vEye=view0-pos;\n vNormal=move*twist*tilt*normal0;\n gl_Position=VP*vec4(pos,1.);\n}\n","carp.frag":"in vec3 vRest;\nin vec3 vPart;\nin vec3 vEye;\nin vec3 vNormal;\nin float depth;\nuniform float kind;\nuniform vec4 light;\nlayout(location=0)out vec4 pixel;\nfloat oval(vec2 p,vec2 k){\n return 1.-smoothstep(.84,1.,length(p/k));\n}\nvoid main(){\n vec3 eye=normalize(vEye),n=normalize(vNormal);\n if(dot(n,eye)<0.)n=-n;\n float z=vRest.z,x=vRest.x,y=vRest.y,u=vPart.x,v=vPart.y,part=vPart.z;\n vec3 white=vec3(.991,.922,.783),red=vec3(.933,.212,.071),gold=vec3(1.,.611,.142);\n vec3 coat=kind>1.5?white:kind>.5?gold:red;\n vec3 secondary=kind>1.5?red:kind>.5?vec3(1.,.826,.367):white;\n vec3 albedo=coat;\n if(part<.5){\n  float wave=.0033*sin(124.*x+312.*y)+.0019*sin(285.*x-150.*y);\n  vec2 p=vec2(x+wave,y+.006*cos(40.*x));\n  float ink=oval(p-vec2(.070,.003),vec2(.046,.042));\n  ink=max(ink,oval(p-vec2(-.024,-.038),vec2(.043,.025)));\n  ink=max(ink,oval(p-vec2(-.114,.004),vec2(.029,.016)));\n  ink*=smoothstep(-.008,.014,z);\n  albedo=mix(coat,secondary,ink);\n  float ventral=1.-smoothstep(-.05,-.011,z);\n  albedo=mix(albedo,white,ventral*(kind<.5?.49:.34));\n  vec2 tile=vec2(83.*x,v*15.);\n  float band=floor(tile.y);\n  vec2 cell=vec2(fract(tile.x+.5*mod(band,2.)),fract(tile.y)-.5);\n  float arc=cell.x-.11-.92*cell.y*cell.y;\n  float fade=smoothstep(.0025,.012,.012-fwidth(x))*smoothstep(.16,.27,u)*(1.-smoothstep(.8,.9,u));\n  albedo*=1.+fade*(.084*cos(6.283*arc)-.106*exp(-120.*arc*arc));\n  float gills=abs(x-.089+.009*sin(z*82.));\n  albedo*=1.-.23*(1.-smoothstep(.0001,.0035,gills))*smoothstep(.013,.032,abs(y));\n }else if(part<3.5){\n  float comb=part>1.5&&part<2.5?u:v;\n  float end=part>1.5&&part<2.5?v:u;\n  float ribs=.48+.52*sin(79.*comb+3.*end);\n  albedo=mix(coat,white,(.118+.154*ribs+.284*smoothstep(.65,1.,end)));\n  albedo=mix(albedo,red,.174);\n }else if(part<4.5)albedo=vec3(.97,.714,.288);\n else if(part<5.5)albedo=vec3(.046,.042,.056);\n else if(part<6.5)albedo=vec3(1.);\n else albedo=mix(coat,vec3(.77,.233,.116),.61);\n vec3 key=normalize(light.xyz+vec3(.16,.07,.36));\n float lam=max(0.,dot(n,key));\n float wet=pow(max(0.,dot(n,normalize(eye+key))),39.);\n float rim=pow(max(0.,1.-max(0.,dot(eye,n))),3.);\n vec3 color=albedo*(.724+.083*n.z+.263*lam)+vec3(.99,.978,.87)*wet*.224+rim*vec3(.097,.129,.183);\n float water=1.-smoothstep(-.304,-.273,depth);\n color*=mix(vec3(1.),vec3(.89,.954,.927),water);\n color*=mix(vec3(1.),vec3(.674,.533,.526),light.w);\n pixel=vec4(color,1.);\n}\n"};window.JLNativeMaps=null;window.JLPages=[12227777,["version",11,12],["materials",25,35470],["textures",35482,35713],["meshes",35723,509454,[146467,254234,368280,473587,509453]],["nodes",509463,6667020,[597456,686579,778999,867665,956702,1047782,1144748,1242800,1341545,1441262,1542759,1639453,1736289,1834648,1935051,2031621,2132302,2233393,2334915,2437191,2535460,2627276,2720058,2812166,2906005,3000918,3095283,3189421,3277935,3367362,3465707,3561670,3662355,3762066,3863711,3971596,4095528,4219838,4347040,4474321,4599889,4725997,4852444,4978363,5103827,5229640,5355952,5483129,5610124,5735178,5855072,5978740,6101338,6222738,6347105,6471741,6596572,6667019]],["coll",6667028,8551565,[6739536,6814810,6888198,6963905,7036055,7108604,7181090,7254817,7329727,7404463,7480730,7565212,7649123,7734446,7813054,7890543,7968150,8048485,8133575,8220052,8306593,8392090,8478909,8551564]],["decks",8551574,8710415,[8621363,8691926,8710414]],["actions",8710426,11240788,[8815868,8921875,9024732,9129565,9234547,9339989,9446285,9554079,9658664,9763816,9872440,9979090,10085945,10193908,10300710,10401670,10509145,10620335,10731814,10838170,10937556,11052654,11170028,11240787]],["spots",11240797,11270879],["starts",11270889,11271532],["rooms",11271541,11515789,[11380061,11489299,11515788]],["light",11515798,11515800],["stairs",11515810,11551485],["links",11551494,11560206],["no",11560212,11560214],["demo",11560222,11560465],["meta",11560473,12200669],["sun",12200676,12200693],["buildings",12200706,12212220],["chunks",12212230,12227776]];window.JLMaskSize=[2048,2048]

;
window.JLExtraRoofs=[
[71.0,154.586,19.771,20.134,50.0,9.172,0.0,"G"],
[73.6735,160.39291,19.771,20.134,44.653,2.44183,0.0,"G"],
[73.86667,162.83475,19.771,20.134,44.26667,2.44183,0.0,"G"],
[74.05983,165.27658,19.771,20.134,43.88033,2.44183,0.0,"G"],
[74.253,167.71841,19.771,20.134,43.494,2.44183,0.0,"G"],
[74.44617,170.16025,19.771,20.134,43.10767,2.44183,0.0,"G"],
[74.63933,172.60208,19.771,20.134,42.72133,2.44183,0.0,"G"],
[87.358,175.972,19.771,20.134,17.284,4.298,0.0,"G"],
[70.525,126.0,21.6,21.735,31.05,40.0,0.0,"G"],
[55.0,126.0,20.134,21.651,40.0,0.067,-1.5708,"G"],
[70.5,106.0,20.134,21.651,31.0,0.067,0.0,"G"],
[70.5,146.0,20.134,21.651,31.0,0.06699,0.0,"G"],
[86.0,126.0,20.134,21.651,40.0,0.067,-1.5708,"G"],
[42.701,113.7325,19.753,20.034,6.956,28.633,0.0,"G"],
[43.958,113.7165,24.861,24.954,4.264,28.336,0.0,"G"],
[44.5,142.8,19.772,20.134,3.0,13.60001,0.0,"G"],
[44.5,154.37849,19.771,20.134,3.0,9.58701,0.0,"G"],
[49.645,70.322,20.162,21.29,2.25,1.194,0.0,"G"],
[50.51,111.0,19.772,20.134,9.02,78.0,0.0,"G"],
[54.4845,69.967,19.763,20.131,16.969,4.06599,0.0,"G"],
[66.0,166.858,20.134,20.198,9.644,1.173,0.0,"G"],
[70.51,89.05,19.772,20.134,30.98,34.10001,0.0,"G"],
[70.51,147.92999,19.772,20.134,30.98,4.14001,0.0,"G"],
[77.083,175.769,3.444,3.5,3.54601,4.099,0.0,"G"],
[88.5,111.0,19.772,20.134,5.0,78.0,0.0,"G"],
[93.49,109.089,4.158,4.225,5.12601,4.892,0.0,"G"],
[93.49,142.911,4.158,4.225,5.12601,4.892,0.0,"G"],
[93.5,86.5,19.772,20.134,5.0,29.0,0.0,"G"],
[97.18,93.339,19.823,20.134,2.36,17.32201,0.0,"G"],
[99.6435,153.86,19.823,20.134,7.287,12.70001,0.0,"G"],
[51.55914,116.79515,25.601,26.767,6.09373,7.10637,0.0,"G"],
[51.57981,122.17588,25.601,26.767,6.05238,3.65509,0.0,"G"],
[51.58302,111.51512,25.601,26.767,6.04596,3.4537,0.0,"G"],
[51.64503,124.00858,25.601,26.767,5.92194,0.02,0.0,"G"],
[51.64549,124.93741,25.601,26.767,5.92101,1.84735,0.0,"G"],
[51.65145,109.26614,25.601,26.767,5.90909,1.04427,0.0,"G"],
[51.77896,126.78477,25.601,26.767,5.65407,1.84735,0.0,"G"],
[51.91243,127.71068,25.601,26.767,5.38713,0.02,0.0,"G"],
[51.91281,128.62418,25.601,26.767,5.38638,1.82253,0.0,"G"],
[52.08872,130.44671,25.601,26.767,5.03456,1.82253,0.0,"G"],
[52.23121,103.40508,25.601,26.767,6.10958,0.64583,0.0,"G"],
[52.26186,103.08078,25.601,26.767,6.04828,0.02,0.0,"G"],
[52.26201,102.26699,25.601,26.767,6.04798,1.62481,0.0,"G"],
[52.26463,131.36021,25.601,26.767,4.68274,0.02,0.0,"G"],
[52.26512,131.96168,25.601,26.767,4.68177,1.19847,0.0,"G"],
[52.36298,100.64218,25.601,26.767,5.84605,1.62481,0.0,"G"],
[52.41068,133.16014,25.601,26.767,4.39063,1.19847,0.0,"G"],
[52.46394,99.82835,25.601,26.767,5.64412,0.02,0.0,"G"],
[52.46414,99.03131,25.601,26.767,5.64372,1.59122,0.0,"G"],
[52.55625,134.35861,25.601,26.767,4.0995,1.19847,0.0,"G"],
[52.58737,97.44009,25.601,26.767,5.39727,1.59122,0.0,"G"],
[52.70182,134.96006,25.601,26.767,3.80836,0.02,0.0,"G"],
[52.70241,135.55324,25.601,26.767,3.80717,1.18192,0.0,"G"],
[52.71059,96.64301,25.601,26.767,5.15082,0.02,0.0,"G"],
[52.71084,95.86274,25.601,26.767,5.15032,1.55762,0.0,"G"],
[52.85633,94.30511,25.601,26.767,4.85935,1.55762,0.0,"G"],
[52.87627,136.73515,25.601,26.767,3.45945,1.18192,0.0,"G"],
[53.00181,93.52479,25.601,26.767,4.56837,0.02,0.0,"G"],
[53.00212,92.76127,25.601,26.767,4.56776,1.52403,0.0,"G"],
[53.05013,137.91707,25.601,26.767,3.11174,1.18192,0.0,"G"],
[53.16986,91.23724,25.601,26.767,4.23227,1.52403,0.0,"G"],
[53.22399,138.51021,25.601,26.767,2.76402,0.02,0.0,"G"],
[53.22469,138.9494,25.601,26.767,2.76261,0.87402,0.0,"G"],
[53.33761,90.47369,25.601,26.767,3.89678,0.02,0.0,"G"],
[53.33797,89.72693,25.601,26.767,3.89605,1.49044,0.0,"G"],
[53.37631,139.82343,25.601,26.767,2.45938,0.87402,0.0,"G"],
[53.52792,140.69745,25.601,26.767,2.15615,0.87402,0.0,"G"],
[53.52798,88.2365,25.601,26.767,3.51604,1.49044,0.0,"G"],
[53.67954,141.57147,25.601,26.767,1.85292,0.87402,0.0,"G"],
[53.71799,87.48971,25.601,26.767,3.13602,0.02,0.0,"G"],
[53.71842,87.00253,25.601,26.767,3.13517,0.97123,0.0,"G"],
[53.83115,142.01062,25.601,26.767,1.54969,0.02,0.0,"G"],
[53.83195,142.32057,25.601,26.767,1.54809,0.61562,0.0,"G"],
[53.85993,86.0313,25.601,26.767,2.85214,0.97123,0.0,"G"],
[53.95544,142.93619,25.601,26.767,1.30111,0.61562,0.0,"G"],
[54.00144,85.06008,25.601,26.767,2.56912,0.97123,0.0,"G"],
[54.14295,84.57287,25.601,26.767,2.2861,0.02,0.0,"G"],
[54.14344,84.09686,25.601,26.767,2.28511,0.94883,0.0,"G"],
[54.2998,83.14803,25.601,26.767,1.97241,0.94883,0.0,"G"],
[54.45615,82.1992,25.601,26.767,1.6597,0.94883,0.0,"G"],
[54.6125,81.72317,25.601,26.767,1.347,0.02,0.0,"G"],
[54.61306,81.26118,25.601,26.767,1.34587,0.92075,0.0,"G"],
[54.7832,80.34043,25.601,26.767,1.00559,0.92075,0.0,"G"],
[54.95334,79.41116,25.601,26.767,0.66531,0.9378,0.0,"G"],
[55.12664,78.94063,25.601,26.767,0.31873,0.02,0.0,"G"],
[55.12727,78.79608,25.601,26.767,0.31745,0.28584,0.0,"G"],
[55.18463,78.56378,25.601,26.767,0.08005,0.02,0.0,"G"],
[55.18609,78.63489,25.601,26.767,0.19981,0.03654,0.0,"G"],
[55.18707,78.60442,25.601,26.767,0.17169,0.02441,0.0,"G"],
[55.19372,78.58039,25.601,26.767,0.14092,0.02364,0.0,"G"],
[62.27175,148.17529,25.601,26.767,13.38851,0.45656,0.0,"G"],
[62.37608,148.63184,25.601,26.767,13.17985,0.45656,0.0,"G"],
[62.48041,148.86213,25.601,26.767,12.97119,0.02,0.0,"G"],
[62.48138,149.19885,25.601,26.767,12.96924,0.66942,0.0,"G"],
[62.6536,149.86827,25.601,26.767,12.6248,0.66942,0.0,"G"],
[62.82582,150.5377,25.601,26.767,12.28036,0.66942,0.0,"G"],
[62.99804,151.20712,25.601,26.767,11.93592,0.66942,0.0,"G"],
[63.17027,151.87655,25.601,26.767,11.59148,0.66942,0.0,"G"],
[63.34249,152.21319,25.601,26.767,11.24704,0.02,0.0,"G"],
[63.34353,152.54486,25.601,26.767,11.24494,0.65949,0.0,"G"],
[63.53273,153.20435,25.601,26.767,10.86655,0.65949,0.0,"G"],
[63.72193,153.86385,25.601,26.767,10.48816,0.65949,0.0,"G"],
[63.91112,154.52334,25.601,26.767,10.10976,0.65949,0.0,"G"],
[64.10032,155.18283,25.601,26.767,9.73137,0.65949,0.0,"G"],
[64.28951,155.51441,25.601,26.767,9.35298,0.02,0.0,"G"],
[64.29062,155.82722,25.601,26.767,9.35076,0.62194,0.0,"G"],
[64.48803,156.44916,25.601,26.767,8.95595,0.62194,0.0,"G"],
[64.68543,157.07109,25.601,26.767,8.56114,0.62194,0.0,"G"],
[64.88284,157.69303,25.601,26.767,8.16633,0.62194,0.0,"G"],
[66.66969,158.02197,25.601,26.767,10.95041,0.03593,0.0,"G"],
[66.82629,158.22096,25.601,26.767,11.21799,0.36206,0.0,"G"],
[67.0864,158.58302,25.601,26.767,11.27854,0.36206,0.0,"G"],
[67.20271,158.76579,25.601,26.767,11.05149,0.02,0.0,"G"],
[67.38075,158.98807,25.601,26.767,11.40293,0.44107,0.0,"G"],
[67.71151,159.42913,25.601,26.767,11.44894,0.44107,0.0,"G"],
[68.04226,159.8702,25.601,26.767,11.49495,0.44107,0.0,"G"],
[68.37302,160.31126,25.601,26.767,11.54095,0.44107,0.0,"G"],
[68.70377,160.75233,25.601,26.767,11.58696,0.44107,0.0,"G"],
[69.03452,161.1934,25.601,26.767,11.63297,0.44107,0.0,"G"],
[69.36528,161.63446,25.601,26.767,11.67898,0.44107,0.0,"G"],
[77.5867,107.57283,25.601,26.767,57.64059,2.34234,0.0,"G"],
[77.66484,106.40033,25.601,26.767,57.48431,0.02,0.0,"G"],
[77.66495,105.06349,25.601,26.767,57.4841,2.67099,0.0,"G"],
[79.89869,58.6805,25.601,26.767,26.34087,0.25308,0.0,"G"],
[79.91256,58.42742,25.601,26.767,25.80696,0.25308,0.0,"G"],
[79.92218,58.94786,25.601,26.767,27.01289,0.28165,0.0,"G"],
[79.92434,59.09492,25.601,26.767,27.04038,0.02,0.0,"G"],
[79.92643,58.16,25.601,26.767,25.27305,0.28174,0.0,"G"],
[79.96121,59.17483,25.601,26.767,27.3428,0.14735,0.0,"G"],
[79.97238,57.87826,25.601,26.767,24.73969,0.28174,0.0,"G"],
[79.97944,143.6132,25.601,26.767,52.85512,0.7384,0.0,"G"],
[80.01833,57.58424,25.601,26.767,24.20633,0.3063,0.0,"G"],
[80.04252,59.34109,25.601,26.767,27.79277,0.18516,0.0,"G"],
[80.09569,57.27795,25.601,26.767,23.6813,0.3063,0.0,"G"],
[80.12383,59.52625,25.601,26.767,28.24273,0.18516,0.0,"G"],
[80.12755,144.3516,25.601,26.767,52.55889,0.7384,0.0,"G"],
[80.17304,56.94522,25.601,26.767,23.15626,0.35916,0.0,"G"],
[80.23003,59.69227,25.601,26.767,28.6831,0.14689,0.0,"G"],
[80.27567,145.09,25.601,26.767,52.26265,0.7384,0.0,"G"],
[80.29149,56.76467,25.601,26.767,22.59608,0.02,0.0,"G"],
[80.29216,56.61787,25.601,26.767,22.593,0.29166,0.0,"G"],
[80.33624,59.83917,25.601,26.767,29.12346,0.14689,0.0,"G"],
[80.39867,56.35813,25.601,26.767,22.11744,0.2278,0.0,"G"],
[80.42379,145.46127,25.601,26.767,51.96641,0.02,0.0,"G"],
[80.42468,145.87729,25.601,26.767,51.96463,0.82789,0.0,"G"],
[80.46578,59.96585,25.601,26.767,29.54778,0.10648,0.0,"G"],
[80.49763,56.13033,25.601,26.767,21.77755,0.2278,0.0,"G"],
[80.59532,60.07233,25.601,26.767,29.97211,0.10648,0.0,"G"],
[80.59659,55.90252,25.601,26.767,21.43766,0.2278,0.0,"G"],
[80.61387,146.70518,25.601,26.767,51.58625,0.82789,0.0,"G"],
[80.69555,55.67127,25.601,26.767,21.09776,0.2347,0.0,"G"],
[80.74631,60.15783,25.601,26.767,30.37422,0.06452,0.0,"G"],
[80.80306,147.53306,25.601,26.767,51.20788,0.82789,0.0,"G"],
[80.81257,55.43657,25.601,26.767,20.7777,0.2347,0.0,"G"],
[80.89731,60.22235,25.601,26.767,30.77633,0.06452,0.0,"G"],
[80.92958,55.20187,25.601,26.767,20.45764,0.2347,0.0,"G"],
[81.0466,54.96117,25.601,26.767,20.13758,0.2467,0.0,"G"],
[81.06756,60.26541,25.601,26.767,31.15036,0.02161,0.0,"G"],
[81.18475,54.71447,25.601,26.767,19.83145,0.2467,0.0,"G"],
[81.2378,60.28702,25.601,26.767,31.52439,0.02161,0.0,"G"],
[81.32289,54.59012,25.601,26.767,19.52532,0.02,0.0,"G"],
[81.32404,54.47956,25.601,26.767,19.52277,0.21913,0.0,"G"],
[81.46287,54.25091,25.601,26.767,19.24743,0.23817,0.0,"G"],
[81.62033,54.01274,25.601,26.767,18.96132,0.23817,0.0,"G"],
[81.77779,53.77457,25.601,26.767,18.6752,0.23817,0.0,"G"],
[81.81997,73.76783,25.601,26.767,49.18884,0.11529,0.0,"G"],
[81.82301,73.64445,25.601,26.767,49.18308,0.13148,0.0,"G"],
[81.83688,73.83574,25.601,26.767,49.15475,0.02052,0.0,"G"],
[81.85297,73.57707,25.601,26.767,49.12317,0.02,0.0,"G"],
[81.85414,73.25322,25.601,26.767,49.12238,0.64443,0.0,"G"],
[81.94956,53.53813,25.601,26.767,18.4177,0.2347,0.0,"G"],
[82.01631,72.60879,25.601,26.767,48.79958,0.64443,0.0,"G"],
[82.11913,53.30343,25.601,26.767,18.16457,0.2347,0.0,"G"],
[82.17848,71.96436,25.601,26.767,48.47678,0.64443,0.0,"G"],
[82.28871,53.06873,25.601,26.767,17.91145,0.2347,0.0,"G"],
[82.34065,71.31993,25.601,26.767,48.15399,0.64443,0.0,"G"],
[82.46672,52.85529,25.601,26.767,17.67519,0.19218,0.0,"G"],
[82.50243,70.99608,25.601,26.767,47.83042,0.02,0.0,"G"],
[82.50372,70.63605,25.601,26.767,47.82957,0.7168,0.0,"G"],
[82.6179,52.66311,25.601,26.767,17.4926,0.19218,0.0,"G"],
[82.70163,69.91925,25.601,26.767,47.43547,0.7168,0.0,"G"],
[82.73946,52.566,25.601,26.767,17.25074,0.02,0.0,"G"],
[82.76392,52.49073,25.601,26.767,17.29437,0.14851,0.0,"G"],
[82.88777,52.34222,25.601,26.767,17.13924,0.14851,0.0,"G"],
[82.99159,69.5127,25.601,26.767,47.22547,0.09628,0.0,"G"],
[83.02175,69.46247,25.601,26.767,47.17967,0.02,0.0,"G"],
[83.03744,52.15917,25.601,26.767,17.03576,0.21759,0.0,"G"],
[83.19875,69.34835,25.601,26.767,47.52906,0.22405,0.0,"G"],
[83.23395,51.94158,25.601,26.767,16.8386,0.21759,0.0,"G"],
[83.43045,51.724,25.601,26.767,16.64144,0.21759,0.0,"G"],
[83.43632,69.12429,25.601,26.767,47.7573,0.22405,0.0,"G"],
[83.63972,51.51311,25.601,26.767,16.4698,0.2042,0.0,"G"],
[83.6739,68.90024,25.601,26.767,47.98554,0.22405,0.0,"G"],
[83.8399,51.30891,25.601,26.767,16.31631,0.2042,0.0,"G"],
[83.91147,68.67618,25.601,26.767,48.21378,0.22405,0.0,"G"],
[83.97663,68.56175,25.601,26.767,48.09719,0.02,0.0,"G"],
[84.02711,68.52163,25.601,26.767,48.19284,0.07543,0.0,"G"],
[84.04009,51.10471,25.601,26.767,16.16282,0.2042,0.0,"G"],
[84.04999,68.48231,25.601,26.767,48.15548,0.02,0.0,"G"],
[84.20352,68.3636,25.601,26.767,48.45882,0.23419,0.0,"G"],
[84.23913,50.9253,25.601,26.767,16.00704,0.15463,0.0,"G"],
[84.40455,50.77066,25.601,26.767,15.91847,0.15463,0.0,"G"],
[84.42668,68.12941,25.601,26.767,48.6229,0.23419,0.0,"G"],
[84.51022,50.69232,25.601,26.767,15.71037,0.02,0.0,"G"],
[84.61044,50.56521,25.601,26.767,15.90503,0.25216,0.0,"G"],
[84.64984,67.89522,25.601,26.767,48.78698,0.23419,0.0,"G"],
[84.87301,67.66103,25.601,26.767,48.95106,0.23419,0.0,"G"],
[84.92196,50.31258,25.601,26.767,15.78816,0.25308,0.0,"G"],
[84.94678,67.54124,25.601,26.767,48.81636,0.02,0.0,"G"],
[85.10212,67.39769,25.601,26.767,49.12056,0.28172,0.0,"G"],
[85.12027,161.91034,25.601,26.767,42.57346,0.11069,0.0,"G"],
[85.15888,161.96732,25.601,26.767,42.49623,0.02,0.0,"G"],
[85.16008,162.19386,25.601,26.767,42.49383,0.44979,0.0,"G"],
[85.23415,50.0595,25.601,26.767,15.66994,0.25308,0.0,"G"],
[85.3316,162.64364,25.601,26.767,42.1508,0.44979,0.0,"G"],
[85.34073,67.11597,25.601,26.767,49.25824,0.28172,0.0,"G"],
[85.50312,163.09343,25.601,26.767,41.80776,0.44979,0.0,"G"],
[85.5375,49.84075,25.601,26.767,15.53404,0.18442,0.0,"G"],
[85.57933,66.83424,25.601,26.767,49.39592,0.28172,0.0,"G"],
[85.67463,163.54321,25.601,26.767,41.46473,0.44979,0.0,"G"],
[85.7285,60.41291,25.601,26.767,40.863,0.23018,0.0,"G"],
[85.81794,66.55252,25.601,26.767,49.5336,0.28172,0.0,"G"],
[85.83683,49.62002,25.601,26.767,15.59158,0.25705,0.0,"G"],
[85.84615,163.993,25.601,26.767,41.12169,0.44979,0.0,"G"],
[85.85638,49.48991,25.601,26.767,15.563,0.02,0.0,"G"],
[85.86341,49.48419,25.601,26.767,15.57623,0.02,0.0,"G"],
[85.90578,66.4087,25.601,26.767,49.36976,0.02,0.0,"G"],
[86.01256,49.39034,25.601,26.767,15.87161,0.17945,0.0,"G"],
[86.01767,164.44278,25.601,26.767,40.77866,0.44979,0.0,"G"],
[86.07635,66.22155,25.601,26.767,49.70375,0.36839,0.0,"G"],
[86.18087,49.2109,25.601,26.767,16.12867,0.17945,0.0,"G"],
[86.1888,66.03577,25.601,26.767,49.48467,0.02,0.0,"G"],
[86.18919,164.89257,25.601,26.767,40.43562,0.44979,0.0,"G"],
[86.3607,165.119,25.601,26.767,40.09259,0.02,0.0,"G"],
[86.36193,165.34189,25.601,26.767,40.09013,0.44269,0.0,"G"],
[86.36395,49.04773,25.601,26.767,16.41527,0.14689,0.0,"G"],
[86.3864,65.81962,25.601,26.767,49.87589,0.42911,0.0,"G"],
[86.54342,48.90084,25.601,26.767,16.70908,0.14689,0.0,"G"],
[86.54557,165.78458,25.601,26.767,39.72285,0.44269,0.0,"G"],
[86.72399,65.39051,25.601,26.767,49.98712,0.42911,0.0,"G"],
[86.72922,166.22727,25.601,26.767,39.35556,0.44269,0.0,"G"],
[86.73056,48.77415,25.601,26.767,17.01822,0.10648,0.0,"G"],
[86.86767,65.17275,25.601,26.767,49.71053,0.02,0.0,"G"],
[86.91286,166.66996,25.601,26.767,38.98828,0.44269,0.0,"G"],
[86.91321,48.66767,25.601,26.767,17.33632,0.10648,0.0,"G"],
[87.03901,64.94899,25.601,26.767,50.04478,0.44111,0.0,"G"],
[87.0965,167.11265,25.601,26.767,38.62099,0.44269,0.0,"G"],
[87.10104,48.58217,25.601,26.767,17.66477,0.06451,0.0,"G"],
[87.28014,167.55534,25.601,26.767,38.25371,0.44269,0.0,"G"],
[87.28422,48.51765,25.601,26.767,18.00251,0.06451,0.0,"G"],
[87.35318,64.50788,25.601,26.767,50.0934,0.44111,0.0,"G"],
[87.46379,167.99803,25.601,26.767,37.88642,0.44269,0.0,"G"],
[87.47,48.47459,25.601,26.767,18.34547,0.02161,0.0,"G"],
[87.64743,168.22081,25.601,26.767,37.51913,0.02,0.0,"G"],
[87.64867,168.44004,25.601,26.767,37.51665,0.4356,0.0,"G"],
[87.65103,48.45298,25.601,26.767,18.69794,0.02161,0.0,"G"],
[87.66734,64.06678,25.601,26.767,50.14202,0.44111,0.0,"G"],
[87.81467,63.84279,25.601,26.767,49.85697,0.02,0.0,"G"],
[87.84444,168.87564,25.601,26.767,37.12511,0.4356,0.0,"G"],
[87.87469,63.74869,25.601,26.767,49.96799,0.18134,0.0,"G"],
[87.93526,63.65647,25.601,26.767,49.85081,0.02,0.0,"G"],
[88.04021,169.31124,25.601,26.767,36.73357,0.4356,0.0,"G"],
[88.06611,63.4512,25.601,26.767,50.10825,0.40745,0.0,"G"],
[88.23598,169.74683,25.601,26.767,36.34203,0.4356,0.0,"G"],
[88.34151,63.04375,25.601,26.767,50.07658,0.40745,0.0,"G"],
[88.43175,170.18243,25.601,26.767,35.95049,0.4356,0.0,"G"],
[88.61692,62.6363,25.601,26.767,50.04491,0.40745,0.0,"G"],
[88.62752,170.61803,25.601,26.767,35.55896,0.4356,0.0,"G"],
[88.76463,62.42895,25.601,26.767,49.75786,0.02,0.0,"G"],
[88.82329,171.05362,25.601,26.767,35.16742,0.4356,0.0,"G"],
[88.9077,62.15548,25.601,26.767,50.03362,0.53969,0.0,"G"],
[89.01906,171.27276,25.601,26.767,34.77588,0.02,0.0,"G"],
[89.02031,171.46538,25.601,26.767,34.77338,0.38257,0.0,"G"],
[89.10742,188.01779,25.601,26.767,3.38953,0.21042,0.0,"G"],
[89.20591,171.84794,25.601,26.767,34.40217,0.38257,0.0,"G"],
[89.24105,61.6158,25.601,26.767,49.92879,0.53969,0.0,"G"],
[89.28205,188.14017,25.601,26.767,2.96907,0.03435,0.0,"G"],
[89.31055,188.25225,25.601,26.767,2.90043,0.18981,0.0,"G"],
[89.39152,172.23051,25.601,26.767,34.03096,0.38257,0.0,"G"],
[89.43472,61.34444,25.601,26.767,49.5446,0.02,0.0,"G"],
[89.46808,188.44207,25.601,26.767,2.52115,0.18981,0.0,"G"],
[89.53922,61.14436,25.601,26.767,49.74908,0.39714,0.0,"G"],
[89.57713,172.61307,25.601,26.767,33.65974,0.38257,0.0,"G"],
[89.6256,188.53779,25.601,26.767,2.14187,0.02,0.0,"G"],
[89.62696,188.63235,25.601,26.767,2.13861,0.18748,0.0,"G"],
[89.69506,60.94199,25.601,26.767,49.44447,0.02,0.0,"G"],
[89.75547,60.79947,25.601,26.767,49.55351,0.27746,0.0,"G"],
[89.76273,172.99564,25.601,26.767,33.28853,0.38257,0.0,"G"],
[89.78255,188.81983,25.601,26.767,1.76398,0.18748,0.0,"G"],
[89.86312,60.6157,25.601,26.767,49.33822,0.09007,0.0,"G"],
[89.89363,60.54933,25.601,26.767,49.25945,0.04266,0.0,"G"],
[89.93814,189.00731,25.601,26.767,1.38936,0.18748,0.0,"G"],
[89.94834,173.37821,25.601,26.767,32.91732,0.38257,0.0,"G"],
[90.09373,189.19479,25.601,26.767,1.01473,0.18748,0.0,"G"],
[90.13395,173.9442,25.601,26.767,32.5461,0.74942,0.0,"G"],
[90.24932,189.38227,25.601,26.767,0.64011,0.18748,0.0,"G"],
[90.3328,174.69362,25.601,26.767,32.14839,0.74942,0.0,"G"],
[90.40491,189.51012,25.601,26.767,0.26548,0.06822,0.0,"G"],
[90.44172,189.54531,25.601,26.767,0.08954,0.02,0.0,"G"],
[90.53166,175.44305,25.601,26.767,31.75067,0.74942,0.0,"G"],
[90.73052,176.19247,25.601,26.767,31.35296,0.74942,0.0,"G"],
[90.92938,176.9419,25.601,26.767,30.95524,0.74942,0.0,"G"],
[91.12824,177.69132,25.601,26.767,30.55752,0.74942,0.0,"G"],
[91.32709,178.44074,25.601,26.767,30.15981,0.74942,0.0,"G"],
[91.52595,179.19017,25.601,26.767,29.76209,0.74942,0.0,"G"],
[91.72481,179.93959,25.601,26.767,29.36437,0.74942,0.0,"G"],
[91.92367,180.68901,25.601,26.767,28.96666,0.74942,0.0,"G"],
[92.12253,181.43844,25.601,26.767,28.56894,0.74942,0.0,"G"],
[92.23343,48.14689,25.601,26.767,27.85316,0.59058,0.0,"G"],
[92.29889,47.84756,25.601,26.767,27.72223,0.02,0.0,"G"],
[92.29997,47.44581,25.601,26.767,27.72006,0.7954,0.0,"G"],
[92.32138,182.18786,25.601,26.767,28.17123,0.74942,0.0,"G"],
[92.42537,46.65041,25.601,26.767,27.46927,0.7954,0.0,"G"],
[92.4805,85.17611,25.601,26.767,27.853,10.59209,0.0,"G"],
[92.4805,96.77578,25.601,26.767,27.853,12.60725,0.0,"G"],
[92.4805,103.4037,25.601,26.767,27.853,0.6486,0.0,"G"],
[92.4805,150.08106,25.601,26.767,27.853,4.26811,0.0,"G"],
[92.4805,155.49133,25.601,26.767,27.853,6.55241,0.0,"G"],
[92.4805,160.31126,25.601,26.767,27.853,3.08746,0.0,"G"],
[92.48106,79.40953,25.601,26.767,27.85412,0.94106,0.0,"G"],
[92.48129,78.74899,25.601,26.767,27.85458,0.38002,0.0,"G"],
[92.48412,76.20249,25.601,26.767,27.86023,4.71298,0.0,"G"],
[92.52024,182.93728,25.601,26.767,27.77351,0.74942,0.0,"G"],
[92.55076,46.24877,25.601,26.767,27.21848,0.02,0.0,"G"],
[92.55219,45.85958,25.601,26.767,27.21562,0.77052,0.0,"G"],
[92.71177,45.08906,25.601,26.767,26.89646,0.77052,0.0,"G"],
[92.7191,183.33161,25.601,26.767,27.37579,0.03923,0.0,"G"],
[92.73847,183.45983,25.601,26.767,27.33705,0.21721,0.0,"G"],
[92.87135,44.70001,25.601,26.767,26.5773,0.02,0.0,"G"],
[92.87312,44.32633,25.601,26.767,26.57376,0.73977,0.0,"G"],
[92.93711,183.67704,25.601,26.767,26.93978,0.21721,0.0,"G"],
[93.06567,43.58656,25.601,26.767,26.18866,0.73977,0.0,"G"],
[93.13574,183.89425,25.601,26.767,26.54251,0.21721,0.0,"G"],
[93.25822,43.21305,25.601,26.767,25.80357,0.02,0.0,"G"],
[93.26031,42.97496,25.601,26.767,25.79938,0.46893,0.0,"G"],
[93.33438,184.11145,25.601,26.767,26.14524,0.21721,0.0,"G"],
[93.40968,42.50603,25.601,26.767,25.50064,0.46893,0.0,"G"],
[93.53302,184.32866,25.601,26.767,25.74796,0.21721,0.0,"G"],
[93.55905,42.0371,25.601,26.767,25.2019,0.46893,0.0,"G"],
[93.70842,41.79921,25.601,26.767,24.90316,0.02,0.0,"G"],
[93.71083,41.57522,25.601,26.767,24.89835,0.4411,0.0,"G"],
[93.73165,184.54587,25.601,26.767,25.35069,0.21721,0.0,"G"],
[93.88006,41.13412,25.601,26.767,24.55988,0.4411,0.0,"G"],
[93.93029,184.76307,25.601,26.767,24.95342,0.21721,0.0,"G"],
[94.0493,40.69301,25.601,26.767,24.22141,0.4411,0.0,"G"],
[94.12892,184.98028,25.601,26.767,24.55615,0.21721,0.0,"G"],
[94.21854,40.46925,25.601,26.767,23.88293,0.02,0.0,"G"],
[94.22123,40.26108,25.601,26.767,23.87756,0.40993,0.0,"G"],
[94.32756,185.19749,25.601,26.767,24.15888,0.21721,0.0,"G"],
[94.40904,39.85115,25.601,26.767,23.50193,0.40993,0.0,"G"],
[94.5262,185.4147,25.601,26.767,23.7616,0.21721,0.0,"G"],
[94.59686,39.44123,25.601,26.767,23.12629,0.40993,0.0,"G"],
[94.72483,185.6319,25.601,26.767,23.36433,0.21721,0.0,"G"],
[94.78467,39.2333,25.601,26.767,22.75066,0.02,0.0,"G"],
[94.78763,39.08948,25.601,26.767,22.74474,0.28172,0.0,"G"],
[94.92347,185.84911,25.601,26.767,22.96706,0.21721,0.0,"G"],
[94.94135,38.80776,25.601,26.767,22.4373,0.28172,0.0,"G"],
[95.09508,38.52603,25.601,26.767,22.12985,0.28172,0.0,"G"],
[95.1221,186.06632,25.601,26.767,22.56979,0.21721,0.0,"G"],
[95.2488,38.24431,25.601,26.767,21.82241,0.28172,0.0,"G"],
[95.32074,186.28353,25.601,26.767,22.17251,0.21721,0.0,"G"],
[95.40252,38.10076,25.601,26.767,21.51496,0.02,0.0,"G"],
[95.40573,37.97114,25.601,26.767,21.50854,0.25385,0.0,"G"],
[95.51938,186.50073,25.601,26.767,21.77524,0.21721,0.0,"G"],
[95.57115,37.71729,25.601,26.767,21.17772,0.25385,0.0,"G"],
[95.71801,186.71794,25.601,26.767,21.37797,0.21721,0.0,"G"],
[95.73656,37.46343,25.601,26.767,20.84689,0.25385,0.0,"G"],
[95.90198,37.20958,25.601,26.767,20.51606,0.25385,0.0,"G"],
[95.91665,186.93515,25.601,26.767,20.9807,0.21721,0.0,"G"],
[96.06739,37.08025,25.601,26.767,20.18523,0.02,0.0,"G"],
[96.07082,36.96582,25.601,26.767,20.17837,0.22405,0.0,"G"],
[96.11528,187.15236,25.601,26.767,20.58343,0.21721,0.0,"G"],
[96.24667,36.74177,25.601,26.767,19.82667,0.22405,0.0,"G"],
[96.31392,187.36956,25.601,26.767,20.18615,0.21721,0.0,"G"],
[96.4105,120.05322,25.601,26.767,19.993,22.61844,0.0,"G"],
[96.4105,136.6876,25.601,26.767,19.993,10.65031,0.0,"G"],
[96.4105,142.62838,25.601,26.767,19.993,1.23125,0.0,"G"],
[96.42252,36.51771,25.601,26.767,19.47498,0.22405,0.0,"G"],
[96.51256,187.58677,25.601,26.767,19.78888,0.21721,0.0,"G"],
[96.59836,36.29366,25.601,26.767,19.12328,0.22405,0.0,"G"],
[96.71119,187.80398,25.601,26.767,19.39161,0.21721,0.0,"G"],
[96.77421,36.17953,25.601,26.767,18.77158,0.02,0.0,"G"],
[96.77784,36.09092,25.601,26.767,18.76433,0.17305,0.0,"G"],
[96.94405,35.96182,25.601,26.767,18.43191,0.08516,0.0,"G"],
[97.0,33.61237,25.601,26.767,0.67495,0.02,0.0,"G"],
[97.0,33.62692,25.601,26.767,1.34151,0.02,0.0,"G"],
[97.0,33.64147,25.601,26.767,2.00808,0.02,0.0,"G"],
[97.0,33.65602,25.601,26.767,2.67465,0.02,0.0,"G"],
[97.0,33.67057,25.601,26.767,3.34122,0.02,0.0,"G"],
[97.0,33.67821,25.601,26.767,3.35789,0.02,0.0,"G"],
[97.0,33.70035,25.601,26.767,4.01939,0.04354,0.0,"G"],
[97.0,33.74389,25.601,26.767,4.68089,0.04354,0.0,"G"],
[97.0,33.78744,25.601,26.767,5.34238,0.04354,0.0,"G"],
[97.0,33.83098,25.601,26.767,6.00388,0.04354,0.0,"G"],
[97.0,33.87453,25.601,26.767,6.66537,0.04354,0.0,"G"],
[97.0,33.89702,25.601,26.767,6.68187,0.02,0.0,"G"],
[97.0,33.93385,25.601,26.767,7.33326,0.0722,0.0,"G"],
[97.0,34.00606,25.601,26.767,7.98464,0.0722,0.0,"G"],
[97.0,34.07826,25.601,26.767,8.63603,0.0722,0.0,"G"],
[97.0,34.15047,25.601,26.767,9.28741,0.0722,0.0,"G"],
[97.0,34.22267,25.601,26.767,9.9388,0.0722,0.0,"G"],
[97.0,34.25986,25.601,26.767,9.95497,0.02,0.0,"G"],
[97.0,34.32364,25.601,26.767,10.75037,0.12539,0.0,"G"],
[97.0,34.44903,25.601,26.767,11.54578,0.12539,0.0,"G"],
[97.0,34.57443,25.601,26.767,12.34118,0.12539,0.0,"G"],
[97.0,34.69982,25.601,26.767,13.13658,0.12539,0.0,"G"],
[97.0,34.76395,25.601,26.767,13.15233,0.02,0.0,"G"],
[97.0,34.84517,25.601,26.767,13.92284,0.15958,0.0,"G"],
[97.0,35.00475,25.601,26.767,14.69336,0.15958,0.0,"G"],
[97.0,35.16433,25.601,26.767,15.46387,0.15958,0.0,"G"],
[97.0,35.32391,25.601,26.767,16.23439,0.15958,0.0,"G"],
[97.0,35.40547,25.601,26.767,16.24957,0.02,0.0,"G"],
[97.0,35.49257,25.601,26.767,16.90527,0.17067,0.0,"G"],
[97.0,35.66324,25.601,26.767,17.56096,0.17067,0.0,"G"],
[97.0,35.83391,25.601,26.767,18.21665,0.17067,0.0,"G"],
[98.60459,188.01779,25.601,26.767,15.60481,0.21042,0.0,"G"],
[98.74835,188.14017,25.601,26.767,15.31729,0.03435,0.0,"G"],
[98.76865,188.25225,25.601,26.767,15.26401,0.18981,0.0,"G"],
[98.86197,188.44207,25.601,26.767,14.93193,0.18981,0.0,"G"],
[98.9553,188.53779,25.601,26.767,14.59986,0.02,0.0,"G"],
[98.95614,188.65578,25.601,26.767,14.59693,0.23435,0.0,"G"],
[99.08167,188.89013,25.601,26.767,14.16632,0.23435,0.0,"G"],
[99.2072,189.12449,25.601,26.767,13.73571,0.23435,0.0,"G"],
[99.33273,189.35884,25.601,26.767,13.30511,0.23435,0.0,"G"],
[99.45826,189.51012,25.601,26.767,12.8745,0.06822,0.0,"G"],
[99.4948,189.54531,25.601,26.767,12.74915,0.02,0.0,"G"],
[99.49596,189.66737,25.601,26.767,12.74519,0.24197,0.0,"G"],
[99.62557,189.90934,25.601,26.767,12.30059,0.24197,0.0,"G"],
[99.75518,190.15132,25.601,26.767,11.85598,0.24197,0.0,"G"],
[99.77079,193.90081,25.601,26.767,0.16588,0.02,0.0,"G"],
[99.88479,190.39329,25.601,26.767,11.41137,0.24197,0.0,"G"],
[99.91807,193.86628,25.601,26.767,0.62932,0.05463,0.0,"G"],
[100.0144,190.63526,25.601,26.767,10.96677,0.24197,0.0,"G"],
[100.06535,193.81165,25.601,26.767,1.09275,0.05463,0.0,"G"],
[100.14401,190.87723,25.601,26.767,10.52216,0.24197,0.0,"G"],
[100.21263,193.75702,25.601,26.767,1.55619,0.05463,0.0,"G"],
[100.27362,191.1192,25.601,26.767,10.07755,0.24197,0.0,"G"],
[100.35991,193.70239,25.601,26.767,2.01963,0.05463,0.0,"G"],
[100.40323,191.24094,25.601,26.767,9.63295,0.02,0.0,"G"],
[100.40407,191.36266,25.601,26.767,9.63013,0.24196,0.0,"G"],
[100.50719,193.64776,25.601,26.767,2.48306,0.05463,0.0,"G"],
[100.54471,191.60462,25.601,26.767,9.16347,0.24196,0.0,"G"],
[100.65446,193.59313,25.601,26.767,2.9465,0.05463,0.0,"G"],
[100.68536,191.84658,25.601,26.767,8.69681,0.24196,0.0,"G"],
[100.80174,193.5385,25.601,26.767,3.40994,0.05463,0.0,"G"],
[100.826,192.08853,25.601,26.767,8.23016,0.24196,0.0,"G"],
[100.94902,193.48386,25.601,26.767,3.87337,0.05463,0.0,"G"],
[100.96664,192.33049,25.601,26.767,7.7635,0.24196,0.0,"G"],
[101.0963,193.42923,25.601,26.767,4.33681,0.05463,0.0,"G"],
[101.10729,192.57245,25.601,26.767,7.29684,0.24196,0.0,"G"],
[101.24358,193.3746,25.601,26.767,4.80025,0.05463,0.0,"G"],
[101.24793,192.8144,25.601,26.767,6.83018,0.24196,0.0,"G"],
[101.38857,193.05636,25.601,26.767,6.36352,0.24196,0.0,"G"],
[101.39086,193.31997,25.601,26.767,5.26368,0.05463,0.0,"G"],
[101.52921,193.20768,25.601,26.767,5.89686,0.06068,0.0,"G"],
[101.53814,193.26534,25.601,26.767,5.72712,0.05463,0.0,"G"],
[101.58,48.45298,25.601,26.767,9.16,0.02161,0.0,"G"],
[101.58,60.28702,25.601,26.767,9.16,0.02161,0.0,"G"],
[101.75863,48.47459,25.601,26.767,8.80274,0.02161,0.0,"G"],
[101.75863,60.26541,25.601,26.767,8.80274,0.02161,0.0,"G"],
[101.93726,48.51765,25.601,26.767,8.44548,0.06451,0.0,"G"],
[101.93726,60.22235,25.601,26.767,8.44548,0.06452,0.0,"G"],
[102.11329,48.58217,25.601,26.767,8.09343,0.06451,0.0,"G"],
[102.11329,60.15783,25.601,26.767,8.09343,0.06452,0.0,"G"],
[102.28931,48.66767,25.601,26.767,7.74138,0.10648,0.0,"G"],
[102.28931,60.07233,25.601,26.767,7.74138,0.10648,0.0,"G"],
[102.46017,48.77415,25.601,26.767,7.39967,0.10648,0.0,"G"],
[102.46017,59.96585,25.601,26.767,7.39967,0.10648,0.0,"G"],
[102.63102,48.90084,25.601,26.767,7.05797,0.14689,0.0,"G"],
[102.63102,59.83917,25.601,26.767,7.05797,0.14689,0.0,"G"],
[102.79421,49.04773,25.601,26.767,6.73159,0.14689,0.0,"G"],
[102.79421,59.69227,25.601,26.767,6.73159,0.14689,0.0,"G"],
[102.9574,49.2109,25.601,26.767,6.4052,0.17945,0.0,"G"],
[102.9574,59.52625,25.601,26.767,6.4052,0.18516,0.0,"G"],
[103.10582,49.39034,25.601,26.767,6.10836,0.17945,0.0,"G"],
[103.11055,59.34109,25.601,26.767,6.09891,0.18516,0.0,"G"],
[103.25424,49.48419,25.601,26.767,5.81152,0.02,0.0,"G"],
[103.26106,49.48991,25.601,26.767,5.79788,0.02,0.0,"G"],
[103.26369,49.62002,25.601,26.767,5.79262,0.25705,0.0,"G"],
[103.26369,59.17483,25.601,26.767,5.79262,0.14735,0.0,"G"],
[103.35774,59.09492,25.601,26.767,5.60453,0.02,0.0,"G"],
[103.36569,58.94786,25.601,26.767,5.58862,0.28165,0.0,"G"],
[103.42774,49.84075,25.601,26.767,5.46452,0.18442,0.0,"G"],
[103.54544,50.0595,25.601,26.767,5.22913,0.25308,0.0,"G"],
[103.54544,58.6805,25.601,26.767,5.22913,0.25308,0.0,"G"],
[103.67198,50.31258,25.601,26.767,4.97604,0.25308,0.0,"G"],
[103.67198,58.42742,25.601,26.767,4.97604,0.25308,0.0,"G"],
[103.79852,50.56521,25.601,26.767,4.72296,0.25216,0.0,"G"],
[103.79852,58.16,25.601,26.767,4.72296,0.28174,0.0,"G"],
[103.8973,50.69232,25.601,26.767,4.52541,0.02,0.0,"G"],
[103.89811,50.84798,25.601,26.767,4.52379,0.30927,0.0,"G"],
[103.90889,57.87826,25.601,26.767,4.50223,0.28174,0.0,"G"],
[104.01925,51.30891,25.601,26.767,4.2815,0.61259,0.0,"G"],
[104.01925,57.43109,25.601,26.767,4.2815,0.61259,0.0,"G"],
[104.20441,51.94158,25.601,26.767,3.91118,0.65276,0.0,"G"],
[104.20441,56.94522,25.601,26.767,3.91118,0.35916,0.0,"G"],
[104.28524,56.76467,25.601,26.767,3.74953,0.02,0.0,"G"],
[104.28567,56.61787,25.601,26.767,3.74866,0.29166,0.0,"G"],
[104.35131,52.41648,25.601,26.767,3.61739,0.29702,0.0,"G"],
[104.35131,56.13033,25.601,26.767,3.61739,0.68341,0.0,"G"],
[104.39758,52.566,25.601,26.767,3.52484,0.02,0.0,"G"],
[104.3979,52.7592,25.601,26.767,3.5242,0.38436,0.0,"G"],
[104.45779,53.30343,25.601,26.767,3.40443,0.7041,0.0,"G"],
[104.45779,55.43657,25.601,26.767,3.40443,0.7041,0.0,"G"],
[104.5223,54.01274,25.601,26.767,3.2754,0.71452,0.0,"G"],
[104.5223,54.83782,25.601,26.767,3.2754,0.4934,0.0,"G"],
[104.53729,54.48056,25.601,26.767,3.24543,0.22112,0.0,"G"],
[70.517,107.241,21.75,21.816,31.012,2.478,0.0,"G"],
[70.517,114.746,21.75,21.816,31.012,2.478,0.0,"G"],
[70.517,124.75,21.75,21.816,31.012,2.478,0.0,"G"],
[70.517,134.73399,21.75,21.816,31.012,2.478,0.0,"G"],
[70.517,144.739,21.75,21.816,31.012,2.478,0.0,"G"],
[42.044,113.7165,20.007,24.885,0.527,28.39,0.0,"G"],
[43.958,99.723,20.007,24.885,4.084,0.211,0.0,"G"],
[43.958,127.679,20.007,24.885,4.084,0.211,0.0,"G"],
[45.907,113.7165,20.007,24.886,0.264,28.313,0.0,"G"],
[52.506,166.4975,20.134,23.892,14.83324,0.266,1.41388,"G"],
[55.444,173.823,20.134,23.903,3.564,0.258,0.0,"G"],
[55.557,159.263,20.134,23.903,9.22,0.258,0.0,"G"],
[78.656,175.972,19.98,25.51,0.37399,4.298,0.0,"G"],
[96.982,84.838,20.02,25.005,3.405,0.207,0.0,"G"],
[96.982,160.0,20.02,25.005,3.405,0.207,0.0,"G"],
[98.36,93.339,19.98,24.916,0.283,17.32201,0.0,"G"],
[98.584,88.197,3.05,22.315,0.28,2.808,0.0,"G"],
[100.763,101.343,23.363,25.117,5.145,4.392,0.0,"G"],
[100.763,158.51601,23.363,25.117,5.145,4.392,0.0,"G"],
[103.287,151.952,19.944,25.057,0.27699,8.57401,0.0,"G"],
[-30.9285,184.106,15.797,16.144,10.143,3.78799,0.0,"X"],
[29.5,192.5,15.797,16.144,131.0,13.0,0.0,"X"],
[53.5,203.0,15.797,16.144,83.0,8.0,0.0,"X"],
[-36.928,197.034,3.674,3.756,2.185,4.23801,0.0,"X"],
[-30.911,184.33701,20.225,20.321,10.223,4.43799,0.0,"X"],
[20.168,201.55,17.221,17.345,16.067,10.797,0.0,"X"],
[85.244,182.0605,15.643,16.02,9.436,7.879,0.0,"X"],
[-30.913,184.34801,16.144,20.232,10.134,4.271,0.0,"X"],
[17.796,207.27,4.14,8.1,4.602,0.41299,0.0,"X"],
[17.796,207.27,8.1,12.06,4.602,0.41299,0.0,"X"],
[17.796,207.27,12.06,16.02,4.602,0.41299,0.0,"X"],
[74.26196,65.97569,19.76,20.106,0.16192,12.04862,0.0,"L"],
[74.42388,65.78088,19.76,20.106,0.16192,12.43823,0.0,"L"],
[74.58581,65.58608,19.76,20.106,0.16192,12.82785,0.0,"L"],
[74.74773,65.39127,19.76,20.106,0.16192,13.21746,0.0,"L"],
[74.90965,65.19646,19.76,20.106,0.16192,13.60708,0.0,"L"],
[75.07158,65.00165,19.76,20.106,0.16192,13.99669,0.0,"L"],
[75.2335,64.80685,19.76,20.106,0.16192,14.38631,0.0,"L"],
[75.39542,64.61204,19.76,20.106,0.16192,14.77592,0.0,"L"],
[75.55735,64.41723,19.76,20.106,0.16192,15.16554,0.0,"L"],
[75.71927,64.22242,19.76,20.106,0.16192,15.55515,0.0,"L"],
[75.88119,64.02762,19.76,20.106,0.16192,15.94477,0.0,"L"],
[76.04312,63.83281,19.76,20.106,0.16192,16.33438,0.0,"L"],
[76.20504,63.638,19.76,20.106,0.16192,16.724,0.0,"L"],
[76.55067,63.4445,19.76,20.106,0.52933,17.111,0.0,"L"],
[77.08,63.251,19.76,20.106,0.52933,17.498,0.0,"L"],
[77.60934,63.0575,19.76,20.106,0.52933,17.885,0.0,"L"],
[78.13867,62.864,19.76,20.106,0.52933,18.272,0.0,"L"],
[78.668,62.6705,19.76,20.106,0.52933,18.659,0.0,"L"],
[79.19733,62.477,19.76,20.106,0.52933,19.046,0.0,"L"],
[79.72667,62.2835,19.76,20.106,0.52933,19.433,0.0,"L"],
[80.256,62.09,19.76,20.106,0.52933,19.82,0.0,"L"],
[80.78533,61.8965,19.76,20.106,0.52933,20.207,0.0,"L"],
[81.31467,61.703,19.76,20.106,0.52933,20.594,0.0,"L"],
[81.844,61.5095,19.76,20.106,0.52933,20.981,0.0,"L"],
[82.37333,61.316,19.76,20.106,0.52933,21.368,0.0,"L"],
[82.90267,61.1225,19.76,20.106,0.52933,21.755,0.0,"L"],
[83.432,60.929,19.76,20.106,0.52933,22.142,0.0,"L"],
[83.96133,60.7355,19.76,20.106,0.52933,22.529,0.0,"L"],
[84.71012,60.54941,19.76,20.106,0.96825,22.90118,0.0,"L"],
[85.0,36.0,19.756,20.066,20.0,12.0,0.0,"L"],
[85.67837,60.36332,19.76,20.106,0.96825,23.27336,0.0,"L"],
[86.64662,60.17723,19.76,20.106,0.96825,23.64554,0.0,"L"],
[87.61487,59.99114,19.76,20.106,0.96825,24.01772,0.0,"L"],
[88.58312,59.80505,19.76,20.106,0.96825,24.3899,0.0,"L"],
[89.55137,59.61896,19.76,20.106,0.96825,24.76207,0.0,"L"],
[90.51962,59.43287,19.76,20.106,0.96825,25.13425,0.0,"L"],
[91.48787,59.24678,19.76,20.106,0.96825,25.50643,0.0,"L"],
[91.97235,59.24665,19.76,20.106,0.02,25.5067,0.0,"L"],
[92.41224,57.56564,19.76,20.106,0.87908,22.82049,0.0,"L"],
[93.29583,57.48124,19.76,20.106,0.88808,23.33442,0.0,"L"],
[94.12494,57.38959,19.76,20.106,0.77013,23.74318,0.0,"L"],
[94.57251,57.39874,19.76,20.106,0.12502,23.76149,0.0,"L"],
[94.78507,57.47609,19.76,20.106,0.30009,23.66627,0.0,"L"],
[95.08517,57.64091,19.76,20.106,0.30009,23.39609,0.0,"L"],
[95.18571,35.11429,19.756,20.066,0.37143,20.57143,0.0,"L"],
[95.38526,57.80574,19.76,20.106,0.30009,23.12591,0.0,"L"],
[95.55714,35.22857,19.756,20.066,0.37143,21.14286,0.0,"L"],
[95.68589,57.96357,19.76,20.106,0.30116,22.84173,0.0,"L"],
[95.92857,35.34286,19.756,20.066,0.37143,21.71429,0.0,"L"],
[95.98704,58.12192,19.76,20.106,0.30116,22.55648,0.0,"L"],
[96.2882,58.28027,19.76,20.106,0.30116,22.27124,0.0,"L"],
[96.3,35.45714,19.756,20.066,0.37143,22.28571,0.0,"L"],
[96.58955,58.43161,19.76,20.106,0.30156,21.97195,0.0,"L"],
[96.67143,35.57143,19.756,20.066,0.37143,22.85714,0.0,"L"],
[96.89111,58.58314,19.76,20.106,0.30156,21.67227,0.0,"L"],
[97.04286,35.68571,19.756,20.066,0.37143,23.42857,0.0,"L"],
[97.19267,58.73468,19.76,20.106,0.30156,21.37258,0.0,"L"],
[97.41429,35.8,19.756,20.066,0.37143,24.0,0.0,"L"],
[97.49411,58.88537,19.76,20.106,0.30131,21.0712,0.0,"L"],
[97.78571,35.91429,19.756,20.066,0.37143,24.57143,0.0,"L"],
[97.79542,59.02976,19.76,20.106,0.30131,20.75771,0.0,"L"],
[98.09673,59.17415,19.76,20.106,0.30131,20.44422,0.0,"L"],
[98.15714,36.02857,19.756,20.066,0.37143,25.14286,0.0,"L"],
[98.3976,59.31854,19.76,20.106,0.30041,20.13073,0.0,"L"],
[98.52857,36.14286,19.756,20.066,0.37143,25.71429,0.0,"L"],
[98.69801,59.45547,19.76,20.106,0.30041,19.80413,0.0,"L"],
[98.9,36.25714,19.756,20.066,0.37143,26.28571,0.0,"L"],
[98.99842,59.5924,19.76,20.106,0.30041,19.47753,0.0,"L"],
[99.27143,36.37143,19.756,20.066,0.37143,26.85714,0.0,"L"],
[99.29805,59.72933,19.76,20.106,0.29886,19.15092,0.0,"L"],
[99.5969,59.85851,19.76,20.106,0.29886,18.81192,0.0,"L"],
[99.64286,36.48571,19.756,20.066,0.37143,27.42857,0.0,"L"],
[99.89576,59.98768,19.76,20.106,0.29886,18.47291,0.0,"L"],
[100.01429,36.6,19.756,20.066,0.37143,28.0,0.0,"L"],
[100.19352,60.11686,19.76,20.106,0.29665,18.13391,0.0,"L"],
[100.38571,36.71429,19.756,20.066,0.37143,28.57143,0.0,"L"],
[100.49017,60.238,19.76,20.106,0.29665,17.78323,0.0,"L"],
[100.75714,36.82857,19.756,20.066,0.37143,29.14286,0.0,"L"],
[100.78682,60.35914,19.76,20.106,0.29665,17.43255,0.0,"L"],
[101.08205,60.48027,19.76,20.106,0.29381,17.08187,0.0,"L"],
[101.12857,36.94286,19.756,20.066,0.37143,29.71429,0.0,"L"],
[101.37586,60.59311,19.76,20.106,0.29381,16.72028,0.0,"L"],
[101.5,37.05714,19.756,20.066,0.37143,30.28571,0.0,"L"],
[101.66967,60.70595,19.76,20.106,0.29381,16.35869,0.0,"L"],
[101.87143,37.17143,19.756,20.066,0.37143,30.85714,0.0,"L"],
[101.96174,60.81879,19.76,20.106,0.29033,15.9971,0.0,"L"],
[102.24286,37.28571,19.756,20.066,0.37143,31.42857,0.0,"L"],
[102.25206,60.92309,19.76,20.106,0.29033,15.62539,0.0,"L"],
[102.54239,61.02738,19.76,20.106,0.29033,15.25367,0.0,"L"],
[102.61429,37.4,19.756,20.066,0.37143,32.0,0.0,"L"],
[102.83066,61.13168,19.76,20.106,0.28621,14.88195,0.0,"L"],
[102.98571,37.51429,19.756,20.066,0.37143,32.57143,0.0,"L"],
[103.11687,61.2272,19.76,20.106,0.28621,14.50092,0.0,"L"],
[103.35714,37.62857,19.756,20.066,0.37143,33.14286,0.0,"L"],
[103.40308,61.32273,19.76,20.106,0.28621,14.11989,0.0,"L"],
[103.68693,61.41826,19.76,20.106,0.28148,13.73885,0.0,"L"],
[103.72857,37.74286,19.756,20.066,0.37143,33.71429,0.0,"L"],
[103.96841,61.5048,19.76,20.106,0.28148,13.34932,0.0,"L"],
[104.1,37.85714,19.756,20.066,0.37143,34.28571,0.0,"L"],
[104.24989,61.59135,19.76,20.106,0.28148,12.95979,0.0,"L"],
[104.47143,37.97143,19.756,20.066,0.37143,34.85714,0.0,"L"],
[104.5287,61.6779,19.76,20.106,0.27613,12.57026,0.0,"L"],
[104.80483,61.75528,19.76,20.106,0.27613,12.17308,0.0,"L"],
[104.84286,38.08571,19.756,20.066,0.37143,35.42857,0.0,"L"],
[105.08097,61.83266,19.76,20.106,0.27613,11.7759,0.0,"L"],
[105.21429,38.2,19.756,20.066,0.37143,36.0,0.0,"L"],
[105.35413,61.91005,19.76,20.106,0.27019,11.37873,0.0,"L"],
[105.58571,38.31429,19.756,20.066,0.37143,36.57143,0.0,"L"],
[105.62432,61.9781,19.76,20.106,0.27019,10.97477,0.0,"L"],
[105.89451,62.04615,19.76,20.106,0.27019,10.5708,0.0,"L"],
[105.95714,38.42857,19.756,20.066,0.37143,37.14286,0.0,"L"],
[106.22736,62.1142,19.76,20.106,0.39549,10.16684,0.0,"L"],
[106.32857,38.54286,19.756,20.066,0.37143,37.71429,0.0,"L"],
[106.62285,62.20205,19.76,20.106,0.39549,9.55203,0.0,"L"],
[106.7,38.65714,19.756,20.066,0.37143,38.28571,0.0,"L"],
[107.01302,62.2899,19.76,20.106,0.38484,8.93721,0.0,"L"],
[107.07143,38.77143,19.756,20.066,0.37143,38.85714,0.0,"L"],
[107.39786,62.36334,19.76,20.106,0.38484,8.31487,0.0,"L"],
[107.44286,38.88571,19.756,20.066,0.37143,39.42857,0.0,"L"],
[107.69271,62.43679,19.76,20.106,0.20486,7.69253,0.0,"L"],
[107.89757,62.46909,19.76,20.106,0.20486,7.34766,0.0,"L"],
[108.1685,62.50139,19.76,20.106,0.33699,7.00278,0.0,"L"],
[108.51752,62.38614,19.76,20.106,0.36106,6.77227,0.0,"L"],
[108.87858,62.24989,19.76,20.106,0.36106,6.49977,0.0,"L"],
[109.23309,62.11364,19.76,20.106,0.34798,6.22727,0.0,"L"],
[109.58107,61.96913,19.76,20.106,0.34798,5.93826,0.0,"L"],
[109.92213,61.82462,19.76,20.106,0.33414,5.64924,0.0,"L"],
[110.25628,61.67217,19.76,20.106,0.33414,5.34433,0.0,"L"],
[110.58314,61.51971,19.76,20.106,0.31958,5.03943,0.0,"L"],
[110.90272,61.35965,19.76,20.106,0.31958,4.7193,0.0,"L"],
[111.21467,61.19958,19.76,20.106,0.30433,4.39916,0.0,"L"],
[111.519,61.03225,19.76,20.106,0.30433,4.0645,0.0,"L"],
[111.81537,60.86492,19.76,20.106,0.28842,3.72983,0.0,"L"],
[112.10379,60.69068,19.76,20.106,0.28842,3.38136,0.0,"L"],
[112.38394,60.51644,19.76,20.106,0.27188,3.03288,0.0,"L"],
[112.65582,60.33568,19.76,20.106,0.27188,2.67136,0.0,"L"],
[112.91913,60.15491,19.76,20.106,0.25475,2.30983,0.0,"L"],
[113.17388,59.96802,19.76,20.106,0.25475,1.93604,0.0,"L"],
[113.41979,59.78112,19.76,20.106,0.23706,1.56224,0.0,"L"],
[113.65685,59.5885,19.76,20.106,0.23706,1.17699,0.0,"L"],
[113.88482,59.39587,19.76,20.106,0.21887,0.79174,0.0,"L"],
[114.10369,59.19794,19.76,20.106,0.21887,0.39587,0.0,"L"],
[115.31429,39.0,19.756,20.066,15.37143,40.0,0.0,"L"],
[129.0,26.5,19.756,20.066,12.0,65.0,0.0,"L"],
[139.0,39.0,19.756,20.066,8.0,40.0,0.0,"L"],
[126.0,38.0,24.59,24.665,40.48599,45.107,0.0,"L"],
[126.0,38.0,23.761,24.595,40.925,45.594,0.0,"L"],
[91.97235,70.38107,11.722,13.326,3.31586,0.31599,-1.57058,"L"],
[91.97235,70.38107,15.682,17.286,3.31586,0.31599,-1.57058,"L"],
[109.0,19.943,19.98,24.211,0.672,0.672,0.0,"L"],
[109.0,28.0,19.98,24.057,0.681,0.676,0.0,"L"],
[109.0,37.0,19.98,24.057,0.681,0.676,0.0,"L"],
[109.0,46.0,19.98,24.057,0.681,0.676,0.0,"L"],
[109.0,57.788,19.98,24.211,0.672,0.672,0.0,"L"],
[117.0,19.943,19.98,24.211,0.672,0.672,0.0,"L"],
[117.0,57.788,19.98,24.211,0.672,0.672,0.0,"L"],
[126.0,19.943,19.98,24.211,0.672,0.672,0.0,"L"],
[126.0,57.788,19.98,24.211,0.672,0.672,0.0,"L"],
[134.0,19.943,19.98,24.211,0.672,0.672,0.0,"L"],
[134.0,57.788,19.98,24.211,0.672,0.672,0.0,"L"],
[142.347,19.943,19.98,24.211,0.672,0.672,0.0,"L"],
[142.347,57.788,19.98,24.211,0.672,0.672,0.0,"L"],
[142.46001,28.0,19.98,24.057,0.681,0.676,0.0,"L"],
[142.46001,37.0,19.98,24.057,0.681,0.676,0.0,"L"],
[142.46001,46.0,19.98,24.057,0.681,0.676,0.0,"L"],
[71.36011,-33.74334,7.908,8.1,35.051,10.487,0.47997,"Y"],
[74.91581,-10.28151,7.908,8.1,18.658,5.077,0.47997,"Y"],
[82.37675,-9.69336,7.908,8.1,85.425,0.76983,0.47997,"Y"],
[82.57073,-10.46028,7.908,8.1,85.06088,0.76983,0.47997,"Y"],
[82.76471,-11.22719,7.908,8.1,84.69675,0.76983,0.47997,"Y"],
[82.95869,-11.99411,7.908,8.1,84.33262,0.76983,0.47997,"Y"],
[83.15267,-12.76103,7.908,8.1,83.96849,0.76983,0.47997,"Y"],
[83.34665,-13.52795,7.908,8.1,83.60436,0.76983,0.47997,"Y"],
[85.44802,-13.29188,7.908,8.1,78.93023,0.752,0.47997,"Y"],
[85.6375,-14.04103,7.908,8.1,78.57454,0.752,0.47997,"Y"],
[85.82699,-14.79018,7.908,8.1,78.21885,0.752,0.47997,"Y"],
[86.01648,-15.53933,7.908,8.1,77.86316,0.752,0.47997,"Y"],
[86.20596,-16.28848,7.908,8.1,77.50746,0.752,0.47997,"Y"],
[86.39545,-17.03763,7.908,8.1,77.15177,0.752,0.47997,"Y"],
[86.58494,-17.78679,7.908,8.1,76.79608,0.752,0.47997,"Y"],
[86.77442,-18.53594,7.908,8.1,76.44039,0.752,0.47997,"Y"],
[86.96391,-19.28509,7.908,8.1,76.08469,0.752,0.47997,"Y"],
[234.70643,70.24157,11.822,12.06,0.35286,3.51686,0.0,"A"],
[235.05928,70.04564,11.822,12.06,0.35286,3.90871,0.0,"A"],
[235.41214,69.84972,11.822,12.06,0.35286,4.30057,0.0,"A"],
[235.765,69.65379,11.822,12.06,0.35286,4.69243,0.0,"A"],
[236.11786,69.45786,11.822,12.06,0.35286,5.08428,0.0,"A"],
[236.47071,69.26193,11.822,12.06,0.35286,5.47614,0.0,"A"],
[236.82357,69.066,11.822,12.06,0.35286,5.868,0.0,"A"],
[237.5,68.8722,11.822,12.06,1.0,6.2556,0.0,"A"],
[238.5,68.6784,11.822,12.06,1.0,6.6432,0.0,"A"],
[239.5,68.4846,11.822,12.06,1.0,7.0308,0.0,"A"],
[240.5,68.2908,11.822,12.06,1.0,7.4184,0.0,"A"],
[241.5,68.097,11.822,12.06,1.0,7.806,0.0,"A"],
[243.31,67.91583,11.822,12.06,2.62,8.16833,0.0,"A"],
[245.93,67.73467,11.822,12.06,2.62,8.53067,0.0,"A"],
[252.23,67.5535,11.822,12.06,9.98,8.893,0.0,"A"],
[257.849,67.676,11.822,12.06,1.258,8.648,0.0,"A"],
[259.107,67.8593,11.822,12.06,1.258,8.2814,0.0,"A"],
[260.36501,68.0426,11.822,12.06,1.258,7.9148,0.0,"A"],
[261.62301,68.2259,11.822,12.06,1.258,7.5482,0.0,"A"],
[262.88101,68.4092,11.822,12.06,1.258,7.1816,0.0,"A"],
[263.77723,68.5925,11.822,12.06,0.53444,6.815,0.0,"A"],
[264.31168,68.7895,11.822,12.06,0.53444,6.421,0.0,"A"],
[264.84612,68.9865,11.822,12.06,0.53444,6.027,0.0,"A"],
[265.38056,69.1835,11.822,12.06,0.53444,5.633,0.0,"A"],
[265.91501,69.3805,11.822,12.06,0.53444,5.239,0.0,"A"],
[266.44945,69.5775,11.822,12.06,0.53444,4.845,0.0,"A"],
[266.9839,69.7745,11.822,12.06,0.53444,4.451,0.0,"A"],
[267.51834,69.9715,11.822,12.06,0.53444,4.057,0.0,"A"],
[268.05279,70.1685,11.822,12.06,0.53444,3.663,0.0,"A"],
[268.37001,70.3655,11.822,12.06,0.1,3.269,0.0,"A"],
[268.47001,70.54711,11.822,12.06,0.1,2.90578,0.0,"A"],
[268.57001,70.72872,11.822,12.06,0.1,2.54255,0.0,"A"],
[268.67,70.91033,11.822,12.06,0.1,2.17933,0.0,"A"],
[268.77,71.09195,11.822,12.06,0.1,1.81611,0.0,"A"],
[268.87,71.27356,11.822,12.06,0.1,1.45289,0.0,"A"],
[268.97,71.45517,11.822,12.06,0.1,1.08967,0.0,"A"],
[269.07,71.63678,11.822,12.06,0.1,0.72644,0.0,"A"],
[269.17,71.81839,11.822,12.06,0.1,0.36322,0.0,"A"],
[239.0,81.797,17.683,17.742,45.41699,17.511,0.0,"A"],
[240.49999,82.0,15.793,16.045,59.20399,20.22,0.0,"A"],
[214.35001,82.0,16.02,17.723,5.98999,14.086,0.0,"A"],
[266.741,82.0,16.02,17.723,5.98999,14.086,0.0,"A"],
[206.0,95.0,3.862,4.14,8.0,8.0,0.0,"C"],
[206.0,95.0,31.552,31.744,7.754,7.754,0.0,"C"],
[206.0,95.0,34.265,34.478,6.108,6.108,0.0,"C"],
[202.584,95.0,35.727,40.904,4.627,0.278,-1.5708,"C"],
[206.0,91.584,35.727,40.904,4.627,0.278,0.0,"C"],
[206.0,95.0,4.14,32.421,8.02,8.02,0.0,"C"],
[206.0,95.0,31.711,34.281,5.636,5.636,0.0,"C"],
[206.0,98.416,35.727,40.904,4.627,0.278,0.0,"C"],
[209.416,95.0,35.727,40.904,4.627,0.278,-1.5708,"C"],
[192.94096,37.44,12.03,12.696,0.11592,1.65442,0.0,"P"],
[193.19346,35.84577,12.03,12.696,0.11592,1.65442,0.31416,"P"],
[193.19346,39.03423,12.03,12.696,0.11592,1.65442,-0.31416,"P"],
[193.46571,37.44,12.666,12.964,1.23342,1.66505,0.0,"P"],
[193.69253,36.00793,12.666,12.964,1.23342,1.66505,0.31416,"P"],
[193.69253,38.87207,12.666,12.964,1.23342,1.66505,-0.31416,"P"],
[193.92625,34.40759,12.03,12.696,0.11592,1.65442,0.62832,"P"],
[193.92625,40.47241,12.03,12.696,0.11592,1.65442,-0.62832,"P"],
[194.35078,34.71603,12.666,12.964,1.23342,1.66505,0.62832,"P"],
[194.35078,40.16397,12.666,12.964,1.23342,1.66505,-0.62832,"P"],
[194.72306,37.44,12.934,13.308,1.48613,1.62779,0.0,"P"],
[194.98012,36.1477,12.934,13.308,1.48613,1.62779,0.3927,"P"],
[194.98012,38.7323,12.934,13.308,1.48613,1.62779,-0.3927,"P"],
[195.06759,33.26625,12.03,12.696,0.11592,1.65442,0.94248,"P"],
[195.06759,41.61375,12.03,12.696,0.11592,1.65442,-0.94248,"P"],
[195.37603,33.69078,12.666,12.964,1.23342,1.66505,0.94248,"P"],
[195.37603,41.18922,12.666,12.964,1.23342,1.66505,-0.94248,"P"],
[195.71215,35.05215,12.934,13.308,1.48613,1.62779,0.7854,"P"],
[195.71215,39.82785,12.934,13.308,1.48613,1.62779,-0.7854,"P"],
[196.0302,37.44,13.278,13.541,1.3364,1.43435,0.0,"P"],
[196.3075,36.4051,13.278,13.541,1.3364,1.43435,0.5236,"P"],
[196.3075,38.4749,13.278,13.541,1.3364,1.43435,-0.5236,"P"],
[196.50577,32.53346,12.03,12.696,0.11592,1.65442,1.25664,"P"],
[196.50577,42.34654,12.03,12.696,0.11592,1.65442,-1.25664,"P"],
[196.66793,33.03253,12.666,12.964,1.23342,1.66505,1.25664,"P"],
[196.66793,41.84747,12.666,12.964,1.23342,1.66505,-1.25664,"P"],
[196.8077,34.32012,12.934,13.308,1.48613,1.62779,1.1781,"P"],
[196.8077,40.55988,12.934,13.308,1.48613,1.62779,-1.1781,"P"],
[197.0651,35.6475,13.278,13.541,1.3364,1.43435,1.0472,"P"],
[197.0651,39.2325,13.278,13.541,1.3364,1.43435,-1.0472,"P"],
[197.3615,37.44,13.511,13.641,1.531,1.16198,0.0,"P"],
[197.5778,36.9178,13.511,13.641,1.531,1.16198,0.7854,"P"],
[197.5778,37.9622,13.511,13.641,1.531,1.16198,-0.7854,"P"],
[198.1,32.28096,12.03,12.696,0.11592,1.65442,-1.5708,"P"],
[198.1,32.80571,12.666,12.964,1.23342,1.66505,-1.5708,"P"],
[198.1,34.06306,12.934,13.308,1.48613,1.62779,-1.5708,"P"],
[198.1,35.3702,13.278,13.541,1.3364,1.43435,-1.5708,"P"],
[198.1,36.7015,13.511,13.641,1.531,1.16198,-1.5708,"P"],
[198.1,38.1785,13.511,13.641,1.531,1.16198,-1.5708,"P"],
[198.1,39.5098,13.278,13.541,1.3364,1.43435,-1.5708,"P"],
[198.1,40.81694,12.934,13.308,1.48613,1.62779,-1.5708,"P"],
[198.1,42.07429,12.666,12.964,1.23342,1.66505,-1.5708,"P"],
[198.1,42.59904,12.03,12.696,0.11592,1.65442,-1.5708,"P"],
[198.6222,36.9178,13.511,13.641,1.531,1.16198,-0.7854,"P"],
[198.6222,37.9622,13.511,13.641,1.531,1.16198,0.7854,"P"],
[198.8385,37.44,13.511,13.641,1.531,1.16198,0.0,"P"],
[199.1349,35.6475,13.278,13.541,1.3364,1.43435,-1.0472,"P"],
[199.1349,39.2325,13.278,13.541,1.3364,1.43435,1.0472,"P"],
[199.3923,34.32012,12.934,13.308,1.48613,1.62779,-1.1781,"P"],
[199.3923,40.55988,12.934,13.308,1.48613,1.62779,1.1781,"P"],
[199.53207,33.03253,12.666,12.964,1.23342,1.66505,-1.25664,"P"],
[199.53207,41.84747,12.666,12.964,1.23342,1.66505,1.25664,"P"],
[199.69423,32.53346,12.03,12.696,0.11592,1.65442,-1.25664,"P"],
[199.69423,42.34654,12.03,12.696,0.11592,1.65442,1.25664,"P"],
[199.8925,36.4051,13.278,13.541,1.3364,1.43435,-0.5236,"P"],
[199.8925,38.4749,13.278,13.541,1.3364,1.43435,0.5236,"P"],
[200.1698,37.44,13.278,13.541,1.3364,1.43435,0.0,"P"],
[200.48785,35.05215,12.934,13.308,1.48613,1.62779,-0.7854,"P"],
[200.48785,39.82785,12.934,13.308,1.48613,1.62779,0.7854,"P"],
[200.82397,33.69078,12.666,12.964,1.23342,1.66505,-0.94248,"P"],
[200.82397,41.18922,12.666,12.964,1.23342,1.66505,0.94248,"P"],
[201.13241,33.26625,12.03,12.696,0.11592,1.65442,-0.94248,"P"],
[201.13241,41.61375,12.03,12.696,0.11592,1.65442,0.94248,"P"],
[201.21988,36.1477,12.934,13.308,1.48613,1.62779,-0.3927,"P"],
[201.21988,38.7323,12.934,13.308,1.48613,1.62779,0.3927,"P"],
[201.47694,37.44,12.934,13.308,1.48613,1.62779,0.0,"P"],
[201.84922,34.71603,12.666,12.964,1.23342,1.66505,-0.62832,"P"],
[201.84922,40.16397,12.666,12.964,1.23342,1.66505,0.62832,"P"],
[202.27375,34.40759,12.03,12.696,0.11592,1.65442,-0.62832,"P"],
[202.27375,40.47241,12.03,12.696,0.11592,1.65442,0.62832,"P"],
[202.50747,36.00793,12.666,12.964,1.23342,1.66505,-0.31416,"P"],
[202.50747,38.87207,12.666,12.964,1.23342,1.66505,0.31416,"P"],
[202.73429,37.44,12.666,12.964,1.23342,1.66505,0.0,"P"],
[203.00654,35.84577,12.03,12.696,0.11592,1.65442,-0.31416,"P"],
[203.00654,39.03423,12.03,12.696,0.11592,1.65442,0.31416,"P"],
[203.25904,37.44,12.03,12.696,0.11592,1.65442,0.0,"P"],
[190.03954,37.44,11.838,12.12,6.37909,1.40066,0.0,"P"],
[190.10051,36.53849,11.838,12.12,6.43221,0.40236,0.0,"P"],
[190.10051,38.34151,11.838,12.12,6.43221,0.40236,0.0,"P"],
[190.14125,36.19545,11.838,12.12,6.47416,0.28371,0.0,"P"],
[190.14125,38.68455,11.838,12.12,6.47416,0.28371,0.0,"P"],
[190.28498,35.72467,11.838,12.12,6.67744,0.65785,0.0,"P"],
[190.28498,39.15533,11.838,12.12,6.67744,0.65785,0.0,"P"],
[190.37486,35.32049,11.838,12.12,6.66205,0.15051,0.0,"P"],
[190.37486,39.55951,11.838,12.12,6.66205,0.15051,0.0,"P"],
[190.51318,35.01237,11.838,12.12,6.89403,0.46573,0.0,"P"],
[190.51318,39.86763,11.838,12.12,6.89403,0.46573,0.0,"P"],
[190.6767,34.63899,11.838,12.12,6.98775,0.28104,0.0,"P"],
[190.6767,40.24101,11.838,12.12,6.98775,0.28104,0.0,"P"],
[190.81709,34.35795,11.838,12.12,7.12774,0.28104,0.0,"P"],
[190.81709,40.52205,11.838,12.12,7.12774,0.28104,0.0,"P"],
[190.87385,34.19586,11.838,12.12,7.10047,0.04313,0.0,"P"],
[190.87385,40.68414,11.838,12.12,7.10047,0.04313,0.0,"P"],
[190.99259,34.06096,11.838,12.12,7.31634,0.22667,0.0,"P"],
[190.99259,40.81904,11.838,12.12,7.31634,0.22667,0.0,"P"],
[191.14648,33.83429,11.838,12.12,7.46191,0.22667,0.0,"P"],
[191.14648,41.04571,11.838,12.12,7.46191,0.22667,0.0,"P"],
[191.32755,33.61577,11.838,12.12,7.66184,0.21038,0.0,"P"],
[191.32755,41.26423,11.838,12.12,7.66184,0.21038,0.0,"P"],
[191.50571,33.40538,11.838,12.12,7.8676,0.21038,0.0,"P"],
[191.50571,41.47462,11.838,12.12,7.8676,0.21038,0.0,"P"],
[191.69478,33.2175,11.838,12.12,8.0952,0.16538,0.0,"P"],
[191.69478,41.6625,11.838,12.12,8.0952,0.16538,0.0,"P"],
[191.88105,33.04926,11.838,12.12,8.34939,0.17111,0.0,"P"],
[191.88105,41.83074,11.838,12.12,8.34939,0.17111,0.0,"P"],
[192.08598,32.90236,11.838,12.12,8.59738,0.12268,0.0,"P"],
[192.08598,41.97764,11.838,12.12,8.59738,0.12268,0.0,"P"],
[192.27945,32.77968,11.838,12.12,8.86828,0.12268,0.0,"P"],
[192.27945,42.10032,11.838,12.12,8.86828,0.12268,0.0,"P"],
[192.47998,32.68102,11.838,12.12,9.1533,0.07462,0.0,"P"],
[192.47998,42.19898,11.838,12.12,9.1533,0.07462,0.0,"P"],
[192.66915,32.6064,11.838,12.12,9.46104,0.07462,0.0,"P"],
[192.66915,42.2736,11.838,12.12,9.46104,0.07462,0.0,"P"],
[192.86188,32.55657,11.838,12.12,9.77591,0.02504,0.0,"P"],
[192.86188,42.32343,11.838,12.12,9.77591,0.02504,0.0,"P"],
[193.04288,32.53152,11.838,12.12,10.11423,0.02504,0.0,"P"],
[193.04288,42.34848,11.838,12.12,10.11423,0.02504,0.0,"P"],
[198.1,26.19903,11.838,12.12,0.73513,0.02,0.0,"P"],
[198.1,26.21709,11.838,12.12,1.47026,0.02,0.0,"P"],
[198.1,26.23514,11.838,12.12,2.20539,0.02,0.0,"P"],
[198.1,26.27117,11.838,12.12,2.93343,0.054,0.0,"P"],
[198.1,26.32517,11.838,12.12,3.66148,0.054,0.0,"P"],
[198.1,26.37917,11.838,12.12,4.38953,0.054,0.0,"P"],
[198.1,26.45087,11.838,12.12,5.10349,0.08942,0.0,"P"],
[198.1,26.54029,11.838,12.12,5.81745,0.08942,0.0,"P"],
[198.1,26.62971,11.838,12.12,6.53141,0.08942,0.0,"P"],
[198.1,26.73641,11.838,12.12,7.2244,0.12398,0.0,"P"],
[198.1,26.86039,11.838,12.12,7.91739,0.12398,0.0,"P"],
[198.1,26.98437,11.838,12.12,8.61038,0.12398,0.0,"P"],
[198.1,27.12503,11.838,12.12,9.27573,0.15734,0.0,"P"],
[198.1,27.28237,11.838,12.12,9.94108,0.15734,0.0,"P"],
[198.1,27.43971,11.838,12.12,10.60643,0.15734,0.0,"P"],
[198.1,27.61298,11.838,12.12,11.23773,0.18919,0.0,"P"],
[198.1,27.80218,11.838,12.12,11.86903,0.18919,0.0,"P"],
[198.1,27.99137,11.838,12.12,12.50033,0.18919,0.0,"P"],
[198.1,28.19558,11.838,12.12,13.0915,0.21922,0.0,"P"],
[198.1,28.4148,11.838,12.12,13.68268,0.21922,0.0,"P"],
[198.1,28.63402,11.838,12.12,14.27385,0.21922,0.0,"P"],
[198.1,28.8672,11.838,12.12,14.8192,0.24714,0.0,"P"],
[198.1,29.11434,11.838,12.12,15.36455,0.24714,0.0,"P"],
[198.1,29.36148,11.838,12.12,15.9099,0.24714,0.0,"P"],
[198.1,29.68956,11.838,12.12,16.65132,0.40901,0.0,"P"],
[198.1,30.09857,11.838,12.12,17.39273,0.40901,0.0,"P"],
[198.1,30.52477,11.838,12.12,18.0504,0.44338,0.0,"P"],
[198.1,30.96815,11.838,12.12,18.70807,0.44338,0.0,"P"],
[198.1,31.42657,11.838,12.12,19.27565,0.47348,0.0,"P"],
[198.1,31.90005,11.838,12.12,19.84323,0.47348,0.0,"P"],
[198.1,32.32789,11.838,12.12,20.20478,0.38221,0.0,"P"],
[198.1,42.55211,11.838,12.12,20.20478,0.38221,0.0,"P"],
[198.1,42.97995,11.838,12.12,19.84323,0.47348,0.0,"P"],
[198.1,43.45343,11.838,12.12,19.27565,0.47348,0.0,"P"],
[198.1,43.91185,11.838,12.12,18.70807,0.44338,0.0,"P"],
[198.1,44.35523,11.838,12.12,18.0504,0.44338,0.0,"P"],
[198.1,44.78143,11.838,12.12,17.39273,0.40901,0.0,"P"],
[198.1,45.19044,11.838,12.12,16.65132,0.40901,0.0,"P"],
[198.1,45.51852,11.838,12.12,15.9099,0.24714,0.0,"P"],
[198.1,45.76566,11.838,12.12,15.36455,0.24714,0.0,"P"],
[198.1,46.0128,11.838,12.12,14.8192,0.24714,0.0,"P"],
[198.1,46.24598,11.838,12.12,14.27385,0.21922,0.0,"P"],
[198.1,46.4652,11.838,12.12,13.68268,0.21922,0.0,"P"],
[198.1,46.68442,11.838,12.12,13.0915,0.21922,0.0,"P"],
[198.1,46.88863,11.838,12.12,12.50033,0.18919,0.0,"P"],
[198.1,47.07782,11.838,12.12,11.86903,0.18919,0.0,"P"],
[198.1,47.26702,11.838,12.12,11.23773,0.18919,0.0,"P"],
[198.1,47.44029,11.838,12.12,10.60643,0.15734,0.0,"P"],
[198.1,47.59763,11.838,12.12,9.94108,0.15734,0.0,"P"],
[198.1,47.75497,11.838,12.12,9.27573,0.15734,0.0,"P"],
[198.1,47.89563,11.838,12.12,8.61038,0.12398,0.0,"P"],
[198.1,48.01961,11.838,12.12,7.91739,0.12398,0.0,"P"],
[198.1,48.14359,11.838,12.12,7.2244,0.12398,0.0,"P"],
[198.1,48.25029,11.838,12.12,6.53141,0.08942,0.0,"P"],
[198.1,48.33971,11.838,12.12,5.81745,0.08942,0.0,"P"],
[198.1,48.42913,11.838,12.12,5.10349,0.08942,0.0,"P"],
[198.1,48.50083,11.838,12.12,4.38953,0.054,0.0,"P"],
[198.1,48.55483,11.838,12.12,3.66148,0.054,0.0,"P"],
[198.1,48.60883,11.838,12.12,2.93343,0.054,0.0,"P"],
[198.1,48.64486,11.838,12.12,2.20539,0.02,0.0,"P"],
[198.1,48.66291,11.838,12.12,1.47026,0.02,0.0,"P"],
[198.1,48.68097,11.838,12.12,0.73513,0.02,0.0,"P"],
[203.15712,32.53152,11.838,12.12,10.11423,0.02504,0.0,"P"],
[203.15712,42.34848,11.838,12.12,10.11423,0.02504,0.0,"P"],
[203.33812,32.55657,11.838,12.12,9.77591,0.02504,0.0,"P"],
[203.33812,42.32343,11.838,12.12,9.77591,0.02504,0.0,"P"],
[203.53085,32.6064,11.838,12.12,9.46104,0.07462,0.0,"P"],
[203.53085,42.2736,11.838,12.12,9.46104,0.07462,0.0,"P"],
[203.72002,32.68102,11.838,12.12,9.1533,0.07462,0.0,"P"],
[203.72002,42.19898,11.838,12.12,9.1533,0.07462,0.0,"P"],
[203.92055,32.77968,11.838,12.12,8.86828,0.12268,0.0,"P"],
[203.92055,42.10032,11.838,12.12,8.86828,0.12268,0.0,"P"],
[204.11402,32.90236,11.838,12.12,8.59738,0.12268,0.0,"P"],
[204.11402,41.97764,11.838,12.12,8.59738,0.12268,0.0,"P"],
[204.31895,33.04926,11.838,12.12,8.34939,0.17111,0.0,"P"],
[204.31895,41.83074,11.838,12.12,8.34939,0.17111,0.0,"P"],
[204.50522,33.2175,11.838,12.12,8.0952,0.16538,0.0,"P"],
[204.50522,41.6625,11.838,12.12,8.0952,0.16538,0.0,"P"],
[204.69429,33.40538,11.838,12.12,7.8676,0.21038,0.0,"P"],
[204.69429,41.47462,11.838,12.12,7.8676,0.21038,0.0,"P"],
[204.87245,33.61577,11.838,12.12,7.66184,0.21038,0.0,"P"],
[204.87245,41.26423,11.838,12.12,7.66184,0.21038,0.0,"P"],
[205.05352,33.83429,11.838,12.12,7.46191,0.22667,0.0,"P"],
[205.05352,41.04571,11.838,12.12,7.46191,0.22667,0.0,"P"],
[205.20741,34.06096,11.838,12.12,7.31634,0.22667,0.0,"P"],
[205.20741,40.81904,11.838,12.12,7.31634,0.22667,0.0,"P"],
[205.32615,34.19586,11.838,12.12,7.10047,0.04313,0.0,"P"],
[205.32615,40.68414,11.838,12.12,7.10047,0.04313,0.0,"P"],
[205.38291,34.35795,11.838,12.12,7.12774,0.28104,0.0,"P"],
[205.38291,40.52205,11.838,12.12,7.12774,0.28104,0.0,"P"],
[205.5233,34.63899,11.838,12.12,6.98775,0.28104,0.0,"P"],
[205.5233,40.24101,11.838,12.12,6.98775,0.28104,0.0,"P"],
[205.68682,35.01237,11.838,12.12,6.89403,0.46573,0.0,"P"],
[205.68682,39.86763,11.838,12.12,6.89403,0.46573,0.0,"P"],
[205.82514,35.32049,11.838,12.12,6.66205,0.15051,0.0,"P"],
[205.82514,39.55951,11.838,12.12,6.66205,0.15051,0.0,"P"],
[205.91502,35.72467,11.838,12.12,6.67744,0.65785,0.0,"P"],
[205.91502,39.15533,11.838,12.12,6.67744,0.65785,0.0,"P"],
[206.05875,36.19545,11.838,12.12,6.47416,0.28371,0.0,"P"],
[206.05875,38.68455,11.838,12.12,6.47416,0.28371,0.0,"P"],
[206.09949,36.53849,11.838,12.12,6.43221,0.40236,0.0,"P"],
[206.09949,38.34151,11.838,12.12,6.43221,0.40236,0.0,"P"],
[206.16046,37.44,11.838,12.12,6.37909,1.40066,0.0,"P"],
[201.394,52.2455,11.819,12.06,13.21201,7.109,0.0,"P"],
[204.95,73.4,11.847,12.06,6.60001,35.2,0.0,"P"],
[209.625,81.584,11.847,12.06,2.75,4.466,0.0,"P"],
[-96.12258,-66.35926,11.812,12.06,6.0,11.0,0.50615,"D"],
[-74.61897,-77.30663,11.812,12.06,67.0,29.0,0.50615,"D"],
[-68.56857,-98.53497,11.812,12.06,57.0,14.0,0.50615,"D"],
[-96.36498,-65.92195,14.426,14.62,6.44,10.45,0.50615,"D"],
[-71.2898,-53.40415,7.918,8.1,38.0,9.583,0.50615,"D"],
[-96.36498,-65.92195,12.06,14.466,6.131,10.127,0.50615,"D"],
[-73.60939,-49.21954,6.927,8.902,38.19,0.374,0.50615,"D"],
[-312.39649,-131.44284,17.562,17.75,33.67772,20.556,0.51784,"N"],
[-297.76536,-114.40827,17.562,17.75,10.17529,0.91155,0.0,"N"],
[-297.56969,-115.20752,17.562,17.75,9.78394,0.68696,0.0,"N"],
[-297.56825,-113.8402,17.562,17.75,9.78107,0.22459,0.0,"N"],
[-297.37401,-115.89448,17.562,17.75,9.39258,0.68696,0.0,"N"],
[-297.37114,-113.61561,17.562,17.75,9.38684,0.22459,0.0,"N"],
[-297.17833,-116.58144,17.562,17.75,9.00122,0.68696,0.0,"N"],
[-297.17402,-113.39102,17.562,17.75,8.99261,0.22459,0.0,"N"],
[-296.98265,-117.26839,17.562,17.75,8.60986,0.68696,0.0,"N"],
[-296.97691,-113.16643,17.562,17.75,8.59838,0.22459,0.0,"N"],
[-296.78697,-117.95535,17.562,17.75,8.21851,0.68696,0.0,"N"],
[-296.7798,-112.94184,17.562,17.75,8.20416,0.22459,0.0,"N"],
[-296.59129,-118.64231,17.562,17.75,7.82715,0.68696,0.0,"N"],
[-296.58268,-112.71725,17.562,17.75,7.80993,0.22459,0.0,"N"],
[-296.39561,-119.32927,17.562,17.75,7.43579,0.68696,0.0,"N"],
[-296.38557,-112.49266,17.562,17.75,7.4157,0.22459,0.0,"N"],
[-296.19993,-120.01623,17.562,17.75,7.04443,0.68696,0.0,"N"],
[-296.18845,-112.26807,17.562,17.75,7.02147,0.22459,0.0,"N"],
[-296.00426,-120.70319,17.562,17.75,6.65308,0.68696,0.0,"N"],
[-295.99134,-112.04348,17.562,17.75,6.62725,0.22459,0.0,"N"],
[-295.80858,-121.39014,17.562,17.75,6.26172,0.68696,0.0,"N"],
[-295.79423,-111.81889,17.562,17.75,6.23302,0.22459,0.0,"N"],
[-295.6129,-122.0771,17.562,17.75,5.87036,0.68696,0.0,"N"],
[-295.59711,-111.5943,17.562,17.75,5.83879,0.22459,0.0,"N"],
[-295.41722,-122.76406,17.562,17.75,5.479,0.68696,0.0,"N"],
[-295.22154,-123.45102,17.562,17.75,5.08765,0.68696,0.0,"N"],
[-295.02586,-124.13798,17.562,17.75,4.69629,0.68696,0.0,"N"],
[-294.83018,-124.82494,17.562,17.75,4.30493,0.68696,0.0,"N"],
[-294.6345,-125.51189,17.562,17.75,3.91357,0.68696,0.0,"N"],
[-294.43883,-126.19885,17.562,17.75,3.52222,0.68696,0.0,"N"],
[-294.24315,-126.88581,17.562,17.75,3.13086,0.68696,0.0,"N"],
[-294.04747,-127.57277,17.562,17.75,2.7395,0.68696,0.0,"N"],
[-293.85179,-128.25973,17.562,17.75,2.34814,0.68696,0.0,"N"],
[-293.65611,-128.94669,17.562,17.75,1.95679,0.68696,0.0,"N"],
[-293.46043,-129.63365,17.562,17.75,1.56543,0.68696,0.0,"N"],
[-293.26475,-130.3206,17.562,17.75,1.17407,0.68696,0.0,"N"],
[-293.06908,-131.00756,17.562,17.75,0.78271,0.68696,0.0,"N"],
[-292.8734,-131.69452,17.562,17.75,0.39136,0.68696,0.0,"N"],
[-247.4,-121.76,17.562,17.75,90.55544,20.556,0.0,"N"],
[-201.9266,-111.82548,17.562,17.75,0.39136,0.68696,0.0,"N"],
[-201.73092,-112.51244,17.562,17.75,0.78272,0.68696,0.0,"N"],
[-201.53525,-113.1994,17.562,17.75,1.17407,0.68696,0.0,"N"],
[-201.33957,-113.88635,17.562,17.75,1.56543,0.68696,0.0,"N"],
[-201.14389,-114.57331,17.562,17.75,1.95679,0.68696,0.0,"N"],
[-200.94821,-115.26027,17.562,17.75,2.34815,0.68696,0.0,"N"],
[-200.75253,-115.94723,17.562,17.75,2.7395,0.68696,0.0,"N"],
[-200.55685,-116.63419,17.562,17.75,3.13086,0.68696,0.0,"N"],
[-200.36117,-117.32115,17.562,17.75,3.52222,0.68696,0.0,"N"],
[-200.16549,-118.00811,17.562,17.75,3.91358,0.68696,0.0,"N"],
[-199.96981,-118.69506,17.562,17.75,4.30493,0.68696,0.0,"N"],
[-199.77414,-119.38202,17.562,17.75,4.69629,0.68696,0.0,"N"],
[-199.57846,-120.06898,17.562,17.75,5.08765,0.68696,0.0,"N"],
[-199.38278,-120.75594,17.562,17.75,5.47901,0.68696,0.0,"N"],
[-199.20289,-131.9257,17.562,17.75,5.83879,0.22459,0.0,"N"],
[-199.1871,-121.4429,17.562,17.75,5.87037,0.68696,0.0,"N"],
[-199.00577,-131.70111,17.562,17.75,6.23302,0.22459,0.0,"N"],
[-198.99142,-122.12986,17.562,17.75,6.26172,0.68696,0.0,"N"],
[-198.80866,-131.47652,17.562,17.75,6.62725,0.22459,0.0,"N"],
[-198.79574,-122.81681,17.562,17.75,6.65308,0.68696,0.0,"N"],
[-198.61154,-131.25193,17.562,17.75,7.02148,0.22459,0.0,"N"],
[-198.60006,-123.50377,17.562,17.75,7.04444,0.68696,0.0,"N"],
[-198.41443,-131.02734,17.562,17.75,7.4157,0.22459,0.0,"N"],
[-198.40438,-124.19073,17.562,17.75,7.4358,0.68696,0.0,"N"],
[-198.21732,-130.80275,17.562,17.75,7.80993,0.22459,0.0,"N"],
[-198.20871,-124.87769,17.562,17.75,7.82715,0.68696,0.0,"N"],
[-198.0202,-130.57816,17.562,17.75,8.20416,0.22459,0.0,"N"],
[-198.01303,-125.56465,17.562,17.75,8.21851,0.68696,0.0,"N"],
[-197.82309,-130.35358,17.562,17.75,8.59839,0.22459,0.0,"N"],
[-197.81735,-126.25161,17.562,17.75,8.60987,0.68696,0.0,"N"],
[-197.62597,-130.12899,17.562,17.75,8.99262,0.22459,0.0,"N"],
[-197.62167,-126.93857,17.562,17.75,9.00123,0.68696,0.0,"N"],
[-197.42886,-129.9044,17.562,17.75,9.38684,0.22459,0.0,"N"],
[-197.42599,-127.62552,17.562,17.75,9.39259,0.68696,0.0,"N"],
[-197.23175,-129.67981,17.562,17.75,9.78107,0.22459,0.0,"N"],
[-197.23031,-128.31248,17.562,17.75,9.78394,0.68696,0.0,"N"],
[-197.03463,-129.11174,17.562,17.75,10.1753,0.91155,0.0,"N"],
[-181.89955,-111.79006,17.562,17.75,34.83772,20.556,0.51784,"N"],
[-283.548,-113.188,19.923,20.077,5.472,5.538,0.0,"N"],
[-250.12228,-111.482,18.448,18.545,96.0,0.324,0.0,"N"],
[-244.67772,-132.038,18.448,18.545,96.0,0.324,0.0,"N"],
[-211.252,-113.188,19.923,20.077,5.472,5.538,0.0,"N"],
[-283.548,-113.188,17.75,19.944,5.212,5.267,0.0,"N"],
[-211.252,-113.188,17.75,19.944,5.212,5.267,0.0,"N"],
[-290.64863,-182.72509,17.562,17.75,14.46272,20.556,0.51784,"S"],
[-284.36537,-170.44626,17.562,17.75,10.1753,0.91155,0.0,"S"],
[-284.16969,-171.24552,17.562,17.75,9.78394,0.68696,0.0,"S"],
[-284.16825,-169.8782,17.562,17.75,9.78107,0.22459,0.0,"S"],
[-283.97401,-171.93248,17.562,17.75,9.39259,0.68696,0.0,"S"],
[-283.97114,-169.65361,17.562,17.75,9.38684,0.22459,0.0,"S"],
[-283.77833,-172.61944,17.562,17.75,9.00123,0.68696,0.0,"S"],
[-283.77403,-169.42902,17.562,17.75,8.99262,0.22459,0.0,"S"],
[-283.58265,-173.30639,17.562,17.75,8.60987,0.68696,0.0,"S"],
[-283.57691,-169.20443,17.562,17.75,8.59839,0.22459,0.0,"S"],
[-283.38697,-173.99335,17.562,17.75,8.21851,0.68696,0.0,"S"],
[-283.3798,-168.97984,17.562,17.75,8.20416,0.22459,0.0,"S"],
[-283.19129,-174.68031,17.562,17.75,7.82715,0.68696,0.0,"S"],
[-283.18268,-168.75525,17.562,17.75,7.80993,0.22459,0.0,"S"],
[-282.99562,-175.36727,17.562,17.75,7.4358,0.68696,0.0,"S"],
[-282.98557,-168.53066,17.562,17.75,7.4157,0.22459,0.0,"S"],
[-282.79994,-176.05423,17.562,17.75,7.04444,0.68696,0.0,"S"],
[-282.78846,-168.30607,17.562,17.75,7.02148,0.22459,0.0,"S"],
[-282.60426,-176.74119,17.562,17.75,6.65308,0.68696,0.0,"S"],
[-282.59134,-168.08148,17.562,17.75,6.62725,0.22459,0.0,"S"],
[-282.40858,-177.42814,17.562,17.75,6.26172,0.68696,0.0,"S"],
[-282.39423,-167.85689,17.562,17.75,6.23302,0.22459,0.0,"S"],
[-282.2129,-178.1151,17.562,17.75,5.87037,0.68696,0.0,"S"],
[-282.19711,-167.6323,17.562,17.75,5.83879,0.22459,0.0,"S"],
[-282.01722,-178.80206,17.562,17.75,5.47901,0.68696,0.0,"S"],
[-281.82154,-179.48902,17.562,17.75,5.08765,0.68696,0.0,"S"],
[-281.62586,-180.17598,17.562,17.75,4.69629,0.68696,0.0,"S"],
[-281.43019,-180.86294,17.562,17.75,4.30493,0.68696,0.0,"S"],
[-281.23451,-181.54989,17.562,17.75,3.91358,0.68696,0.0,"S"],
[-281.03883,-182.23685,17.562,17.75,3.52222,0.68696,0.0,"S"],
[-280.84315,-182.92381,17.562,17.75,3.13086,0.68696,0.0,"S"],
[-280.64747,-183.61077,17.562,17.75,2.7395,0.68696,0.0,"S"],
[-280.45179,-184.29773,17.562,17.75,2.34815,0.68696,0.0,"S"],
[-280.25611,-184.98469,17.562,17.75,1.95679,0.68696,0.0,"S"],
[-280.06043,-185.67165,17.562,17.75,1.56543,0.68696,0.0,"S"],
[-279.86475,-186.3586,17.562,17.75,1.17407,0.68696,0.0,"S"],
[-279.66908,-187.04556,17.562,17.75,0.78272,0.68696,0.0,"S"],
[-279.4734,-187.73252,17.562,17.75,0.39136,0.68696,0.0,"S"],
[-234.0,-177.798,17.562,17.75,90.55544,20.556,0.0,"S"],
[-188.5266,-167.86348,17.562,17.75,0.39136,0.68696,0.0,"S"],
[-188.33092,-168.55044,17.562,17.75,0.78272,0.68696,0.0,"S"],
[-188.13525,-169.2374,17.562,17.75,1.17407,0.68696,0.0,"S"],
[-187.93957,-169.92435,17.562,17.75,1.56543,0.68696,0.0,"S"],
[-187.74389,-170.61131,17.562,17.75,1.95679,0.68696,0.0,"S"],
[-187.54821,-171.29827,17.562,17.75,2.34815,0.68696,0.0,"S"],
[-187.35253,-171.98523,17.562,17.75,2.7395,0.68696,0.0,"S"],
[-187.15685,-172.67219,17.562,17.75,3.13086,0.68696,0.0,"S"],
[-186.96117,-173.35915,17.562,17.75,3.52222,0.68696,0.0,"S"],
[-186.76549,-174.04611,17.562,17.75,3.91358,0.68696,0.0,"S"],
[-186.56981,-174.73306,17.562,17.75,4.30493,0.68696,0.0,"S"],
[-186.37414,-175.42002,17.562,17.75,4.69629,0.68696,0.0,"S"],
[-186.17846,-176.10698,17.562,17.75,5.08765,0.68696,0.0,"S"],
[-185.98278,-176.79394,17.562,17.75,5.47901,0.68696,0.0,"S"],
[-185.80289,-187.9637,17.562,17.75,5.83879,0.22459,0.0,"S"],
[-185.7871,-177.4809,17.562,17.75,5.87037,0.68696,0.0,"S"],
[-185.60577,-187.73911,17.562,17.75,6.23302,0.22459,0.0,"S"],
[-185.59142,-178.16786,17.562,17.75,6.26172,0.68696,0.0,"S"],
[-185.40866,-187.51452,17.562,17.75,6.62725,0.22459,0.0,"S"],
[-185.39574,-178.85481,17.562,17.75,6.65308,0.68696,0.0,"S"],
[-185.21154,-187.28993,17.562,17.75,7.02148,0.22459,0.0,"S"],
[-185.20006,-179.54177,17.562,17.75,7.04444,0.68696,0.0,"S"],
[-185.01443,-187.06534,17.562,17.75,7.4157,0.22459,0.0,"S"],
[-185.00438,-180.22873,17.562,17.75,7.4358,0.68696,0.0,"S"],
[-184.81732,-186.84075,17.562,17.75,7.80993,0.22459,0.0,"S"],
[-184.80871,-180.91569,17.562,17.75,7.82715,0.68696,0.0,"S"],
[-184.6202,-186.61616,17.562,17.75,8.20416,0.22459,0.0,"S"],
[-184.61303,-181.60265,17.562,17.75,8.21851,0.68696,0.0,"S"],
[-184.42309,-186.39157,17.562,17.75,8.59839,0.22459,0.0,"S"],
[-184.41735,-182.28961,17.562,17.75,8.60987,0.68696,0.0,"S"],
[-184.22597,-186.16698,17.562,17.75,8.99262,0.22459,0.0,"S"],
[-184.22167,-182.97656,17.562,17.75,9.00123,0.68696,0.0,"S"],
[-184.02886,-185.94239,17.562,17.75,9.38684,0.22459,0.0,"S"],
[-184.02599,-183.66352,17.562,17.75,9.39259,0.68696,0.0,"S"],
[-183.83175,-185.7178,17.562,17.75,9.78107,0.22459,0.0,"S"],
[-183.83031,-184.35048,17.562,17.75,9.78394,0.68696,0.0,"S"],
[-183.63463,-185.14973,17.562,17.75,10.1753,0.91155,0.0,"S"],
[-169.74901,-168.53987,17.562,17.75,31.96172,20.556,0.51784,"S"],
[-270.148,-169.226,19.923,20.077,5.472,5.538,0.0,"S"],
[-236.72228,-167.52,18.448,18.545,96.0,0.324,0.0,"S"],
[-231.27772,-188.076,18.448,18.545,96.0,0.324,0.0,"S"],
[-197.852,-169.226,19.923,20.077,5.472,5.538,0.0,"S"],
[-270.148,-169.226,17.75,19.944,5.212,5.267,0.0,"S"],
[-197.852,-169.226,17.75,19.944,5.212,5.267,0.0,"S"],
[-322.07001,48.4,7.908,8.1,23.40002,4.966,0.0,"R"],
[-312.17499,-40.8465,15.786,16.022,43.19,60.359,0.0,"R"],
[-300.63101,51.6625,19.798,19.981,19.47803,11.491,0.0,"R"],
[-299.09,64.795,11.876,12.068,22.56,14.774,0.0,"R"],
[-296.57999,-65.473,18.116,18.177,13.51202,10.825,0.0,"R"],
[-296.57999,-22.5515,19.979,20.04,13.51202,23.488,0.0,"R"],
[-289.35599,51.6625,11.869,12.08,3.10901,11.491,0.0,"R"],
[-339.03047,50.883,9.476,10.24206,0.93967,0.1,0.0,"R"],
[-339.03047,72.182,9.476,10.24206,0.93967,0.1,0.0,"R"],
[-338.09079,50.883,9.476,10.39014,0.9397,0.1,0.0,"R"],
[-338.09079,72.182,9.476,10.39014,0.9397,0.1,0.0,"R"],
[-337.15109,50.883,9.476,10.52725,0.9397,0.1,0.0,"R"],
[-337.15109,72.182,9.476,10.52725,0.9397,0.1,0.0,"R"],
[-336.21141,50.883,9.476,10.65339,0.93967,0.1,0.0,"R"],
[-336.21141,72.182,9.476,10.65339,0.93967,0.1,0.0,"R"],
[-335.27173,50.883,9.476,10.76856,0.9397,0.1,0.0,"R"],
[-335.27173,72.182,9.476,10.76856,0.9397,0.1,0.0,"R"],
[-334.33203,50.883,9.476,10.87277,0.9397,0.1,0.0,"R"],
[-334.33203,72.182,9.476,10.87277,0.9397,0.1,0.0,"R"],
[-333.7701,-9.7828,14.676,15.55063,1.76825,0.1,1.57079,"R"],
[-333.77009,-8.01455,14.676,15.96003,1.76825,0.1,1.57079,"R"],
[-333.77009,-6.2463,14.676,16.34119,1.76825,0.1,1.57079,"R"],
[-333.77008,-4.47805,14.676,16.69412,1.76825,0.1,1.57079,"R"],
[-333.77008,-2.7098,14.676,17.01882,1.76825,0.1,1.57079,"R"],
[-333.77007,-0.94155,14.676,17.31528,1.76825,0.1,1.57079,"R"],
[-333.77006,0.8267,14.676,17.58351,1.76825,0.1,1.57079,"R"],
[-333.77006,2.59495,14.676,17.8235,1.76825,0.1,1.57079,"R"],
[-333.77005,4.3632,14.676,18.03526,1.76825,0.1,1.57079,"R"],
[-333.77004,6.13145,14.676,18.21878,1.76825,0.1,1.57079,"R"],
[-333.77004,7.8997,14.676,18.37407,1.76825,0.1,1.57079,"R"],
[-333.77003,9.66795,14.676,18.50113,1.76825,0.1,1.57079,"R"],
[-333.77002,11.4362,14.676,18.59995,1.76825,0.1,1.57079,"R"],
[-333.77002,13.20445,14.676,18.67053,1.76825,0.1,1.57079,"R"],
[-333.77001,14.9727,14.676,18.71288,1.76825,0.1,1.57079,"R"],
[-333.77,16.74095,14.676,18.727,1.76825,0.1,1.57079,"R"],
[-333.77,18.5092,14.676,18.727,1.76825,0.1,1.57079,"R"],
[-333.76999,20.27745,14.676,18.71288,1.76825,0.1,1.57079,"R"],
[-333.76998,22.0457,14.676,18.67053,1.76825,0.1,1.57079,"R"],
[-333.76998,23.81395,14.676,18.59995,1.76825,0.1,1.57079,"R"],
[-333.76997,25.5822,14.676,18.50113,1.76825,0.1,1.57079,"R"],
[-333.76996,27.35045,14.676,18.37407,1.76825,0.1,1.57079,"R"],
[-333.76996,29.1187,14.676,18.21878,1.76825,0.1,1.57079,"R"],
[-333.76995,30.88695,14.676,18.03526,1.76825,0.1,1.57079,"R"],
[-333.76995,32.6552,14.676,17.8235,1.76825,0.1,1.57079,"R"],
[-333.76994,34.42345,14.676,17.58351,1.76825,0.1,1.57079,"R"],
[-333.76993,36.1917,14.676,17.31528,1.76825,0.1,1.57079,"R"],
[-333.76993,37.95995,14.676,17.01882,1.76825,0.1,1.57079,"R"],
[-333.76992,39.7282,14.676,16.69412,1.76825,0.1,1.57079,"R"],
[-333.76991,41.49645,14.676,16.34119,1.76825,0.1,1.57079,"R"],
[-333.76991,43.2647,14.676,15.96003,1.76825,0.1,1.57079,"R"],
[-333.7699,45.03295,14.676,15.55063,1.76825,0.1,1.57079,"R"],
[-333.39233,50.883,9.476,10.966,0.9397,0.1,0.0,"R"],
[-333.39233,72.182,9.476,10.966,0.9397,0.1,0.0,"R"],
[-332.45265,50.883,9.476,11.04827,0.93967,0.1,0.0,"R"],
[-332.45265,72.182,9.476,11.04827,0.93967,0.1,0.0,"R"],
[-331.51297,50.883,9.476,11.11956,0.9397,0.1,0.0,"R"],
[-331.51297,72.182,9.476,11.11956,0.9397,0.1,0.0,"R"],
[-330.57327,50.883,9.476,11.17989,0.9397,0.1,0.0,"R"],
[-330.57327,72.182,9.476,11.17989,0.9397,0.1,0.0,"R"],
[-329.63359,50.883,9.476,11.22925,0.93967,0.1,0.0,"R"],
[-329.63359,72.182,9.476,11.22925,0.93967,0.1,0.0,"R"],
[-328.69391,50.883,9.476,11.26764,0.9397,0.1,0.0,"R"],
[-328.69391,72.182,9.476,11.26764,0.9397,0.1,0.0,"R"],
[-327.75421,50.883,9.476,11.29506,0.9397,0.1,0.0,"R"],
[-327.75421,72.182,9.476,11.29506,0.9397,0.1,0.0,"R"],
[-326.81453,50.883,9.476,11.31152,0.93967,0.1,0.0,"R"],
[-326.81453,72.182,9.476,11.31152,0.93967,0.1,0.0,"R"],
[-325.87485,50.883,9.476,11.317,0.9397,0.1,0.0,"R"],
[-325.87485,72.182,9.476,11.317,0.9397,0.1,0.0,"R"],
[-324.93515,50.883,9.476,11.317,0.9397,0.1,0.0,"R"],
[-324.93515,72.182,9.476,11.317,0.9397,0.1,0.0,"R"],
[-323.99547,50.883,9.476,11.31152,0.93967,0.1,0.0,"R"],
[-323.99547,72.182,9.476,11.31152,0.93967,0.1,0.0,"R"],
[-323.05579,50.883,9.476,11.29506,0.9397,0.1,0.0,"R"],
[-323.05579,72.182,9.476,11.29506,0.9397,0.1,0.0,"R"],
[-322.11609,50.883,9.476,11.26764,0.9397,0.1,0.0,"R"],
[-322.11609,72.182,9.476,11.26764,0.9397,0.1,0.0,"R"],
[-321.17641,50.883,9.476,11.22925,0.93967,0.1,0.0,"R"],
[-321.17641,72.182,9.476,11.22925,0.93967,0.1,0.0,"R"],
[-320.23672,50.883,9.476,11.17989,0.9397,0.1,0.0,"R"],
[-320.23672,72.182,9.476,11.17989,0.9397,0.1,0.0,"R"],
[-319.29703,50.883,9.476,11.11956,0.9397,0.1,0.0,"R"],
[-319.29703,72.182,9.476,11.11956,0.9397,0.1,0.0,"R"],
[-318.35735,50.883,9.476,11.04827,0.93967,0.1,0.0,"R"],
[-318.35735,72.182,9.476,11.04827,0.93967,0.1,0.0,"R"],
[-317.41766,50.883,9.476,10.966,0.9397,0.1,0.0,"R"],
[-317.41766,72.182,9.476,10.966,0.9397,0.1,0.0,"R"],
[-316.47797,50.883,9.476,10.87277,0.9397,0.1,0.0,"R"],
[-316.47797,72.182,9.476,10.87277,0.9397,0.1,0.0,"R"],
[-315.53828,50.883,9.476,10.76856,0.93967,0.1,0.0,"R"],
[-315.53828,72.182,9.476,10.76856,0.93967,0.1,0.0,"R"],
[-314.5986,50.883,9.476,10.65339,0.9397,0.1,0.0,"R"],
[-314.5986,72.182,9.476,10.65339,0.9397,0.1,0.0,"R"],
[-313.65891,50.883,9.476,10.52725,0.9397,0.1,0.0,"R"],
[-313.65891,72.182,9.476,10.52725,0.9397,0.1,0.0,"R"],
[-312.71922,50.883,9.476,10.39014,0.93967,0.1,0.0,"R"],
[-312.71922,72.182,9.476,10.39014,0.93967,0.1,0.0,"R"],
[-311.77954,50.883,9.476,10.24206,0.9397,0.1,0.0,"R"],
[-311.77954,72.182,9.476,10.24206,0.9397,0.1,0.0,"R"],
[-290.5801,-9.78295,14.676,15.55063,1.76825,0.1,1.57079,"R"],
[-290.58009,-8.0147,14.676,15.96003,1.76825,0.1,1.57079,"R"],
[-290.58009,-6.24645,14.676,16.34119,1.76825,0.1,1.57079,"R"],
[-290.58008,-4.4782,14.676,16.69412,1.76825,0.1,1.57079,"R"],
[-290.58007,-2.70995,14.676,17.01882,1.76825,0.1,1.57079,"R"],
[-290.58007,-0.9417,14.676,17.31528,1.76825,0.1,1.57079,"R"],
[-290.58006,0.82655,14.676,17.58351,1.76825,0.1,1.57079,"R"],
[-290.58005,2.5948,14.676,17.8235,1.76825,0.1,1.57079,"R"],
[-290.58005,4.36305,14.676,18.03526,1.76825,0.1,1.57079,"R"],
[-290.58004,6.1313,14.676,18.21878,1.76825,0.1,1.57079,"R"],
[-290.58004,7.89955,14.676,18.37407,1.76825,0.1,1.57079,"R"],
[-290.58003,9.6678,14.676,18.50113,1.76825,0.1,1.57079,"R"],
[-290.58002,11.43605,14.676,18.59995,1.76825,0.1,1.57079,"R"],
[-290.58002,13.2043,14.676,18.67053,1.76825,0.1,1.57079,"R"],
[-290.58001,14.97255,14.676,18.71288,1.76825,0.1,1.57079,"R"],
[-290.58,16.7408,14.676,18.727,1.76825,0.1,1.57079,"R"],
[-290.58,18.50905,14.676,18.727,1.76825,0.1,1.57079,"R"],
[-290.57999,20.2773,14.676,18.71288,1.76825,0.1,1.57079,"R"],
[-290.57998,22.04555,14.676,18.67053,1.76825,0.1,1.57079,"R"],
[-290.57998,23.8138,14.676,18.59995,1.76825,0.1,1.57079,"R"],
[-290.57997,25.58205,14.676,18.50113,1.76825,0.1,1.57079,"R"],
[-290.57996,27.3503,14.676,18.37407,1.76825,0.1,1.57079,"R"],
[-290.57996,29.11855,14.676,18.21878,1.76825,0.1,1.57079,"R"],
[-290.57995,30.8868,14.676,18.03526,1.76825,0.1,1.57079,"R"],
[-290.57994,32.65505,14.676,17.8235,1.76825,0.1,1.57079,"R"],
[-290.57994,34.4233,14.676,17.58351,1.76825,0.1,1.57079,"R"],
[-290.57993,36.19155,14.676,17.31528,1.76825,0.1,1.57079,"R"],
[-290.57992,37.9598,14.676,17.01882,1.76825,0.1,1.57079,"R"],
[-290.57992,39.72805,14.676,16.69412,1.76825,0.1,1.57079,"R"],
[-290.57991,41.4963,14.676,16.34119,1.76825,0.1,1.57079,"R"],
[-290.57991,43.26455,14.676,15.96003,1.76825,0.1,1.57079,"R"],
[-290.5799,45.0328,14.676,15.55063,1.76825,0.1,1.57079,"R"],
[-339.97015,61.5325,9.853,10.20302,0.9397,22.329,0.0,"R"],
[-339.03047,61.5325,10.02302,10.36206,0.93967,22.329,0.0,"R"],
[-338.09079,61.5325,10.18206,10.51014,0.9397,22.329,0.0,"R"],
[-337.15109,61.5325,10.33014,10.64725,0.9397,22.329,0.0,"R"],
[-336.21141,61.5325,10.46725,10.77339,0.93967,22.329,0.0,"R"],
[-335.27173,61.5325,10.59339,10.88856,0.9397,22.329,0.0,"R"],
[-334.33203,61.5325,10.70856,10.99277,0.9397,22.329,0.0,"R"],
[-333.39233,61.5325,10.81277,11.086,0.9397,22.329,0.0,"R"],
[-332.45265,61.5325,10.906,11.16827,0.93967,22.329,0.0,"R"],
[-331.51297,61.5325,10.98827,11.23956,0.9397,22.329,0.0,"R"],
[-330.57327,61.5325,11.05956,11.29989,0.9397,22.329,0.0,"R"],
[-329.63359,61.5325,11.11989,11.34925,0.93967,22.329,0.0,"R"],
[-328.69391,61.5325,11.16925,11.38764,0.9397,22.329,0.0,"R"],
[-327.75421,61.5325,11.20764,11.41506,0.9397,22.329,0.0,"R"],
[-326.81453,61.5325,11.23506,11.43152,0.93967,22.329,0.0,"R"],
[-325.87485,61.5325,11.25152,11.437,0.9397,22.329,0.0,"R"],
[-324.93515,61.5325,11.25152,11.437,0.9397,22.329,0.0,"R"],
[-323.99547,61.5325,11.23506,11.43152,0.93967,22.329,0.0,"R"],
[-323.05579,61.5325,11.20764,11.41506,0.9397,22.329,0.0,"R"],
[-322.11609,61.5325,11.16925,11.38764,0.9397,22.329,0.0,"R"],
[-321.17641,61.5325,11.11989,11.34925,0.93967,22.329,0.0,"R"],
[-320.23672,61.5325,11.05956,11.29989,0.9397,22.329,0.0,"R"],
[-319.29703,61.5325,10.98827,11.23956,0.9397,22.329,0.0,"R"],
[-318.35735,61.5325,10.906,11.16827,0.93967,22.329,0.0,"R"],
[-317.41766,61.5325,10.81277,11.086,0.9397,22.329,0.0,"R"],
[-316.47797,61.5325,10.70856,10.99277,0.9397,22.329,0.0,"R"],
[-315.53828,61.5325,10.59339,10.88856,0.93967,22.329,0.0,"R"],
[-314.5986,61.5325,10.46725,10.77339,0.9397,22.329,0.0,"R"],
[-313.65891,61.5325,10.33014,10.64725,0.9397,22.329,0.0,"R"],
[-312.71922,61.5325,10.18206,10.51014,0.93967,22.329,0.0,"R"],
[-312.1751,-9.78288,15.053,15.67063,1.76825,44.22,1.57079,"R"],
[-312.17509,-8.01463,15.49063,16.08003,1.76825,44.22,1.57079,"R"],
[-312.17509,-6.24638,15.90003,16.46119,1.76825,44.22,1.57079,"R"],
[-312.17508,-4.47812,16.28119,16.81412,1.76825,44.22,1.57079,"R"],
[-312.17507,-2.70988,16.63412,17.13882,1.76825,44.22,1.57079,"R"],
[-312.17507,-0.94163,16.95882,17.43528,1.76825,44.22,1.57079,"R"],
[-312.17506,0.82662,17.25528,17.70351,1.76825,44.22,1.57079,"R"],
[-312.17506,2.59487,17.52351,17.9435,1.76825,44.22,1.57079,"R"],
[-312.17505,4.36312,17.7635,18.15526,1.76825,44.22,1.57079,"R"],
[-312.17504,6.13137,17.97526,18.33878,1.76825,44.22,1.57079,"R"],
[-312.17504,7.89962,18.15878,18.49407,1.76825,44.22,1.57079,"R"],
[-312.17503,9.66787,18.31407,18.62113,1.76825,44.22,1.57079,"R"],
[-312.17502,11.43613,18.44113,18.71995,1.76825,44.22,1.57079,"R"],
[-312.17502,13.20438,18.53995,18.79053,1.76825,44.22,1.57079,"R"],
[-312.17501,14.97263,18.61053,18.83288,1.76825,44.22,1.57079,"R"],
[-312.175,16.74088,18.65288,18.847,1.76825,44.22,1.57079,"R"],
[-312.175,18.50912,18.65288,18.847,1.76825,44.22,1.57079,"R"],
[-312.17499,20.27737,18.61053,18.83288,1.76825,44.22,1.57079,"R"],
[-312.17498,22.04562,18.53995,18.79053,1.76825,44.22,1.57079,"R"],
[-312.17498,23.81387,18.44113,18.71995,1.76825,44.22,1.57079,"R"],
[-312.17497,25.58213,18.31407,18.62113,1.76825,44.22,1.57079,"R"],
[-312.17496,27.35038,18.15878,18.49407,1.76825,44.22,1.57079,"R"],
[-312.17496,29.11863,17.97526,18.33878,1.76825,44.22,1.57079,"R"],
[-312.17495,30.88688,17.7635,18.15526,1.76825,44.22,1.57079,"R"],
[-312.17494,32.65513,17.52351,17.9435,1.76825,44.22,1.57079,"R"],
[-312.17494,34.42338,17.25528,17.70351,1.76825,44.22,1.57079,"R"],
[-312.17493,36.19163,16.95882,17.43528,1.76825,44.22,1.57079,"R"],
[-312.17493,37.95988,16.63412,17.13882,1.76825,44.22,1.57079,"R"],
[-312.17492,39.72812,16.28119,16.81412,1.76825,44.22,1.57079,"R"],
[-312.17491,41.49638,15.90003,16.46119,1.76825,44.22,1.57079,"R"],
[-312.17491,43.26463,15.49063,16.08003,1.76825,44.22,1.57079,"R"],
[-312.1749,45.03288,15.053,15.67063,1.76825,44.22,1.57079,"R"],
[-311.77954,61.5325,10.02302,10.36206,0.9397,22.329,0.0,"R"],
[-310.83984,61.5325,9.853,10.20302,0.9397,22.329,0.0,"R"],
[-325.405,61.5325,7.918,8.133,30.07001,21.299,0.0,"R"],
[-284.621,16.561,10.526,10.664,12.57202,44.225,0.0,"R"],
[-333.77,17.625,10.303,14.785,0.12,56.584,0.0,"R"],
[-290.58,17.625,10.303,14.785,0.12,56.584,0.0,"R"],
[-340.44,61.5325,8.1,9.912,0.255,21.299,0.0,"R"],
[-333.76999,17.625,7.987,10.443,0.36603,56.584,0.0,"R"],
[-322.33734,-10.343,4.696,9.783,2.02502,0.046,0.0,"R"],
[-322.33734,45.593,4.696,9.783,2.02502,0.046,0.0,"R"],
[-319.79675,-10.343,4.696,9.783,2.02502,0.046,0.0,"R"],
[-319.79675,45.593,4.696,9.783,2.02502,0.046,0.0,"R"],
[-310.37,61.5325,8.1,9.912,0.255,21.299,0.0,"R"],
[-304.55322,-10.343,4.696,9.783,2.02502,0.046,0.0,"R"],
[-304.55322,45.593,4.696,9.783,2.02502,0.046,0.0,"R"],
[-302.01263,-10.343,4.696,9.783,2.02502,0.046,0.0,"R"],
[-302.01263,45.593,4.696,9.783,2.02502,0.046,0.0,"R"],
[-296.57999,-65.473,16.02,18.116,13.73798,11.106,0.0,"R"],
[-296.57999,-22.5515,16.02,19.979,13.73798,23.769,0.0,"R"],
[-290.57999,17.625,7.987,10.443,0.36603,56.584,0.0,"R"],
[-290.367,-68.651,3.05,17.998,0.78198,5.037,0.0,"R"],
[-289.52802,-21.561,8.032,19.947,1.16302,15.949,0.0,"R"],
[-288.879,-21.561,9.095,18.289,0.20502,13.113,0.0,"R"],
[-198.577,-62.543,7.662,21.333,22.852,1.265,0.0,"R"],
[-207.2935,164.286,3.929,4.138,6.745,67.79199,0.0,"B"],
[-193.96049,135.12,3.922,4.143,19.92099,9.45999,0.0,"B"],
[-193.96049,192.49651,3.922,4.143,19.92099,11.371,0.0,"B"],
[-150.25999,164.286,7.876,8.102,7.69101,67.80899,0.0,"B"],
[-143.27,142.83,7.97,8.16,6.70001,22.121,0.0,"B"],
[-202.36467,139.85001,10.098,10.88198,0.62253,0.1,0.0,"B"],
[-202.36467,186.811,10.098,10.88198,0.62253,0.1,0.0,"B"],
[-201.74214,139.85001,10.098,10.98169,0.62253,0.1,0.0,"B"],
[-201.74214,186.811,10.098,10.98169,0.62253,0.1,0.0,"B"],
[-201.11961,139.85001,10.098,11.07342,0.62253,0.1,0.0,"B"],
[-201.11961,186.811,10.098,11.07342,0.62253,0.1,0.0,"B"],
[-200.49708,139.85001,10.098,11.15717,0.62254,0.1,0.0,"B"],
[-200.49708,186.811,10.098,11.15717,0.62254,0.1,0.0,"B"],
[-199.87454,139.85001,10.098,11.23295,0.62253,0.1,0.0,"B"],
[-199.87454,186.811,10.098,11.23295,0.62253,0.1,0.0,"B"],
[-199.25201,139.85001,10.098,11.30075,0.62253,0.1,0.0,"B"],
[-199.25201,186.811,10.098,11.30075,0.62253,0.1,0.0,"B"],
[-198.62949,139.85001,10.098,11.36057,0.62253,0.1,0.0,"B"],
[-198.62949,186.811,10.098,11.36057,0.62253,0.1,0.0,"B"],
[-198.00696,139.85001,10.098,11.41242,0.62253,0.1,0.0,"B"],
[-198.00696,186.811,10.098,11.41242,0.62253,0.1,0.0,"B"],
[-197.38442,139.85001,10.098,11.45629,0.62254,0.1,0.0,"B"],
[-197.38442,186.811,10.098,11.45629,0.62254,0.1,0.0,"B"],
[-196.76189,139.85001,10.098,11.49219,0.62253,0.1,0.0,"B"],
[-196.76189,186.811,10.098,11.49219,0.62253,0.1,0.0,"B"],
[-196.13936,139.85001,10.098,11.52011,0.62253,0.1,0.0,"B"],
[-196.13936,186.811,10.098,11.52011,0.62253,0.1,0.0,"B"],
[-195.51683,139.85001,10.098,11.54005,0.62253,0.1,0.0,"B"],
[-195.51683,186.811,10.098,11.54005,0.62253,0.1,0.0,"B"],
[-194.8943,139.85001,10.098,11.55201,0.62253,0.1,0.0,"B"],
[-194.8943,186.811,10.098,11.55201,0.62253,0.1,0.0,"B"],
[-194.27177,139.85001,10.098,11.556,0.62254,0.1,0.0,"B"],
[-194.27177,186.811,10.098,11.556,0.62254,0.1,0.0,"B"],
[-193.64923,139.85001,10.098,11.556,0.62253,0.1,0.0,"B"],
[-193.64923,186.811,10.098,11.556,0.62253,0.1,0.0,"B"],
[-193.0267,139.85001,10.098,11.55201,0.62253,0.1,0.0,"B"],
[-193.0267,186.811,10.098,11.55201,0.62253,0.1,0.0,"B"],
[-192.40417,139.85001,10.098,11.54005,0.62253,0.1,0.0,"B"],
[-192.40417,186.811,10.098,11.54005,0.62253,0.1,0.0,"B"],
[-191.78164,139.85001,10.098,11.52011,0.62254,0.1,0.0,"B"],
[-191.78164,186.811,10.098,11.52011,0.62254,0.1,0.0,"B"],
[-191.1591,139.85001,10.098,11.49219,0.62253,0.1,0.0,"B"],
[-191.1591,186.811,10.098,11.49219,0.62253,0.1,0.0,"B"],
[-190.53658,139.85001,10.098,11.45629,0.62253,0.1,0.0,"B"],
[-190.53658,186.811,10.098,11.45629,0.62253,0.1,0.0,"B"],
[-189.91405,139.85001,10.098,11.41242,0.62253,0.1,0.0,"B"],
[-189.91405,186.811,10.098,11.41242,0.62253,0.1,0.0,"B"],
[-189.29152,139.85001,10.098,11.36057,0.62253,0.1,0.0,"B"],
[-189.29152,186.811,10.098,11.36057,0.62253,0.1,0.0,"B"],
[-188.66898,139.85001,10.098,11.30075,0.62254,0.1,0.0,"B"],
[-188.66898,186.811,10.098,11.30075,0.62254,0.1,0.0,"B"],
[-188.04645,139.85001,10.098,11.23295,0.62253,0.1,0.0,"B"],
[-188.04645,186.811,10.098,11.23295,0.62253,0.1,0.0,"B"],
[-187.42392,139.85001,10.098,11.15717,0.62253,0.1,0.0,"B"],
[-187.42392,186.811,10.098,11.15717,0.62253,0.1,0.0,"B"],
[-186.80139,139.85001,10.098,11.07342,0.62253,0.1,0.0,"B"],
[-186.80139,186.811,10.098,11.07342,0.62253,0.1,0.0,"B"],
[-186.17886,139.85001,10.098,10.98169,0.62253,0.1,0.0,"B"],
[-186.17886,186.811,10.098,10.98169,0.62253,0.1,0.0,"B"],
[-185.55633,139.85001,10.098,10.88198,0.62254,0.1,0.0,"B"],
[-185.55633,186.811,10.098,10.88198,0.62254,0.1,0.0,"B"],
[-182.59375,126.343,13.239,14.19795,0.9375,0.1,0.0,"B"],
[-182.59375,198.18201,13.239,14.19795,0.9375,0.1,0.0,"B"],
[-181.65625,126.343,13.239,14.43283,0.9375,0.1,0.0,"B"],
[-181.65625,198.18201,13.239,14.43283,0.9375,0.1,0.0,"B"],
[-180.71875,126.343,13.239,14.65031,0.9375,0.1,0.0,"B"],
[-180.71875,198.18201,13.239,14.65031,0.9375,0.1,0.0,"B"],
[-179.78125,126.343,13.239,14.85039,0.9375,0.1,0.0,"B"],
[-179.78125,198.18201,13.239,14.85039,0.9375,0.1,0.0,"B"],
[-178.84375,126.343,13.239,15.03308,0.9375,0.1,0.0,"B"],
[-178.84375,198.18201,13.239,15.03308,0.9375,0.1,0.0,"B"],
[-177.90625,126.343,13.239,15.19836,0.9375,0.1,0.0,"B"],
[-177.90625,198.18201,13.239,15.19836,0.9375,0.1,0.0,"B"],
[-176.96875,126.343,13.239,15.34625,0.9375,0.1,0.0,"B"],
[-176.96875,198.18201,13.239,15.34625,0.9375,0.1,0.0,"B"],
[-176.03125,126.343,13.239,15.47674,0.9375,0.1,0.0,"B"],
[-176.03125,198.18201,13.239,15.47674,0.9375,0.1,0.0,"B"],
[-175.09375,126.343,13.239,15.58983,0.9375,0.1,0.0,"B"],
[-175.09375,198.18201,13.239,15.58983,0.9375,0.1,0.0,"B"],
[-174.15625,126.343,13.239,15.68552,0.9375,0.1,0.0,"B"],
[-174.15625,198.18201,13.239,15.68552,0.9375,0.1,0.0,"B"],
[-173.21875,126.343,13.239,15.76381,0.9375,0.1,0.0,"B"],
[-173.21875,198.18201,13.239,15.76381,0.9375,0.1,0.0,"B"],
[-172.28125,126.343,13.239,15.82471,0.9375,0.1,0.0,"B"],
[-172.28125,198.18201,13.239,15.82471,0.9375,0.1,0.0,"B"],
[-171.34375,126.343,13.239,15.8682,0.9375,0.1,0.0,"B"],
[-171.34375,198.18201,13.239,15.8682,0.9375,0.1,0.0,"B"],
[-170.40625,126.343,13.239,15.8943,0.9375,0.1,0.0,"B"],
[-170.40625,198.18201,13.239,15.8943,0.9375,0.1,0.0,"B"],
[-169.46875,126.343,13.239,15.903,0.9375,0.1,0.0,"B"],
[-169.46875,198.18201,13.239,15.903,0.9375,0.1,0.0,"B"],
[-168.53125,126.343,13.239,15.903,0.9375,0.1,0.0,"B"],
[-168.53125,198.18201,13.239,15.903,0.9375,0.1,0.0,"B"],
[-167.59375,126.343,13.239,15.8943,0.9375,0.1,0.0,"B"],
[-167.59375,198.18201,13.239,15.8943,0.9375,0.1,0.0,"B"],
[-166.65625,126.343,13.239,15.8682,0.9375,0.1,0.0,"B"],
[-166.65625,198.18201,13.239,15.8682,0.9375,0.1,0.0,"B"],
[-165.71875,126.343,13.239,15.82471,0.9375,0.1,0.0,"B"],
[-165.71875,198.18201,13.239,15.82471,0.9375,0.1,0.0,"B"],
[-164.78125,126.343,13.239,15.76381,0.9375,0.1,0.0,"B"],
[-164.78125,198.18201,13.239,15.76381,0.9375,0.1,0.0,"B"],
[-163.84375,126.343,13.239,15.68552,0.9375,0.1,0.0,"B"],
[-163.84375,198.18201,13.239,15.68552,0.9375,0.1,0.0,"B"],
[-162.90625,126.343,13.239,15.58983,0.9375,0.1,0.0,"B"],
[-162.90625,198.18201,13.239,15.58983,0.9375,0.1,0.0,"B"],
[-161.96875,126.343,13.239,15.47674,0.9375,0.1,0.0,"B"],
[-161.96875,198.18201,13.239,15.47674,0.9375,0.1,0.0,"B"],
[-161.03125,126.343,13.239,15.34625,0.9375,0.1,0.0,"B"],
[-161.03125,198.18201,13.239,15.34625,0.9375,0.1,0.0,"B"],
[-160.09375,126.343,13.239,15.19836,0.9375,0.1,0.0,"B"],
[-160.09375,198.18201,13.239,15.19836,0.9375,0.1,0.0,"B"],
[-159.15625,126.343,13.239,15.03308,0.9375,0.1,0.0,"B"],
[-159.15625,198.18201,13.239,15.03308,0.9375,0.1,0.0,"B"],
[-158.21875,126.343,13.239,14.85039,0.9375,0.1,0.0,"B"],
[-158.21875,198.18201,13.239,14.85039,0.9375,0.1,0.0,"B"],
[-157.28125,126.343,13.239,14.65031,0.9375,0.1,0.0,"B"],
[-157.28125,198.18201,13.239,14.65031,0.9375,0.1,0.0,"B"],
[-156.34375,126.343,13.239,14.43283,0.9375,0.1,0.0,"B"],
[-156.34375,198.18201,13.239,14.43283,0.9375,0.1,0.0,"B"],
[-155.40625,126.343,13.239,14.19795,0.9375,0.1,0.0,"B"],
[-155.40625,198.18201,13.239,14.19795,0.9375,0.1,0.0,"B"],
[-203.60973,163.33051,10.475,10.77864,0.62254,47.991,0.0,"B"],
[-202.9872,163.33051,10.59864,10.8943,0.62253,47.991,0.0,"B"],
[-202.36467,163.33051,10.7143,11.00198,0.62253,47.991,0.0,"B"],
[-201.74214,163.33051,10.82198,11.10169,0.62253,47.991,0.0,"B"],
[-201.11961,163.33051,10.92169,11.19342,0.62253,47.991,0.0,"B"],
[-200.49708,163.33051,11.01342,11.27717,0.62254,47.991,0.0,"B"],
[-199.87454,163.33051,11.09717,11.35295,0.62253,47.991,0.0,"B"],
[-199.25201,163.33051,11.17295,11.42075,0.62253,47.991,0.0,"B"],
[-198.62949,163.33051,11.24075,11.48057,0.62253,47.991,0.0,"B"],
[-198.00696,163.33051,11.30057,11.53242,0.62253,47.991,0.0,"B"],
[-197.38442,163.33051,11.35242,11.57629,0.62254,47.991,0.0,"B"],
[-196.76189,163.33051,11.39629,11.61219,0.62253,47.991,0.0,"B"],
[-196.13936,163.33051,11.43219,11.64011,0.62253,47.991,0.0,"B"],
[-195.51683,163.33051,11.46011,11.66005,0.62253,47.991,0.0,"B"],
[-194.8943,163.33051,11.48005,11.67201,0.62253,47.991,0.0,"B"],
[-194.27177,163.33051,11.49201,11.676,0.62254,47.991,0.0,"B"],
[-193.64923,163.33051,11.49201,11.676,0.62253,47.991,0.0,"B"],
[-193.0267,163.33051,11.48005,11.67201,0.62253,47.991,0.0,"B"],
[-192.40417,163.33051,11.46011,11.66005,0.62253,47.991,0.0,"B"],
[-191.78164,163.33051,11.43219,11.64011,0.62254,47.991,0.0,"B"],
[-191.1591,163.33051,11.39629,11.61219,0.62253,47.991,0.0,"B"],
[-190.53658,163.33051,11.35242,11.57629,0.62253,47.991,0.0,"B"],
[-189.91405,163.33051,11.30057,11.53242,0.62253,47.991,0.0,"B"],
[-189.29152,163.33051,11.24075,11.48057,0.62253,47.991,0.0,"B"],
[-188.66898,163.33051,11.17295,11.42075,0.62254,47.991,0.0,"B"],
[-188.04645,163.33051,11.09717,11.35295,0.62253,47.991,0.0,"B"],
[-187.42392,163.33051,11.01342,11.27717,0.62253,47.991,0.0,"B"],
[-186.80139,163.33051,10.92169,11.19342,0.62253,47.991,0.0,"B"],
[-186.17886,163.33051,10.82198,11.10169,0.62253,47.991,0.0,"B"],
[-185.55633,163.33051,10.7143,11.00198,0.62254,47.991,0.0,"B"],
[-184.93379,163.33051,10.59864,10.8943,0.62253,47.991,0.0,"B"],
[-184.31126,163.33051,10.475,10.77864,0.62253,47.991,0.0,"B"],
[-183.53125,162.2625,13.616,14.06568,0.9375,72.869,0.0,"B"],
[-182.59375,162.2625,13.88568,14.31795,0.9375,72.869,0.0,"B"],
[-181.65625,162.2625,14.13795,14.55283,0.9375,72.869,0.0,"B"],
[-180.71875,162.2625,14.37283,14.77031,0.9375,72.869,0.0,"B"],
[-179.78125,162.2625,14.59031,14.97039,0.9375,72.869,0.0,"B"],
[-178.84375,162.2625,14.79039,15.15308,0.9375,72.869,0.0,"B"],
[-177.90625,162.2625,14.97308,15.31836,0.9375,72.869,0.0,"B"],
[-176.96875,162.2625,15.13836,15.46625,0.9375,72.869,0.0,"B"],
[-176.03125,162.2625,15.28625,15.59674,0.9375,72.869,0.0,"B"],
[-175.09375,162.2625,15.41674,15.70983,0.9375,72.869,0.0,"B"],
[-174.15625,162.2625,15.52983,15.80552,0.9375,72.869,0.0,"B"],
[-173.21875,162.2625,15.62552,15.88381,0.9375,72.869,0.0,"B"],
[-172.28125,162.2625,15.70381,15.94471,0.9375,72.869,0.0,"B"],
[-171.34375,162.2625,15.76471,15.9882,0.9375,72.869,0.0,"B"],
[-170.40625,162.2625,15.8082,16.0143,0.9375,72.869,0.0,"B"],
[-169.46875,162.2625,15.8343,16.023,0.9375,72.869,0.0,"B"],
[-168.53125,162.2625,15.8343,16.023,0.9375,72.869,0.0,"B"],
[-167.59375,162.2625,15.8082,16.0143,0.9375,72.869,0.0,"B"],
[-166.65625,162.2625,15.76471,15.9882,0.9375,72.869,0.0,"B"],
[-165.71875,162.2625,15.70381,15.94471,0.9375,72.869,0.0,"B"],
[-164.78125,162.2625,15.62552,15.88381,0.9375,72.869,0.0,"B"],
[-163.84375,162.2625,15.52983,15.80552,0.9375,72.869,0.0,"B"],
[-162.90625,162.2625,15.41674,15.70983,0.9375,72.869,0.0,"B"],
[-161.96875,162.2625,15.28625,15.59674,0.9375,72.869,0.0,"B"],
[-161.03125,162.2625,15.13836,15.46625,0.9375,72.869,0.0,"B"],
[-160.09375,162.2625,14.97308,15.31836,0.9375,72.869,0.0,"B"],
[-159.15625,162.2625,14.79039,15.15308,0.9375,72.869,0.0,"B"],
[-158.21875,162.2625,14.59031,14.97039,0.9375,72.869,0.0,"B"],
[-157.28125,162.2625,14.37283,14.77031,0.9375,72.869,0.0,"B"],
[-156.34375,162.2625,14.13795,14.55283,0.9375,72.869,0.0,"B"],
[-155.40625,162.2625,13.88568,14.31795,0.9375,72.869,0.0,"B"],
[-154.46875,162.2625,13.616,14.06568,0.9375,72.869,0.0,"B"],
[-204.215,163.33051,4.14,5.841,0.11301,46.961,0.0,"B"],
[-204.215,163.33051,6.717,10.339,0.11301,46.961,0.0,"B"],
[-204.11501,163.33051,4.14,10.448,0.09799,46.961,0.0,"B"],
[-203.92101,145.02499,3.33,8.1,2.526,0.23999,-1.5708,"B"],
[-203.92101,181.834,3.33,8.1,2.526,0.23999,-1.5708,"B"],
[-203.757,163.33051,6.635,10.197,0.09299,46.961,0.0,"B"],
[-193.96049,139.67599,4.14,10.448,19.92099,0.07101,0.0,"B"],
[-193.96049,186.985,4.14,10.448,19.92099,0.07101,0.0,"B"],
[-184.164,163.33051,6.635,10.197,0.09299,46.961,0.0,"B"],
[-184.0,140.6225,3.33,8.1,2.526,0.23999,-1.5708,"B"],
[-184.0,184.834,3.33,8.1,2.526,0.23999,-1.5708,"B"],
[-183.789,133.6255,3.05,8.094,0.189,4.69299,0.0,"B"],
[-183.789,160.504,3.05,8.094,0.189,11.06,0.0,"B"],
[-183.789,194.24651,3.05,8.094,0.189,5.22299,0.0,"B"],
[-154.211,133.6255,3.05,8.094,0.189,4.69299,0.0,"B"],
[-154.211,160.504,3.05,8.094,0.189,11.06,0.0,"B"],
[-154.211,194.24651,3.05,8.094,0.189,5.22299,0.0,"B"],
[-154.0,142.64301,3.33,8.1,2.862,0.23999,-1.5708,"B"],
[-154.0,182.27299,3.33,8.1,2.862,0.23999,-1.5708,"B"],
[-256.056,188.524,3.876,4.114,13.01599,18.48401,0.0,"F"],
[-255.978,155.858,3.92,4.144,23.276,46.84799,0.0,"F"],
[178.1905,254.137,8.195,8.456,12.549,0.262,-1.5708,"K"],
[178.192,254.137,8.007,8.29,12.316,0.448,-1.5708,"K"],
[179.088,254.137,14.141,14.402,10.754,0.262,-1.5708,"K"],
[179.12,254.137,14.043,14.326,10.46,0.321,-1.5708,"K"],
[181.149,254.137,8.685,8.842,6.852,13.254,0.0,"K"],
[184.35,225.619,8.61639,8.81339,6.57246,1.4525,0.0,"K"],
[184.35,225.619,9.12503,9.32203,8.06602,2.16647,0.0,"K"],
[184.35,247.9775,8.195,8.456,12.549,0.262,0.0,"K"],
[184.35,247.979,8.007,8.29,12.316,0.448,0.0,"K"],
[184.35,248.875,14.141,14.402,10.754,0.262,0.0,"K"],
[184.35,248.907,14.043,14.326,10.46,0.321,0.0,"K"],
[184.35,254.137,14.789,15.073,10.474,10.474,0.0,"K"],
[184.35,259.367,14.043,14.326,10.46,0.321,0.0,"K"],
[184.35,259.399,14.141,14.402,10.754,0.262,0.0,"K"],
[184.35,260.295,8.007,8.29,12.316,0.448,0.0,"K"],
[184.35,260.2965,8.195,8.456,12.549,0.262,0.0,"K"],
[186.263,249.43,8.685,8.842,3.376,3.84,0.0,"K"],
[186.263,259.2515,8.685,8.842,3.376,3.025,0.0,"K"],
[189.464,254.137,8.685,8.842,3.026,13.254,0.0,"K"],
[189.58,254.137,14.043,14.326,10.46,0.321,-1.5708,"K"],
[189.612,254.137,14.141,14.402,10.754,0.262,-1.5708,"K"],
[190.508,254.137,8.007,8.29,12.316,0.448,-1.5708,"K"],
[190.5095,254.137,8.195,8.456,12.549,0.262,-1.5708,"K"],
[176.20746,254.13699,8.945,9.716,16.855,0.56993,-1.5708,"K"],
[176.77739,254.13699,9.04083,9.60596,15.71514,0.56993,-1.5708,"K"],
[177.34732,254.13699,9.16614,9.63969,14.57529,0.56993,-1.5708,"K"],
[177.56957,254.13699,14.851,15.848,14.086,0.52514,-1.5708,"K"],
[177.91725,254.13699,9.32094,9.764,13.43543,0.56993,-1.5708,"K"],
[178.09471,254.13699,14.93673,15.64418,13.03571,0.52514,-1.5708,"K"],
[178.48718,254.13699,9.50523,9.94697,12.29557,0.56993,-1.5708,"K"],
[178.61986,254.13699,15.04883,15.54881,11.98543,0.52514,-1.5708,"K"],
[179.05711,254.13699,9.719,10.17888,11.15571,0.56993,-1.5708,"K"],
[179.10579,225.57625,7.81911,8.43489,3.15813,0.08549,0.0,"K"],
[179.10579,225.66175,7.81911,8.43489,3.15813,0.08549,0.0,"K"],
[179.145,254.13699,15.18731,15.62872,10.93514,0.52514,-1.5708,"K"],
[179.178,224.15418,6.857,7.551,5.302,0.22536,0.0,"K"],
[179.178,224.37954,6.92861,7.44526,4.985,0.22536,0.0,"K"],
[179.178,224.60489,7.02226,7.44231,4.668,0.22536,0.0,"K"],
[179.178,224.83025,7.13794,7.52836,4.351,0.22536,0.0,"K"],
[179.178,225.05561,7.27565,7.66157,4.034,0.22536,0.0,"K"],
[179.178,225.28096,7.4354,7.83358,3.717,0.22536,0.0,"K"],
[179.178,225.50632,7.61718,8.036,3.4,0.22536,0.0,"K"],
[179.178,225.73168,7.61718,8.036,3.4,0.22536,-0.0,"K"],
[179.178,225.95704,7.4354,7.83358,3.717,0.22536,-0.0,"K"],
[179.178,226.18239,7.27565,7.66157,4.034,0.22536,-0.0,"K"],
[179.178,226.40775,7.13794,7.52836,4.351,0.22536,-0.0,"K"],
[179.178,226.63311,7.02226,7.44231,4.668,0.22536,-0.0,"K"],
[179.178,226.85846,6.92861,7.44526,4.985,0.22536,-0.0,"K"],
[179.178,227.08382,6.857,7.551,5.302,0.22536,-0.0,"K"],
[179.25484,225.619,7.82543,8.42857,3.139,0.09098,0.0,"K"],
[179.62704,254.137,9.96226,10.45,10.01586,0.56993,-1.5708,"K"],
[179.67014,254.137,15.35217,15.77664,9.88486,0.52514,-1.5708,"K"],
[179.92446,225.619,9.206,10.0,4.106,0.26993,-1.5708,"K"],
[180.19439,225.619,9.2895,9.86912,3.51943,0.26993,-1.5708,"K"],
[180.19529,254.137,15.5434,15.97829,8.83457,0.52514,-1.5708,"K"],
[180.46432,225.619,9.39869,9.8566,2.93286,0.26993,-1.5708,"K"],
[180.72043,254.137,15.76101,16.22,7.78429,0.52514,-1.5708,"K"],
[180.73425,225.619,9.53357,9.95471,2.34629,0.26993,-1.5708,"K"],
[184.35,223.71264,9.206,10.0,9.121,0.29329,0.0,"K"],
[184.35,224.00593,9.2895,9.86912,8.58114,0.29329,0.0,"K"],
[184.35,224.29921,9.39869,9.8566,8.04129,0.29329,0.0,"K"],
[184.35,224.5925,9.53357,9.95471,7.50143,0.29329,0.0,"K"],
[184.35,224.88579,9.69414,10.1089,6.96157,0.29329,0.0,"K"],
[184.35,225.17907,9.8804,10.30904,6.42171,0.29329,0.0,"K"],
[184.35,225.47236,10.09235,10.545,5.88186,0.29329,0.0,"K"],
[184.35,225.76564,10.09235,10.545,5.88186,0.29329,-0.0,"K"],
[184.35,226.05893,9.8804,10.30904,6.42171,0.29329,-0.0,"K"],
[184.35,226.35221,9.69414,10.1089,6.96157,0.29329,-0.0,"K"],
[184.35,226.6455,9.53357,9.95471,7.50143,0.29329,-0.0,"K"],
[184.35,226.93879,9.39869,9.8566,8.04129,0.29329,-0.0,"K"],
[184.35,227.23207,9.2895,9.86912,8.58114,0.29329,-0.0,"K"],
[184.35,245.99446,8.945,9.716,16.855,0.56993,0.0,"K"],
[184.35,246.56439,9.04083,9.60596,15.71514,0.56993,0.0,"K"],
[184.35,247.13432,9.16614,9.63969,14.57529,0.56993,0.0,"K"],
[184.35,247.35657,14.851,15.848,14.086,0.52514,0.0,"K"],
[184.35,247.70425,9.32094,9.764,13.43543,0.56993,0.0,"K"],
[184.35,247.88171,14.93673,15.64418,13.03571,0.52514,0.0,"K"],
[184.35,248.27418,9.50523,9.94697,12.29557,0.56993,0.0,"K"],
[184.35,248.40686,15.04883,15.54881,11.98543,0.52514,0.0,"K"],
[184.35,248.84411,9.719,10.17888,11.15571,0.56993,0.0,"K"],
[184.35,248.932,15.18731,15.62872,10.93514,0.52514,0.0,"K"],
[184.35,249.41404,9.96226,10.45,10.01586,0.56993,0.0,"K"],
[184.35,249.45714,15.35217,15.77664,9.88486,0.52514,0.0,"K"],
[184.35,249.98229,15.5434,15.97829,8.83457,0.52514,0.0,"K"],
[184.35,250.50743,15.76101,16.22,7.78429,0.52514,0.0,"K"],
[184.35,250.93169,15.968,16.50532,6.838,0.42737,0.0,"K"],
[184.35,251.35906,16.29032,16.8688,6.838,0.42738,0.0,"K"],
[184.35,251.78644,16.6538,17.27344,6.838,0.42738,0.0,"K"],
[184.35,252.21381,17.05844,17.71924,6.838,0.42737,0.0,"K"],
[184.35,252.64119,17.50424,18.20619,6.838,0.42737,0.0,"K"],
[184.35,253.06856,17.99119,18.7343,6.838,0.42738,0.0,"K"],
[184.35,253.49594,18.5193,19.30357,6.838,0.42737,0.0,"K"],
[184.35,253.92331,19.08857,19.914,6.838,0.42737,0.0,"K"],
[184.35,254.35069,19.08857,19.914,6.838,0.42737,-0.0,"K"],
[184.35,254.77806,18.5193,19.30357,6.838,0.42737,-0.0,"K"],
[184.35,255.20544,17.99119,18.7343,6.838,0.42738,-0.0,"K"],
[184.35,255.63281,17.50424,18.20619,6.838,0.42737,-0.0,"K"],
[184.35001,227.52536,9.206,10.0,9.121,0.29329,-0.0,"K"],
[184.35001,256.06019,17.05844,17.71924,6.838,0.42737,-0.0,"K"],
[184.35001,256.48756,16.6538,17.27344,6.838,0.42738,-0.0,"K"],
[184.35001,256.91494,16.29032,16.8688,6.838,0.42738,-0.0,"K"],
[184.35001,257.34231,15.968,16.50532,6.838,0.42737,-0.0,"K"],
[184.35001,257.76657,15.76101,16.22,7.78429,0.52514,-0.0,"K"],
[184.35001,258.29171,15.5434,15.97829,8.83457,0.52514,-0.0,"K"],
[184.35001,258.81686,15.35217,15.77664,9.88486,0.52514,-0.0,"K"],
[184.35001,258.85996,9.96226,10.45,10.01586,0.56993,-0.0,"K"],
[184.35001,259.342,15.18731,15.62872,10.93514,0.52514,-0.0,"K"],
[184.35001,259.42989,9.719,10.17888,11.15571,0.56993,-0.0,"K"],
[184.35002,259.86714,15.04883,15.54881,11.98543,0.52514,-0.0,"K"],
[184.35002,259.99982,9.50523,9.94697,12.29557,0.56993,-0.0,"K"],
[184.35002,260.39229,14.93673,15.64418,13.03571,0.52514,-0.0,"K"],
[184.35002,260.56975,9.32094,9.764,13.43543,0.56993,-0.0,"K"],
[184.35002,260.91743,14.851,15.848,14.086,0.52514,-0.0,"K"],
[184.35002,261.13968,9.16614,9.63969,14.57529,0.56993,-0.0,"K"],
[184.35002,261.70961,9.04083,9.60596,15.71514,0.56993,-0.0,"K"],
[184.35002,262.27954,8.945,9.716,16.855,0.56993,-0.0,"K"],
[187.96575,225.61901,9.53357,9.95471,2.34629,0.26993,-1.57079,"K"],
[187.97957,254.13701,15.76101,16.22,7.78429,0.52514,-1.57079,"K"],
[188.23568,225.61901,9.39869,9.8566,2.93286,0.26993,-1.57079,"K"],
[188.50471,254.13702,15.5434,15.97829,8.83457,0.52514,-1.57079,"K"],
[188.50561,225.61902,9.2895,9.86912,3.51943,0.26993,-1.57079,"K"],
[188.77554,225.61902,9.206,10.0,4.106,0.26993,-1.57079,"K"],
[189.02986,254.13702,15.35217,15.77664,9.88486,0.52514,-1.57079,"K"],
[189.07296,254.13702,9.96226,10.45,10.01586,0.56993,-1.57079,"K"],
[189.44979,225.57625,7.81911,8.43489,3.15813,0.08549,0.0,"K"],
[189.44979,225.66175,7.81911,8.43489,3.15813,0.08549,0.0,"K"],
[189.522,224.15418,6.857,7.551,5.302,0.22536,0.0,"K"],
[189.522,224.37954,6.92861,7.44526,4.985,0.22536,0.0,"K"],
[189.522,224.60489,7.02226,7.44231,4.668,0.22536,0.0,"K"],
[189.522,224.83025,7.13794,7.52836,4.351,0.22536,0.0,"K"],
[189.522,225.05561,7.27565,7.66157,4.034,0.22536,0.0,"K"],
[189.522,225.28096,7.4354,7.83358,3.717,0.22536,0.0,"K"],
[189.522,225.50632,7.61718,8.036,3.4,0.22536,0.0,"K"],
[189.522,225.73168,7.61718,8.036,3.4,0.22536,-0.0,"K"],
[189.522,225.95704,7.4354,7.83358,3.717,0.22536,-0.0,"K"],
[189.522,226.18239,7.27565,7.66157,4.034,0.22536,-0.0,"K"],
[189.522,226.40775,7.13794,7.52836,4.351,0.22536,-0.0,"K"],
[189.522,226.63311,7.02226,7.44231,4.668,0.22536,-0.0,"K"],
[189.522,226.85846,6.92861,7.44526,4.985,0.22536,-0.0,"K"],
[189.522,227.08382,6.857,7.551,5.302,0.22536,-0.0,"K"],
[189.555,254.13702,15.18731,15.62872,10.93514,0.52514,-1.57079,"K"],
[189.59884,225.619,7.82543,8.42857,3.139,0.09098,0.0,"K"],
[189.64289,254.13702,9.719,10.17888,11.15571,0.56993,-1.57079,"K"],
[190.08014,254.13702,15.04883,15.54881,11.98543,0.52514,-1.57079,"K"],
[190.21282,254.13702,9.50523,9.94697,12.29557,0.56993,-1.57079,"K"],
[190.60529,254.13702,14.93673,15.64418,13.03571,0.52514,-1.57079,"K"],
[190.78275,254.13702,9.32094,9.764,13.43543,0.56993,-1.57079,"K"],
[191.13043,254.13702,14.851,15.848,14.086,0.52514,-1.57079,"K"],
[191.35268,254.13703,9.16614,9.63969,14.57529,0.56993,-1.57079,"K"],
[191.92261,254.13703,9.04083,9.60596,15.71514,0.56993,-1.57079,"K"],
[192.49254,254.13703,8.945,9.716,16.855,0.56993,-1.57079,"K"],
[157.18,228.63547,6.56,7.1342,32.053,0.98594,0.0,"KW"],
[157.18,229.62141,6.56,7.60813,32.053,0.98594,0.0,"KW"],
[157.18,230.60734,6.56,8.15879,32.053,0.98594,0.0,"KW"],
[157.18,231.59328,6.56,8.78618,32.053,0.98594,0.0,"KW"],
[157.18,232.57922,6.56,9.49029,32.053,0.98594,0.0,"KW"],
[157.18,233.56516,6.56,10.27113,32.053,0.98594,0.0,"KW"],
[157.18,234.55109,6.56,11.1287,32.053,0.98594,0.0,"KW"],
[157.18,235.53703,6.56,12.063,32.053,0.98594,0.0,"KW"],
[157.18,236.52297,6.56,12.063,32.053,0.98594,-0.0,"KW"],
[157.18,237.50891,6.56,11.1287,32.053,0.98594,-0.0,"KW"],
[157.18001,238.49484,6.56,10.27113,32.053,0.98594,-0.0,"KW"],
[157.18001,239.48078,6.56,9.49029,32.053,0.98594,-0.0,"KW"],
[157.18001,240.46672,6.56,8.78618,32.053,0.98594,-0.0,"KW"],
[157.18001,241.45266,6.56,8.15879,32.053,0.98594,-0.0,"KW"],
[157.18002,242.43859,6.56,7.60813,32.053,0.98594,-0.0,"KW"],
[157.18002,243.42453,6.56,7.1342,32.053,0.98594,-0.0,"KW"],
[157.18,236.03,5.875,6.595,31.26,13.73,0.0,"KW"],
[172.7825,236.03,4.59,6.536,2.537,0.257,-1.5708,"KW"],
[195.47306,224.08003,6.56,7.1342,36.849,0.97613,1.57079,"KE"],
[196.44919,224.08002,6.56,7.60813,36.849,0.97612,1.57079,"KE"],
[197.42531,224.08002,6.56,8.15879,36.849,0.97613,1.57079,"KE"],
[198.40144,224.08002,6.56,8.78618,36.849,0.97612,1.57079,"KE"],
[199.37756,224.08001,6.56,9.49029,36.849,0.97613,1.57079,"KE"],
[200.35369,224.08001,6.56,10.27113,36.849,0.97613,1.57079,"KE"],
[201.32981,224.08001,6.56,11.1287,36.849,0.97613,1.57079,"KE"],
[202.30594,224.08,6.56,12.063,36.849,0.97613,1.57079,"KE"],
[203.28206,224.08,6.56,12.063,36.849,0.97613,-1.57079,"KE"],
[204.25819,224.08001,6.56,11.1287,36.849,0.97613,-1.57079,"KE"],
[205.23431,224.08001,6.56,10.27113,36.849,0.97613,-1.57079,"KE"],
[206.21044,224.08001,6.56,9.49029,36.849,0.97613,-1.57079,"KE"],
[207.18656,224.08002,6.56,8.78618,36.849,0.97612,-1.57079,"KE"],
[208.16269,224.08002,6.56,8.15879,36.849,0.97613,-1.57079,"KE"],
[209.13881,224.08002,6.56,7.60813,36.849,0.97612,-1.57079,"KE"],
[210.11494,224.08003,6.56,7.1342,36.849,0.97613,-1.57079,"KE"],
[202.794,224.08,5.875,6.595,36.056,13.573,1.57079,"KE"],
[292.565,108.329,4.294,4.351,8.28802,10.42101,0.0,"E"],
[292.57999,108.32,4.315,4.791,3.71399,6.761,0.0,"E"],
[292.57999,108.32,4.69,4.814,3.90698,6.97701,0.0,"E"],
[292.58099,108.312,4.146,4.307,8.79901,10.772,0.0,"E"],
[292.58401,108.29,3.346,4.168,8.66699,10.634,0.0,"E"],
[292.642,109.988,6.959,7.198,0.78699,13.58701,0.0,"E"],
[292.66299,109.989,6.393,7.138,0.69501,13.437,0.0,"E"],
[297.73001,147.144,4.873,4.98,1.24402,18.638,0.0,"E"],
[297.13199,99.983,3.05,15.748,2.66602,0.22,0.0,"E"],
[297.151,102.687,3.05,15.731,2.66699,0.20799,0.0,"E"],
[298.36899,101.35,3.05,15.725,0.08698,2.55701,0.0,"E"],
[-72.0,218.0,9.262,9.488,24.31,14.874,0.17453,"H"],
[161.56204,-12.87236,3.956,4.441,11.646,17.36,0.43633,"U"],
[178.77897,-3.77155,3.975,4.191,29.33,12.107,0.43633,"U"]
];

;
/* 行走、碰撞、踏步和可动件只读同一场景清单。浏览器和离线验收共用。 */
(function(scope){
'use strict'
const tau=2*Math.PI, pi=Math.PI, {sin,cos,hypot,abs,max,min,floor,atan2}=Math
const clamp=(x,l,h)=>max(l,min(h,x)), smooth=x=>x*x*(3-2*x), wrap=a=>a-tau*floor((a+pi)/tau)
const pad=0.222, height=1.63, head=1.775, slab=.227
class Grid{
 constructor(cell=6){ this.q=cell;this.g=new Map();this.empty=[] }
 add(x,y,w,d,a,value){
  const c=abs(cos(a)),s=abs(sin(a)),wx=(w*c+d*s)/2,wy=(w*s+d*c)/2
  for(let j=floor((y-wy)/this.q);j<=floor((y+wy)/this.q);j++)
   for(let i=floor((x-wx)/this.q);i<=floor((x+wx)/this.q);i++){
    const k=i+j*8192
    if(!this.g.has(k))this.g.set(k,[])
    this.g.get(k).push(value)
   }
 }
 near(x,y){return this.g.get(floor(x/this.q)+floor(y/this.q)*8192)||this.empty}
}
function obb(x,y,z,h,w,d,a,tag,source){
 return {x,y,z,h,w:w/2,d:d/2,c:cos(a),s:sin(a),a,tag,source}
}
function inside(x,y,b,r=0){
 let dx=x-b.x,dy=y-b.y
 return abs(dx*b.c+dy*b.s)<b.w+r&&abs(-dx*b.s+dy*b.c)<b.d+r
}
function rotxy(x,y,a){return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]}
function resolve(p,b,R,push){
 if(p[2]>=b.h-.009||p[2]+head<=b.z+.015)return false
 let x=p[0]-b.x,y=p[1]-b.y,u=x*b.c+y*b.s,v=-x*b.s+y*b.c
 let du=u-clamp(u,-b.w,b.w),dv=v-clamp(v,-b.d,b.d)
 const dd=du*du+dv*dv
 if(dd>=R*R-1e-10)return false
 if(!push)return true
 if(dd<1e-10){
  if(b.w-abs(u)<b.d-abs(v)){du=(u>=0?1:-1)*(b.w+R-abs(u)+.00001);dv=0}
  else{du=0;dv=(v>=0?1:-1)*(b.d+R-abs(v)+.00001)}
 }else{
  const sc=(R+.00001)/Math.sqrt(dd)-1;du*=sc;dv*=sc
 }
 p[0]+=du*b.c-dv*b.s;p[1]+=du*b.s+dv*b.c
 return true
}
// 屋面使用了 walk=False，未进入 decks。按当前教学楼建模尺寸单独补齐，不改步行或导览。
function flightShell(db,grid){
 const box=(l,r,b,t,z,h)=>grid.add((l+r)/2,(b+t)/2,r-l+.5,t-b+.5,0,
  obb((l+r)/2,(b+t)/2,z,h,r-l,t-b,0,'shell',-1))
 for(const k of ['T1','T2','T3']){
  const item=db.buildings?.[k]
  if(!item?.parts?.[2]||item.floors!==5)continue
  const [[l,b],,[r,t]]=item.p,[wing,hall,stair,turn]=item.parts
  // teaching.classes、studycourt.skylit。南侧退入 1.671 m，留出真正的露天空地。
  const top=.18+5*3.96,L=l+48.78,R=l+58.308
  box(l,L,b,t,top-.21,top+.079)
  box(R,r,b,t,top-.21,top+.079)
  box(L,R,b+1.671,t,top-.21,top+.079)
  box(L+.0655,R-.0655,b-1.7565,b+1.8105,3.42,3.63) // 一层庭院门雨棚
  for(const [[x,y],,[u,v]] of [hall,stair])box(x,u,y,v,top-.21,top+.079)
  if(turn)box(turn[0][0]-.132,r,t,turn[2][1]+.139,top-.209,top+.064)
  for(let f=0;f<5;f++){
   const z=.18+f*3.96
   box(l,r,t-3.322,t-.002,z+3.092,z+3.571)
   if(turn)box(turn[0][0],r,t,turn[2][1],z+3.265,z+3.769)
  }
  // studycourt.highstair 与 teaching_corner 的实心塔顶，西梯向南伸出主体。
  box(l-.153,l+10.095,b-1.963,b+3.729,top-.149,top+4.867)
  if(k==='T3')box(37.076,r,b-.37,b+5.748,top+.034,top+4.843)
  // teaching.wing。阶梯教室高低屋面和上部围墙。
  const [x,y]=wing[0],z=.18+2*3.96
  box(x-.416,x+26.374,y-.421,y+12.14,z+2.064,z+2.278)
  box(x-.416,x+12.89,y+12.14,y+15.28,z+2.064,z+2.278)
  box(x+12.89,x+26.134,y+12.14,y+15,z-.209,z+.022)
  box(x-.12,x+.12,y,y+15,z-.03,z+2.22)
  box(x+25.88,x+26.12,y,y+12.14,z-.03,z+2.22)
  box(x,x+26,y-.12,y+.12,z-.03,z+2.22)
  box(x,x+13,y+14.88,y+15.12,z-.03,z+2.22)
  box(x+13,x+26,y+11.94,y+12.18,z-.03,z+2.22)
  box(x+12.68,x+12.92,y+12,y+15,z-.03,z+2.22)
  box(x-3.25,x,y+.184,y+7.082,z-.219,z+.277)
 }
}
class Walk{
 // 保留命令行验收与游戏脚本的同步入口。浏览器首次布置时分批填充同一组网格。
 static async open(db,save,breathe){
  const walk=new Walk(db,save,true)
  let t=performance.now()
  for(const job of walk.indexers(save)){
   for(let i=0;i<job[0].length;i++){
    job[1](job[0][i],i)
    if((i&511)===511&&performance.now()-t>10){await breathe();t=performance.now()}
   }
  }
  return walk
 }
 constructor(db,save,delay=false){
  this.db=db;this.c=new Grid(4);this.d=new Grid(5);this.sel=new Grid(4);this.doors=new Grid(4);this.roomgrid=new Grid(6)
  this.snap=height;this.eyeZ=height;this.p=[0,0,0];this.a=pi;this.pitch=0;this.vz=0;this.pose=-1;this.rest=null
  this.air=new Grid(5);flightShell(db,this.air)
  for(const [x,y,z,h,w,d,a,k]of scope.JLExtraRoofs||[]){
   if(db.buildings?.[k])this.air.add(x,y,w+.5,d+.5,a,obb(x,y,z,h,w,d,a,'shell',k))
  }
  this.byRoomId=new Map(db.rooms.map(r=>[r.id,r]))
  this.states=[];this.changed=Object.create(null);this.revision=0;this.motion=new Set();this.last=null;this.distance=0;this.doRecord=false
  this.hop=null;this.landCb=null
  this.onchange=null;this.stepCb=null;this.blockedLeaf=-1;this.stuck=0;this.lastAction=-1
  if(!delay)for(let [rows,add] of this.indexers(save))rows.forEach(add)
 }
 indexers(save){
  const db=this.db
  return [
   [db.koiIndex||db.coll,([x,y,z,h,w,d,a,t],i)=>this.c.add(x,y,w+.9,d+.9,a,obb(x,y,z,h,w,d,a,t,i))],
   [db.decks,([x,y,z,w,d,a,r,t],i)=>{
    const b=obb(x,y,z,r,w,d,a,t,i)
    this.d.add(x,y,w+.3,d+.3,a,b)
    this.air.add(x,y,w+.5,d+.5,a,b)
   }],
   [db.rooms,(r,i)=>{
    const [x,y,z,w,d,a]=r.rect
    this.roomgrid.add(x,y,w+.7,d+.7,a,obb(x,y,z,r.h||3.96,w,d,a,r,i))
   }],
   [db.actions,(a,i)=>{
    if(a.type==='retired'){this.states.push({on:0,t:0,val:0});return}
    let st=save&&typeof save[i]!=='undefined'?+!!save[i]:+!!a.on
    this.states.push({on:st,t:st,val:st});if(st!==+!!a.on)this.changed[i]=st
    const [x,y]=a.p
    this.sel.add(x,y,12,12,0,i)
    if(a.type==='door'){
     this.doors.add(x,y,a.w+9.22,a.w+9.22,a.a,i)
     // 教学楼门上亮窗和过梁只在模型内，随门开启仍不可穿越。
     if(/^T[123]$/.test(a.k)&&a.h>=2.2&&a.h<3.96){
      const z=a.leaves[0][2]
      this.air.add(x,y,a.w+.5,.71,a.a,obb(x,y,z+a.h,z+3.96,a.w,.21,a.a,'shell',i))
     }
     this.setLeaf(i)
    }
   }]
  ]
 }
 setLeaf(i){
  const st=this.states[i],a=this.db.actions[i]
  st.b=a.leaves.map(([x,y,z,r,da,w])=>{
   let aa=r+da*st.val
   return obb(x+cos(aa)*w*.5,y+sin(aa)*w*.5,z,z+a.h,w,.076,aa,'door',i)
  })
 }
 mark(i){
  const on=this.states[i].on
  if(on===+!!this.db.actions[i].on)delete this.changed[i]
  else this.changed[i]=on
  this.revision++
 }
 set(i,v,instant=false,quiet=false){
  if(i<0||!this.states[i]||this.db.actions[i].type==='retired')return
  let st=this.states[i],a=this.db.actions[i];st.on=+!!v;this.mark(i)
  if(instant){
   this.motion.delete(i)
   st.val=st.t=st.on
   if(a.type==='door')this.setLeaf(i)
  }else this.motion.add(i)
  if(!quiet&&this.onchange)this.onchange(i,st.on)
 }
 advance(dt){
  for(let i of this.motion){
   const st=this.states[i],a=this.db.actions[i],prev=st.t
   const d=(st.on?1:-1)*dt*(a.type==='door'?1.61:a.type==='curtain'?.87:3.72)
   st.t=clamp(st.t+d,0,1);st.val=smooth(st.t)
   if(a.type==='door'){
    this.setLeaf(i)
    if(st.b.some(b=>resolve(this.p,b,this.fly?pad:pad-.003,false)||this.hop&&resolve(this.hop.base,b,pad,false))){
     if(st.on)this.blockedLeaf=i
     st.t=prev;st.val=smooth(prev)
     if(!st.on){st.on=1;this.mark(i)}
     this.setLeaf(i)
    }
   }
   if(abs(st.t-st.on)<.000001)this.motion.delete(i)
  }
 }
 // 对有归属的座椅使用模型登记的空间，兼顾看台高差、弧形阅览区和多层通高大厅。
 cameraRoom(eye){
  const p=this.p,above=eye[2]-p[2]
  if(!this.fly&&abs(above-this.snap)<.76&&abs(eye[0]-p[0])<.416&&abs(eye[1]-p[1])<.416)return this.room()
  return this.room(eye)
 }
 room(p=this.p){
  if(this.pose>=0&&p===this.p){
   const owner=this.byRoomId.get(this.db.actions[this.pose].r)
   if(owner)return owner
  }
  let [x,y,z]=p,best=null,area=1e9
  for(let b of this.roomgrid.near(x,y)){
   if(z>=b.z-.22&&z<b.z+b.h-.215&&inside(x,y,b,.04)&&area>b.w*b.d){best=b.tag;area=b.w*b.d}
  }
  return best
 }
 terrain(x,y){
  // 以米为单位。场地和各公用入口微小高差由楼板、路缘与明阶处理。
  return this.db.koiGround?this.db.koiGround(x,y):.025
 }
 ground(x,y,z=this.p[2],lim=slab){
  let top=this.terrain(x,y),use=null
  for(let b of this.d.near(x,y)){
   let u=(x-b.x)*b.c+(y-b.y)*b.s,v=(y-b.y)*b.c-(x-b.x)*b.s
   if(abs(u)>b.w+.018||abs(v)>b.d+.026)continue
   let h=b.z+b.h*clamp((u+b.w)/(2*b.w),0,1)
   if(h>top&&h<=z+lim+.0002){top=h;use=b}
  }
  this.deck=use;return top
 }
 collide(p,R=pad,push=false,doors=true,ignore=-1){
  let any=false
  for(let pass=0;pass<(push?4:1);pass++){
   let hit=false
   for(let b of this.c.near(...p))if(resolve(p,b,R,push)){
    hit=true;this.hit=b;if(!push)return true
   }
   if(doors)for(let i of this.doors.near(...p))if(i!==ignore){
    let ar=this.states[i].b
    for(let b of ar)if(resolve(p,b,R,push)){hit=true;this.hit=b;if(!push)return true}
   }
   if(!hit)break
   any=true
  }
  return any
 }
 clear(p,rad=pad){return !this.collide(p,rad,false)}
 free(p,maxdist=4,rad=pad){
  // 从飞行及视频机位落地时，优先同层最近的站立点
  for(let r=0;r<=maxdist+.005;r+=.138){
   for(let i=0,n=max(1,Math.ceil(2*pi*r/.138));i<n;i++){
    let a=tau*i/n,x=p[0]+cos(a)*r,y=p[1]+sin(a)*r,h=this.ground(x,y,p[2],.356)
    if(abs(h-p[2])>.82)continue
    const q=[x,y,h]
    if(this.clear(q,rad))return q
   }
  }
  return null
 }
 drop(p=this.p){
  if(this.fly&&p===this.p)return this.flyLand()
  let z=this.ground(p[0],p[1],p[2],.31)
  return this.free([p[0],p[1],z],7)
 }
 place(p,a=pi,pitch=0,fly=false,exact=false){
  this.hop=null;this.pose=-1;this.rest=null;this.fly=fly
  this.p=fly||exact?p.slice(0,3):(this.free(p,5)||this.drop(p)||p.slice(0,3))
  this.a=a;this.pitch=pitch;this.eyeZ=this.p[2]+height;this.snap=height;this.vz=0;this.bob=0;this.stuck=0;this.hit=null
 }
 camera(){
  let bob=this.bob||0,walk=sin(this.distance*4.54)
  return {p:[this.p[0]+.017*bob*walk*(-sin(this.a)),this.p[1]+.017*bob*walk*cos(this.a),this.eyeZ+bob*.019*sin(this.distance*9.08)],a:this.a,pitch:this.pitch+bob*.0029*cos(this.distance*9.08+.81)}
 }
 toJSON(){
  return {...this.changed}
 }
 // 空中与脚下各检查一个站立体。楼板采用与第三人称探臂相同的 32 cm 厚度。
 hopClear(x,y,z,floor){
  if(!this.clear([x,y,z+.017]))return false
  for(const b of this.d.near(x,y)){
   if(!inside(x,y,b,.14))continue
   const u=(x-b.x)*b.c+(y-b.y)*b.s
   const h=b.z+b.h*clamp((u+b.w)/(2*b.w),0,1)
   if(h>floor+slab+.01&&h-.32<z+head+.005)return false
  }
  return true
 }
 // 石柱之间的链条可以跨越。轨迹在起跳前按角色半径和净空逐点校验，不关闭任何碰撞体。
 chainJump(rail,probe=false){
  if(!rail||this.hop||this.pose>=0||this.fly||abs(this.vz)>.001)return false
  const {b,dir,away}=rail,from=this.p.slice()
  const nx=-b.s*dir,ny=b.c*dir,along=(from[0]-b.x)*b.c+(from[1]-b.y)*b.s
  const r=-(from[0]-b.x)*nx-(from[1]-b.y)*ny
  if(r<.3048||r>1.46||abs(along)>b.w+.21)return false
  const aim=clamp(along,-1.018,1.018)
  const end=away?.926:1.142
  const x=b.x+aim*b.c+nx*end,y=b.y+aim*b.s+ny*end
  const z=this.ground(x,y,.025,.18)
  if(abs(z-from[2])>.5||!this.clear([x,y,z],.269))return false
  const h=(1.013-min(from[2],z))/.855,span=Math.sqrt(8*h/9.81)
  const xyz=t=>{
   const alongAt=along+(aim-along)*smooth(clamp(t/.34,0,1))
   const s=t<.323?-r+(r-.32)*t/.323:t<.677?-.32+.64*(t-.323)/.354:.32+(end-.32)*(t-.677)/.323
   return [b.x+b.c*alongAt+nx*s,b.y+b.s*alongAt+ny*s,from[2]+(z-from[2])*t+4*h*t*(1-t)]
  }
  for(let i=0;i<=68;i++){
   const p=xyz(i/68)
   if(!this.clear(p)||!this.hopClear(...p,this.terrain(p[0],p[1])))return false
  }
  if(probe)return true
  this.hop={from,base:from.slice(),span,xyz,u:0,arc:true}
  this.vz=(z-from[2]+4*h)/span
  return true
 }
 chainStep(dt){
  const j=this.hop
  j.u=min(1,j.u+dt/j.span)
  let [x,y,z]=j.xyz(j.u)
  this.vz=(z-this.p[2])/dt
  this.p[0]=j.base[0]=x;this.p[1]=j.base[1]=y
  this.p[2]=z;j.base[2]=this.terrain(x,y)
  if(j.u===1){this.hop=null;this.vz=0;this.landCb?.()}
 }
 jump(){
  if(this.fly||this.pose>=0||this.hop||abs(this.vz)>.001)return false
  const [x,y,z]=this.p,g=this.ground(x,y,z)
  if(abs(g-z)>.008||!this.clear(this.p)||!this.hopClear(x,y,z+.07,g))return false
  this.hop={from:[x,y,g],base:[x,y,g]}
  this.vz=2.7
  return true
 }
 hopStep(x,y,z,l,reach){
  const p=this.p,base=this.hop.base,floor=base[2]
  // 用上一小步的支撑面选楼层，不能借腾空高度跨越挡墙、栏杆或楼梯口。
  let g=this.ground(p[0],p[1],floor)
  if(g<floor-.337||hypot(p[0]-x,p[1]-y)>reach+.001||
     !this.clear([p[0],p[1],g])||!this.hopClear(p[0],p[1],max(z,g),g)){
   p[0]=x;p[1]=y;g=floor
   this.ground(x,y,g)
  }
  base[0]=p[0];base[1]=p[1];base[2]=g
  let next=z+this.vz*l-4.905*l*l
  this.vz-=9.81*l
  if(next>z&&!this.hopClear(p[0],p[1],next,g)){
   // 上一小步的头顶安全，保留该高度，下一步自然下落。
   next=z;this.vz=0
  }
  if(next<=g){
   p[2]=g;this.hop=null;this.vz=0
   this.landCb?.()
  }else p[2]=next
 }
 // 固定水平位置，对足底到头顶的整个扫掠区间限位。水平试探时返回 null 和接触法线。
 flyZ(x,y,z,to){
  const surface=this.terrain(x,y)
  if(to===z&&z<surface-.008){
   this.flyNX=this.flyNY=0
   return null
  }
  let next=max(to,min(z,surface))
  const clip=(b,deck=false)=>{
   let lo=b.z,hi=b.h
   if(deck){
    const u=(x-b.x)*b.c+(y-b.y)*b.s
    hi=lo+b.h*clamp((u+b.w)/(2*b.w),0,1);lo=hi-.32
   }
   if(hi<=min(z,next)+1e-7||lo>=max(z,next)+head-1e-7)return false
   const dx=x-b.x,dy=y-b.y,u=dx*b.c+dy*b.s,v=dy*b.c-dx*b.s
   const du=u-clamp(u,-b.w,b.w),dv=v-clamp(v,-b.d,b.d),dd=du*du+dv*dv
   if(dd>=pad*pad-1e-10)return false
   if(z>=hi-1e-7)next=max(next,hi)
   else if(z+head<=lo+1e-7)next=min(next,lo-head)
   else{
    // 精确机位可能本就贴墙。只允许从已有重叠向外退出，不把正常接近当成脱困。
    if(to===z&&!deck){
     const X=this.p[0]-b.x,Y=this.p[1]-b.y,U=X*b.c+Y*b.s,V=Y*b.c-X*b.s
     const A=U-clamp(U,-b.w,b.w),B=V-clamp(V,-b.d,b.d),d=A*A+B*B
     if(d>0&&d<pad*pad-1e-10&&A*(u-U)+B*(v-V)>1e-10)return false
     if(!d&&(b.w-abs(U)<b.d-abs(V)?(U>=0?u>U:u<U):(V>=0?v>V:v<V)))return false
    }
    if(to!==z&&(to>z)===(hi-z<z+head-lo))return false
    this.flyNX=du*b.c-dv*b.s;this.flyNY=du*b.s+dv*b.c
    return true
   }
   return false
  }
  for(const b of this.c.near(x,y))if(clip(b))return null
  for(const i of this.doors.near(x,y))for(const b of this.states[i].b)if(clip(b))return null
  for(const b of this.air.near(x,y))if(clip(b,b.tag!=='shell'))return null
  return next
 }
 flyStep(dx,dy,dz){
  const p=this.p,x=p[0],y=p[1],z=p[2]
  if(dx||dy){
   if(this.flyZ(x+dx,y+dy,z,z)!==null){p[0]+=dx;p[1]+=dy}
   else{
    // 减去朝向障碍的分量。沿切线再验一次，墙角不推挤、不反弹。
    const u=this.flyNX,v=this.flyNY,s=u*u+v*v
    if(s>1e-10){
     const t=(dx*v-dy*u)/s,a=x+t*v,b=y-t*u
     if(this.flyZ(a,b,z,z)!==null){p[0]=a;p[1]=b}
    }
   }
  }
  if(dz)p[2]=this.flyZ(p[0],p[1],z,z+dz)??z
 }
 flyLand(){
  // F 仅落到垂直可达的站立面。屋顶或家具挡住时保留飞行，不向楼里搜点。
  const [x,y,z]=this.p,h=this.ground(x,y,z,0),q=[x,y,h]
  if(abs(z-h)<1e-6&&this.clear(q))return q
  const end=this.flyZ(x,y,z,h)
  return end!==null&&abs(end-h)<1e-6&&this.clear(q)&&this.flyZ(x,y,h,h)!==null?q:null
 }
 step(dx,dy,dz,dt){
  // 由方向与速度驱动，最多 4 cm 一个小步，避免在窄门和转动门扇中穿透。
  if(dt<=0||!isFinite(dt))return
  this.blockedLeaf=-1
  const p=this.p;dt=min(dt,.16)
  let n=max(1,Math.ceil(dt*max(68,hypot(dx,dy,dz)*25)))
  let l=dt/n,actual=0;this.hit=null
  for(let it=0;it<n;it++){
   this.advance(l)
   if(this.pose!==-1)continue
   let x=p[0],y=p[1],z=p[2]
   if(this.fly){this.flyStep(dx*l,dy*l,dz*l);continue}
   if(this.hop?.arc){this.chainStep(l);continue}
   p[0]+=dx*l;p[1]+=dy*l
   this.collide(p,pad,true)
   if(this.hop){this.hopStep(x,y,z,l,hypot(dx,dy)*l);continue}
   let g=this.ground(p[0],p[1],z)
   if(g<z-.337&&this.vz>=-.01){
    // 楼梯口和未设栏的高台均有防踏空处理
    const gx=this.ground(p[0],y,z)
    if(gx>=z-.337){p[1]=y;g=gx}
    else{
     const gy=this.ground(x,p[1],z)
     if(gy>=z-.337){p[0]=x;g=gy}
     else{p[0]=x;p[1]=y;g=z}
    }
   }
   if(g>=z-.115){p[2]=g;this.vz=0}
   else{this.vz-=9.81*l;p[2]=max(g,z+this.vz*l);if(p[2]<=g+.0001)this.vz=0}
   actual+=hypot(p[0]-x,p[1]-y)
   if(!isFinite(p[0]+p[1]+p[2]))throw Error('坐标异常')
  }
  let before=this.distance;this.distance+=actual
  if(this.stepCb&&floor(before/.694)!==floor(this.distance/.694))this.stepCb()
  const b=clamp(actual/(dt*1.564),0,1)
  this.bob+=(b-this.bob)*(1-Math.exp(-dt*12))
  this.eyeZ+=(p[2]+this.snap-this.eyeZ)*(1-Math.exp(-dt*(this.pose>=0?8:17)))
 }
 seat(i){
  if(this.hop)return false
  const a=this.db.actions[i]
  if(!a||a.type!=='seat'&&a.type!=='piano')return false
  if(this.pose<0)this.rest={p:this.p.slice(),a:this.a,pitch:this.pitch}
  this.pose=i;this.p=a.p.slice();this.a=a.a;this.pitch=a.type==='piano'?a.pitch:-.031;this.fly=false
  this.snap=a.eye||1.19;this.bob=0;this.vz=0;this.lastAction=i
  return true
 }
 stand(){
  if(this.pose<0)return false
  const a=this.db.actions[this.pose],r=this.rest
  const p=(r&&this.clear(r.p)&&r.p)||this.free(a.foot,3.5)||this.free(a.p,5.4)
  if(!p)return false
  this.pose=-1;this.snap=height;this.p=p.slice();this.vz=0;this.rest=null
  return true
 }
 interact(i,instant=false){
  if(i==null||i<0)return false
  const a=this.db.actions[i]
  if(!a||a.type==='retired')return false
  this.lastAction=i
  if(a.type==='seat'||a.type==='piano')return this.pose===i?this.stand():this.seat(i)
  this.set(i,!this.states[i].on,instant);return true
 }
 autodoors(dx,dy,route=null,idx=0,speed=0){
  // 预看约两秒半内会穿过的门。遇到转角也在进入开门扇形以前开始动作。
  // 从快跑减至停步需 v²/2a。原缓冲已含普通步速，快跑才补上差额。
  const braking=max(0,(speed*speed-2.56)/13.2)
  const p=this.p;let pause=false
  for(const i of this.doors.near(...p)){
   const a=this.db.actions[i],st=this.states[i]
   if(abs(a.p[2]-p[2]-1.11)>.85||st.val>.984)continue
   const c=cos(a.a),s=sin(a.a)
   let x=p[0]-a.p[0],y=p[1]-a.p[1],u=x*c+y*s,v=-x*s+y*c,len=0
   let cross=Infinity
   for(let j=idx;len<4.125+braking;j++){
    let q=route?route[j]:j===idx?[p[0]+dx*3,p[1]+dy*3]:null
    if(!q)break
    let xx=q[0]-a.p[0],yy=q[1]-a.p[1],uu=xx*c+yy*s,vv=-xx*s+yy*c
    let seg=hypot(uu-u,vv-v)
    if(v*vv<=.00001&&abs(vv-v)>.00001){
     let t=clamp(-v/(vv-v),0,1)
     if(abs(u+t*(uu-u))<a.w*.5-.059){cross=len+t*seg;break}
    }
    u=uu;v=vv;len+=seg
   }
   if(cross>3.8+braking)continue
   if(!st.on)this.set(i,true)
   if(cross<a.leaves[0][5]+.804+braking&&st.val<.977)pause=true
  }
  return pause
 }
 armSafe(from,boom,r=.168){
  // 相邻采样点间也要留出半径。最近点在两点中间时按半步长补足球半径。
  const length=hypot(...boom),n=max(1,Math.ceil(length/.092))
  r=hypot(r,length/(2*n))
  const blocked=t=>{
   const x=from[0]+boom[0]*t,y=from[1]+boom[1]*t,z=from[2]+boom[2]*t
   if(z<this.terrain(x,y)+r)return true
   for(const b of this.air.near(x,y)){
    if(!inside(x,y,b,r))continue
    if(b.tag==='shell'){
     if(b.z<z+r&&b.h>z-r)return true
    }else{
     const u=(x-b.x)*b.c+(y-b.y)*b.s,h=b.z+b.h*clamp((u+b.w)/(2*b.w),0,1)
     const margin=b.h?r*hypot(1,b.h/(2*b.w)):r
     if(z>=h-.32-margin&&z<=h+margin)return true
    }
   }
   for(const b of this.c.near(x,y))if(b.z<z+r&&b.h>z-r&&inside(x,y,b,r))return true
   for(const id of this.doors.near(x,y))for(const b of this.states[id].b)if(b.z<z+r&&b.h>z-r&&inside(x,y,b,r))return true
   return false
  }
  if(blocked(0))return 0
  for(let j=1;j<=n;j++)if(blocked(j/n)){
   // 细分最后一段，缓解贴墙时因整步回退而切进第一人称。
   let lo=(j-1)/n,hi=j/n
   for(let i=0;i<4;i++){
    const mid=(lo+hi)/2
    if(blocked(mid))hi=mid;else lo=mid
   }
   return lo
  }
  return 1
 }
 rayclear(eye,to,ignore=-1){
  // 视线被墙体或关闭的其他房门阻挡时，禁止隔墙触发。
  const length=hypot(to[0]-eye[0],to[1]-eye[1])
  const n=Math.ceil(length/.093)
  for(let j=1;j<n-1;j++){
   let t=j/n,x=eye[0]+(to[0]-eye[0])*t,y=eye[1]+(to[1]-eye[1])*t,z=eye[2]+(to[2]-eye[2])*t
   for(let b of this.c.near(x,y))if(b.z+.025<z&&b.h>z&&b.h-b.z>1.42&&inside(x,y,b))return false
   for(let id of this.doors.near(x,y))if(id!==ignore)for(let b of this.states[id].b)if(b.z<z&&b.h>z&&inside(x,y,b))return false
  }
  return true
 }
 targets(eye=this.camera()){
  const list=[],p=eye.p,aa=eye.a,pp=eye.pitch
  let ca=cos(aa),sa=sin(aa),cp=cos(pp),sp=sin(pp)
  for(const i of this.sel.near(...p)){
   let a=this.db.actions[i],hit=(a.type==='piano'?a.trigger:a.p).slice(),s=this.states[i]
   if(i===this.pose)continue
   if(a.type==='seat')hit[2]+=.561
   if(a.type==='door'&&s.val>.11){
    let C=s.b.reduce((b,h)=>hypot(p[0]-h.x,p[1]-h.y)<hypot(p[0]-b.x,p[1]-b.y)?h:b)
    if(hypot(p[0]-C.x,p[1]-C.y)<hypot(p[0]-hit[0],p[1]-hit[1])+.3){hit[0]=C.x;hit[1]=C.y}
   }
   if(a.type==='curtain'){
    let c=cos(a.a),s=sin(a.a),u=clamp((p[0]-hit[0])*c+(p[1]-hit[1])*s,-a.w*.49,a.w*.49)
    hit[0]+=u*c;hit[1]+=u*s
   }
   let x=hit[0]-p[0],y=hit[1]-p[1],z=hit[2]-p[2],d=hypot(x,y,z),flat=hypot(x,y)
   let range=({door:3.12,light:2.24,seat:3.04,piano:2.75,book:1.93,curtain:2.25,chalk:3.24,bell:2.91})[a.type]||2
   if(d>range||abs(z)>2.132)continue
   const facing=(x*ca+y*sa)*cp+sp*z,look=(x*ca+y*sa)/(flat+.00001)
   const error=(1-facing/(d+.00001)),radius=a.type==='seat'?.147:a.type==='door'?.55:.451
   if(look<-.19&&flat>.53||error>radius&&flat>1.022&&!(a.type==='seat'&&look>.89&&flat<1.88))continue
   if(!this.rayclear(p,hit,i))continue
   const score=error*(a.type==='seat'?1.83:2.56)+d*.115+(a.type==='door'?-.103:a.type==='book'?-.069:0)
   list.push({i,a,d,score})
  }
  list.sort((a,b)=>a.score-b.score)
  return list
 }
}
class Guide{
 constructor(walk,points,opt={}){
  this.w=walk;this.points=points;this.idx=0;this.speed=0;this.max=opt.speed||1.555;this.t=0;this.stall=0;this.done=false;this.fault=null;this.spectate=false;this.note='';this.visited=[]
 }
 run(dt){
  if(this.done||this.fault)return
  this.t+=dt
  const w=this.w,p=w.p
  let g=this.points[this.idx]
  if(!g){this.done=true;return}
  let dx=g[0]-p[0],dy=g[1]-p[1],len=hypot(dx,dy)
  if(len<.084){
   this.visited.push([this.idx,...p,this.t])
   if(abs(g[2]-p[2])>.33){this.fault='高程偏差';return}
   // 从路段中点接管时，曾经打开的门可能已关闭。首点也做正常碰撞分离。
   if(!this.idx&&!w.clear(p))w.step(0,0,0,dt)
   this.idx++;this.stall=0;return
  }
  dx/=len;dy/=len
  const look=atan2(dy,dx),turn=wrap(look-w.a)
  if(!this.spectate){w.a+=clamp(turn*dt*6.24,-dt*2.3,dt*2.3);w.pitch+=(-.042-w.pitch)*(1-Math.exp(-dt*3.6))}
  let slow=w.autodoors(dx,dy,this.points,this.idx,this.speed)
  // 起步恰好站在开门扇形内时，等门会把自己堵住。只有自动带路才让步。
  if(slow&&w.blockedLeaf>=0)this.yieldId=w.blockedLeaf
  let back=0
  if(this.yieldId!=null){
   const i=this.yieldId,a=w.db.actions[i],st=w.states[i],x=-sin(a.a),y=cos(a.a)
   const side=(p[0]-a.p[0])*x+(p[1]-a.p[1])*y
   const gap=a.leaves[0][5]+pad+.09-abs(side)
   if(!slow||!st.on||st.val>.974||gap<=0)this.yieldId=null
   else{
    const sign=side<0?-1:1
    dx=sign*x;dy=sign*y
    back=min(1.16,gap/dt)
   }
  }
  const speed=slow?0:this.max*(abs(turn)>1.23&&!this.spectate?.345:1)
  this.speed+=clamp(speed-this.speed,-dt*6.6,dt*3.17)
  let v=back||min(this.speed,len/dt)
  const orig=[...p]
  w.step(dx*v,dy*v,0,dt)
  const moved=hypot(p[0]-orig[0],p[1]-orig[1])
  if(back)this.retreated=(this.retreated||0)+moved
  if(moved<.001)this.stall+=dt
  else this.stall=0
  if(this.stall>2.36)this.fault='通路受阻'
 }
}
scope.JLPhysics={Grid,Walk,Guide,pad,height,clamp,wrap,inside,rotxy,smooth}
if(typeof module!=='undefined')module.exports=scope.JLPhysics
})(globalThis)

;
/* 只读取本项目已核验的几批旧存档，回写当前笔记。版本升级时跟着同一间屋和物件恢复，
 * 不把门号或座位号当作跨版本不变的标识。源存档始终原样保留。
 */
;(function(scope){
'use strict'
const key='JL-Campus-notebook-1',before='JL-Campus-4.19654.70621',stairs='JL-Campus-4.19710.70876'
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const d2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2
const tag=a=>[a.type,a.k,a.f,a.r].join('/')
function open(db,read){
 const acts=db.actions,legacy='JL-Campus-'+[db.version,acts.length,db.nodes.length].join('.')
 // 藤廊的座位自 19482 插入，西翼侧门仅在最后追加。
 const side=acts.length>=19714&&acts.slice(19710,19714).every(a=>a.type==='door')&&acts[19710].r==='KW-1'&&db.meta?.sideExhibit?.version===1
 const next=(acts.length===19710||side)&&acts[19482].type==='seat'&&acts[19482].k==='地'&&db.meta?.lotusWalk
 const oldKeys=[key,legacy]
 if(side&&acts.length>19714)oldKeys.push('JL-Campus-4.19714.76074')
 if(side)oldKeys.push(stairs)
 if(next)oldKeys.push(before)
 const find=suffix=>{
  for(const k of oldKeys){
   const data=read(k+suffix)
   if(data&&typeof data==='object'&&Array.isArray(data)===!!suffix)return [data,k]
  }
  return [suffix?[]:{},key]
 }
 const [save,source]=find('')
 const anchor=i=>{const a=acts[i];return a?[tag(a),a.p]:null}
 let byRoom=null
 function match(id,ref,from){
  const i=Number(id)
  if(!Number.isInteger(i)||i<0)return -1
  if(!ref){
   if(from===key)return -1
   if(from==='JL-Campus-4.19714.76074'&&side)return i<19714?i:-1
   if(from===stairs&&side)return i<19710?i:-1
   if(from===before&&next)return i<19654?i+(i>=19482?56:0):-1
   return from===legacy&&i<acts.length?i:-1
  }
  const [name,p]=Array.isArray(ref)?ref:[]
  if(typeof name!=='string'||!valid(p))return -1
  if(acts[i]&&name===tag(acts[i])&&d2(p,acts[i].p)<.00001)return i
  if(!byRoom){
   byRoom=new Map()
   acts.forEach((a,j)=>{const k=tag(a);if(!byRoom.has(k))byRoom.set(k,[]);byRoom.get(k).push(j)})
  }
  let dist=Infinity,best=-1
  for(const j of byRoom.get(name)||[]){
   const delta=d2(p,acts[j].p)
   if(delta<dist){dist=delta;best=j}
  }
  return dist<.21**2?best:-1
 }
 function position(p,from){
  if(!p||!valid(p.p)||!Number.isFinite(p.a))return
  const q={...p,pose:-1,pitch:Number.isFinite(p.pitch)?p.pitch:0}
  if(q.rest&&!valid(q.rest.p))q.rest=null
  if(Number.isInteger(p.pose)&&p.pose>=0){
   const i=match(p.pose,p.chair,from),a=acts[i]
   if(a?.type==='seat'){
    q.pose=i;q.chair=anchor(i);q.p=a.p.slice()
    if(d2(p.p,q.p)>.02**2||q.rest&&d2(q.rest.p,q.p)>3.35**2)q.rest={p:a.foot.slice(),a:a.a,pitch:0}
   }else if(q.rest){q.p=q.rest.p;q.rest=null}
  }
  return q
 }
 function restore(data,ink){
  const out={}
  for(const [id,v]of Object.entries(data||{})){
   const i=match(id,save.refs?.[id],source)
   if(i<0||acts[i].type==='retired')continue
   if(ink){if(acts[i].type==='chalk'&&Array.isArray(v))out[i]=v}
   else if(!['chalk','seat'].includes(acts[i].type))out[i]=+!!v
  }
  return out
 }
 const current={...save,position:position(save.position,source),ink:restore(save.ink,true),states:restore(save.states,false)}
 function places(){
  const [list,from]=find('-places')
  return list.slice(0,8).map(o=>({...o,where:position(o?.where,from)})).filter(x=>x.where)
 }
 function stamp(value){
  const refs={}
  for(const id of [...Object.keys(value.states),...Object.keys(value.ink)])refs[id]=anchor(id)
  value.refs=refs
  return value
 }
 return {key,current,places,stamp,anchor}
}
scope.JLProgress={open}
if(typeof module!=='undefined')module.exports=scope.JLProgress
})(globalThis)

;
/* 手机默认跟随浏览器。系统锁在竖屏时，旋转整个游戏视口，渲染与输入都用同一套局部坐标。
 * 不请求系统方向锁、全屏或陀螺仪权限。返回竖屏不会重新装入场景。
 */
(function(scope){
'use strict'
 // 有些 WebKit 转屏时仅更新窗口尺寸，布局视口和媒体查询一直沿用旧方向。
 // 仅当两者持续相反，且未缩放或编辑文字时，重新提交一次等效的视口宽度。
 const viewport=window.visualViewport&&document.querySelector('meta[name="viewport"]')
 if(viewport){
  let timer=0,attempt='',pending=false
  const inspect=()=>{
   if(pending)return
   const doc=document.documentElement,v=window.visualViewport,w=innerWidth,h=innerHeight
   if(!w||!h||!v||Math.abs(v.scale-1)>.01||document.activeElement?.matches('input,textarea,select,[contenteditable]'))return
   // visualViewport 有时已更新，根布局仍停在原方向。软键盘只缩短高度，不调整宽度。
   if((doc.clientWidth>doc.clientHeight)===(w>h)||Math.abs(w-doc.clientWidth)<24)return
   if(attempt===w+'x'+h||!viewport.content.includes('width=device-width'))return
   attempt=w+'x'+h;pending=true
   const saved=viewport.content,exact=saved.replace('width=device-width','width='+w)
   viewport.content=exact
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(viewport.content===exact)viewport.content=saved
    pending=false
   }))
  }
  const queue=()=>{
   if(pending)return
   if(attempt!==innerWidth+'x'+innerHeight)attempt=''
   clearTimeout(timer);timer=setTimeout(inspect,180)
  }
  window.addEventListener('resize',queue)
  window.addEventListener('orientationchange',queue)
  window.addEventListener('pageshow',queue)
  window.visualViewport.addEventListener('resize',queue)
 }
const skin=document.body
// 安装版固定横向。物理窗口已经横向时不再旋转，普通网页仍由访客选择。
const installed=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches||!!window.JLAndroid||!!window.JL1AndroidBack

let manual=false,turn=false,wide=false,listener=()=>{},out=false
const size=()=>({w:turn?innerHeight:innerWidth,h:turn?innerWidth:innerHeight})
const point=e=>turn?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
function rect(el){
 const r=el.getBoundingClientRect()
 if(!turn)return r
 const x=r.top,y=innerWidth-r.right
 return {x,y,left:x,top:y,right:r.bottom,bottom:innerWidth-r.left,width:r.height,height:r.width}
}
function layout(){
 if(innerWidth<50||innerHeight<50)return
 clearScroll()
 const native=innerWidth>innerHeight
 if(native)manual=false
 turn=(installed||manual)&&!native&&!out
 const {w,h}=size()
 wide=w>h
 skin.style.setProperty('--play-w',w+'px')
 skin.style.setProperty('--play-h',h+'px')
 skin.style.setProperty('--play-x',innerWidth+'px')
 skin.classList.toggle('turned',turn)
 skin.classList.toggle('wideTouch',wide)
 skin.classList.toggle('slimTouch',w<385)
 skin.classList.toggle('shortTouch',h<=355)
 skin.classList.toggle('smallWide',wide&&w<=754)
 for(const b of document.querySelectorAll('[data-cmd=wide]')){
  b.hidden=installed||native
  b.setAttribute('aria-pressed',String(turn))
  b.setAttribute('aria-label',turn?'返回自动方向':'横屏漫游')
  b.querySelector('span').textContent=turn?'转回':'横屏'
 }
}
function change(){
 if(installed||innerWidth>innerHeight)return
 manual=!manual
 layout();listener()
}
function detach(value){
 if(value===out)return
 out=value;layout();listener()
}
// 锁竖屏时有的浏览器仍按物理纵轴滚动。只在手动旋转的可滚动面板接管单指竖滑。
// 镜头、摇杆、粉笔和试衣旋转继续走各自的触点，不抢按钮的轻点。
let swipe=null,slide=0,denied=null
const scrollAreas='.panel,#fitList,#folioPage,.photoGrid,#facts,#cover,#writer,.toolScroll,.guestScroll'
function clearScroll(){
 cancelAnimationFrame(slide);slide=0;swipe=null
}
document.addEventListener('pointerdown',e=>{
 if(!turn||e.pointerType==='mouse'||!e.isPrimary)return
 clearScroll();denied=null
 let pane=e.target.closest(scrollAreas)
 if(!pane||e.target.closest('input,textarea,select,#chalk,[contenteditable]'))return
 while(pane&&pane.scrollHeight<=pane.clientHeight+1)pane=pane.parentElement?.closest(scrollAreas)
 if(!pane)return
 const p=point(e)
 swipe={pane,id:e.pointerId,sy:p.y,sx:p.x,top:pane.scrollTop,t:e.timeStamp,last:p.y,v:0,active:false}
},true)
document.addEventListener('pointermove',e=>{
 const s=swipe
 if(!s||s.id!==e.pointerId)return
 const p=point(e),dy=s.sy-p.y
 if(!s.active){
  if(Math.abs(dy)<7||Math.abs(dy)<.64*Math.abs(s.sx-p.x))return
  s.active=true
  if(s.pane.isConnected)try{s.pane.setPointerCapture(e.pointerId)}catch{}
 }
 if(e.cancelable)e.preventDefault()
 s.v=.45*s.v+.55*Math.max(-1.7,Math.min(1.7,(s.last-p.y)/Math.max(8,e.timeStamp-s.t)))
 s.pane.scrollTop=s.top+dy
 s.last=p.y;s.t=e.timeStamp
},{capture:true,passive:false})
document.addEventListener('pointercancel',e=>{if(swipe?.id===e.pointerId)clearScroll()},true)
document.addEventListener('pointerup',e=>{
 const s=swipe
 if(!s||s.id!==e.pointerId)return
 swipe=null
 if(!s.active)return
 denied={pane:s.pane,until:performance.now()+368}
 if(e.timeStamp-s.t>88||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let t=performance.now()
 const tick=now=>{
  if(!turn||!s.pane.getClientRects().length)return
  const dt=Math.max(1,Math.min(34,now-t)),v0=s.pane.scrollTop
  t=now;s.v*=Math.exp(-dt/149)
  s.pane.scrollTop+=s.v*dt
  if(Math.abs(s.v)>.04&&s.pane.scrollTop!==v0)slide=requestAnimationFrame(tick)
 }
 slide=requestAnimationFrame(tick)
},true)
document.addEventListener('click',e=>{
 if(denied&&e.detail&&performance.now()<denied.until&&denied.pane.contains(e.target)){
  e.preventDefault();e.stopImmediatePropagation()
 }
 denied=null
},true)
function firstFit(){if(installed)layout()}
if(installed){
 skin.classList.toggle('withTouch',matchMedia('(pointer:coarse)').matches)
 firstFit();scope.addEventListener('resize',firstFit)
}
function init(onTurn,prefer=false){
 scope.removeEventListener('resize',firstFit)
 manual=!!prefer
 listener=onTurn;layout()
 let frame=null
 const request=()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;layout();listener()})
 }
 scope.addEventListener('resize',request)
 scope.addEventListener('orientationchange',request)
 scope.addEventListener('pageshow',request)
}
scope.JLPhone={installed,get turn(){return turn},get wide(){return wide},size,rect,point,layout,init,change,detach}
})(globalThis)

;
/* 吉林一中 · WebGL 2 场景。离线脚本包 + 分区显存驻留 + 分层预取 + 同构件批量绘制。 */
(function(scope){
'use strict'
const {sin,cos,atan2,min,max,hypot,abs,sqrt,PI}=Math
const {clamp}=JLPhysics
const unit=a=>{let n=hypot(...a);return a.map(x=>x/n)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const distTo=(x,y,z,b)=>hypot(max(0,abs(x-b[0])-b[3]),max(0,abs(y-b[1])-b[4]),max(0,abs(z-b[2])-b[5]))
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r))
const time=()=>performance.now()
function yieldWork(){
 return scope.scheduler?.yield?scope.scheduler.yield():new Promise(ok=>setTimeout(ok,0))
}
// iPadOS 的桌面站点模式使用 Mac 的 UA。按设备选择预算，切换触控布局不重置它。
function iosWeb(db){
 const n=scope.navigator
 return !!(db.meta.lightWeb&&n&&(/iP(?:hone|ad|od)/i.test(n.userAgent)||
  (n.platform==='MacIntel'||/Macintosh/.test(n.userAgent))&&n.maxTouchPoints>1))
}
const loadFile=scope.JLHttp.loadFile,decompress=scope.JLHttp.download
// 每次只把一小段 UTF-8 交给 JSON.parse，地址为打包时验证过的字节区间。
// 切到后台时让出主线程，旧包没有索引时仍可直接打开。
async function readDB(progress){
 const buf=new Uint8Array(await decompress('manifest')),dec=new TextDecoder()
 const plan=scope.JLPages
 if(plan?.[0]!==buf.length)return JSON.parse(dec.decode(buf))
 const db={}
 let t=time()
 try{
  for(let i=1;i<plan.length;i++){
   const [key,a,b,stops]=plan[i]
   if(!stops)db[key]=JSON.parse(dec.decode(buf.subarray(a,b)))
   else{
    let x=a+1
    const rows=db[key]=[]
    for(const end of stops){
     if(buf[end]!==44&&buf[end]!==93)throw Error('清单已改变')
     const group=JSON.parse('['+dec.decode(buf.subarray(x,end))+']')
     for(const item of group)rows.push(item)
     x=end+1
     if(time()-t>10){
      progress?.(x/buf.length)
      await yieldWork();t=time()
     }
    }
   }
  }
  return db
 }catch(err){
  // 用户单独替换过清单时回退。校核器还会逐字段和未分页的清单比对。
  console.warn('清单索引与本地包不符，改为一次读入。',err.message)
  return JSON.parse(dec.decode(buf))
 }
}
// 差分按原型复原，最大临时块是一件物体，不让整栋楼在内存中多留一份。
function unfoldMesh(buf,chunk,meshes){
 if(!chunk.delta)return buf
 const a=new Uint8Array(buf),words=new Uint32Array(buf)
 let n=0
 for(const i of chunk.m){let m=meshes[i];n=max(n,m.n*28,m.i*4)}
 const scratch=new Uint8Array(n)
 for(const i of chunk.m){
  const m=meshes[i],nv=m.n,ni=m.i,k=m.off
  scratch.set(a.subarray(k,k+28*nv))
  for(let j=0;j<28;j++){
   let sum=0,h=k+j
   for(let q=j*nv,end=q+nv;q<end;q++,h+=28)a[h]=sum+=scratch[q]
  }
  const p=k+28*nv
  scratch.set(a.subarray(p,p+ni*4))
  let sum=0,o=p>>>2
  for(let j=0;j<ni;j++){
   const diff=scratch[j]|scratch[j+ni]<<8|scratch[j+2*ni]<<16|scratch[j+3*ni]<<24
   words[o+j]=sum=(sum+diff)>>>0
  }
 }
 return buf
}
async function imgset(key){
 const a=await loadFile(key)
 if(scope.JLHttp?.picture)return Promise.all(a.map(scope.JLHttp.picture))
 return await Promise.all(a.map(async url=>{const im=new Image();im.src=url;await im.decode();return im}))
}
function camera(c,aspect){
 let p=c.p,a=c.a,t=c.pitch||0,s=sin(a),co=cos(a),st=sin(t),ct=cos(t)
 let fw=[co*ct,s*ct,st],right=[s,-co,0],up=cross(right,fw)
 if(c.roll){
  let [C,S]=[cos(c.roll),sin(c.roll)],r=right.slice()
  right=right.map((x,j)=>x*C+up[j]*S);up=up.map((x,j)=>x*C-r[j]*S)
 }
 const ty=Math.tan((c.fov||63.2)*PI/360),tx=ty*aspect,n=c.near||.135,f=c.far||23500
 let A=(f+n)/(f-n),B=-2*f*n/(f-n)
 let vp=new Float32Array(16)
 for(let i=0;i<3;i++){vp[i*4]=right[i]/tx;vp[i*4+1]=up[i]/ty;vp[i*4+2]=fw[i]*A;vp[i*4+3]=fw[i]}
 vp[12]=-dot(right,p)/tx;vp[13]=-dot(up,p)/ty;vp[14]=-dot(fw,p)*A+B;vp[15]=-dot(fw,p)
 const basis=new Float32Array([...right.map(x=>x*tx),...up.map(x=>x*ty),...fw])
 return {p,a,t,tx,ty,n,f,vp,basis,fw,right,up}
}
function shadowMat(p,sun,span,dep){
 let right=unit(cross([0,0,1],sun)),up=cross(sun,right),m=new Float32Array(16)
 for(let i=0;i<3;i++){m[i*4]=right[i]*2/span;m[i*4+1]=up[i]*2/span;m[i*4+2]=-sun[i]/dep}
 m[12]=-dot(right,p)*2/span;m[13]=-dot(up,p)*2/span;m[14]=dot(sun,p)/dep;m[15]=1
 return m
}
// 同一场景的着色器一起提交。在 CPU 整理实例时让驱动处理，按用处领走。
// 预备区只活到构造结束，未领取的程序在异常路径也要归还给驱动。
const linking=new WeakMap()
const shaderKey=(vs,fs,define='')=>vs+'/'+fs+':'+define
function linkProgram(gl,vs,fs,define=''){
 const p=gl.createProgram()
 try{
  for(const [key,type]of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
   let code='#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n'+define+JLShaders[key].replace('//COMMON',JLShaders['common.glsl'])
   let sh=gl.createShader(type)
   gl.shaderSource(sh,code);gl.compileShader(sh)
   gl.attachShader(p,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(p)
  return p
 }catch(e){gl.deleteProgram(p);throw e}
}
function warm(gl,specs){
 const ext=gl.getExtension('KHR_parallel_shader_compile')
 const map=new Map()
 const close=()=>{
  for(const p of map.values())gl.deleteProgram(p)
  map.clear();if(linking.get(gl)===map)linking.delete(gl)
 }
 try{
  for(const spec of specs)map.set(shaderKey(...spec),linkProgram(gl,...spec))
  gl.flush();linking.set(gl,map)
 }catch(e){close();throw e}
 return {close,parallel:!!ext,async ready(){
  if(!ext){await yieldWork();return}
  const start=time()
  for(const p of map.values())while(!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR)){
   if(gl.isContextLost())throw Error('显卡已释放着色器')
   if(time()-start>4400)return
   await nextFrame()
  }
 }}
}
function shader(gl,vs,fs,define=''){
 const bag=linking.get(gl),key=shaderKey(vs,fs,define)
 const p=bag?.get(key)||linkProgram(gl,vs,fs,define)
 bag?.delete(key)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
  const reason=(gl.getAttachedShaders(p)||[]).map(sh=>gl.getShaderInfoLog(sh)).join('\n')+'\n'+gl.getProgramInfoLog(p)
  gl.deleteProgram(p)
  throw Error(key+'\n'+reason)
 }
 const u={},samplers=['lut','tiles','atlas','sky','leafMap','grassMap','flagMap','shadowTex','zoneTex','scene','depthBuf','inkPage','paintMap','reflectMap','bounceMap','probeLut','localField41']
 gl.useProgram(p)
 const count=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)
 for(let i=0;i<count;i++){
  const info=gl.getActiveUniform(p,i)
  u[info.name]=gl.getUniformLocation(p,info.name)
  let n=samplers.indexOf(info.name);if(n!==-1)gl.uniform1i(u[info.name],n)
 }
 return {p,u}
}
function fastMode(mode){return ['outer','land','skin','ground','hall','stair','roof','frame','skyline'].includes(mode)}
function prepare(db,from=0,until=db.nodes.length){
 if(!from){
  db.dat=[]
  db.nodeGroups=db.meshes.map(()=>[])
 }
 for(let id=from;id<until;id++){
  let n=db.nodes[id]
  const [mid,k,f,mode,x,y,z,a,sx,sy,sz,r,act,tint,side]=n,m=db.meshes[mid],q=m.b
  let c=cos(a),s=sin(a),u=(q[0]+q[3])*sx*.5,v=(q[1]+q[4])*sy*.5
  let dx=abs(q[3]-q[0])*.5*sx,dy=abs(q[4]-q[1])*.5*sy,dz=abs(q[5]-q[2])*sz*.5
  let b=[x+c*u-s*v,y+s*u+c*v,z+(q[2]+q[5])*.5*sz,dx*abs(c)+dy*abs(s),dy*abs(c)+dx*abs(s),dz]
  let indoor=mode==='hall'?.749:mode==='stair'?.804:mode==='door'?.711:mode==='outer'||mode==='skin'?0:mode==='fit'||mode==='furn'||mode==='shelf'||mode==='near'||mode==='lamp'||mode==='read'||mode==='shut'||mode==='drape'?.95:0
  const data={id,mid,k,f,mode,x,y,z,a,sx,sy,sz,r,act,tint,side,b,rad:hypot(b[3],b[4],b[5]),indoor,base:f>0?.18+(f-1)*(k==='N'||k==='S'?3.514:3.96):0,fast:fastMode(mode),group:m.group,
   probe:0,proxy:m.proxy??-1,pane:m.pane||null,swap:m.swap||0,masked:!!m.marked,insideWindow:!!m.insideWindow}
  data.probe=db.meta.probes?.slots[k+'_'+f]||0
  if(data.probe)data.base=db.meta.probes.rows[data.probe*3][3]
  db.dat.push(data);db.nodeGroups[mid].push(data)
 }
}
const Dist={bloom:6.7,sprig:18,herb:36,car:30,carFar:592,land:5000,outer:1300,skin:580,roof:1400,ground:777,road:700,frame:580,hall:95,fit:52,door:85,stair:81,detail:32,near:11,furn:23,shelf:18,lamp:39,shut:9,read:9,drape:52,tree:64,leafFar:740,far:2300,meshfar:1300,plant:122,skyline:23500}
function inView(c,b,r){
 const dx=b[0]-c.p[0],dy=b[1]-c.p[1],dz=b[2]-c.p[2]
 let d=dx*c.fw[0]+dy*c.fw[1]+dz*c.fw[2]
 if(d+r<0||d-r>c.f)return false
 let h=dx*c.right[0]+dy*c.right[1]+dz*c.right[2]
 if(abs(h)>d*c.tx+r*(1.+.583*c.tx))return false
 let v=dx*c.up[0]+dy*c.up[1]+dz*c.up[2]
 return abs(v)<d*c.ty+r*(1.+.57*c.ty)
}
// 用 5 个视锥平面测试建筑的长方体。用缓冲带覆盖脚步与轻微转头。
// 长走廊、整片街区与山坡只看包围球会把身后大片场景交给显卡。
function clipAxes(c){
 const a=new Float64Array(5*7)
 for(let i=0;i<5;i++){
  const k=i*7,v=i<2?c.right:c.up,t=i<2?c.tx:i<4?c.ty:1
  const sign=i===4?0:(i%2)*2-1
  for(let j=0;j<3;j++){a[k+j]=c.fw[j]*t+v[j]*sign;a[k+j+3]=abs(a[k+j])}
  a[k+6]=hypot(a[k],a[k+1],a[k+2])
 }
 return a
}
function within(ax,b,x,y,z,margin){
 for(let i=0;i<35;i+=7){
  if(ax[i]*x+ax[i+1]*y+ax[i+2]*z+ax[i+3]*b[3]+ax[i+4]*b[4]+ax[i+5]*b[5]+margin*ax[i+6]<0)return false
 }
 return true
}
// 三排教学楼里，普通教室的东西向端墙、楼板和天花板是完整的。
// 见 teaching.klass 和 classes。只对这套有明确开口的房型使用，楼梯、公共厅、飞出墙体后退回通用剔除。
// 用视点到两组南窗、两个门洞和北墙上亮的宽松视锥过滤墙外物件。门永远按打开计算，镜面及两级阴影不裁。
function classGates(room,c,axes){
 if(!room||!room.name.startsWith('普通教室')||!/^T[123]$/.test(room.k))return null
 const [X,Y,Z,W,D,ang]=room.rect
 if(ang!==0||W<7||D<7||!room.h)return null
 const [x,y,z]=c.p,A=X-W*.5,B=X+W*.5,C=Y-D*.5,F=Y+D*.5
 const clear=min(x-A,B-x,y-C,F-y,z-Z,Z+room.h-z)
 // 后排环看时，第三人称相机经常停在离墙约 0.27 米的位置。
 // 靠近内墙时缩小允许的复用位移，始终留在墙内且保证开口的斜率分母为正。
 if(clear<.224)return null
 const planes=[]
 // 角度、视点和门框的预留量覆盖主批次允许复用的 .13 m 位移和 2.3° 转头。
 const gate=(face,lo,hi,z0,z1)=>{
  const d=face<0?y-C:F-y
  const x0=lo-x-.115,x1=hi-x+.115,h0=Z+z0-z-.115,h1=Z+z1-z+.115
  const reach=Math.hypot(Math.max(-x0,x1),d,Math.max(-h0,h1))
  for(let i=0;i<35;i+=7){
   const a=axes[i],b=axes[i+1],g=axes[i+2]
   if(a*(a<0?x0:x1)+b*face*d+g*(g<0?h0:h1)+(.225+.063*reach)*axes[i+6]<0)return
  }
  const low=t=>(t-.15)/(t<.15?d-.15:d+.15)
  const high=t=>(t+.15)/(t>-.15?d-.15:d+.15)
  planes.push(face,d-.17,low(x0),high(x1),low(h0),high(h1))
 }
 for(let u of [.267,.733])gate(-1,A+(u-.1735)*W,A+(u+.1735)*W,.898,3.121)
 gate(1,A+.479,A+1.717,0,2.808)
 gate(1,B-1.714,B-.476,0,2.808)
 gate(1,A+1.716,B-1.713,2.269,2.807)
 return {x:X,y:Y,z:Z+room.h*.5,w:W*.5+.24,d:D*.5+.24,h:room.h*.5+.24,planes,travel:min(.13,clear-.178)}
}
function passGate(h,b,x,y,z){
 if(abs(b[0]-h.x)<=h.w+b[3]&&abs(b[1]-h.y)<=h.d+b[4]&&abs(b[2]-h.z)<=h.h+b[5])return true
 const p=h.planes,dx=b[3]+.2,dy=b[4]+.2,dz=b[5]+.2
 for(let i=0;i<p.length;i+=6){
  const d=p[i]*y,far=d+dy
  if(far<p[i+1])continue
  const near=max(p[i+1],d-dy),a=p[i+2],q=p[i+3],j=p[i+4],k=p[i+5]
  if(x+dx<a*(a>0?near:far)||x-dx>q*(q<0?near:far))continue
  if(z+dz<j*(j>0?near:far)||z-dz>k*(k<0?near:far))continue
  return true
 }
 return false
}
// 先对紧凑数组做保守预选。
// 采用刷新周期的整数倍来出帧。用较短的一组间隔估计设备刷新，
// 避免偶发的长帧把 60 Hz 设备判断成 30 Hz。GPU 忙时仍由围栏让出主线程。
class Cadence{
 constructor(){
  this.times=new Float32Array(24);this.i=0;this.previous=0
  this.set(1000/60)
 }
 set(ms){
  this.period=ms
  const full=Math.max(1,Math.ceil(1000/(ms*63)))
  const low=Math.max(1,Math.ceil(1000/(ms*31.5)))
  this.active=1000/(ms*full);this.eco=1000/(ms*low)
  // 留出小幅时间戳抖动，但前一个回调不能误触发。
  this.fast=Math.max(13.86,ms*full-Math.min(ms*.36,3.3))
  this.slow=Math.max(29.73,ms*low-Math.min(ms*.36,3.3))
 }
 sample(t){
  const dt=t-this.previous;this.previous=t
  if(dt<3.4||dt>45)return
  const a=this.times
  a[this.i++]=dt
  if(this.i===a.length){
   this.i=0;a.sort()
   const unit=(a[4]+a[5]+a[6]+a[7])*.25
   // 丢了一半回调时也继续尝试下一次刷新，不能自己永久锁到半速。
   if(Math.abs(unit-this.period)>Math.max(.28,unit*.028))this.set(unit)
  }
 }
 gap(eco){
  // 低刷设备上即使估计值临时偏低，快速档也允许下一轮刷新。
  return eco?Math.min(39.9,this.slow):Math.min(19.3,this.fast)
 }
}
// 离开平移、视角或变焦余量前可复用。
// 预选只排除必定看不到的对象，保留原精确筛选顺序，供主视角、镜面、阴影各自使用。
class Candidates {
 constructor(data,delay=false){
  this.records=new Float64Array(data.length*13)
  this.bins=[];this.all=new Uint32Array(data.length)
  this.loaded=new Uint8Array(data.length);this.changes=0
  this.far=[]
  if(!delay)this.append(data,0,data.length)
 }
 append(data,from,until){
  const a=this.records,far=this.far
  for(let row=from;row<until;row++){
   const o=data[row]
   const i=o.id*13,b=o.b,t=o.mode
   a[i]=b[0];a[i+1]=b[1];a[i+2]=b[2];a[i+3]=o.rad+.255
   const origin=t==='tree'||t==='leafFar'||t==='car'||t==='carFar'
   a[i+4]=origin?o.x:b[0];a[i+5]=origin?o.y:b[1];a[i+6]=origin?o.z:b[2]
   a[i+7]=origin?0:b[3];a[i+8]=origin?0:b[4];a[i+9]=origin?6:b[5]
   a[i+10]=(Dist[t]||60)*(o.fast?-1:1)
   a[i+11]=t==='carFar'?Dist.car:t==='leafFar'?Dist.tree:t==='meshfar'?95:0
   a[i+12]=t==='near'?6.7:t==='furn'?11.6:t==='shelf'?12.6:t==='fit'?27:t==='land'||t==='skyline'||t==='far'||t==='lamp'||t==='read'||t==='shut'?-1:1e6
   if((o.fast||t==='leafFar'||t==='meshfar'||t==='plant'||t==='carFar'||t==='road')&&t!=='stair'&&t!=='hall'&&t!=='land'&&t!=='skyline'&&t!=='skin')far.push(o.id)
   this.all[o.id]=o.id
  }
  if(until===this.all.length)this.far=Uint32Array.from(far)
 }
 change(nodes,active){
  for(let i=0;i<nodes.length;i++)this.loaded[nodes[i].id]=active
  this.changes++
 }
 // 转头与框景时不必反复检查全校约七万件物体。以视点为中心多留 12 米，
 // 再加一次视锥复用的余量。原来的精确距离与视锥判定仍逐项执行。
 local(x,y,z,q,scale){
  const p=this.pool
  if(p&&p.rev===this.changes&&p.q===q&&max(abs(x-p.x),abs(y-p.y),abs(z-p.z))<=12)return p
  const ids=p?.ids||new Uint32Array(this.all.length),a=this.records
  const live=this.loaded
  let n=0
  for(let j=0;j<live.length;j++){
   if(this.changes&&!live[j])continue
   const i=j*13,k=a[i+10],upper=(k<0?-k:k*scale)+17
   const dx=abs(a[i+4]-x)-a[i+7]
   if(dx>upper)continue
   const dy=abs(a[i+5]-y)-a[i+8]
   if(dy>upper)continue
   const dz=abs(a[i+6]-z)-a[i+9]
   if(dz>upper||max(dx,dy,dz,0)+17<a[i+11]*scale)continue
   ids[n++]=j
  }
  return this.pool={ids,n,x,y,z,q,rev:this.changes}
 }
 list(c,pass,q,scale,span){
  if(this.off)return this.all
  if(pass===2)return this.far
  const a=this.records,x=c.p[0],y=c.p[1],z=c.p[2]
  const F=c.fw,U=c.up,R=c.right,fx=c.tx,fy=c.ty
  const B=this.bins[pass]??(this.bins[pass]={result:new Uint32Array(this.all.length)})
  const prior=B.cam,limit=pass===1?4.9:3.97
  if(prior&&this.changes===B.rev&&q===B.q&&hypot(prior.p[0]-x,prior.p[1]-y,prior.p[2]-z)<=limit){
   if(pass===1||c.f<=prior.f&&abs(prior.tx-fx)<=.027&&abs(prior.ty-fy)<=.027&&dot(prior.fw,F)>.9968&&dot(prior.up,U)>.9968&&dot(prior.right,R)>.9968)return B.selected
  }
  B.cam={...c,p:c.p.slice()};B.q=q;B.rev=this.changes
  let n=0
  const result=B.result
  const small=this.all.length<5000
  const p=small?null:this.local(x,y,z,q,scale)
  const total=small?this.all.length:p.n
  for(let z0=0;z0<total;z0++){
   const j=small?z0:p.ids[z0],i=j*13
   const d=max(abs(a[i+4]-x)-a[i+7],abs(a[i+5]-y)-a[i+8],abs(a[i+6]-z)-a[i+9],0)
   const maxD=a[i+10]
   if(d>(maxD<0?-maxD:maxD*scale)+limit||d+limit<a[i+11]*scale)continue
   if(pass===1){
    if(a[i+12]<0||d>a[i+12]+limit||d>span+max(7,a[i+2]-z)+2*limit)continue
   }else{
    const dx=a[i]-x,dy=a[i+1]-y,dz=a[i+2]-z,r=a[i+3]
    // 两个相邻单位观察轴的差长 <= 0.08，加上可能平移的距离。
    const error=limit+.0801*sqrt(dx*dx+dy*dy+dz*dz)+.001
    const depth=dx*F[0]+dy*F[1]+dz*F[2]
    if(depth+r< -error||depth-r>c.f+error)continue
    const h=dx*R[0]+dy*R[1]+dz*R[2]
    const v=dx*U[0]+dy*U[1]+dz*U[2]
    const e=.027*(abs(depth)+.59*r)
    if(abs(h)>depth*fx+r*(1.+.583*fx)+e+error*(1.027+fx))continue
    if(abs(v)>depth*fy+r*(1.+.57*fy)+e+error*(1.027+fy))continue
   }
   result[n++]=j
  }
  B.selected=result.subarray(0,n)
  return B.selected
 }
}
function context(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 if(!gl)throw Error('需要支持 WebGL 2 的浏览器。请打开硬件加速后重试。')
 return gl
}
JLShaders['print41.frag']="// 在低分辨率网格上作画。每格取对应的 2×2 几何样本，避免栏杆和细枝只命中一个点。\n// 贴图用本项目的 16 组明度色阶。墨线、半调和高光都在最后一次查色之前完成。\nin vec2 tex;\nuniform sampler2D scene;\nuniform sampler2D depthBuf;\nuniform sampler2D swatch41;\nuniform vec2 invSize;\nuniform vec2 zf;\nout vec4 pixel;\nconst float d4[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);\nconst vec3 luma41=vec3(.266,.627,.107);\nfloat paperDepth(vec2 p){return 1.-texture(depthBuf,p).r*(1.-zf.x/zf.y);}\nfloat lum41(vec3 v){return dot(v,luma41);}\nfloat swatchRow(vec3 c,float y,float noise){\n float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),diff=hi-lo;\n float spread=diff/max(.13,hi);\n float warmth=c.r-c.b;\n if(diff<.035+noise*.009||spread<.092){\n  if(warmth>.018)return 1.;\n  return warmth<-.019?2.:0.;\n }\n vec3 n=(hi-c)/diff;\n float hue=hi==c.r?n.b-n.g:hi==c.g?2.+n.r-n.b:4.+n.g-n.r;\n if(hue<0.)hue+=6.;\n if(hue<.262||hue>5.64)return spread>.465?3.:4.;\n if(hue<.809)return spread<.266?1.:spread>.585?5.:6.;\n if(hue<1.17)return spread<.296?1.:7.;\n if(hue<1.65)return 8.;\n if(hue<2.34)return 9.;\n if(hue<2.84)return 10.;\n if(hue<3.25)return spread<.26?2.:11.;\n if(hue<3.72)return spread<.255?2.:12.;\n if(hue<4.23)return spread<.235?2.:13.;\n return hue<5.?14.:15.;\n}\n// 软糖像素。天空按相机射线取样，云团、星点和校内角色始终处于相应的方向。\nuniform bool candy41;\nuniform mat3 ray41;\nuniform vec2 camXY41;\nuniform vec4 fair41; // time, dusk, eye Z, 整数天光段\nuniform vec4 friends41[4]; // 脚下的像素 xy、视深、图案单元大小\nuniform vec4 mood41; // 图号与场上反馈\nuniform float icons41;\nfloat seed41(vec2 p){\n vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1113,.0973));\n q+=dot(q,q.yzx+33.33);\n return fract((q.x+q.y)*q.z);\n}\nbool diamond41(vec2 p,float r){\n vec2 a=abs(p);\n return (a.x<.55&&a.y<=r)||(a.y<.55&&a.x<=r)||(a.x+a.y<min(r,2.05));\n}\n// 云底与绒边是两个不完全相同的轮廓。以整格描边，避免天空出现模糊渐变。\nfloat puff41(vec2 p,float var){\n vec2 h=p-vec2(-2.,1.);\n float core=length(h)-11.6;\n float l=min(length(p-vec2(-13.,-1.4))-7.6,length(p-vec2(-20.,-4.4))-4.);\n float r=min(length(p-vec2(10.,-.7))-8.9,length(p-vec2(19.,-4.))-4.6);\n float d=min(core,min(l,r));\n d=min(d,max(abs(p.x)-19.,abs(p.y+5.)-3.));\n if(var>.56){\n  d=min(d,length(p-vec2(-9.,7.))-4.);\n  d=min(d,length(p-vec2(6.,7.))-4.);\n }\n return d;\n}\nvec3 skyCandy41(vec3 dir){\n float dusk=fair41.y,now=fair41.x;\n float h=asin(clamp(dir.z,-1.,1.));\n float yaw=atan(dir.y,dir.x);\n float stepH=floor(clamp((h-.04)*18.,0.,11.)+.32)/11.;\n vec3 day=mix(vec3(1.,.95,.817),vec3(.669,.886,1.),smoothstep(.0,.39,stepH));\n day=mix(day,vec3(.384,.683,.963),stepH*.84);\n vec3 eve=mix(vec3(1.,.762,.592),vec3(.928,.547,.666),smoothstep(.02,.29,stepH));\n eve=mix(eve,vec3(.322,.287,.604),smoothstep(.198,1.01,stepH));\n vec3 col=mix(day,eve,dusk);\n // 9 个方位，每组有远云与近云。水平环绕接缝在云团间的空隙中。\n for(int j=0;j<2;j++){\n  float row=float(j),count=9.+row*5.;\n  float turn=(yaw*.15915494309+.5)*count-.129+.386*row+now*.00086;\n  float id=mod(floor(turn),count);\n  float f=seed41(vec2(id+1.,2.52+row));\n  float base=j==0?.328+.154*f:.128+.1*f;\n  if(j==0&&id<.5)base=.428;\n  vec2 p=vec2((fract(turn)-.5)*6.2831853/count,h-base);\n  p=floor(p*(j==0?157.:238.)/(.92+.15*f)+.5);\n  if(abs(p.x)>34.||abs(p.y)>18.)continue;\n  if(j==1)p*=1.26;\n  float d=puff41(p,f);\n  if(d>.49){\n   if(j==0&&diamond41(p-vec2(30.,6.),2.2))col=vec3(1.,.993,.731);\n   continue;\n  }\n  vec3 cream=mix(vec3(1.,.998,.91),vec3(1.,.82,.766),dusk);\n  vec3 shadow=mix(vec3(.837,.907,.968),vec3(.887,.597,.765),dusk);\n  vec3 r=d>-.6?mix(cream,shadow,.45):puff41(p-vec2(-.65,2.9),f)<.1?cream:shadow;\n  if(j==0&&(mod(id,3.)<1.5)){\n   vec2 m=p+vec2(1.,.0);m.x=abs(m.x);\n   if(length((m-vec2(8.,-2.))*vec2(.7,1.))<1.46)r=vec3(1.,.688,.693);\n   if((m.x==5.||m.x==4.)&&m.y>=-1.&&m.y<=1.)r=vec3(.38,.297,.416);\n   if((m.x<1.5&&m.y==-3.)||(m.x==2.&&m.y==-2.))r=vec3(.54,.361,.402);\n  }\n  col=mix(col,r,j==1?.71:1.);\n }\n vec2 grid=vec2(yaw*.15915494309*36.,h*6.1);\n float f=seed41(floor(grid)+.34);\n vec2 star=floor((fract(grid)-vec2(.23+.43*f,.25+.47*fract(5.*f)))*33.);\n if(h>.205&&f>(.915-.444*dusk)&&diamond41(star,1.3+floor(1.72*(.54+.46*sin(now*1.7+f*272.)))))col=vec3(1.,.969,.73);\n return col;\n}\n// 小动物使用场景深度，不能穿墙或盖在玩家、篮球上。阴影留在脚底，偶尔蹦出一颗桃心。\nvec3 friendCandy41(vec3 col,float depth){\n for(int i=0;i<4;i++){\n  if(float(i)>=icons41)break;\n  vec4 r=friends41[i];\n  vec2 p=(gl_FragCoord.xy-r.xy)/r.w;\n  if(abs(p.x)>12.||p.y< -2.8||p.y>35.5)continue;\n  float type=floor(mood41[i]);\n  float phase=fract(mood41[i]);\n  float beat=fract(.24*fair41.x+.233*type+.32);\n  float hop=phase>.55?1.+abs(sin(fair41.x*7.))*3.:beat>.79?sin((beat-.79)*14.959)*1.5:0.;\n  if(depth<r.z-.028-max(.0,-p.y*r.w)*.016)continue;\n  if(length(p*vec2(.105,.44))<=1.)col=mix(col,vec3(.242,.22,.371),.32);\n  vec2 d=floor(vec2(p.x+10.,p.y-floor(hop+.5)));\n  if(d.y<.0)continue;\n  if(d.y>25.){\n   vec2 h=floor(vec2(p.x-7.,p.y-31.-floor(hop+.5)));\n   float x=abs(h.x);\n   bool lobes=(x==1.||x==2.)&&h.y==2.;\n   if((phase>.55||beat>.70)&&((x<=3.&&h.y==1.)||(x<=3.&&x-h.y<=3.&&h.y<=0.)||lobes))\n    col=h==vec2(-2.,1.)?vec3(1.,.83,.804):vec3(1.,.367,.51);\n   continue;\n  }\n  if(d.x<0.||d.x>19.)continue;\n  vec4 ico=texelFetch(swatch41,ivec2(d.x+20.*type,32.+d.y),0);\n  if(ico.a>.5)col=ico.rgb*mix(vec3(1.),vec3(.953,.809,.891),fair41.y);\n }\n return col;\n}\nvec3 sugar41(vec3 c,float y,float p,vec4 L,vec4 Z,float row){\n vec3 ray=ray41*vec3(tex*2.-1.,1.);\n float depth=zf.x/p;\n if(texture(depthBuf,tex).r>.9999998)return skyCandy41(normalize(ray));\n float mid=dot(L,vec4(.25));\n vec4 rel=(vec4(p)-Z)/p;\n float nearRim=max(max(rel.x,rel.y),max(rel.z,rel.w));\n float ink=smoothstep(.067,.52,nearRim);\n float nearby=smoothstep(.00029,.018,p);\n float brighter=max(max(L.x,L.y),max(L.z,L.w))-y;\n float deep=smoothstep(.182,.51,brighter);\n float glint=smoothstep(.125,.48,y-mid);\n float high=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b));\n float spread=(high-low)/max(high,.15);\n float l=mix(y,mid,.405*(1.-smoothstep(.075,.228,abs(mid-y))));\n // 奶油高光、葡萄色线稿、薄荷树荫。细线和球场标线保留对比，避免满屏格纹。\n float tone=.048+l*.897+.087*sin(3.14159265*l)-.017*fair41.y;\n tone-=max(ink*(.149+.055*nearby),deep*.100)*(.48+.52*y);\n tone+=glint*.056;\n if(row>=8.&&row<=10.){\n  tone+=.055*(1.-smoothstep(.26,.85,l));\n  if(spread>.22&&l<.25&&row==9.)row=10.;\n }\n if(row==12.&&c.b>c.g)row=13.;\n if(row==1.&&spread<.141)row=0.;\n if(row==0.&&l>.52&&c.b>=c.r+.025)row=2.;\n float v=floor(clamp(tone,0.,1.)*13.+.5);\n float q=floor(v*(15./13.)+.4);\n vec3 outc=texelFetch(swatch41,ivec2(q,16.+row),0).rgb;\n // 只在校园水面高度、青色漫反射及相机向下三个条件相交时点亮小波纹。\n float z=fair41.z+ray.z*depth;\n if(ray.z<-.013&&abs(z+.31)<.12&&fair41.w>.5&&row>=10.&&row<=13.&&depth<88.){\n  vec2 w=ray.xy*depth+camXY41;\n  vec2 id=floor(w*vec2(.88,.57));\n  float h=seed41(id),flow=sin(h*78.+fair41.x*2.15);\n  vec2 a=fract(w*vec2(.88,.57))-vec2(.43+.32*h,.34+.32*fract(h*14.));\n  vec2 g=floor(a*vec2(12.,8.)+.5);\n  if(h>.82&&flow>.42&&diamond41(g,1.44+flow))outc=vec3(1.,.993,.804);\n  else if(h>.68&&abs(g.x)<2.&&g.y==0.)outc=mix(outc,vec3(.827,1.,.964),.59);\n }\n return friendCandy41(outc,depth);\n}\n\nvoid main(){\n vec2 X=vec2(2.*invSize.x,0.),Y=vec2(0.,2.*invSize.y);\n vec3 c=texture(scene,tex).rgb;\n float y=lum41(c);\n vec4 L=vec4(lum41(texture(scene,tex-X).rgb),lum41(texture(scene,tex+X).rgb),\n             lum41(texture(scene,tex+Y).rgb),lum41(texture(scene,tex-Y).rgb));\n float p=max(.00001,paperDepth(tex));\n vec4 Z=vec4(paperDepth(tex-X),paperDepth(tex+X),paperDepth(tex+Y),paperDepth(tex-Y));\n // 仅勾前景一侧，屏幕文字和交互控件保持全分辨率。\n vec4 rim=smoothstep(vec4(.054),vec4(.54),(vec4(p)-Z)/p);\n float nearInk=smoothstep(.00017,.008,p);\n float contour=max(max(rim.x,rim.y),max(rim.z,rim.w))*(.38+.62*nearInk);\n float brighter=max(max(L.x,L.y),max(L.z,L.w))-y;\n float interior=smoothstep(.122,.49,brighter);\n float litEdge=smoothstep(.105,.47,y-min(L.x,L.z))*(1.-contour);\n float mid=dot(L,vec4(.25));\n // 低对比面收敛至色块，轮廓保留明暗。4×4 有序抖动固定在屏幕像素格上。\n float soften=1.-smoothstep(.035,.128,abs(mid-y));\n float line=max(contour*.163,interior*.093);\n float ink=line*(.55+.45*smoothstep(.12,.58,y));\n float l=mix(y,mid,.235*soften);\n float tone=clamp((l-.46)*1.078+.481-ink+litEdge*.035,.0,1.);\n ivec2 xy=ivec2(gl_FragCoord.xy)&3;\n float grain=(d4[xy.x+xy.y*4]+.5)/16.-.5;\n float softCloud=1.-smoothstep(.00002,.00052,p);\n // 天空和低饱和玻璃共用蓝色系，湖水仍保留青绿。避免有序纹样同时切换色相和明度。\n float q=clamp(tone*15.+.5+grain*mix(.31,.56,softCloud)*(.86-.58*contour),0.,15.);\n float row=swatchRow(c,y,0.);\n if(p<.00020&&c.b>c.g&&c.b-c.r>.084&&c.g>c.r)row=13.;\n if(row==12.&&c.b-c.g>.064&&c.b>c.g)row=13.;\n if(candy41){pixel=vec4(sugar41(c,y,p,L,Z,row),1.);return;}\n pixel=texelFetch(swatch41,ivec2(int(q),int(row)),0);\n}\n"
function initial(gl,db){
 const specs=[['world.vert','world.frag'],['depth.vert','depth.frag'],['screen.vert','sky.frag'],['screen.vert','grade.frag']]
 if(db.meta.lod&&!new URLSearchParams(location.search).has('classic'))specs.push(['world.vert','world.frag','#define SOLID_PASS 1\n'])
 if(JLArt.pixel)specs.push(['screen.vert','print41.frag'])
 return warm(gl,specs)
}
// furniture.plant 的两个共享原型。只在解包完、压紧到 GPU 之前重排枝叶。
// 每组 18 顶点、14 三角，茎由五棱柱减为三棱柱，叶子的左右弧面各得四个三角。
function potLeaves41(buf,m){
 if(m.n!==538||m.i!==1326||m.o!==m.i||m.proxy!==undefined)return false
 const f=new Float32Array(buf,m.off,m.n*7),bytes=new Uint8Array(buf,m.off,m.n*28)
 const index=new Uint32Array(buf,m.off+m.n*28,m.i)
 const lily=m.name==='盆栽/lily'
 for(let i=160;i<538;i+=18){
  if(bytes[28*i+15]!==168||abs(f[7*i+2]-.24)>.009)return false
  const leaf=bytes[28*(i+10)+15]
  if(leaf<171||leaf>175)return false
 }
 function write(i,x,y,z,nx,ny,nz,slot,u,v,value){
  const j=i*7,b=i*28,n=127/sqrt(nx*nx+ny*ny+nz*nz)
  f[j]=clamp(x,m.b[0],m.b[3]);f[j+1]=clamp(y,m.b[1],m.b[4]);f[j+2]=clamp(z,m.b[2],m.b[5])
  bytes[b+12]=Math.round(n*nx);bytes[b+13]=Math.round(n*ny);bytes[b+14]=Math.round(n*nz);bytes[b+15]=slot
  f[j+4]=u;f[j+5]=v
  bytes[b+24]=Math.round(value*.894);bytes[b+25]=Math.round(value);bytes[b+26]=Math.round(min(255,value*1.037))
  bytes[b+27]=255
 }
 let offset=444
 for(let i=160;i<m.n;i+=18){
  // 原始茎下端与上端各有五个圆周点，取均值得到原根点和枝向。
  let x=0,y=0,h=0
  for(let k=0;k<5;k++){let n=(i+5+k)*7;x+=f[n];y+=f[n+1];h+=f[n+2]}
  x*=.2;y*=.2;h*=.2
  const radius=sqrt(x*x+y*y),c=x/radius,s=y/radius,d=radius/.54
  const slot=bytes[28*(i+10)+15],j=(i-160)/18
  const wave=sin(j*3.71),angle=j*1.76
  const root=.447*d,base=h-.034,span=.85*d
  const bend=.212+.069*wave,drop=.082+.247*cos(angle)
  const width=(lily?.231:.317)*span*(.958+.165*sin(angle))
  const twist=sin(2.27*j)*.623
  for(let k=0;k<3;k++){
   const a=k*2*PI/3+.41,nx=cos(a),ny=sin(a)
   write(i+k,.04*c+nx*.009,.04*s+ny*.009,.24,nx,ny,0,168,0,0,164)
   write(i+k+3,root*c+nx*.005,root*s+ny*.005,base+.002,nx,ny,0,168,0,1,221)
   const u=i+k,v=i+(k+1)%3
   index.set([u,v,v+3,u,v+3,u+3],offset);offset+=6
  }
  for(let side=-1;side<=1;side+=2){
   const v=i+(side<0?6:12)
   for(let k=0;k<6;k++){
    const t=k===0?0:k<3?.284:k<5?.667:1
    const edge=k===2||k===4
    const l=edge?(k===2?.896:.814)*side:0
    const z=base+span*t*(bend*4*(1.-t)-drop)+width*(l*twist-.298*abs(l))
    const a=root+t*span,off=width*(l+.19*wave*t*t)
    const up=1.,nu=drop-4*bend*(1.-2*t),nv=-twist+side*(edge?.421:.109)
    const tint=clamp(183+52*t+16*wave-(edge?11:0),122,255)
    write(v+k,c*a-s*off,s*a+c*off,z,c*nu-s*nv,s*nu+c*nv,up,slot,-64+t,l,tint)
   }
   index.set([v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4,v+3,v+5,v+4],offset);offset+=12
  }
 }
 return offset===m.i
}
// 局部照度图，WebGL2 合并纹理单元 16。9/10 留给原画面和深度。
// 进入教室、翻书或沿湖位移时才更新，摄像机转头、帘灯插值都不重建。
class LocalLight41{
 constructor(r){
  this.r=r
  const db=r.db
  this.rooms=new Map()
  for(const q of db.rooms)if(/^T[123]$/.test(q.k)&&q.name.startsWith('普通教室')&&!q.rect[5])
   this.rooms.set(q.id,{windows:[],seats:[],books:[],piles:[],pots:[]})
 }
 index(a,i){
  const q=this.rooms.get(a.r)
  if(!q)return
  if(a.type==='curtain')q.windows.push(i)
  if(a.type==='seat')q.seats.push(a)
  if(a.type==='book')q.books.push(i)
 }
 data(){
  const db=this.r.db
  if(this.forest)return
  this.forest=[];this.columns=[]
  // 已建立的原型索引；避免访问手机端被压紧的原始节点表。
  for(let i=0;i<db.meshes.length;i++){
   const name=db.meshes[i].name
   if(name.startsWith('书摞/')){
    for(const m of db.nodeGroups[i])this.rooms.get(m.r)?.piles.push(m)
   }else if(name==='盆栽/lily'){
    for(const m of db.nodeGroups[i])if(abs(m.sx-.444)<.0001)this.rooms.get(m.r)?.pots.push(m)
   }else if(name.startsWith('树影/')){
    for(const m of db.nodeGroups[i])if(m.x>6&&m.y<147&&m.y>-154)this.forest.push(m)
   }else if(name.startsWith('临湖格构柱/')){
    for(const m of db.nodeGroups[i])if(m.k==='P')this.columns.push(m)
   }
  }
 }
 upload(rec,w,h,bytes,repeat){
  const g=this.r.gl,t=g.TEXTURE_2D
  if(!rec.tex){
   rec.tex=g.createTexture()
   g.bindTexture(t,rec.tex)
   g.texParameteri(t,g.TEXTURE_WRAP_S,repeat?g.REPEAT:g.CLAMP_TO_EDGE)
   g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
   g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR)
   g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR)
   g.texStorage2D(t,1,g.RGBA8,w,h)
  }else g.bindTexture(t,rec.tex)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
  g.texSubImage2D(t,0,0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,bytes)
 }
 school(rr,q){
  const size=384,rec=this.desk||={bytes:new Uint8Array(size*size*4)}
  const r=this.r,states=r.w.states,acts=r.db.actions
  const [x,y,z,w,d]=rr.rect
  const a=q.windows[0],b=q.windows[1]
  this.left=states[a].val;this.right=states[b].val
  let pages=0
  for(const i of q.books)pages=pages*2+Number(!!states[i].on)
  if(rec.id!==rr.id||rec.pages!==pages){
   this.data()
   const map=rec.bytes,kx=size/w,ky=size/d
   map.fill(0)
   // 脚垫、桌椅下方、纸堆、开合书本各用一通道。输入是原型米制坐标。
   function stamp(p,s,c,u,v,hx,hy,edge,power,ch){
    const rx=(p[0]+c*u-s*v-x)*kx+size*.5-.5,ry=(p[1]+s*u+c*v-y)*ky+size*.5-.5
    const dx=(abs(c)*hx+abs(s)*hy+edge)*kx,dy=(abs(c)*hy+abs(s)*hx+edge)*ky
    const l=max(0,Math.ceil(rx-dx)),r=min(size-1,Math.floor(rx+dx))
    const low=max(0,Math.ceil(ry-dy)),high=min(size-1,Math.floor(ry+dy))
    for(let j=low;j<=high;j++){
     const py=(j-ry)/ky
     for(let i=l;i<=r;i++){
      const px=(i-rx)/kx,a=max(0,abs(c*px+s*py)-hx),b=max(0,abs(c*py-s*px)-hy)
      const t=max(0,1-(a*a+b*b)/(edge*edge))
      const n=(j*size+i)*4+ch
      map[n]=max(map[n],t*t*power)
     }
    }
   }
   for(const seat of q.seats){
    const p=seat.p,s=sin(seat.a),c=cos(seat.a)
    stamp(p,s,c,.408,-.04,.132,.224,.344,232,1)
    stamp(p,s,c,-.014,-.021,.115,.149,.221,194,1)
    for(const side of [-1,1]){
     stamp(p,s,c,.424,side*.266,.182,.016,.107,168,0)
     stamp(p,s,c,.002,side*.173,.126,.011,.079,154,0)
     for(const u of [.226,.622,-.128,.13])stamp(p,s,c,u,side*(u>.2?.266:.173),.029,.019,.059,255,0)
    }
   }
   for(const m of q.piles){
    const p=[m.x,m.y],s=sin(m.a),c=cos(m.a),sc=m.sx,i=+r.db.meshes[m.mid].name.slice(3)
    stamp(p,s,c,.004,-.008,.114*sc,.084*sc,.042,255,2)
    if(i===2||i===5){
     stamp(p,s,c,-.096*sc,.268*sc,.098*sc,.095*sc,.032,160,2)
     stamp(p,s,c,.081*sc,.354*sc,.023,.022,.047,255,2)
    }else if(i===0)stamp(p,s,c,-.013*sc,-.358*sc,.09*sc,.032*sc,.031,213,2)
    else stamp(p,s,c,-.065*sc,-.188*sc,.126*sc,.091*sc,.026,155,2)
   }
   for(const i of q.books){
    const page=acts[i],open=states[i].on
    stamp(page.p,sin(page.a),cos(page.a),0,open?0:.083,.124,open?.18:.096,.036,249,3)
   }
   // 窗台位于无座的南缘，复用书影通道。两本小书与原 termroom.wallstrip 同样的生成规则。
   for(const m of q.pots)stamp([m.x,m.y],0,1,0,0,.036,.036,.066,239,3)
   const seed=11*Number(rr.k[1])+47*rr.f+Number(rr.id.slice(-2))-1
   if(seed%3===0||rr.id==='T1-3-10'){
    for(const n of q.windows){
     const [cx,cy]=acts[n].p
     for(let i=0;i<1+seed%2;i++)stamp([cx-.753+i*.367,cy-.217],sin(.082),cos(.082),0,0,.129,.081,.043,217,2)
    }
   }
   this.upload(rec,size,size,map,false)
   rec.id=rr.id;rec.pages=pages
  }
  return rec.tex
 }
 shore(x,y){
  // 柱坐标上只存三行：真实岸距与树高，最近楼轮廓，后方较高的建筑。
  // 每个方位取决于相机位置，反射高度留到片元按水上视线求解。
  const N=768,K=N/(2*PI),now=this.r.clock||0
  let rec=this.lake
  if(!rec){
   this.data()
   const X=new Float32Array(N),Y=new Float32Array(N)
   for(let i=0;i<N;i++){X[i]=cos(i/K);Y[i]=sin(i/K)}
   rec=this.lake={bytes:new Uint8Array(N*24),X,Y,bank:new Float32Array(N),near:new Float32Array(N/16),far:new Float32Array(N/16)}
  }
  const delta=abs(x-rec.x)+abs(y-rec.y)
  // 两次跨步间只过渡最终反射色，不把树高与窗距合成不存在的楼体。
  this.right=0
  if(rec.tex&&delta<.44){
   this.left=clamp((now-rec.changed)*9.,0,1)
   return rec.tex
  }
  this.left=rec.tex&&delta<1.12&&now>=rec.changed ? .19 : 1
  rec.changed=now-this.left/9
  rec.x=x;rec.y=y
  const {bytes:map,X,Y,bank,near,far}=rec
  map.copyWithin(N*12,0,N*12)
  map.fill(0,0,N*12);bank.fill(0);near.fill(1000);far.fill(0)
  const db=this.r.db
  function segment(p,q,height,kind){
   const a=p[0]-x,b=p[1]-y,c=q[0]-x,d=q[1]-y
   const u=c-a,v=d-b,t=a*v-b*u
   if(abs(t)<.00001)return
   const f=atan2(b,a)*K,g=f+atan2(t,a*c+b*d)*K
   for(let j=Math.ceil(min(f,g));j<=max(f,g);j++){
    const i=(j+N)%N,dist=t/(X[i]*v-Y[i]*u)
    if(!(dist>.01&&dist<253))continue
    if(!height){
     // 实际水岸环均顺时针。只取最先离水的截面，避免把后方另一湖当作前景岸。
     if(t<0&&(!bank[i]||bank[i]>dist||bank[i]<1.23&&dist>3.2)&&!(dist<1.23&&bank[i]>3.2))bank[i]=dist
     continue
    }
    if(dist<bank[i]-.8||dist<1)continue
    let n=4*(i+N)
    if(map[n]&&dist>map[n]){
     n+=4*N
     if(map[n]&&dist*map[n+1]>height*4*map[n])continue
    }else if(map[n]&&map[n+1]>height*4){
     const m=n+4*N
     for(let k=0;k<4;k++)map[m+k]=map[n+k]
    }
    map[n]=Math.round(dist);map[n+1]=height*4;map[n+2]=kind
    map[n+3]=max(35,min(241,151+64*(X[i]*v-Y[i]*u)/max(.01,sqrt(u*u+v*v))))
   }
  }
  function ring(pts,h,k){for(let j=0;j<pts.length;j++)segment(pts[j],pts[(j+1)%pts.length],h,k)}
  const waters=y>100&&abs(x-155)<30?scope.JLKoiBanks:scope.JLLakeBanks
  for(const pts of waters?.rings||[])ring(pts,0,0)
  for(let i=0;i<N;i++){
   const d=bank[i],k=i>>4
   map[4*i]=Math.round(d)
   if(d){near[k]=min(near[k],d-.95);far[k]=max(far[k],d+42)}
  }
  for(const id of ['A','C','P','G','L','U','Y','T1','T2']){
   const b=db.buildings[id]
   if(b)ring(b.p,id==='C'?38.5:id==='P'?13.5:b.floors*3.96+.54,id==='C'?225:id==='P'?115:69)
  }
  // 源码/lakeside.py，朝湖三层折角长窗附在办公楼南侧。
  ring([[234.53,72],[234.53,68.875],[237,66.132],[242,64.194],[249.86,63.107],[257.22,63.352],[263.51,65.185],[268.32,68.731],[269.22,72]],12.55,115)
  for(const m of this.columns)segment([m.x-.87,m.y-.87],[m.x+.87,m.y+.87],m.z+m.b[5]*2,166)
  for(const m of this.forest){
   const ax=m.x-x,ay=m.y-y,d2=ax*ax+ay*ay
   if(d2>153*153||d2<2.3)continue
   const dist=sqrt(d2),f=atan2(ay,ax)*K,h=m.b[2]+m.b[5],span=max(.57,min(.85,m.b[3]*.67/dist)*K)
   if(h<1.4)continue
   const first=Math.ceil(f-span)+N,last=Math.floor(f+span)+N
   if((first>>4)===(last>>4)){
    const k=(first%N)>>4
    if(dist<near[k]||dist>far[k])continue
   }
   for(let j=first;j<=last;j++){
    const i=j%N,n=i*4
    if(dist<bank[i]-.95||dist>bank[i]+42||!bank[i])continue
    const v=(j-N-f)/span,high=h*(1-.31*v*v)
    if(map[n+1]&&high*4*map[n+1]<=map[n+2]*dist)continue
    map[n+1]=Math.round(dist);map[n+2]=high*4;map[n+3]=clamp(146-57*v+42*(m.tint-1),48,252)
   }
  }
  this.upload(rec,N,6,map,true)
  return rec.tex
 }
 bind(c){
  const r=this.r,g=r.gl,rr=r.room,q=this.rooms.get(rr?.id)
  const [x,y,z]=c.p
  this.mode=0
  g.activeTexture(g.TEXTURE0+16)
  let tex=r.tex[6]
  if(q&&q.windows.length===2&&q.seats.length){
   this.mode=1;tex=this.school(rr,q)
  }else if(z>-.34&&z<80&&!rr&&((x>24&&x<368&&y>-114&&y<96&&(x>126||y<4))||(abs(x-155)<31&&abs(y-120)<27))){
   this.mode=2;tex=this.shore(x,y)
  }
  g.bindTexture(g.TEXTURE_2D,tex)
 }
}
// 校景38室外球台。只在实际加载相应分区时加工共享原型的临时副本。
// 复用钢丝网格着色器，转正 UV 形成方形网孔。台面改用细纹喷涂，保留红腿、边框、朝向和碰撞。
function net41(buf,m){
 if(m.n!==680||m.i!==1560)return
 const u=new Uint8Array(buf,m.off,m.n*28),v=new Float32Array(buf,m.off,m.n*7)
 const wires=[],blue=[]
 for(let i=0;i<m.n;i++){
  const k=u[i*28+15]
  if(k===215)blue.push(i)
  if(k===127&&v[i*7+2]>.762&&abs(v[i*7+1])<.007)wires.push(i)
 }
 if(wires.length!==24||blue.length!==24)return
 for(const i of wires){
  const b=i*7,x=(v[b]+.77)*64/(1.54*9.374),z=(v[b+2]-.765)*7/(.15*9.374)
  u[i*28+15]=238;v[b+4]=.5*(x+z);v[b+5]=.5*(x-z)
 }
 for(const i of blue)u[i*28+15]=251
 m.solid=false
}
class Engine{
 static async open(canvas,db,walk,q,progress){
  const stage=initial(context(canvas),db)
  try{
   const visible=new Candidates(db.nodes,true),n=db.nodes.length,compact=iosWeb(db)
   if(compact)db.basketNodes=[]
   let t=time()
   for(let i=0;i<n;i+=1024){
    const end=min(n,i+1024)
    prepare(db,i,end)
    visible.append(db.dat,i,end)
    if(compact){
     // 碰撞、渲染和门均使用已解出的稳定索引。独练只需要篮架原始行。
     // 每次建索引即归还 1024 行，避免进楼时继续保留完整的第二份节点表。
     for(let j=i;j<end;j++){
      const row=db.nodes[j],name=db.meshes[row[0]].name
      if(name==='场边篮架'||name==='移动篮架')db.basketNodes.push(row)
      db.nodes[j]=null
     }
    }
    if(time()-t>10){
     progress?.(end/n)
     await yieldWork();t=time()
    }
   }
   if(compact){
    // 兼容显式查阅原始场景的工具，按需还原。正常游玩不再读取整表。
    Object.defineProperty(db,'nodes',{enumerable:true,configurable:true,get(){
     const rows=this.dat.map(o=>{
      const a=[o.mid,o.k,o.f,o.mode,o.x,o.y,o.z,o.a,o.sx,o.sy,o.sz,o.r,o.act,o.tint]
      if(o.side!==undefined)a.push(o.side)
      return a
     })
     Object.defineProperty(this,'nodes',{value:rows,writable:true,enumerable:true,configurable:true})
     return rows
    }})
   }
   await stage.ready()
   await yieldWork()
   const r=new Engine(canvas,db,walk,q,visible)
   r.parallel=stage.parallel
   return r
  }finally{stage.close()}
 }
 constructor(canvas,db,walk,quality=1,visible=null){
  const gl=this.gl=context(canvas)
  this.canvas=canvas;this.db=db;this.w=walk;this.q=quality;this.pixelScale=1
  this.parts=new Map();this.queue=[];this.inflight=0;this.gbufs=[];this.tex=[];this.ticks=0;this.lastLoad=0
  this.stale=1;this.nearStale=1;this.shadowAnchor=[-5000,0,0];this.fog=0;this.dusk=0;this.sun=unit(db.sun)
  this.clock=0;this.vram=0;this.stats={draws:0,tri:0};this.calls=[];this.limit=1048576*130
  const dbg=gl.getExtension('WEBGL_debug_renderer_info')
  this.device=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  this.integrated=!db.meta.mobi&&(/Intel|Mesa|SwiftShader|llvmpipe|Software|Mobile|Mali|Adreno|Apple|WebGL/i.test(this.device)||(navigator.deviceMemory||8)<=4)
  this.iosWeb=iosWeb(db)
  this.spare=false;this.superN=0;this.sampling=0
  this.aniso=gl.getExtension('EXT_texture_filter_anisotropic')
  this.primary=shader(gl,'world.vert','world.frag')
  this.depth=shader(gl,'depth.vert','depth.frag')
  this.dome=shader(gl,'screen.vert','sky.frag')
  this.grade=shader(gl,'screen.vert','grade.frag')
  this.proj=gl.createVertexArray()
  this.inst=gl.createBuffer()
  if(!visible)prepare(db)
  if(this.iosWeb){
   this.noSample=true
   this.shelves=db.dat.filter(o=>o.group==='books')
  }
  this.visible=visible||new Candidates(db.dat)
  this.lod=!!db.meta.lod
  this.portals=this.lod&&!db.meta.mobi&&!new URLSearchParams(location.search).has('nocut')
  this.narrow=!db.meta.mobi&&!new URLSearchParams(location.search).has('wideindex')
  // 普通墙面与课桌没有 alpha 镂空，分开后可以在绘色之前完成深度拒绝。
  if(this.lod&&!new URLSearchParams(location.search).has('classic')){
   this.wall=shader(gl,'world.vert','world.frag','#define SOLID_PASS 1\n')
   this.solid=[];this.cut=[];this.order=new Float32Array(db.meshes.length)
  }
  const size=this.iosWeb?8192:max(2048,db.dat.length)
  this.buff=new Float32Array(12*size)
  this.batch=db.meshes.map(()=>({n:0,h:0}))
  const cap=db.nodeGroups.map(x=>x.length)
  for(let i=0;i<db.meshes.length;i++){
   const j=db.meshes[i].proxy
   if(j!=null)cap[j]+=db.nodeGroups[i].length
  }
  this.all=cap.map(n=>new Int32Array(n))
  this.counters=new Int32Array(db.meshes.length)
  this.instOffset=new Int32Array(db.meshes.length)
  this.sortAnchor=new Int32Array(db.meshes.length)
  this.faces=0
  this.makeMats()
  try{this.createShadow()}catch(e){
   if(!this.q||gl.isContextLost())throw e
   this.quality(0)
  }
  this.ink=null
 }
 activate(slot,target=0){
  const g=this.gl
  g.activeTexture(g.TEXTURE0+slot)
  if(!this.tex[slot])this.tex[slot]=g.createTexture()
  if(!this.tex[slot])throw Error('纹理建立失败')
  const t=target||g.TEXTURE_2D
  g.bindTexture(t,this.tex[slot]);return t
 }
 makeMats(){
  const g=this.gl,db=this.db,T=this.activate(0)
  let l=new Float32Array(256*4*4)
  for(let i=0;i<db.materials.length;i++){
   let m=db.materials[i]
   l.set([...m.c,m.a],i*4)
   l.set([m.tex,m.scale,m.mix,m.kind],(256+i)*4)
   l[(768+i)*4]=m.line||0
   l.set([m.rough,m.metal,m.emit,m.effect],(512+i)*4)
  }
  this.hasNet41=db.materials.length===251&&db.materials[238].kind===10&&db.materials[215].name==='深场蓝'
  if(this.hasNet41){
   l.set([.149,.274,.462,1.],251*4)
   l.set([1,1.315,.113,0],(256+251)*4)
   l.set([.48,.092,0,0],(512+251)*4)
  }
  g.texImage2D(T,0,g.RGBA32F,256,4,0,g.RGBA,g.FLOAT,l)
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(T,g.TEXTURE_MAG_FILTER,g.NEAREST)
  for(let i of [4,5,6,12,13,14]){
   const t=this.activate(i)
   g.texImage2D(t,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
   g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR)
  }
 }
 async radiance(){
  const g=this.gl,d=this.db.meta.probes,p=this.activate(15)
  const table=d?new Float32Array(d.rows.flat()):new Float32Array(12)
  g.texImage2D(p,0,g.RGBA32F,3,table.length/12,0,g.RGBA,g.FLOAT,table)
  g.texParameteri(p,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(p,g.TEXTURE_MAG_FILTER,g.NEAREST)
  if(!d||this.packed)return
  const im=new Uint8Array(await decompress('bake'))
  if(im.length!==d.size*d.size*4)throw Error('光照图与工程不匹配')
  const t=this.activate(14)
  const flip=g.getParameter(g.UNPACK_FLIP_Y_WEBGL);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
  if(this.db.meta.lightWeb){
   // 四个通道按平面压缩。共享内存设备只拼一条 64 行的上传带，
   // 2048² 光场不再同时持有两份 16 MiB 的字节数组。
   const w=d.size,n=w*w,rows=this.iosWeb?min(w,64):w,b=new Uint8Array(rows*w*4)
   if(rows<w)g.texImage2D(t,0,g.RGBA8,w,w,0,g.RGBA,g.UNSIGNED_BYTE,null)
   for(let y=0;y<w;y+=rows){
    const h=min(rows,w-y)
    for(let j=0;j<4;j++){
     const start=n*j+y*w,end=start+w*h
     for(let k=start,o=j;k<end;k++,o+=4)b[o]=im[k]
    }
    if(rows<w)g.texSubImage2D(t,0,0,y,w,h,g.RGBA,g.UNSIGNED_BYTE,b)
    else g.texImage2D(t,0,g.RGBA8,w,w,0,g.RGBA,g.UNSIGNED_BYTE,b)
   }
  }else g.texImage2D(t,0,g.RGBA8,d.size,d.size,0,g.RGBA,g.UNSIGNED_BYTE,im)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,flip)
  g.texParameteri(t,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR)
 }
 async nativeTextures(){
  const g=this.gl,w=scope.JLNativeMaps,ext=g.getExtension('EXT_texture_compression_bptc')
  if(!w||!ext||new URLSearchParams(location.search).has('rgba')||!this.db.meta.probes)return false
  const fmt=ext.COMPRESSED_RGBA_BPTC_UNORM_EXT,arr=g.TEXTURE_2D_ARRAY
  const clear=()=>{
   for(let i of [1,2,4,14]){
    if(this.tex[i])g.deleteTexture(this.tex[i])
    this.tex[i]=null
   }
  }
  const err=place=>{const e=g.getError();if(e)throw Error(place+' · '+e)}
  try{
   if(!fmt||w.bake.w!==this.db.meta.probes.size||w.tiles.layers!==21)return false
   const regular=await imgset('bc7/natural')
   for(const [slot,name,wrap]of [[1,'tiles',true],[14,'bake',false],[4,'leaf',true],[2,'atlas',false]]){
    const s=w[name],t=slot===1?arr:g.TEXTURE_2D
    // 先拼好每个 mip 层，再一次上传整个层。Firefox 不必在分片上传前将纹理逐页清零。
    // 每次只展开两个小块，最大临时数组等于一张纹理的完整压缩体积。
    const levels=Array.from({length:s.levels},(_,level)=>{
     const w=max(1,s.w>>level),h=max(1,s.h>>level)
     const stride=4*Math.ceil(w/4),layerSize=stride*(4*Math.ceil(h/4))
     return {w,h,stride,layerSize,data:new Uint8Array(layerSize*s.layers),have:0}
    })
    for(let k=0;k<s.blobs.length;k+=2){
     await Promise.all(s.blobs.slice(k,k+2).map(async([key,size,slices])=>{
      const bytes=new Uint8Array(await decompress(key))
      if(bytes.byteLength!==size)throw Error('尺寸不符 '+key)
      let off=0
      for(const [layer,level,y,h,n]of slices){
       const v=levels[level]
       v.data.set(bytes.subarray(off,off+n),layer*v.layerSize+y*v.stride)
       v.have+=n;off+=n
      }
      if(off!==size)throw Error('贴图切片 '+key)
     }))
    }
    this.activate(slot,t)
    if(!wrap){g.texParameteri(t,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)}
    g.texParameteri(t,g.TEXTURE_MIN_FILTER,s.levels>1?g.LINEAR_MIPMAP_LINEAR:g.LINEAR)
    g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR)
    g.texParameteri(t,g.TEXTURE_MAX_LEVEL,s.levels-1)
    if(this.aniso&&s.levels>1)g.texParameterf(t,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,this.q>1?4:2)
    for(let level=0;level<s.levels;level++){
     const v=levels[level]
     if(v.have!==v.data.length)throw Error('缺少像素 '+name)
     if(slot===1)g.compressedTexImage3D(t,level,fmt,v.w,v.h,s.layers,0,v.data)
     else g.compressedTexImage2D(t,level,fmt,v.w,v.h,0,v.data)
     v.data=null
    }
    g.flush()
    await yieldWork()
   }
   g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
   for(const [j,image]of [[3,regular[0]],[5,regular[1]],[6,regular[2]]]){
    let t=this.activate(j);g.texImage2D(t,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,image)
    this.filters(t,j===6)
    if(j===3)g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    g.flush();await yieldWork()
   }
   // 切勿在每个压缩层之后 getError 等待驱动。末尾统一检查，失败仍走兼容贴图。
   const done=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(done)try{
    g.flush()
    const start=time()
    while(time()-start<2700&&!g.isContextLost()&&g.clientWaitSync(done,0,0)===g.TIMEOUT_EXPIRED)await nextFrame()
   }finally{g.deleteSync(done)}
   err('压缩贴图和天空')
   this.textureMB=Object.values(w).reduce((s,m)=>s+m.size,0)/1048576
   return true
  }catch(e){
   if(g.isContextLost())throw e
   this.mapFallback=String(e)
   console.warn('当前浏览器改用兼容贴图',String(e));clear()
   return false
  }finally{g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)}
 }
 // 网页版同组图片共享网络包。按图解码、上传后释放，避免同时解码
 // 整套墙砖、字图、天空和树冠。材质层序、分辨率和 mip 都保持原值。
 async iosImages(){
  const g=this.gl,T=g.TEXTURE_2D_ARRAY
  const tiles=await loadFile('tiles')
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
  for(let i=0;i<tiles.length;i++){
   const im=await scope.JLHttp.picture(tiles[i]),dim=im.width
   this.activate(1,T)
   if(!i)g.texStorage3D(T,Math.floor(Math.log2(dim))+1,g.RGBA8,dim,dim,tiles.length)
   g.texSubImage3D(T,0,0,0,i,dim,dim,1,g.RGBA,g.UNSIGNED_BYTE,im)
   im.removeAttribute('src')
  }
  this.filters(T)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
  for(const [key,slots] of [['graphic',[2,3,6]],['foliage',[4,5]]]){
   if(key==='foliage'&&!this.db.meta.foliage)continue
   const urls=await loadFile(key)
   for(let i=0;i<slots.length;i++){
    const im=await scope.JLHttp.picture(urls[i]),j=slots[i],t=this.activate(j)
    g.texImage2D(t,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,im)
    im.removeAttribute('src')
    this.filters(t,j===2||j===6)
    if(j===3)g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    if(j===2||j===4){g.flush();await yieldWork()}
   }
  }
 }
 async images(){
  const g=this.gl
  if(!this.packed&&this.iosWeb&&scope.JLHttp?.picture)await this.iosImages()
  else if(!this.packed){
  let [tiles,misc,green]=await Promise.all([imgset('tiles'),imgset('graphic'),this.db.meta.foliage?imgset('foliage'):null])
  let T=this.activate(1,g.TEXTURE_2D_ARRAY)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
  const dim=tiles[0].width
  g.texStorage3D(T,Math.floor(Math.log2(dim))+1,g.RGBA8,dim,dim,tiles.length)
  for(let i=0;i<tiles.length;i++){
   g.texSubImage3D(T,0,0,0,i,dim,dim,1,g.RGBA,g.UNSIGNED_BYTE,tiles[i])
   tiles[i]=null
  }
  this.filters(T)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
  for(let [j,image]of [[2,misc[0]],[3,misc[1]],[4,green&&green[0]],[5,green&&green[1]],[6,misc[2]]]){
   if(image){
    let t=this.activate(j);g.texImage2D(t,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,image)
    this.filters(t,j===2||j===6)
    if(j===3)g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
   }
  }
  }
  if(this.db.meta.marks){
   let mask=null
   if(scope.JLMaskSize)try{
    const pixels=new Uint8Array(await decompress('paint8'))
    if(pixels.length===scope.JLMaskSize[0]*scope.JLMaskSize[1])mask=pixels
   }catch{}
   let t=this.activate(12)
   if(mask){
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
    g.texImage2D(t,0,g.R8,...scope.JLMaskSize,0,g.RED,g.UNSIGNED_BYTE,mask)
   }else{
    const [paint]=await imgset('paint')
    this.activate(12)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
    g.texImage2D(t,0,g.R8,g.RED,g.UNSIGNED_BYTE,paint)
   }
   this.filters(t,true)
   if(this.aniso)g.texParameterf(t,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,this.q?8:4)
  }
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
 }
 filters(T,cl=false){
  const g=this.gl
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(T,g.TEXTURE_MAG_FILTER,g.LINEAR)
  if(cl){g.texParameteri(T,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(T,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)}
  if(this.aniso)g.texParameterf(T,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,this.q>1?4:2)
  g.generateMipmap(T)
 }
 makeDepth(slot,w,h,cmp){
  let g=this.gl,t=this.activate(slot)
  if(this.iosWeb&&cmp)g.texImage2D(t,0,g.DEPTH_COMPONENT16,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_SHORT,null)
  else g.texImage2D(t,0,g.DEPTH_COMPONENT24,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
  g.texParameteri(t,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.texParameteri(t,g.TEXTURE_MIN_FILTER,cmp?g.LINEAR:g.NEAREST);g.texParameteri(t,g.TEXTURE_MAG_FILTER,cmp?g.LINEAR:g.NEAREST)
  if(cmp){g.texParameteri(t,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(t,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)}
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,t,this.tex[slot],0)
 }
 createShadow(){
  const g=this.gl
  const sizes=this.iosWeb?[[768,1024],[1024,1280],[1280,1536]]:
   [[1024,1536],[1536,2560],this.integrated?[2288,3072]:[3072,4096]]
  this.shadows=[]
  try{
   for(let j=0;j<2;j++){
    const s=this.db.meta.zone==='gym'?4:sizes[this.q][j],fb=g.createFramebuffer()
    if(!fb)throw Error('阴影缓冲建立失败')
    this.shadows.push({fb,s,span:j?902:(this.q>1?58:46),vp:shadowMat([0,0,0],this.sun,j?902:46,j?900:172)})
    g.bindFramebuffer(g.FRAMEBUFFER,fb)
    this.makeDepth(7+j,s,s,true)
    g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('阴影缓冲建立失败')
   }
  }catch(e){
   for(const sh of this.shadows)g.deleteFramebuffer(sh.fb)
   for(const slot of [7,8])if(this.tex[slot]){g.deleteTexture(this.tex[slot]);this.tex[slot]=null}
   this.shadows=[]
   throw e
  }finally{g.bindFramebuffer(g.FRAMEBUFFER,null)}
  this.stale=1;this.nearStale=1
 }
 quality(q){
  if(this.q===q&&this.shadows.length===2&&this.tex[7]&&this.tex[8])return
  // 缩档前先释放高档使用的离屏缓冲。失败时不保留已失效的尺寸或纹理，
  // 即使下一次还是同档也会重新建立两张阴影图。
  const g=this.gl
  this.releaseTargets()
  for(const sh of this.shadows)g.deleteFramebuffer(sh.fb)
  for(const slot of [7,8])if(this.tex[slot]){g.deleteTexture(this.tex[slot]);this.tex[slot]=null}
  this.q=q
  this.createShadow()
 }
 releaseTargets(){
  const g=this.gl
  for(const fb of [this.frame,this.capture,this.mirrorBuffer])if(fb)g.deleteFramebuffer(fb)
  if(this.mirrorDepth)g.deleteRenderbuffer(this.mirrorDepth)
  if(this.hold)g.deleteTexture(this.hold)
  for(const slot of [9,10,13])if(this.tex[slot]){g.deleteTexture(this.tex[slot]);this.tex[slot]=null}
  this.frame=this.capture=this.hold=this.mirrorBuffer=this.mirrorDepth=null
  this.mirrorCam=this.reuse=null
  this.superN=this.sampling=this.fbW=this.fbH=0
 }
 // 世界按一像素四个样本画进原来的颜色和深度缓冲。输出网格是独立的 3D 画布。
 // 其它通道的照片、拖动、摇杆和投篮提示继续按视口坐标计算。
 printSetup41(){
  if(this.print41)return
  const g=this.gl
  const program=shader(g,'screen.vert','print41.frag')
  try{
   const t=this.activate(17)
   const [inks,codes,color,dots]=[[21,29,49,255,34,44,66,255,48,59,82,255,62,74,96,255,76,89,109,255,91,104,121,255,105,119,132,255,121,134,144,255,137,149,155,255,153,163,166,255,169,178,178,255,186,192,187,255,205,206,195,255,222,221,205,255,239,235,219,255,255,249,232,255,33,29,44,255,50,42,57,255,67,56,70,255,82,70,79,255,97,85,89,255,113,99,96,255,130,114,104,255,146,128,113,255,162,143,123,255,177,157,133,255,192,172,144,255,206,186,156,255,220,201,169,255,233,215,183,255,244,231,199,255,255,246,216,255,22,31,56,255,32,47,75,255,43,62,92,255,56,77,107,255,69,92,122,255,82,107,136,255,94,122,151,255,108,137,163,255,122,152,176,255,136,167,189,255,151,181,201,255,167,196,213,255,184,209,225,255,202,223,236,255,222,236,240,255,243,250,244,255,44,25,51,255,72,34,57,255,103,42,60,255,143,48,59,255,175,56,57,255,204,66,56,255,218,81,57,255,230,98,60,255,238,115,71,255,246,131,81,255,248,150,96,255,249,169,111,255,250,187,128,255,252,205,148,255,253,223,168,255,255,241,188,255,39,29,50,255,63,39,60,255,87,50,69,255,110,61,77,255,133,73,83,255,152,86,86,255,170,100,90,255,183,115,101,255,197,129,113,255,210,144,122,255,224,159,131,255,235,175,144,255,242,191,162,255,248,207,179,255,252,225,197,255,255,243,214,255,43,32,55,255,74,40,54,255,103,50,52,255,130,61,50,255,156,72,47,255,181,83,44,255,201,96,44,255,216,111,47,255,229,126,51,255,238,143,60,255,246,159,68,255,251,177,80,255,253,195,94,255,255,214,107,255,255,228,147,255,255,243,188,255,36,31,50,255,57,43,56,255,78,55,61,255,99,68,63,255,120,80,66,255,141,93,67,255,159,106,70,255,174,121,76,255,188,136,81,255,202,150,89,255,216,165,99,255,227,180,112,255,236,195,127,255,244,210,145,255,249,226,170,255,255,241,194,255,36,35,54,255,57,48,56,255,79,61,56,255,99,75,52,255,119,89,49,255,140,103,49,255,160,116,49,255,176,131,49,255,191,147,50,255,205,163,52,255,219,178,58,255,233,193,64,255,242,208,85,255,249,223,110,255,253,236,152,255,255,249,201,255,22,38,56,255,36,54,56,255,50,70,56,255,69,84,57,255,87,98,57,255,103,113,58,255,119,128,60,255,135,143,63,255,150,158,66,255,165,173,71,255,180,187,77,255,196,201,86,255,213,213,104,255,228,225,125,255,242,236,156,255,255,247,187,255,17,38,54,255,26,56,56,255,36,74,58,255,46,91,60,255,60,107,61,255,76,123,62,255,91,138,64,255,106,153,68,255,121,168,74,255,137,182,82,255,154,196,90,255,172,209,101,255,190,221,113,255,209,233,128,255,229,241,160,255,249,249,192,255,19,37,56,255,25,55,63,255,31,73,71,255,36,92,79,255,43,110,85,255,50,128,90,255,62,144,96,255,76,159,103,255,90,173,110,255,105,187,120,255,121,201,130,255,140,212,143,255,160,224,156,255,183,234,171,255,210,241,189,255,238,248,207,255,18,38,58,255,23,55,73,255,27,74,84,255,30,93,94,255,33,112,107,255,36,130,121,255,45,146,134,255,54,162,147,255,70,176,156,255,87,189,166,255,105,202,175,255,127,213,188,255,148,223,201,255,170,234,214,255,192,244,227,255,214,255,240,255,20,36,65,255,23,53,86,255,27,70,105,255,32,88,123,255,36,106,138,255,39,124,153,255,49,139,167,255,61,155,180,255,75,169,191,255,91,183,201,255,106,197,211,255,127,209,219,255,150,220,227,255,174,231,233,255,200,241,238,255,225,252,243,255,23,29,61,255,29,45,83,255,35,61,106,255,44,76,126,255,54,91,146,255,62,106,166,255,70,122,186,255,79,138,202,255,89,154,217,255,104,168,226,255,123,181,234,255,142,194,240,255,163,207,245,255,184,219,250,255,206,232,253,255,228,245,255,255,28,28,56,255,41,41,82,255,55,54,105,255,70,67,124,255,85,81,142,255,99,95,160,255,114,109,176,255,131,122,190,255,147,136,203,255,162,151,215,255,176,165,228,255,191,181,238,255,206,196,245,255,221,211,251,255,234,228,253,255,248,245,255,255,40,29,56,255,64,38,74,255,89,47,91,255,114,56,105,255,138,66,118,255,160,77,128,255,180,89,138,255,195,103,145,255,210,117,153,255,222,134,158,255,235,150,164,255,243,167,171,255,249,185,181,255,254,203,192,255,255,223,207,255,255,242,222,255,53,47,80,255,67,60,94,255,81,73,109,255,94,86,122,255,107,99,135,255,121,113,147,255,134,127,158,255,147,140,169,255,161,154,177,255,175,168,186,255,189,182,195,255,201,196,206,255,213,210,217,255,228,224,226,255,242,237,233,255,255,252,240,255,57,46,80,255,74,58,91,255,91,70,101,255,108,83,111,255,124,95,121,255,140,108,130,255,155,122,137,255,170,135,145,255,184,149,153,255,198,163,160,255,211,178,168,255,224,192,176,255,235,207,185,255,245,222,196,255,253,237,212,255,255,253,238,255,48,52,85,255,59,66,100,255,70,79,116,255,81,93,130,255,92,107,143,255,103,121,157,255,116,135,167,255,129,148,177,255,142,162,187,255,156,175,197,255,170,189,207,255,185,201,218,255,200,214,229,255,216,226,237,255,235,239,239,255,255,251,242,255,75,45,79,255,102,52,85,255,129,60,92,255,155,68,97,255,181,76,102,255,204,85,106,255,227,94,111,255,241,107,117,255,252,122,123,255,255,139,129,255,255,158,135,255,255,176,145,255,255,194,159,255,255,211,174,255,255,227,196,255,255,243,220,255,72,50,80,255,94,59,90,255,116,68,100,255,136,78,108,255,156,88,116,255,175,98,123,255,194,109,129,255,209,122,135,255,221,135,141,255,233,149,147,255,243,163,155,255,253,178,163,255,255,194,175,255,255,212,188,255,255,229,204,255,255,246,221,255,75,46,76,255,100,55,79,255,125,64,82,255,149,73,81,255,174,83,80,255,196,94,77,255,218,106,74,255,232,119,75,255,244,134,77,255,251,150,82,255,254,168,88,255,255,185,100,255,255,202,117,255,255,218,138,255,255,233,169,255,255,248,199,255,67,48,78,255,85,59,89,255,103,69,100,255,125,80,101,255,148,90,102,255,166,103,103,255,182,116,104,255,199,129,106,255,213,142,109,255,227,156,112,255,237,170,120,255,245,185,128,255,250,201,145,255,253,216,164,255,255,232,188,255,255,247,216,255,67,49,75,255,86,60,81,255,106,71,88,255,128,82,89,255,151,93,87,255,173,105,84,255,192,118,79,255,212,131,74,255,226,145,75,255,238,160,78,255,249,175,82,255,252,193,94,255,255,210,105,255,255,226,132,255,255,240,168,255,255,253,212,255,42,57,80,255,56,70,89,255,70,83,98,255,83,98,96,255,95,114,93,255,109,129,91,255,123,143,91,255,137,158,90,255,151,172,91,255,165,186,96,255,178,199,101,255,192,212,111,255,207,224,126,255,221,235,145,255,235,245,175,255,255,250,213,255,39,57,87,255,44,74,94,255,49,92,100,255,56,109,101,255,64,126,102,255,76,141,102,255,89,156,103,255,103,171,103,255,117,184,107,255,132,198,112,255,147,211,116,255,165,222,125,255,184,233,136,255,206,241,153,255,228,248,175,255,255,252,207,255,39,56,85,255,44,73,95,255,48,90,105,255,52,108,111,255,56,126,117,255,65,142,120,255,75,158,122,255,86,174,127,255,99,187,134,255,112,201,141,255,127,214,149,255,146,225,160,255,166,236,170,255,193,243,182,255,223,248,198,255,255,251,222,255,41,54,86,255,47,70,98,255,54,86,110,255,56,104,117,255,58,123,124,255,63,140,132,255,68,157,140,255,74,174,149,255,85,188,159,255,96,202,169,255,109,216,178,255,125,228,187,255,144,239,196,255,179,243,208,255,213,247,219,255,248,252,226,255,42,51,90,255,48,67,106,255,54,82,122,255,58,99,137,255,61,117,150,255,64,134,163,255,67,152,176,255,71,169,188,255,80,185,198,255,91,200,209,255,107,212,216,255,128,223,222,255,151,234,228,255,180,242,232,255,212,249,235,255,246,255,237,255,53,47,95,255,62,61,112,255,72,75,128,255,79,89,145,255,86,104,162,255,92,119,179,255,97,135,195,255,101,152,211,255,108,167,222,255,116,183,232,255,128,197,240,255,144,210,246,255,163,222,250,255,190,232,246,255,222,240,242,255,255,247,237,255,59,46,93,255,73,58,110,255,87,70,126,255,100,82,143,255,113,95,160,255,124,108,175,255,135,122,189,255,146,135,204,255,160,148,218,255,174,160,233,255,189,173,242,255,204,186,249,255,217,200,254,255,229,216,255,255,242,231,253,255,255,247,250,255,66,47,87,255,87,57,97,255,107,66,107,255,128,75,117,255,150,85,128,255,169,95,137,255,189,105,147,255,207,116,157,255,224,127,167,255,238,140,176,255,248,154,182,255,255,170,191,255,255,188,202,255,255,206,213,255,255,224,225,255,255,242,238,255],".XxYyWwmMvBbLlPpOorS",[0,0,0,0,73,54,78,255,134,97,119,255,255,207,83,255,249,155,65,255,255,252,230,255,255,235,174,255,225,212,213,255,180,168,203,255,138,135,180,255,102,191,235,255,86,113,174,255,157,228,116,255,68,155,118,255,255,152,163,255,241,106,122,255,252,144,74,255,219,96,70,255,195,71,96,255,255,244,135,255],[["............XXXX....",".......XXX.XLLLX....","......XLLLXLLXX.....",".......XllLlX.......","........XXlX........",".......XXXXXX.......",".....XXSSYYYYXX.....","....XSSYYYYYYYYX....","...XSYYYYYYYYYYYX...","..XSYYXXYYYYXXYYYX..","..XYYYXXYYYYXXYYYX..","..XYPYYYXyyXYYYPYX..","..XYPPYyXooXyYPPYX..","..XYYYYYYYYYYYYYYX..",".XXYyYYYYYYYYYYyYXX.","XYYXywwWWWWWwwwyXYYX","XYYXWWWWWWWWWWWWXYYX",".XyXWWWWWWWWWWWWXyX.","..XXWWWWWWWWWWWWXX..","...XwWWWWWWWWWWwX...","....XwwWWWWWWwwX....",".....XXwwwwwwXX.....",".....XoXXXXXXoX.....",".....XyyX..XyyX.....","......XX....XX......"],["...XX..........XX...","..XwXX........XwXX..","..XwpXX......XwpOX..","..XwppXXXXXXXppOOX..","..XwpyYYYYWWWWpOOX..","..XYyYYYYWWWWWWOOX..",".XYYYYYWWWWWWWWOOOX.",".XYYYWWWWWWWWWWWWOX.","XYYYXXWWWWWWWWXXWWWX","XWWWXXWWWWWWWWXXWWWX","XWPPWWWWWXXWWWWWPPWX","XWWWxWWWXWWXWWWxWWWX",".XWWWWWWWWWWWWWWWWX.","..XmmWWWWWWWWWWmmX..","..XbBBBBBBWWBBBBbX..","...XbbbbbXYYXbbbX...","...XWXXXXXXXXXWWX.XX","..XWWWWWWWWBBXWWXXYX","..XWWmWWWWWbbXWWXYYX","..XWWmWWWWWWWWmWXyyX","..XWWmWWXXWWWWmWXXX.","...XXmWX..XWWmXX....",".....XX....XXX......"],["....XXX......XXX....","...XWWWX....XWWWX...","...XWPWX....XWPWX...","...XWPWX....XWPWX...","...XWPWX....XWPWX...","...XWPWX....XWPWX...","...XWWWXXXXXXWWWX...","...XWWWWWWWWWWWWX...","..XWWWWWWWWWWWWWWX..",".XWWWWWWWWWWWWWWWWX.",".XWWXXWWWWWWWWXXWWX.","XWWWXXWWWWWWWWXXWWWX","XWPPWWWWWppWWWWWPPWX","XWPPWWWWXWWXWWWWPPWX",".XWWWWWWWWWWWWWWWWX.","..XmmWWWWWWWWWWmmX..","..XppppPppppPppppX..","...XrPrrPppPrrPrX...","...XWXWWXrrXWWXWX...","..XWWWXWWXXWWXWWWX..","..XWWWXWWWWWWXWWWX..","...XmmWWWWWWWWmmX...","...XWWWXmmmmXWWWX...","....XXX.XXXX.XXX...."],["........XXXX........","......XXBBBBXX......","....XXBBWWWWBBXX....","...XBBWWWWWWWWBBX...","..XBBWWWWWWWWWWBBX..","..XBBBBBBBBBBBBBBX..",".XbWpppppWWpppppWbX.",".XbbWWWWWWWWWWWWbbX.",".XbbBBWWWWWWWWBBbbX.","XvbbXXWWWWWWWWXXbbvX","XvBWXXWWWyyWWWXXWBvX","XWPPWWWXyyyyXWWWPPWX","XWWWWWWWXooXWWWWWWWX",".XWWWWWWWWWWWWWWWWX.",".XvWWWWWWWXXXXXWWvX.","XXvmmWWWWXOOXOOXmvXX","XBBXmmmmXOYoXOOOXBBX","XBBXbbbbXoOOXOOOXBBX",".XbXWBBWXXXXXXXXXbX.","..XXWBBWXOOoXOOOXxX.","...XWBBWWXOOXOOXBX..","....XmmWWWXXXXXmX...",".....XXXXXXXXXX.....",".....XyyX..XyyX.....","......XX....XX......"]]],data=new Uint8Array(80*64*4)
   for(let row=0;row<32;row++)data.set(inks.slice(row*64,row*64+64),row*80*4)
   for(let j=0;j<4;j++){
    const bird=dots[j]
    for(let y=0;y<bird.length;y++)for(let x=0;x<20;x++){
     const idx=codes.indexOf(bird[bird.length-1-y][x])*4
     if(idx>0)data.set(color.slice(idx,idx+4),((y+32)*80+j*20+x)*4)
    }
   }
   g.texImage2D(t,0,g.RGBA8,80,64,0,g.RGBA,g.UNSIGNED_BYTE,data)
   g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.NEAREST)
   g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.NEAREST)
   g.useProgram(program.p)
   g.uniform1i(program.u.swatch41,17)
   this.print41=program
  }catch(e){g.deleteProgram(program.p);throw e}
 }
 size(w,h){
  const pixel=window.JLArt.pixel
  if(this.fbW===w&&this.fbH===h&&this.pixel41===pixel)return
  const g=this.gl,c=this.canvas
  if(pixel)this.printSetup41()
  this.releaseTargets()
  try{
   this.pixel41=pixel
   const W=pixel?w>>1:w,H=pixel?h>>1:h
   if(H<c.height)c.height=H
   if(W!==c.width)c.width=W
   if(H!==c.height)c.height=H
   if(this.q||pixel)this.makeTargets(w,h)
   this.fbW=w;this.fbH=h
  }catch(e){
   this.releaseTargets()
   throw e
  }finally{g.bindFramebuffer(g.FRAMEBUFFER,null)}
 }

 // 原创小动物只出现在软糖画风。位置取自世界坐标、教室书桌和球场，沿用场景本帧的深度。
 friends41(c,u){
  const g=this.gl
  g.uniform1i(u.candy41,JLArt.candy?1:0)
  if(!JLArt.candy)return
  const now=this.clock||0,quiet=JLArt.quiet
  const at=window.JLM?.a||window.JL?.solo
  const court=at?.active?at:null
  g.uniformMatrix3fv(u.ray41,false,c.basis)
  g.uniform2f(u.camXY41,c.p[0],c.p[1])
  g.uniform4f(u.fair41,quiet?15.25:now,this.dusk||0,c.p[2],court?0:1)
  const list=this.sugarPlaces41||(this.sugarPlaces41=new Float32Array(16))
  const moods=this.moods41||(this.moods41=new Float32Array(4))
  let n=0
  const width=this.canvas.width,height=this.canvas.height
  const add=(p,k,h,cheer=false)=>{
   if(n>=4)return
   const x=p[0]-c.p[0],y=p[1]-c.p[1],z=p[2]-c.p[2]
   const dot=a=>x*a[0]+y*a[1]+z*a[2]
   const d=dot(c.fw)
   if(d<.49||d>27)return
   const size=h*height/(2*c.ty*d)
   if(size<8||size>.394*height)return
   const px=Math.round((1.+dot(c.right)/(d*c.tx))*.5*width)
   const py=Math.round((1.+dot(c.up)/(d*c.ty))*.5*height)
   if(px<-.53*size||px>width+size*.53||py< -1.62*size||py>height+1)return
   const off=n*4
   list[off]=px;list[off+1]=py;list[off+2]=d
   list[off+3]=size/24
   moods[n++]=k+(cheer?.66:0)
  }
  const room=this.room
  if(court&&court.pole){
   const goal=court.g?.shot?.scored||court.g?.result?.scored
   // 底线外看球。回放和单挑时保持场上视线干净。
   if(!court.review&&!window.JLM?.duel?.live&&!window.JLM?.duel?.active){
    add(court.pole.world([1.84,-3.86,.025]),3,1.114,!!goal)
    add(court.pole.world([1.78,4.12,.025]),2,.936,!!goal)
   }
  }else if(!this.db.meta.mobi){
   if(room?.id&&/^T[123]-[1-6]-\d\d$/.test(room.id)&&room.rect){
    const [x,y,z,w,h]=room.rect
    // 窗边课桌和讲台上的摆件，随楼层和建筑变化。
    const k=Number(room.id.slice(-2))
    const desks=this.light41?.rooms.get(room.id)
    if(desks&&desks.seats.length>=9){
     const rest=desk=>{
      const [a,b,d]=desk.p
      return [a+.42*Math.cos(desk.a),b+.42*Math.sin(desk.a),d+.789]
     }
     add(rest(desks.seats[desks.seats.length-5]),(k+1)%3,.382)
     add([x+w*.137,y-h*.302,z+.8],k%3,.283)
    }
   }else if(room?.k==='D'&&room.f===1){
    add([-59.23,-75.36,.21],2,.643)
   }else{
    for(const a of this.places41||(this.places41=[
     [[314.11,138.25,.054],0,.858],[[314.09,139.32,.055],1,.754],
     [[309.62,126.03,.048],2,.692],[[309.22,125.11,.048],0,.593],[[306.46,134.03,.04],3,.695],
     [[103.45,124.3,1.228],1,.452],[[101.33,130.83,2.113],2,.497],
     [[273.33,-6.27,.027],0,.557],[[157.73,-57.11,.048],1,.614],
     [[244.56,49.31,.053],2,.692],[[160.72,-22.69,.082],0,.524],
     [[181.65,55.86,.065],1,.618],[[-17.85,47.61,.039],2,.644],
     [[3.28,-2.61,.037],1,.745],[[-24.19,67.3,.065],0,.515]
    ])){
     if(Math.abs(a[0][0]-c.p[0])<27&&Math.abs(a[0][1]-c.p[1])<27)add(...a)
    }
    for(const [x,y]of [[5.149,35.112],[-17.851,87.112],[-28.851,141.112]]){
     if(Math.abs(x-c.p[0])<9&&Math.abs(y-c.p[1])<10){
      const f=Math.round((c.p[2]-1.76)/3.96)
      if(f>=0&&f<5)add([x-1.94,y+3.53,.201+f*3.96],(f+1)%3,.566)
     }
    }
   }
  }
  g.uniform1f(u.icons41,n)
  if(n){g.uniform4fv(u['friends41[0]'],list);g.uniform4fv(u.mood41,moods)}
 }

 makeTargets(w,h){
  const g=this.gl
  this.frame=g.createFramebuffer()
  if(!this.frame)throw Error('画面缓冲初始化失败')
  g.bindFramebuffer(g.FRAMEBUFFER,this.frame)
  let t=this.activate(9);g.texImage2D(t,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
  g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(t,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(t,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,t,this.tex[9],0)
  this.makeDepth(10,w,h,false)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('画面缓冲初始化失败')
  if(this.pixel41||this.db.meta.mobi||this.iosWeb&&this.q<2)return
  let f=this.iosWeb?.344:this.q>1?(this.integrated?.574:.745):this.integrated?.348:.529
  this.rW=Math.ceil(w*f);this.rH=Math.ceil(h*f)
  this.mirrorBuffer=g.createFramebuffer()
  if(!this.mirrorBuffer)throw Error('倒影缓冲建立失败')
  g.bindFramebuffer(g.FRAMEBUFFER,this.mirrorBuffer)
  let T=this.activate(13)
  g.texImage2D(T,0,g.RGBA8,this.rW,this.rH,0,g.RGBA,g.UNSIGNED_BYTE,null)
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(T,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(T,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(T,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,T,this.tex[13],0)
  this.mirrorDepth=g.createRenderbuffer()
  if(!this.mirrorDepth)throw Error('倒影缓冲建立失败')
  g.bindRenderbuffer(g.RENDERBUFFER,this.mirrorDepth)
  g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,this.rW,this.rH)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,this.mirrorDepth)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('倒影缓冲建立失败')
 }
 addGroup(key,buf){
  const g=this.gl,chunk=this.db.chunks[key]
  if(buf.byteLength!==chunk.size)throw Error('分层包长度不符 '+key)
  const vbo=g.createBuffer(),ibo=g.createBuffer()
  g.bindVertexArray(null)
  // 原文件将索引夹在各网格的顶点中。先把索引送入独立数组，再原地前移顶点，
  // 不让完整索引跟随顶点重复进显存；避免创建和分区一样大的第二份 JS 缓冲。
  const packed=new Uint8Array(buf)
  let size=0,vertexEnd=0
  const keys=chunk.m.slice(),ms=this.db.meshes
  for(const i of chunk.m){
   const m=ms[i]
   size+=m.i
   if(m.faces){size+=ms[m.proxy].i;keys.push(m.proxy)}
  }
  // 每个网格有自己的顶点起点。只有整包的所有局部索引都放得下时才用 16 位。
  const short=this.narrow&&chunk.m.every(i=>ms[i].n<65536)
  const inds=short?new Uint16Array(size):new Uint32Array(size)
  const stride=inds.BYTES_PER_ELEMENT
  let o=0
  for(const i of chunk.m){
   let m=this.db.meshes[i]
   if(key==='furniture'&&(m.name==='盆栽/lily'||m.name==='盆栽/broad'))potLeaves41(buf,m)
   if(this.hasNet41&&m.name==='课间/红叉腿乒乓台')net41(buf,m)
   inds.set(new Uint32Array(buf,m.off+28*m.n,m.i),o)
   m.io=stride*o;o+=m.i
   if(m.faces){
    const b=atob(m.faces),proxy=ms[m.proxy]
    proxy.io=o*stride;proxy.vaoOffset=vertexEnd
    const base=m.io/stride
    for(let j=0;j<m.i/3;j++){
     if(!(b.charCodeAt(j>>>3)&(1<<(j&7))))continue
     const at=base+3*j
     inds[o++]=inds[at];inds[o++]=inds[at+1];inds[o++]=inds[at+2]
    }
    if(o!==proxy.io/stride+proxy.i)throw Error('远景索引不匹配 '+m.name)
   }
   if(vertexEnd>m.off)throw Error('分区网格顺序异常 '+key)
   m.vaoOffset=vertexEnd
   if(vertexEnd<m.off)packed.copyWithin(vertexEnd,m.off,m.off+28*m.n)
   vertexEnd+=28*m.n
  }
  g.bindBuffer(g.ARRAY_BUFFER,vbo);g.bufferData(g.ARRAY_BUFFER,packed.subarray(0,vertexEnd),g.STATIC_DRAW)
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ibo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,inds,g.STATIC_DRAW)
  let size0=vertexEnd+inds.byteLength
  this.vram+=size0
  const r={vbo,ibo,size:size0,at:time(),key,keys}
  this.parts.set(key,r);this.reuse=null
  for(let i of keys){
   let m=this.db.meshes[i],vao=g.createVertexArray()
   g.bindVertexArray(vao)
   g.bindBuffer(g.ARRAY_BUFFER,vbo)
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ibo)
   for(let i=0;i<7;i++)g.enableVertexAttribArray(i)
   g.vertexAttribPointer(0,3,g.FLOAT,false,28,m.vaoOffset)
   g.vertexAttribIPointer(1,4,g.UNSIGNED_BYTE,28,m.vaoOffset+12)
   g.vertexAttribPointer(2,2,g.FLOAT,false,28,m.vaoOffset+16)
   g.vertexAttribPointer(3,4,g.UNSIGNED_BYTE,true,28,m.vaoOffset+24)
   g.bindBuffer(g.ARRAY_BUFFER,this.inst)
   for(let j=4;j<7;j++)g.vertexAttribDivisor(j,1)
   this.visible.change(this.db.nodeGroups[i],1)
   m.vao=vao;m.groupRef=r;m.prevOff=-1;m.step=stride;m.indexType=short?g.UNSIGNED_SHORT:g.UNSIGNED_INT
  }
  g.bindVertexArray(null)
  this.nearStale=1
  if(key.endsWith('shell')||key==='land'||key==='kit')this.stale=1
 }
 release(r){
  const g=this.gl,k=r.key
  for(let i of r.keys){
   let m=this.db.meshes[i]
   if(m.vao)g.deleteVertexArray(m.vao)
   this.visible.change(this.db.nodeGroups[i],0)
   m.vao=null;m.groupRef=null
  }
  g.deleteBuffer(r.vbo);g.deleteBuffer(r.ibo)
  this.parts.delete(k);this.vram-=r.size;this.reuse=null
 }
 async load(key,immediate=false,tracked=false){
  if(this.parts.has(key))return
  if(!this.db.chunks[key])return
  if(!immediate&&this.pendingRetry?.get(key)>time())return
  if(this.loads.has(key))return this.loads.get(key)
  const act=async()=>{
   this.inflight++
   try{
    const raw=await decompress(key)
    // 快速切楼时先检查当前目的地。旧请求即使晚到，也不再占用解包和显存。
    if(tracked&&!this.iosPlan.has(key)){this.loads.delete(key);return}
    const data=unfoldMesh(raw,this.db.chunks[key],this.db.meshes)
    if(immediate)this.addGroup(key,data)
    else this.queue.push({key,data})
    this.pendingRetry?.delete(key)
    this.failedLoads?.delete(key)
   }catch(e){
    this.loads.delete(key)
    if(tracked||scope.JLHttp){
     if(!tracked){
      if(!/_f\d+$/.test(key)&&!(this.atGate&&(key==='books'||key==='furniture')))throw e
     }
     if(!this.netWarn||time()-this.netWarn>7800){
      this.netWarn=time()
      scope.dispatchEvent(new CustomEvent('jl-room-missing',{detail:key}))
     }
     this.pendingRetry??=new Map();this.failedLoads??=new Map()
     const failures=min(3,this.failedLoads.get(key)??0)
     this.failedLoads.set(key,failures+1)
     this.pendingRetry.set(key,time()+[3600,10800,32000,90000][failures])
     // 即使静止画面已进入省电状态，仍要在到期后按当前位置重算一次分区。
     scope.dispatchEvent(new CustomEvent('jl-room-deferred',{detail:key}))
    }
    console.warn(e)
   }
   finally{this.inflight--}
  }
  let pending=act()
  this.loads.set(key,pending);return pending
 }
 async boot(progress){
  this.loads=new Map()
  const keys=Object.keys(this.db.chunks).filter(k=>!/_f\d+$/.test(k)).filter(k=>!this.atGate||k!=='books'&&k!=='furniture')
  if(this.iosWeb&&keys.includes('books'))keys.splice(keys.indexOf('books'),1)
  let count=0
  const imgs=(async()=>{
   this.packed=await this.nativeTextures()
   if(this.packed)await Promise.all([this.radiance(),this.images()])
   else{
    await this.radiance()
    await this.images()
   }
  })()
  imgs.catch(()=>{})
  if(this.iosWeb){
   // 光场、地形、家具等大块错峰；小楼外壳仍可共用两个下载槽。
   await imgs
   const queue=keys.slice().sort((a,b)=>this.db.chunks[b].size-this.db.chunks[a].size)
   for(let i=0;i<queue.length;){
    const batch=this.db.chunks[queue[i]].size>3*1048576?1:2
    const next=queue.slice(i,i+batch)
    await Promise.all(next.map(k=>this.load(k,true)))
    i+=next.length
    if(progress)progress(.25+.53*i/keys.length)
    this.gl.flush();await yieldWork()
   }
  }else if(scope.JLHttp){
   // 慢请求只占用一条下载通道。其余通道可以继续取下一栋楼。
   const queue=keys.slice().sort((a,b)=>this.db.chunks[b].size-this.db.chunks[a].size)
   let stopped=false
   const fetchNext=async()=>{
    while(queue.length&&!stopped){
     try{await this.load(queue.shift(),true)}
     catch(e){stopped=true;throw e}
     if(stopped)return
     count++
     if(progress)progress(.25+.53*count/keys.length)
    }
   }
   // 必需贴图最终失败后不再取新分区，已有请求照常收尾。
   try{await Promise.all([imgs,...Array.from({length:4},fetchNext)])}
   catch(e){stopped=true;throw e}
  }else{
   const batch=this.db.meta.lightWeb?2:5
   for(let i=0;i<keys.length;i+=batch){
    await Promise.all(keys.slice(i,i+batch).map(k=>this.load(k,true)))
    count+=batch
    if(progress)progress(.25+.53*min(1,count/keys.length))
   }
  }
  await imgs
  if(progress)progress(.89)
  if(!this.quickEntry)await this.around(this.w.camera().p,true)
 }
 // iOS 的楼层流只有一个解包 / 上传槽，始终按最新位置重新取下一项。
 // 远处楼板、外墙、窗框和楼顶在常驻外壳中，碰撞和交互清单独立保留。
 async streamIOS(){
  while(true){
   let next
   for(const key of this.iosPlan){
    if(this.parts.has(key)||this.pendingRetry?.get(key)>time())continue
    next=key;break
   }
   if(!next)return
   await this.load(next,true,true)
   await yieldWork()
  }
 }
 async aroundIOS(p,now,focus){
  const wanted=new Set(),chunks=this.db.chunks
  let size=0
  for(const [,key] of focus){
   if(!/_f\d+$/.test(key))continue
   if(wanted.size>=6)break
   if(size+chunks[key].size>6*1048576)continue
   size+=chunks[key].size;wanted.add(key)
  }
  const plan=new Set(),first=wanted.values().next().value
  if(first)plan.add(first)
  // 共享桌椅也包含楼梯构件。按门厅预取，不与 11 MB 的书架同时展开。
  // 书架模型在距视点 28 米内才会绘制，额外留出步行和转身的预取距离。
  const gate=this.atGate
  if(!gate||hypot(p[0]-gate[0],p[1]-gate[1],p[2]-gate[2])>5){
   if(first&&chunks.furniture)plan.add('furniture')
   if(chunks.books&&this.shelves.some(o=>distTo(...p,o.b)<39))plan.add('books')
  }
  for(const key of wanted)plan.add(key)
  if(now)for(const key of plan)this.pendingRetry?.delete(key)
  const t=time()
  for(const r of this.parts.values()){
   if(plan.has(r.key)){r.at=t;continue}
   if(/_f\d+$/.test(r.key)){
    // 靠近分界线时可保留上一个楼层片刻，但不能挤掉目的地的配额。
    if(!now&&t-r.at<1600&&wanted.size<6&&size+chunks[r.key].size<=6*1048576){
     wanted.add(r.key);size+=chunks[r.key].size;continue
    }
   }else if(r.key!=='books'||t-r.at<3600||this.shelves.some(o=>distTo(...p,o.b)<57))continue
   this.release(r);this.loads.delete(r.key)
  }
  if(this.parts.has('books')&&this.parts.has('furniture'))this.atGate=null
  this.iosPlan=plan
  if(now)this.iosPlacement=true
  try{
   // 若切楼与上次流式任务的最后一帧撞在一起，直达仍要等到目标楼层可画。
   do{
    this.iosJob??=this.streamIOS().finally(()=>{this.iosJob=null})
    await this.iosJob
   }while(now&&plan===this.iosPlan&&[...plan].some(k=>!this.parts.has(k)&&!(this.pendingRetry?.get(k)>time())))
  }finally{if(now)this.iosPlacement=false}
 }
 async around(p,now=false){
  if(!now&&this.iosPlacement)return
  const focus=[],room=this.iosWeb&&this.w.cameraRoom(p)
  for(let k in this.db.buildings){
   const b=this.db.buildings[k]
   if(!b.box){
    let pts=b.p.concat(...(b.parts||[])),x=pts.map(n=>n[0]),y=pts.map(n=>n[1])
    b.box=[min(...x),max(...x),min(...y),max(...y)]
    if(k==='L')b.box=[75,144,-7,73]
   }
   const [l,r,d,t]=b.box,dist=hypot(max(l-p[0],p[0]-r,0),max(d-p[1],p[1]-t,0))
   if(dist>(this.iosWeb?26:this.q>1?74:53)||p[2]>b.floors*4.7+41)continue
   for(let f=1;f<=b.floors;f++){
    const key=k+'_f'+f,delta=abs(p[2]-(f-1)*3.96-1.79)
    const size=this.db.chunks[key]?.size
    if(!size)continue
    if(this.iosWeb){
     const probes=this.db.meta.probes,slot=probes?.slots[k+'_'+f]
     const height=slot?probes.rows[slot*3][3]:.18+(f-1)*3.96
     const dz=abs(p[2]-height-1.61),open=(k==='G'||k==='R')&&dist<7
     const current=room?.k===k&&room.f===f,adjacent=room?.k===k&&abs(room.f-f)===1
     if(!current&&!adjacent&&dz>(open?24:dist>9?5.8:7.6))continue
     // 直接定位传入脚底高度，步行时传入相机高度。优先匹配房间和楼层，
     // 通高的综合楼、体育馆在中庭保留上下层，重叠的楼栋包围盒不能抢位。
     const rank=current?-100:adjacent?-80+dz:dist+dz*2.3-(room?.k===k?(open?40:6):0)-(this.parts.has(key)?.7:0)
     focus.push([rank,key]);continue
    }
    if(delta>(k==='G'||k==='R'?24:dist>17?16:10.5))continue
    if(this.parts.has(key)){this.parts.get(key).at=time();continue}
    // 退避中的楼层不占用当前帧两次预取名额。主动前往仍可立即重试。
    if(!now&&this.pendingRetry&&this.pendingRetry.get(key)>time())continue
    if(!this.loads.has(key)||now)focus.push([dist+delta*2.3,key])
   }
  }
  if(this.atGate){
   const origin=this.atGate
   if(this.parts.has('books')&&this.parts.has('furniture'))this.atGate=null
   else if(hypot(p[0]-origin[0],p[1]-origin[1],p[2]-origin[2])>5){
    for(const key of ['furniture','books'])if(!this.parts.has(key)&&(now||!this.loads.has(key)&&!(this.pendingRetry?.get(key)>time())))focus.push([-1,key])
   }
  }
  focus.sort((a,b)=>a[0]-b[0])
  if(this.iosWeb)return this.aroundIOS(p,now,focus)
  if(now){
   const use=focus.filter(n=>n[0]<52).slice(0,16)
   await Promise.all(use.map(n=>this.load(n[1],true)))
   while(this.queue.length){let j=this.queue.shift();this.addGroup(j.key,j.data)}
  }else for(let i=0;i<min(focus.length,2);i++)if(this.inflight<3&&this.queue.length<3)this.load(focus[i][1])
  for(const r of this.parts.values())if(/_f\d+$/.test(r.key)&&time()-r.at>(this.tight||this.vram>this.limit?1580:16400)){
   this.release(r);this.loads.delete(r.key)
  }
 }
 update(){
  if(this.queue.length){
   let t=this.queue.shift()
   this.addGroup(t.key,t.data)
  }
 }

 collect(c,shadow=0){
  const w=this.w,db=this.db,ids=this.all,cnt=this.counters,px=c.p[0],py=c.p[1],pz=c.p[2],q=this.q
  let buf=this.buff
  const last=this.reuse
  this.reuse=null
  const main=!db.meta.mobi&&shadow===0&&this.lod
  const staticScene=main&&!w.motion?.size
  if(staticScene&&last&&last.rev===w.revision&&last.q===q&&last.room===this.room?.id){
   const t=last.c
   if(c.tx===t.tx&&c.ty===t.ty&&c.f===t.f&&hypot(px-t.p[0],py-t.p[1],pz-t.p[2])<last.travel&&
      dot(t.fw,c.fw)>.99921&&dot(t.up,c.up)>.99921&&dot(t.right,c.right)>.99921){
    if(this.shoal?.active)this.shoal.reuse(this)
    this.reuse=last;this.stats.reused=1;this.stats.candidates=last.count;this.stats.gateCut=last.skipped
    return
   }
  }
  const clip=main||shadow===3?clipAxes(c):null
  const gates=main&&this.portals?classGates(this.room,c,clip):null
  let skipped=0
  if(gates)this.sortAnchor.fill(-1)
  cnt.fill(0)
  const scale=q===0?.793:q===1?1.:1.545
  let s0=this.shadows[0].span*.83
  const all=db.dat,now=time(),roomId=this.room?.id
  const useLod=this.lod&&this.parts.has('distance')
  const focus=shadow===2?0:shadow===1?1.24:shadow===3?.56:(q===0?.82:q===1?1:1.56)*min(1.83,max(.93,.612/c.ty))
  const swimming=!shadow&&this.shoal?.active
  const selected=this.visible.list(c,shadow,q,scale,s0)
  if(!shadow)this.stats.candidates=selected.length
  for(let index=0;index<selected.length;index++){
   const id=selected[index]
   const o=all[id],m=db.meshes[o.mid]
   if(swimming&&m.shoal)continue
   if(!m.vao||o.kitHidden&&(shadow!==2||o.mode==='ground'))continue
   let target=o.mid
   const md=o.mode,b=o.b,r=o.rad
   if(useLod&&o.masked)continue
   if(shadow===3&&(o.indoor>.2||md==='near'||md==='herb'||md==='plant'||md==='ground'||md==='land'))continue
   if(shadow===2){
    if(useLod&&o.proxy>=0&&!o.pane&&!m.faces)target=o.proxy
    if(!o.fast&&md!=='tree'&&md!=='leafFar'&&md!=='meshfar'&&md!=='plant'&&md!=='carFar'&&md!=='road')continue
    if(md==='stair'||md==='hall'||md==='land'||md==='skyline'||md==='skin'||md==='tree')continue
   }else{
    if(clip&&md!=='door'){
     const x=b[0]-px,y=b[1]-py,z=b[2]-pz
     const margin=staticScene?1.125+.056*(sqrt(x*x+y*y+z*z)+r):.4
     if(!within(clip,b,x,y,z,margin))continue
    }else if((shadow===0||shadow===3)&&!inView(c,b,r+.255))continue
    let d=(md==='tree'||md==='leafFar'||md==='car'||md==='carFar')?Math.max(0,abs(o.x-px),abs(o.y-py),abs(o.z-pz)-6):Math.max(0,abs(b[0]-px)-b[3],abs(b[1]-py)-b[4],abs(b[2]-pz)-b[5])
    if(useLod){
     if(o.proxy>=0&&(d>o.swap*focus||o.swap<.1)&&!(shadow&&o.pane))target=o.proxy
     if(o.insideWindow&&d>34*focus)continue
     if(md==='drape'&&d>20*focus||md==='fit'&&d>29*focus)continue
    }
    if(shadow===1){
     if(md==='skyline'||md==='land'||md==='far'||md==='lamp'||md==='read'||md==='shut'||d>s0+max(7,b[2]-pz))continue
     if(md==='bloom'||md==='sprig'&&d>6.2)continue
     if(md==='furn'&&d>11.6||md==='shelf'&&d>12.6||md==='fit'&&d>27||md==='near'&&d>6.7)continue
    }
    if(d>(Dist[md]||60)*(o.fast?1:scale))continue
    if(md==='carFar'&&d<=Dist.car*scale||md==='leafFar'&&d<=Dist.tree*scale||md==='meshfar'&&d<=95*scale)continue
    if(!o.fast&&o.indoor>0.&&o.r!==roomId){
     let dz=abs(pz-o.base-1.74)
     if((md==='furn'||md==='near'||md==='shelf'||md==='shut'||md==='read')&&(dz>3.99&&d<12.7||d>(md==='near'?5:14.7)*scale))continue
     if(md==='fit'&&dz>5.204&&d<16)continue
     if(md==='lamp'&&d>19*scale)continue
     if(q===0&&md==='fit'&&d>21)continue
    }
    if(o.act>=0&&(md==='read'||md==='shut')&&!!w.states[o.act].on!==(md==='read'))continue
   }
   if(gates){
    // 保持前后叠放玻璃的排序锚点。只裁实际送给 GPU 的实例，避免同一扇窗因移除远处同材质的窗而跳色。
    if(this.sortAnchor[target]===-1)this.sortAnchor[target]=id
    if(md!=='door'&&o.r!==roomId&&!passGate(gates,b,b[0]-px,b[1]-py,b[2]-pz)){skipped++;continue}
   }
   if(!o.fast||md==='hall'||md==='stair')m.groupRef.at=now
   ids[target][cnt[target]++]=o.id
  }
  if(swimming)this.shoal.collect(this,ids,cnt,now)
  // iOS 的实例缓冲按实际可见数扩展，俯瞰等大视角也不丢实例。
  if(this.iosWeb){
   let need=0
   for(const n of cnt)need+=n*12
   if(need>buf.length)buf=this.buff=new Float32Array(max(need,buf.length*2))
  }
  let pos=0
  const glass=this.gbufs;glass.length=0
  const sort=this.wall&&!shadow
  if(sort){this.solid.length=0;this.cut.length=0}
  for(let i=0;i<cnt.length;i++){
   const L=cnt[i]
   if(!L)continue
   this.instOffset[i]=pos*4
   for(let j=0;j<L;j++){
    const o=all[ids[i][j]],st=o.act<0?null:w.states[o.act]
    const {x,y,z,mode,a,side}=o
    if(o.pane&&o.mid!==i){
     buf[pos++]=x;buf[pos++]=y;buf[pos++]=z;buf[pos++]=a
     const pane=o.pane
     for(let n=0;n<8;n++)buf[pos++]=pane[n]
     continue
    }
    let theta=a,sx=o.sx,light=1
    if(st){
     if(mode==='door')theta+=db.actions[o.act].leaves[side||0][4]*st.val
     if(mode==='drape')sx*=1.-.864*st.val
     if(mode==='lamp')light=st.val
    }
    const m=this.lightOf?.[o.r]
    if(m!==undefined)light=w.states[m].val
    buf[pos++]=x;buf[pos++]=y;buf[pos++]=z;buf[pos++]=theta
    buf[pos++]=sx;buf[pos++]=o.sy;buf[pos++]=o.sz;buf[pos++]=o.tint
    buf[pos++]=o.indoor;buf[pos++]=light;buf[pos++]=o.base;buf[pos++]=o.probe
   }
   const mesh=db.meshes[i],anchor=all[gates?this.sortAnchor[i]:ids[i][0]],b=anchor.b
   if(sort&&mesh.o){
    this.order[i]=max(0,abs(b[0]-px)-b[3],abs(b[1]-py)-b[4],abs(b[2]-pz)-b[5])
    ;(mesh.solid?this.solid:this.cut).push(i)
   }
   if((!shadow||shadow===3)&&mesh.i>mesh.o){
    const d0=anchor.pane&&anchor.mid!==i?0:(b[0]-px)**2+(b[1]-py)**2+(b[2]-pz)**2
    glass.push([i,d0])
   }
  }
  const g=this.gl
  g.bindBuffer(g.ARRAY_BUFFER,this.inst)
  if(pos)g.bufferData(g.ARRAY_BUFFER,buf,g.DYNAMIC_DRAW,0,pos)
  if(sort){
   const d=this.order
   this.solid.sort((i,j)=>d[i]-d[j]);this.cut.sort((i,j)=>d[i]-d[j])
  }
  if(!shadow)this.stats.gateCut=skipped
  if(staticScene)this.reuse={c:{...c,p:c.p.slice()},q,room:roomId,rev:w.revision,count:selected.length,gated:!!gates,travel:gates?.travel??.83,skipped}
 }
 batchDraw(i,alpha=false){
  const g=this.gl,m=this.db.meshes[i],cnt=this.counters[i]
  const n=alpha?m.i-m.o:m.o
  if(!n||!cnt)return
  g.bindVertexArray(m.vao)
  const offset=this.instOffset[i]
  if(m.prevOff!==offset){
   for(let j=0;j<3;j++)g.vertexAttribPointer(j+4,4,g.FLOAT,false,48,offset+j*16)
   m.prevOff=offset
  }
  g.drawElementsInstanced(g.TRIANGLES,n,m.indexType,m.io+(alpha?m.o*m.step:0),cnt)
  this.stats.draws++;this.stats.tri+=n*cnt/3
 }
 opaque(){
  for(let i=0;i<this.counters.length;i++)if(this.counters[i])this.batchDraw(i)
 }
 shade(c,i){
  const g=this.gl,s=this.shadows[i]
  if(i===0){
   const p=c.p.slice(),snap=6
   for(let j=0;j<3;j++)p[j]=Math.round(p[j]/snap)*snap
   this.shadowAnchor=p
   s.vp=shadowMat(p,this.sun,s.span,172);this.nearStale=0
  }else{
   s.vp=shadowMat([0,0,0],this.sun,s.span,900);this.stale=0
  }
  g.bindFramebuffer(g.FRAMEBUFFER,s.fb);g.viewport(0,0,s.s,s.s)
  g.enable(g.DEPTH_TEST);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT)
  g.disable(g.BLEND);g.disable(g.CULL_FACE)
  g.useProgram(this.depth.p);g.uniformMatrix4fv(this.depth.u.VP,false,s.vp)
  this.collect(c,i+1);this.opaque()
  if(i===0&&this.court?.active)this.court.solo?.dress?.rack?.shadow(s.vp)
  g.bindVertexArray(null);g.bindFramebuffer(g.FRAMEBUFFER,null)
 }
 initInk(){
  const g=this.gl
  const sh=shader(g,'ink.vert','ink.frag')
  this.ink={sh,a:new Map()}
  g.useProgram(sh.p);g.uniform1i(sh.u.board,11)
 }
 // 笔迹由应用保留。渲染器仅缓存附近的黑板，清空或换区时可独立释放显存。
 trackInk(i,draw){
  this.releaseInk(i)
  if(!draw){this.inkSources?.delete(i);return}
  this.inkSources??=new Map()
  this.inkSources.set(i,{draw,retry:0})
 }
 releaseInk(i){
  const e=this.ink?.a.get(i)
  if(!e)return
  const g=this.gl
  if(e.v)g.deleteVertexArray(e.v)
  if(e.b)g.deleteBuffer(e.b)
  if(e.t)g.deleteTexture(e.t)
  this.ink.a.delete(i)
 }
 updateInk(c){
  if(!this.inkSources?.size)return
  const near=[],[x,y,z]=c.p,now=time()
  for(const [i,source]of this.inkSources){
   const a=this.db.actions[i],p=a.p,d=hypot(p[0]-x,p[1]-y,p[2]-z)
   const keep=this.ink?.a.has(i)
   if(d>(keep?55:53)||source.retry>now)continue
   // 同一教室优先，其次是同层的近处黑板。给已上传的纹理留出步行缓冲。
   near.push([i,d+abs(p[2]-z)*2-(keep?1:0)-(this.room?.id===a.r?100:0)])
  }
  if(this.iosWeb&&near.length>4){near.sort((a,b)=>a[1]-b[1]);near.length=4}
  const wanted=new Set(near.map(row=>row[0]))
  if(this.ink)for(const i of this.ink.a.keys())if(!wanted.has(i))this.releaseInk(i)
  for(const i of wanted){
   if(this.ink?.a.has(i))continue
   const source=this.inkSources.get(i)
   try{this.setInk(i,source.draw())}
   catch(e){
    this.releaseInk(i)
    source.retry=time()+10000
    console.warn('暂时无法显示板书',e)
   }
  }
 }
 setInk(i,image){
  if(!this.ink)this.initInk()
  const g=this.gl,a=this.db.actions[i]
  let e=this.ink.a.get(i)
  if(!e){
   const [x,y,z]=a.p,r=a.a,C=cos(r),S=sin(r)
   const data=[]
   for(let [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
    let U=(u-.5)*a.w
    data.push(x+C*U+S*.006,y+S*U-C*.006,z+(v-.5)*a.h,u,v)
   }
   e={p:a.p};this.ink.a.set(i,e)
   e.t=g.createTexture();e.b=g.createBuffer();e.v=g.createVertexArray()
   if(!e.t||!e.b||!e.v)throw Error('板书缓冲建立失败')
   g.bindVertexArray(e.v);g.bindBuffer(g.ARRAY_BUFFER,e.b)
   g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW)
   g.enableVertexAttribArray(0);g.enableVertexAttribArray(1)
   g.vertexAttribPointer(0,3,g.FLOAT,false,20,0);g.vertexAttribPointer(1,2,g.FLOAT,false,20,12)
   g.bindVertexArray(null)
  }
  g.activeTexture(g.TEXTURE0+11);g.bindTexture(g.TEXTURE_2D,e.t)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
  try{
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
   this.filters(g.TEXTURE_2D,true)
  }finally{g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)}
 }
 paintInk(c){
  this.updateInk(c)
  if(!this.ink?.a.size)return
  const {a,sh}=this.ink,g=this.gl
  g.useProgram(sh.p);g.uniformMatrix4fv(sh.u.VP,false,c.vp);g.uniform1f(sh.u.dusk,this.dusk)
  g.activeTexture(g.TEXTURE0+11);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
  for(let e of a.values()){
   if(hypot(e.p[0]-c.p[0],e.p[1]-c.p[1],e.p[2]-c.p[2])>53)continue
   g.bindTexture(g.TEXTURE_2D,e.t);g.bindVertexArray(e.v);g.drawArrays(g.TRIANGLE_STRIP,0,4)
  }
  g.bindVertexArray(null);g.disable(g.BLEND)
 }
 // 相机和场景同时停止后才启动。每一帧只渲染一个新偏移，不在同一帧连画多遍。
 // 从真正的投影矩阵采样，移动时第一帧立即丢弃旧结果，防止拖影。
 beginSample(c,count){
  const g=this.gl,w=this.fbW,h=this.fbH
  if(!count||this.q===0||this.db.meta.mobi||this.noSample){this.superN=this.sampling=0;return}
  if(!this.capture){
   this.capture=g.createFramebuffer();this.hold=g.createTexture()
   if(!this.capture||!this.hold){
    if(this.capture)g.deleteFramebuffer(this.capture)
    if(this.hold)g.deleteTexture(this.hold)
    this.capture=this.hold=null;this.noSample=true;this.sampling=0;return
   }
   g.activeTexture(g.TEXTURE0+9);g.bindTexture(g.TEXTURE_2D,this.hold)
   g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,w,h)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)
   g.bindTexture(g.TEXTURE_2D,this.tex[9])
   g.bindFramebuffer(g.FRAMEBUFFER,this.capture)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.hold,0)
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
    g.deleteFramebuffer(this.capture);g.deleteTexture(this.hold)
    this.capture=this.hold=null;this.noSample=true;this.sampling=0
    g.bindFramebuffer(g.FRAMEBUFFER,null);return
   }
   g.bindFramebuffer(g.FRAMEBUFFER,null)
  }
  if(this.superN>=count)this.superN=0
  const [a,b]=[[-.125,-.375],[.125,.375],[.375,-.125],[-.375,.125],
              [-.125,.125],[.125,-.125],[.375,.375],[-.375,-.375]][this.superN++]
  const fx=2*a/w,fy=2*b/h
  for(let n=0;n<16;n+=4){
   c.vp[n]+=fx*c.vp[n+3]
   c.vp[n+1]+=fy*c.vp[n+3]
  }
  for(let n=0;n<3;n++)c.basis[n+6]-=fx*c.basis[n]+fy*c.basis[n+3]
  this.sampling=this.superN
 }
 render(eye,now=this.clock,samples=0){
  let w=this.fbW,h=this.fbH
  const c=camera(eye,w/h),g=this.gl,s=this.shadows,cam=c.p
  this.camera=c;this.ticks++;this.clock=now
  this.stats={draws:0,tri:0}
  this.room=this.w.cameraRoom(cam)
  if(!this.lightOf){
   this.lightOf=Object.create(null)
   this.light41=new LocalLight41(this)
   this.db.actions.forEach((a,i)=>{this.light41.index(a,i);if(a.type==='light')this.lightOf[a.r]=i})
  }
  if(!this.quickEntry&&this.ticks%9===1)this.around(c.p)
  this.update()
  if(this.stale)this.shade(c,1)
  const move=abs(cam[0]-this.shadowAnchor[0])>6.4||abs(cam[1]-this.shadowAnchor[1])>6.4||abs(cam[2]-this.shadowAnchor[2])>8
  if(this.nearStale||move)this.shade(c,0)
  this.stats.shadowCalls=this.stats.draws;this.stats.draws=0;this.stats.tri=0
  if(!this.db.meta.mobi)this.beginSample(c,this.pixel41?0:samples)
  this.light41.bind(c)
  this.reflect(c,eye)
  this.scenePass(c,false,this.fbW,this.fbH)
  if(this.pixel41){
   // 颜色纹理使用线性取样。每个输出格中心正好落在四个高分辨率样本之间。
   g.bindFramebuffer(g.FRAMEBUFFER,null)
   g.viewport(0,0,this.canvas.width,this.canvas.height)
   g.disable(g.BLEND);g.disable(g.DEPTH_TEST)
   const {p,u}=this.print41
   g.useProgram(p);g.uniform2f(u.invSize,1/w,1/h);g.uniform2f(u.zf,c.n,c.f)
   this.friends41(c,u)
   g.bindVertexArray(this.proj);g.drawArrays(g.TRIANGLES,0,3);g.bindVertexArray(null)
  }else if(this.q>0){
   const n=this.sampling
   g.bindFramebuffer(g.FRAMEBUFFER,n?this.capture:null)
   if(n>1){
    g.enable(g.BLEND);g.blendColor(0,0,0,1/n)
    g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA)
   }
   g.disable(g.DEPTH_TEST);g.useProgram(this.grade.p)
   const u=this.grade.u
   g.uniform2f(u.zf,c.n,c.f);g.uniform2f(u.invSize,1/w,1/h);g.uniform1f(u.quality,this.q)
   g.bindVertexArray(this.proj);g.drawArrays(g.TRIANGLES,0,3);g.bindVertexArray(null)
   if(n){
    g.disable(g.BLEND)
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null)
    g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST)
    g.bindFramebuffer(g.READ_FRAMEBUFFER,null)
    this.stats.samples=n
   }
  }
  this.stats.mb=+(this.vram/1048576).toFixed(2)
  if(this.iosWeb){
   let bytes=0,n=0
   for(const r of this.parts.values())if(/_f\d+$/.test(r.key)){bytes+=r.size;n++}
   this.stats.floorCount=n
   this.stats.floorMB=+(bytes/1048576).toFixed(2)
   this.stats.shadowMB=+((s[0].s**2+s[1].s**2)*2/1048576).toFixed(2)
  }
  this.stats.ready=this.parts.size;this.stats.load=this.queue.length+this.inflight
  return this.stats
 }
 reflect(c,eye){
  if(!this.q||!this.mirrorBuffer||this.spare||this.integrated&&this.q<2&&!this.sampling&&!this.precise){
   this.plane=this.mirrorCam=null;return
  }
  const [x,y,z]=c.p
  const view=c.fw,q=this.q
  let plane=null
  if(q>0&&x>103.62&&x<222&&y>75&&y<179&&view[0]<-.29&&view[2]>-.189&&z<35.1)plane=[1.,0.,0.,103.347]
  if(!plane&&(!this.room||z>26.)&&z>-.19&&z<122.){
   const waters=[[155.,120.,15.,-.29],[225.,19.,41.,-.32],[290.,37.,51.,-.32],[94.,-71.,51.,-.32],[171.,-35.,28.,-.32]]
   for(let [x0,y0,r,level]of waters){
    let b=[x0,y0,level],d=hypot(x-x0,y-y0,z-level)
    if(d>r+(q===2?116:q===1?51:19)||!inView(c,b,r)||c.t>Math.atan(c.ty)+.054)continue
    if(x0===155.&&x<110&&y>55)continue
    plane=[0.,0.,1.,level];break
   }
  }
  if(!plane&&q>0&&z<44){
   if(x>92&&x<191&&y>66&&y<187&&view[0]<-.18)plane=[1.,0.,0.,x>103.62?103.347:91.]
   else if(y>96.&&y<169&&x>221&&x<275&&view[1]<-.3)plane=[0.,1.,0.,92.]
   else if(y<30&&y> -4&&x<77&&x> -46&&view[1]>.17)plane=[0.,-1.,0.,-30.]
   else if(x> -282&&x< -136&&y> -73&&y<73&&view[0]<-.38)plane=[1.,0.,0.,-290.5]
   else if(x< -82&&x> -185&&y>21&&y<49&&view[0]>.172)plane=[-1.,0.,0.,47.]
  }
  this.plane=plane
  if(!plane){this.mirrorCam=null;return}
  const n=plane.slice(0,3),dist=dot(c.p,n)-plane[3],a=dot(view,n)
  const p=c.p.map((v,i)=>v-2*dist*n[i])
  const v=view.map((t,i)=>t-2*a*n[i])
  const r=this.mirrorCam
  if(!r||!this.sampling&&this.ticks%[5,6,3][q]===0||dot(r.fw,v)<.994||hypot(...p.map((l,i)=>l-r.p[i]))>.631){
   const eye0={p,a:atan2(v[1],v[0]),pitch:Math.asin(v[2]),fov:(eye.fov||63.2)*1.113,roll:-(eye.roll||0)}
   let cam=this.mirrorCam=camera(eye0,this.rW/this.rH)
   this.scenePass(cam,true,this.rW,this.rH)
   this.stats.mirror=this.stats.draws
   this.stats.draws=0;this.stats.tri=0
  }
 }
 scenePass(c,ref,w,h){
  const g=this.gl,s=this.shadows
  this.collect(c,ref?3:0)
  g.activeTexture(g.TEXTURE0+13)
  g.bindTexture(g.TEXTURE_2D,this.tex[ref||!this.mirrorCam?6:13])
  g.bindFramebuffer(g.FRAMEBUFFER,ref?this.mirrorBuffer:this.q===0&&!this.pixel41?null:this.frame)
  g.viewport(0,0,w,h);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.depthMask(true)
  g.clearColor(.701,.812,.876,1.)
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  g.disable(g.CULL_FACE);g.disable(g.BLEND)
  const common=program=>{
   const u=program.u
   g.useProgram(program.p)
   if(u.cam)g.uniform3fv(u.cam,c.p)
   if(u.time)g.uniform1f(u.time,this.clock)
   if(u.sun)g.uniform3fv(u.sun,this.sun)
   if(u.exposure)g.uniform1f(u.exposure,this.exposure||1.01)
   if(u.dusk)g.uniform1f(u.dusk,this.dusk)
   if(u.weather)g.uniform1f(u.weather,this.fog)
  }
  const world=prog=>{
  common(prog)
  const u=prog.u
  g.uniformMatrix4fv(u.VP,false,c.vp)
  g.uniform1f(u.mirrored,ref?-1:this.mirrorCam?1:0)
  g.uniform4fv(u.mirrorPlane,this.plane||[0,0,1,0])
  g.uniformMatrix4fv(u.mirrorVP,false,this.mirrorCam?.vp||c.vp)
  g.uniformMatrix4fv(u.shadowVP,false,s[0].vp)
  g.uniformMatrix4fv(u.zoneVP,false,s[1].vp)
  g.uniform4f(u.shInfo,1/s[0].s,1/s[1].s,s[0].span/s[0].s,s[1].span/s[1].s)
  g.uniform1f(u.quality,this.q)
  g.uniform1f(u.probeStep,this.db.meta.probes?1/this.db.meta.probes.size:0)
  if(u.diningSlot)g.uniform1f(u.diningSlot,this.db.meta.probes?.slots?.D_1??-1)
  const rr=this.room,L=rr?this.lightOf[rr.id]:undefined
  if(u.fieldState41)g.uniform3f(u.fieldState41,ref?0:this.light41.mode,this.light41.left||0,this.light41.right||0)
  if(L!==undefined){
   const [x,y,z,ww,hh,direction=0]=rr.rect
   if(u.spotEx)g.uniform4f(u.spotEx,cos(direction),sin(direction),ww*.5,hh*.5)
   g.uniform4f(u.bound,x-ww*.5,x+ww*.5,y-hh*.5,y+hh*.5)
   g.uniform4f(u.spot,x,y,z+1.849,this.w.states[L].val)
  }else g.uniform4f(u.bound,0,0,0,0)
  if(u.netHit){
   let hit=this.court?.active&&this.court.net()
   if(hit)g.uniform4fv(u.netHit,hit)
   else if(prog.hadNet)g.uniform4f(u.netHit,0,0,0,0)
   prog.hadNet=!!hit
  }
  if(u.showTally){
   const club=!ref&&this.court?.active&&this.court.solo
   const panel=club?.dress?.panel
   g.activeTexture(g.TEXTURE0+11)
   if(panel)panel.bind(club.g?.session)
   else g.bindTexture(g.TEXTURE_2D,this.tex[6])
   g.uniform1f(u.showTally,panel?1:0)
  }
  }
  if(this.wall&&!ref){
   world(this.wall)
   for(let i=0;i<this.solid.length;i++)this.batchDraw(this.solid[i])
   world(this.primary)
   for(let i=0;i<this.cut.length;i++)this.batchDraw(this.cut[i])
  }else{world(this.primary);this.opaque()}
  if(!ref)this.paintInk(c)
  if(!ref&&this.court?.active)this.court.paint(c)
  else if(!ref&&this.cast)this.cast.draw(c)
  if(!ref&&this.shoal?.active)this.shoal.drawCarp(c)
  if(!ref&&window.JLSports41?.active())window.JLSports41.draw(c)
  common(this.dome)
  g.uniformMatrix3fv(this.dome.u.basis,false,c.basis)
  g.bindVertexArray(this.proj)
  g.depthMask(false);g.drawArrays(g.TRIANGLES,0,3)
  g.useProgram(this.primary.p);g.bindBuffer(g.ARRAY_BUFFER,this.inst)
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
  this.gbufs.sort((a,b)=>b[1]-a[1])
  for(let t=0;t<this.gbufs.length;t++)this.batchDraw(this.gbufs[t][0],true)
  if(!ref&&(this.shoal?.active||this.shoal?.wave.length))this.shoal.draw(c)
  g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null)

 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={Cadence,Candidates,prepare,Engine,camera,unfoldMesh}
scope.JLRender={iosWeb,Cadence,Engine,camera,shader,warm,initial,context,yieldWork,readDB,loadFile,decompress,nextFrame,unit,distTo}
})(globalThis)

;
/* 一声笑对应一段动作。Web Audio 时钟和动作进度每帧只比较数值。
 * 过门、换场和后台恢复时，可以从同一个姿态继续或收声，避免单字叠放。
 */
(function(scope){
'use strict'
function bytes(b){
 if(b instanceof Uint8Array)return b.slice().buffer
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b).buffer
 return Uint8Array.from(atob(b),x=>x.charCodeAt(0)).buffer
}
class Cue{
 constructor(out,key='laugh'){this.out=out;this.key=key;this.node=null;this.count=0}
 stop(){
  let n=this.node
  if(!n)return
  this.node=null
  const t=n.context.currentTime
  this.gain.gain.setTargetAtTime(0,t,.009)
  try{n.stop(t+.045)}catch{}
 }
 start(pos,level=.94){
  let o=this.out,b=o.files?.[this.key],c=o.ctx
  this.stop()
  if(!b||!c||o.silent||!o.g||c.state!=='running'||!(pos>=0&&pos<b.duration-.016))return false
  const src=c.createBufferSource(),g=c.createGain(),t=c.currentTime
  src.buffer=b;src.connect(g);g.connect(o.g)
  g.gain.value=0;g.gain.setTargetAtTime(level,t,.005)
  src.onended=()=>{src.disconnect();g.disconnect();if(this.node===src)this.node=null}
  src.start(t,pos)
  this.node=src;this.gain=g;this.began=t-pos;this.count++
  return true
 }
 sync(age){
  const {out:o,key}=this,c=o.ctx,b=o.files?.[key]
  if(!c||!b||o.silent||c.state!=='running'||document.hidden||!(age>=0&&age<b.duration-.022)){this.stop();return}
  if(this.node&&Math.abs(c.currentTime-this.began-age)<.21)return
  if(age>b.duration-.096)return
  this.start(age,.88)
 }
}
scope.JLCue=Cue
scope.JLSourceBytes=bytes
})(globalThis)

;
(function(scope){
'use strict'
class Sound{
 constructor(){
  this.giggle=new JLCue(this);this.ring=new JLCue(this,'bell');this.files={};this.silent=false;this.started=false;this.level=.89;this.inside=0;this.cont=0
 }
 async start(){
  if(this.ctx&&this.ctx.state!=='running'&&this.ctx.state!=='closed')await this.ctx.resume().catch(()=>{})
  if(this.started)return
  if(!this.loading)this.loading=this.prepare().finally(()=>this.loading=null)
  return this.loading
 }
 async prepare(){
  if(!window.AudioContext&&!window.webkitAudioContext)return
  let c=this.ctx
  if(!c){
   c=this.ctx=new (window.AudioContext||webkitAudioContext)()
   this.g=c.createGain();this.g.gain.value=this.silent?0:this.level;this.g.connect(c.destination)
  }
  if(c.state==='suspended')await c.resume().catch(()=>{})
  // 仍由原手势解锁音频。慢网初次联机时把两个传输位置先让给身边同学。
  if(window.JLHttp?.holdAudio54?.())await new Promise(r=>setTimeout(r,1800))
  const obj=await JLRender.loadFile('audio')
  const keys=Object.keys(obj)
  await Promise.all(keys.map(async k=>{
   const b=JLSourceBytes(obj[k])
   try{this.files[k]=await c.decodeAudioData(b)}catch(e){console.warn('环境声音',k,e.message)}
  }))
  this.started=true
  this.yard=this.play('yard',.001,1,0,true)
  this.room=this.play('room',.001,1,0,true)
  this.fade(this.inside,true)
 }
 toggle(){
  this.silent=!this.silent
  if(this.silent){this.stopBell();this.giggle.stop()}
  if(this.g)this.g.gain.setTargetAtTime(this.silent?0:this.level,this.ctx.currentTime,.041)
  return this.silent
 }
 fade(value,force=false){
  if(!force&&Math.abs(value-this.inside)<.028)return
  this.inside=value
  if(!this.started)return
  if(this.yard)this.yard.gain.setTargetAtTime(1.-.816*value,this.ctx.currentTime,.737)
  if(this.room)this.room.gain.setTargetAtTime(.088+value*1.067,this.ctx.currentTime,.53)
 }
 play(key,vol=1,speed=1,delay=0,loop=false,pan=0){
  if(!this.started||(!loop&&this.silent)||!this.files[key])return
  const c=this.ctx,b=c.createBufferSource(),gain=c.createGain()
  b.buffer=this.files[key];b.playbackRate.value=speed;b.loop=loop;gain.gain.value=vol
  b.connect(gain)
  if(pan&&c.createStereoPanner){let p=c.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(this.g)}
  else gain.connect(this.g)
  b.start(c.currentTime+delay)
  return gain
 }
 step(running=false){
  let now=performance.now()
  if(this.lastFoot&&now-this.lastFoot<189)return
  this.lastFoot=now
  this.cont=(this.cont+(Math.random()>.4?3:1))%8
  this.play('sole'+this.cont,(.54+.205*Math.random())*(.63+.49*this.inside)*(running?1.16:1),.936+.128*Math.random()+(running?.133:0),0,false,this.cont%2?-.19:.19)
 }
 // 弱网下解码可能跨过一次切后台，连尚未出声的请求一起作废。
 stopBell(){
  this.ringID=(this.ringID||0)+1
  this.ring.stop()
 }
 async bell(valid=null){
  if(this.silent)return false
  const id=this.ringID=(this.ringID||0)+1
  try{await this.start()}catch(e){console.warn('上课铃',e.message);return false}
  if(this.silent||id!==this.ringID||document.hidden||(valid&&!valid()))return false
  return this.ring.start(0,1.)
 }
 action(a,on){
  if(!a)return
  let k=a.type
  if((k==='door'||k==='light'||k==='book')&&!on)k={door:'close',light:'off',book:'page'}[k]
  if(k==='chalk')return
  this.play(k,.923,.972+Math.random()*.054,k==='close'?.37:0)
 }
}
scope.JLSound=Sound
})(globalThis)

;
/* 取景册。米制位置取自同一版校园，朝向从东逆时针，第三维是脚点。
 * 参照小图一律由 rollproof.cjs 从模型生成。画面与提示只用于在复原场景内找机位。
 */
;(function(scope){
const reels=[
 ['早读以前','过了校门，去找靠窗的座位。','leaf','#205344'],
 ['课间十分钟','下课铃响了，去别的楼看看。','light','#35586a'],
 ['午后的风','顺着水边走，绕到红墙里面。','boat','#965637'],
 ['放学以后','看台下的跑道，还剩半圈阳光。','track','#8e3e30']]
const raw=[
 ['gate','第一眼','东门外','站在人行横道附近，让钟塔和题字隔着校门相望。',[321.71,134.43,.025],-3.061,.081,7.7],
 ['badge','蓝墙之间','综合楼前','沿台阶前的车道向南走几步，抬头把校徽放进画面。',[137,113.76,.025],2.827,.234,7.1],
 ['sky','一方天光','综合楼 · 二层','进门后绕到栏杆旁，把人梯和玻璃顶收在一起。',[86.769,120.19,4.14],2.757,.136,3.15,'G-2-庭'],
 ['arc','转个弯','弧廊 · 三层','沿着通往图书馆的弧廊走到中段。从白柱之间找广场。',[95,65.46,8.1],.712,-.175,3.6,'L-3-弧'],
 ['hall','快上课了','①号楼 · 三层','从图书馆这端向西看，教室在左，储物柜在右。',[64.583,40.399,8.1],3.011,-.04,5.8,'T1-3-H'],
 ['desk','还是老位置','①号楼 · 三层','坐到最后一排，把窗外的树梢、书摞和黑板一起拍下来。',[57.31145,31.865,8.104],3.636,-.097,2.48,'T1-3-10','seat'],
 ['note','没翻完的书','综合楼 · 四层','去西边的学习桌，隔着书本拍对面的黄色窗带。',[44.575,111.791,12.06],-3.085,-.113,1.94,'G-4-采'],
 ['between','楼与楼之间','③号楼 · 三层','从南面的长窗望下去，树影落在两楼之间。',[-27.456,138.873,8.1],-1.5708,-.109,2.17,'T3-3-05'],
 ['canopy','树梢的高度','实验楼 · 二层','找到南侧的眺台，隔着栏杆回看③号楼。',[19.73,188.223,4.14],-1.757,-.072,2.99,'X-2-眺'],
 ['bridge','连廊尽头','连廊 · 三层','从综合楼往实验楼走，在玻璃廊里向西看笔直的路。',[82.401,182.0605,8.1],Math.PI,-.06,2.7,'X-3-连'],
 ['physics','下一节物理','实验楼 · 一层','到西侧实验台旁边，让窗户和黑板分居画面两侧。',[-16.754,194.551,.18],-2.51,-.104,3.16,'X-1-实1'],
 ['west','窗外的晚霞','②号楼 · 四层','往北廊东端走，到转角的西窗边，切换黄昏再拍。',[35.849,95.768,12.06],2.964,-.029,1.18,'T2-4-W','dusk'],
 ['shelves','书架迷宫','图书馆 · 三层','在开放书架的西北端，寻找一排排平行的木书柜。',[123.139,41.316,8.1],-.763,-.059,2.72,'L-3-东'],
 ['lunch','等你吃饭','餐饮中心 · 二层','站在北侧的圆凳间，把成排的桌子拍进来。',[-72.59271,-62.28255,4.14],-1.40085,-.12,4.4,'D-2-餐'],
 ['prints','小小画展','南侧斜翼 · 一层','找到靠窗的移动展架，回头看一排风景画。',[75.30497,-12.73556,.18],2.85197,-.129,2.56,'Y1-展示'],
 ['dome','圆顶下','临湖圆厅 · 三层','从楼梯一侧走进大厅，抬头看一圈天窗。',[197.886,46.342,8.1],-1.335,.134,2.6,'P-3-圆'],
 ['water','湖边慢慢走','学子湖岸','沿着砖红色小路望向红柱和圆窗，让链栏落在左边。',[247.426,53.168,.025],-2.519,.119,5.8],
 ['red','拾级而上','魁星楼前','穿过三孔门，在第二段石阶之前抬头找朱门。',[184.35,235.028,.884],1.568,.389,3.87],
 ['shuttle','蓝色球馆','蓝顶球馆 · 一层','站在小跨球馆的一端，从网前向上看蓝墙和桁架。',[-197.817,145.213,.18],1.183,.093,4.35,'B-1-羽'],
 ['spin','逆光的球桌','蓝顶球馆 · 二层','沿楼上长窗走到乒乓球桌旁，对着黄色墙面。',[-142.725,146.245,4.14],4.346,-.088,2.23],
 ['hoops','最后一球','室外篮球场','从球场北面向南看。中圈在正前方，旗台在右手边。',[-134.211,44.644,.025],-1.53,.103,6.42],
 ['field','草地中线','操场','走到球场中心，沿着白线望向西边的看台。',[-215.371,22.667,.025],2.923,.036,7.34],
 ['stage','谢幕之后','体艺中心 · 二层','沿演出厅后排往中间走，把红椅和舞台摆进画面。',[-312.6695,-28.976,4.14],4.71239,-.053,4.1,'R-2-礼堂后'],
 ['sunset','再看一眼','跑道侧看台 · 二层','从看台的阴影里看向操场，切换黄昏拍下放学的天空。',[-289.632,16.24,4.14],-.235,.004,8.93,'R-2-跑道侧看台','dusk']]
const tasks=raw.map(([id,title,where,clue,p,a,t,r,room,mode],i)=>({id,title,where,clue,p,a,t,r,room,dusk:mode==='dusk',seat:mode==='seat',i,roll:Math.floor(i/6)}))
scope.JLReel={reels,tasks}
})(globalThis)

;
/* 本地相机的底片库。在浏览器内把原图和相册目录分开保存，打开时只加载小图。 */
(function(scope){
'use strict'
const KEY='JL-memory-camera-1'
function connect(){
 return new Promise((ok,no)=>{
  const q=indexedDB.open(KEY,1)
  q.onupgradeneeded=()=>{
   const d=q.result
   for(const k of ['roll','prints'])if(!d.objectStoreNames.contains(k))d.createObjectStore(k)
  }
  q.onblocked=()=>no(Error('此标签页的相册被占用'))
  q.onerror=()=>no(q.error)
  q.onsuccess=()=>ok(q.result)
 })
}
function tx(d,names,mode,fn){
 return new Promise((ok,no)=>{
  const t=d.transaction(names,mode)
  const q=fn(...names.map(k=>t.objectStore(k)))
  t.oncomplete=()=>ok(q?.result)
  t.onabort=t.onerror=()=>no(t.error||Error('浏览器没有保留底片'))
 })
}
class LocalPhotos{
 constructor(){
  this.db=null;this.items=[];this.spare=new Map();this.ok=true
  this.loaded=this.init()
 }
 async init(){
  try{
   let d=await connect()
   d.onversionchange=()=>{d.close();this.db=null;this.ok=false}
   this.db=d
   const all=await tx(d,['roll'],'readonly',s=>s.getAll())
   this.items=all.filter(x=>typeof x?.id==='string'&&typeof x.pic==='string'&&/^data:image\/jpeg;base64,/.test(x.pic)).sort((a,b)=>b.time-a.time)
  }catch(_){this.ok=false}
 }
 async add(item,blob,appendOnly=false){
  await this.loaded;this.items.unshift(item)
  try{
   await tx(this.db,['roll','prints'],'readwrite',(r,p)=>{if(appendOnly){r.add(item,item.id);p.add(blob,item.id)}else{r.put(item,item.id);p.put(blob,item.id)}})
   return true
  }catch(_){this.spare.set(item.id,blob);return false}
 }
 async get(item){
  await this.loaded
  if(this.spare.has(item.id))return this.spare.get(item.id)
  const b=await tx(this.db,['prints'],'readonly',p=>p.get(item.id))
  if(!(b instanceof Blob))throw Error('未找到原片。请检查当前浏览器是否保留了相册。')
  return b
 }
 async rename(id,note){
  await this.loaded
  const item=this.items.find(v=>v.id===id)
  if(!item)return false
  const newItem={...item,note:note.trim().slice(0,32)}
  if(!this.spare.has(id))await tx(this.db,['roll'],'readwrite',s=>s.put(newItem,id))
  item.note=newItem.note
  return true
 }
 async remove(id){
  await this.loaded
  if(!this.spare.has(id))await tx(this.db,['roll','prints'],'readwrite',(r,p)=>{r.delete(id);p.delete(id)})
  this.spare.delete(id)
  this.items=this.items.filter(q=>q.id!==id)
 }
}
scope.JLAlbum=LocalPhotos
})(globalThis)

;
/* 把自己的取景冲印为明信片和六张一组的纪念页。取景只读离线 WebGL 的颜色缓冲。 */
(function(scope){
'use strict'
const sans='"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
const serif='"Noto Serif CJK SC","Songti SC","SimSun",serif'
const ink='#1c3e39',red='#aa4933'
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d',{alpha:false})
}
function txt(c,s,x,y,size,font=serif,color=ink,weight='600',maxWidth=1e4,align='left'){
 c.font=weight+' '+size+'px '+font;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,maxWidth)
}
function line(c,x,y,w,h=2,color=ink){
 c.fillStyle=color;c.fillRect(x,y,w,h)
}
function paper(c,w,h){
 const g=c.createLinearGradient(0,0,w,h)
 g.addColorStop(0,'#fbf9f1');g.addColorStop(.64,'#f6f1e4');g.addColorStop(1,'#eee6d6')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 const d=canvas(256,256),f=d.createImageData(256,256);let s=47439
 for(let i=0;i<f.data.length;i+=4){
  s=(s*16807)%2147483647
  f.data[i]=f.data[i+1]=f.data[i+2]=s%254;f.data[i+3]=255
 }
 d.putImageData(f,0,0)
 c.save();c.globalAlpha=.039;c.fillStyle=c.createPattern(d.canvas,'repeat');c.fillRect(0,0,w,h);c.restore()
}
function seal(c,x,y,d,i){
 c.save();c.translate(x,y);c.rotate(-.136);c.scale(d/232,d/232)
 const to=(u,v)=>c.lineTo(u,v)
 c.strokeStyle=red;c.lineWidth=3.5;c.fillStyle=red;c.globalAlpha=.902
 for(const size of [110,99]){c.beginPath();c.arc(0,0,size,0,2*Math.PI);c.stroke();c.lineWidth=2.2}
 const str='吉 林 一 中'.replaceAll(' ','')
 for(let j=0;j<4;j++){
  c.save();c.rotate((j-1.5)*.515);txt(c,str[j],0,-61,31,serif,red,'700',50,'center');c.restore()
 }
 for(let side of [-1,1])txt(c,'✧',side*81,13,25,serif,red,'600',38,'center')
 c.beginPath();to(-63,31);to(63,31)
 for(const s of [-1,1]){
  c.moveTo(s*12,30);to(s*12,-18);to(s*18,-18);to(0,-45);to(-s*18,-18);to(-s*12,-18)
  c.moveTo(s*12,8);to(s*49,8);to(s*49,30)
  for(let a of [21,31,41]){
   c.moveTo(a*s,14);to(a*s,23)
  }
 }
 c.stroke();c.beginPath();c.arc(0,-6,6,0,Math.PI*2);c.stroke()
 c.beginPath();c.moveTo(0,-6);to(0,-10);c.moveTo(0,-6);to(4,-6);c.stroke()
 for(let a of [11,17,23])line(c,-5,a,10,2,red)
 txt(c,i||'松江南路',0,64,23,serif,red,'700',126,'center')
 line(c,-38,74,76,1.5,red)
 c.restore()
}
function paste(c,img,x,y,w,h,fit=false){
 let ratio=fit?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height)
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 c.drawImage(img,x+(w-img.width*ratio)/2,y+(h-img.height*ratio)/2,img.width*ratio,img.height*ratio)
 c.restore()
}
const jpeg=(ctx,quality=.953)=>new Promise((ok,no)=>ctx.canvas.toBlob(b=>b?ok(b):no(new Error('照片生成失败')),'image/jpeg',quality))
async function decoded(blob){
 if('createImageBitmap'in window){
  try{return await createImageBitmap(blob)}catch(_){}
 }
 const url=URL.createObjectURL(blob),i=new Image();i.src=url
 try{await i.decode();return i}finally{URL.revokeObjectURL(url)}
}
async function printOne(item,blob){
 const im=await decoded(blob),w=im.width+154,h=im.height+368,c=canvas(w,h)
 paper(c,w,h)
 paste(c,im,77,73,im.width,im.height,true);im.close?.()
 const st=item.note||item.title
 const foot=h-294
 txt(c,st,80,foot+112,w<1510?49:58,serif,ink,'600',w-446)
 txt(c,'吉林一中   /   '+item.where+'     ·     '+item.when,83,foot+188,28,sans,'#49655e','400',w-458)
 line(c,84,foot+221,w-460,2,'#b8b7a9')
 txt(c,'校园三维复原    ·    取景纪念',84,foot+265,23,sans,'#8a806e','400')
 seal(c,w-200,foot+123,217,item.serial)
 return jpeg(c,.964)
}
async function contact({title,tag,color,items,get}){
 const w=2864,h=3077,c=canvas(w,h)
 paper(c,w,h)
 txt(c,'松 江 南 路 一 号     /     吉 林 一 中',124,137,34,sans,color,'500')
 txt(c,title,120,288,97,serif,color,'700')
 txt(c,tag,2738,277,43,sans,color,'400',1430,'right')
 line(c,124,364,2616,3,color)
 for(let j=0;j<6;j++){
  const q=items[j],x=124+1335*(j%2),y=409+819*Math.floor(j/2)
  if(!q)continue
  const im=await decoded(await get(q))
  line(c,x,y,1282,721,'#e5e0d3')
  paste(c,im,x,y,1282,721,true);im.close?.()
  txt(c,String(j+1).padStart(2,'0'),x+3,y+781,38,'Georgia,serif',red,'600')
  txt(c,q.note||q.title,x+90,y+781,36,serif,ink,'600',737)
  txt(c,q.where,x+1274,y+781,27,sans,'#52615e','400',406,'right')
 }
 line(c,124,h-170,2616,2,'#b8b6a9')
 txt(c,'回到吉林一中    ·    校园三维复原',124,h-82,31,sans,color,'400')
 txt(c,'取 景 纪 念    /    '+new Date().getFullYear(),2728,h-82,32,sans,color,'500',1660,'right')
 return jpeg(c)
}
function download(data,filename){
 const a=document.createElement('a'),url=URL.createObjectURL(data)
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
scope.JLPrint={canvas,download,printOne,contact,jpeg,paste,decoded}
})(globalThis)

;
/* 三张一局的校园看图认路。记录只存在本地，不展示经纬度，答案是模型取景点。 */
(function(scope){
'use strict'
const {tasks}=JLReel,{clamp}=JLPhysics
const $=id=>document.getElementById(id)
class Quiz{
 constructor(folio,db){
  this.f=folio;this.sites=db.meta.siteMap
  this.map=this.createMap(db)
  this.best=0;this.used=[]
  try{this.best=Number(localStorage.getItem('JL-diaries-guess'))||0}catch(_){}
 }
 createMap(db){
  const bg=this.sites
  let svg='<rect x="-386" y="-320" width="766" height="644" fill="#eff0df"/>'
  if(bg)for(let [k,c] of [['edge','#c5d5b3'],['drive','#fcf9ed'],['path','#ead6b7'],['square','#e6c5a1'],['pool','#87bdbb'],['athletics','#82ae93'],['lakes','#7bb6c0']]){
   svg+='<path fill-rule="evenodd" d="'+bg[k].map(a=>'M'+a.map(z=>z.join(',')).join('L')+'Z').join(' ')+'" fill="'+c+'"/>'
  }
  svg+='<rect x="-261" y="-111" width="92" height="177" rx="45" fill="#bc714e"/><rect x="-251" y="-101" width="72" height="157" rx="36" fill="#78a47d"/><path d="M-249 -75h68v105h-68Z M-249 -22h68" fill="none" stroke="#eeefd5" stroke-width="2"/><circle cx="-215" cy="-22" r="10" fill="none" stroke="#eeefd5" stroke-width="1.8"/>'
  for(let b of Object.values(db.buildings)){
   for(let poly of [b.p,...(b.parts||[])])svg+='<polygon points="'+poly.map(p=>p[0]+','+-p[1]).join(' ')+'" fill="#587e71" stroke="#315c4e" stroke-width="1.3" />'
  }
  const labels=[[-331,-230,'↑ 北'],[310,-144,'东门'],[-96,-249,'北门'],[68,-151,'综合楼'],[0,-146,'③'],[0,-92,'②'],[0,-41,'①'],[150,78,'湖'],[-213,17,'操场'],[-218,236,'生活区']]
  for(let [x,y,l] of labels)svg+='<text x="'+x+'" y="'+y+'">'+l+'</text>'
  return svg
 }
 nextQuestion(){
  this.mark=null;this.result=null;this.full=false;this.end=false
  this.q=this.set[this.seq];this.draw()
 }
 play(){
  let choices=tasks.filter(v=>!this.used.includes(v.id)&&!!this.f.frames[v.id])
  if(choices.length<3){this.used=[];choices=tasks.filter(v=>this.f.frames[v.id])}
  if(choices.length<3){this.f.say('请先确认相册的取景小图完整。');return}
  const set=[]
  while(set.length<3){
   const list=choices.filter(q=>!set.includes(q)&&set.every(o=>q.roll!==o.roll&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])>27))
   let ar=list.length?list:choices.filter(q=>!set.includes(q))
   const t=ar[Math.floor(Math.random()*ar.length)]
   this.used.push(t.id);set.push(t)
  }
  this.seq=0;this.set=set;this.answers=[];this.nextQuestion()
 }
 total(){return this.answers.reduce((v,a)=>v+a.score,0)}
 pin(p){
  if(this.result||this.end)return
  this.mark=[clamp(p[0],-365,362),clamp(p[1],-300,307)]
  this.marks();$('quizLock').disabled=false
 }
 marks(){
  let m='',r=this.result
  const point=(x,y,c)=>'<g transform="translate('+x+' '+(-y)+')"><ellipse rx="12" ry="5" fill="#382e143b"/><path d="M0 0C-3 -9 -15 -13 -15 -26A15 15 0 0 1 15 -26C15 -13 3 -9 0 0Z" fill="'+c+'" stroke="#fff8df" stroke-width="3.4"/><circle cy="-26" r="5" fill="#fff8df"/></g>'
  if(this.mark){
   const [x,y]=this.mark,[a,b]=this.q.p
   if(r){
    m+='<path d="M'+x+' '+-y+'L'+a+' '+-b+'" stroke="#154738" stroke-width="4.1" stroke-dasharray="8 5"/><circle cx="'+a+'" cy="'+-b+'" r="17" fill="#1d7c5144" stroke="#2e6853" stroke-width="2"/>'
   }
   m+=point(x,y,'#c2482b')
   if(r)m+=point(a,b,'#186d55')
  }
  $('pinLayer').innerHTML=m
 }
 lock(){
  if(!this.mark||this.result||this.end)return
  const [x,y]=this.mark,[a,b]=this.q.p
  let dist=Math.hypot(x-a,y-b),score=Math.round(100*Math.exp(-Math.max(0,dist-12)/92))
  this.result={q:this.q,score,dist:Math.round(dist),pin:this.mark}
  this.answers.push(this.result);this.draw()
  if(this.seq===2&&this.total()>this.best){
   this.best=this.total()
   try{localStorage.setItem('JL-diaries-guess',this.best)}catch(_){}
  }
 }
 action(op,n){
  if(op==='quizNext'){
   if(!this.result)return
   if(++this.seq<3)this.nextQuestion()
   else{this.end=true;this.draw()}
  }
  if(op==='quizLock')this.lock()
  if(op==='quizNew')this.play()
  if(op==='quizBig'&&!this.result){this.full=!this.full;$('quizShot').classList.toggle('full',this.full);$('quizZoom').textContent=this.full?'看局部':'看全图'}
  if(op==='quizVisit')this.f.seek(n,true)
 }
 draw(){
  if(!this.set){this.play();return}
  const page=$('folioPage')
  if(this.end){
   page.innerHTML='<section class="gameFinish"><p class="recapTitle">三张取景 · 本局成绩</p><h2>'+this.total()+' <i>/ 300</i></h2><p>本机最好成绩　'+this.best+'</p><div class="recap">'+this.answers.map(v=>'<button data-fl="quizVisit" data-value="'+v.q.i+'"><img alt="" src="'+this.f.frames[v.q.id]+'"><strong>'+v.q.where+'</strong><span>差 '+v.dist+' 米　+ '+v.score+' 分</span><span>进校园看看　↗</span></button>').join('')+'</div><button class="flPrimary" data-fl="quizNew">再来三张　↻</button></section>'
   page.scrollTop=0;return
  }
  const r=this.result,k=this.q
  let answer=r?'<div class="quizAnswer"><div><strong>'+k.where+'</strong><p>离拍照点 '+r.dist+' 米　<span>+'+r.score+' 分</span></p></div><button class="flMainLink" data-fl="quizVisit" data-value="'+k.i+'">去看看　↗</button></div>':'<p>在总图上点一下，猜猜拍照的人站在哪里。</p>'
  const prog=[0,1,2].map(i=>'<i class="'+(i<this.answers.length?'ok':i===this.seq?'current':'')+'"></i>').join('')
  page.innerHTML='<div class="quiz"><section class="question"><div class="quizStats"><span>第 '+(this.seq+1)+' 张　/　3</span><div>'+prog+'</div><span>本局　'+this.total()+' 分</span></div><h2>'+(r?(r.score===100?'就是这里！':r.score>65?'快到啦':'原来在这里'):'我是在哪儿拍的？')+'</h2><figure id="quizShot" class="'+(this.full||r?'full':'')+'"><img alt="本局的三维校园线索" src="'+this.f.frames[k.id]+'">'+(r?'':'<button data-fl="quizBig" id="quizZoom">'+(this.full?'看局部':'看全图')+'</button>')+'</figure>'+answer+'</section><section class="pinPanel"><div class="board"><svg id="campusGame" tabindex="0" role="application" aria-label="在总图点击或用方向键选点，按回车确认" viewBox="-387 -313 760 633" xmlns="http://www.w3.org/2000/svg">'+this.map+'<g id="pinLayer"></g></svg></div><div class="quizFoot"><div>'+(r?'<b>● 你的选择</b>　<span>● 拍照点</span>':'点一下标记，再点可修改')+'<br><small>校园模型示意　·　© OpenStreetMap contributors</small></div>'+(r?'<button class="flPrimary" data-fl="quizNext">'+(this.seq===2?'看成绩':'下一张')+'　→</button>':'<button class="flPrimary" data-fl="quizLock" id="quizLock" '+(this.mark?'':'disabled')+'>就这儿　✓</button>')+'</div></section></div>'
  const svg=$('campusGame');this.marks()
  svg.onclick=e=>{
   const z=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
   this.pin([z.x,-z.y])
  }
  svg.onkeydown=e=>{
   const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}
   if(e.key==='Enter'){e.preventDefault();if(!this.result)this.lock();else this.action('quizNext');return}
   if(!offsets[e.key])return
   e.preventDefault()
   this.pin((this.mark||[0,0]).map((v,i)=>v+offsets[e.key][i]*(e.shiftKey?30:7)))
  }
  page.scrollTop=0
 }
}
scope.JLQuiz=Quiz
})(globalThis)

;
/* 校园取景器。记录校舍、公园或座位的实际 WebGL 机位，可从任意一张照片回到三维中。
 * 画幅、焦段与曝光在拍照时暂用高分辨率重绘，预览和照片使用相同投影。相片保存在浏览器本机。
 */
(function(scope){
'use strict'
const {tasks,reels}=JLReel,{wrap,clamp}=JLPhysics,{download,canvas,jpeg,paste}=JLPrint
const {abs,atan,atan2,hypot,cos,sin,min,max,round,PI}=Math
const $=id=>document.getElementById(id),el=s=>document.querySelector(s),num=t=>String(t).padStart(2,'0')
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const shapes=[['16:9',1920,1080],['4:3',1792,1344],['1:1',1536,1536],['3:4',1344,1792],['9:16',1080,1920]]
const shortDate=t=>[t.getFullYear(),num(t.getMonth()+1),num(t.getDate())].join('.')+'　'+num(t.getHours())+':'+num(t.getMinutes())
const frameKey=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11)
function markOf(s){return '第'+['一','二','三','四'][s]+'卷'}
class Folio{
 constructor(o){
  this.a=o;this.say=o.tell;this.w=o.w;this.db=o.db;this.sound=o.sound;this.engine=o.renderer
  this.book=new JLAlbum()
  this.frames=window.JLFrames||{}
  this.quiz=new JLQuiz(this,o.db)
  this.mode='targets';this.choose=0;this.idx=0;this.zoom=1;this.ev=0
  this.shape=JLPhone.wide?0:3
  this.grid=true;this.busy=false
  const ids=['folio','finder','photoGoal']
  for(const id of ids)$(id).addEventListener('click',e=>{
   const t=e.target.closest('[data-fl]')
   if(!t||!$(id).contains(t))return
   e.preventDefault()
   this.action(t.dataset.fl,Number(t.dataset.value||0),t).catch(err=>this.say(err.message||'这次没能保存，请重试。'))
  })
  $('photoLight').addEventListener('input',e=>this.expose(+e.target.value))
  $('photoLight').addEventListener('change',e=>e.target.blur())
  $('view').addEventListener('wheel',e=>{
   if(!this.on||this.a.panel)return
   e.preventDefault()
   this.setZoom(this.zoom*Math.exp(-clamp(e.deltaY,-120,120)*.00146))
  },{passive:false})
  this.book.loaded.then(()=>{
   this.thumb();if(this.a.panel==='folio')this.draw()
  })
 }
 get on(){return !!this.a.flags.finder}
 get items(){return this.book.items}
 get task(){return tasks[this.choose]}
 get current(){return this.items[this.idx]||this.items[0]}
 match(q){return q&&this.items.find(r=>r.quest===q.id)}
 thumb(){
  const img=el('#filmBottom [data-fl=pictures] span'),p=this.items[0]?.pic
  img.style.backgroundImage=p?'url("'+p+'")':''
  img.classList.toggle('filled',!!p)
 }
 shapeInfo(){return shapes[this.shape]}
 fit(){
  const v=$('view'),s=v.style,a=$('finderArea').style
  if(!this.on){for(let k of ['width','height','left','top','position'])s[k]='';return}
  let [label,w,h]=this.shapeInfo(),{w:W,h:H}=JLPhone.size()
  const f=min(W/w,H/h)
  const info={width:round(w*f)+'px',height:round(h*f)+'px',left:round((W-w*f)*.5)+'px',top:round((H-h*f)*.5)+'px'}
  Object.assign(a,info);Object.assign(s,info,{position:'fixed'})
  el('#finder [data-fl=shape]').textContent=label
 }
 expose(x){
  this.ev=clamp(x,-8,8);$('photoLight').value=this.ev
  this.engine.exposure=(this.baseEV||1.01)*Math.pow(2,this.ev/7)
  el('#finder [data-fl=zero]').textContent=(this.ev>0?'+':'')+(this.ev/7).toFixed(1)
 }
 setZoom(z){
  this.zoom=clamp(z,.7,3.6)
  el('#zoomStrip [data-fl=normal]').textContent=this.zoom.toFixed(1)+'×'
 }
 eye(c,zoom=this.zoom){return {...c,fov:360/PI*atan(Math.tan(63.2*PI/360)/zoom)}}
 refresh(){
  const show=!this.a.flags.hidden&&!this.a.panel&&this.a.flags.active
  $('finder').hidden=!(this.on&&show)
  $('photoGoal').hidden=!(show&&this.goal&&!this.on&&!this.a.flags.info)
  $('clueBox').hidden=!this.goal
  $('finderDay').textContent=this.a.dusk?'白天':'黄昏'
  $('finder').classList.toggle('inTarget',!!this.goal)
  if(this.goal){
   const q=this.goal
   $('photoGoal').innerHTML='<small>取景　'+num(q.i+1)+'</small>'+q.title+'　↗'
   el('#goalThumb img').src=this.frames[q.id];el('#goalThumb span').textContent=q.title
  }
 }
 async camera(state=!this.on){
  if(this.busy||this.a.busy)return
  if(state!==false)this.a.sfx()
  if(this.a.panel)this.a.close()
  if(!this.a.flags.active)await this.a.reset()
  this.a.unlock()
  if(this.on===state)return
  this.a.clear()
  this.a.flags.finder=state;this.a.flags.hidden=false
  $('hint').hidden=true;$('toast').hidden=true
  document.body.classList.toggle('takingPhoto',state)
  $('gotFrame').hidden=true
  if(state){
   this.baseEV=this.engine.exposure||1.01
   this.setZoom(1);this.expose(0)
   el('#finder .effBar').hidden=true

  }else this.engine.exposure=this.baseEV
  this.fit();this.a.size();this.a.ui();this.refresh()
  this.engine.mirrorCam=null;this.lastCheck=0
 }
 async action(op,n,btn){
  if(this.busy||this.a.busy)return
  if(op.startsWith('quiz')){this.quiz.action(op,n);return}
  switch(op){
   case 'camera':return this.camera()
   case 'open':return this.camera(true)
   case 'shutter':return this.shoot()
   case 'shape':this.shape=(this.shape+1)%shapes.length;this.fit();this.a.size();this.engine.mirrorCam=null;return
   case 'lines':this.grid=!this.grid;btn.classList.toggle('selected',this.grid);el('.thirds').hidden=!this.grid;return
   case 'more':{let e=el('#finder .effBar');e.hidden=!e.hidden;return}
   case 'zero':this.expose(0);return
   case 'wide':case 'zoom':case 'normal':this.setZoom(op==='normal'?1:this.zoom*(op==='wide'?.82:1/.82));return
   case 'goal':if(this.goal)this.choose=this.goal.i;return this.open('targets')
   case 'stop':this.goal=null;this.refresh();return
   case 'targets':case 'pictures':case 'guess':return this.open(op)
   case 'roll':this.choose=n*6;$('folioPage').scrollTop=0;break
   case 'pick':this.choose=n;$('folioPage').scrollTop=0;break
   case 'find':return this.seek(this.choose,false)
   case 'visit':return this.seek(this.choose,true)
   case 'retake':return this.seek(n,true)
   case 'collection':return this.collection()
   case 'select':this.idx=n;$('folioPage').scrollTop=0;break
   case 'see':{let item=this.match(this.task);if(item){this.idx=this.items.indexOf(item);return this.open('pictures')}return}
   case 'setnote':{
    const id=this.current.id
    if(await this.book.rename(id,$('photoText').value))this.say('这句话写在了照片下面。',1522)
    break
   }
   case 'post':case 'jpg':return this.download(op)
   case 'return':return this.returnTo()
   case 'drop':{
    if(!btn.dataset.recheck){
     btn.dataset.recheck='1';btn.textContent='确认删除这一张？'
     setTimeout(()=>{btn.textContent='删除';delete btn.dataset.recheck},4111);return
    }
    await this.book.remove(this.current.id);this.idx=max(0,min(this.idx,this.items.length-1))
    this.thumb();break
   }
   case 'next':{
    const q=tasks.find(q=>q.i>this.choose&&!this.match(q))||tasks.find(q=>!this.match(q))
    if(q){this.choose=q.i;return this.open('targets')}
    return this.open('pictures')
   }
   case 'wander':{
    this.goal=null;this.refresh();this.a.close();return this.camera(true)
   }
  }
  this.draw()
  if((op==='select'||op==='setnote')&&innerWidth>725)el('.photoGrid .chosen')?.scrollIntoView({block:'nearest'})
 }
 open(mode=this.mode){
  if(!this.a.panel&&this.busy)return
  this.mode=mode;$('toast').hidden=true
  if(this.a.panel!=='folio')this.a.open('folio')
  this.draw();this.refresh()
 }
 draw(){
  const tab=this.mode
  const box=$('folioPage')
  if(this.a.panel!=='folio')return
  for(let b of document.querySelectorAll('#folio nav button')){
   b.setAttribute('aria-pressed',String(b.dataset.fl===tab))
  }
  el('#folio nav button span').textContent=this.items.length||''
  const overflow=box.dataset.mode===tab?box.scrollTop:0
  box.dataset.mode=tab
  if(tab==='guess')return this.quiz.draw()
  if(tab==='targets')this.drawTasks(box)
  else this.drawAlbum(box)
  box.scrollTop=overflow
  const input=$('photoText')
  if(input)input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!e.repeat){e.preventDefault();this.action('setnote').catch(e=>this.say(e.message))}}
 }
 drawTasks(box){
  const q=this.task,i=q.roll,s=this.match(q),count=n=>tasks.filter(t=>t.roll===n&&this.match(t)).length
  const roll=reels[i],complete=count(i)>=6,total=tasks.filter(t=>this.match(t)).length
  const sections=reels.map(([name],j)=>'<button class="'+(i===j?'chosen':'')+'" data-fl="roll" data-value="'+j+'"><em>0'+(j+1)+'</em><strong>'+name+'</strong><small>'+count(j)+' / 6</small></button>').join('')
  let printList=tasks.filter(v=>v.roll===i).map(v=>{
   const img=this.match(v)
   return '<button class="proofCell '+(v===q?'chosen':'')+(img?' finished':'')+'" data-fl="pick" data-value="'+v.i+'"><span class="tinyFrame"><img alt="" src="'+(img?.pic||this.frames[v.id])+'"></span><div><i>'+num(v.i+1)+'</i>'+v.title+'</div></button>'
  }).join('')
  const thumb='<figure class="flPrint"><img src="'+this.frames[q.id]+'" alt="'+q.title+'"><figcaption>三维取景参考<span>'+(q.seat?'坐姿':q.dusk?'黄昏':'日夜皆可')+'</span></figcaption></figure>'
  box.style.setProperty('--roll',roll[3])
  box.innerHTML='<div class="rollNav">'+sections+'</div><div class="taskSheet"><div class="pickRoll"><div class="rollHead"><h3>'+roll[1]+'</h3><span>'+total+' / 24</span></div><div class="contactSheet">'+printList+'</div><section class="rollFoot">'+(complete?'<button data-fl="collection" class="flPrimary">保存本卷纪念页　↓</button>':'<small>拍齐六张，就能保存本卷纪念页。</small>')+'<button class="flMainLink" data-fl="wander">自由拍照　↗</button></section></div><div class="showTask">'+thumb+'<div class="taskDetails"><h2><em>'+num(q.i+1)+'</em>'+q.title+'</h2><small>'+q.where+'　·　按复原模型定位</small><p>'+q.clue+'</p><div class="flActions"><button data-fl="find" class="flPrimary">自己找</button><button data-fl="visit">站到取景点</button>'+(s?'<button data-fl="see">我的这张</button>':'')+'</div><small>转头对准画面，按回车或点快门。随时按 C 收起。</small></div></div></div>'
 }
 drawAlbum(box){
  box.style.setProperty('--roll','#205344')
  const item=this.current
  if(!item){box.innerHTML='<div class="flEmpty"><span>01</span><h2>第一张，想拍哪里？</h2><p>相机只拍校园里的画面。用滚轮调焦，按回车留住这一刻。</p><button class="flPrimary" data-fl="wander">打开相机</button><p class="smallprint">'+this.privacy()+'</p></div>';return}
  const grid=this.items.map((v,i)=>'<button class="proofCell '+(item===v?'chosen':'')+'" data-fl="select" data-value="'+i+'"><span class="tinyFrame"><img alt="" loading="lazy" src="'+v.pic+'"></span><div>'+(v.quest?'<i>✓</i>':'')+safe(v.note||v.title)+'</div></button>').join('')
  const current=tasks.find(q=>q.id===item.quest)
  box.innerHTML='<div class="albumPage"><section class="albumHero"><div class="original" id="photoOrig"><img alt="选中的取景照片"></div><div class="albumTitle"><strong>'+safe(item.title)+'</strong><span>'+safe(item.when)+'</span></div><div class="flCaption"><input id="photoText" type="text" maxlength="32" autocomplete="off" placeholder="给这张照片写一句话"><button data-fl="setnote">写上去</button></div><div class="flActions"><button class="flPrimary" data-fl="post">保存明信片　↓</button><button data-fl="jpg">保存原片</button><button data-fl="return">回到这里</button></div></section><section class="myRoll"><div class="rollHead"><h3>本机相册　'+this.items.length+'</h3><button data-fl="wander" class="flMainLink">继续拍照　↗</button></div><div class="photoGrid">'+grid+'</div><small class="storeInfo">'+this.privacy()+'</small><div class="imgInfo"><span>'+safe(item.where)+'　·　'+item.w+' × '+item.h+(item.dusk?'　黄昏':'')+'</span><button data-fl="drop">删除</button></div>'+(current?'<button data-fl="retake" class="flMainLink" data-value="'+current.i+'">再拍一次　↗</button>':'')+'</section></div>'
  $('photoText').value=item.note||''
  const photo=el('#photoOrig img');photo.src=item.pic
  this.book.get(item).then(blob=>{
   if(!photo.isConnected)return
   const url=URL.createObjectURL(blob)
   photo.onload=photo.onerror=()=>URL.revokeObjectURL(url);photo.src=url
  }).catch(()=>{if(photo.isConnected)this.say('原片暂时无法读取，正在显示小图。')})
 }
 privacy(){
  return this.book.ok&&!this.book.spare.size?'照片只存在这个浏览器里。清除网站数据会丢失，请另存喜欢的照片。':'当前有照片只临时保留在这一页。请先保存，再关闭页面。'
 }
 async download(op){
  const item=this.current
  const note=$('photoText')?.value
  if(note!=null&&note.trim()!==(item.note||''))await this.book.rename(item.id,note)
  let blob=await this.book.get(item)
  if(op==='post')blob=await JLPrint.printOne(item,blob)
  download(blob,(op==='post'?'一中明信片':'回到一中')+'-'+item.title+'-'+item.id.slice(0,8)+'.jpg')
 }
 async collection(){
  const n=this.task.roll,items=tasks.filter(t=>t.roll===n).map(t=>this.match(t))
  if(!items.every(Boolean))return
  const [title,tag,_,color]=reels[n]
  const b=await JLPrint.contact({title:markOf(n)+'　'+title,tag,color,items,get:q=>this.book.get(q)})
  download(b,'吉林一中-'+markOf(n)+'-'+title+'.jpg')
 }
 async seek(i,move){
  if(this.busy||this.a.busy)return
  this.a.sfx()
  const q=tasks[i];if(!q)return
  this.choose=i;this.goal=q
  this.a.close();this.a.take(false)
  if(move){
   if(q.dusk)this.a.setDusk(1)
   const pt=q.seat?this.db.demo.walk.at(-1):q.p
   await this.a.goto(pt,wrap(q.a+(q.i%2?-.668:.613)),q.t*.2,false,true,q.seat?this.db.demo.seat:-1)
  }else if(!this.a.flags.active)await this.a.reset()
  await this.camera(true);this.setZoom(1);this.refresh()
  this.say(move?q.where+'　·　转头找相同的画面':'找一找　·　'+q.where,2214)
 }
 async returnTo(){
  let item=this.current
  if(this.on)await this.camera(false)
  this.a.close();this.goal=null;this.a.setDusk(item.dusk)
  let {p,a,pitch,fly,pose,rest}=item.where3
  if(pose>=0){
   const good=q=>q?.type==='seat'&&hypot(...q.p.map((x,i)=>x-p[i]))<.23
   if(!good(this.db.actions[pose]))pose=this.db.actions.findIndex(good)
   if(pose>=0){
    const pos=rest&&this.w.clear(rest.p)?rest:null
    await this.a.goto(pos?.p||this.db.actions[pose].foot,a,pitch,false,true,pose,pos)
    this.say('回到拍照时的座位');this.refresh();return
   }
  }
  await this.a.goto(p,a,pitch,fly,true)
  this.refresh();this.say('回到了 '+item.where)
 }
 compare(q,eye=this.w.camera()){
  const w=this.w
  let x=q.p[0]-w.p[0],y=q.p[1]-w.p[1],h=q.p[2]-w.p[2]
  const d=hypot(x,y),a=wrap(q.a-eye.a),t=q.t-eye.pitch
  let point=d<=q.r&&abs(h)<(q.id==='sunset'?1.05:.748)&&!w.fly
  const room=w.room()?.id
  if(q.room&&q.room!==room)point=false
  if(q.seat&&(!this.isRearSeat(w.pose,q)))point=false
  const zoomed=this.on&&(this.zoom>1.72||this.zoom<.742)
  const aimed=abs(a)<.224&&abs(t)<.187
  const late=q.dusk&&this.engine.dusk<.68
  const ok=point&&aimed&&!late&&!zoomed
  return {ok,point,aimed,zoomed,late,d,h,a,t,b:wrap(atan2(y,x)-eye.a)}
 }
 isRearSeat(id,q){
  if(id<0)return false
  const p=this.db.actions[id]?.p
  return p&&abs(p[0]-q.p[0])<.407
 }
 recommend(q,m){
  if(m.ok)return '对准了　·　按下快门'
  if(this.w.fly)return '请在附近落地'
  if(!m.point){
   if(q.seat&&m.d<3.2&&abs(m.h)<1)return '坐在靠南窗的最后一排'
   if(abs(m.h)>1.22&&m.d<14)return m.h>0?'找楼梯，往上走':'找楼梯，往下走'
   if(m.d<q.r)return '再靠近一点，留意楼层'
   const dir=abs(m.b)<.47?'在前方':abs(m.b)>2.46?'在身后':m.b>0?'在左边':'在右边'
   return dir+'　·　直线约 '+Math.ceil(m.d)+' 米'
  }
  if(m.zoomed)return '试试调回 1 倍'
  if(!m.aimed){
   if(abs(m.a)>.222)return (m.a>0?'向左':'向右')+(abs(m.a)>.835?'转':'一点')
   return m.t>0?'稍微抬头':'稍微低头'
  }
  if(m.late)return this.a.dusk?'等晚霞亮起来':'切到黄昏再拍'
  return '再靠近一点'
 }
 tick(time,eye){
  if(!this.on||!this.goal||this.a.panel||time-this.lastCheck<80)return
  this.lastCheck=time
  const m=this.compare(this.goal,eye)
  const txt=this.recommend(this.goal,m)
  if($('aim').textContent!==txt)$('aim').textContent=txt
  $('finder').classList.toggle('canMatch',m.ok)
 }
 sync(){
  this.refresh();this.lastCheck=0
  if(!this.goal)$('finder').classList.remove('canMatch')
 }
 click(){
  if(this.sound.silent||!this.sound.g)return
  const c=this.sound.ctx,f=c.sampleRate
  const b=c.createBuffer(1,Math.ceil(.137*f),f),a=b.getChannelData(0)
  let prev=0
  for(let i=0;i<a.length;i++){
   let t=i/f,x=Math.random()*2-1,y=x-prev;prev=x
   for(let [off,level,damp,tone] of [[0,.69,120,971],[.034,.76,73,604],[.085,.31,89,1398]]){
    let u=t-off
    if(u>=0)a[i]+=(y*.57+sin(u*tone*2*PI)*.48)*.27*level*Math.exp(-u*damp)
   }
  }
  const src=c.createBufferSource();src.buffer=b;src.connect(this.sound.g);src.start()
 }
 async shoot(){
  if(!this.on||this.busy||this.a.busy||this.a.panel)return
  this.busy=true
  this.a.clear();this.a.sfx();this.click()
  const o=this.a,w=this.w,e=this.engine
  const [ratio,width,height]=this.shapeInfo(),eye=w.camera(),cam=this.eye(eye)
  const when=new Date(),item={time:when.getTime(),id:frameKey(),where3:o.remember(),when:shortDate(when),w:width,h:height,dusk:Number(e.dusk>=.5),zoom:this.zoom,ev:this.ev,ratio,note:''}
  const active=this.goal
  const proof=active?(this.compare(active,eye).ok?active:null):tasks.find(q=>this.compare(q,eye).ok)
  o.status()
  const room=w.room()
  item.where=proof?.where||(room?this.db.buildings[room.k].name+' · '+room.f+' 层':$('where').textContent)
  item.title=proof?.title||$('where').textContent
  item.quest=proof?.id||null;item.serial=proof?'第 '+num(proof.i+1)+' 幕':'自由取景'
  const c=canvas(width,height)
  try{
   const [fw,fh]=[e.fbW,e.fbH]
   try{
    if(JLArt.pixel)e.size(...JLArt.fit(width,height,e.q));else e.size(width,height)
    e.mirrorCam=null
    e.render(cam,e.clock);c.imageSmoothingEnabled=!JLArt.pixel;c.drawImage($('view'),0,0,width,height)
   }finally{
    e.size(fw,fh);e.mirrorCam=null;e.render(cam,e.clock)
   }
   const strip=$('shutterBlink');strip.hidden=false
   strip.getAnimations?.().forEach(a=>a.cancel())
   if(strip.animate)strip.animate([{opacity:.54},{opacity:0}],{duration:251,easing:'ease-out'})
   setTimeout(()=>strip.hidden=true,258)
   const sm=canvas(384,216);paste(sm,c.canvas,0,0,384,216)
   item.pic=sm.canvas.toDataURL('image/jpeg',.866)
   const blob=await jpeg(c,.945)
   const kept=await this.book.add(item,blob)
   this.idx=0;this.thumb()
   const got=$('gotFrame')
   const done=proof&&tasks.filter(t=>t.roll===proof.roll).every(q=>this.match(q))
   got.innerHTML='<img alt="" src="'+item.pic+'"><span><b>'+(proof?'✓　'+safe(item.title):'拍下了　·　'+safe(item.title))+'</b><small>'+(kept?(done?'本卷已集齐　·　可保存纪念页':proof?'取景完成　·　去相册写一句话':active?'已放进相册，可以继续找角度':'打开照片　·　写明信片'):'仅本页暂存，点这里另存')+'</small></span>'
   got.hidden=false
   clearTimeout(this.gotTimer);this.gotTimer=setTimeout(()=>got.hidden=true,4636)
   if(proof){
    this.choose=proof.i
    this.goal=null;this.sync()
   }
  }finally{this.busy=false}
 }
 key(e){
  const k=e.code
  if(this.a.panel==='folio'){
   if(e.isComposing||e.target.tagName==='INPUT')return false
   if(k==='KeyN'||k==='KeyC'){e.preventDefault();this.a.close();return true}
   return false
  }
  if(this.a.panel||e.ctrlKey||e.altKey||e.metaKey)return false
  if(k==='KeyN'){if(!e.repeat)this.open();return true}
  if(!this.a.flags.active)return false
  if(k==='KeyC'||this.on&&k==='Escape'){
   if(!e.repeat)this.camera().catch(v=>this.say(v.message));return true
  }
  if(!this.on)return false
  if(['Enter','NumpadEnter','KeyX'].includes(k)){
   e.preventDefault()
   if(!e.repeat)this.shoot().catch(v=>this.say(v.message));return true
  }
  if(k==='KeyH'){this.a.flags.hidden=!this.a.flags.hidden;this.a.ui();this.refresh();return true}
  if(k==='BracketLeft'||k==='BracketRight'){this.setZoom(this.zoom*(k==='BracketLeft'?.91:1/.91));return true}
  return false
 }
}
scope.JLFolio=Folio
})(globalThis)

;
/* 漫游侧只知道篮架的方位和选装入口。只有按下加载键后才申请脚本、角色模型、球和声音。 */
(function(scope){
'use strict'
const $=id=>document.getElementById(id)
const colors=['松江绿','冰川白','晚霞橘','长夜蓝']
const fills=['#136658','#f1efe4','#c34631','#203453']
const slots=[26,2,0]
const wrap=JLPhysics.wrap,{cos,sin,hypot,atan2,abs}=Math
class Hub{
 constructor(a){
  this.a=a;this.w=a.w;this.solo=null;a.renderer.court=this
  this.poles=[]
  for(let row of a.db.basketNodes||a.db.nodes){
   const name=a.db.meshes[row[0]].name
   if(!['场边篮架','移动篮架'].includes(name))continue
   const [,,,,x,y,z,A]=row,p=[x-1.574*cos(A),y-1.574*sin(A),z]
   const id=this.poles.length,site=name==='移动篮架'?'gym':x>0?'gate':'west'
   const title=site==='gym'?'体艺中心':site==='gate'?'东门篮球场':'教学区西球场'
   this.poles.push({id,site,title,a:A,p})
  }
  this.sel=26;this.cut=21;this.style=4;this.jersey=0;this.no=7;this.request=0
  const key='JL1-Solo-Fit'
  try{
   const q=JSON.parse(localStorage.getItem(key))||{}
   const pick=+localStorage.getItem('JL1-Court-cut')
   if([20,21,22,220,23,230,24,240,25,250].includes(pick))this.cut=pick
   if(Number.isInteger(q.style)&&q.style>=0&&q.style<9)this.style=q.style
   if(Number.isInteger(q.jersey)&&colors[q.jersey])this.jersey=q.jersey
   if(Number.isInteger(q.no)&&q.no>=0&&q.no<100)this.no=q.no
   if(slots.includes(q.sel))this.sel=q.sel
   const v=+localStorage.getItem('JL1-School-suit')
   if(scope.JLHttp&&[4,5,6,7,8].includes(v))this.style=v
  }catch{}
  if(this.style<4)this.jersey=this.style
  $('cutYear').addEventListener('change',()=>{
   if(this.pending){$('cutYear').value=String(this.cut);return}
   const next=+$('cutYear').value
   if(![20,21,22,220,23,230,24,240,25,250].includes(next))return
   this.cut=next
   if(this.cut===22||this.cut===250||this.outfit==='other')this.style=this.milk?4:6
   this.light()
  })
  $('jerseyID').value=String(this.no).padStart(2,'0')
  $('soloColors').innerHTML=colors.map((c,i)=>'<button data-fit="'+i+'" style="--shirt:'+fills[i]+'" aria-label="'+c+'" title="'+c+'"></button>').join('')
  $('courts').addEventListener('click',e=>{
   const b=e.target.closest('button'),data=b?.dataset
   if(!b||this.pending)return
   if(data.fit!==undefined){this.style=this.jersey=+data.fit;this.light()}
   if(data.hero||data.outfit){
    const f=data.outfit||this.outfit
    const milk=data.hero?data.hero==='milk':this.milk
    this.style=f==='summer'?(milk?7:8):f==='fall'?(milk?4:6):(milk?5:this.portable?6:this.jersey)
    this.light()
   }
   if(data.court!==undefined){this.sel=+data.court;this.light()}
   if(b.id==='soloLoad'){
    this.no=Number($('jerseyID').value||'07')%100
    if(!Number.isInteger(this.no)||this.no<0)this.no=7
    try{localStorage.setItem(key,JSON.stringify({style:this.style,no:this.no,sel:this.sel,jersey:this.jersey}))}catch{}
    this.start(this.poles[this.sel])
   }
  })
  const n=$('jerseyID')
  n.addEventListener('input',()=>n.value=n.value.replace(/\D/g,'').slice(0,2))
  n.addEventListener('focus',()=>n.select())
  n.addEventListener('change',()=>n.value=(n.value||'07').padStart(2,'0'))
 }
 get active(){return !!this.solo?.active}
 get portable(){return !!(this.a.flags.touch&&scope.JLHttp)}
 get loaded(){return !!scope.JLSolo?.Court}
 get pole(){return this.solo?.pole}
 can(b,p,angle=true){
  const x=p[0]-b.p[0],y=p[1]-b.p[1],c=cos(b.a),s=sin(b.a),d=hypot(x,y)
  if(d<1.05||d>11.61||abs(p[2]-b.p[2])>.24||x*c+y*s>-.442||abs(y*c-x*s)>7.21)return false
  if(angle&&abs(wrap(atan2(-y,-x)-this.w.a))>.741)return false
  return this.w.rayclear([p[0],p[1],p[2]+1.62],[b.p[0],b.p[1],b.p[2]+3.05])
 }
 nearby(){
  const w=this.w
  if(this.active||this.a.folio.on||this.a.panel||this.a.busy||w.fly||w.pose>=0)return
  let near=null,d=12
  for(let b of this.poles){
   if(abs(w.p[0]-b.p[0])>d||abs(w.p[1]-b.p[1])>d)continue
   const z=hypot(w.p[0]-b.p[0],w.p[1]-b.p[1])
   if(z<d&&this.can(b,w.p)){near=b;d=z}
  }
  return near
 }
 get milk(){return [4,5,7].includes(this.style)}
 get outfit(){return this.style>=7?'summer':[4,6].includes(this.style)?'fall':'other'}
 light(){
  const f=this.outfit,milk=this.milk
  if(this.style>=7&&(this.cut===22||this.cut===250))this.cut=this.cut===250?25:220
  const hood=this.cut===22||this.cut===250,grade=({22:22,220:22,230:23,24:24,240:24,250:25})[this.cut]||this.cut
  const sel=$('cutYear')
  sel.value=sel.dataset.style=String(this.cut);sel.disabled=!!this.pending
  const card=f==='other'?this.style:this.cut===21?this.style:(this.cut===230&&this.style<=6?23:this.cut===240&&this.style<=6?24:this.cut)*10+this.style
  const form=$('courts'),img=$('kitFront')
  form.classList.toggle('quietMilk',milk)
  form.classList.toggle('portal',this.portable)
  $('wardrobeName').textContent=milk?'奶蛙':'校友'
  $('wardrobeKit').textContent=f==='other'?(milk?'原貌':colors[this.style]):grade+' 级'+(hood?'研学外套':f==='summer'?(grade===23?(this.cut===230?'粉格夏装':'灰格夏装'):grade===24?(this.cut===240?'红袖夏装':'蓝袖夏装'):'夏季短袖'):'春秋校服')
  const j=form.querySelector('[data-outfit=fall]'),u=form.querySelector('[data-outfit=summer]')
  j.lastChild.nodeValue=hood?'研学外套':'春秋校服'
  u.lastChild.nodeValue=hood?(this.cut===22?'22 级短袖':'25 级短袖'):grade===23?(this.cut===230?'粉格夏装':'灰格夏装'):grade===24?(this.cut===240?'红袖夏装':'蓝袖夏装'):'夏季短袖'
  j.firstElementChild.style.background=this.cut===20?'linear-gradient(90deg,#cccdd1 21%,#211f31 22% 78%,#cccdd1 79%)':this.cut===220?'linear-gradient(90deg,#192646 21%,#bec2cc 22% 78%,#192646 79%)':[23,230].includes(this.cut)?'linear-gradient(90deg,#142546 21%,#a8d4ee 22% 78%,#142546 79%)':[24,240].includes(this.cut)?'linear-gradient(180deg,#adcee7 59%,#192b48 60%)':hood?'linear-gradient(150deg,#437cb2 55%,#1b2d48 56%)':this.cut===25?'linear-gradient(150deg,#c3e0d3 55%,#111e42 56%)':''
  u.firstElementChild.style.background=this.cut===20?'linear-gradient(180deg,#17234a 18%,#fff 19% 87%,#17234a 88%)':this.cut===220?'linear-gradient(90deg,#23549c 6%,#fff 7% 10%,#bc233c 11% 16%,#fff 17% 83%,#bc233c 84% 89%,#fff 90% 93%,#23549c 94%)':this.cut===23?'linear-gradient(90deg,#778295 9%,#fff 10% 90%,#778295 91%)':this.cut===230?'linear-gradient(90deg,#cc9a92 9%,#fff 10% 90%,#cc9a92 91%)':this.cut===24?'linear-gradient(90deg,#4d83c5 20%,#fff 21% 79%,#4d83c5 80%)':this.cut===240?'linear-gradient(90deg,#b22235 20%,#fff 21% 79%,#b22235 80%)':grade===25?'linear-gradient(90deg,#182642 20%,#bfd9f2 21% 79%,#182642 80%)':''
  $('soloJersey').hidden=this.style>=4
  const other=form.querySelector('.strips [data-outfit="other"]')
  if(other)other.hidden=this.portable&&!milk
  form.querySelector('.strips span').textContent=milk?'原貌':'篮球服'
  for(let b of form.querySelectorAll('[data-hero]'))b.setAttribute('aria-pressed',String((b.dataset.hero==='milk')===milk))
  for(let b of form.querySelectorAll('[data-outfit]'))b.setAttribute('aria-pressed',String(b.dataset.outfit===f))
  if(img.dataset.style!==String(card)){
   img.dataset.style=card;img.onload=()=>{img.hidden=false};img.onerror=()=>{img.hidden=true}
   img.src={"0":"addons/suit0-8878a53b4bdb.webp","1":"addons/suit1-7dd1ea352f6c.webp","2":"addons/suit2-dcccf7c90bb4.webp","3":"addons/suit3-b5be29401d3c.webp","4":"addons/suit4-1620fb7ef52e.webp","5":"addons/suit5-fa10a1d87fc7.webp","6":"addons/suit6-496780493e3a.webp","7":"addons/suit7-b96f85c1927c.webp","8":"addons/suit8-9033c182f00c.webp","224":"addons/suit224-d8f8f7523d09.webp","226":"addons/suit226-24e4fed50e32.webp","254":"addons/suit254-b64610781adf.webp","256":"addons/suit256-138a4c75c09f.webp","257":"addons/suit257-e7cc319c0a83.webp","258":"addons/suit258-8ae32dddb138.webp","2504":"addons/suit2504-2c85da80e471.webp","2506":"addons/suit2506-8a4c7ce22d82.webp","204":"addons/suit204-acc6def9e751.webp","206":"addons/suit206-8803cda66934.webp","207":"addons/suit207-f27cb1611519.webp","208":"addons/suit208-f9bb4fa294d3.webp","2204":"addons/suit2204-d141efdd00cf.webp","2206":"addons/suit2206-f1193463ce17.webp","2207":"addons/suit2207-baac9387f618.webp","2208":"addons/suit2208-3db9e3e1c971.webp","234":"addons/suit234-6f8af48916e4.webp","236":"addons/suit236-32c258ec9ceb.webp","237":"addons/suit237-7577a8fcc15a.webp","238":"addons/suit238-0e30ac06d0b8.webp","2307":"addons/suit2307-ebd2979014cb.webp","2308":"addons/suit2308-6ce50b1e204c.webp","244":"addons/suit244-77cf9a03d95a.webp","246":"addons/suit246-280d4871d3d7.webp","247":"addons/suit247-504aed534195.webp","248":"addons/suit248-de5c7c0d6ef9.webp","2407":"addons/suit2407-d8e86db061bf.webp","2408":"addons/suit2408-c6d249b7019d.webp"}[card]
  }
  for(let b of $('courts').querySelectorAll('[data-court]'))b.setAttribute('aria-pressed',String(+b.dataset.court===this.sel))
  for(let b of $('courts').querySelectorAll('[data-fit]'))b.setAttribute('aria-pressed',String(this.style===+b.dataset.fit))
  $('soloLoad').disabled=!!this.pending
  $('soloLoad').firstElementChild.textContent=this.pending?'准备球场…':this.portable&&scope.JLVisit41?.active?'离校去练球':this.echo41?'练五点投篮':this.portable?'去触屏球场':this.loaded?'上场练球':'加载单人动作包'
 }
 show(here=null,echo41=false){
  if(this.a.busy||this.pending)return
  this.echo41=echo41
  const preview=$('kitFront')
  if(preview.complete&&!preview.naturalWidth&&preview.dataset.style)delete preview.dataset.style
  if(this.portable&&this.style<4)this.style=6
  this.fromPlay=this.active
  if(this.active)this.exit(true)
  if(this.a.folio.on)this.a.folio.camera(false)
  this.near=here||this.a.flags.active&&this.nearby()||null
  const list=slots.map(i=>this.poles[i]).filter(b=>b&&b.site!==this.near?.site)
  if(this.near){list.unshift(this.near);this.sel=this.near.id}
  if(!list.some(b=>b.id===this.sel))this.sel=list[0]?.id??0
  $('soloSites').innerHTML=list.map((p,i)=>{
   const loc=p===this.near?'就地拿球':p.site==='gym'?'馆内木地板':p.site==='west'?'教学区边上':'东门内侧'
   return '<button data-court="'+p.id+'"><i>0'+(i+1)+'</i><span>'+p.title+'<small>'+loc+'</small></span></button>'
  }).join('')
  $('loadNotice').textContent=this.portable?'先保存当前位置，再打开触屏球场。换装页可返回校园。':this.loaded?'动作包已在本页就绪。离开球场时释放角色显存。':'单人练球按需加载，逛校园时不占用显存。'
  this.light()
  if(this.a.panel!=='courts')this.a.open('courts')
  if(this.echo41)$('loadNotice').textContent='球场的昨天 · 每点一球，和上次的自己比一比。选好场地再上场。'
  if(scope.JLVisit41?.active){
   $('loadNotice').textContent=this.portable?
    (this.echo41?'五点各投一球。':'')+'上场将离开在线校园，回来后自动进校。':
    (this.echo41?'五点各投一球。':'')+'独练期间暂离同游，回到校园后继续同步。'
  }
  $('courts').scrollTop=0
  $('soloLoad').focus({preventScroll:true})
 }
 async prepare(p,front){
  const r=this.a.renderer,g=r.gl
  front.textContent='正在点亮'+p.title+'…'
  const a=this.solo
  // 角色、灯光、场地一并真正着色。等待 GPU 前不推进物理时钟，也不提前放开操作。
  // 轮询栅栏不阻塞主线程，并在切走网页时自然暂停。
  const paint=()=>{
   a.update(0,0)
   r.render(a.eye(this.w.camera()),r.clock)
  }
  const once=()=>new Promise(ok=>requestAnimationFrame(ok))
  for(let n=0;n<2;n++){
   if(!this.active||g.isContextLost())return
   paint()
   const sync=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
   g.flush()
   const begin=performance.now()
   try{
    do{
     await once()
     if(!sync||g.isContextLost()||performance.now()-begin>4900)break
    }while(g.clientWaitSync(sync,0,0)===g.TIMEOUT_EXPIRED)
   }finally{if(sync)g.deleteSync(sync)}
   front.textContent='准备上场'
  }
  a.cancel()
  this.a.clear()
  this.a.resumeClock?.()
 }
 async start(p){
  if(!p||this.a.busy||this.pending)return false
  this.pending=true;this.light()
  try{localStorage.setItem('JL1-Court-cut',String(this.cut))
   if(scope.JLHttp&&this.style>=4)localStorage.setItem('JL1-School-suit',String(this.style))
   // 从半场面板直接选届，返回校园时也要记住。保留只借穿 21 级且没有主动换届的存档。
   if(this.portable&&this.a.renderer.cast?.cut()!==this.cut)
    localStorage.setItem('JL1-Court-pick',String(this.cut))
  }catch{}
  if(this.portable){
   const zone=p.site==='gate'?'east':p.site==='west'?'west':'index'
   this.a.storePos();this.a.unlock()
   const to=new URL('../court/'+zone+'.html',location.href)
   to.search='?from=campus'
   to.searchParams.set('online',scope.JLVisit41?.public41?'1':'0')
   if(this.echo41)to.searchParams.set('drill','five')
   if(scope.JLPhone?.turn)to.searchParams.set('wide','1')
   to.hash=new URLSearchParams({kit:this.style<4?6:this.style,cut:this.cut,silent:+this.a.sound.silent})
   location.assign(JLArt.carry(to));this.pending=false;this.light()
   return true
  }
  this.a.soundOn()
  const mask=$('soloPrep'),front=mask.querySelector('b')
  mask.hidden=false;front.textContent='准备球员和球场…'
  try{
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
   if(!this.loaded){
    await new Promise((ok,no)=>{
     const s=document.createElement('script');s.src="addons/practice-1ad0c1e131fe.js"
     s.onload=()=>{s.remove();this.loaded?ok():no(new Error('单人包未就绪'))}
     s.onerror=()=>{s.remove();no(new Error('网络连接出现问题'))}
     document.head.appendChild(s)
    })
   }
   if(this.a.panel!=='courts')return false
   if(!this.solo)this.solo=new JLSolo.Court(this.a,this)
   await this.solo.start(p.id,{here:p===this.near&&this.can(p,this.w.p,false),style:this.style,no:this.no,cut:this.cut,again:this.fromPlay})
   if(this.active)await this.prepare(p,front)
   if(this.active&&this.echo41){
    this.echo41=false
    const map=this.solo.range
    map.open()
    if(map.active)map.play('five',false,true)
   }
   return this.active
  }catch(err){
   this.solo?.exit(true)
   const msg='篮球暂时打不开，请联网重试或在首页补齐完整包。校园漫游仍可使用。'
   $('loadNotice').textContent=msg
   if(this.a.panel!=='courts')this.a.tell(msg,3116)
   console.warn('半场独练',String(err),err.stack)
   return false
  }finally{this.pending=false;mask.hidden=true;this.light()}
 }
 update(dt,now){this.solo.update(dt,now)}
 eye(c){return this.solo.eye(c)}
 net(){return this.solo.net()}
 paint(c){this.solo.paint(c)}
 exit(silent=false){this.solo?.exit(silent)}
 key(e){
  if(this.pending)return !e.ctrlKey&&!e.altKey&&!e.metaKey
  if(this.a.panel==='courts'){
   if(e.code==='KeyK'){e.preventDefault();if(!e.repeat)this.a.close();return true}
   if(e.code==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();$('soloLoad').click();return true}
   return false
  }
  if(this.a.panel||!this.active)return false
  return this.solo.key(e)
 }
}
scope.JLPlayHub=Hub
})(globalThis)

;
window.JLBanks=[{"id":"lake","name":"学子湖边","p":[247.426,53.168,0.025],"a":-2.47635,"x":[-2.45,7.58],"y":[-1.62,1.29],"pitch":-0.316,"home":[[1.74,-0.67],[2.32,0.41],[3.19,-1.14],[4.89,0.69],[1.31,0.93],[5.41,-0.76],[4.11,0.23],[3.73,1.13]]},{"id":"dining","name":"食堂外","p":[-77.35391,-42.46397,0.025],"a":-1.06465,"x":[-2.19,6.98],"y":[-3.31,3.35],"pitch":-0.258,"home":[[2.16,1.05],[2.53,-0.33],[4.32,1.29],[3.88,-2.72],[1.08,-1.62],[5.47,-1.38],[5.16,2.81],[3.79,0.49],[4.32,-0.88],[2.13,2.76]]}];

;
/* 学子湖、食堂外两片步道。局部坐标按地面转角定义，靠栏杆一侧只在界内散谷。 */
(function(scope){
'use strict'
const {min,max,hypot,atan2,cos,sin,abs,PI}=Math
const TAU=PI*2
const {clamp,wrap}=JLPhysics
const colors=[[0,.87,.96],[1,.73,0],[.87,.91,.03],[.178,1,.774],[1,.516,0],[.83,1,.03],[0,.872,1],[.87,.631,.14],[.41,.76,.57],[.99,.58,.02]]
const mix=(a,b,t)=>a+t*(b-a),ramp=(t,l,h)=>{t=clamp((t-l)/(h-l),0,1);return t*t*(3-2*t)}
const turn=([x,y],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
const dir=(a,l=1)=>[l*cos(a),l*sin(a)],sum=(p,q,m=1)=>[p[0]+m*q[0],p[1]+m*q[1]]
const dist=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]),angle=(p,q)=>atan2(q[1]-p[1],q[0]-p[0])
const spin=(a,b,t)=>a+wrap(b-a)*clamp(t,0,1)
class Flight{
 constructor(w,sound,Pose){
  this.w=w;this.sound=sound;this.Pose=Pose;this.clock=0;this.site=null
  this.actions=0;this.telemetry={hits:0,flights:0};this.pause=0;this.silence=1.56
 }
 async sounds(){
  if(!this.sound.ctx||this.tried)return
  this.tried=true
  try{
   const obj=await JLRender.loadFile('mate-calls')
   for(const [key,b]of Object.entries(obj)){
    let r=b instanceof Uint8Array?b:Uint8Array.fromBase64?Uint8Array.fromBase64(b):Uint8Array.from(atob(b),c=>c.charCodeAt(0))
    this.sound.files[key]=await this.sound.ctx.decodeAudioData(r.buffer)
   }
  }catch(e){console.warn('未启用鸽子声音',e.message)}
 }
 pick(w){
  let s=JLBanks.find(o=>dist(o.p,w.p)<19.49&&abs(o.p[2]-w.p[2])<13.)||null
  if(s===this.site)return
  this.site=s;this.t=50;this.focus=0;this.grains=[]
  if(!s){this.birds=[];return}
  this.silence=1.234;this.pause=0
  this.birds=s.home.map((p,i)=>({
   model:new this.Pose(),id:i,p:p.slice(),home:p,des:p,a:2.04*sin(.426+i*7.943),air:0,origin:p,
   timer:0,period:0,clock:.714*i,chew:0,seek:-1,wait:.63+.18*i,taken:false,pace:0,until:0,peck:false,
   size:1+.094*sin(i*2.68+.44),clip:'idle',t:0,fold:1,blend:.052
  }))
 }
 local(p){return turn(sum(p,this.site.p,-1),-this.site.a)}
 world(p,z=0){let q=sum(this.site.p,turn(p,this.site.a));return [q[0],q[1],this.site.p[2]+z]}
 limit(v,r=0){
  const {x,y}=this.site
  return [clamp(v[0],x[0]+r,x[1]-r),clamp(v[1],y[0]+r,y[1]-r)]
 }
 available(){
  const w=this.w
  if(!this.site||w.fly||w.pose>=0||abs(w.p[2]-this.site.p[2])>.233)return false
  const p=this.local(w.p)
  if(dist(p,this.limit(p))>1.118)return false
  const gaze=w.a-this.site.a
  const q=this.limit(sum(p,dir(gaze,2.31)),.936)
  return dist(q,p)>.911&&cos(angle(p,q)-gaze)>.47
 }
 offer(person){
  if(this.t<1.94)return '等它们啄几口'
  if(!this.available())return '转向鸽群，朝步道上撒一把'
  if(!person.birds)return '鸽子正往这儿飞，稍候再试'
  const w=this.w,me=this.local(w.p),goal=this.limit(sum(me,dir(w.a-this.site.a,2.31)),.936)
  const aim=angle(me,goal)
  person.face=this.site.a+aim
  person.gesture('feed')
  this.t=0;this.tossed=false;this.actions++;this.grains=[]
  this.start=this.world(sum(me,turn([.611,-.337],aim)),[4,7].includes(person.id)?1.023:1.372)
  this.focus=.49;this.pitch=w.pitch
  for(let b of this.birds){
   const n=b.id
   b.seek=-1;b.peck=false;b.wait=max(.53,.414+.078*n)
   const ring=TAU*n/this.birds.length+aim+.18*cos(this.actions),length=.498+.098*sin(n*4.126+.583*this.actions)
   for(let j=0;j<5;j++){
    let q=sum(goal,dir(ring+.154*sin(j*5.+n),length+.132*sin(j*4.516+3*n)))
    this.grains.push({p:this.world(q,.009),q,delay:.598+.062*((n*.136+j*.436)%1),span:.477+.154*abs(sin(3*j+n*1.24)),size:.797+.306*abs(sin(n+j)),live:true,a:ring})
   }
  }
  return '撒了一把谷子'
 }
 scare(b,me){
  const away=sum(b.p,me,-1)
  let forward=away[0]>0?1:-1
  if(b.p[0]<this.site.x[0]+1.8)forward=1
  if(b.p[0]>this.site.x[1]-1.8)forward=-1
  let goal=this.limit(sum(b.p,[forward*(2.68+.074*b.id),sin(atan2(away[1],.41))*1.385]),.216)
  for(let other of this.birds)if(other!==b&&dist(goal,other.des)<.416)goal=this.limit(sum(goal,[-forward*.304,-.46*Math.sign(goal[1]+.001)]),.178)
  b.origin=b.p.slice();b.des=goal;b.period=.826+.072*(b.id%5)
  b.timer=0;b.air=.02;b.seek=-1;b.chew=0;b.peck=false;b.until=this.clock+b.period+.928
  b.a=angle(b.p,b.des);this.telemetry.flights++
  if(this.pause<.01){this.sound.play('wings',.824,.978+.047*(b.id%3));this.pause=.56}
 }
 acquire(b){
  if(this.t<.769||this.t>13)return false
  for(let i=5*b.id;i<5*b.id+5;i++){
   let g=this.grains[i]
   if(g?.live){
    b.seek=i;b.des=sum(g.q,dir(g.a,.168*b.size))
    b.peck=false;return true
   }
  }
  return false
 }
 flight(b,dt){
  const t=min(1,(b.timer+=dt)/b.period),u=ramp(t,.032,.943)
  b.p=[mix(b.origin[0],b.des[0],u),mix(b.origin[1],b.des[1],u)]
  b.air=sin(PI*u)*(.859+.113*(b.id%4))+.012*(1-u)
  let lift=clamp(min(u/.116,(1-u)/.147),0,1)
  b.fold=1-clamp(sin(PI*u)/.361,0,1)
  b.clip=lift<1?'lift':'fly';b.t=lift<1?lift:b.timer*5.82%1;b.blend=.021
  if(t>=.999){b.air=0;b.p=b.des;b.chew=0;b.wait=.542}
 }
 ground(b,me,dt){
  b.clock+=dt;b.wait-=dt
  b.fold=1;b.clip='idle';b.t=b.clock*.39%1;b.blend=.052
  if(b.peck){
   b.t=clamp(b.chew/(.38+.037*(b.id%4)),0,1)
   b.clip='eat';b.blend=.027;b.chew+=dt
   if(b.t>.469&&!b.taken){
    b.taken=true
    if(b.seek>=0&&this.grains[b.seek]){this.grains[b.seek].live=false;this.telemetry.hits++}
   }
   if(b.t>=.988){b.wait=.089+.064*(b.id%4);b.seek=-1;b.chew=0;b.peck=false}
   return
  }
  if(b.wait<0&&b.seek<0&&!this.acquire(b)){
   b.wait=1.609+.416*(b.id%4)
   let phase=b.clock*.584+b.id*2.41
   b.des=this.limit(sum(b.home,[cos(phase)*.849,sin(phase*1.45)*.444]),.174)
  }
  const d=dist(b.p,b.des),feeding=b.seek>=0,rate=feeding?.991+.07*(b.id%3):.31
  if(d>(feeding?.014:.106)&&b.wait<(feeding?0:1.49)){
   let move=dir(angle(b.p,b.des))
   for(let o of this.birds){
    if(o===b||o.air>0)continue
    const sep=dist(b.p,o.p),safe=feeding?.252:.431
    if(d>.362&&sep<safe)move=sum(move,dir(angle(o.p,b.p)),(1-sep/safe)*1.78)
   }
   const amount=min(rate*dt,d),a=atan2(move[1],move[0])
   b.p=this.limit(sum(b.p,dir(a,amount)),.096)
   b.a=spin(b.a,a,dt*13.67)
   b.pace=(b.pace+amount/.233)%1
   b.clip='step';b.t=b.pace;b.blend=.031
  }else if(feeding&&b.wait<=0){
   const a=angle(b.p,this.grains[b.seek].q)
   b.a=spin(b.a,a,dt*16.8)
   if(abs(wrap(a-b.a))<.142&&this.t>=1.3){b.peck=true;b.chew=0;b.taken=false}
  }else if(this.t>=15&&b.wait>1&&sin(4*b.clock+3.4)>.973){b.peck=true;b.chew=0;b.taken=false}
 }
 tick(dt,vel,person){
  const w=this.w
  if(!this.tried)this.sounds()
  if(this.focus>0){
   if(abs(w.pitch-this.pitch)>.055)this.focus=0
   else{
    this.focus-=dt;w.pitch=mix(w.pitch,min(w.pitch,person.third?-.432:-.598),1-Math.exp(-dt*7.3));this.pitch=w.pitch
   }
  }
  this.clock+=dt;this.pause-=dt;this.t+=dt;this.silence-=dt
  const me=this.local(w.p)
  if(this.silence<0&&hypot(...me)<8.5){this.sound.play('coo',.385,.907+.075*sin(this.clock));this.silence=6.428+3*sin(this.clock)}
  if(this.t>=1.106&&this.t<15&&!this.tossed){this.sound.play('seeds',.84,1);this.tossed=true}
  const near=!w.fly&&abs(w.p[2]-this.site.p[2])<.22
  for(const b of this.birds){
   if(!b.air&&near&&dist(me,b.p)<(vel>1.1?.742:.511)&&b.until<this.clock)this.scare(b,me)
   if(b.air>0)this.flight(b,dt)
   else this.ground(b,me,dt)
   if(person.birds)b.model.apply(person.birds.rig,b.clip,b.t,dt,b.blend)
  }
 }
 draw(host,c){
  for(let b of this.birds){
   const pos=this.world(b.p,b.air-.007),a=this.site.a+b.a
   if(dist(c.p,pos)>25)continue
   host.paint(host.birds,b.model,pos,a,b.size,[0,b.fold,0,0],colors[b.id])
   if(b.air<.45)host.shadow(this.world(b.p),a,.29,.552,.51,.006)
  }
  if(this.t<15)for(let i=0;i<this.grains.length;i++){
   let r=this.grains[i]
   if(!r.live||this.t<r.delay)continue
   let u=(this.t-r.delay)/r.span,f=min(1,u)
   let p=this.start.map((x,j)=>mix(x,r.p[j],f))
   p[2]+=4.906*r.span*r.span*f*(1-f)+.061*max(0,1-abs((u-1.166)*6))
   host.grain(p,r.size*.0134*min(1,15-this.t),.673+.15*sin(i*13.011),host.r.dusk)
  }
 }
}
scope.JLFlight=Flight
})(globalThis)

;
/* 来自场景池岸，不依赖打包后的编号。由 源码/池畔/池岸.py 重建。 */
window.JLKoiBanks={"rings":[[[149.7472,122.9791],[149.9029,124.3219],[150.1215,125.528],[150.4163,126.611],[150.7981,127.5791],[151.0269,128.0273],[151.2854,128.4566],[151.5703,128.8601],[151.8822,129.2399],[152.229,129.6051],[152.6074,129.9517],[153.1622,130.3289],[153.7539,130.6719],[154.3854,130.9868],[155.0539,131.2754],[155.7562,131.539],[156.4869,131.7784],[158.0365,132.1954],[159.6699,132.5359],[161.3701,132.8136],[163.9849,133.1377],[166.5663,133.3758],[166.6071,133.3108],[166.5637,131.4045],[166.5824,130.4055],[166.7006,128.3917],[166.9225,126.3537],[167.2434,124.2881],[167.6586,122.1915],[168.1633,120.0598],[168.7527,117.8909],[169.6473,114.9354],[169.6059,114.8954],[168.5803,114.6514],[167.677,114.3638],[167.6114,114.4062],[164.6709,114.8103],[161.8131,115.4169],[159.0558,116.2036],[156.3816,117.1568],[153.8029,118.2539],[151.3184,119.476],[149.6203,120.4211],[149.5966,120.4753],[149.642,121.4908]],[[162.1932,112.0756],[162.2498,112.0263],[162.2266,111.9549],[161.7026,111.6156],[160.6671,110.837],[157.9002,108.4322],[156.8984,107.6978],[156.3464,107.3563],[155.7603,107.0419],[155.121,106.7514],[154.5964,106.4728],[153.9712,106.2291],[153.2705,106.0306],[152.501,105.8775],[151.7269,105.7793],[151.0792,105.7352],[149.7511,105.7696],[148.4614,105.9425],[147.1974,106.2486],[145.9662,106.6768],[144.7541,107.2211],[143.5544,107.8738],[142.3636,108.6256],[141.166,109.4749],[139.964,110.4082],[139.365,110.9067],[139.3406,110.9541],[139.9433,112.7221],[139.9968,112.7671],[140.0526,112.7509],[140.4708,112.3388],[140.7438,112.1187],[141.3355,111.7384],[141.9732,111.4474],[142.306,111.3367],[142.9886,111.1882],[143.6878,111.138],[144.3894,111.1882],[145.072,111.3367],[145.4048,111.4474],[146.0446,111.7396],[146.6342,112.1187],[147.1621,112.5762],[147.6213,113.1058],[148.0004,113.6954],[148.1585,114.0112],[148.4033,114.668],[148.5521,115.353],[148.5895,115.7017],[148.5971,116.2265],[148.6622,116.2835],[150.4384,115.4243],[151.5918,114.9084],[152.8564,114.3941],[154.2514,113.8897],[155.7868,113.407],[157.4837,112.954],[159.3516,112.5421],[161.4102,112.1801]]],"edges":[[149.93438,124.25354,2.65053],[150.45981,126.55353,2.23414],[151.34013,128.40948,2.05762],[152.52217,129.7844,1.75493],[154.10802,130.80216,2.18958],[156.54518,131.73537,3.19562],[159.70328,132.50448,3.46474],[163.96816,133.09468,5.30085],[166.63343,130.88372,5.06021],[166.97202,126.33989,4.21367],[167.70339,122.17396,4.40151],[168.90531,117.4976,5.40931],[168.66215,114.6496,2.12581],[166.17395,114.58707,3.11345],[163.242,115.11361,2.99576],[160.43448,115.81025,2.94164],[157.71873,116.6802,2.91335],[155.09225,117.70532,2.87672],[151.71161,119.3375,4.78504],[149.68378,121.70013,2.63544],[162.20991,112.01526,0.19948],[161.44683,111.39595,1.99314],[159.28362,109.6346,3.74019],[157.12327,107.89425,1.9643],[155.15876,106.7927,2.70341],[153.23609,106.05333,1.58591],[151.79011,105.80637,1.50328],[149.77028,105.83888,2.70034],[147.21377,106.30969,2.67532],[145.36012,106.94896,1.40303],[143.55883,107.92334,2.84685],[140.85212,109.78985,3.89013],[139.6687,111.86059,2.00237],[140.66615,112.25275,1.76266],[142.16207,111.46332,1.81656],[143.689,111.18822,1.4751],[145.21699,111.4639,1.81895],[146.60336,112.15787,1.4703],[147.58127,113.13578,1.4727],[148.20185,114.18171,1.12708],[148.53276,115.47578,1.71045],[150.75931,115.33882,4.67441],[154.32161,113.90056,3.16657],[157.56923,112.97457,3.74252],[160.77243,112.30885,2.954]],"fence":[[149.58245,121.9998,-0.856,0.544,2.01236,0.148,1.505965,0],[149.72455,123.6609,-0.856,0.544,1.387,0.148,1.455485,0],[149.9128,124.9423,-0.856,0.544,1.26864,0.148,1.391449,0],[150.17185,126.0971,-0.856,0.544,1.16457,0.148,1.305001,0],[150.5148,127.1353,-0.856,0.544,1.08951,0.148,1.194715,0],[150.95525,128.06995,-0.856,0.544,1.04542,0.148,1.063314,0],[151.506,128.91205,-0.856,0.544,1.03623,0.148,0.919229,0],[152.17665,129.6704,-0.856,0.544,1.05771,0.148,0.775678,0]],"jets":[[153.432,122.118],[156.291,126.411],[159.997,120.947],[161.513,128.993],[164.812,122.126],[151.982,111.638]],"start":[151.85,117.74,0.025,1.236,-0.478],"other":[143.08,112.46,0.025,-1.32,-0.49]};
/* 仅用于游戏的岸线，源自 lotuswalk.waters 的两个连续水面。 */
window.JLLakeBanks={"rings":[[[139.22437,-49.5775],[140.73313,-50.4925],[142.25625,-50.92],[145.03562,-50.99188],[146.6325,-51.83125],[147.78563,-54.83687],[150.74125,-65.72125],[150.83125,-68.3625],[150.38875,-69.17125],[148.705,-70.06375],[146.42625,-70.78625],[136.77562,-72.335],[124.93125,-75.49313],[120.8025,-77.16125],[111.24313,-82.83],[107.1575,-84.73125],[104.435,-85.41188],[97.8875,-86.11125],[92.84563,-87.04062],[80.825,-91.6025],[75.14375,-92.84375],[72.26063,-92.805],[70.145,-92.11125],[68.70875,-90.94188],[66.82937,-88.81938],[64.43125,-87.62875],[61.69437,-87.23125],[56.03125,-87.14],[53.2225,-86.44875],[51.28625,-85.14],[48.935,-82.17375],[47.9575,-79.53312],[47.69,-78.015],[47.73125,-73.63688],[48.4275,-71.67125],[49.04875,-70.87313],[50.91,-69.545],[63.26062,-64.55375],[65.06687,-63.58125],[68.32563,-61.03063],[69.71687,-60.44187],[75.11625,-59.20875],[76.71375,-58.50125],[81.40312,-55.25313],[87.81,-52.5675],[92.19,-51.0925],[99.92812,-49.0275],[103.28625,-48.4375],[108.84812,-47.96563],[113.6425,-48.14375],[116.11375,-47.61375],[117.46,-46.90625],[120.01875,-44.90125],[121.4525,-42.89625],[122.19062,-41.06812],[123.52125,-39.9475],[124.40875,-39.6525],[125.5925,-39.69625],[128.84875,-40.8],[130.92125,-41.86],[134.62187,-44.6025]],[[178.66913,-43.17728],[177.93454,-43.94621],[177.10446,-44.63469],[176.17889,-45.24271],[172.92196,-46.77249],[170.67515,-48.20674],[169.54763,-49.08589],[168.52,-49.51532],[167.59224,-49.49505],[167.34618,-49.35536],[160.21375,-52.39625],[157.81625,-52.89813],[155.80375,-52.77938],[154.17625,-52.04],[152.93375,-50.68],[151.60188,-48.275],[151.5125,-47.23],[152.60625,-43.19625],[152.88875,-40.96625],[152.74125,-39.87375],[151.86875,-37.73375],[150.095,-36.09625],[148.85375,-35.52125],[144.00125,-34.0475],[139.41375,-32.12875],[137.9075,-30.78625],[137.46375,-29.91625],[137.22625,-28.91375],[137.50687,-27.35312],[139.41688,-25.915],[140.39375,-24.145],[140.95562,-23.68688],[141.90188,-23.42063],[144.9475,-23.46375],[146.55938,-23.83188],[149.47375,-25.32],[160.67079,-35.59726],[161.98819,-33.04853],[163.54649,-30.71448],[163.06062,-29.5425],[163.19625,-28.48125],[165.155,-26.9775],[185.33125,-18.37125],[190.7425,-16.51125],[194.29438,-15.68437],[204.47375,-14.7425],[206.98625,-13.87312],[208.90875,-12.47125],[210.01812,-10.85],[210.24,-9.99625],[210.04812,-8.14187],[209.08875,-5.93],[204.19688,1.98],[203.0875,4.98875],[202.54,8.335],[202.9375,14.56375],[203.51375,16.59625],[204.37125,18.42375],[205.51,20.04625],[208.95688,23.205],[214.83125,27.65875],[236.28125,42.54625],[242.73062,47.2925],[272.38,70.55375],[282.02687,77.70375],[289.72062,82.74625],[295.46125,85.68125],[299.24875,86.50875],[303.00688,86.9525],[306.73563,87.0125],[310.435,86.68875],[314.105,85.98125],[317.44937,84.74312],[320.46813,82.97438],[323.16125,80.675],[325.52875,77.845],[327.58562,74.705],[329.33187,71.255],[330.7675,67.495],[331.8925,63.425],[332.6175,59.11938],[332.9425,54.57812],[332.8675,49.80125],[332.3925,44.78875],[331.56313,40.2625],[330.37937,36.2225],[328.84125,32.66875],[325.2775,27.12438],[322.59875,23.9425],[316.97125,20.5825],[294.64625,9.42313],[288.71375,6.1925],[275.93687,-2.78812],[270.7,-5.92875],[261.28625,-9.86437],[245.60688,-14.15375],[239.395,-16.4525],[237.41313,-17.47],[235.51937,-18.68],[231.99625,-21.6775],[224.27188,-29.90375],[220.54125,-33.4975],[216.2925,-36.92875],[214.1925,-38.13625],[212.10875,-39.005],[208.23875,-39.90375],[205.42875,-40.1575],[203.26625,-40.05938],[200.51375,-40.48875],[196.12063,-41.85938],[192.555,-43.58438],[189.2375,-44.76125],[185.56375,-45.76063],[183.315,-46.0575],[181.5,-45.26625],[179.505,-43.33],[178.91467,-42.90548]]],"count":175,"check":273207952};
window.JLFishHands={"frog":[[42,587],[44,587],[53,588],[75,590],[114,592],[173,593],[250,594],[335,594],[417,592],[484,587],[530,580],[562,571],[592,562],[620,552],[646,544],[669,538],[690,534],[703,533],[710,537],[714,543],[718,550],[723,552],[727,561],[729,594],[731,637],[734,685],[737,736],[738,785],[736,830],[733,874],[727,920],[721,965],[715,1010],[708,1052],[701,1092],[696,1128],[691,1159],[689,1182],[688,1193],[689,1195],[690,1191],[693,1185],[695,1177],[698,1162],[704,1139],[714,1104],[734,1058],[759,1005],[782,948],[797,892],[799,841],[782,800],[748,764],[704,734],[652,708],[591,685],[508,660],[409,636],[303,617],[206,603],[131,596],[82,591],[55,589],[44,587],[42,587]],"student":[[84,806],[84,806],[89,805],[101,801],[125,794],[162,781],[212,760],[271,732],[331,696],[386,655],[431,617],[464,592],[492,582],[520,573],[547,565],[573,558],[600,551],[626,547],[650,547],[671,548],[686,550],[690,545],[682,548],[672,587],[660,640],[648,700],[636,763],[624,826],[614,884],[605,936],[598,984],[592,1030],[587,1076],[582,1118],[578,1158],[574,1193],[571,1224],[569,1249],[567,1263],[566,1268],[567,1265],[570,1253],[574,1233],[581,1198],[590,1154],[602,1105],[617,1055],[641,998],[667,935],[686,874],[690,822],[674,786],[641,762],[597,749],[547,745],[491,748],[423,754],[347,759],[268,767],[197,779],[142,790],[108,799],[91,804],[85,806],[84,806]]};

;
/* 鲤跃广场和学子湖。只放开经位置及截面核对的隐形围边，保留实体桥栏和建筑。
   池内交互为游戏设定。三种鱼和静息点均来自原场景。 */
;(function(scope){
'use strict'
const {abs,sin,cos,PI,min,max,sqrt,hypot,atan2}=Math,tau=PI*2
const cap=(a,l,h)=>max(l,min(a,h)),rot=a=>a-tau*Math.floor(a/tau+.5)
const names=['红鲤','金鲤','白锦鲤'],bank=scope.JLKoiBanks
const bb=bank.rings.map(ps=>[min(...ps.map(p=>p[0])),min(...ps.map(p=>p[1])),max(...ps.map(p=>p[0])),max(...ps.map(p=>p[1]))])
function edge(x,y,which){
 const ps=bank.rings[which],b=bb[which]
 if(x<b[0]-3||x>b[2]+3||y<b[1]-3||y>b[3]+3)return -20
 let inside=false,d=1e4
 for(let i=0,j=ps.length-1;i<ps.length;j=i++){
  const a=ps[j],p=ps[i],u=p[0]-a[0],v=p[1]-a[1],dx=x-a[0],dy=y-a[1]
  if((p[1]>y)!==(a[1]>y)&&dx<dy*u/v)inside=!inside
  const t=cap((dx*u+dy*v)/(u*u+v*v),0,1)
  d=min(d,(dx-u*t)**2+(dy-v*t)**2)
 }
 return (inside?1:-1)*sqrt(d)
}
function grade(x,y){
 if(x<139||x>170||y<105||y>134)return .025
 const d=max(edge(x,y,0),edge(x,y,1))
 if(d<-.16)return .025
 // 低矮石沿上抬。沿内缘用窄缓坡过渡，池底仍是主模型中的 -0.875 米。
 return .025+.083*cap((d+.16)/.136,0,1)-.982*cap((d-.107)/.91,0,1)
}
// 水面和木桥来自同一份校模。把近岸线段放进 4 米方格，远离水时不做几何计算。
// 两个湖区互不连通。岸坡、水深和划水速度是游戏设定，单位为米。
const lakeLevel=-.32,koiLevel=-.29
const blend=t=>{t=cap(t,0,1);return t*t*(3-2*t)}
const rise=(a,b,t)=>blend((t-a)/(b-a))
const lerp=(a,b,t)=>a+(b-a)*t
function lakeField(data,rail,plaza){
 const rows=new Map(),cells=new Map(),segments=[]
 const slope=new Map()
 const bin=x=>Math.floor(x*.25)
 function add(table,k,e){let a=table.get(k);if(!a)table.set(k,a=[]);a.push(e)}
 for(const [x,y]of rail){
  for(let i=bin(y)-2;i<=bin(y)+2;i++)for(let j=bin(x)-2;j<=bin(x)+2;j++)add(slope,i*1024+j,[x,y])
 }
 for(const [pool,ring]of data.rings.entries()){
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [x,y]=ring[j],[u,v]=ring[i],dx=u-x,dy=v-y,l=dx*dx+dy*dy
   if(l<1e-10)continue
   const item={x,y,u,v,dx,dy,inv:1/l,pool}
   segments.push(item)
   const lo=bin(min(y,v)),hi=bin(max(y,v))
   for(let m=lo;m<=hi;m++)add(rows,m,item)
   const left=bin(min(x,u))-1,right=bin(max(x,u))+1
   for(let m=lo-1;m<=hi+1;m++)for(let k=left;k<=right;k++)add(cells,k+1024*m,item)
  }
 }
 function distance(x,y){
  if(x<43||x>337||y< -97||y>91)return -4
  let inLake=false
  const k=bin(y),a=rows.get(k)
  if(a)for(const e of a)if((e.y>y)!==(e.v>y)&&x<e.x+(y-e.y)*e.dx/e.dy)inLake=!inLake
  const nearby=cells.get(bin(x)+1024*k)
  if(!nearby)return inLake?4:-4
  let d=16
  for(const e of nearby){
   const dx=x-e.x,dy=y-e.y,t=cap((dx*e.dx+dy*e.dy)*e.inv,0,1)
   d=min(d,(dx-t*e.dx)**2+(dy-t*e.dy)**2)
  }
  return (inLake?1:-1)*sqrt(d)
 }
 // 不能用地图轮廓当碰撞；逐段检查实际陆面，跳过栏杆、树干、桥下和建筑物。
 function bankAt(w,x,y){
  let count=0
  const sorted=segments.map(e=>{
   const t=cap(((x-e.x)*e.dx+(y-e.y)*e.dy)*e.inv,0,1)
   const a=e.x+t*e.dx,b=e.y+t*e.dy
   return {a,b,d:hypot(x-a,y-b),e}
  }).sort((p,q)=>p.d-q.d)
  const {deck,hit,flyNX,flyNY}=w
  try{
   for(const {a,b,d,e} of sorted){
    if(++count>60)break
    const k=sqrt(e.inv)
    for(const r of [.78,1.36,2.14,3.32,4.47])for(const sign of [-1,1]){
     const u=a-e.dy*k*r*sign,v=b+e.dx*k*r*sign
     if(distance(u,v)>-.45)continue
     const z=w.ground(u,v,.025,.25),p=[u,v,z]
     if(abs(z-.025)>.04||!w.clear(p,.403)||w.room(p))continue
     if(w.flyZ(u,v,35,z)===z&&w.flyZ(u,v,z,z)!==null)return [...p,atan2(y-v,x-u),-.18]
    }
   }
   return null
  }finally{Object.assign(w,{deck,hit,flyNX,flyNY})}
 }
 function crossing(w,face=true){
  const [x,y,z]=w.p
  if(w.pose>=0||w.fly||w.hop||x<199||x>300||y< -1||y>91||z<-.412||z>.146)return null
  const fx=cos(w.a),fy=sin(w.a)
  let best=Infinity,choice=null
  for(const b of w.c.near(x+fx*.69,y+fy*.69)){
   if(b.z!==.008||b.h!==.882||b.d!==.083||b.w!==1.5615)continue
   const dx=x-b.x,dy=y-b.y,s=dx*b.c+dy*b.s,t=dy*b.c-dx*b.s
   if(abs(s)>b.w+.17||abs(t)>1.454||abs(t)<.3048)continue
   const dir=t>0?-1:1,alignment=(fy*b.c-fx*b.s)*dir
   if(face&&alignment<.275)continue
   const cost=abs(t)+max(0,abs(s)-1)*1.3-alignment*.077
   if(cost>=best)continue
   const away=distance(b.x-dir*b.s,b.y+dir*b.c)<0
   choice={b,dir,away};best=cost
  }
  return choice
 }
 function bottom(x,y){
  if(y>104){
   // 广场中心干喷池的石沿只有几厘米高，池底下沉 27 cm，中间为凸起的喷头。
   if(plaza&&abs(x-143.689)<1.62&&abs(y-116.051)<1.62){
    const r=hypot(x-143.689,y-116.051)
    return .025+.018*rise(0,.135,1.57-r)-.284*rise(0,.284,1.415-r)+.217*(1-rise(.066,.259,r))
   }
   return grade(x,y)
  }
  const d=distance(x,y)
  if(d<=0)return .025
  if(d>=4)return -1.546
  // 链栏内侧有斜铺至水下的六角石板，贴着实物坡面走到水边。两端收回普通岸坡。
  const standard=.025-.345*rise(0,.49,d)-1.226*rise(.204,3.45,d)
  const close=slope.get(bin(y)*1024+bin(x))
  if(!close)return standard
  let best=64
  for(const p of close)best=min(best,(x-p[0])**2+(y-p[1])**2)
  const height=.025+.065*rise(0,.142,d)-.262*min(d,1.916)-1.134*rise(1.916,4,d)
  return lerp(standard,height,1-rise(4.5,6.72,sqrt(best)))
 }
 return {distance,bankAt,bottom,crossing}
}
function openLakes(db){
 const data=scope.JLLakeBanks
 if(!data||db.lakes)return
 let count=0,stamp=0
 const reduced=(db.koiIndex||db.coll).filter(([x,y,z,h,w,d,a,t])=>{
  if(t!==0||z!==-.3||h!==.987||d!==.194||x<47||x>334||y< -94||y>88)return true
  count++
  for(const v of [x,y,w,a])stamp=(stamp+Math.round(v*10000))>>>0
  return false
 })
 if(count!==data.count||stamp!==data.check)return
 const lip=([x,y,z,h,w,d,a,t])=>z===-.254&&h===.309&&w===.5779&&d===.06&&t===0&&abs(hypot(x-143.689,y-116.051)-1.3839)<.001
 const rim=reduced.filter(lip).length===16
 const lake=db.lakes=lakeField(data,reduced.filter(([x,y,z,h,w,d])=>z===.008&&h===.882&&w===3.123&&d===.166),rim)
 lake.removed=count
 lake.plaza=rim?16:0
 db.koiIndex=rim?reduced.filter(b=>!lip(b)):reduced
 db.koiGround=lake.bottom
}
function configure(db){
 if(db.koiGround)return true
 const match=new Set()
 const next=db.coll.filter(([x,y,z,h,w,d,a,t])=>{
  if(t!==0||abs(z+.253)>.0006||abs(h-.936)>.0006||abs(d-.163)>.0006)return true
  const i=bank.edges.findIndex(k=>abs(k[0]-x)<.001&&abs(k[1]-y)<.001&&abs(k[2]-w)<.001)
  if(i<0)return true
  match.add(i);return false
 })
 if(match.size!==bank.edges.length||db.coll.length-next.length!==match.size)return false
 // 保留静态数据供离线校对，运行期索引改用实际的挡板。
 db.koiIndex=next.concat(bank.fence)
 db.koiGround=grade
 openLakes(db)
 return true
}
// 近景锦鲤。尾柄沿脊线弯曲，鳍另有柔性。红、金、白共用这一张网格。
function carpForm(g){
 const vertices=[],tri=[]
 function grid(n,m,mat,point){
  const base=vertices.length/9
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const u=i/n,v=j/m,p=point(u,v)
   const slope=(p,q)=>p.map((v,k)=>v-q[k])
   const [a,b,c]=slope(point(min(1,u+.0005),v),point(max(0,u-.0005),v))
   const [d,e,f]=slope(point(u,min(1,v+.0005)),point(u,max(0,v-.0005)))
   const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,q=hypot(x,y,z)||1
   vertices.push(...p,x/q,y/q,z/q,u,v,mat)
   if(i&&j){
    const t=base+i*(m+1)+j
    tri.push(t-m-2,t-1,t,t-m-2,t,t-m-1)
   }
  }
 }
 // 鼻吻、鳃盖、最宽处、尾柄。避免首尾出现尖锥。
 const body=[
  [.158,.002,.002,-.01],[.155,.012,.009,-.008],[.145,.019,.017,-.005],
  [.126,.027,.028,-.001],[.097,.036,.039,.002],[.075,.041,.044,.004],
  [.041,.045,.051,.005],[.002,.047,.053,.004],[-.035,.044,.052,.004],
  [-.068,.038,.047,.004],[-.119,.028,.035,.005],[-.161,.018,.025,.006],
  [-.192,.011,.017,.007],[-.214,.007,.014,.008],[-.218,.001,.001,.008]]
 grid(28,20,0,(u,v)=>{
  const h=u*(body.length-1),i=min(body.length-2,Math.floor(h))
  const row=j=>body[cap(j,0,body.length-1)]
  const [x,y,z,k]=row(i).map((b,l)=>{
   const a=row(i-1)[l],c=row(i+1)[l],d=row(i+2)[l],t=h-i
   return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  })
  return [x,cos(v*tau)*y,k+sin(v*tau)*z]
 })
 const oval=(mat,x,y,z,rx,ry,rz)=>grid(7,10,mat,(u,v)=>{
  const a=(u-.5)*3.126,b=v*tau
  return [x+rx*sin(a),y+ry*cos(a)*cos(b),z+rz*cos(a)*sin(b)]
 })
 grid(7,20,1,(u,v)=>{
  const k=v*2-1,a=abs(k),s=1-a*a
  return [-.193-u*(.079+.043*a-.032*a**4-.024*s**7),.003*sin(v*12+u*5)*u,.007+.013*k+u*(k*(.069-.022*a**5)+.01*s)]
 })
 grid(11,4,2,(u,v)=>[.041-.175*u-v*.039,.004*sin(PI*u+.4)*v,.052-.021*u*u+.022*v*max(0,sin(PI*u))**.6+.003*v])
 for(const s of [-1,1]){
  grid(6,9,3,(u,v)=>[.077-.054*v-u*(.072-.012*v),s*(.033+u*(.026+.026*sin(PI*v))),-.004-v*.017-(.014+.006*v)*u+.009*u*u])
  grid(4,7,3,(u,v)=>[-.051-.043*v-.037*u,s*(.017+.023*u*sin(PI*v)),-.032-.016*u+.004*v])
  oval(4,.116,.029*s,.011,.011,.006,.011)
  oval(5,.118,.033*s,.012,.007,.004,.007)
  oval(6,.12,.0361*s,.015,.0022,.0018,.0023)
  grid(6,4,7,(u,v)=>[.148-.027*u*u,s*(.016+.009*u+.0017*cos(tau*v)),-.012-.019*u+.0017*sin(tau*v)])
 }
 oval(7,.154,0,-.01,.005,.014,.0037)
 const vao=g.createVertexArray()
 g.bindVertexArray(vao)
 const vb=g.createBuffer(),ib=g.createBuffer()
 g.bindBuffer(g.ARRAY_BUFFER,vb)
 g.bufferData(g.ARRAY_BUFFER,new Float32Array(vertices),g.STATIC_DRAW)
 for(let i=0;i<3;i++){
  g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,12*i)
 }
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib)
 g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),g.STATIC_DRAW)
 g.bindVertexArray(null)
 return {vao,vb,ib,len:tri.length,...JLRender.shader(g,'carp.vert','carp.frag')}
}
class Shoal{
 constructor(w,r,sound,cast,tell){
  this.w=w;this.r=r;this.sound=sound;this.cast=cast;this.tell=tell
  this.active=false;this.wet=false;this.savedBank=null;this.count=0;this.gold=0
  this.lakeDepth=this.kick=this.waterTime=0;this.waterSide=1;this.rail=null;this.trail=0;this.trailAngle=0
  this.fish=[];this.parts=[];this.tick=0;this.nearest=null;this.cool=0;this.wave=[]
  if(!w.db.koiGround)return
  const types=new Map()
  w.db.meshes.forEach((m,i)=>{if(/^池鱼\/[012]$/.test(m.name))types.set(i,+m.name.slice(-1))})
  if(types.size!==3)return
  this.parts=[...types.keys()]
  const groups=this.groups=new Map(this.parts.map(i=>[i,[]]))
  for(const o of w.db.dat){
   const group=groups.get(o.mid)
   if(!group)continue
   const {x,y,z,a}=o,n=this.fish.length,which=edge(x,y,0)>0?0:1
   const t=types.get(o.mid),seed=n*2.3999632
   group.push(o);this.fish.push({o,x,y,z,a,seed,kind:t,which,go:seed,s:.1,away:0})
  }
  for(const i of this.parts)w.db.meshes[i].shoal=true
 }
 // 将可活动鱼群作为三个原生实例批次提交，沿用鱼身的顶点与颜色。
 detail(o){
  if(this.held===o)return
  this.r.reuse=null
  this.held=o
 }
 drawCarp(c){
  // 首次靠近时准备，不把编译留到接鱼那帧。普通游鱼仍由原场景实例化绘制。
  const g=this.r.gl
  if(!this.form&&this.active&&this.near&&this.fish.length)this.form=carpForm(g)
  const h=this.scoop,o=this.held
  if(!o||!h?.f||!this.form)return
  const {p,u,len,vao}=this.form
  g.useProgram(p);g.bindVertexArray(vao)
  const t=h.t,jerk=rise(.31,.39,t)*(1-rise(.42,.538,t))+rise(.68,.75,t)
  const angle=o.a+.044*sin(t*46.4+h.f.seed)
  const turn=-.538*rise(.777,.918,t)
  g.uniformMatrix4fv(u.VP,false,c.vp)
  g.uniform4f(u.seat,o.x,o.y,o.z,o.sx||1)
  g.uniform4f(u.motion,angle,t*h.len,jerk,turn)
  g.uniform4f(u.light,this.r.sun[0],this.r.sun[1],this.r.sun[2],this.r.dusk)
  g.uniform3f(u.view0,c.p[0],c.p[1],c.p[2])
  g.uniform1f(u.kind,h.f.kind)
  g.drawElements(g.TRIANGLES,len,g.UNSIGNED_SHORT,0)
  this.r.stats.draws++;this.r.stats.tri+=len/3
 }
 collect(eng,ids,cnt,now){
  for(const [i,group] of this.groups){
   const m=eng.db.meshes[i]
   if(!m.vao)continue
   if(m.groupRef)m.groupRef.at=now
   for(const o of group)if(o!==this.held)ids[i][cnt[i]++]=o.id
  }
 }
 reuse(eng){
  const gl=eng.gl,b=eng.buff
  gl.bindBuffer(gl.ARRAY_BUFFER,eng.inst)
  for(const [i,arr] of this.groups){
   const n=eng.counters[i]
   if(!n||n!==arr.length-Number(this.held?.mid===i))continue
   const off=eng.instOffset[i],start=off>>2
   let k=0
   for(const o of arr){
    if(o===this.held)continue
    const a=start+12*k++
    b[a]=o.x;b[a+1]=o.y;b[a+2]=o.z;b[a+3]=o.a
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,off,b,start,n*12)
  }
 }
 draw(c){
  const target=this.nearest,focus=target&&this.wet&&!this.caught
  const wake=this.swimming&&this.trail>.032
  if(!this.wave.length&&!focus&&!wake)return
  const g=this.r.gl
  if(!this.vao){
   this.prog=JLRender.shader(g,'ripples.vert','ripples.frag')
   this.vao=g.createVertexArray();this.buf=g.createBuffer()
   g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.buf)
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);g.vertexAttribDivisor(0,1)
   this.data=new Float32Array(32)
  }
  g.useProgram(this.prog.p);g.uniformMatrix4fv(this.prog.u.VP,false,c.vp)
  g.uniform1f(this.prog.u.dusk,this.r.dusk)
  let n=0
  for(const p of this.wave)this.data.set([p.x,p.y,p.t,p.lake?-p.amp:p.amp],4*n++)
  g.uniform1f(this.prog.u.swell,this.waterTime%512)
  if(wake)this.data.set([this.w.p[0],this.w.p[1],this.trailAngle,-2-this.trail],4*n++)
  if(focus)this.data.set([target.o.x,target.o.y,.34+.061*sin(this.tick*6.),.297],4*n++)
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.buf)
  g.bufferData(g.ARRAY_BUFFER,this.data,g.DYNAMIC_DRAW)
  g.drawArraysInstanced(g.TRIANGLES,0,6*124,n)
  this.r.stats.draws++;this.r.stats.tri+=248*n
 }
 get near(){return this.active&&!this.w.fly&&!this.w.hop&&this.w.pose<0&&this.depth> -1.27&&this.w.p[2]<.27}
 get prompt(){
  if(!this.near)return ''
  if(!this.wet||this.w.p[2]>-.725)return this.wade?'往池里走…':'下水抓鱼'
  if(this.scoop)return this.scoop.free?'放回池中':this.scoop.caught?'捧到了　'+names[this.caught.kind]:this.scoop.f?'轻轻捧起…':'摸一摸…'
  return this.nearest?'抓'+names[this.nearest.kind]+'　·　'+this.count+' 尾':'摸鱼　·　'+this.count+' 尾'
 }
 splash(x,y,amp=1,lake=false){
  this.wave.push({x,y,t:0,amp,lake})
  if(this.wave.length>7)this.wave.shift()
 }
 plop(big=false){
  const c=this.sound?.ctx
  if(!c||c.state!=='running'||this.sound.silent||!this.sound.g)return
  // 极短的两个水泡，遵守游戏静音和主音量。
  for(let i=0;i<(big?4:2);i++){
   const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+.045*i,d=.092+i*.014
   o.connect(g);g.connect(this.sound.g)
   const f=(big?244:316)+113*(i%2)
   o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.77,t+d)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(big?.029:.011,t+.008)
   g.gain.exponentialRampToValueAtTime(.0001,t+d)
   o.onended=()=>{o.disconnect();g.disconnect()}
   o.start(t);o.stop(t+d+.01)
  }
 }
 // 同一时钟驱动游泳、划水和水纹。上桥、坐下或离水时不继续播放。
 get swimming(){return this.lakeDepth>.825}
 get bathing(){return this.lakeDepth>.012}
 get inWater(){return this.bathing||this.wet}
 get chain(){return this.rail&&(this.rail.away?'翻越上岸':'翻越下水')}
 get sprint(){return this.kick>0?sin(Math.PI*(1-this.kick/.762))**1.5:0}
 stepSpeed(v){
  const d=this.lakeDepth||0
  if(this.w.fly||this.w.hop)return v
  if(d>.001){
   const scale=rise(.01,.68,d)
   return lerp(v,min(3.28,v*.67+.177),scale)+this.sprint*2.08
  }
  return this.wet?min(2.66,v*.74+.076):v
 }
 vault(){
  if(!this.rail)return false
  const w=this.w
  if(!w.chainJump(this.rail))return false
  this.rail=null;this.kick=0
  return true
 }
 stroke(){
  if(!this.swimming||this.kick>0||this.w.hop||this.w.fly)return false
  const [x,y]=this.w.p
  this.kick=.762;this.plop()
  this.splash(x,y,.83,true)
  return true
 }
 waterStep(dt,on){
  const w=this.w,field=w.db.lakes,[x,y,z]=w.p
  this.waterTime+=dt
  this.kick=max(0,this.kick-dt)
  for(let i=this.wave.length-1;i>=0;i--)if((this.wave[i].t+=dt)>1.024)this.wave.splice(i,1)
  let d=field&&on&&!w.fly&&w.pose<0&&z<.16?field.distance(x,y):-4
  const previous=this.bathing,old=this.lakePos
  const dist=old?hypot(x-old[0],y-old[1]):0
  this.lakeDepth=d>0&&!w.hop?max(0,lakeLevel-z):0
  this.lakePos=d>-3?[x,y]:null
  if(this.swimming&&dist<2&&old&&dt>0){
   const speed=dist/dt
   if(speed>.066){
    const a=atan2(y-old[1],x-old[0])
    this.trailAngle=this.trail>.08?this.trailAngle+rot(a-this.trailAngle)*(1-Math.exp(-14*dt)):a
   }
   this.trail=lerp(this.trail||0,min(1.,speed*.354),1-Math.exp(-9*dt))
  }else if(!this.swimming||dist>=2)this.trail=0
  this.rail=null
  if(d> -2&&d<1.62&&!w.hop&&z>-.37){
   const rail=field.crossing(w)
   if(rail){
    const cache=this.railCache
    if(!cache||cache.b!==rail.b||cache.dir!==rail.dir||hypot(cache.x-x,cache.y-y)>.023){
     const {hit,deck}=w
     this.railCache={x,y,...rail,valid:w.chainJump(rail,true)}
     w.hit=hit;w.deck=deck
    }
    if(this.railCache.valid)this.rail=rail
   }
  }
  if(d<-.35&&d>-3.83&&!w.hop&&abs(z-.025)<.03&&w.clear(w.p,.26))this.savedLake=[...w.p,w.a,w.pitch]
  if(this.bathing){
   if(!previous||dist>5){
    this.splash(x,y,1.16,true);this.plop(true)
    if(!this.waterHint){
     this.waterHint=true
     this.tell('浅水能走，深水会游。按空格或点「划水」加速。',2530)
    }
    this.lakeFoot=this.waterTime+.15
   }
   if(this.waterTime>=this.lakeFoot&&dt>0){
    const a=dist>.008&&dist<1.8&&old?atan2(y-old[1],x-old[0]):w.a
    const swim=this.swimming,moving=dist>dt*.22&&dist<2
    const reach=moving?(swim?.224:.157):0
    const k=(this.waterSide*=-1)*(swim?.362:.121)
    this.splash(x-reach*cos(a)-k*sin(a),y-reach*sin(a)+k*cos(a),moving?(swim?.726+.292*this.sprint:.444):swim?.446:.259,true)
    this.lakeFoot=this.waterTime+(moving?(swim?.276-this.sprint*.08:.361):.994)
   }
  }else{
   this.kick=0
   if(previous&&d>-.78&&!w.fly&&on)this.splash(x,y,.52,true)
   if(d<=-3&&(previous||this.wave[0]?.lake))this.wave.length=0
  }
 }
 shore(){
  if(!this.bathing)return null
  const w=this.w,[x,y]=w.p
  return w.db.lakes.bankAt(w,x,y)||this.savedLake
 }
 update(dt,on=true){
  this.waterStep(dt,on)
  if(!this.fish.length)return
  const w=this.w,[x,y,z]=w.p
  const near=on&&x>132&&x<177&&y>98&&y<141&&z<9
  if(this.active!==near){
   this.r.reuse=null;this.active=near
   if(!near){
    this.cancelCatch()
    for(const f of this.fish){Object.assign(f.o,{x:f.x,y:f.y,z:f.z,a:f.a});f.away=0}
    if(!this.bathing)this.wave.length=0
    this.wet=false;this.depth=-20;this.cool=0;this.caught=null;this.nearest=null
   }
  }
  if(!near){this.wade=null;return}
  const d0=edge(x,y,0),d1=edge(x,y,1),which=d0>d1?0:1
  this.depth=max(d0,d1);this.pool=which
  const wet=this.depth>.36&&z<-.13&&w.pose<0&&!w.fly
  if(this.depth<-.35&&w.pose<0&&!w.fly&&abs(z-.025)<.025&&!w.hop&&this.depth>-3)
   this.savedBank=[x,y,z,w.a,w.pitch]
  if(!this.wet&&wet){
   this.splash(x,y,1.42);this.plop()
   if(!this.entered){this.tell('放慢脚步，等鱼游到手边再抓。',1420);this.entered=true}
  }
  this.wet=wet
  this.tick+=dt;this.catchTick(dt)
  this.nearest=null
  const t=this.tick,fw=cos(w.a),fy=sin(w.a),old=this.old,walk=old?hypot(old[0]-x,old[1]-y)/max(dt,.012):0
  if(wet&&walk>.314&&t>=(this.foot||0)){
   this.foot=t+.284;this.splash(x,y,.68)
  }
  this.old=[x,y]
  let best=1e6
  const lure=wet&&walk<1.1
  for(let i=0;i<this.fish.length;i++){
   const f=this.fish[i],o=f.o,[dx,dy]=[o.x-x,o.y-y],d=hypot(dx,dy)
   if(this.scoop?.f===f&&!this.scoop.free)continue
   f.away=max(0,f.away-dt)
   const same=f.which===which&&wet,fx=f.seed+t*.369,back=hypot(o.x-f.x,o.y-f.y)
   let toX=f.x+cos(fx*.854)*.813,toY=f.y+sin(fx)*.78,speed=.22+.072*sin(fx)
   if(same&&f.away>0&&d<2.46){
    toX=o.x+dx+.21*sin(f.seed)
    toY=o.y+dy+.21*cos(f.seed);speed=.44+f.away*.884
   }else if(same&&d<.76&&walk>2.93){
    f.away=.724
   }else if(same&&lure&&d<6.42&&i%4!==1){
    const r=.49+.328*sin(f.seed*3.42)
    toX=x+.71*fw+r*cos(f.seed+t*.86)
    toY=y+.71*fy+r*sin(f.seed+t*.86)
    speed=d>1.324?.86:.341
   }else if(back>1.782)speed=.546
   const tx=toX-o.x,ty=toY-o.y
   let turn=atan2(ty,tx)
   const margin=edge(o.x,o.y,f.which)
   if(margin<.622){
    // 向内转，候选点再做一次水面判定，尖角处也不会钻进铺装。
    const nx=edge(o.x+.065,o.y,f.which)-margin,ny=edge(o.x,o.y+.065,f.which)-margin
    if(nx*cos(o.a)+ny*sin(o.a)<.012)turn=atan2(ny,nx)+.47*sin(f.seed)
    speed=min(speed,.454)
   }
   o.a+=cap(rot(turn-o.a),-dt*3.58,dt*3.58)
   f.s+=(speed-f.s)*min(1,dt*5.42)
   const step=dt*f.s,xx=o.x+step*cos(o.a),yy=o.y+step*sin(o.a)
   if(margin>.462||edge(xx,yy,f.which)>.333){o.x=xx;o.y=yy}
   o.z=f.z+.027*sin(fx*4.3)
   if(!this.scoop&&same&&d<1.237&&!w.hop&&z<=-.725){
    const front=(dx*fw+dy*fy)/max(.001,d)
    const score=abs(d-.624)-.421*front
    if(d>.091&&front>.126&&score<best){
     const angle=w.a+cap(rot(atan2(dy,dx)-w.a),-1.13,1.13)
     if(edge(x+.742*cos(angle),y+.742*sin(angle),which)>.39){this.nearest=f;best=score}
    }
   }
  }
 }
 // 鱼、倒影、水花和皮肤使用同一进度。鱼游进掌心时才记一次，放手后按抛物线入水。
 startCatch(f){
  const w=this.w,[x,y,z]=w.p,cast=this.cast
  const toward=f?atan2(f.o.y-y,f.o.x-x):w.a
  const yaw=w.a+cap(rot(toward-w.a),-1.13,1.13)
  const dir=f&&sin(f.o.a-yaw)<0?-1:1
  const face=Number.isFinite(cast.face)?cast.face:w.a
  const len=f?2.054:1.248
  this.scoop={f,t:0,len,x,y,z,yaw,dir,face,view:w.a,side:rot(w.a-yaw)<-.04?-1:1,
   from:f&&[f.o.x,f.o.y,f.o.z,f.o.a],caught:false,free:false}
  this.cool=len
  this.caught=null
  this.nearest=null
  cast.gesture(f?'scoop':'miss')
 }
 cancelCatch(){
  const h=this.scoop
  if(!h)return
  if(h.f&&!h.free){
   const f=h.f,o=f.o
   if(edge(o.x,o.y,f.which)<.329){o.x=h.from[0];o.y=h.from[1]}
   o.z=f.z;f.away=1.15
  }
  if(['scoop','miss'].includes(this.cast.act))this.cast.act=''
  this.detail(null)
  this.scoop=null;this.caught=null;this.cool=0
 }
 palms(h,t,live){
  const cast=this.cast,frog=[4,5,7].includes(cast.id),path=scope.JLFishHands?.[frog?'frog':'student']
  let radius=frog?.63:.546,z=.5,side=0
  const height=frog?.873:.906*(cast.card?.height||177)/177
  if(live&&(cast.shown||cast.handsOnly)&&cast.pose?.clip==='scoop'&&cast.position){
   // 骨骼 12 和 15 的腕关节。绑定态局部掌心沿 -sY 和 -Z，取两只手捧住鱼的位置。
   const m=cast.pose.bones,v=cast.pose.prev
   const joint=(i,s,k)=>v[i*7+k]-m[i*12+k*4+1]*s*.034-m[i*12+k*4+2]*.116
   const mid=k=>.5*(joint(12,-1,k)+joint(15,1,k))*cast.scale
   radius=mid(0);side=mid(1);z=mid(2)+cast.position[2]-h.z
  }else if(path){
   const a=cap(t,0,.99999)*(path.length-1),i=Math.floor(a),u=a-i
   radius=height*lerp(path[i][0],path[i+1][0],u)*.001
   z=.002+height*lerp(path[i][1],path[i+1][1],u)*.001
  }else{
   const q=rise(.35,.58,t)*(1-rise(.672,.85,t))
   z=height*(.549+.665*q)
  }
  const a=h.yaw,wig=sin(t*53.18+h.f.seed)
  z+=.025+.018*(h.f.o.sx||1)+.0047*wig
  return [h.x+cos(a)*radius-sin(a)*side,h.y+sin(a)*radius+cos(a)*side,h.z+z,a+h.dir*PI*.5+(h.side||1)*.79*rise(.329,.517,t)+.114*wig]
 }
 grasp(h){
  if(h.caught)return
  h.caught=true
  const f=this.caught=h.f
  this.splash(f.o.x,f.o.y,.777);this.plop(true)
  this.count++;this.gold|=1<<f.kind
  for(const g of this.fish)if(g!==f&&hypot(g.o.x-f.o.x,g.o.y-f.o.y)<1.52)g.away=1.357
  const note=this.gold===7&&!this.all?'三种集齐了！池主给你发了摸鱼证。':
   ['鱼说「你也在摸鱼？」','手一滑，它又回去了。','它记住了你的样子。','鱼申请再来一次。'][(this.count-1)%4]
  if(this.gold===7)this.all=true
  this.persist?.(this.count,this.gold)
  h.receipt=names[f.kind]+'　·　第 '+this.count+' 尾　'+note
 }
 // 计算到掌心和放生后的路线；第三人称完成蒙皮后再以本帧实测的双手中心补一次定位。
 placeFish(h,live=false){
  const {f,t,from,yaw:a}=h,o=f.o
  if(h.free)return
  const touch=.332,release=.751,water=.948
  if(t<touch){
   const b=this.palms(h,touch,false),u=rise(.016,touch,t)
   o.x=lerp(from[0],b[0],u)
   o.y=lerp(from[1],b[1],u)
   o.a=from[3]+rot(b[3]-from[3])*u
   o.z=lerp(from[2],min(koiLevel-.024,b[2]),u)
   return
  }
  if(t<=release){
   const b=this.palms(h,t,live)
   ;[o.x,o.y,o.z,o.a]=b
   if(!live)this.grasp(h)
   return
  }
  this.grasp(h)
  if(!h.out){
   const p=this.palms(h,release,false)
   let dx=.285*cos(a)-h.dir*.39*sin(a),dy=.285*sin(a)+h.dir*.39*cos(a)
   for(let j=0;j<7&&edge(p[0]+dx,p[1]+dy,f.which)<.398;j++){dx*=.62;dy*=.62}
   h.out={p,dx,dy}
  }
  const {p,dx,dy}=h.out,u=cap((t-release)/(water-release),0,1)
  o.x=p[0]+u*dx;o.y=p[1]+u*dy
  o.a=p[3]-.714*h.dir*u+.115*sin(9*u)
  o.z=lerp(p[2],f.z,u)+4.905*((water-release)*h.len)**2*u*(1-u)
  if(!h.splashed&&o.z<koiLevel-.001){
   h.splashed=true
   this.tell(h.receipt,1720)
   this.splash(o.x,o.y,1.034);this.plop()
  }
  if(u>=1){
   f.away=1.68;h.free=true
   if(edge(o.x,o.y,f.which)<.33){o.x=from[0];o.y=from[1]}
  }
 }
 catchTick(dt){
  const h=this.scoop
  if(!h)return
  const [x,y,z]=this.w.p
  if(!this.wet||this.w.hop||hypot(x-h.x,y-h.y,z-h.z)>.094){this.cancelCatch();return}
  h.t=min(1,h.t+dt/h.len)
  this.cool=h.len*(1-h.t)
  if(h.f)this.placeFish(h)
  else if(h.t>.307&&!h.miss){
   h.miss=true;this.splash(x+.521*cos(h.yaw),y+.521*sin(h.yaw),.628)
   this.plop();this.tell('摸了个空。站一会儿，鱼会游过来。',1310)
  }
  if(h.t>=1)this.cancelCatch()
 }
 pin(){
  const h=this.scoop
  this.detail(h?.f&&!h.free&&h.t>=.082&&h.t<.948?h.f.o:null)
  if(h?.f&&h.t>=.332&&h.t<=.751&&(this.cast.shown||this.cast.handsOnly))this.placeFish(h,true)
 }
 approach(dt,manual=false){
  const a=this.wade,w=this.w
  if(!a)return false
  const [x,y,z]=w.p
  if(manual||w.fly||w.pose>=0||w.hop||!this.active||z<-.82||hypot(x-a.x,y-a.y)>3.15||a.t>1.68){
   this.wade=null
   return false
  }
  w.step(a.dx,a.dy,0,dt);a.t+=dt
  if(hypot(x-w.p[0],y-w.p[1])<.1*dt){
   this.wade=null;this.tell('这里有护栏，沿岸边走到低处再下水。',2071)
  }
  return true
 }
 use(){
  if(!this.near)return false
  const w=this.w,[x,y]=w.p
  if(!this.wet||w.p[2]>-.725){
   let best
   for(const f of this.fish){
    if(f.which!==this.pool)continue
    const dx=f.o.x-x,dy=f.o.y-y,h=hypot(dx,dy)
    if(!best||best.h>h)best={dx,dy,h}
   }
   if(best){
    w.a=atan2(best.dy,best.dx)
    w.pitch=-.458
    this.wade={x,y,t:0,dx:2.04*cos(w.a),dy:2.04*sin(w.a)}
   }
   return true
  }
  if(this.cool>0||this.scoop)return true
  this.startCatch(this.nearest)
  return true
 }
}
Shoal.edge=edge;Shoal.grade=grade;Shoal.configure=configure;Shoal.bank=bank
scope.JLShoal=Shoal
})(typeof window==='undefined'?globalThis:window)


;
/* 学子湖 · 追羽。原创几何与局部动作，非动物分布考证。
 * 在 peers.js 的 Cast 中传入 {mesh,texture,dispose}。不占世界动作号，不改变岸线。
 * 角色坐标 +X 为前，+Y 为左，+Z 为上。位移与摆动在蒙皮里计算，水纹独立留在水面。
 */
(function(scope){
'use strict'
const {sin,cos,atan2,hypot,exp,min,max,abs,PI}=Math,TAU=2*PI
const clamp=(x,l,h)=>min(h,max(l,x)),wrap=a=>atan2(sin(a),cos(a))
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const fade=(a,b,t)=>a+(b-a)*t
// 取自当前模型屏障和不透明湖面两端点。u 沿岸，v 正方向进湖。
const A=.61265265,C=cos(A),S=sin(A),X=280.689059,Y=.552111,Z=-.32
const world=(u,v,z)=>[X+C*u-S*v,Y+S*u+C*v,z]
const spawn=Object.freeze({id:'waterfowl',name:'学子湖 · 鸭子和大鹅',
 p:Object.freeze(world(0,-1.55,.025)),a:A+PI/2+.18,pitch:-.477})
const rgb=(c,k=1)=>[((c>>16)&255)*k/255,((c>>8)&255)*k/255,(c&255)*k/255]
const norm=(x,y,z)=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]}
const mix=(a,b,t)=>a.map((x,i)=>fade(x,b[i],t))
// JLA1 的六段属性，按属性连续存放；没有外部纹理和动画包。
function build(goose){
 const pos=[],normal=[],tint=[],joints=[],uv=[],delta=[],idx=[]
 const headX=goose?.286:.211,headZ=goose?.57:.288
 function point(p,n,col,j,tag=18,blink=0){
  const i=pos.length/3
  pos.push(...p);normal.push(...n);tint.push(...col,tag/255)
  if(typeof j==='number')joints.push(j,j,0,blink?2:0)
  else joints.push(j[0],j[1],j[2],0)
  uv.push(.5,.5);delta.push(0,0,blink,0)
  return i
 }
 function strip(a,b,N){
  for(let i=0;i<N;i++){
   const j=(i+1)%N
   idx.push(a+i,a+j,b+j,a+i,b+j,b+i)
  }
 }
 // 沿胸、背、颈的中心线铺不等宽截面。每圈用两条切向量重建平滑法线。
 function loft(rows,N,coat,joint){
  const rings=rows.map(([x,z,w,r],k)=>{
   const a=rows[max(k-1,0)],b=rows[min(rows.length-1,k+1)]
   const [dx,,dz]=norm(b[0]-a[0],0,b[1]-a[1])
   return Array.from({length:N},(_,i)=>{
    const t=i*TAU/N
    return [x-dz*r*sin(t),w*cos(t),z+dx*r*sin(t)]
   })
  })
  for(let k=0;k<rows.length;k++){
   const r=rings[k],base=pos.length/3
   for(let i=0;i<N;i++){
    const n1=r[(i+1)%N],n0=r[(i+N-1)%N],p1=rings[min(k+1,rows.length-1)][i],p0=rings[max(0,k-1)][i]
    const a=n1[0]-n0[0],b=n1[1]-n0[1],c=n1[2]-n0[2],x=p1[0]-p0[0],y=p1[1]-p0[1],z=p1[2]-p0[2]
    point(r[i],norm(b*z-c*y,c*x-a*z,a*y-b*x),coat(k,i*TAU/N),joint(k),goose?18:15)
   }
   if(k)strip(base-N,base,N)
  }
  // 收口面与侧面法线分开，避免颈根和上喙底面顺着侧壁反向着色。
  for(const k of [0,rows.length-1]){
   const u=rows[k],o=rows[k? k-1:1],n=norm(u[0]-o[0],0,u[1]-o[1])
   const b=pos.length/3
   for(let i=0;i<N;i++)point(rings[k][i],n,coat(k,i*TAU/N),joint(k),goose?18:15)
   for(let i=1;i<N-1;i++)idx.push(b,b+i+(k?0:1),b+i+(k?1:0))
  }
 }
 // 椭球沿局部 X 收口，pitch 抬头，yaw 平转；眨眼时只压低眼部。
 function oval(px,py,pz,rx,ry,rz,color,j,ay=0,az=0,N=8,L=5,tag=18,eye=false){
  const ca=cos(ay),sa=sin(ay),cb=cos(az),sb=sin(az)
  const rot=(x,y,z)=>[(ca*x-sa*z)*cb-sb*y,(ca*x-sa*z)*sb+cb*y,sa*x+ca*z]
  function v(x,y,z){
   const [u,w,h]=rot(rx*x,ry*y,rz*z)
   return point([px+u,py+w,pz+h],rot(...norm(x/rx,y/ry,z/rz)),rgb(color,.958+.042*z),j,tag,eye?-.89*(h+pz-headZ-.013):0)
  }
  const l=v(-1,0,0),r=v(1,0,0),base=pos.length/3
  for(let k=1;k<L;k++){
   const a=PI*k/L,t=sin(a),b=pos.length/3
   for(let i=0;i<N;i++)v(-cos(a),t*cos(i*TAU/N),t*sin(i*TAU/N))
   if(k>1)strip(b-N,b,N)
  }
  const end=pos.length/3-N
  for(let i=0;i<N;i++){
   const next=(i+1)%N
   idx.push(l,base+next,base+i,r,end+i,end+next)
  }
 }
 const cream=rgb(0xfffae7),pearl=rgb(0xe7eced),flax=rgb(0xc39767),ink=rgb(0x493631)
 loft([[-.307,.117,.012,.017],[-.26,.091,.083,.057],[-.185,.067,.135,.096],
  [-.05,.055,.165,.122],[.087,.058,.159,.133],[.174,.068,.134,.126],
  [.232,.087,.095,.095],[.258,.096,.014,.018]],14,
  (k,t)=>goose?mix(pearl,cream,.5+.45*sin(t)):mix(k<2?ink:flax,k<5?ink:rgb(0x865037),.53+.47*sin(t)),()=>0)
 // 鸭颈短而粗，鹅颈随胸前移，颈根、颈弯与头分别混合。
 const neck=goose?[[.111,.099,.105,.093],[.179,.179,.083,.079],[.202,.259,.062,.058],
  [.185,.337,.049,.049],[.182,.418,.045,.044],[.204,.489,.048,.048],[.243,.537,.062,.067],[.281,.555,.047,.045]]:
  [[.111,.086,.095,.089],[.145,.165,.081,.085],[.157,.226,.063,.065],[.194,.275,.059,.048]]
 loft(neck,10,(k,t)=>goose?mix(pearl,cream,.43+.33*sin(t)):mix(flax,ink,.13+.08*k+.18*sin(t)),
  k=>{const f=k/(neck.length-1);return f<.5?[0,1,2*f]:[1,2,f*2-1]})
 const hx=headX,hz=headZ
 oval(hx,0,hz,.097,.081,.087,goose?0xfffcef:0xd3aa72,2,0,0,14,9)
 if(goose)oval(hx+.074,0,hz+.024,.036,.037,.039,0xf38b2f,2,.12,0,9,5)
 else oval(hx-.017,0,hz+.051,.087,.065,.043,0x50392b,2,-.11,0,11,6)
 const bill=goose?0xf68b32:0x493832
 loft([[hx+.059,hz-.014,.036,.034],[hx+.097,hz-.017,.041,.024],
  [hx+.137,hz-.021,.039,.015],[hx+.166,hz-.023,.031,.011],[hx+.177,hz-.024,.013,.006]],
  10,(k,t)=>rgb(!goose&&k>=3?0xf6bd43:bill,.936+.064*sin(t)),()=>2)
 oval(hx+.117,0,hz-.04,.058,.036,.009,goose?0xbf4f26:0x9f6d39,5,-.02,0,8,4)
 for(const d of [-1,1]){
  if(!goose){
   oval(hx-.003,d*.071,hz+.009,.081,.010,.014,0x392821,2,-.083,0,9,4)
   oval(hx-.004,d*.069,hz+.028,.069,.009,.007,0xffdeb0,2,-.066,0,8,4)
   oval(hx+.008,d*.068,hz-.029,.058,.011,.015,0xf1cd92,2,-.04,0,8,4)
  }
  oval(hx+.026,d*.076,hz+.013,.016,.008,.016,goose?0xd98c46:0xc9a16b,2,0,0,9,5,18,true)
  oval(hx+.027,d*.081,hz+.013,.012,.007,.013,0x170f0d,2,0,0,10,6,19,true)
  oval(hx+.031,d*.087,hz+.018,.0037,.0022,.0037,0xfffbed,2,0,0,6,4,18,true)
  oval(hx+.11,d*.035,hz-.011,.010,.004,.0045,goose?0x964121:0x211a18,2,0,0,6,4)
  const j=d>0?3:4
  // 翼根包在躯干内，后端分出三片飞羽。鸭翼有青蓝翼镜和两条浅色边。
  oval(-.059,d*.123,.111,.188,.055,.083,goose?0xf9f6e9:0x7c563d,j,-.123,d*.08,12,7)
  for(let i=0;i<3;i++){
   oval(-.186+i*.032,d*(.126+.009*i),.134-i*.021,.138-.008*i,.029,.029,
    goose?[0xd4dce1,0xe5e8e8,0xfaf8ee][i]:[0x382d2a,0x483229,0x694838][i],
    j,-.16+i*.014,d*.206,8,4)
  }
  if(!goose){
   oval(-.105,d*.166,.115,.101,.013,.030,0xf6deb2,j,-.16,d*.113,10,5)
   oval(-.11,d*.174,.118,.085,.009,.021,0x1a737e,j,-.16,d*.113,10,5,17)
   for(let i=0;i<3;i++)oval(.032-i*.038,d*(.165+.003*i),.114+.011*i,.025,.009,.008,0xc69b67,j,.32,0,6,3)
  }else{
   for(let i=0;i<3;i++)oval(-.073+i*.045,d*.168,.137-i*.01,.036,.012,.017,0xfffdf3,j,-.23,0,7,4)
  }
 }
 for(let i=-1;i<=1;i++)oval(-.273,i*.04,.139,.105,.034,.027,goose?0xebece7:0x42302e,6,-.28,-i*.237,8,4)
 // 上岸时用独立的左右腿和蹼。局部原点在踝关节，蹼底低 20 mm。
 if(goose){
  for(let side=0;side<2;side++){
   const shank=9+2*side,foot=shank+1
   oval(0,0,.104,.0145,.0145,.116,0xe37a2b,shank,0,0,8,5)
   oval(0,0,.003,.021,.017,.017,0xec852e,foot,0,0,8,4)
   loft([[-.021,-.008,.011,.008],[.009,-.008,.022,.012],
    [.068,-.012,.049,.008],[.096,-.014,.055,.006],[.109,-.015,.042,.004]],
    8,(i,t)=>rgb(i<2?0xe07321:0xf59631,.95+.05*sin(t)),()=>foot)
   for(const j of [-1,0,1])oval(.056,j*.021,-.008,.062,.005,.006,0xffad44,foot,-.066,.39*j,6,3)
  }
 }
 // 六小滴用同一个角色缓冲，不另开粒子绘制批次。
 for(let j=0;j<6;j++)oval(0,0,0,.009,.009,.016,j%2?0xc4ebe6:0xeafffb,13+j,0,0,5,3)
 // 两组开口弧构成尾流，另有短的胸前弧。水纹骨不随鸟的升沉俯仰变换。
 function ripple(j,r,l,mid,span,width,z,shade){
  const start=pos.length/3
  for(let i=0;i<=12;i++){
   const t=i/12,a=mid+(t-.5)*span,w=width*(.08+.92*sin(PI*t))
   for(let b of [-1,1])point([(l+b*w)*cos(a)-.07,(r+b*w)*sin(a),z],[0,0,1],rgb(shade,.88+.12*sin(PI*t)),j)
   if(i>0){
    let n=start+2*i
    idx.push(n-2,n-1,n+1,n-2,n+1,n)
   }
  }
 }
 for(const d of [-1,1]){
  ripple(7,.222,.431,d*1.995,1.745,.009,.009,0x94c7c3)
  ripple(8,.291,.594,d*2.182,1.186,.006,.006,0x669fa2)
 }
 ripple(7,.193,.331,0,1.61,.006,.008,0xd4eee0)
 const count=pos.length/3,bin=new ArrayBuffer(16+80*count+idx.length*4)
 new Uint32Array(bin,0,4).set([0x31414c4a,count,idx.length,0])
 const dst=new Float32Array(bin,16,count*20)
 let k=0
 for(const x of [pos,normal,tint,joints,uv,delta]){dst.set(x,k);k+=x.length}
 new Uint32Array(bin,16+count*80).set(idx)
 return bin
}
// 与 Cast.paint 共用行主序 3×4 骨矩阵，绕局部支点转，再乘上级姿态。
function bone(b,id,parent,x,y,z,roll,pitch,yaw,bob=0){
 const s=sin(roll),c=cos(roll),v=sin(pitch),w=cos(pitch),h=sin(yaw),q=cos(yaw)
 const aa=q*w,ab=-q*v*s-h*c,ac=-q*v*c+h*s
 const ba=h*w,bb=-h*v*s+q*c,bc=-h*v*c-q*s
 const ca=v,cb=w*s,cc=w*c
 for(let l=0;l<3;l++){
  const out=id*12+l*4,p=parent*12+l*4
  const i=parent<0?+(l===0):b[p],j=parent<0?+(l===1):b[p+1],k=parent<0?+(l===2):b[p+2]
  b[out]=i*aa+j*ba+k*ca
  b[out+1]=i*ab+j*bb+k*cb
  b[out+2]=i*ac+j*bc+k*cc
  b[out+3]=(parent<0?0:b[p+3])+(i-b[out])*x+(j-b[out+1])*y+(k-b[out+2])*z+k*bob
 }
}
const GROUND=.025,STEP=.235,LOW=.245,RISE=GROUND-Z+LOW*1.225
function feet(f,b){
 const legMix=ease(f.height/.43),contact=f.gait
 for(let k=0;k<2;k++){
  // 同一只脚每移动两步落地一次。落地的半周期沿局部 X 等速后移，抵消躯干前进。
  const j=9+2*k,d=k?1:-1,phase=(f.travel/(2*STEP)+.5*k)%1
  const swing=max(0,phase*2-1),lift=sin(PI*swing)*contact
  const stride=phase<.5?.5-2*phase:ease(swing)-.5
  const px=-.029+STEP*stride*contact/f.size,py=d*.069
  const pz=-LOW+.02+lift*.066
  const i=(j+1)*12
  bone(b,j+1,-1,0,0,0,0,.14*sin(2*PI*swing)*contact,d*.15)
  b[i+3]=fade(-.064,px,legMix);b[i+7]=py;b[i+11]=fade(-.147,pz,legMix)
  // 上端跟随躯干，踝点与蹼独立解算。长度变化随俯身、摇摆、抬脚连续吸收。
  const n=j*12
  b[n]=1;b[n+5]=1
  for(let r=0;r<12;r+=4){
   const base=b[i+r+3],hip=b[r+3]-.034*b[r]+py*b[r+1]+.004*b[r+2]
   b[n+r+2]=(hip-base)/.21;b[n+r+3]=base
  }
 }
}
function spray(f,t){
 const b=f.pose.bones
 for(let k=0;k<6;k++){
  const i=12*(13+k),p=(t*3.21+.367*k+f.seed)%1
  const power=f.goose?f.spray:f.pulse
  const volume=power*sin(PI*p),on=volume>.035
  const d=(k%2?1:-1)
  b[i]=b[i+5]=b[i+10]=on?volume:.001
  b[i+3]=on?.07-.41*p-.045*(k%3):0
  b[i+7]=on?d*(.137+(.23+.055*(k%3))*p):0
  b[i+11]=-f.height/f.size+(on?.009+power*(.47+.155*(k%3))*4*p*(1-p)*.32:-.11)
 }
}
function animate(f,t){
 const b=f.pose.bones,goose=f.goose,u=t+f.seed
 const run=f.pulse,turn=f.turn
 const splash=run*(.5-.5*cos(u*(goose?15:23)))
 const sweep=.063*sin(3.2*u),speed=min(1,f.speed/1.4)
 const grounded=f.gait,step=PI*f.travel/STEP
 const sway=grounded*sin(step),bounce=grounded*(1-cos(2*step))
 const peck=ease((sin(u*1.19)-.79)/.21)*(1-run)*(1-f.land)
 const blink=ease((cos(1.89*u)-.978)/.022)
 bone(b,0,-1,0,0,0,.036*sin(4*u)-.093*turn+.158*sway,
   .039*sin(3*u)+.075*run+.042*bounce+f.jump*.16,.058*sway,
   .008*sin(3.6*u)+.011*splash+.013*bounce)
 bone(b,1,0,.133,0,.122,-.088*sway,-.075*sin(3*u)-peck*.41-run*(goose?.4:.21)-.082*bounce,turn*.24)
 bone(b,2,1,goose?.229:.168,0,goose?.468:.225,-.053*sway,sweep+.09*run-.55*peck+.045*bounce,
  .21*sin(2.12*u)+.51*turn+f.look-.055*sway)
 for(const d of [-1,1])bone(b,d>0?3:4,0,.031,d*.081,.142,
  d*(.03+.022*sin(u*2.41)+splash*1.13+f.jump*.59),-.44*splash,-d*(.76*splash+.24*f.jump))
 bone(b,5,2,goose?.356:.281,0,(goose?.57:.288)-.034,0,-(goose?.28:.18)*splash-.245*f.call,0)
 bone(b,6,0,-.203,0,.104,0,.14*sin(5.7*u)+.13*run,.13*sin(6.8*u)-.17*sway)
 const wet=goose?ease((f.v-.1)/1.04):1
 for(const i of [7,8]){
  const a=i*12,cycle=sin(4.3*u+i*2.13)
  b[a]=max(.001,wet*(1+.033*cycle+.18*speed));b[a+3]=wet*(-.054*speed+.009*cycle)
  b[a+5]=max(.001,wet*(1+.069*cycle+.11*speed));b[a+7]=wet*.014*turn;b[a+10]=1
  b[a+11]=-f.height/f.size-(wet<.05?.04:0)
 }
 if(goose)feet(f,b)
 spray(f,t)
 f.face[1]=blink
}
// 各自的慢游椭圆；前排斑鸭靠左，白鹅靠右，第二只鸭在外圈。
const lanes=[[-.63,1.72,.49,.34,.64,1.91,1],[1.345,2.16,.61,.38,-.50,.31,1.225],
 [-1.83,3.28,.73,.43,.53,2.81,.9]]
function bird(i){
 const [u,v,r,s,k,seed,size]=lanes[i]
 return {i,u:u+r*cos(seed),v:v+s*sin(seed),a:atan2(k*s*cos(seed),-k*r*sin(seed)),
  land:0,height:0,call:0,travel:0,gait:0,jump:0,spray:0,shade:[0,0,Z],
  goose:i===1,seed,size,speed:0,pulse:0,look:0,turn:0,pos:[0,0,Z],face:new Float32Array(4),
  pose:{bones:new Float32Array(26*12)},color:[0,i===2?.66:1,i===2?.23:0]}
}
function place(f){
 f.pos[0]=X+C*f.u-S*f.v;f.pos[1]=Y+S*f.u+C*f.v;f.pos[2]=Z+f.height
 f.shade[0]=f.pos[0];f.shade[1]=f.pos[1];f.shade[2]=f.v>0?Z:GROUND
}
function valid(w){
 return !w.fly&&w.pose<0&&abs((w.hop?.from?.[2]??w.p[2])-.025)<.19
}
// 源场景这段岸的树干在 u=-5.43 和 4.30，路灯在 v=-7.27。
// 跳跃落点取矮植被间隙；只有鹅跨过岸线，不操作 Walk 的碰撞或玩家位置。
const gaps=[-2.081,-.668,.745,2.158]
// 铺地网格路沿的湖侧边从 (-3.291,-4.143) 到 (9.292,-1.542)，
// 高 0.101，未列入 Walk 碰撞。给前伸的脚蹼多留约 0.41 m。
const grassLimit=u=>-3.05+.2067*u
function gate(f,u,v){
 let best=Infinity,pick=.745
 for(const x of gaps){
  const d=hypot(x-u,-.8-v)
  const score=.58*abs(x-f.u)+abs(d-1.82)+max(0,1.21-d)*6
  if(score<best){best=score;pick=x}
 }
 return pick
}
// 转身前一次性比较四处下水口及左右弧线。既看落点，也看途中和跳水段的净距。
// 仅改变鹅的路径，玩家可自由穿过，不拦截 Walk。
function home(f,e,u,v){
 let best=Infinity
 for(const x of gaps){
  const du=x-f.u,dv=-.8-f.v,d=hypot(du,dv)
  const bend=min(.89,.36+.21*d)/max(.05,d)
  for(let side=-1;side<=1;side+=2){
   const bu=clamp((f.u+x)*.5-side*dv*bend,-3.08,2.94)
   const bv=clamp((f.v-.8)*.5+side*du*bend,grassLimit(bu),-.79)
   let clear=hypot(x-u,max(0,-.8-v))
   for(let i=1;i<=16;i++){
    const q=i/16,r=1-q
    clear=min(clear,hypot(r*r*f.u+2*q*r*bu+q*q*x-u,r*r*f.v+2*q*r*bv-q*q*.8-v))
   }
   const score=d+max(0,1.74-d)*2.8+max(0,1.04-clear)*28+.09*bv
   if(score<best){
    best=score;e.gate=x;e.bu=bu;e.bv=bv
    e.duration=max(1.6,d/.89+.43)
   }
  }
 }
}
function begin(f,e,stage){
 e.stage=stage;e.age=0;e.u0=f.u;e.v0=f.v;e.a0=f.a
}
function turnTo(f,angle,dt,rate){
 const spin=clamp(wrap(angle-f.a)*9,-rate,rate)
 f.a=wrap(f.a+spin*dt)
 f.turn=fade(f.turn,spin/rate,1-exp(-dt*8))
}
function chase(f,e,dt,u,v){
 e.age+=dt
 const a=e.age,fromU=f.u,fromV=f.v
 let walk=0,look=0
 f.jump=0;f.spray=0
 switch(e.stage){
  case 'approach':{
   // 回头、加速，先游到一处净空足够的水边。
   const t=clamp((a-.2)/e.approach,0,1),q=t*t*(2-t)
   const aim=atan2(.83-e.v0,e.gate-e.u0)
   f.u=fade(e.u0,e.gate,q);f.v=fade(e.v0,.83,q)
   look=clamp(wrap(atan2(v-f.v,u-f.u)-e.a0),-1.12,1.12)*ease(a/.14)*(1-ease((a-.25)/.41))
   turnTo(f,aim+wrap(-PI/2-aim)*ease((t-.55)/.39),dt,6)
   f.pulse=.72*ease(a/.22);f.spray=.58*ease(a/.31)
   if(t===1)begin(f,e,'up')
   break
  }
  case 'up':
  case 'down':{
   const up=e.stage==='up',t=min(1,a/(up?.73:.78)),q=up?t:1-t
   // 水面为 -0.32，岸地为 +0.025。腾越时收脚，越过石边后才着地。
   f.v=.83-1.63*q;f.u=e.gate
   f.jump=sin(PI*q)
   f.land=ease(q/.76)
   f.height=RISE*f.land+.261*4*q*(1-q)
   f.pulse=.48+.50*f.jump
   f.spray=up?.72*(1-ease(t/.21)):ease((t-.79)/.21)
   turnTo(f,up?-PI/2:PI/2,dt,6)
   if(t===1){
    f.speed=0;f.gait=0;f.travel=0
    begin(f,e,up?'pursuit':'splash')
   }
   break
  }
  case 'pursuit':{
   // 只追一小段。离得近时先刹住，玩家横移时顺势跟随，避免主动贴身。
   const dx=u-f.u,dy=v-f.v,d=hypot(dx,dy),angle=atan2(dy,dx)
   turnTo(f,angle,dt,5.6)
   const pace=min(2.08,max(0,(d-1.04)*3.7))*max(0,cos(angle-f.a))
   f.speed=fade(f.speed,pace,1-exp(-dt*10))
   let x=f.u+dt*cos(f.a)*f.speed,y=f.v+dt*sin(f.a)*f.speed
   if(d<.91&&d>.001){
    const n=min(1.55,6*(.91-d))*dt/d
    x-=dx*n;y-=dy*n
   }
   f.u=clamp(x,-3.14,3.0)
   const edge=grassLimit(f.u),curb=y<edge
   f.v=clamp(y,edge,-.72)
   walk=hypot(f.u-fromU,f.v-fromV)
   const lost=a>.78&&d>6.6,remain=lost?0:4.45-e.ran
   if(walk>remain){
    f.u=fade(fromU,f.u,remain/walk);f.v=fade(fromV,f.v,remain/walk)
    walk=remain
   }
   e.ran+=walk
   f.pulse=.48+.28*sin(a*6.1)
   look=.21*sin(a*10)
   if(a>=2.68||e.ran>=4.45-1e-6||lost||curb){
    f.speed=0
    home(f,e,u,v)
    begin(f,e,'giveUp')
   }
   break
  }
  case 'giveUp':{
   // 追不上时歪头看一眼，再转身。
   f.pulse=.47*(1-ease(a/.42))
   look=.55*sin(11*a)*(1-ease(a/.68))
   const aim=atan2(e.bv-f.v,e.bu-f.u)
   f.a=wrap(e.a0+wrap(aim-e.a0)*ease((a-.19)/.61))
   f.turn=sin(a*PI/.8)*.41
   if(a>=.8)begin(f,e,'waddle')
   break
  }
  case 'waddle':{
   const t=min(1,a/e.duration),q=.58*t+.42*ease(t),r=1-q
   f.u=r*r*e.u0+2*q*r*e.bu+q*q*e.gate
   f.v=r*r*e.v0+2*q*r*e.bv-q*q*.8
   walk=hypot(f.u-fromU,f.v-fromV)
   const aim=atan2(r*(e.bv-e.v0)+q*(-.8-e.bv),r*(e.bu-e.u0)+q*(e.gate-e.bu))
   turnTo(f,aim+wrap(PI/2-aim)*ease((t-.76)/.24),dt,5.5)
   look=.09*sin(a*6)
   f.pulse=.05
   if(t===1)begin(f,e,'down')
   break
  }
  case 'splash':{
   const t=min(1,a/.86)
   f.v=.83+.94*(1-(1-t)*(1-t))
   f.pulse=1-ease(t);f.spray=1-ease(t);f.speed=1-t
   turnTo(f,PI/2,dt,4)
   if(t===1)return true
   break
  }
 }
 f.travel+=walk
 if(e.stage!=='pursuit')f.speed=hypot(f.u-fromU,f.v-fromV)/dt
 f.gait=fade(f.gait,min(1,walk/dt*1.83),1-exp(-dt*12))
 f.look=fade(f.look,look,1-exp(-dt*12))
 return false
}
// 只合成实际用到的短音，单声道 24 kHz。片段共用主线 JLSound 的上下文和音量。
// 鹅叫由一股带沙音的气流激励三个共振峰，短音收得快，长音末尾下滑。
const RATE=24000
function fowlClip(c,key){
 const honk=key==='long'||key==='short',big=key==='plunge',high=key==='short',soft=key==='skim'
 const len=honk?(high?.227:.338):(big?.79:soft?.283:.232)
 const b=c.createBuffer(1,Math.round(len*RATE),RATE),x=b.getChannelData(0)
 let seed=high?719371:big?31613:honk?8491:soft?12871:642201
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const noise=()=>2*rand()-1
 if(honk){
  function formant(hz,bw){
   const r=exp(-PI*bw/RATE),k=2*r*cos(TAU*hz/RATE)
   let a=0,z=0
   return v=>{const y=(1-r)*v+k*a-r*r*z;z=a;a=y;return y}
  }
  const body=formant(high?845:710,235),nose=formant(high?1520:1320,300),air=formant(2510,620)
  let phase=0,offset=0,flutter=0,prev=0,low=0
  for(let i=0;i<x.length;i++){
   const t=i/RATE,q=t/len,swell=ease(q/.185),tail=ease((q-.38)/.5)
   flutter=.955*flutter+.045*noise()
   const hz=(high?284:241)+(high?166:143)*swell-(high?136:166)*tail+
    12*sin(51*t)+7*sin(127*t)+62*flutter+9*sin(376*t)
   phase+=TAU*hz/RATE;offset+=TAU*(hz*.497+5.7*sin(t*29)+41*flutter)/RATE
   const a=sin(phase+.264*sin(offset)),rasp=.152+.143*(1-swell+tail)
   const reed=Math.tanh(3.4*a+.56+rasp*noise())*(1+.28*sin(offset))+.216*sin(offset)+.133*noise()
   const jet=reed-prev;prev=reed
   const call=(1.16+.37*tail)*body(jet)+(1.17+.39*swell)*nose(jet)+.66*air(jet)+.096*reed
   low+=.023*(call-low)
   x[i]=(call-low)*ease(t/.023)*(1-ease((q-.59)/.4))*(.69+.21*sin(q*PI)+.13*sin(96*t)+.21*flutter)
  }
 }else{
  // 翅尖拍水是近接的两次短冲击。整只鹅落水带低频水团、较长的碎沫和回落水滴。
  function wash(start,duration,gain,lo,hi,attack){
   const j0=Math.round(start*RATE),n=min(x.length-j0,Math.ceil(duration*RATE))
   const k=1-exp(-TAU*lo/RATE),h=1-exp(-TAU*hi/RATE)
   let l=0,r=0
   for(let j=0;j<n;j++){
    const p=j/n,v=noise()
    l+=k*(v-l);r+=h*(v-r)
    x[j0+j]+=gain*(r-l)*ease(p/attack)*(1-p)*(1-p)
   }
  }
  if(big){
   wash(0,.31,2.8,80,490,.062);wash(.019,.33,1.04,520,3750,.109)
   wash(.058,.56,.61,1100,7200,.153);wash(.189,.55,.68,190,2010,.19)
  }else if(soft){
   wash(0,.131,1.72,136,1150,.092);wash(.023,.21,.56,1380,6870,.183)
   wash(.099,.133,.84,263,2110,.128)
  }else{
   wash(0,.117,1.53,243,1490,.062);wash(.017,.194,.57,1400,6800,.136)
   wash(.065,.117,.94,312,2070,.106)
  }
  for(let j=0;j<(big?143:soft?52:41);j++){
   const q=rand()**1.8,delay=.003+q*len*.92,start=Math.floor(delay*RATE)
   const hz=(big?295:soft?392:486)+(big?3480:3865)*rand()**1.86
   const time=(.018+.046*rand())*(big?1.45:.87),n=min(x.length-start,Math.ceil(time*RATE))
   const level=(.09+.24*rand())*(1-.61*q),chirp=.05+.32*rand()
   let phase=0
   for(let k=0;k<n;k++){
    const p=k/n
    phase+=TAU*hz*(1+chirp*p)/RATE
    x[start+k]+=level*sin(phase)*ease(p/.067)*(1-p)**3
   }
  }
 }
 let energy=0,peak=0
 for(let i=0;i<x.length;i++){
  const v=x[i]*=ease(i/47)*ease((x.length-1-i)/131)
  energy+=v*v;peak=max(peak,abs(v))
 }
 const level=min(.41/max(.001,peak),(honk?.103:big?.097:soft?.069:.074)/Math.sqrt(energy/x.length+1e-10))
 for(let i=0;i<x.length;i++)x[i]*=level
 return b
}
// 取与 engine.camera 相同的右向量。每个短音随声源移动，远处平滑衰减，
// 在 18 m 逻辑裁剪圈前收完尾音。只挂到总音量节点，绝不另开音频上下文。
class FowlSound{
 constructor(host){
  this.host=host;this.live=new Set();this.clips={};this.ctx=null
  this.check=()=>{if(!this.ready())this.stop()}
 }
 ready(){
  const s=this.host.sound
  return s?.g&&!s.silent&&s.ctx?.state==='running'&&!scope.document?.hidden&&s.ctx===this.ctx
 }
 unlock(){
  const s=this.host.sound
  if(!s||s.silent||scope.document?.hidden)return
  if(!s.ctx||s.ctx.state!=='running'){
   try{s.start?.()?.catch?.(()=>{})}catch{}
  }
 }
 watch(on){
  const k=on?'addEventListener':'removeEventListener'
  scope.document?.[k]?.('visibilitychange',this.check)
  this.ctx?.[k]?.('statechange',this.check)
 }
 release(v){
  if(this.live.delete(v)&&!this.live.size)this.watch(false)
  v.src.onended=null
  v.src.disconnect();v.gain.disconnect();v.pan?.disconnect()
 }
 stop(){
  if(!this.live.size)return
  this.watch(false)
  for(const v of this.live){
   const t=this.ctx.currentTime
   try{
    v.gain.gain.setTargetAtTime(0,t,.006)
    v.src.stop(t+.029)
    if(this.ctx.state!=='running'||scope.document?.hidden)this.release(v)
   }catch{this.release(v)}
  }
  this.live.clear()
 }
 clear(){
  this.stop();this.ctx=null;this.failed=null;this.clips={}
 }
 move(v,initial){
  const w=this.host.w,p=v.f.pos,dx=p[0]-w.p[0],dy=p[1]-w.p[1]
  const dz=p[2]+v.z-(w.eyeZ??w.p[2]+1.63)
  const d=hypot(dx,dy,dz)
  const gain=v.level*(1-ease((d-10)/6))/(1+.092*d*d)**.72
  const pan=.78*(dx*sin(w.a)-dy*cos(w.a))/max(1,d)
  const t=this.ctx.currentTime
  if(initial){
   v.gain.gain.value=gain
   if(v.pan)v.pan.pan.value=pan
  }else{
   v.gain.gain.setTargetAtTime(gain,t,.04)
   v.pan?.pan.setTargetAtTime(pan,t,.036)
  }
 }
 emit(f,key,level,speed){
  const s=this.host.sound,c=s?.ctx
  if(!c||this.failed===c||!s.g||s.silent||scope.document?.hidden||c.state!=='running')return
  if(this.ctx!==c){this.clear();this.ctx=c}
  if(this.live.size>=6||hypot(f.pos[0]-this.host.w.p[0],f.pos[1]-this.host.w.p[1])>=16)return
  let v
  try{
   const sample=this.clips[key]??=fowlClip(c,key)
   const src=c.createBufferSource(),gain=c.createGain(),pan=c.createStereoPanner?.()
   v={f,src,gain,pan,level,z:key==='short'||key==='long'?.61:.065}
   src.buffer=sample;src.playbackRate.value=speed
   src.connect(gain)
   if(pan){gain.connect(pan);pan.connect(s.g)}else gain.connect(s.g)
   this.move(v,true)
   src.onended=()=>this.release(v)
   if(!this.live.size)this.watch(true)
   this.live.add(v)
   src.start()
  }catch{
   // 不支持 Web Audio 或设备失效时保留互动，不在同一上下文反复重试。
   if(v)this.release(v)
   this.stop();this.failed=c
  }
 }
 tick(birds,e,t){
  if(this.live.size){
   if(!this.ready())this.stop()
   else for(const v of this.live)this.move(v,false)
  }
  if(!e)return
  // 按实际动画相位触发，低帧率、静音解除时均不补放积压声音。
  for(const f of birds){
   if(!f.goose){
    if(f.pulse<.28){f.beat=null;continue}
    const beat=Math.floor((t+f.seed)*23/TAU+.25)
    if(beat!==f.beat&&(f.lastWet==null||t-f.lastWet>.14)){
     f.lastWet=t
     this.emit(f,(beat+(f.i===2?1:0))%2?'pat':'skim',(.5+.45*f.pulse)*(f.i===2?.86:1),
       (f.i===2?1.13:.94)+.059*sin(beat*1.73))
    }
    f.beat=beat
    continue
   }
   f.call=0
   if(e.stage==='pursuit'){
    const i=e.calls||0
    if(e.age>=(e.nextCall||0)){
     const short=i%2===1
     const rate=(short?1.015:.968)+.048*sin(t*7.6)
     e.calls=i+1;e.nextCall=e.age+(short?.62:.404)
     e.callAt=e.age;e.note=(short?.227:.338)/rate
     this.emit(f,short?'short':'long',short?.79:.96,rate)
    }
    const q=(e.age-e.callAt)/e.note
    f.call=ease(q/.105)*(1-ease((q-.54)/.45))
   }else if(e.stage==='splash'&&!e.dipped){
    e.dipped=true
    this.emit(f,'plunge',1.08,.973+.038*sin(t*4.3))
   }
  }
 }
}
class JLWaterfowl{
 static get spawn(){return spawn}
 constructor(cast,kit){
  this.cast=cast;this.w=cast.w;this.kit=kit;this.group=null;this.models=null
  this.fx=new FowlSound(cast)
  this.enabled=true;this.near=false;this.clock=0;this.play=null;this.fault=false;this.replies=[0,0]
 }
 get active(){
  if(!this.near||!this.enabled||this.fault)return false
  const w=this.w,dx=X-S*2.1-w.p[0],dy=Y+C*2.1-w.p[1]
  return !!this.play||dx*cos(w.a)+dy*sin(w.a)>-1.3
 }
 get busy(){return !!this.play}
 reset(){
  this.fx.stop()
  this.clock=0;this.play=null;this.group=null;this.near=false
 }
 dispose(){
  this.fx.clear()
  if(this.models)for(const m of this.models)this.kit.dispose(this.cast.g,m)
  this.models=null;this.reset()
 }
 update(dt,enabled=true){
  const w=this.w,p=w.p,dx=p[0]-X,dy=p[1]-Y,d2=dx*dx+dy*dy
  if(this.fault||!this.enabled||d2>24*24){
   if(this.models||this.group||this.fx.ctx)this.dispose()
   return
  }
  this.near=!!(enabled&&d2<18*18&&valid(w)&&!this.cast.flock?.site&&!this.cast.drawer)
  if(!this.near){
   if(this.group)this.reset()
   return
  }
  if(!this.group){
   this.group=[bird(0),bird(1),bird(2)]
   for(const f of this.group)place(f)
  }
  if(!(dt>0)){this.fx.check();return}
  const seconds=min(.25,dt),n=Math.ceil(seconds*40)
  for(let i=0;i<n;i++)this.step(seconds/n,dx*C+dy*S,dy*C-dx*S)
  for(const f of this.group)place(f)
  this.fx.tick(this.group,this.play,this.clock)
 }
 step(dt,along,across){
  const ev=this.play,t=this.clock+=dt
  if(ev)ev.elapsed+=dt
  if(ev?.stage==='down'&&!ev.outlet){
   ev.outlet={at:ev.elapsed}
   for(const a of this.group)if(!a.goose&&hypot(a.u-ev.gate,a.v-1.77)<2){
    ev.outlet[a.i]=clamp(ev.gate+(a.u>ev.gate?1.3:-1.3),-3,3)
   }
  }
  let done=false
  for(const f of this.group){
   if(ev&&ev.id===1&&f.goose){done=chase(f,ev,dt,along,across);continue}
   const [x,y,r,s,k,phase]=lanes[f.i],theta=t*k+phase
   const loopX=x+r*cos(theta),loopY=y+s*sin(theta)
   // 前视一小段，使身体顺着轨迹转，不在路径结点跳向。
   let aimX=loopX-.48*k*r*sin(theta),aimY=loopY+.48*k*s*cos(theta)
   let gain=2.1,limit=.74,turn=3.15,pulse=0
   if(ev&&!f.goose){
    // 受惊后另一只迟半拍扑水。斑鸭分别往两侧躲，不追随鹅上岸。
    const a=ev.elapsed-(ev.id===f.i?0:f.i===0?.08:.14)
    if(a>0&&a<3.42){
     const escape=ease(a/.07)*(1-ease((a-1.49)/1.93))
     const d=f.i===2?-1:1
     aimX=fade(aimX,(f.i===2?-2.66:1.19)+d*.31*sin(2.63*a),escape)
     aimY=fade(aimY,f.i===2?4.88:4.18,escape)
     pulse=ease(a/.13)*(1-ease((a-.8)/.75));turn=6.44
     limit=.97+1.02*escape;gain=2.14
    }
    // 跳水前先让靠着落水点的鸭子扑开，远处的仍按原来的节奏慢游。
    if(ev.outlet?.[f.i]!==undefined){
     const t=ev.elapsed-ev.outlet.at
     const flee=ease(t/.13)*(1-ease((t-.76)/1.08))
     aimX=fade(aimX,ev.outlet[f.i],flee)
     aimY=fade(aimY,f.i===2?4.57:3.65,flee)
     pulse=max(pulse,.83*flee)
     turn+=3.63*flee;limit+=1.13*flee
    }
   }
   let du=(aimX-f.u)*gain,dv=(aimY-f.v)*gain
   for(const h of this.group)if(h!==f){
    const u=f.u-h.u,v=f.v-h.v,d=hypot(u,v)
    if(d<1.37){
     const push=3.1*ease((1.37-d)/.62)/max(.001,d)
     du+=u*push;dv+=v*push
    }
   }
   const target=hypot(du,dv)
   const delta=target>.062?wrap(atan2(dv,du)-f.a):0
   const spin=clamp(delta*8.6,-turn,turn)
   f.a=wrap(f.a+spin*dt)
   f.turn=fade(f.turn,spin/turn,1-exp(-dt*7))
   f.look=fade(f.look,0,1-exp(-dt*12));f.pulse=pulse
   const speed=min(limit,target)*max(.04,cos(delta))
   f.speed=fade(f.speed,speed,1-exp(-dt*7.2))
   f.u=clamp(f.u+dt*cos(f.a)*f.speed,-3.12,3.12)
   f.v=clamp(f.v+dt*sin(f.a)*f.speed,1.16,5.12)
  }
  if(ev&&(ev.id===1?done:ev.elapsed>=3.59))this.play=null
 }
 target(){
  const w=this.w
  if(!this.near||!this.enabled||!this.group||this.play||this.fault||w.hop||!valid(w)||this.cast.drawer||this.cast.flock?.site)return null
  const x=w.p[0]-X,y=w.p[1]-Y,u=x*C+y*S,v=y*C-x*S
  if(abs(u)>3.72||v< -2.68||v>-.28)return null
  let best=null,score=Infinity
  for(const f of this.group){
   const dx=f.pos[0]-w.p[0],dy=f.pos[1]-w.p[1],d=hypot(dx,dy)
   if(d>5.48)continue
   const yaw=abs(wrap(atan2(dy,dx)-w.a))
   const vertical=abs(atan2(Z+(f.goose?.42:.21)-w.p[2]-1.63,d)-w.pitch)
   const q=yaw+.18*vertical+.052*d
   if(yaw<.46&&vertical<.64&&q<score){best=f;score=q}
  }
  return best
 }
 prompt(){
  const f=this.target()
  return f?(f.goose?'追大鹅':'抓鸭子'):''
 }
 use(){
  const f=this.target()
  if(!f)return ''
  this.fx.unlock()
  const e=this.play={id:f.i,elapsed:0,ran:0}
  if(f.goose){
   const dx=this.w.p[0]-X,dy=this.w.p[1]-Y
   e.gate=gate(f,dx*C+dy*S,dy*C-dx*S)
   e.approach=max(.86,hypot(e.gate-f.u,.83-f.v)/1.65)
   begin(f,e,'approach')
  }
  // 主线如已提供伸手的 scoop，沿用动作。既有表情和动作不中断。
  if(this.cast.third&&!this.cast.act&&this.cast.hero?.rig?.records?.scoop)this.cast.gesture?.('scoop')
  this.cast.ui?.wake?.()
  const n=this.replies[+f.goose]++%3
  return f.goose?['大鹅上岸了，这回它追你！','快沿岸跑，大鹅跟过来了！','大鹅当裁判，判你抢跑。'][n]:
   ['哗啦！两只鸭子都扑出了水花。','鸭子一拐弯，留下一串波纹。','差一根羽毛！它又溜了。'][n]
 }
 visible(c){
  if(!this.near||!this.group||!this.enabled||this.fault||this.cast.drawer)return false
  for(const f of this.group)if(this.inView(c,f))return true
  return false
 }
 inView(c,f){
  if(!c?.fw)return true
  const x=f.pos[0]-c.p[0],y=f.pos[1]-c.p[1],z=f.pos[2]+.28-c.p[2]
  const d=x*c.fw[0]+y*c.fw[1]+z*c.fw[2]
  return d>=-.89&&abs(x*c.right[0]+y*c.right[1]+z*c.right[2])<=max(0,d)*c.tx+1.21&&
   abs(x*c.up[0]+y*c.up[1]+z*c.up[2])<=max(0,d)*c.ty+1.21
 }
 prepare(){
  if(this.models)return true
  const {mesh,texture}=this.kit,g=this.cast.g
  this.models=[]
  try{
   for(let i=0;i<2;i++){
    const m=mesh(g,build(!!i));this.models.push(m)
    m.imprint=texture(g,null)
   }
   return true
  }catch(e){
   this.dispose();this.fault=true
   console.warn('学子湖水禽暂未启用',e.message)
   return false
  }
 }
 draw(c){
  if(!this.visible(c))return
  const host=this.cast
  let count=0
  for(const f of this.group){
   if(!this.inView(c,f))continue
   if(!count&&!this.prepare())return
   animate(f,this.clock)
   host.paint(this.models[+f.goose],f.pose,f.pos,A+f.a,f.size,f.face,f.color)
   if(host.cnt*8<host.footprint.length)host.shadow(f.shade,A+f.a,(.378+.062*f.land)*f.size,.61,.48-.31*f.jump,.005)
   count++
  }
  return count
 }
}
scope.JLWaterfowl=JLWaterfowl
if(typeof module!=='undefined'&&module.exports)module.exports=JLWaterfowl
})(globalThis)

;
/* MPFB2 / MakeHuman CC0 · 对齐后的头颈和眼部形态，源码/合影/女校友.py */
window.JLClassmate="9AkE8woE8gsD8QsD8AsB8AoA9QkE9AoD8woC9wkE9QkD9QoC+AkE9woD+A0C+QkD+QoD+gwB/AoD/AsD/AwC+wkD/gsC/wsC+wkDAAsCAAsC/AkC/wwCAAsB+woD+QwD+Q0D+AoD9wwE9w0E9wsD9QwE9QwF9AwF9AwF9goD9QsF9AsF9QoD9QsF9QkF9gsD9wkF9gkE9wwD9wsF9woE9wkF9QwE8wsD8gsC9QsD8wsD8wsC9wsD9QwD9QwC9wwD+AsD+AsD9wwE9wsD9wsE9wwE+AsE+AoF9wkE9woE+AoE+Q4F9w0G9Q0G9gwG9woG+AoG+QoG+gwB/AwB/Q0C/wwBAgwCAQsF+g0F8AsA8Qv+8wv/9gwB8wv/8wsB9AwB9woC+AkD+AkF+QgH9wwD9wwC9wwD9wsC+AkC9wkD9wkF9wkF9woB9wgB9wkD9wkF9wkF9Qj/9gYB9gYD9wcF9wcG9QX+9AMK9gQC9gUD9wQF9gUH9QT/8wAJ9gMC9gME9gQF9QIH9gIC8wAJ9gAC9gAE9gAF9AAH9gAD+g4H+A4H9w4I9woI+AoH+QoG+AcG+gwB+wwC/Q0C/wwCAwsC/wwE+w4G8gz/8wr+8wz/9AwB8wv/8wr/9AoA/A8A/A4B+Q0A+QkT9AEM8wAL8gAL9Aj+8wX79AP99QEB9QAD8wv+9g398wz/9A0A8wr+9Aj98wv78wr69Az98w7+8wj68wb69wUK+Q8K+QsW/g4AAQ4CAA4E/hD//RAA+g8A+A4K+Q4N/w//AQ4CAg4E/RAI+QkV9gQQ9AMO9AEM8wAM9gYS+gsZ8gv68An69Qz79w387wX78gP9ABAA/hD/+w/++RAM9gUKAQ8AAg8CAhAG/BIJ9xMO9AAD8wAA7wv36gj38wz49w75AAAA8QAC8AD/7Ar05Qjx8g31+A746QT46gD97AD86ATz7AD27AH1AAP6/wL7Agb4Bgv19gP2+QD2+AL2AQH9AQD/AwT6CAr1/gH7/gD6/wH7AhD/ABH+/Q/9AxACAxECAhMF/BMJBBH/AhH9/hH6BhECFRD+EhH5DRD2FxECFhIHFBcKECUWGBD5EA71Eg319gYe9QUf9QYe9QYY9QYX9QYS9ggY9wcU9wwZ+AsX+Awc+Aci9wki9gkf+wkm9AMQ9AEP8wAO9AQX8wAW8wAU9AMd8wAd8wAd9gQg9QIh9AMg8wEg8wAg9wMh9wIh9QEh9AAi9QAi9wMi+AIi9gAi9wAi9gAi+AYi+QEn9wAi9wAj9wAk9goi9goh9wgh9gci9wgh9gkh9wch9ggj9wkh9QYl9gUh9gMh9wMh9wYh+Aci+Aci9wci9Qke9wsf9wwh9gga9wwa+Asb+QIi+AIk+AAl9wcl8wYo9Qcn9Qcp8wYp8wUn8wUm9gYm9gYl9wYm9wYk7gM47wM58gE7+Qkj+wUi+wgi9Ag99AA68Qo39ggg9gYk9AYo9ggg8wk68wg89AhA9Qk/9Q4q9Qk/8gop7gk18xEx8Q008ww48wo79As88wYr8wYq8wYr8wYr8wUq8wQq8wQq8wQq8wQq8wUr8wYr8gYq8wYq8wYr8wUq8wUq8wUq8wQq9gs99gw/9glE8wc89Ag99Ag+9Ag+9Qg/8wg78gg67Ag17Qg17wk38wk78Ag68wg78Ag78wY88gY88wY88gY98wY88wY89Ac98wc99Qg88wc89Ac99Qc88wc89Ag89Ac79Ac79Ac79Ac88wY78wY79AY89Ac89Ac89Ag99Ag99Ac+9Ac99Ac89Ac89Ac79QY77gg58Qc68Qc77wI27AY77QU68QU78AE38AA47QI17QQ67gM68AU97wQ77gM77gU87gE87QI77gI97gA77QA97wA98gc88AU78gQ78gU88gM88gA89Ac88wc88wc79Ac79glD8wY78wY78wY68gY48QY49QFB8gI58gQ78QM68AI38AI39gA88QA58QA68QA68AA38AA38QY78wg79Ac78wc89Ac89Ac89Ac98Qc58AU87wU87gU87gM77gA98wc78gY58QE38AA48wQ78wU78gY98gY78wY79QY78gA78gQ88gY78gA69AY89AY78gU88AU88wY8+Ag59wc68wU78wU78wU98wU79AY79QY68wA78gQ78gY78gA6+Aow9wgw/A0v/Q0v+Qow+wsx+wkz9QQx9gUx9gcw9QQ59gU3+Qg19AAy9AMy9AIx9QA3+gsr+Asq/g4t/w4v/Awr/wwx/Qsx9AUq9gcq9woq9gQz+Acy/Agy9AAr9AEr9AIq9AAy+w0p+Awo/w4sAA8u/A0pAA0x/wsz9QYo9gco9woo9wU0+gkz/As09AAp9AEp9AQo9gA0+wwl+gskAA8qAg8t/A0mAg0zAQw09wUk9wck+Qkk+wI3/Qk2/wo19gAm9wIl9wMl+wA3/wkf/wgeBBAoBRAsAAsgBg4zBgw1+wIc/AUc/gccAQQ6Agc4BAk2/AAe+/8e+wAdAgA6BwgXBwYWCw8kDBIpCAkZDg8yDgw0BgMSBgMSBwYUCQM6Cwc4DQo1BgAWBv8VBgETBgA8FQkSFQYQFxAfGRElFgoUGA8tGQwwFAIOFAMNFQUPEgM4FAc2FwozEwASFP8QFQAPDQA7JAkSJAYSJg0bJg0fJAoUJgsoKAoqJAIPJAMQJAYRKQQ2LQguLAktIgASIwARIwEQKQA2LwcTLwYTMQsZMgobLwkUMwcfMAUkLwMSLgMRLgUTMwEoMwMoMwUnLgASLgASLwERMgApMwUZMwUXMwcaMwcbMwUZMwUdNAQeMwEXMwIYMwMXMwIfMwQgMwQfMwAZMwAZMwEYMwAg8hA28g069wP3+Qb1/Aj1AQv1DxD9EREBCg/6Bw/39gtD9glE9gNC9gA+9A47/QZWAgxR9whC+BA8+A1A9wdC/QBT9QA/+A5D9SwxAS8oCiM/JiQSKBopJRwyHxc7GRE8Bww/+AVURio3/QtOAABVSSg2Rig/Tyc4QChFRylBPi1JRjBFMy4/PzdBIyotLjMyFR8bHSkgMh9EPSQ7Nh5LPiNEMh5NOSRKJiBHNCdKGxozKCU6DxQeGR4mBgoMDRMUKhpJGhtBEBMrCAwWAgQG+ABW3Qhe5Q1b2wBeBhJT8wZW9gxT8gBTDRVNBQJEBAVDAwBEDRFGAQEnBgktAwMoAAAAAQAmCQwwAQAMAwQUAQEOAAABAQALBAYYAAAAAAACAAAAAgIRAAAAAQEEAAAAAAAAAAAABQYqAAAAAAAAVSI/TiQ9SyxBSTU+ODQ0JSojVxo+Vh88UiU6UC45QjA0LiclUhM5WBg1VBwxUiIzSSYzMx4nUQsyVBAuUhIlUxUvTBkyMxQoSgcpUwojTwseVAwqSgwwLggnRwQeTAcbTQgXTwUlQQItJAUgTAAOTwAOTgAXTQAoPgAqGQAaJhgHMxD1AAAAAAAAKAr2FgP2NA77KB0VHxMEIxcKIyEVHhACGhAAMRD6NQ79NhAANxAINxAGAgD/AAAAAAAAAAAAAAAAAAAAAAAALhwWRyVCRhhBRBA4SAktRwQlRAEcBA1AERU9Exw6GSMzHCYm7wjz+RI8+Q8/8wES9BUq+hIK+BQL+w8J/RAH+g8K+xAJ9wYL+Q0K+AcHDysgISkTHCUp/QpKAhBOBho/AhNHAhBCAA5T/AdT/wpEAg5IAA1E+BBWAxNQ+xBS7Q5ZIBVKEBA7CQwkAwYOAAEBLRkVMhQhTgAHOA0PRBIRTgsFXQj4bP7vcvvqbwDdNw4HQg4HUQj4YgLlaf7dcP/YbgDQOA4GRAz/UgfuXwHcZf7Raf7QbADRNw/+PQr4QwPsTQLeSQDaRALaRwDgORD6Mgr3JgTyGwP0DAH6BAH+AAAAAAAAAAAAAAAACAn2AAAACAT7AgP8DQP7Hgn2MBD1AQD/AAAAAAD/AAAAAAD/BwT7AAAAGAn2FQn28AZX7wtU8wBXNiA08glQ/wtKDAxGORwrNRsrNh4yJxhEHxFFLRw9Nhg8OBMUNxIMNQ8FOQz+Ng76Kg71AQAABwT6Ewr1AAAAAAAAAAAAAAAAAAAAGgAZTAIRTAURAAAAAAAAQQHeSwAKAAAAAAAAbQLRbwLScQLgAAAASgMmSgYWOwAqLhhLIxdJKhhMHxNKBw5EBQpDSQMWOgIqAAAARgAScgHlSQgUHQIbQgLcawHRcADWAQAAAAAASgckAAAASgUWAAAA+QgE+QkE+gkE+gkE+wkE+wkD+wkD+wkD+wkD+wkE+woD+gkD+QoC+QoC+AsC9wsC9wwC+AwC+QoE+gsE+QwE+QsD+QsE+QsD+QwC+QwD/AoC+wkD/AoD/gkC/woC/woC/wsCAAoCAAoDAAoD/wsD/gkD/QoD/AoD/AsC+w0C+w0C+wsD+wsD+gsD+QsD+wwD+wwD+wwD+wwD+QsD/AwA+wsA/AwA/QwA/wwB/wwB/w0BAAwCAAwCAAwC/wwE/wwF/QwF/Q0G/A0G/A0F/AwF/QsE+wsB+wsC/AsC/gsC/gwC/g0D/gwE/QsC/g7+/Az+/w7+/wz+AA3/AQ4AAg4AAg4CAg4CAg8DAg4FAQ4GAA4H/w4I/w4H/w4H/w0GAAwF/Az+/Qv//gwA/wwC/wwCAAwDAAwE/wwBAA78/w77AQ/9Ag3+Ag/+AhD+Aw8AAw8CBA8CBA8DBBAFAw8GAw8HAhAJAg4JAg4JAg0HAgwG/w78AAz+AAz+AgsBAgsCAgwDAgwFAQwAAg/7AQ77AhD8Aw/9Aw/9BBD+BRAABRABBhACBREDBREFBhEGBRAHBBAJBA8JBA4IBA0HBAwGAQ77AQ39Agz+AwwBAwwCAw0DAw0FAwz/Aw/7BAwCAxH8Awz9BBD+BhH+BhEBBhECBg4JBxIFBxEGBxEHBhEIBg4IBxICBg0HBQwGBhH/Aw38Ag77BA/9BAwAAw77BA0CBQ0EBAz+BBD7BQwCBRH7BA39BhH9BhH+BxIABxECCA4ICBIECBEFCBIHCBEIBw8JBxICBw4HBg0FBhL/BA78BA77BRH8BQwABA77BgwCBg0EBQz/BhH7BgwCBhH7Bg39BxH9BxL+CBIACREBCQ4HCRIFCREFCRIGCREHCRAICRICCA4GBw0FCBL/Bg38Bg77BhH8Bg0ABg/7BwwCBw0EBg3+CBH7CQ0BCRH8CA39CBL9CBL+CRIAChIBCg8GChIDChIFCxIFChEGChAGChICCg4GCQ0FCRL/CA79CA/8CRH9CQ4ACBD7CQ0CCQ0ECQ7+DhEDDhEDDhEEDhAEDhEBDhAEDRACDhEADBH+DBD9DBH+Dg8ADA/+DhABDg8CDQ//DRECDhADDA4ECxICCg3+Cw0CCw0CChD8Cg7/ChH+Cg/9Cg7+CxL/DA4ECw4FDBICDBAFDBEEDBIEDBIEDBIDDA8FDBIBCxIAAAAAAAAAAAAAAAAAAQECAAAAAAAAAAAAAAAAAQABAwEDAwUDBgsEDQ4GEAsJEQYMDwQNCgILBQEFAQABAQABAgEDDAIMCQEKCAAJEAMRFwQYHwwaHxAYHRgVFxwSDxkQChAMAAAABQcGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQMIBQgdDA41FhNIGRZLFRRRFg1HEA49CRE9BBQ+9xM69g869Qs89Ag99Ac99Ac99Ag89Ac89Qc88wc88wY7/Q0w/w0wAA0wAg4wBQ4wDREuGRAqJgwjMggdMwYcMwcZMAkUJQ0XFgwaCgwfAg0l/w0p/Q0q/Awt+wsw8gU88wY89Ac79Ac89Ac78wc88wc98wc98go58Q44DxIBDBH+ChH7BA/4/gz1+An08wb08gT08wP09AL09gD18goD8woD9QoE9gkD+AoE+QoD/AoD+woD/woC/QoD+gsC9wsD9QsE9AsE9AoE9AoE9gkE+AoE8wsE9AsD9wsD+AwD9wsD9wsE9woE+AwD+AoF8wsC9AsC8wwB+QwB+wsC+wwC/wsCAQsC+Q0EAAwC9A0F9g0F9QwF9gsF9wsF9woF9w0F9wsC+AkF9woC+AoD8gsB8AsA8Ar/9AsA9w8V9Qcb+Qwe8wAa9AUZ8wAZ9wsc+Ase9Qgc9wkN+AwQ+AwN+QkM8gAL8QAK8wEL8xYW8xgR+Qwb+A0f+Qsa9AQU9wEn9wAn+AYm9wIm+Ash/AwD/Q0D/AoC9woE9wsD9wsF+QoG/QwG+QkG/Q0F+AcK/xAH9wgT/xIH9wcI/xMHER8P9wkW9woY9gof9woZJxwQJB4T/g8G+AcJ+woD9wwCAAsC+wwDAAwD/QsFAg4E/wwGBBAEAgwHBREEBAwHBxIDBg0HBxIEBw0GCBIDCA0GChIDCg0FCxL/ChL9Cg7+ChH9Cw0BChH8+wsC9woE/AwE+AoF9goc+AcG9hIQ8wAR+Qgm+Aoi+Qsn9wQn+gke9Bgs9hco9BI48RE48RE18RQz+god9w4Y9xAd8xcv9hEa7B8e7yQa7CIj8Skd8RQz8RQ19QhE9g1E+xJE/BFA+xQ89ABC+RY69hc4+xZD+hZJ+RFM9wdM9hc2+hM59wBL+xM+8Rgu8RYy9RgN8iUT9ikX+xcK+CIO/iYR/xUIABoJBBwKAxQFCRcHDBYHBhIEDhQEERME/QT3BAv1/AD4/AH4+wP4FBEB/AP4/wj2ExH9DxH5Cg72ERYIFRQFCx0MCiUUACsb9iwi8hY07iYp+AkI/BNC9gBH9hg2+xZH9gpI9xBK+hc6+xI98hYw9wsJ+QdQ+hBQ/BlN/hpH/BVA+ABP+xM79RY68Bo0AwX4Bwv1AgL8AQH9FRD4Dg72GBcKGRMGGhECESMXGBD+DSo1Ei4tEiwhAAD9AAD9AAH9FB4R9wkG+QgH+AwK+AsS+QkQ9wcR+AYO9gYP9gQM9QMO9AMM8xQu9Av1+w32AQ/6BhH8CBH/ChEB7ATyYgD8YAIAWwAJVPwQTv4TRQMYPwggPg0rNxIrNQ0gNBImNxI3PgovRAUlRwAeR/0XTP8PUQEGVwABPQ459Bgn8Rsl8hkq7xsp7xsu+whS/Q5TABdQABdI/xNA+ABS/RU9+hs88yI47B8t7B8p7h4j+QsJ8xQX9hIT+AkJ9wkIDRECDhAEDhEBDhEADRH+DBH+DBD+DBH9DhAADBD+6QXx8ALz8QD09hAl9xIj8Bsa8B0V8x4P9xsL/xcHBhUGChME9g8p9Bcg9hUi8Rke7gY39AdA9QE98wA99Ag98wg77gg39Aou9gAz9QIz8wUz9AQz9Qcy9wgk9wgo9ggq9gYw6wc47wc79Ac76gg0JAQQFQQOBgUS/QUc8wU78wY78AY78QY79Qkw7Qg2MwMYLwQSBgH8AAAAMA75AAAAAAAANg//JgPuKQHpOgv4Nw77NQTnNgXvFgD1OA39GAHzIALxNxACQAn6OA8BXQHTWgLcTQLrZQDYYP/SOgwAZAHTYwTRGhD5JQ30Ig30Hw72HQ//LBH1KBD3JQ/5IhECLRH6KhD7Jw/9MBgUMxUWNxAMNQ8UNBEWIxMDKRUMMRL9LRoSLxL8MxL8NhIBNhMINxMGLhkTKxkQNRP+NxIDKRIGLhL/LBECKxEDMBgTMRcSNhMKNRUOMxYQKRMIKxUMMRT8LRgQLxT+MxX9NhQCNxQINxQGLxgSLBgPNRT/NhQEKhIHLhIALRICKxEEMBgSMRcSNhQLNBUOMxYPKhMJLRQLMhP+LhcQLxMAMxT/NRQDNhUINhQHLhgQLRcONRQANhQELBIHLhMBLBIELBEFMBgQMhcQNhUKNBYNMhcPKxMJLhMLMRMALhYOLxIBMxMBNBQDNRUINRUGLhcOLRUNNBMBNRQFLRIILhIDLhIFLRIFLxcPMBcONRUKMxULMhYNLRIJLhIKMRIELhMOMBEFMhMFMxQFNBQINBUHLxQNLhINMhMFMxQGLhIJLxIFLhIGLhEHMBUNMRMMNBQJMxMLMhMMLhEJLhEIMxIJMxMKLhEILhEJMxIMMxILNBMJMhEMMRINLhIHLxIHLxIGLhIJMhQHMhMGLhELLxINMxMHNBMIMhQFMRMFawDvawPzaQH6ZfwAAQH/AAAAXgAFBwb4Ewv1UAkJAAAAAAAAAAAARgsSNxMfOQ4WAAAAPxAbHQ/3IRD8JQ//NhAQKREENRMMKxEGNRQMKxIGNRULLRIHNBUKLhIHMxQKMBIGLxEMMRMGLhEJMBEDLhIJLhMKMhQLMRUMLxIFLxIELhQNMxMENBQFLxYNLxYNLREJLhIHMxQDMxMDNBYINBUHNBYJMBUNLhMOMRMCLhIIMxYKMxEKLxEJMBEIMBEHMRMGMhYOLRIKMhP/MBIGLhIJNBMBLBIGLhQKLhcOMhELMREMMhMHMhMGMxEHMRIGLxEJMxIHMhIHLxEJMhELMxEKMxIJLxEILxEHMhEHMhIHMhELMhALNRULLBEHLxEKLxEMMxMHMBEKMRALMxIHMhMGMRIGLxEJMxIJMBIGMBELMRIGLxEJNhMELhIDLhcPMxIIMhIJMRcONRQGMxMALBEHMBEHLxEJMBIGMBAKNRQDMBcPNRUKNRQILRMEMxUMLxIBLBcNMREHMRAIMRAIMBAJMBEKMBEJMhEIMhEIMhEHMhEJMhEJMREJMRAKMBEIMBAIMRAHMBEKMhEHMhEIMhAIMhEHMhEIMhEIMhEJMREKLRIJMhUMLxEENBQFLhcNLRIGMxMDNRUJNRUJMBEDLhMKMxULLhIFLRUNNBQELxcOLRIJMhMBNRUHMBcNLhUNMRMBLRIINBUKNhIFMxL9MRL7NhMIKRYLKhkRNBL/NRIBLBoTLhkUMhcRMhUQKBQHKBIGMxQOKxECKRECNhIDLhH/LxD9LxgTNRMLKBADNBMMNhEFNBH+NhEIJxYHNRABKxsSMBcRJxEDKxD/MBP7NBELMxT5KRoQNBAALRoUMhQQJhMGMxMOKQ8BNhADLQ/+LxkTKBECNBIM9QoE9wkE+wkE+QoD+QkE+AkE9woE9QwE9wwD9wwD9wsD+AwD+AsD+AwD+QoD9wwC9wsC+AsD9wsC9wsE9woC9woC+QoD+wkE+wkD+wkD9wwD+wkD9PcE8/YE8vUD8fUD8PUB8PYA9fcE9PYD8/YC9/cE9fcD9fYC+PcE9/YD+PMC+fcD+fYD+vQB/PYD/PUD/PQC+/cD/vUC//UC+/cDAPUCAPUC/PcC//QCAPUB+/YD+fQD+fMD+PYD9/QE9/ME9/UD9fQE9fQF9PQF9PQF9vYD9fUF9PUF9fYD9fUF9fcF9vUD9/cF9vcE9/QD9/UF9/YE9/cF9fQE8/UD8vUC9fUD8/UD8/UC9/UD9fQD9fQC9/QD+PUD+PUD9/QE9/UD9/UE9/QE+PUE+PYF9/cE9/YE+PYE+fIF9/MG9fMG9vQG9/YG+PYG+fYG+vQB/PQB/fMC//QBAvQCAfUF+vMF8PUA8fX+8/X/9vQB8/X/8/UB9PQB9/YC+PcD+PcF+fgH9/QD9/QC9/QD9/UC+PcC9/cD9/cF9/cF9/YB9/gB9/cD9/cF9/cF9fj/9voB9voD9/kF9/kG9fv+9P0K9vwC9vsD9/wF9vsH9fz/8wAJ9v0C9v0E9vwF9f4H9v4C+vIH+PIH9/II9/YI+PYH+fYG+PkG+vQB+/QC/fMC//QCA/UC//QE+/IG8vT/8/b+8/T/9PQB8/X/8/b/9PYA/PEA/PIB+fMA+fcT9P8M8wAL9Pj+8/v79P399f8B8/X+9vP98/T/9PMA8/b+9Pj98/X78/b69PT98/L+8/j68/r69/sK+fEK+fUW/vIAAfICAPIE/vD//fAA+vEA+PIK+fIN//H/AfICAvIE/fAI+fcV9vwQ9P0O9P8M9voS+vUZ8vX68Pf69fT79/P87/v78v39APAA/vD/+/H++fAM9vsKAfEAAvECAvAG/O4J9+0O8wAA7/X36vj38/T49/L5AAAA8AD/7Pb05fjx8vP1+PL46fz47AD86Pzz7P/1AP36//77Avr4BvX19v32+P72Af/9AQD/A/z6CPb1/v/7///7AvD/AO/+/fH9A/ACA+8CAu0F/O0JBO//Au/9/u/6Bu8CFfD+Eu/5DfD2F+8CFu4HFOkKENsWGPD5EPL1EvP19voe9fsf9foe9foY9foX9foS9vgY9/kU9/QZ+PUX+PQc+Pki9/ci9vcf+/cm9P0Q9P8P9PwX8wAW9P0d8wAd9vwg9f4h9P0g8/8g9/0h9/4h9f8h9AAi9/0i+P4i9gAi9wAi+Poi+f8n9wAi9wAj9vYi9vYh9/gh9vki9/gh9vch9/kh9vgj9/ch9fol9vsh9v0h9/0h9/oh+Pki+Pki9/ki9fce9/Uf9/Qh9vga9/Qa+PUb+f4i+P4k9/kl8/oo9fkn9fkp8/op8/sn8/sm9vom9vol9/om9/ok7v047/058v87+fcj+/si+/gi9Pg98fY39vgg9vok9Poo9vgg8/c68/g89PhA9fc/9fIq9fc/8vYp7vc18+8x8fM08/Q48/Y79PU88/or8/oq8/or8/or8/sq8/wq8/wq8/wq8/wq8/sr8/or8voq8/oq8/or8/sq8/sq8/sq8/wq9vU99vQ/9vdE8/k89Pg99Pg+9Pg+9fg/8/g78vg67Pg17fg17/c38/c78Pg68/g78Pg78/o88vo88/o88vo98/o88/o89Pk98/k99fg88/k89Pk99fk88/k89Pg89Pk79Pk79Pk79Pk88/o78/o79Po89Pk89Pk89Pg99Pg99Pk+9Pk99Pk89Pk89Pk79fo77vg58fk68fk77/427Po77fs68fs78P837f417fw67v068Ps97/w77v077vs87v887f477v498vk88Ps78vw78vs88v089Pk88/k88/k79Pk79vdD8/o78/o78/o68vo48fo49f9B8v458vw78f068P438P438fo78/g79Pk78/k89Pk89Pk89Pk98fk58Ps87/s87vs87v078/k78vo58f838/w78/s78vo98vo78/o79fo78vw88vo79Po89Po78vs88Ps88/o8+Pg59/k68/s78/s78/s98/s79Po79fo68vw78vo7+PYw9/gw/PMv/fMv+fYw+/Ux+/cz9fwx9vsx9vkw9fw59vs3+fg19P0y9P4x+vUr+PUq/vIt//Iv/PQr//Qx/fUx9Psq9vkq9/Yq9vwz+Pky/Pgy9P8r9P4q+/Mp+PQo//IsAPEu/PMpAPMx//Uz9foo9vko9/Yo9/s0+vcz/PU09P8p9Pwo+/Ql+vUkAPEqAvEt/PMmAvMzAfQ09/sk9/kk+fck+/43/fc2//Y19/4l9/0l//cf//geBPAoBfAsAPUgBvIzBvQ1+/4c/Psc/vkcAfw6Avk4BPc2+wEe+wAdB/gXB/oWC/EkDO4pCPcZDvEyDvQ0Bv0SBv0SB/oUCf06C/k4DfY1BgEVBv8TFfcSFfoQF/AfGe8lFvYUGPEtGfQwFP4OFP0NFfsPEv04FPk2F/YzFAEQFQAPJPcSJPoSJvMbJvMfJPYUJvUoKPYqJP4PJP0QJPoRKfw2LfguLPctIwARI/8QL/kTL/oTMfUZMvYbL/cUM/kfMPskL/0SLv0RLvsTM/8oM/0oM/snLgASL/8RM/sZM/sXM/kaM/kbM/sZM/sdNPweM/8XM/4YM/0XM/4fM/wgM/wfMwAZM/8Y8vA28vM69/33+fr1/Pj1AfX1D/D9Ee8BCvH6B/H39vVD9vdE9v1C9PI7/fpWAvRR9/hC+PA8+PNA9/lC+PJD9dQxAdEoCt0/JtwSKOYpJeQyH+k7Ge88B/Q/+PtURtY3/fVOSdg2Rtg/T9k4QNhFR9dBPtNJRtBFM9I/P8lBI9YtLs0yFeEbHdcgMuFEPdw7NuJLPt1EMuJNOdxKJuBHNNlKG+YzKNs6D+weGeImBvYMDe0UKuZJGuVBEO0rCPQWAvwG3fhe5fNbBu5T8/pW9vRTDetNBf5EBPtDDe9GAf8nBvctA/0oAAAACfQwAQAMA/wUAf8OAAABBPoYAAAAAAACAAAAAv4RAf8EAAAAAAAAAAAABfoqAAAAVd4/Ttw9S9RBScs+OMw0JdYjV+Y+VuE8Uts6UNI5QtA0LtklUu05WOg1VOQxUt4zSdozM+InUfUyVPAuUu4lU+svTOcyM+woSvkpU/YjT/UeVPQqSvQwLvgnR/weTPkbTfgXT/slQf4tJPsgJugHM/D1AAAAAAAAKPb2Fv32NPL7KOMVH+0EI+kKI98VHvACGvAAMfD6NfL9NvAAN/AIN/AGAgD/AAAAAAAAAAAALuQWR9tCRuhBRPA4SPctR/wlRP8cBPNAEes9E+Q6Gd0zHNom7/jz+e48+fE/8/8S9Osq+u4K+OwL+/EJ/fAH+vEK+/AJ9/oL+fMK+PkHD9UgIdcTHNsp/fZKAvBOBuY/Au1HAvBCAPJT/PlT//ZEAvJIAPNE+PBWA+1Q+/BS7fJZIOtKEPA7CfQkA/oOAP8BLecVMuwhOPMPRO4RTvUFXfj4bALvcgXqN/IHQvIHUfj4Yv7laQLdcAHYOPIGRPT/UvnuX//cZQLRaQLQN/H+Pfb4Q/3sTf7eSQDaRP7aOfD6Mvb3JvzyG/30DP/6BP/+AAAAAAAAAAAACPf2AAAACPz7Av38Df37Hvf2MPD1AQD/AAAAAAD/AAD/B/z7AAAAGPf2Fff28PpX7/VUNuA08vdQ//VKDPRGOeQrNeUrNuIyJ+hEH+9FLeQ9Nug8OO0UN+4MNfEFOfT+NvL6KvL1AQAAB/z6E/b1AAAAAAAAAAAAGgAZTP4RTPsRAAAAAAAAQf/eSwAKAAAAAAAAbf7Rb/7Scf7gAAAASv0mSvoWOwAqLuhLI+lJKuhMH+1KB/JEBfZDSf0WOv4qAAAARgAScv/lSfgUHf4bQv7ca//RcADWAQAAAAAASvkkAAAASvsWAAAA+fgE+fcE+vcE+vcE+/cE+/cD+/cD+/cD+/cD+/cE+/YD+vcD+fYC+fYC+PUC9/UC9/QC+PQC+fYE+vUE+fQE+fUD+fUE+fUD+fQC+fQD/PYC+/cD/PYD/vcC//YC//YC//UCAPYCAPYDAPYD//UD/vcD/fYD/PYD/PUC+/MC+/MC+/UD+/UD+vUD+fUD+/QD+/QD+/QD+/QD+fUD/PQA+/UA/PQA/fQA//QB//QB//MBAPQCAPQCAPQC//QE//QF/fQF/fMG/PMG/PMF/PQF/fUE+/UB+/UC/PUC/vUC/vQC/vMD/vQE/fUC/vL+/PT+//L+//T+APP/AfIAAvIAAvICAvICAvEDAvIFAfIGAPIH//II//IH//IH//MGAPQF/PT+/fX//vQA//QC//QCAPQDAPQE//QBAPL8//L7AfH9AvP+AvH+AvD+A/EAA/ECBPECBPEDBPAFA/EGA/EHAvAJAvIJAvIJAvMHAvQG//L8APT+APT+AvUBAvUCAvQDAvQFAfQAAvH7AfL7AvD8A/H9A/H9BPD+BfAABfABBvACBe8DBe8FBu8GBfAHBPAJBPEJBPIIBPMHBPQGAfL7AfP9AvT+A/QBA/QCA/MDA/MFA/T/A/H7BPQCA+/8A/T9BPD+Bu/+Bu8BBu8CBvIJB+4FB+8GB+8HBu8IBvIIB+4CBvMHBfQGBu//A/P8AvL7BPH9BPQAA/L7BPMCBfMEBPT+BPD7BfQCBe/7BPP9Bu/9Bu/+B+4AB+8CCPIICO4ECO8FCO4HCO8IB/EJB+4CB/IHBvMFBu7/BPL8BPL7Be/8BfQABPL7BvQCBvMEBfT/Bu/7BvQCBu/7BvP9B+/9B+7+CO4ACe8BCfIHCe4FCe8FCe4GCe8HCfAICe4CCPIGB/MFCO7/BvP8BvL7Bu/8BvMABvH7B/QCB/MEBvP+CO/7CfMBCe/8CPP9CO79CO7+Ce4ACu4BCvEGCu4DCu4FC+4FCu8GCvAGCu4CCvIGCfMFCe7/CPL9CPH8Ce/9CfIACPD7CfMCCfMECfL+Du8DDu8DDu8EDvAEDu8BDvAEDfACDu8ADO/+DPD9DO/+DvEADPH+DvABDvECDfH/De8CDvADDPIEC+4CCvP+C/MCC/MCCvD8CvL/Cu/+CvH9CvL+C+7/DPIEC/IFDO4CDPAFDO8EDO4EDO4EDO4DDPEFDO4BC+4AAAAAAAAAAAAAAAAAAf8CAAAAAAAAAAAAAQABA/8DA/sDBvUEDfIGEPUJEfoMD/wNCv4LBf8FAQABAv8DDP4MCf8KEP0RF/wYH/QaH/AYHegVF+QSD+cQCvAMAAAABfkGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf0IBfgdDPI1Fu1IGepLFexRFvNHEPI9Ce89BOw+9+069vE69fU89Pg99Pk99Pk99Pg89Pk89fk88/k88/o7/fMw//MwAPMwAvIwBfIwDe8uGfAqJvQjMvgdM/ocM/kZMPcUJfMXFvQaCvQfAvMl//Mp/fMq/PQt+/Uw8vs88/o89Pk79Pk89Pk78/k88/k98/k98vY58fI4D+4BDO/+Cu/7BPH4/vT1+Pf08/r08vz08/309P708vYD8/YD9fYE9vcD+PYE+fYD/PYD+/YD//YC/fYD+vUC9/UD9fUE9PUE9PYE9PYE9vcE+PYE8/UE9PUD9/UD+PQD9/UD9/UE9/YE+PQD+PYF8/UC9PUC8/QB+fQB+/UC+/QC//UCAfUC+fMEAPQC9PMF9vMF9fQF9vUF9/UF9/YF9/MF9/UC+PcF9/YC+PYD8vUB8PUA8Pb/9PUA9/EV9fkb+fQe8wAa9PsZ9/Uc+PUe9fgc9/cN+PQQ+PQN+fcM8gAL8/8L8+oW8+gR+fQb+PMf+fUa9PwU9/8n+Pom9/4m+PUh/PQD/fMD/PYC9/YE9/UD9/UF+fYG/fQG+fcG/fMF+PkK//AH9/gT/+4H9/kI/+0HEeEP9/cW9/YY9vYf9/YZJ+QQJOIT/vEG+PkJ+/YD9/QCAPUC+/QDAPQD/fUFAvIE//QGBPAEAvQHBe8EBPQHB+4DBvMHB+4EB/MGCO4DCPMGCu4DCvMFC+7/Cu79CvL+Cu/9C/MBCu/8+/UC9/YE/PQE+PYF9vYc+PkG9u4Q+fgm+PYi+fUn9/wn+vce9Ogs9uko9O448e848e818ewz+vYd9/IY9/Ad8+kv9u8a7OEe79wa7N4j8dcd8ewz8ew19fhE9vNE++5E/O9A++w8+eo69uk4++pD+upJ+e9M9/lM9uk2+u05++0+8egu8eoy9egN8tsT9tcX++kK+N4O/toR/+sIAOYJBOQKA+wFCekHDOoHBu4EDuwEEe0E/fz3BPX1/P/4+/34FO8B/P34//j2E+/9D+/5CvL2EeoIFewFC+MMCtsUANUb9tQi8uo07top+PcI/O1C9ug2++pH9vZI9/BK+uk6++498uow9/UJ+flQ+vBQ/OdN/uZH/OtA++079eo68OY0A/v4B/X1Av78Af/9FfD4DvL2GOkKGe0GGu8CEd0XGPD+DdY1EtItEtQhAAD9AP/9FOIR9/cG+fgH+PQK+PUS+fcQ9/kR+PoO9voP9vwM9f0O9P0M8+wu9PX1+/P2AfH6Bu/8CO//Cu8B7PzyYP4AWwAJVAQQTgITRf0YP/ggPvMrN+4rNfMgNO4mN+43PvYvRPslRwAeRwMXTAEPUf8GPfI59Ogn8eUl8ucq7+Up7+Uu+/hS/fJTAOlQAOlI/+1A/es9+uU889447OEt7OEp7uIj+fUJ8+wX9u4T+PcJ9/cIDe8CDvAEDu8BDu8ADe/+DO/+DPD+DO/9DvAADPD+6fvx8P7z9vAl9+4j8OUa8OMV8+IP9+UL/+kHBusGCu0E9vEp9Okg9usi8ece7vo39PlA9f899Pg98/g77vg39PYu9f4z8/sz9Pwz9fky9/gk9/go9vgq9vow6/k47/k79Pk76vg0JPwQFfwOBvsS/fsc8/s78/o78Po78fo79fcw7fg2M/0YL/wSBv/8MPL5AAAAAAAANvH/Jv3uKf/pOvX4N/L7NfznNvvvOPP9GP/zIP7xN/ACQPf6OPEBXf/TWv7cTf7rYAHSOvQAZP/TY/zRGvD5JfP0IvP0H/L2HfH/LO/1KPD3JfH5Iu8CLe/6KvD7J/H9MOgUM+sWN/AMNfEUNO8WI+0DKesMMe79LeYSL+78M+78Nu4BNu0IN+0GLucTK+cQNe3+N+4DKe4GLu7/LO8CK+8DMOgTMekSNu0KNesOM+oQKe0IK+sMMez8LegQL+z+M+v9NuwCN+wIN+wGL+gSLOgPNez/NuwEKu4HLu4ALe4CK+8EMOgSMekSNuwLNOsOM+oPKu0JLewLMu3+LukQL+0AM+z/NewDNusINuwHLugQLekONewANuwELO4HLu0BLO4ELO8FMOgQMukQNusKNOoNMukPK+0JLu0LMe0ALuoOL+4BM+0BNOwDNesINesGLukOLesNNO0BNewFLe4ILu4DLu4FLe4FL+kPMOkONesKM+sLMuoNLe4JLu4KMe4ELu0OMO8FMu0FM+wFNOwINOsHL+wNLu4NMu0FM+wGLu4JL+4FLu4GLu8HMOsNMe0MNOwJM+0LMu0MLu8JLu8IM+4JM+0KLu8ILu8JM+4MM+4LNO0JMu8MMe4NLu4HL+4HL+4GLu4JMuwHMu0GLu8LL+4NM+0HNO0IMuwFMe0Fa/3zaf/6ZQQAAf//AAAAXgAFB/r4E/X1UPcJAAAAAAAARvUSN+0fOfIWAAAAP/AbHfH3IfD8JfH/NvAQKe8ENe0MK+8GNewMK+4GNesLLe4HNOsKLu4HM+wKMO4GL+8MMe0GLu8JMO8DLu4JLu0KMuwLMesML+4FL+4ELuwNM+0ENOwFL+oNL+oNLe8JLu4HM+wDM+0DNOoINOsHNOoJMOsNLu0OMe0CLu4IM+oKM+8KL+8JMO8IMO8HMe0GMuoOLe4KMu3/MO4GLu4JNO0BLO4GLuwKLukOMu8LMe8MMu0HMu0GM+8HMe4GL+8JM+4HMu4HL+8JMu8LM+8KM+4JL+8IL+8HMu8HMu4HMu8LMvALNesLLO8HL+8KL+8MM+0HMO8KMfALM+4HMu0GMe4GL+8JM+4JMO4GMO8LMe4GL+8JNu0ELu4DLukPM+4IMu4JMekONewGM+0ALO8HMO8HL+8JMO4GMPAKNewDMOkPNesKNewILe0EM+sML+4BLOkNMe8HMfAIMfAIMPAJMO8KMO8JMu8IMu8IMu8HMu8JMu8JMe8JMfAKMO8IMPAIMfAHMO8KMu8HMu8IMvAIMu8HMu8IMu8IMu8JMe8KLe4JMusML+8ENOwFLukNLe4GM+0DNesJNesJMO8DLu0KM+sLLu4FLesNNOwEL+kOLe4JMu0BNesHMOkNLusNMe0BLe4INOsKNu4FM+79Me77Nu0IKeoLKucRNO7/Ne4BLOYTLucUMukRMusQKOwHKO4GM+wOK+8CKe8CNu4DLu//L/D9L+gTNe0LKPADNO0MNu8FNO/+Nu8IJ+oHNfABK+USMOkRJ+8DK/D/MO37NO8LM+z5KeYQNPAALeYUMuwQJu0GM+0OKfEBNvADLfH+L+cTKO8CNO4M9fYE9/cE+/cE+fYD+fcE+PcE9/YE9fQE9/QD9/QD9/UD+PQD+PUD+PQD+fYD9/QC9/UC+PUD9/UC9/UE9/YC9/YC+fYD+/cE+/cD+/cD9/QD+/cD9vkB9/oB+PsB+fwA+/wB/PwB/v0BAP0BAv0BBPwA9vkA9voA+PsA+fz/+/z//Pz//v3/AP3/Av3+BPz+9vkA9/kA+Pr/+fv++/v+/Pz+/vz9APz9Avz9BPz99vn/9/n/+Pn++fr9+/r9/Pr8/vv8APv7Avv8BPr89vj/9vj/+Pn++fn9+/n8/Pn7/vn7APn6Avn7BPn79vj/9/j++Pj9+fj9+/j8/Pj7/vj7APj6Avj6BPj79vj/9/j/+Pf++ff9+/f8/Pf7/vf7APb6Avf7BPf79vf/9/f/+Pf++fb9+/b9/fb8/vb8APX7Avb8BPb89vcA9/cA+Pb/+fb++/X+/fX+//T9AfT9AvX9BfX99vcA9/YA+PYA+fX/+/T//fT///T/AfT/A/T+BfT+9vcB9/YB+PUB+fUA+/QB/fQB//QBAfQBA/QBBfQA9vcB9/YB+PUC+fUC+/QC/fQD//QDAfQDA/QDBfQC9vcB9/cC+PYC+fUD+/UE/fUE//QEAfQEA/UEBfUE9vcC9/cD+PcE+vYE+/YF/PYG//YGAfUGA/YGBfYF9vgC9/gD+PcE+vcF+/cG/PcH//YHAfYHA/YHBfcG9vgC9/gD+fgE+vgF+/gG/PgH//gHAfgHA/gHBfgG9vgC9/gD+PkE+vkF+/kG/PkH//kHAfkHA/kHBfkG9vkC9/kD+PkE+voF+/oF/PoG/vsGAfsGAvsGBPoF9vkB9/kC+PoD+fsD+/sE/PwE/vwEAPwEAvwEBPwE9vkB9/oB+PsC+fwC+vwC/PwD/v0DAP0DAv0DBPwC9vcB9vgA9vkB9vgC9vkB9vgC9vcA9vgA9vgC9vcB9vgA9vkA9vkB9vcC9vcA9vgA9vgC9vcB9vcA9vkA9vgA9vgA9vgA9vkA9vgB9vgA9vgA9vgA9vgB9vcB9vcA9vgC9vgB9vcA9vgB9vgA9vkB9vkA9vkA9vn/9vj/9vj/9vj/9vf/9vcA9vYA9/YB9/YB9/cC9/cC9/gD9/gD9/gD9/kC9/kC9vkB9vkB9vkB+PsB+fwA+/wB/PwB/v0BAP0BAv0BBPwA9vkA9vkA+PsA+fv/+/z//Pz//v3/AP3/Av3+BPz+9vkA9vkA+Pr/+fv++/v+/Pz+/vz9APz9Avz9BPz99vgA9vn/+Pn++fr9+/r9/Pv8/vv8APv7Avv8BPv89vgA9vj/+Pn++fn9+/n8/Pn7/vn7APn6Avn7BPn79vgA9vj/+Pj9+fj9+/j8/Pj7/vj7APj6Avj6BPj79vgA9vj/+Pf++ff9+/f8/Pf7/vf7APb6Avf7BPf79vcA9vf/+Pf++fb9+/b9/fb8/vb8APX7Avb8BPb89vcA9vcA+Pb/+fb++/X+/fX+//T9AfX9AvX9BPX99vcA9vYA+PYA+fX/+/T//fT///T/AfT/A/T+BfT+9vcB9/YB+PUB+fUA+/QB/fQB//QBAfQBA/QBBfQA9vcB9/YB+PUC+fUC+/QC/fQD//QDAfQDA/QDBfQC9vcB9/cC+PYC+fUD+/UE/fUE//QEAfQEA/UEBfUE9vcB9/cC+PcD+vYE+/YF/fYG//YGAfUGA/YGBfYF9vgC9/gD+PcE+vcF+/cG/PcH//YHAfYHA/YHBfcG9vgC9/gD+PgE+vgF+/gG/PgH//gHAfgHA/gHBPgG9vgC9/gD+PkE+vkF+/kG/PkH//kHAfkHA/kHBfkG9vgB9/kC+PkE+voE+/oF/PsG/vsGAPsGAvsGBPsF9vkB9/kC+PoD+fsD+/sE/PwE/vwEAPwEAvwEBPwE9vkB9vkB+PsC+fsC+vwC/PwD/v0DAP0DAv0DBPwC9vcA9vgA9vkA9vgB9vgB9vgB9vcA9vgA9vgB9vcB9vgA9vgA9vgB9vgB9vcA9vgA9vgB9vcB9vgA9vgA9vgA9vgA9vgA9vgA9vgB9vgA9vgA9vgA9vgB9vgB9vcA9vgB9vgB9vgA9vgB9vgA9vkB9vkA9vkA9vkA9vj/9vj/9vj/9vcA9vcA9vcA9vcB9vcB9/cC9/cC9/gD9/gD9/gD9vkC9vkC9vkB9/oB9/oA9/kA9/n/9/j+9/j+9/j+9/f/9/YA9/YA9/YB9/YB9/YC9/cD9/gD9/gD9/gD9/kD9/kC9/oB9gcB9wYB+AUB+QQA+wQB/AQB/gMBAAMBAgMBBAQA9gcA9gYA+AUA+QT/+wT//AT//gP/AAP/AgP+BAT+9gcA9wcA+Ab/+QX++wX+/AT+/gT9AAT9AgT9BAT99gf/9wf/+Af++Qb9+wb9/Ab8/gX8AAX7AgX8BAb89gj/9gj/+Af++Qf9+wf8/Af7/gf7AAf6Agf7BAf79gj/9wj++Aj9+Qj9+wj8/Aj7/gj7AAj6Agj6BAj79gj/9wj/+An++Qn9+wn8/An7/gn7AAr6Agn7BAn79gn/9wn/+An++Qr9+wr9/Qr8/gr8AAv7Agr8BAr89gkA9wkA+Ar/+Qr++wv+/Qv+/wz9AQz9Agv9BQv99gkA9woA+AoA+Qv/+wz//Qz//wz/AQz/Awz+BQz+9gkB9woB+AsB+QsA+wwB/QwB/wwBAQwBAwwBBQwA9gkB9woB+AsC+QsC+wwC/QwD/wwDAQwDAwwDBQwC9gkB9wkC+AoC+QsD+wsE/QsE/wwEAQwEAwsEBQsE9gkC9wkD+AkE+goE+woF/AoG/woGAQsGAwoGBQoF9ggC9wgD+AkE+gkF+wkG/AkH/woHAQoHAwoHBQkG9ggC9wgD+QgE+ggF+wgG/AgH/wgHAQgHAwgHBQgG9ggC9wgD+AcE+gcF+wcG/AcH/wcHAQcHAwcHBQcG9gcC9wcD+AcE+gYF+wYF/AYG/gUGAQUGAgUGBAYF9gcB9wcC+AYD+QUD+wUE/AQE/gQEAAQEAgQEBAQE9gcB9wYB+AUC+QQC+gQC/AQD/gMDAAMDAgMDBAQC9gkB9ggA9gcB9ggC9gcB9ggC9gkA9ggA9ggC9gkB9ggA9gcA9gcB9gkC9gkA9ggA9ggC9gkB9gkA9gcA9ggA9ggA9ggA9gcA9ggB9ggA9ggA9ggA9ggB9gkB9gkA9ggC9ggB9gkA9ggB9ggA9gcB9gcA9gcA9gf/9gj/9gj/9gj/9gn/9gkA9goA9woB9woB9wkC9wkC9wgD9wgD9wgD9wcC9wcC9gcB9gcB9gcB+AUB+QQA+wQB/AQB/gMBAAMBAgMBBAQA9gcA9gcA+AUA+QX/+wT//AT//gP/AAP/AgP+BAT+9gcA9gcA+Ab/+QX++wX+/AT+/gT9AAT9AgT9BAT99ggA9gf/+Af++Qb9+wb9/AX8/gX8AAX7AgX8BAX89ggA9gj/+Af++Qf9+wf8/Af7/gf7AAf6Agf7BAf79ggA9gj/+Aj9+Qj9+wj8/Aj7/gj7AAj6Agj6BAj79ggA9gj/+An++Qn9+wn8/An7/gn7AAr6Agn7BAn79gkA9gn/+An++Qr9+wr9/Qr8/gr8AAv7Agr8BAr89gkA9gkA+Ar/+Qr++wv+/Qv+/wz9AQv9Agv9BAv99gkA9goA+AoA+Qv/+wz//Qz//wz/AQz/Awz+BQz+9gkB9woB+AsB+QsA+wwB/QwB/wwBAQwBAwwBBQwA9gkB9woB+AsC+QsC+wwC/QwD/wwDAQwDAwwDBQwC9gkB9wkC+AoC+QsD+wsE/QsE/wwEAQwEAwsEBQsE9gkB9wkC+AkD+goE+woF/QoG/woGAQsGAwoGBQoF9ggC9wgD+AkE+gkF+wkG/AkH/woHAQoHAwoHBQkG9ggC9wgD+AgE+ggF+wgG/AgH/wgHAQgHAwgHBAgG9ggC9wgD+AcE+gcF+wcG/AcH/wcHAQcHAwcHBQcG9ggB9wcC+AcE+gYE+wYF/AUG/gUGAAUGAgUGBAUF9gcB9wcC+AYD+QUD+wUE/AQE/gQEAAQEAgQEBAQE9gcB9gcB+AUC+QUC+gQC/AQD/gMDAAMDAgMDBAQC9gkA9ggA9gcA9ggB9ggB9ggB9gkA9ggA9ggB9gkB9ggA9ggA9ggB9ggB9gkA9ggA9ggB9gkB9ggA9ggA9ggA9ggA9ggA9ggA9ggB9ggA9ggA9ggA9ggB9ggB9gkA9ggB9ggB9ggA9ggB9ggA9gcB9gcA9gcA9gcA9gj/9gj/9gj/9gkA9gkA9gkA9gkB9gkB9wkC9wkC9wgD9wgD9wgD9gcC9gcC9gcB9wYB9wYA9wcA9wf/9wj+9wj+9wj+9wn/9woA9woA9woB9woB9woC9wkD9wgD9wgD9wgD9wcD9wcC9wYB";

;
/* 本机形象工坊。参考点、原图只在编辑期持有；导出的表面不含原文件和位置元数据。 */
;(function(scope){
'use strict'
const {cos,sin,PI,min,max,hypot,abs,round,sqrt}=Math
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t
const ramp=(x,a,b)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const dist=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]),at=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)]
const ordered=(a,b)=>a[0]<b[0]?[a,b]:[b,a],mid=(a,b)=>at(a,b,.5)
const normalize=(p,w,h)=>[clamp(p[0],0,w-1),clamp(p[1],0,h-1)]
const ring=(a,b,c)=>[a,b,c]
function template(w,h){
 const H=min(h*.891,w*1.922),l=(h-H)*.5
 return [[-.019,.082],[.019,.082],[-.106,.19],[.106,.19],[-.096,.526],[.096,.526],[-.077,.957],[.077,.957]].map(([u,v])=>[w*.5+u*H,l+v*H])
}
// 8 个可编辑的锚点依次为双眼、肩线、衣摆及脚踝。与现实性别和身份无关。
function anchors(W,H,answer){
 const orig=template(W,H),p=answer?.pts
 const none={points:orig,raw:null,mask:null,auto:false,why:answer?.why||'manual'}
 if(!p||p.length!==33||p.some(v=>v.length<3||v.some(x=>!Number.isFinite(x))))return none
 const sh=ordered(p[11],p[12]),hp=ordered(p[23],p[24]),ft=ordered(p[27],p[28])
 const shoulder=dist(...sh),st=dist(mid(...sh),mid(...hp))
 if(shoulder<.05*W||st<.099*H||sh.some(v=>v[2]<.36)||hp.some(v=>v[2]<.36)||ft.some(v=>v[2]<.24)||mid(...ft)[1]<mid(...hp)[1]+st*.51)return {...none,why:'body'}
 const eyes=ordered(p[2],p[5])
 let e=eyes,exact=false
 const face=answer.face
 if(face?.length>=4){
  const test=ordered(face[0],face[1]),d=dist(...test)
  if(dist(mid(...eyes),mid(...test))<.264*shoulder&&d>shoulder*.079&&d<shoulder*.39){
   exact=true;e=test
  }
 }
 const d=dist(...e)
 if(d<4||d<shoulder*.055||d>shoulder*.384||mid(...e)[1]>mid(...sh)[1])return {...none,why:'face'}
 const points=[...e,...sh.map((v,i)=>[v[0],v[1]-.079*st]),...hp.map((v,i)=>[v[0]+(2*i-1)*max(0,.463*shoulder-.5*dist(...hp)),v[1]+.061*st]),...ft]
 return {points:points.map(v=>normalize(v,W,H)),raw:p,mouth:exact?face[3]:null,mask:answer.mask,auto:true,exact,why:exact?'ok':'check'}
}
function usable(points,w,h){
 if(points?.length!==8||points.some(p=>!p.every(Number.isFinite)||p[0]<0||p[1]<0||p[0]>=w||p[1]>=h))return '请把标记拖回人物上。'
 const [l,r,a,b,c,d,e,f]=points
 if(r[0]-l[0]<4||abs(r[1]-l[1])>.81*(r[0]-l[0]))return '请把两个金色标记分别放在左、右眼上。'
 if(b[0]-a[0]<13||d[0]-c[0]<13||e[0]>=f[0])return '请按画面左右顺序摆放标记。'
 if(mid(l,r)[1]>=mid(a,b)[1]||mid(a,b)[1]+.069*h>=mid(c,d)[1]||mid(c,d)[1]+.09*h>=mid(e,f)[1])return '请分别对齐双眼、肩线、衣摆和两脚。'
 return ''
}
// 先读文件头。手机的 4800 万像素照片展开后接近 200 MB，给画布的长边只需 1920。
function photoHeader(buf){
 const b=new Uint8Array(buf),n=b.length,d=new DataView(buf)
 const str=(k,N=4)=>String.fromCharCode(...b.subarray(k,k+N))
 const word=(p,le=false)=>d.getUint16(p,le),uint=(p,le=false)=>d.getUint32(p,le)
 const dims=(w,h,rotate=0)=>({w,h,rotate})
 if(n<24)return null
 if(str(0,8)==='\x89PNG\r\n\x1a\n'&&str(12)==='IHDR')return dims(uint(16),uint(20))
 if(word(0)===65496&&b[2]===255){
  let rotate=0
  for(let i=2;i+4<=n;){
   if(b[i++]!==255)break
   while(i<n&&b[i]===255)i++
   if(i+3>n)break
   const tag=b[i++]
   if(tag===217||tag===218)break
   if(tag===1||tag>=208&&tag<=216)continue
   const len=word(i)
   if(len<2)break
   if(tag===225&&len>=16&&i+len<=n&&str(i+2,6)==='Exif\0\0'){
    const q=i+8,le=str(q,2)==='II',end=i+len
    if((le||str(q,2)==='MM')&&word(q+2,le)===42){
     const base=q+uint(q+4,le)
     if(base+2<=end){
      const stop=min(end,base+2+12*word(base,le))
      for(let j=base+2;j+12<=stop;j+=12)if(word(j,le)===274&&word(j+2,le)===3&&uint(j+4,le)===1){
       const dir=word(j+8,le);rotate=dir>=5&&dir<=8?1:0;break
      }
     }
    }
   }
   if(tag>=192&&tag<=207&&tag!==196&&tag!==200&&tag!==204&&len>=8&&i+7<=n)return dims(word(i+5),word(i+3),rotate)
   i+=len
  }
  return 'more'
 }
 if(str(0)==='RIFF'&&str(8)==='WEBP'&&n>=30){
  const kind=str(12)
  if(kind==='VP8X')return dims(1+(uint(24,true)&0xffffff),1+(uint(26,true)>>>8))
  if(kind==='VP8L'&&b[20]===47){
   const v=uint(21,true)
   return dims((v&16383)+1,((v>>>14)&16383)+1)
  }
  if(kind==='VP8 '&&str(23,3)==='\x9d\x01\x2a')return dims(word(26,true)&16383,word(28,true)&16383)
 }
 if(str(4)==='ftyp'&&/avif|heic|heix|mif1|hevc/.test(str(8,16))){
  // HEIF 可能包含缩略图、切片及旋转属性，浏览器负责合成与定向。
  let size=0
  for(let i=8;i+16<=n;i++)if(b[i]===105&&str(i)==='ispe'&&uint(i-4)===20)
   size=max(size,uint(i+8)*uint(i+12))
  return {size}
 }
 return null
}
function photoLimits(w,h){
 if(!Number.isFinite(w*h)||min(w,h)<128)throw Error('照片太小，请换一张清晰的全身照。')
 if(max(w,h)>18000||w*h>64000000)throw Error('照片像素太高，请把长边缩到 4000 像素左右再试。')
}
async function decode(file,signal){
 if(!file||!file.size||file.size>20*1024*1024)throw Error('请选择 20 MB 内的单张全身照。')
 const check=()=>{if(signal?.aborted)throw Error('已取消选图。')}
 check()
 let info=photoHeader(await file.slice(0,131072).arrayBuffer())
 if(info==='more'&&file.size>131072)info=photoHeader(await file.slice(0,1048576).arrayBuffer())
 check()
 if(!info||info==='more')throw Error('请用 JPG、PNG、WebP 或手机能打开的 HEIC、AVIF 照片。')
 if(info.size>64000000)throw Error('照片像素太高，请把长边缩到 4000 像素左右再试。')
 let uri,img
 try{
  if(info.w!==undefined){
   photoLimits(info.w,info.h)
   const w=info.rotate?info.h:info.w,h=info.rotate?info.w:info.h
   const k=min(1,1920/max(w,h))
   if(k<1&&self.createImageBitmap){
    try{
     const frame=await createImageBitmap(file,{imageOrientation:'from-image',resizeWidth:round(w*k),resizeHeight:round(h*k),resizeQuality:'high'})
     if(abs(frame.width*h/(frame.height*w)-1)<.012)img=frame
     else frame.close()
    }catch{}
   }
  }
  check()
  if(!img){
   img=new Image();uri=URL.createObjectURL(file)
   img.decoding='async';img.src=uri
   await img.decode().catch(()=>{throw Error('这张图打不开，试试把它另存为 JPG。')})
  }
  check()
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
  photoLimits(w,h)
  const k=min(1,1920/max(w,h)),c=document.createElement('canvas')
  c.width=round(w*k);c.height=round(h*k)
  const g=c.getContext('2d',{willReadFrequently:true})
  if(!g)throw Error('手机可用内存不足，请换一张较小的照片。')
  g.fillStyle='#e3e4dd';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high'
  g.drawImage(img,0,0,c.width,c.height)
  return c
 }finally{
  if(uri){URL.revokeObjectURL(uri);img.removeAttribute('src')}
  else img?.close()
 }
}
function scanSize(W,H){
 // 单通道浮点遮罩需要连续行。按 16 像素对齐工作位图，所有定位点仍映射回原图宽高。
 const k=min(1,912/max(W,H))
 return {resizeWidth:max(16,round(W*k/16)*16),resizeHeight:max(4,round(H*k/4)*4)}
}
async function find(c,signal,report=()=>{}){
 const W=c.width,H=c.height
 if(!self.Worker||!self.createImageBitmap||!self.OffscreenCanvas||!self.WebAssembly||location.protocol==='file:'||signal.aborted)
  return anchors(W,H)
 let worker,bitmap
 try{
  bitmap=await createImageBitmap(c,{...scanSize(W,H),resizeQuality:'high'})
  if(signal.aborted)return anchors(W,H)
  worker=new Worker(new URL('studio-33/landmarks.js',document.baseURI))
  return await new Promise(resolve=>{
   const timer=setTimeout(()=>cancel(),32000)
   const cancel=()=>end(null)
   function end(d){
    clearTimeout(timer);signal.removeEventListener('abort',cancel)
    resolve(anchors(W,H,d))
   }
   signal.addEventListener('abort',cancel,{once:true})
   worker.onmessage=e=>e.data.progress?report(e.data.progress):end(e.data.value)
   worker.onerror=e=>{e.preventDefault();cancel()}
   worker.onmessageerror=cancel
   worker.postMessage({bitmap,W,H},[bitmap])
  })
 }catch{return anchors(W,H)}
 finally{worker?.terminate();bitmap?.close()}
}
// 3D 顶点的局部坐标已经与已装订的眼球中心、肩线、衣缝对齐。
// 生成固定图集，脸部仅使用双眼附近的一块软边椭圆，衣服按分片展开。
const chart=[[8,8,376,376],[403,6,609,592],[8,410,136,591],[162,410,136,591],[313,615,159,392],[488,615,159,392]]
function bakePixels(data,W,H,fit){
 const [L,R,A,B,C,D,E,F]=fit.points,M=fit.mask
 const [cx,cy]=mid(L,R),dx=R[0]-L[0],dy=R[1]-L[1]
 // 只在用户复核后的眼轴仍与自动定位吻合时，微调嘴部的纵向比例。
 // 不存储脸部关键点。弱光、手动或侧脸时用眼距直接映射。
 const gap2=dx*dx+dy*dy
 const mouth=fit.mouth
 const uM=mouth?((mouth[0]-cx)*dx+(mouth[1]-cy)*dy)/gap2:0
 const vM=mouth?((mouth[1]-cy)*dx-(mouth[0]-cx)*dy)/gap2:0
 const align=abs(uM)<.22&&vM>.755&&vM<1.46
 const correctLip=align?clamp(vM-1.124,-.17,.19):.029
 const waist=dist(C,D),chest=dist(A,B)
 const fore=dist(mid(A,B),mid(C,D))
 const input=new Uint8ClampedArray(1024*1024*4)
 const get=(x,y,k)=>data[4*(clamp(round(x),0,W-1)+clamp(round(y),0,H-1)*W)+k]
 const mask=(x,y)=>x<0||x>W-1||y<0||y>H-1?0:!M?1:ramp(M.pixels[min(M.H-1,Math.floor(y/H*M.H))*M.W+min(M.W-1,Math.floor(x/W*M.W))],49,192)
 function average(pts,fallback){
  const channel=[[],[],[]]
  for(const [x,y]of pts)if(mask(x,y)>.77)for(let j=0;j<3;j++)channel[j].push(get(x,y,j))
  return channel.map((v,i)=>v.length?v.sort((a,b)=>a-b)[v.length>>1]:fallback[i])
 }
 function rect(u,v){
  const x=mix(mix(A[0],C[0],v),mix(B[0],D[0],v),u)
  const y=mix(mix(A[1],C[1],v),mix(B[1],D[1],v),u)
  return [x,y]
 }
 const facePt=(u,v)=>[cx+u*dx-v*dy,cy+u*dy+v*dx]
 const skin=average(Array.from({length:68},(_,i)=>facePt((i%2?1:-1)*(.32+.37*(i%5)/4),.278+.21*((i*3)%7)/6)),[203,155,126])
 const shirt=average(Array.from({length:81},(_,i)=>rect(.132+.738*(i%9)/8,.219+.632*(i%8)/7)),[148,161,175])
 const knee=[E,F].map((ankle,i)=>at(at(C,D,i?.774:.226),ankle,.51))
 const raw=fit.raw
 const onLeft=raw?(raw[11][0]<raw[12][0]?11:12):11
 const limbs=[0,1].map(i=>{
  const sign=i?1:-1,a=i?B:A,ankle=i?F:E
  const j=i?23-onLeft:onLeft,k=onLeft===11?25+i:26-i
  const hip=at(C,D,i?.769:.231)
  const point=(idx,v)=>raw&&raw[idx]?.[2]>.55&&dist(raw[idx],v)<fore*.513?raw[idx]:v
  return {
   shoulder:[a[0]+sign*chest*.026,a[1]+fore*.098],
   elbow:point(j+2,[a[0]+sign*chest*.11,a[1]+fore*.59]),
   wrist:point(j+4,[a[0]+sign*chest*.124,a[1]+fore*.967]),
   hip,knee:point(k,knee[i]),ankle
  }
 })
 const pants=average(limbs.flatMap(({hip,knee,ankle})=>Array.from({length:30},(_,i)=>at(hip,knee,.122+.73*i/30))),[42,43,57])
 const sleeve=average(limbs.flatMap(v=>Array.from({length:16},(_,i)=>at(v.shoulder,v.elbow,.12+.42*i/16))),shirt)
 const shoes=average(limbs.flatMap(v=>Array.from({length:11},(_,i)=>[v.ankle[0]+(i%4-1.5)*.024*waist,v.ankle[1]+(.062+i*.002)*fore])),[199,205,199])
 const top=average(Array.from({length:18},(_,i)=>facePt((i%9/8-.5),-1.303-i%4*.051)),[35,30,27])
 const hair=top.map(v=>clamp(v,15,81))
 const collar=average(Array.from({length:36},(_,i)=>rect(.5+(i%2?1:-1)*(.138+.058*(i%7)/6),.034+.054*(i%9)/8)),shirt)
 const cuff=average(limbs.flatMap(v=>Array.from({length:16},(_,i)=>at(v.elbow,v.wrist,.789+.131*i/16))),sleeve)
 const bands=Array.from({length:10},(_,j)=>average(Array.from({length:52},(_,i)=>rect(.5+(i%2?1:-1)*(.214+.106*(i%7)/6),(j+.08+.82*(i%9)/8)*.1)),shirt))
 const parts=[skin,shirt,sleeve,sleeve,pants,pants]
 for(let index=0;index<6;index++){
  const [px,py,w,h]=chart[index],rgb=parts[index]
  for(let y=0;y<h;y++){
   const v=(y+.5)/h
   let left,right
   if(index===1){left=rect(.013,v);right=rect(.987,v)}
   else if(index>=2){
    const arm=index<4,limb=limbs[index%2],[a,b,c]=arm?[limb.shoulder,limb.elbow,limb.wrist]:[limb.hip,limb.knee,limb.ankle]
    const pos=v<.51?at(a,b,v/.51):at(b,c,(v-.51)/.49)
    const r=arm?chest*mix(.11,.059,v):waist*mix(.162,.083,v)
    left=[pos[0]-r,pos[1]];right=[pos[0]+r,pos[1]]
   }
   for(let x=0;x<w;x++){
    const u=(x+.5)/w,q=((py+y)*1024+px+x)*4
    let X,Y,valid=1,opacity=1
    if(index===0){
     const t=(v-.4)*3.65,blend=ramp(t,.06,1.105)*(1-ramp(t,1.175,1.922))
     const a=(u-.5)*2.636+(align?uM*.49*blend:0),b=t+correctLip*blend
     X=cx+dx*a-dy*b;Y=cy+dy*a+dx*b
     opacity=1-ramp((a/1.119)**2+((b-.266)/1.671)**2,.66,1.04)
     valid=opacity*mask(X,Y)
     // 完全透明像素也清空，防止保存后能读出背景。
     if(valid<.004)continue
    }else{
     X=mix(left[0],right[0],u);Y=mix(left[1],right[1],u)
     valid=mask(X,Y)
     if(index===1){
      const side=1-ramp(abs(u-.5),.381,.497)
      valid*=side*(1-(1-ramp(abs(u-.5),.106,.237))*(1-ramp(v,.016,.114)))
     }else valid*=.714*(1-ramp(abs(u-.5),.322,.5))
    }
    const sx=clamp(X,0,W-1.001),sy=clamp(Y,0,H-1.001),xi=sx|0,yi=sy|0,ox=sx-xi,oy=sy-yi
    const head=4*(yi*W+xi)
    for(let i=0;i<3;i++){
     const t=head+i,ch=mix(mix(data[t],data[t+4],ox),mix(data[t+4*W],data[t+4*W+4],ox),oy)
     // 小幅补偿全身照双线性放大损失的细节，保留原来的明暗，避开轮廓边缘。
     if(!index&&valid>.74&&xi>0&&yi>0&&xi<W-2&&yi<H-2){
      const j=t+4*(ox>=.5?1:0)+4*W*(oy>=.5?1:0)
      const avg=.25*(data[j-4]+data[j+4]+data[j-4*W]+data[j+4*W])
      input[q+i]=ch+clamp((ch-avg)*.414,-13,13)
     }else input[q+i]=mix(rgb[i],ch,index?valid:1)
    }
    input[q+3]=index?255:255*valid
   }
  }
 }
 const short=sleeve.every((v,i)=>abs(v-skin[i])<39)||limbs.filter(v=>{
  const p=at(v.elbow,v.wrist,.53)
  return skin.every((s,k)=>abs(get(...p.slice(0,2),k)-s)<38)
 }).length>0
 return {ink:input,palette:{skin,shirt,sleeve,pants,shoes,hair,bands,collar,cuff},short}
}
function bake(canvas,fit){
 const {width:W,height:H}=canvas
 const err=usable(fit.points,W,H);if(err)throw Error(err)
 const {ink,palette,short}=bakePixels(canvas.getContext('2d').getImageData(0,0,W,H).data,W,H,fit)
 const page=document.createElement('canvas')
 page.width=page.height=1024
 page.getContext('2d').putImageData(new ImageData(ink,1024,1024),0,0)
 return {page,palette,short,detail:round(8*ramp(dist(fit.points[0],fit.points[1]),18,66))/8}
}


// 回到同一套带蒙皮权重的实心头身。附加发束由封闭截面扫掠成网格，随头和颈转动。
const sizes=[3,3,4,4,2,4]
let shape=null
function fields(bin){
 const [magic,n,len]=new Uint32Array(bin,0,3)
 if(magic!==0x31414c4a||bin.byteLength!==16+n*80+len*4)throw Error('校友模型损坏')
 let byte=16
 const data=sizes.map(k=>{let p=new Float32Array(bin,byte,n*k);byte+=n*k*4;return p})
 return {n,len,data,indices:new Uint32Array(bin,byte,len)}
}
function correct(n,data,indices){
 if(!shape){
  const raw=atob(scope.JLClassmate);shape=new Int8Array(raw.length)
  for(let j=0;j<raw.length;j++)shape[j]=raw.charCodeAt(j)
 }
 const [p,no,col]=data,end=shape.length/3
 if(n<end||round(col[(end-1)*4+3]*255)!==14)throw Error('此版脸型与旧网格不匹配，请刷新')
 for(let j=0;j<shape.length;j++){
  p[j]+=shape[j]/4096
 }
 // 重新积累变形后的面法线。通过和基准方向比较避免锐缘或眼球的反向三角形。
 const temp=new Float32Array(shape.length)
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
  if(a>=temp.length||b>=temp.length||c>=temp.length)continue
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
  const dx=y*w-z*v,dy=z*u-x*w,dz=x*v-y*u
  for(const k of [a,b,c]){temp[k]+=dx;temp[k+1]+=dy;temp[k+2]+=dz}
 }
 for(let j=0;j<temp.length;j+=3){
  const h=hypot(temp[j],temp[j+1],temp[j+2])
  if(h>1e-9&&no[j]*temp[j]+no[j+1]*temp[j+1]+no[j+2]*temp[j+2]>0){
   for(let k=j;k<j+3;k++)no[k]=temp[k]/h
  }
 }
}
function strands(hair,dyed){
 const P=[],N=[],C=[],J=[],T=[],Q=[],I=[]
 const color=dyed||[34,28,28]
 function strand(list,Ns,phase=0,gloss=1,silk=false){
  const base=P.length/3
  for(let j=0;j<list.length;j++){
   const [x,y,z,w,d]=list[j],t=j/(list.length-1),up=list[max(0,j-1)],lo=list[min(list.length-1,j+1)]
   const h=-min(-.00001,lo[2]-up[2]),a=(lo[0]-up[0])/h,b=(lo[1]-up[1])/h,dr=(lo[3]-up[3])/h,dd=(lo[4]-up[4])/h
   for(let i=0;i<=Ns;i++){
    const u=i/Ns,o=2*PI*u+.184*sin(PI*t+phase),c=cos(o),s=sin(o),r=1+.034*sin(7*o+phase+t*4)+.017*sin(11*o+phase)
    const q=(.84+.12*sin(7*o+t*2)+.073*cos(5*o+phase))*gloss
    P.push(x+w*c*r,y+d*s*r,z)
    const nx=c*d,ny=s*w,nz=nx*(a+dr*c)+ny*(b+dd*s),f=max(1e-10,hypot(nx,ny,nz))
    N.push(nx/f,ny/f,nz/f)
    if(silk)C.push(.125,.291,.338,3/255)
    else C.push(color[0]*q/255,color[1]*q/255,color[2]*q/255,4/255)
    J.push(3,2,.18*ramp(1.7-z,0,.126),0);T.push(u,1-t);Q.push(0,0,0,0)
    if(i&&j){
     const k=base+j*(Ns+1)+i
     I.push(k-Ns-2,k-1,k,k-Ns-2,k,k-Ns-1)
    }
   }
  }
 }
 if(hair==='tie'){
  strand([[-.092,0,1.904,.004,.004],[-.121,0,1.882,.031,.034],[-.152,.002,1.857,.039,.034],[-.166,.004,1.812,.044,.048],[-.181,.008,1.771,.038,.047],[-.192,.011,1.724,.038,.04],[-.198,.016,1.68,.032,.032],[-.194,.024,1.63,.029,.027],[-.179,.033,1.572,.018,.017],[-.166,.041,1.543,.002,.002]],22)
  strand([[-.115,0,1.891,.025,.033],[-.128,0,1.883,.037,.04],[-.144,.001,1.865,.033,.037],[-.147,.002,1.86,.03,.032]],18,0,1,true)
  for(let i=0;i<7;i++){
   const o=i*.897
   strand(Array.from({length:9},(_,j)=>{
    const t=j/8,s=sin(PI*t),w=.006+.011*s
    return [-.141-.051*s+.031*cos(o+1.1*t),.014*t+.034*sin(o+.71*t),1.868-(.294+.028*cos(o*2.71))*t,j===8?.0006:w,j===8?.0006:w*.627]
   }),8,o,.914+.16*sin(o*3))
  }
 }else if(hair==='bob'){
  for(let j=0;j<22;j++){
   const a=1.064+4.156*j/21
   strand(Array.from({length:9},(_,i)=>{
    const t=i/8,s=sin(PI*t),n=a+.076*s*cos(a),r=.928+.172*s-.076*t*t
    return [-.013+.106*cos(n)*r-.011*t,.089*sin(n)*r,1.886-t*(.292+.03*cos(a*3.2)+.012*sin(a*11)+.032*sin(j*3.8)),.017*(1-t**3)+.001,.02*(1-t**3)+.001]
   }),8,a,1.014+.2*sin(a*19))
  }
 }
 if(hair==='bob'||hair==='tie')for(const s of [-1,1]){
  strand([[.067,.042*s,1.907,.006,.003],[.08,.06*s,1.887,.018,.011],[.059,.071*s,1.859,.016,.013],[.045,.079*s,1.82,.012,.009],[.044,.08*s,1.78,.006,.007],[.049,.075*s,1.749,.003,.002],[.042,.076*s,1.731,.0006,.0007]],10,s,.99)
  for(let l=0;l<4;l++){
   const u=.005*l,d=l*.005
   strand([[.071,.025*s,1.92,.007,.005],[.079+u,(.041-u)*s,1.902,.022,.018],[.074+d,.059*s,1.887,.016,.011],[.067+d,.069*s,1.862,.008,.008],[.052+u,.076*s,1.831-d,.004,.003],[.046+u,.079*s,1.809-1.57*d,.0004,.0004]],8,s+l,.893+.064*l)
  }
 }
 return {n:P.length/3,data:[P,N,C,J,T,Q],indices:I}
}
function reshape(bin,choice){
 const {n,len,data,indices}=fields(bin)
 if(choice.sex==='f')correct(n,data,indices)
 const atlas=choice.surface,colors=atlas?.palette
 const personal=!!atlas&&!choice.school
 const extras=strands(choice.hair,colors?.hair)
 const [p,no,rgb,b,uv]=data
 for(let i=0;i<n;i++){
  const k=i*4,j=i*3,tag=round(255*rgb[k+3]),bone=round(b[k]),x=p[j],y=p[j+1],z=p[j+2]
  const body=ramp(z,.84,1.11)*(1-ramp(z,1.5,1.65))
  const sex=choice.sex==='f'
  const bulk=clamp(choice.width||1,.889,1.141)
  if(bone<2||bone===10||bone===13){
   let pull=(sex?-.093:0)+(bulk-1)
   p[j]*=1+body*pull*.72
   p[j+1]*=1+body*pull*(bone<2?1:.835)
  }else if(bone===11||bone===14||bone===12||bone===15||bone>15){
   p[j+1]*=1+body*((sex?-.093:0)+(bulk-1))*.83
  }
  if(tag===4){
   if(choice.hair!=='crop'){
    const a=ramp(x,.032,.111)*(1-ramp(z,1.832,1.924))
    const part=Math.exp(-(((y+.014)/.043)**2))*a
    p[j]-=.012*part+.005*a
    p[j+1]=y*1.024+.012*Math.tanh((y+.014)*91)*a
    p[j+2]+=.034*part+a*.008
   }
   if(colors)for(let t=0;t<3;t++)rgb[k+t]=clamp(rgb[k+t]*.527+.473*colors.hair[t]/255)
  }else if(tag===1){
   if(colors)for(let t=0;t<3;t++){
    const base=[.798,.587,.507][t]
    rgb[k+t]=clamp(rgb[k+t]*mix(1,colors.skin[t]/(255*base),.886))
   }
  }else if(personal&&tag!==14){
   const arm=bone===10||bone===11||bone===13||bone===14
   const leg=bone===0||bone===4||bone===5||bone===7||bone===8
   const shoe=bone===6||bone===9
   const side=y>0?1:0
   const ch=leg?4+side:arm?2+side:1
   const [sx,sy,sw,sh]=chart[ch]
   const u=arm?.5+x/.16:leg?.5+(y-(side?1:-1)*.108)/.207:.5+y/.431
   const v=arm?(1.583-z)/.619:leg?(.996-z)/.883:(1.609-z)/.661
   const front=leg?ramp(x,-.037,.017):arm?ramp(x,-.056,.026):ramp(x,-.008,.084)
   const band=clamp(v*10-.5,0,9),n=Math.floor(band),bands=colors.bands
   const edge=colors.collar&&tag!==7&&bone===1&&z>1.533&&abs(y)<.109
   const seed=shoe?colors.shoes:leg?colors.pants:arm?(colors.cuff&&z<1.012?colors.cuff:colors.sleeve)
     :edge?colors.collar:!bands?colors.shirt:bands[n].map((x,t)=>mix(x,bands[min(n+1,9)][t],band-n))
   // 预乘混合量另存于上衣/裤片的材质类别中。鞋带和脚底保留构造。
   const dye=shoe?(tag===3?.47:.84):1
   for(let t=0;t<3;t++)rgb[k+t]=mix(rgb[k+t],seed[t]/255,dye)
   if(!shoe){
    uv[i*2]=(sx+clamp(u,.015,.985)*sw)/1024
    uv[i*2+1]=(sy+clamp(v,.01,.99)*sh)/1024
    rgb[k+3]=7/255
    // 此处服装没有面部形变。把朝向混合量放在空闲的 delta 分量。
    data[5][k]=edge?front*.119:bone===0?0:front;data[5][k+1]=data[5][k+2]=0;b[k+3]=0
   }
  }
 }
 if(!extras.n)return bin
 const count=n+extras.n,N=len+extras.indices.length,final=new ArrayBuffer(16+80*count+4*N)
 new Uint32Array(final,0,4).set([0x31414c4a,count,N,1])
 const out=fields(final)
 for(let i=0;i<6;i++){out.data[i].set(data[i]);out.data[i].set(extras.data[i],n*sizes[i])}
 out.indices.set(indices)
 for(let i=0;i<extras.indices.length;i++)out.indices[len+i]=n+extras.indices[i]
 return final
}
function imprint(choice,uniform){
 if(!choice.surface)return uniform
 if(!choice.school)return choice.surface.page
 const cv=document.createElement('canvas')
 cv.width=cv.height=1024
 const g=cv.getContext('2d')
 g.drawImage(choice.surface.page,0,0,390,390,0,0,390,390)
 if(uniform)g.drawImage(uniform,400,0,624,624)
 return cv
}
function style(s={}){
 s=s||{}
 return {sex:s.sex==='f'?'f':'m',hair:['bob','tie','crop'].includes(s.hair)?s.hair:'crop',
  width:Number.isFinite(s.width)?clamp(s.width,.889,1.141):1,height:Number.isFinite(s.height)?clamp(round(s.height),150,196):177,
  school:s.school!==false}
}
function safe(s){
 const out=style(s)
 if(s.surface&&s.keep&&/^[0-9a-f]{16}$/.test(s.key))out.savedKey=s.key
 return out
}
scope.JLPortrait={style,safe,template,anchors,usable,photoHeader,photoLimits,decode,scanSize,find,bakePixels,bake,reshape,fields,chart,imprint}
})(typeof window==='undefined'?globalThis:window)


;
/* 校园角色的轻量蒙皮。球场动作包单独加载。更衣室直接借用同一个画布，不开第二套 WebGL。 */
(function(scope){
'use strict'
const {sin,cos,sqrt,exp,hypot,floor,abs,min,max,atan2,PI}=Math
const {clamp,wrap}=JLPhysics
const TAU=PI*2
const $=id=>document.getElementById(id),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const fade=(x,y,t)=>x+t*(y-x),ramp=(x,l,h)=>smooth((x-l)/(h-l))
const stamp=[4,5,6,7,8],lengths={scoop:2.054,miss:1.248,feed:1.485,door:.808,wave:1.82,look:1.96,laugh:6.54}
const frog=id=>id===4||id===5||id===7
const empty=[0,0,0],noFace=[0,0,0,0]
function dispose(g,m){
 if(!m)return
 g.deleteBuffer(m.base);g.deleteBuffer(m.tri);g.deleteVertexArray(m.vao)
 if(m.imprint)g.deleteTexture(m.imprint)
}
function mesh(g,bin,sleeves=false,summer=false){
 const [magic,n,len]=new Uint32Array(bin,0,3)
 if(magic!==0x31414c4a||bin.byteLength!==16+80*n+len*4)throw Error('角色文件校验失败')
 const m={base:g.createBuffer(),tri:g.createBuffer(),vao:g.createVertexArray(),len}
 g.bindVertexArray(m.vao);g.bindBuffer(g.ARRAY_BUFFER,m.base)
 g.bufferData(g.ARRAY_BUFFER,new Uint8Array(bin,16,n*80),g.STATIC_DRAW)
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.tri)
 const tris=new Uint32Array(bin,16+n*80,len)
 if(sleeves){
  // 身体和手臂共用顶点，第一视角只在捧鱼时绘制袖口、手和手指。骨架 10–25 属于上肢。
  const joints=new Float32Array(bin,16+n*40,n*4),ids=new Uint32Array(len)
  const tint=new Float32Array(bin,16+n*24,n*4)
  let a=0
  for(let k=0;k<len;k+=3){
   if(joints[tris[k]*4]<10||joints[tris[k+1]*4]<10||joints[tris[k+2]*4]<10)continue
   if(summer&&Math.round(tint[tris[k]*4+3]*255)===2)continue
   ids[a++]=tris[k];ids[a++]=tris[k+1];ids[a++]=tris[k+2]
  }
  m.arms=a
  g.bufferData(g.ELEMENT_ARRAY_BUFFER,(len+a)*4,g.STATIC_DRAW)
  g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,0,tris)
  if(a)g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,len*4,ids,0,a)
 }else g.bufferData(g.ELEMENT_ARRAY_BUFFER,tris,g.STATIC_DRAW)
 let offset=0
 for(let [i,size]of [3,3,4,4,2,4].entries()){
  g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,0,offset);offset+=n*size*4
 }
 g.bindVertexArray(null)
 return m
}
async function crest(id){
 if(id===5)return null
 const s=await JLRender.loadFile('mate-crest'+id)
 if(scope.JLHttp?.picture&&(id===4||id===6))return scope.JLHttp.picture(s)
 const im=new Image()
 im.src=scope.JLHttp?s:'data:image/png;base64,'+s
 await im.decode()
 return im
}
function texture(g,im){
 const tex=g.createTexture()
 g.activeTexture(g.TEXTURE11);g.bindTexture(g.TEXTURE_2D,tex)
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
 if(im)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im)
 else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4))
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.generateMipmap(g.TEXTURE_2D);g.bindTexture(g.TEXTURE_2D,null)
 return tex
}
function unpack(bin){
 const [len,first]=new Uint32Array(bin,0,2)
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,8,len)))
 return {...meta,n:meta.pivots.length,s:new Int16Array(bin,first)}
}
// 校园步态在角色局部计算，支撑脚落点保存在校园米制坐标中。
// 动作只读玩家的实际位移和跳跃抛物线，不接管摇杆、路线、镜头和碰撞。
// 换装时各取一只鞋的低点。位置相对对应踝骨，保留两侧不同的造型与轻量模型。
// 公开常用模型里 z ≤ 78 mm 的点都只绑在第 6 或 9 根骨，参见 鞋底.py。
function loadSole41(bin,rig){
 const n=new Uint32Array(bin,0,2)[1],pts=new Float32Array(bin,16,3*n)
 const feet=[[],[]]
 for(let j=0;j<pts.length;j+=3){
  if(pts[j+2]>.078)continue
  const side=pts[j+1]<0?0:1,origin=rig.pivots[side?9:6]
  feet[side].push(pts[j]-origin[0],pts[j+1]-origin[1],pts[j+2]-origin[2])
 }
 return feet.map(shape=>new Float32Array(shape))
}
const walk40=(()=>{
const {sin,cos,hypot,PI,floor,min,max,abs,sqrt,exp}=Math
const TAU=2*PI,UP=[0,0,1],X=[1,0,0],Y=[0,1,0],ZERO=[0,0,0]
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t
const smooth=t=>(t=clamp(t),t*t*(3-2*t)),ramp=(x,a,b)=>smooth((x-a)/(b-a))
const wrap=a=>a-TAU*floor((a+PI)/TAU)
const damper=(x,y,d)=>x+(y-x)*(1-exp(-d))
const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t]
const sum=(a,b,c)=>[a[0]+b[0]+c[0],a[1]+b[1]+c[1],a[2]+b[2]+c[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dist=(a,b=ZERO)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const len=a=>hypot(a[0],a[1],a[2]),fl=a=>hypot(a[0],a[1])
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
const norm=(a,b=X)=>{let r=len(a);return r<.000001?b.slice():mul(a,1/r)}
const flat=a=>[a[0],a[1],0],dir=a=>[cos(a),sin(a),0]
const left=a=>[-sin(a),cos(a),0],ang=a=>Math.atan2(a[1],a[0])
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const turn=(v,a)=>{const x=cos(a),y=sin(a);return [v[0]*x-v[1]*y,v[0]*y+v[1]*x,v[2]]}
const local=(p,a,x,y=0,z=0)=>[p[0]+x*cos(a)-y*sin(a),p[1]+x*sin(a)+y*cos(a),p[2]+z]
function rotate(v,n,t){return sum(mul(v,cos(t)),mul(cross(n,v),sin(t)),mul(n,(1-cos(t))*dot(v,n)))}
function limit(v,s){return len(v)>s?mul(v,s/len(v)):v}
// 列向量，右手正交。手掌的 +Z 朝指尖，+X 是掌心外法线。
function basis(p,x=X,y=Y,z=UP){return {x,y,z,p}}
function axis(p,z,guide=X){
 const u=norm(z,UP)
 let v=cross(u,guide)
 if(len(v)<.00001)v=cross(u,abs(u[0])>.91?Y:X)
 v=norm(v)
 return basis(p,cross(v,u),v,u)
}
function yaw(p,a,rise=0,tilt=0){
 let x=dir(a),y=left(a),z=UP
 if(rise){x=add(mul(x,cos(rise)),UP,-sin(rise));z=cross(x,y)}
 if(tilt){y=rotate(y,x,tilt);z=cross(x,y)}
 return basis(p,x,y,z)
}
function vec(b,a){return sum(mul(b.x,a[0]),mul(b.y,a[1]),mul(b.z,a[2]))}
const point=(b,p)=>add(b.p,vec(b,p)),at=(b,x,y,z)=>point(b,[x,y,z])
function invVec(b,a){return [dot(b.x,a),dot(b.y,a),dot(b.z,a)]}
function localB(b,p){return invVec(b,sub(p,b.p))}
function relative(parent,child){return basis(localB(parent,child.p),invVec(parent,child.x),invVec(parent,child.y),invVec(parent,child.z))}
function combine(a,b){return basis(point(a,b.p),vec(a,b.x),vec(a,b.y),vec(a,b.z))}
function inverse(a){return basis(invVec(a,mul(a.p,-1)),invVec(a,X),invVec(a,Y),invVec(a,UP))}
function mat(b,v=new Float32Array(16),start=0){
 let j=start
 for(let a of [b.x,b.y,b.z,b.p]){v[j++]=a[0];v[j++]=a[1];v[j++]=a[2];v[j++]=0}
 v[j-1]=1;return v
}
function quat(b){
 const {x:X,y:Y,z:Z}=b
 let x,y,z,w,s,t=X[0]+Y[1]+Z[2]
 if(t>0){s=sqrt(t+1)*2;w=.25*s;x=(Y[2]-Z[1])/s;y=(Z[0]-X[2])/s;z=(X[1]-Y[0])/s}
 else if(X[0]>Y[1]&&X[0]>Z[2]){s=sqrt(1+X[0]-Y[1]-Z[2])*2;w=(Y[2]-Z[1])/s;x=.25*s;y=(Y[0]+X[1])/s;z=(Z[0]+X[2])/s}
 else if(Y[1]>Z[2]){s=sqrt(1+Y[1]-X[0]-Z[2])*2;w=(Z[0]-X[2])/s;x=(Y[0]+X[1])/s;y=.25*s;z=(Z[1]+Y[2])/s}
 else{s=sqrt(1+Z[2]-X[0]-Y[1])*2;w=(X[1]-Y[0])/s;x=(Z[0]+X[2])/s;y=(Z[1]+Y[2])/s;z=.25*s}
 return [x,y,z,w]
}
function bones2(src,goal,pole,ab,bc){
 const v=sub(goal,src),u=norm(v,UP),L=clamp(len(v),abs(ab-bc)+.00026,ab+bc-.00019)
 const x=(ab*ab-bc*bc+L*L)/(2*L)
 const normal=norm(cross(u,pole),abs(u[2])<.81?norm(cross(u,UP)):Y),q=cross(normal,u)
 const mid=add(add(src,u,x),q,sqrt(max(.000001,ab*ab-x*x)))
 return [mid,add(src,u,L)]
}
// 非均匀三次曲线。每行第一列为拍点，其余列为通道，最后一拍的切线平缓收住。
function curve(keys,t){
 let k=0
 if(t<=keys[0][0])return keys[0].slice(1)
 if(t>=keys.at(-1)[0])return keys.at(-1).slice(1)
 while(keys[k+1][0]<t)k++
 const a=keys[k],b=keys[k+1],l=keys[k-1]||a,r=keys[k+2]||b
 const d=b[0]-a[0],u=(t-a[0])/d,s=u*u*(3-2*u),m=u*(1-u)*(1-u),n=-u*u*(1-u)
 const res=[]
 for(let i=1;i<a.length;i++){
  const ma=l===a?0:(b[i]-l[i])*d/(b[0]-l[0]),mb=b===r?0:(r[i]-a[i])*d/(r[0]-a[0])
  res.push(lerp(a[i],b[i],s)+m*ma+n*mb)
 }
 return res
}

const femur=.476,shin=.473,hipSide=.106,arm=.343,fore=.304,chestZ=.551,shoulder=.213
const layout=[['Hips',-1],['Spine',0],['Neck',1],['Head',2],
 ['RightUpLeg',0],['RightLeg',4],['RightFoot',5],['LeftUpLeg',0],['LeftLeg',7],['LeftFoot',8],
 ['RightArm',1],['RightForeArm',10],['RightHand',11],['LeftArm',1],['LeftForeArm',13],['LeftHand',14]]
for(let [side,parent]of [['Right',12],['Left',15]])for(let d of ['Index','Middle','Ring','Pinky','Thumb'])layout.push([side+d,parent])
const sides=[-1,1]
const rootIndex=s=>s<0?4:7,armIndex=s=>s<0?10:13,digitsIndex=s=>s<0?16:21
const lengths=[.093,.1,.094,.074,.067]
function fingerRoot(s,j){
 if(j===4)return [.006,-.039*s,.043]
 return [.001,(j-1.5)*s*.0226,.099-(j===3?.011:j===0?.005:0)]
}
function fingers(hand,s,roll,spread,grip=0){
 const data=[]
 for(let j=0;j<5;j++){
  const thumb=j===4,off=fingerRoot(s,j)
  let v=thumb?norm([.213+grip*.089,-s*(1.013+.491*grip-.41*roll),.876]):norm([.074+.431*roll+j*.023,s*(j-1.5)*(.047+spread*.169),1])
  const n=thumb?norm([.482,s*.811,.34]):X
  data.push(axis(point(hand,off),vec(hand,v),vec(hand,n)))
 }
 return data
}
const baseRig={femur,shin,hipSide,arm,fore,chestZ,shoulder}
const milkRig={femur:.309,shin:.318,hipSide:.185,arm:.361,fore:.336,chestZ:.635,shoulder:.357,round:true}
const getRig=id=>id===4||id===5||id===7?milkRig:baseRig
function restPose({femur,shin,hipSide,arm,fore,chestZ,shoulder,round}){
 const center=[0,0,.103+femur+shin]
 let a=[basis(center),basis(center),basis(add(center,UP,chestZ+(round?.151:.022))),basis(add(center,UP,chestZ+(round?.386:.205)))]
 for(let s of sides){
  const hip=add(center,Y,hipSide*s),knee=add(hip,UP,-femur),boot=add(knee,UP,-shin)
  const start=add(add(center,UP,chestZ),Y,shoulder*s),elbow=add(start,UP,-arm),wrist=add(elbow,UP,-fore)
  let k=rootIndex(s),i=armIndex(s)
  a[k]=basis(hip);a[k+1]=basis(knee);a[k+2]=basis(boot)
  a[i]=basis(start);a[i+1]=basis(elbow);a[i+2]=axis(wrist,mul(UP,-1),mul(Y,-s))
  let f=digitsIndex(s)
  fingers(a[i+2],s,0,0).forEach((b,j)=>a[f+j]=b)
 }
 return a
}
for(const def of [baseRig,milkRig]){
 def.bind=restPose(def);def.invBind=def.bind.map(inverse)
}

const {atan2}=Math
const pulse=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c))
const warm=new WeakMap()
const toePivot=(p,id)=>(p<0?-.089:id===5?.273:frog(id)?.242:.208)*(1-cos(p))+.093*sin(p)
// 鞋跟、前掌与鞋尖的局部支撑线，取自 21 级校服模型及原版奶蛙脚底。
function heel(id,p,r){
 const a=sin(p),b=cos(p),edge=.041*abs(sin(r))
 if(id===5)return max(-.038*a+.101*b,.264*a+.103*b,.275*a+.102*b,.283*a+.095*b)+.022*abs(sin(r))
 const x=frog(id)?1.163:1
 return max(-.09*x*a+.102*b,.081*x*a+.104*b,.154*x*a+.098*b,.198*x*a+.09*b,.22*x*a+.08*b)+edge
}
const small=(a,b,k)=>min(a,b)-.25*k*max(0,1-abs(a-b)/k)**2
const loop=x=>x-floor(x)
const world=(s,v)=>add(s.p,turn(mul(v,s.h),s.a))
const model=(s,v)=>mul(turn(sub(v,s.p),-s.a),1/s.h)
const damp=(x,y,rate,dt)=>lerp(x,y,1-exp(-dt*rate))
// 临界阻尼解析解。突然刹停或反摇杆时，身体相对落点保留上一瞬的速度，再收回重心。
// 仅影响角色蒙皮。运动、相机和碰撞沿用实际玩家坐标。
function absorb(q,key,v,k,dt){
 const it=q[key]||(q[key]={x:0,vel:v,d:0})
 const impulse=it.d+it.vel-v,blend=impulse+k*it.x,fade=exp(-k*dt)
 it.vel=v;it.x=(it.x+blend*dt)*fade;it.d=(impulse-k*blend*dt)*fade
 return it.x
}
function newState(f,w,c){
 const r=getRig(f?4:6)
 return {f,r,clock:c.clock,aim:c.face,stage:.243,feet:[{},{}],speed:0,rate:0,motion:0,fast:0,
  turn:0,slope:0,rise:0,walk:false,contact:-9,edge:0,fall:0,landing:1,jumping:false,drive:0,stop:0,
  buffer:new Float32Array(7*26)}
}
// 成品楼梯的连续碰撞面比踏板总长多 14 mm。普通折返梯按 components.stairs，
// 特殊段数按 hall、kterrace、arena、teaching、history、humanstairs 和 lakeside 的 flight 参数。
function count41(b){
 const mm=Math.round(2000*b.w)
 switch(mm){
  case 4434:case 4398:return 12
  case 10783:return 27
  case 6509:return 24
  case 3510:return max(8,Math.round(b.h/.165))
  case 2460:case 1829:return 6
  case 2055:return 7
  case 1147:return 4
  case 1625:case 1890:case 2232:return 5
  case 1076:return 3
  case 4390:return 8
  case 5774:return 12
 }
 return max(9,Math.round(b.h/.165))
}
// 仅读取附近高度，不能调用会把脚下楼板写回 Walk.deck 的 ground()。
// 只改逆运动学目标。把每只鞋的低点投影到梯段方向和竖直方向。
// yaw 的基向量已包含踝的俯仰与外翻。根部上移 2 mm 与 Cast.animate 的绘制位置一致。
function pressure41(flight,position,foot,y,pitch,roll,blade,leg,dt,free,motion,slope,walk){
 if(!blade?.length)return
 const {b,len,step,rise}=flight,A=position.a+y
 const cs=cos(A),sn=sin(A),u=b.c*cs+b.s*sn,v=b.s*cs-b.c*sn
 const ca=cos(pitch),sa=sin(pitch),cr=cos(roll),sr=sin(roll),h=position.h
 const X=u*ca*h,Y=(u*sa*sr+v*cr)*h,Z=(u*sa*cr-v*sr)*h
 const dz1=sa*h,dz2=ca*sr*h,dz3=ca*cr*h
 const P=world(position,foot)
 const x=(P[0]-b.x)*b.c+(P[1]-b.y)*b.s+len/2+.0115
 const near=1-ramp(abs(x-clamp(x,0,len)),.264,.616)
 if(near<.001)leg.trim41=0
 // 东阶从 z=0 建模，首级外的实际地面由场地给出。terrain 不改 Walk.deck。
 const base=b.z===0&&x<.5?(walk.terrain?.(P[0],P[1])??.025):b.z
 const count=len/step
 let gap=10,lead=-10,brake=0
 for(let j=0;j<blade.length;j+=3){
  const l=blade[j],w=blade[j+1],z=blade[j+2]
  const t=x+l*X+w*Y+z*Z,i=clamp(floor(t/step)+1,0,count)
  const ground=i?b.z+rise*i:base
  const d=P[2]+.002-l*dz1+w*dz2+z*dz3-ground
  gap=min(gap,d)
  lead=max(lead,t)
  if(t>=0&&t<len&&d<-.006){
   const depth=t-(i-1)*step
   brake=max(brake,(depth+.001)*(1-ramp(depth,.018,.045))*ramp(-d,.006,.019))
  }
 }
 const old=leg.trim41||0
 const touch=motion?1-ramp(free,.001,.035):0
 // 还未过踏沿时先让开。预测落点高悬时，只将平放的鞋移向近处的踏面。
 const edge=Math.ceil(lead/step)*step-lead
 const last=leg.back41||0
 // 正向上阶、脚尖略翘时，若鞋已接近下一踏沿，保持该落点直至脚掌滚过边缘。
 // 低帧率时同一脚会从踏前直达支撑期，不能等到高度差超过 112 mm 才迈过去。
 const planted=leg.fixed&&u>.8&&edge<.023&&((gap>.088&&pitch<-.074)||last>0)
 const ready=planted||(gap>.112&&pitch<.105)
 const align=motion&&lead>0&&lead<len&&ready&&edge<.032&&touch>.5?edge+.005:0
 const nudge=max(last-dt*1.5,min(align-brake,last+dt*.47))
 leg.back41=nudge
 if(nudge){
  // 水平位移可能跨过立面，按位移后的位置重新逐点检查高度。
  gap=10
  const shift=turn([b.c*nudge,b.s*nudge,0],-position.a)
  foot[0]+=shift[0]/h;foot[1]+=shift[1]/h
  for(let j=0;j<blade.length;j+=3){
   const l=blade[j],w=blade[j+1],z=blade[j+2]
   const t=x+nudge+l*X+w*Y+z*Z,i=clamp(floor(t/step)+1,0,count)
   gap=min(gap,P[2]+.002-l*dz1+w*dz2+z*dz3-(i?b.z+rise*i:base))
  }
 }
 // 下行时先让支撑脚探到下级。抬脚腾空沿用原动作，过渡过程中仍保留切入上限。
 const lower=.009+.123*ramp(-slope,.065,.27)
 const correction=max(-gap-.004,old+clamp(-clamp(gap-.009,0,lower)*touch-old,-dt*.69,dt*.86))
 leg.trim41=correction
 foot[2]+=correction/h
}
function flight41(w,p){
 if(!w.d?.near)return null
 let best=null,dist=.382
 for(const b of w.d.near(p[0],p[1])){
  if(b.tag!==1||b.h<.05||b.z>p[2]+.19||b.z+b.h<p[2]-.19)continue
  const dx=p[0]-b.x,dy=p[1]-b.y
  if(abs(dy*b.c-dx*b.s)>b.d+.073)continue
  const len=b.w*2-.014,x=dx*b.c+dy*b.s+len/2
  if(x<-.81||x>len+.81)continue
  const nearest=clamp(x,0,len)
  const gap=abs(b.z+b.h*nearest/len-p[2])
  if(gap>.153||gap+.37*abs(x-nearest)>dist)continue
  const n=count41(b)
  dist=gap+.37*abs(x-nearest)
  best={b,len,x,step:len/n,rise:b.h/n}
 }
 return best
}
// 脚掌进入下一级之前先提起，落地后由前掌和后跟中更高的踏面承重。
// 由 21 级鞋底和奶蛙模型的支撑轮廓取样。长度相对各自脚踝，不改绑定姿势。
const shoes41=[
 [-.102,.012,.098,-.086,.026,.102,.075,.069,.104,.098,.073,.084,.154,.059,.098,.198,.041,.09,.22,.014,.08],
 [-.12,.014,.091,-.105,.038,.102,.083,.089,.104,.114,.094,.084,.179,.072,.098,.23,.051,.09,.257,.016,.074],
 [-.09,.009,.065,-.038,.046,.101,.174,.063,.101,.244,.095,.087,.265,.065,.103,.275,.039,.102,.285,.012,.093]
]
// 停稳时把鞋掌中心让到所在一级的内部，避开竖直踏沿。位移只在收步阶段发生。
function center41(flight,position,foot,neutral,yawS,id,since,leg,moving,time){
 if(moving){
  if(leg.rest41){
   const w=1-ramp(time,0,.18)
   foot[0]+=w*leg.rest41[0];foot[1]+=w*leg.rest41[1]
  }
  return
 }
 leg.rest41=null
 const {b,len,step}=flight
 const P=world(position,neutral),heading=position.a+yawS
 const d=(P[0]-b.x)*b.c+(P[1]-b.y)*b.s+len/2
 const dot=cos(heading)*b.c+sin(heading)*b.s
 const mid=d+.012+position.h*dot*(id===5?.106:frog(id)?.07:.063)
 if(mid<0||mid>len)return
 let dist=clamp((floor(mid/step)+.5)*step-mid,-.049,.049)
 if(abs(dot)>.51){
  // 让鞋尖或脚跟完整搭在踏板上，避开只差几毫米就跨级的落点。
  const blade=shoes41[id===5?2:frog(id)?1:0],side=sqrt(max(0,1-dot*dot))
  let edge=0
  for(let j=0;j<blade.length;j+=3)edge=max(edge,dot*blade[j]+side*blade[j+1])
  const lead=d+.012+position.h*edge,offset=lead-step*floor(lead/step)
  const lip=min(.063,step*.215)
  dist=clamp(offset,lip,step-lip)-offset
 }
 const slide=dist*ramp(since,.176,.338)
 const local=turn([b.c*slide,b.s*slide,0],-position.a)
 leg.rest41=mul(local,1/position.h)
 foot[0]+=leg.rest41[0];foot[1]+=leg.rest41[1]
}
function tread41(flight,position,foot,y,pitch,roll,id,base,free,leg,dt){
 const {b,len,step}=flight
 const P=world(position,foot),heading=position.a+y
 const t=(P[0]-b.x)*b.c+(P[1]-b.y)*b.s+len/2
 const dot=cos(heading)*b.c+sin(heading)*b.s,side=sqrt(max(0,1-dot*dot))
 const last=leg.floor41,velocity=last?(t-last.t)/dt:0
 const margin=clamp(abs(velocity)*.055,leg.fixed&&frog(id)?.014:.027,.156)
 const blade=shoes41[id===5?2:frog(id)?1:0]
 const ca=cos(pitch),sa=sin(pitch)
 let height=-1
 for(let j=0;j<blade.length;j+=3){
  const l=blade[j],w=blade[j+1],z=blade[j+2]
  const u=t+clamp(velocity*.019,.0,.087)+position.h*(dot*(l*ca-z*sa)+side*w)+.012
  const i=floor(u/step)
  const edge=ramp(u-i*step,step-min(step*.58,max(margin,.113*ramp(free,.012,.07))),step)
  const hit=clamp((i+1+edge)*step,0,len)
  const h=(b.z+b.h*(hit/len)-position.p[2])/position.h
  height=max(height,clamp(h,-.362,.504)+z*ca+l*sa+w*abs(roll))
 }
 const weight=1-ramp(abs(t-clamp(t,0,len)),.27,.682)
 const target=position.p[2]+position.h*lerp(base,height+free,weight)
 // 踏沿高度不连续，踝关节需连续。按秒过滤世界高度，并保留支撑期平台标高。
 const omega=46,j=omega*dt,e=exp(-j)
 const start=last?last.z:target
 const v=last?last.v:0
 const d=start-target,u=v+omega*d
 const z=target+(d+u*dt)*e
 // 当脚尖升程还不足以跨过立面时，先把鞋留在这一侧。脚抬够高后再越过。
 let brake=0
 for(let j=0;j<blade.length;j+=3){
  const l=blade[j],w=blade[j+1],bottom=blade[j+2]
  const point=t+position.h*(dot*(l*ca-bottom*sa)+side*w)+.015
  if(point<0||point>=len)continue
  const i=floor(point/step),beyond=point-i*step
  if(beyond>.078)continue
  const gap=b.z+(i+1)*flight.rise-z+position.h*(bottom*ca+l*sa+w*abs(roll))
  brake=max(brake,(beyond+.003)*(1-ramp(beyond,.031,.078))*ramp(gap,.004,.041))
 }
 const tail=last?.ret||0,ret=min(tail+2.59*dt,max(brake,tail*exp(-dt*27)))
 if(ret>.0001){
  const shift=turn([b.c*ret,b.s*ret,0],-position.a)
  foot[0]-=shift[0]/position.h;foot[1]-=shift[1]/position.h
 }
 leg.floor41={z,v:(v-j*u)*e,t,ret}
 return (z-position.p[2])/position.h
}
// 支撑期鞋底在地面留住，转向后换重心。位移太大时抬脚释放，避免膝盖超伸。
function pivot41(leg,position,foot,roll,pitch,yawS,id,dt){
 const h=heel(id,pitch,roll),height=foot[2]-h
 const alt=leg.pinned41
 const reach=lerp(-.071,frog(id)?.226:.193,ramp(pitch,-.079,.098))
 const p=world(position,foot)
 if(alt&&max(alt.height,height)<.049&&dt<=.074){
  const before=local(alt.p,alt.a,alt.h*(reach-toePivot(alt.pitch,id)))
  const now=local(p,position.a+yawS,position.h*(reach-toePivot(pitch,id)))
  const distance=fl(sub(before,now))
  if(distance>.001&&distance<.186){
   const hold=(1-ramp(max(alt.height,height),.007,.049))*(1-ramp(distance,.031,.174))
   const w=hold*exp(-dt*(1.81+14.22*ramp(distance,.026,.121)))
   const q=model(position,mix(now,before,w))
   const d=reach-toePivot(pitch,id)
   foot[0]=q[0]-d*cos(yawS);foot[1]=q[1]-d*sin(yawS)
   foot[2]+=.034*hold*ramp(distance,.025,.109)
  }
 }
 leg.pinned41={p:world(position,foot),height,a:position.a+yawS,h:position.h,pitch}
}
function stride(c,k,t,dt){
 const w=c.w,f=frog(c.id),clock=c.clock,h=c.height,p=w.p
 let q=warm.get(c)
 if(!q||q.f!==f||!c.pose.live||q.origin&&dist(q.origin,p)>max(2.02,dt*11.7)||clock<q.clock){
  q=newState(f,w,c);warm.set(c,q)
 }else if(dt<=.00001&&q.ready)return q.buffer
 dt=clamp(dt,.001,.125)
 const {r}=q
 const [dx,dy,dz]=c.delta40||ZERO
 const distance=hypot(dx,dy),velocity=min(10,distance/dt)
 const moving=velocity>.093,hop=!!w.hop
 const yawRate=clamp(wrap(c.face-q.aim)/dt,-9,9)
 const slip=limit([absorb(q,'vx',clamp(dx/dt,-8,8),27.2,dt),absorb(q,'vy',clamp(dy/dt,-8,8),27.2,dt),0],.128)
 const adjust=clamp(absorb(q,'va',yawRate,25.,dt),-.184,.184),a=c.face+adjust
 const angle=moving?wrap(atan2(dy,dx)-a):0
 const drag=q.drag=damp(q.drag||0,clamp(abs(angle)/1.747),11.1,dt)
 const firm=!hop&&k!=='hop'
 const lift=hop?clamp(t):0
 const jumping=hop?pulse(lift,.0,.412,1.):0
 if(q.jumping&&!hop){
  q.landing=0;q.contact=clock
  q.slope=q.rise=0
 }else q.landing+=dt
 const impact=pulse(q.landing,-.029,.083,.318)
 if(hop&&!q.jumping){
  q.launch=cos(q.stage*TAU+.51)>0?1:-1
  if(!moving)q.launch=-1
 }
 q.jumping=hop
 if(moving&&!q.walk&&firm){
  const sign=q.leader??1
  if(clock-(q.stopped??-1)>.26)q.stage=(sign>0?0:.5)+.196
  q.started=0
  for(const leg of q.feet){leg.fixed=null;leg.air=false}
 }
 if(!moving&&q.walk&&firm){
  q.brake=clamp(q.speed/3.42,.41,1)
  q.leader=q.feet[0].leg?.[2]>q.feet[1].leg?.[2]?-1:1
  q.stopped=clock;q.finish=q.rate
  for(const leg of q.feet){
   leg.end=leg.leg?.slice();leg.endPitch=leg.pitch;leg.endYaw=leg.yaw
   leg.fixed=null
  }
 }
 if(firm)q.walk=moving
 q.started=(q.started||0)+dt
 const since=clock-(q.stopped??-3)
 const tap=firm&&!moving?pulse(since,-.026,.094,.386)*(q.brake||0):0
 const stop=firm&&!moving?pulse(since,.115,.253,.47)*(q.brake||0):0
 const smoothTurn=damp(q.turn,yawRate,10.8,dt)
 const direction=q.direction=damp(q.direction||0,clamp(angle,-.913,.913),13.6,dt)
 const lead=q.lead=damp(q.lead||0,clamp(.392*direction+.031*smoothTurn,-.467,.467),21.6,dt)
 q.turn=smoothTurn;q.aim=c.face;q.clock=clock;q.origin=p.slice()
 // 走到墙边、切速、刹住时，各段分别消散。相位跟随实走的路程，镜头转动不算一步。
 const old=q.speed
 q.speed=damp(old,velocity,velocity>old?18.5:11.,dt)
 q.drive=damp(q.drive,clamp((velocity-old)*.51,-1,1),13.93,dt)
 q.motion=damp(q.motion,ramp(velocity,.024,1.14),moving?16.:10.3,dt)
 q.fast=damp(q.fast,ramp(q.speed,1.576,3.211),moving?15.6:8.,dt)
 const m=clamp(q.motion),v=clamp(q.fast),power=m*(1-.35*drag)
 const slope=firm&&q.landing>.163&&distance>.0018?clamp(dz/distance,-.798,.798):0
 q.slope=damp(q.slope,slope,15,dt)
 q.rise=damp(q.rise,ramp(abs(q.slope),.062,.365),13,dt)
 const incline=q.rise
 const g=lerp(q.speed,velocity,.229)/h
 const jog=clamp(1.14+.116*g+(f?.162:0),1.384,f?2.14:1.943)
 const stroll=min(g/(f?1.126:1.512),.83+g*.152+(f?.175:0))
 const rate=lerp(stroll,jog,ramp(g*h,1.55,3.16))*(1+.054*incline)
 // 刚迈步时接触比例随步长缩短。全推摇杆会延长腾空段，保留赶路的速度。
 // 梯上以腿长和走速调短步幅。原相位继续驱动落脚声，跑动转回既有节奏。
 const stair41=firm&&w.deck?.tag===1?incline:0
 const short41=q.short41=max(stair41*(1-ramp(velocity,1.99,3.66)),(q.short41||0)*exp(-12*dt))
 const steps=min(f?2.167:2.025,lerp(rate,max(rate,min(rate*1.44,g*.51/(f?.552:.777))),short41))
 q.rate=steps
 const stride=g/max(steps,.1)
 const reach=f?.552:.777
 const duty=q.duty=moving?damp(q.duty||.53,clamp(min(.602-.285*v,reach/max(.11,stride)),.134,.603),37,dt):q.duty||.53
 const oldStage=q.stage
 if(firm&&moving){
  q.stage=loop(q.stage+dt*steps)
  if(floor(oldStage*2)!==floor(q.stage*2)&&clock-q.contact>.181&&w.p[2]>-.26){
   q.contact=clock;c.sound?.step?.(velocity>2.77)
  }
 }
 c.stage=q.stage
 const phi=q.stage*TAU,beatPhase=phi+(!moving&&!hop?(q.finish||0)*TAU*.076*(1-exp(-(since+dt)*13.158)):0)
 const planted=cos(phi-PI*duty)
 const trail=cos(beatPhase-.163+.381*v)
 const cadence=cos(2*phi-2*PI*duty)
 const breath=sin(clock*2.02+.116)+.261*sin(clock*3.973)
 const loose=sin(clock*1.338+.427)
 const look=pulse(clock%9.7,2.27,2.879,4.15)-pulse(clock%9.7,6.64,7.24,8.97)
 const position={p:add(p,slip),h,a}
 const frame=len(slip)>.00003||abs(adjust)>.00007?yaw(turn(mul(slip,1/h),-c.face),adjust):null
 const flight=firm?flight41(w,p):null
 const profile=flight?(1-ramp(abs(flight.x-clamp(flight.x,0,flight.len)),.012,.451)):0
 const sink41=flight?profile*min(.168,(.5*flight.rise+.074*flight.b.h/flight.len)/h):0
 q.lift41=damp(q.lift41??sink41,sink41,23,dt)
 const supports=[]
 // 脚跟、前掌接替承重。落脚后锁定世界坐标，转弯到脚踝活动范围才允许松开。
 for(let ix=0;ix<2;ix++){
  const s=sides[ix],leg=q.feet[ix],phase=loop(q.stage+(s<0?.5:0))
  const neutral=[(f?-.052:.017)+.043*s,(r.hipSide+(f?.072:.023))*s,.103]
  const spread=r.hipSide*(f?1.026:.81)+.008-.017*v*(f?0:1)
  let foot=neutral,pitch=0,yawS=s*(f?.252:.106),roll=0,rooted=null
  if(moving||hop){
   const up=clamp((phase-duty)/(1-duty))
   const flight=phase>duty
   const st=clamp(phase/duty)
   const contact=min(stride*duty,reach)
   const swing=flight?sin(PI*up):0
   const rollOut=ramp(st,.567,1)*(1-ramp(up,.012,.317))
   const toe=.391+.387*v,landing=-.159+.109*v
   pitch=(landing*(1-ramp(st,.012,.317))+toe*rollOut+.498*v*pulse(up,.053,.201,.652)+landing*ramp(up,.741,1))*(1-.49*incline)
   const incline41=clamp(q.slope/.326,-1,1)*short41
   const roll41=incline41<0?.089*(ramp(up,.58,1)+(1-ramp(st,0,.42)))+.054*swing**2:0
   pitch+=roll41*abs(incline41)-.09*max(0,incline41)*swing**2
   yawS=s*((f?.138:.059)+.061*rollOut)+direction*.41+.168*s*sin(PI*up)*drag
   let x=contact*(.5-st)
   if(flight){
    // 触地两端的水平切线等于负跑速，空中回收脚跟，不让脚尖沿地面拖行。
    const edgeSpeed=min(stride*(1-duty),3.32),end=1-up
    x=lerp(-.5*contact,.5*contact,smooth(up))+edgeSpeed*up*end*(up*exp(-4.68*end)-end*exp(-5.74*up))
    x-=.032*v*pulse(up,.016,.212,.435)
   }
   x-=(f?.112:.136)*v+.017
   const y=spread+s*(.034*q.slope-.038*lead)+.022*swing+.041*drag
   const rise=(.068+.041*incline+.098*v)*swing**1.73 + (.173*v+.042*incline)*pulse(up,-.019,.23,.708)
   const arc=(.153*v+.051*incline)*pulse(up,.393,.689,1.029)
   const arcHeight=rise+arc
   const approach=direction*(flight?.78:.684)
   const offset=turn([x,0,0],approach)
   offset[1]+=s*y
   offset[2]=.103+q.slope*x+arcHeight
   const kick=toePivot(pitch,c.id)
   roll=s*.048*rollOut
   const toeHeight=heel(c.id,pitch,roll)-.103
   if(firm&&!flight){
    if(!leg.fixed||leg.air||q.landing<.021){
     leg.fixed=world(position,offset)
     leg.heading=a+yawS
    }
    const planted=model(position,leg.fixed)
    const limit=f?.177:.242
    const diff=flat(sub(planted,offset))
    const keep=1-ramp(fl(diff),.033,limit)
    foot=mix(offset,planted,keep)
    if(keep>.998&&q.started>.15&&q.landing>.12&&abs(yawRate)<.54)rooted=planted
    yawS+=clamp(wrap(leg.heading-a-yawS),-.326,.326)*keep
    if(keep<.1){leg.fixed=world(position,offset);leg.heading=a+yawS}
   }else{
    leg.fixed=null;foot=offset
   }
   foot=add(foot,dir(yawS),kick)
   foot[2]+=toeHeight
   if(leg.leg){
    const start=ramp(q.started,.0,.132)
    foot=mix(neutral,foot,start)
    pitch*=start
   }
   leg.air=flight
  }else if(leg.end&&since<.399){
   const step=q.leader===s
   const u=step?ramp(since,-.008,.204):ramp(since,.129,.354)
   const down=step?ramp(since,.058,.193):ramp(since,.001,.092)
   foot=mix(leg.end,neutral,u)
   foot[2]=max(.103,lerp(leg.end[2],.103,down))+(step?.071:.048)*sin(PI*u)
   pitch=lerp(leg.endPitch,0,u)+.189*sin(TAU*u)
   yawS=lerp(leg.endYaw,yawS,u)
  }
  if(hop){
   const high=q.launch===s
   const u=pulse(lift,-.008,high?.412:.586,1)
   const drive=high?.204:-.274
   const target=[drive*(f?.81:1),s*(r.hipSide+.036),.103+(f?.217:.306)+(high?.058:-.035)]
   foot=mix(foot,target,u)
   pitch=lerp(pitch,high?.038:.73,u)
   leg.fixed=null
  }
  if(leg.leg){
   const relative=model(position,leg.absolute)
   const fastTurn=clamp(ramp(abs(yawRate),1.3,6.59)+drag*1.24)
   const adapt=clamp(abs(q.drive)+fastTurn+.77*jumping+impact+tap)
   const from=mix(leg.leg,relative,firm&&moving?.89-.74*fastTurn:0)
   const u=1-exp(-dt*lerp(98,31.8,adapt))
   foot=mix(from,foot,u)
   yawS=leg.yaw+wrap(yawS-leg.yaw)*(1-exp(-dt*37))
   pitch=damp(leg.pitch,pitch,57,dt)
  }
  if(rooted){
   const toe=toePivot(pitch,c.id)
   foot[0]=rooted[0]+toe*cos(yawS);foot[1]=rooted[1]+toe*sin(yawS)
  }
  const sx=foot[0],sy=foot[1]
  // 限制瞬时转身时的交叉步。平台边缘不让后脚切入当前地面。
  foot[0]=-small(-small(sx,f?.397:.532,.044),f?.446:.618,.064)
  foot[1]=clamp(sy*s,r.hipSide*(f?.721:.318),r.hipSide+.199)*s
  const base=heel(c.id,pitch,roll)+min(0,q.slope*foot[0])
  if(leg.fixed&&abs(q.slope)<.038&&firm&&q.started>.148)foot[2]=base
  else foot[2]=max(foot[2],base)
  if(firm&&!flight&&q.landing>.078)pivot41(leg,position,foot,roll,pitch,yawS,c.id,dt)
  else leg.pinned41=null
  const finalFoot=flight?foot.slice():foot
  if(flight){
   if(!moving||q.started<.18)center41(flight,{p,h,a:c.face},finalFoot,neutral,s*(f?.252:.106),c.id,since,leg,moving,q.started)
   let free=leg.fixed&&moving?0:max(0,foot[2]-heel(c.id,pitch,roll)-q.slope*foot[0])
   // 短腿角色在急跑上阶时不把脚踝抬过髋部。原碰撞和步频保持原样。
   if(moving&&f)free=min(free,.117+.198*(1-ramp(velocity,2.01,3.35)))
   if(!moving)free=min(free,(s===q.leader?.072:.042)*sin(PI*(s===q.leader?ramp(since,0,.204):ramp(since,.129,.354)))+.097*(1-ramp(since,0,.098)))
   finalFoot[2]=tread41(flight,position,finalFoot,yawS,pitch,roll,c.id,foot[2],free,leg,dt)
   pressure41(flight,position,finalFoot,yawS,pitch,roll,c.hero.sole41?.[ix],leg,dt,free,moving,q.slope,w)
  }else leg.back41=leg.trim41=leg.floor41=leg.rest41=null
  leg.yaw=yawS;leg.pitch=pitch;leg.leg=foot;leg.absolute=world(position,foot)
  supports.push({s,foot:finalFoot,pitch,yawS,roll})
 }
 // 骨盆与肩带相位相反。压在支撑脚上时身高略升，快跑腾空时才升至最高。
 const idle=(1-m)*(1-jumping)
 const advance=power*(1-.693*jumping)
 const beat=advance*(1-.321*incline)
 const brace=clamp(impact+.711*tap)
 const start=ramp(q.started,0,.18)
 const hipYaw=-trail*beat*(.098+.087*v)+.107*lead-.114*jumping*(q.launch||1)+idle*.024*loose
 const tilt=-(.043-.026*v)*sin(phi-.382)*beat+.014*loose*idle-.008*smoothTurn
 // 目光先转，颈背随后。绕到正背面时回正，避免横跨左右极限。
 const side41=Number.isFinite(w.a)?sin(w.a-a):0
 const turn41=q.head41=damp(q.head41||0,side41*idle*.684,9.8,dt)
 const nod41=q.nod41=damp(q.nod41||0,clamp(w.pitch||0,-.62,.74)*idle,7.4,dt)
 const trunkYaw=q.twist=damp(q.twist||0,.174*turn41+cos(beatPhase-.103+.508*v)*beat*(.108+.076*v)+.47*lead+.137*jumping*(q.launch||1)+idle*(.063*look-.035*loose),37,dt)
 const bank=q.bank=damp(q.bank||0,.037*sin(beatPhase-.134)*beat-.022*loose*idle-clamp(.036*smoothTurn,-.208,.208)*(.37+.63*v),22,dt)
 const lookdown=clamp(q.slope,-.28,.19)
 const lean=q.lean=damp(q.lean||0,(f?.005:.028)+advance*(f?.051+.062*v:.059+.135*v)+.076*q.drive+.094*max(0,q.slope)
            +.119*brace-.024*stop+.066*jumping-.012*breath,29,dt)
 const sway=(f?.037:.031)*loose*idle+(.042-.028*v)*planted*advance+.032*lead
 const sink=(f?.486:1)*(.068*impact+.049*tap+.011*stop+.038*incline+.029*max(0,q.drive))
 const bob=beat*(f?.023:.028)*(cadence*(1-2.241*v)-.244*v)
 const tall=.103+r.femur+r.shin-(f?.009:.012)-(.033+.013*v)*m
 const hp=[(f?-.037:-.011)+.012*breath*idle+.011*advance*cadence+.023*tap,sway,tall+bob-sink+.006*breath-.018*jumping]
 hp[2]+=q.lift41
 const hip=yaw(hp,hipYaw,lean*.24,tilt)
 // 大腿和小腿定长。髋部让位，避免脚跟悬起来、膝盖打直和膝窝反折。
 for(const {s,foot} of supports){
  const H=at(hip,0,s*r.hipSide,0)
  const upper=foot[2]+sqrt(max(.01,(r.femur+r.shin-.0037)**2-fl(sub(H,foot))**2))-(H[2]-hp[2])
  hp[2]=small(hp[2],upper,.039)
 }
 const shoulder41=damp(q.height41??hp[2],hp[2],24,dt)
 if(short41>.001)hp[2]=min(hp[2],lerp(hp[2],shoulder41,.613*short41))
 q.height41=hp[2]
 const trunk=yaw(hp,trunkYaw,lean,bank)
 const chin=-.267*nod41+idle*(.012*breath+.031*abs(look))+.046*v*power+.107*brace-.29*lookdown+.035*jumping
 const wish41=clamp(lead*1.16,-.629,.629)+.011*sin(phi)*advance+turn41+idle*(.169*look+.039*sin(clock*.859))*(1-.76*abs(side41))
 const old41=wrap((q.eye41??a+wish41)-a)
 const speed41=6.05+2.76*m
 const eye=clamp(old41+clamp(wrap(wish41-old41),-speed41*dt,speed41*dt),-.924,.924)
 q.eye41=a+eye
 const neck=yaw(at(trunk,f?0:.014,0,r.chestZ+(f?.151:.022)),lerp(trunkYaw,eye,.65),lerp(lean,chin,.63),bank*.45)
 const head=yaw(at(neck,f?.004:.017,0,f?.235:.184),eye,chin,bank*.218-.022*look*idle)
 const out=[hip,trunk,neck,head]
 for(const {s,foot,yawS,pitch,roll} of supports){
  const handoff=q.feet[s<0?0:1]
  const j=rootIndex(s),i=armIndex(s)
  const H=at(hip,0,s*r.hipSide,0),heading=lerp(hipYaw,yawS,.639)
  const [knee,ankle]=bones2(H,foot,dir(heading),r.femur,r.shin)
  const u=sub(H,knee),z=sub(knee,ankle)
  out[j]=axis(H,u,cross(left(heading),u))
  out[j+1]=axis(knee,z,cross(left(yawS),z))
  out[j+2]=yaw(ankle,yawS,pitch,roll)
  // 向前摆由肩领，肘在背后折回，腕略迟。跳起时前导膝对侧的手上提。
  const style=f?.854:1
  const travel=m*(1-.456*drag)*(.43+.57*start)
  const set=-s*(q.launch||1),swing=-s*cos(beatPhase+.023+.623*v),late=-s*cos(beatPhase-.215+.548*v)
  const force=.16*max(0,q.drive)*travel
  const running=lerp(travel*swing,jumping*set,jumping)
  const pivot=s*lead
  const drop=sin(clock*2.103-.31*s)
  const reachArm=-(f?.104:.162)-travel*(.046+.257*v)+style*running*(.412+.353*v+force)
   +.26*jumping*set-.056*idle*s+.028*drop*idle+.058*brace-.143*jumping-.151*pivot+.071*stop
  const bend=(f?.264:.316)+m*(.117+1.039*v)+.116*m*late+.074*idle*s+.025*breath+.187*brace
   +jumping*(.413+.221*set-.592*v)
  const theta=handoff.arm=damp(handoff.arm??reachArm,reachArm,31,dt)
  const flex=handoff.elbow=damp(handoff.elbow??bend,bend,29,dt)
  const liftArm=.028*idle*drop+.222*brace+.082*drag*travel+.126*jumping
  const opening=(f?.327:.133)+liftArm+travel*(.063-.064*swing)+.041*pivot
  const across=handoff.low=damp(handoff.low||0,(f?-.105:-.137)-(.054+.237*v)*travel*max(0,late)+.052*liftArm+.021*s*loose,33,dt)
  const orient=trunkYaw*.593
  const armDir=(b,y)=>turn(norm([sin(b),s*y,-cos(b)]),orient)
  const shoulder=at(trunk,.012*running,s*r.shoulder,r.chestZ+.004*breath+.016*v*running+.021*jumping)
  const upper=armDir(theta,opening),elbow=add(shoulder,upper,r.arm)
  const lower=armDir(theta+flex,across),wrist=add(elbow,lower,r.fore)
  const rail=left(orient)
  out[i]=axis(shoulder,mul(upper,-1),cross(upper,rail))
  out[i+1]=axis(elbow,mul(lower,-1),cross(lower,rail))
  const handDir=armDir(theta+flex-.074+.117*sin(beatPhase-.17)*s*travel+.023*drop,across-.029)
  const palm=turn([-.294-.171*v,-s,-.057],orient)
  const hand=out[i+2]=axis(wrist,handDir,palm)
  fingers(hand,s,.518+1.94*v*power+.064*drop,.041+.09*jumping,.054+.613*v*power).forEach((b,k)=>out[digitsIndex(s)+k]=b)
 }
 for(let i=0;i<out.length;i++){
  const part=frame?combine(frame,out[i]):out[i]
  q.buffer.set(part.p,i*7)
  q.buffer.set(quat(combine(part,r.invBind[i])),i*7+3)
 }
 q.ready=true
 return q.buffer
}
return stride
})()

class Pose{
 constructor(){
  this.bones=new Float32Array(26*12)
  this.prev=new Float32Array(26*7)
  this.clip='';this.left=0
 }
 apply(rig,k,t,dt,mix=.052,live=null){
  const {s,records,n,pivots}=rig
  const [start,count]=records[k],a=clamp(t,0,.999999)*count,j=floor(a),u=a-j
  if(k!==this.clip||!!live!==!!this.live){
   if(!live||!this.live)this.left=this.clip?.16:0
   this.clip=k
  }
  this.live=!!live
  const smiling=rig.moods&&(k==='laugh'||k==='laughSuit'||k==='stage'||k==='stageSuit')
  this.mood=smiling?rig.moods[j].map((v,i)=>fade(v,rig.moods[j+1][i],u)):null
  const keep=dt>0&&this.left>0?exp(-dt/mix)*min(1,this.left*16):0
  this.left=max(0,this.left-dt)
  const m=this.bones,v=this.prev,d=7*n
  for(let h=0;h<n;h++){
   let r=h*7,p=(start+j)*d+r
   for(let b=0;b<3;b++)v[r+b]=fade(live?live[r+b]:fade(s[p+b],s[p+d+b],u)/8192,v[r+b],keep)
   let x=live?live[r+3]:fade(s[p+3],s[p+d+3],u)/32767,y=live?live[r+4]:fade(s[p+4],s[p+d+4],u)/32767,z=live?live[r+5]:fade(s[p+5],s[p+d+5],u)/32767,w=live?live[r+6]:fade(s[p+6],s[p+d+6],u)/32767
   if(keep>.0001){
    if(x*v[r+3]+y*v[r+4]+z*v[r+5]+w*v[r+6]<0){x=-x;y=-y;z=-z;w=-w}
    x=fade(x,v[r+3],keep);y=fade(y,v[r+4],keep);z=fade(z,v[r+5],keep);w=fade(w,v[r+6],keep)
   }
   const inv=1/sqrt(x*x+y*y+z*z+w*w)
   v[r+3]=x*=inv;v[r+4]=y*=inv;v[r+5]=z*=inv;v[r+6]=w*=inv
   let o=h*12
   m[o]=1-2*(y*y+z*z);m[o+1]=2*(x*y-w*z);m[o+2]=2*(x*z+w*y)
   m[o+4]=2*(x*y+w*z);m[o+5]=1-2*(x*x+z*z);m[o+6]=2*(y*z-w*x)
   m[o+8]=2*(x*z-w*y);m[o+9]=2*(y*z+w*x);m[o+10]=1-2*(x*x+y*y)
   const base=pivots[h]
   for(let k=0;k<3;k++,o+=4)m[o+3]=v[r+k]-m[o]*base[0]-m[o+1]*base[1]-m[o+2]*base[2]
  }
  return m
 }
}
// 存档和动作沿用 4–8，只在加载校服资源时区分入学年。20D、22C–E、23E、24C、25C、25D 影像支持，色值近似。
function outfitKey(year,id,coat=false,red=false){
 if(![4,6,7,8].includes(id))return id
 if(year===2020)return 200+id
 if(year===2022)return (coat&&id<=6?220:2200)+id
 if(year===2023)return (red&&id>=7?2300:230)+id
 if(year===2024)return (red&&id>=7?2400:240)+id
 if(year===2025)return (coat&&id<=6?2500:250)+id
 return id
}
// 26 级沿用借穿逻辑。21 级女生夏装确认用红色，拼接位置参照男款，色值推定。
const uses21=year=>year===2021||year===2026
const extraSummer=(year,f)=>year===2023||year===2024||(uses21(year)&&f)
function redTrim(variant,card,red){
 if(variant===7)return !!red
 return variant===8&&card?.sex==='f'&&(!card.surface||!!card.school)
}
function dyeSummer(bin){
 // 2 号面料也用于裤子和白门襟。只替换领口和两条上臂的蓝布，保留原有明暗。
 const {data:[,,rgb,joints]}=JLPortrait.fields(bin)
 for(let k=0;k<rgb.length;k+=4){
  if(Math.round(rgb[k+3]*255)!==2||rgb[k+2]<=2*rgb[k])continue
  const bone=Math.round(joints[k])
  if(bone!==1&&bone!==10&&bone!==13)continue
  const light=min(1.25,rgb[k+2]*255/98)
  rgb[k]=.744*light;rgb[k+1]=.132*light;rgb[k+2]=.216*light
 }
}
function wearInfo(year,id,coat=false,red=false){
 if(year===2025&&coat&&[4,6].includes(id))return {
  label:'研学外套',source:'25 级研学外套 · 影像参考',action:'穿上回校',toast:(frog(id)?'奶蛙':'校友')+'　·　25 级研学外套'
 }
 if(year===2022&&coat&&[4,6].includes(id))return {
  label:'研学外套',source:'22 级研学外套 · 影像参考',action:'穿上回校',toast:(frog(id)?'奶蛙':'校友')+'　·　22 级研学外套'
 }
 const raw=id===5,season=id===4||id===6?'春秋装':'夏装'
 const ref=raw?'':({2021:{春秋装:'K02',夏装:'K03'},2020:{春秋装:'20D',夏装:'20D'},2022:{春秋装:'22E',夏装:'22D'},2023:{春秋装:'23E',夏装:'23E'},2024:{春秋装:'24C',夏装:'24C'},2025:{春秋装:'25C',夏装:'25D'}})[year]?.[season]
 const who=frog(id)?'奶蛙':'校友'
 const grade=String(year).slice(-2)+' 级'
 let label=raw?'原貌':season
 if(year===2023&&id>=7)label=red?'夏装粉格':'夏装灰格'
 if((year===2024||uses21(year))&&id>=7)label=red?'夏装红袖':'夏装蓝袖'
 let source=raw?'奶蛙原貌':ref&&year!==2021?grade+label+' · 影像参考':ref?grade+' · 校友确认':grade+season+'待核 · 借穿 21 级'
 if(uses21(year)&&id>=7&&red)source=year===2026?'借穿 21 级 · 红领红袖推定':'女生红色已确认 · 红领红袖推定'
 const action=raw?'回到校园':ref?'穿上回校':'借穿 21 级回校'
 const toast=raw?'奶蛙　·　原貌':who+'　·　'+(ref?grade:grade+'借穿 21 级')+label
 return {label,source,action,toast}
}
// 随 Cast 使用同一视锥、深度缓冲和骨骼。没有本地角色引用、碰撞体或独立渲染循环。
class Schoolmates41{
 constructor(cast,room){
  this.cast=cast;this.room=room
  this.people=new Map();this.models=new Map()
  this.frame(false)
 }
 frame(enabled){
  this.enabled=enabled;this.smooth=false
  this.room.drawn=0;this.room.debugDraw=[];this.room.waiting52=[]
 }
 clear(){
  this.room.inView41=this.room.screen41=null
  this.frame(false)
  this.people.clear()
  for(const slot of this.models.values()){
   if(slot.timer)clearTimeout(slot.timer)
   // 低面模型只借用原纹理，释放时由原模型回收一次。
   if(slot.lite){slot.lite.imprint=null;this.cast.forget(slot.lite)}
   if(slot.mesh)this.cast.forget(slot.mesh)
  }
  this.models.clear()
 }
 // 只读原访客模型。空间分格时分开不同骨骼和材质，保留最靠近格心的原顶点及其
 // 法线、蒙皮权重、衣服贴图和表情参数。每种形象生成一次，不再请求模型文件。
 static reduced(id,bin){
  const [magic,n,count]=new Uint32Array(bin,0,3)
  if(magic!==0x31414c4a||bin.byteLength!==16+n*80+count*4)return null
  const vert=new Float32Array(bin,16,n*20),tris=new Uint32Array(bin,16+80*n,count)
  const cells=new Map(),to=new Uint32Array(n),rep=new Uint32Array(n),error=new Float32Array(n)
  const step=id===6?13:10
  for(let i=0;i<n;i++){
   const bone=vert[10*n+i*4],part=Math.round(vert[6*n+i*4+3]*255)
   const f=part===14?64:bone===2||bone===3?step*2:step
   const x=vert[i*3]*f,y=vert[i*3+1]*f,z=vert[i*3+2]*f
   const a=Math.round(x),b=Math.round(y),c=Math.round(z)
   const key=(((c*128+b)*128+a)*32+bone)*256+part
   const d=(x-a)**2+(y-b)**2+(z-c)**2
   let h=cells.get(key)
   if(h===undefined){h=cells.size;cells.set(key,h);rep[h]=i;error[h]=d}
   else if(d<error[h]){rep[h]=i;error[h]=d}
   to[i]=h
  }
  const ids=new Uint32Array(count)
  let len=0
  for(let i=0;i<count;i+=3){
   const a=to[tris[i]],b=to[tris[i+1]],c=to[tris[i+2]]
   if(a===b||a===c||b===c)continue
   ids[len++]=a;ids[len++]=b;ids[len++]=c
  }
  const total=cells.size,buf=new ArrayBuffer(16+80*total+4*len)
  new Uint32Array(buf,0,3).set([magic,total,len])
  new Uint32Array(buf,16+80*total).set(ids.subarray(0,len))
  const out=new Float32Array(buf,16,20*total)
  let offset=0
  for(const w of [3,3,4,4,2,4]){
   for(let j=0;j<total;j++)for(let k=0;k<w;k++)out[offset*total+j*w+k]=vert[offset*n+rep[j]*w+k]
   offset+=w
  }
  return buf
 }
 distant(original){
  const slot=this.models.get(original.id)
  if(!slot)return original
  if(!slot.lite&&slot.shape){
   const m=mesh(this.cast.g,slot.shape)
   m.rig=original.rig;m.id=original.id;m.imprint=original.imprint
   slot.lite=m;slot.shape=null
  }
  return slot.lite||original
 }
 model(id,now){
  const pool=this.models,old=pool.get(id)
  if(old&&now<old.retry)return old.mesh
  if(old?.timer)clearTimeout(old.timer)
  const slot={mesh:null,retry:Infinity,miss:old?.miss||0}
  pool.set(id,slot)
  const current=()=>pool.get(id)===slot&&scope.JLVisit41===this.room&&this.room.active
  // 画面静止时也能从首包资源丢失恢复。只在这个形象还在视野内时唤醒。
  const failed=()=>{
   if(!current())return
   const wait=min(32000,4000*2**min(3,slot.miss++))
   slot.retry=performance.now()+wait
   slot.timer=setTimeout(()=>{
    slot.timer=null
    if(!current()||!this.room.online||!this.enabled)return
    const at=performance.now(),inside=this.room.inView41
    if(!(this.room.people50??this.room.peers).some(p=>p.state[6]===id&&p.state[4]!==4&&at-p.stamp+p.age<2700&&(!inside||inside(p.state))))return
    slot.retry=0;this.cast.ui.wake()
   },wait+20)
  }
  if(this.room.public41===true)current.reduce41=bin=>{slot.shape=Schoolmates41.reduced(id,bin)}
  // 务必传 null。undefined 会让 Cast.mark 默认取本机角色卡。
  this.cast.guest(id,null,2021,false,false,current).then(mesh=>{
   if(!current()){if(mesh)this.cast.forget(mesh);return}
   if(!mesh)return failed()
   slot.mesh=mesh;this.cast.ui.wake()
  }).catch(failed)
  return null
 }
 sample(peer,now){
  const {id,birth,seq,state:v}=peer,at=peer.stamp-peer.age
  let row=this.people.get(id)
  if(row&&row.birth===birth&&row.seq>=seq)return row
  const last=row?.path.at(-1),a=last?.v
  if(!last||row.birth!==birth||a[6]!==v[6]){
   row={birth,path:[],stage:0,wave:-Infinity}
   this.people.set(id,row)
  }else{
   const gap=at-last.at,d=hypot(v[0]-a[0],v[1]-a[1])
   // 远距跳转、换层和长时间停更直接重定位，避免沿连线穿过墙和楼板。
   const steady42=gap>640&&a[4]>0&&a[4]<=2&&v[4]>0&&v[4]<=2&&abs(v[2]-a[2])<.22&&Math.cos(v[3]-a[3])>.78
   if((a[4]===3)!==(v[4]===3)||a[4]===3&&d>.05||gap<=0||gap>(steady42?Math.max(1290,(this.room.gap42||250)+360):640)||d>min(steady42?3.52:2.35,.42+gap*.0096)||abs(v[2]-a[2])>min(.98,.29+gap*.0044)
     ||d>.58&&a[4]===0&&v[4]===0){
    row.path.length=0;row.pos=null;row.pose=null;row.stage=0
   }
   if(a[5]!==v[5])row.wave=now
  }
  if(this.room.public41===true){
   const m=peer.mood
   row.mood=Array.isArray(m)&&m.length===3&&Number.isFinite(m[2])?[m[0],m[1],peer.stamp-m[2]]:null
  }
  row.seq=seq;row.path.push({at,v:v.slice()})
  if(row.path.length>6)row.path.shift()
  return row
 }
 interpolate(row,now){
  // 按服务端更新节奏回看短短一段路，缺帧时停在最近的实测点，不做预测。
  const path=row.path,rate=clamp(((this.room.latency||0)-50)/25,0,1),clock=now-Math.min(485,(this.room.gap42||250)+58)+rate*15
  while(path.length>1&&path[1].at<=clock)path.shift()
  const [a,b]=path,v=a.v.slice()
  if(b){
   const u=clamp((clock-a.at)/(b.at-a.at),0,1)
   for(let i=0;i<3;i++)v[i]=fade(v[i],b.v[i],u)
   v[3]=wrap(v[3]+wrap(b.v[3]-v[3])*u)
   if(b.v[4]===6&&v[2]>a.v[2]+.001)v[4]=6
  }
  if(clock-a.at>Math.max(600,(this.room.gap42||250)+90)&&v[4]!==3&&v[4]!==5)v[4]=0
  // 同层连续步跑。沿已采样路线靠近目标，不沿速度外推。经过弯点时先到该点。
  const old=row.pos,dt=now-row.time
  if(rate&&old&&dt>0&&dt<100&&
    (v[4]===1||v[4]===2)&&(old[4]===1||old[4]===2)&&v[2]===old[2]){
   const u=1-Math.exp(-dt/(70*rate))
   const x=v[0]-old[0],y=v[1]-old[1],ax=a.v[0]-old[0],ay=a.v[1]-old[1]
   if(abs(x*ay-y*ax)>.015*hypot(x,y)&&ax*x+ay*y>0&&ax*x+ay*y<x*x+y*y){
    v[0]=a.v[0];v[1]=a.v[1]
   }else for(let i=0;i<2;i++)v[i]=fade(old[i],v[i],u)
  }
  return v
 }
 visible(c,v){
  const x=v[0]-c.p[0],y=v[1]-c.p[1],z=v[2]-c.p[2]+.93
  // 同一出生点不让近裁面钻进别人的头部。第三人称看向近处时照常显示。
  if(x*x+y*y<.105&&abs(z)<1.08)return false
  if(this.room.public41!==true&&hypot(x,y,z)>(this.cast.r.q===0?54:84))return false
  const dot=axis=>x*axis[0]+y*axis[1]+z*axis[2]
  const d=dot(c.fw)+1.4
  if(this.room.public41===true&&d>(c.f||Infinity)+2.8)return false
  return d>0&&abs(dot(c.right))<d*c.tx+1.4&&abs(dot(c.up))<d*c.ty+1.4
 }
 prepare(c){
  const now=performance.now(),seen=new Set(),ready=[]
  if(!this.enabled||!this.room.active)return ready
  const yard=this.room.public41===true
  // 同步保留整座校园，只有出现在最近一个镜头中的变化需要打断静止节电。
  this.room.screen41=yard?c:null
  this.room.inView41=yard?v=>this.visible(c,v):null
  for(const peer of (this.room.people50??this.room.peers)||[]){
   const {id,state:v}=peer
   if(!Number.isInteger(id)||id<1||id>(yard?100:4)||seen.has(id)||seen.size>=(yard?99:3)||
    yard&&(id===this.room.self||!Number.isSafeInteger(peer.seq)||peer.seq<1||!Number.isFinite(peer.age)||peer.age<0)||
    !Array.isArray(v)||v.length!==7||!v.every(Number.isFinite)||![4,5,6].includes(v[6])||
    v[4]===4||!Number.isFinite(peer.stamp-peer.age)||now-peer.stamp+peer.age>=2700)continue
   seen.add(id)
   const row=this.sample(peer,now),s=this.interpolate(row,now)
   if(!this.visible(c,s)){row.pos=null;continue}
   const mesh=this.model(s[6],now)
   if(mesh){
    const distance=hypot(s[0]-c.p[0],s[1]-c.p[1],s[2]-c.p[2])
    const m=row.mood,mood=m?[m[0],m[1],max(0,now-m[2])]:null
    ready.push({id,row,s,mesh,now,distance,mood})
   }else if(yard){
    // 人已进入镜头，制服与骨骼还在路上。临时编号沿用相同的屏蔽过滤、插值和视线检查。
    const distance=hypot(s[0]-c.p[0],s[1]-c.p[1],s[2]-c.p[2])
    if(distance<=14){
     const old=row.pos,moving=s[4]===1||s[4]===2,wave=now-row.wave<1400
     const step=old&&moving?hypot(s[0]-old[0],s[1]-old[1]):0
     row.stride54=(row.stride54||0)+(step<1.6?step:0)
     row.time=now;row.pos=s
     this.smooth||=wave||step>.001||s[4]===6||moving&&row.path.length>1
     this.room.waiting52.push({id,birth:row.birth,p:s.slice(0,3),mode:s[4],distance,waiting:true,
      model:s[6],yaw:s[3],waveAt:row.wave,stride:row.stride54})
    }else row.pos=null
   }
  }
  for(const id of this.people.keys())if(!seen.has(id))this.people.delete(id)
  if(!(this.room.people50??this.room.peers)?.length&&this.models.size)this.clear()
  if(yard){
   const low=this.cast.r.q===0
   // 细节档保留约一米的切换余量，避免并肩行走时来回换模。
   const aim=this.room.aim41
   for(const o of ready){
    const focus=aim?.id===o.id&&aim.birth===o.row.birth&&aim.until>now
    o.rank42=o.distance-(o.row.full42?1.1:0)-(focus&&o.distance<12?2:0)
   }
   ready.sort((a,b)=>a.rank42-b.rank42||a.id-b.id)
   for(let i=0;i<ready.length;i++){
    const o=ready[i]
    o.row.full42=i<(low?6:8)&&o.rank42<(low?20:28)
    if(o.row.full42)continue
    const m=this.distant(o.mesh)
    o.lite=m!==o.mesh;o.mesh=m
   }
  }
  return ready
 }
 wave(row,rig,time,dt){
  // 坐下和走动保留原有下肢动作。把挥手片段的两条手臂和手指对齐到当前肩部。
  const body=row.pose,arms=row.arms??=this.cast.newPose()
  arms.apply(rig,'wave',time/lengths.wave,dt)
  const mix=ramp(time,0,.14)*(1-ramp(time,lengths.wave-.18,lengths.wave))
  for(let j=10;j<26;j++){
   const shoulder=(j<13||j>=16&&j<21?10:13)*7
   for(let i=0;i<12;i++){
    const k=12*j+i,h=shoulder+(i>>2)
    const shift=i%4===3?body.prev[h]-arms.prev[h]:0
    body.bones[k]=fade(body.bones[k],arms.bones[k]+shift,mix)
   }
  }
 }
 paint({id,row,s,mesh,now,distance:range,lite=false,mood},c){
  const [x,y,z,yaw,mode,,avatar]=s,round=frog(avatar),rig=mesh.rig
  const sat=mode===3,swim=mode===5,hop=mode===6
  const scale=round?(sat?.762:.873):(sat?.857:.906)
  const old=row.pos,dt=old?clamp((now-row.time)*.001,0,.125):0
  const distance=old?hypot(x-old[0],y-old[1]):0,dz=old?z-old[2]:0
  const clock=now*.001+id*.57,wave=(now-row.wave)*.001
  const moving=dt>0&&distance>.105*dt,stairs=moving&&!hop&&old[4]!==6&&abs(dz)>.13*dt
  const run=mode===2||moving&&distance>dt*2.55
  const pose=row.pose??=this.cast.newPose()
  let k='idle',u=clock/3.328%1
  if(sat)k='seat'
  else if(swim){k=moving?'swim':'tread';u=clock*(moving?.86:.511)%1}
  else if(hop){
   if(old?.[4]!==6)row.launch=now
   k='hop';u=clamp(.11+(now-row.launch)/540,0,1)
  }else if(moving||mode===1||mode===2){
   // 收包间歇保留当前步态，以实际走过的距离推进相位，避免一顿就切回待机。
   const stride=stairs?(round?.694:.802):run?(round?1.715:2.131):(round?.964:1.338)
   k=stairs?(dz>0?'stairs':'down'):run?'run':'walk'
   u=row.stage=(row.stage+distance/(stride*scale))%1
  }
  if(!rig.records[k])k='idle'
  const waving=wave<lengths.wave&&!!rig.records.wave
  // 精简模型只在稳定待机和就坐时错峰复用骨骼。脚步、姿态渐变、挥手及收臂逐帧更新。
  const hold=lite&&!moving&&!waving&&!row.wave42&&!pose.left&&pose.clip===k&&
    (k==='idle'||k==='seat')&&Math.floor(now/84+id*.618)===row.beat42
  if(!hold){
   pose.apply(rig,k,u,dt)
   row.beat42=Math.floor(now/84+id*.618)
  }
  row.wave42=waving
  if(waving)this.wave(row,rig,wave,dt)
  const p=[x,y,z],at=[x,y,z+.002]
  if(sat){at[0]+=.047*cos(yaw);at[1]+=.047*sin(yaw);at[2]+=round?.081:.05}
  if(swim)at[2]=-.32-(round?1.251:1.166)*scale
  this.cast.paint(mesh,pose,at,yaw,scale,this.cast.expression(clock,waving))
  if(!lite&&!hop&&!swim&&!stairs&&z>-.08&&this.cast.cnt<this.cast.footprint.length/8)
   this.cast.shadow(p,yaw,.537,1.414,.419)
  this.smooth||=moving||waving||hop||row.path.length>1&&(mode===1||mode===2)
  row.pos=s;row.time=now
  const info={id,avatar,mode,clip:waving?'wave':k,p,yaw,distance:range}
  if(this.room.public41===true){info.lite=lite;info.mood=mood;info.birth=row.birth}
  this.room.debugDraw.push(info)
  this.room.drawn++
 }
}

class Cast{
 clearVisit41(){
  this.schoolmates41?.clear()
  this.schoolmates41=null
 }
 visitFrame41(enabled){
  const room=scope.JLVisit41
  if(this.schoolmates41?.room!==room||!room?.active)this.clearVisit41()
  if(!room?.active)return
  this.schoolmates41??=new Schoolmates41(this,room)
  this.schoolmates41.frame(enabled)
 }
 constructor(renderer,w,sound,state,ui){
  this.r=renderer;this.g=renderer.gl;this.w=w;this.sound=sound;this.ui=ui
  this.id=stamp.includes(state.suit)?state.suit:4
  if(scope.JLHttp)try{
   const id=+localStorage.getItem('JL1-School-suit')
   if(stamp.includes(id))this.id=id
  }catch{}
  this.year=clamp(Number(state.year)||2021,2020,2026)
  this.red=extraSummer(this.year,frog(this.id))&&this.id>=7&&state.red===true
  this.coat=[2022,2025].includes(this.year)&&state.coat===true&&[4,6].includes(this.id)
  if(scope.JLHttp)try{
   const pick=+localStorage.getItem('JL1-Court-pick')
   if([20,21,22,220,23,230,24,240,25,250].includes(pick)){
    this.year=({20:2020,21:2021,22:2022,220:2022,23:2023,230:2023,24:2024,240:2024,25:2025,250:2025})[pick]
    this.red=[230,240].includes(pick)&&this.id>=7
    this.coat=(pick===22||pick===250)&&[4,6].includes(this.id)
    localStorage.removeItem('JL1-Court-pick')
   }
  }catch{}
  this.card=JLPortrait.style(state.style)
  if(uses21(this.year))this.red=redTrim(this.id,this.card,this.red)
  this.draftCoat=this.coat;this.draftRed=this.red
  this.third=!!state.third
  this.face=w.a;this.zoom=Number.isFinite(state.zoom)?clamp(state.zoom,1.48,6.65):3.18;this.arm=this.viewZoom=this.zoom
  this.clock=0;this.pose=new Pose();this.preview=new Pose();this.serial=0
  this.hero=null;this.birds=null;this.rigs={};this.act='';this.age=0
  this.ready=false;this.shown=false;this.withBirds=false;this.drawer=false
  this.dt=0;this.stage=0;this.sat=0;this.speed=0;this.slope=0
  this.studio=0;this.gravity=0;this.yaw=.23;this.turnTo=.23
  this.flock=new JLFlight(w,sound,Pose)
  this.last=[];this.footprint=new Float32Array(72*8);this.draws=0;this.cnt=0
  this.water=scope.JLWaterfowl?new scope.JLWaterfowl(this,{mesh,texture,dispose}):null
  this.install()
  this.reset()
 }
 cut(){return this.year===2020?20:this.year===2022?(this.coat?22:220):this.year===2023?(this.red&&this.id>=7?230:23):this.year===2024?(this.red&&this.id>=7?240:24):this.year===2025?(this.coat?250:25):21}
 wornLabel(){if(!frog(this.id)&&this.card.surface&&!this.card.school)return '我的形象　·　照片穿搭';return wearInfo(this.year,this.id,this.coat,this.red).toast}
 saved(){return {suit:this.id,year:this.year,third:this.third,zoom:this.zoom,...(this.mark(6,this.card)||this.card.height!==177?{style:JLPortrait.safe(this.card)}:{}),...(this.coat?{coat:true}:{}),...(this.red?{red:true}:{})}}
 init(){
  if(this.ready)return
  const g=this.g
  this.program=JLRender.shader(g,'mate.vert','mate.frag')
  this.atlas=JLRender.shader(g,'drops.vert','drops.frag')
  this.dropVAO=g.createVertexArray()
  this.dropBuf=g.createBuffer();g.bindVertexArray(this.dropVAO)
  g.bindBuffer(g.ARRAY_BUFFER,this.dropBuf)
  g.bufferData(g.ARRAY_BUFFER,this.footprint.byteLength,g.DYNAMIC_DRAW)
  for(let j=0;j<2;j++){
   g.enableVertexAttribArray(j);g.vertexAttribPointer(j,4,g.FLOAT,false,32,j*16);g.vertexAttribDivisor(j,1)
  }
  g.bindVertexArray(null)
  this.ready=true
 }
 rig(name){
  if(!this.rigs[name])this.rigs[name]=JLRender.decompress('mate-'+name).then(unpack).catch(e=>{delete this.rigs[name];throw e})
  return this.rigs[name]
 }
 mark(id,card=this.drawer?this.previewCard:this.card){
  if(frog(id)||!card)return ''
  const {hair,sex,surface,key,school,width}=card
  if(hair==='crop'&&sex==='m'&&!surface&&width===1)return ''
  return [sex,hair,width,surface?key:'base',surface&&school?'u':''].join('-')
 }
 matches(id,yr,coat=this.coat,red=this.red){
  const v=outfitKey(yr,id,coat,red)
  return this.hero?.id===id&&this.hero.variant===v&&(this.hero.custom||'')===this.mark(id)&&
   this.hero.redTrim===redTrim(v,this.drawer?this.previewCard:this.card,red)
 }
 async model(id,variant,eco,card,valid,red=false){
  const name=(eco?'easy':'host')+variant
  const [bin,rig,im]=await Promise.all([JLRender.decompress('mate-'+name),this.rig(frog(id)?'frog':'student'),crest(variant)])
  if(!valid()||this.g.isContextLost())return
  this.init()
  const custom=this.mark(id,card),surface=custom&&card.surface
  // 解压结果可能由合影和主角共享。只在副本上改色。
  const tint=redTrim(variant,card,red)
  const avatar=custom?JLPortrait.reshape(bin.slice(0),card):tint?bin.slice(0):bin
  if(tint)dyeSummer(avatar)
  const tex=custom?JLPortrait.imprint(card,im):im
  if(eco&&card===null&&valid.reduce41)valid.reduce41(avatar)
  const m=mesh(this.g,avatar,true,id===7||id===8)
  m.sole41=loadSole41(avatar,rig)
  m.imprint=texture(this.g,tex)
  m.id=id;m.name=name;m.variant=variant;m.rig=rig;m.custom=custom
  m.redTrim=tint
  m.likeness=surface?(card.school?2:1):0
  m.pupilScale=surface&&card.sex==='f'?1.064:1
  m.photoDetail=surface?.detail??.5
  return m
 }
 ensure(id,eco,yr=this.year,coat=this.coat,red=this.red){
  const variant=outfitKey(yr,id,coat,red)
  const name=(eco?'easy':'host')+variant
  const card=this.drawer?this.previewCard:this.card
  const custom=this.mark(id,card)
  const tint=redTrim(variant,card,red)
  const task=name+(tint?'#red':'')+(custom?'@'+custom:'')
  if(this.task===task)return
  this.task=task
  const serial=++this.serial
  if(this.hero?.name===name&&this.hero.custom===custom&&this.hero.redTrim===tint)return
  this.model(id,variant,eco,{...card},()=>serial===this.serial,red).then(m=>{
   if(!m)return
   if(serial!==this.serial){dispose(this.g,m);return}
   dispose(this.g,this.hero)
   this.hero=m
   this.ui.wake()
   this.refresh()
  }).catch(e=>{
   if(serial!==this.serial)return
   this.task='failed'
   console.error('角色加载失败',e.message)
   $('fitNote').textContent='未能加载衣物。换一件再试。'
   this.ui.tell('角色加载失败，可继续用第一人称游览。')
   this.third=false;this.ui.sync()
  })
 }
 guest(id,card,yr=2021,coat=false,red=false,valid=()=>true){
  return this.model(id,outfitKey(yr,id,coat,red),true,card,valid,red)
 }
 forget(m){dispose(this.g,m)}
 newPose(){return new Pose()}
 prepareBirds(){
  if(this.birdPending)return
  this.birdPending=true
  Promise.all([JLRender.decompress('mate-pigeon'),this.rig('flight')]).then(([b,rig])=>{
   this.init()
   this.birds=mesh(this.g,b);this.birds.imprint=texture(this.g,null);this.birds.rig=rig
   this.ui.wake()
  }).catch(e=>{console.error('鸽子模型',e.message);this.birdPending=false})
  this.flock.sounds()
 }
 gesture(k){
  if(k==='laugh'&&!frog(this.id))return
  if(k==='laugh'&&this.act===k){this.sound.giggle?.stop();this.act='';this.ui.wake();return}
  if(k==='laugh'){
   // 转身面向镜头，原地收动作，玩家的看向和行进方向始终不变。
   this.laughFrom=this.face
   const target=this.w.a+PI+.48
   this.laughArc=wrap(target-this.face)
  }
  if(lengths[k]){this.act=k;this.age=0;this.ui.wake()}
 }
 reset(){
  this.delta40=null;this.pose.live=false
  this.water?.reset()
  const w=this.w
  this.last=w.p.slice();this.face=w.pose>=0?w.db.actions[w.pose].a:w.a;this.sat=w.pose<0?0:1
  this.sound.giggle?.stop()
  this.stage=this.speed=this.slope=this.strokePhase=0;this.immersed=-1;this.pose.clip='';this.arm=this.viewZoom=this.zoom;this.act=''
  this.flock.pick(w)
  if(this.flock.site)this.prepareBirds()
 }
 toggle(){
  this.third=!this.third
  if(this.third){this.reset();this.ensure(this.id,this.r.q===0)}
  this.ui.sync();this.ui.save();this.ui.wake()
  this.ui.tell(this.third?'第三人称':'第一人称',1377)
 }
 tick(c,dt,enabled=true){
  const w=this.w,hero=this.id
  const dx=w.p[0]-this.last[0],dy=w.p[1]-this.last[1],dz=w.p[2]-this.last[2]
  this.delta40=[dx,dy,dz]
  this.dt=dt;this.clock+=dt;this.shown=false;this.handsOnly=false
  if(this.group?.active)return this.group.tick(c,dt)
  this.withBirds=enabled
  if(!enabled){this.water?.update(0,false);this.last=w.p.slice();return c}
  const waitForBody=this.act==='laugh'&&!this.matches(hero,this.year)
  if(this.act&&!waitForBody&&(this.age+=dt)>=lengths[this.act]){
   if(this.act==='laugh'&&Number.isFinite(this.laughFrom))this.face=this.laughFrom
   this.act=''
  }
  if(hypot(dx,dy,dz)>(w.fly?max(2.21,dt*68):2.21))this.reset()
  this.last=w.p.slice()
  this.flock.pick(w)
  this.water?.update(dt,true)
  const dist=hypot(dx,dy)
  const vel=dt>.0001?dist/dt:0
  this.speed=fade(this.speed,vel,1-exp(-dt*17))
  this.slope=fade(this.slope,dt>.0001?dz/dt:0,1-exp(-dt*16))
  if(this.flock.site){
   this.prepareBirds()
   this.flock.tick(dt,vel,this)
   c=w.camera()
  }
  if(w.pose<0&&dist>dt*.12){
   const t=wrap(atan2(dy,dx)-this.face)
   this.face+=clamp(t*(1-exp(-dt*13)),-dt*8.5,dt*8.5)
  }
  if(this.act==='laugh'&&Number.isFinite(this.laughFrom)&&this.speed<.128&&w.pose<0){
   this.face=this.laughFrom+this.laughArc*ramp(this.age,0,.61)*(1-ramp(this.age,5.74,6.49))
  }
  const pond=this.r.shoal,scoop=pond?.scoop
  if(scoop)this.face=wrap(scoop.face+wrap(scoop.yaw-scoop.face)*ramp(scoop.t,0,.269))
  else if(pond?.swimming&&this.speed<.222&&!w.fly){
   this.face+=clamp(wrap(w.a-this.face)*(1-exp(-dt*2.31)),-dt*2.14,dt*2.14)
  }
  if(w.pose>=0)this.face=w.db.actions[w.pose].a
  if(!this.third){
   this.sat=w.pose<0?0:1
   if(pond?.wet&&!w.hop&&!w.fly&&!this.matches(hero,this.year))this.ensure(hero,true)
   if(scoop){
    const t=scoop.t,f=ramp(t,0,.294)*(1-ramp(t,.716,1))
    const follow=f*(1-ramp(abs(wrap(w.a-scoop.view)),.075,.417))
    const round=frog(this.id),height=round?.873:.906*this.card.height/177
    const lift=ramp(t,.344,.573)*(1-ramp(t,.648,.851))
    const dip=ramp(t,0,.233)*(1-ramp(t,.328,.593))+.58*ramp(t,.682,.817)*(1-ramp(t,.817,1))
    const reach=height*(follow*.067+dip*(round?.355:.302))
    const z=max(-.059,w.p[2]+height*(1.64-(round?.256:.318)*dip))
    const local=wrap(scoop.yaw-w.a)
    const pitch=fade(-.861-.234*dip,round?-.653:-.686,lift)
    c={p:[c.p[0]+reach*cos(scoop.yaw),c.p[1]+reach*sin(scoop.yaw),fade(c.p[2],z,follow)],a:c.a+local*follow,
        pitch:fade(c.pitch,pitch,follow),near:.086}
    if(this.matches(hero,this.year)&&this.hero.arms){
     this.handsOnly=true;this.animate(dt)
     // 短袖上臂终止在衣内。第一人称把衣内断面留在画幅下方，前臂、腕和指尖仍用原骨骼。
     if(this.id===8){
      for(let j of [10,13]){
       this.pose.bones[j*12+3]-=.138
       this.pose.bones[j*12+11]-=.059
      }
     }
    }
   }
   return c
  }
  this.ensure(hero,this.r.q===0)
  const sitting=w.pose>=0
  let a=w.a,angle=clamp(w.pitch-(sitting?.241:.204),-1.148,1.023)
  this.viewZoom=fade(this.viewZoom,this.zoom,1-exp(-dt*19))
  let reach=sitting?min(this.viewZoom,2.24):w.fly?this.viewZoom+.762:this.viewZoom
  let off=sitting?.533:w.fly?.162:.31
  const target=[w.p[0],w.p[1],w.eyeZ-(sitting?-.16:w.fly?.562:.24)]
  if(!w.fly&&!w.hop&&pond?.inWater){
   // 水里抬头时相机仍在水面上方，近裁剪面不能钻进水面。
   target[2]=max(target[2],-.011)
   if(pond.swimming)target[2]=fade(target[2],.028,ramp(pond.lakeDepth,.81,1.206))
   if(scoop){
    // 让出掌心和鱼的视线，镜头原本在侧面或玩家主动转动时减小自动避让。
    const d=wrap(scoop.view-scoop.yaw),aim=clamp(1.515-abs(d),0,1.27)
    const t=scoop.t,swing=ramp(t,0,.449)*(1-ramp(t,.646,1))
    const manual=ramp(abs(wrap(w.a-scoop.view)),.072,.41)
    if(manual>.92)scoop.freeLook=true
    scoop.follow=fade(scoop.follow??1,scoop.freeLook?0:1-manual,1-exp(-dt*10.25))
    const follow=swing*scoop.follow*(scoop.f?1:.408)
    a+=follow*scoop.side*aim
    angle=fade(angle,-.326,follow*.91)
    const narrow=clamp(1-this.r.fbW/max(this.r.fbH,1),0,.69)
    reach=fade(reach,clamp(reach*.646,2.015,2.156)+narrow*1.792,follow)
    off=fade(off,.048,follow)
    target[0]+=.374*cos(scoop.yaw)*swing
    target[1]+=.374*sin(scoop.yaw)*swing
    target[2]=fade(target[2],w.p[2]+1.023,swing)
   }
   angle=min(angle,Math.asin(clamp((target[2]+.078)/reach,.0,.713)))
  }
  const boom=[-cos(a)*cos(angle)*reach+off*sin(a),-sin(a)*cos(angle)*reach-off*cos(a),-sin(angle)*reach]
  const safe=this.w.armSafe(target,boom)
  this.arm=min(fade(this.arm,reach,1-exp(-dt*5.7)),reach*safe)
  this.sat=clamp(this.sat+(sitting?1:-1)*dt*1.94,0,1)
  if(!this.matches(hero,this.year))return c
  // 同 engine.camera 的视锥，限制超宽屏近裁剪面四角，保持视距、俯仰和视场角。
  const aspect=this.r.fbW/max(1,this.r.fbH)||16/9
  const extent=hypot(1,Math.tan(31.6*PI/180)*hypot(1,aspect))
  const closeEye=()=>({...c,near:min(c.near||.135,.14/extent)})
  // 后排贴着墙。镜头缩到一米左右时，先移到肩上，避开头部。
  const tight=clamp((1.84-this.arm)/1.06,0,1)
  if(tight>0){
   const shift=(sitting?.45:.68)*tight
   const side=off+shift*reach/max(.71,this.arm)
   const trial=boom.slice()
   trial[0]+=(side-off)*sin(a);trial[1]-=(side-off)*cos(a)
   trial[2]+=(sitting?.074:.354)*tight*reach/max(.71,this.arm)
   const u=this.w.armSafe(target,trial)
   if(reach*u>=this.arm-.045){
    this.arm=min(this.arm,reach*u)
    for(let i=0;i<3;i++)boom[i]=trial[i]
   }else if(this.arm<1.14)return closeEye()
  }
  if(this.arm<(sitting?.74:.86))return closeEye()
  this.shown=true
  this.animate(dt)
  return {p:target.map((v,j)=>v+boom[j]*(this.arm/reach)),a,pitch:angle-.076*max(0,1-this.arm/1.14),near:min(.107,.165/extent)}
 }
 animate(dt){
  const f=frog(this.id),w=this.w,s=this.sat,pond=this.r.shoal
  this.height=f?.873:.906*this.card.height/177
  this.scale=fade(this.height,f?.762:.857,s)
  const run=this.speed>2.37,moving=this.speed>.128,stairs=abs(this.slope)>.107&&moving&&!pond?.near&&(!!w.deck||w.p[2]>=.024)
  let k='idle',t=this.clock/3.328%1
  if(w.fly){k=moving?'glide':'hover';t=(this.clock/(moving?2.08:3.164))%1}
  else if(w.hop){k='hop';t=w.hop.arc?w.hop.u:clamp((2.7-w.vz)/5.4,0,1)}
  else if(s>=.999)k='seat'
  else if(s>0){k='sit';t=s}
  else if(pond?.swimming){
   const propelling=this.speed>.267||pond.sprint>.02
   k=propelling?'swim':'tread'
   this.strokePhase=(this.strokePhase+dt*(propelling?.629+min(this.speed,3.41)*.093+pond.sprint*.347:.511))%1
   t=this.strokePhase
  }
  else if(pond?.inWater&&moving){
   const stride=f?.828:1.128
   this.stage=(this.stage+dt*min(this.speed,2.09)/(this.height*stride))%1
   k='wade';t=this.stage
  }
  else if(moving){
   if(!this.third||pond?.inWater){
    const m=stairs?(f?.694:.802):run?(f?1.715:2.131):(f?.964:1.338)
    this.stage=(this.stage+dt*this.speed/(m*this.height))%1
   }
   k=stairs?(this.slope>0?'stairs':'down'):run?'run':'walk'
   t=this.stage
  }
  if(pond?.scoop&&!w.hop&&!w.fly){
   k=pond.scoop.f?'scoop':'miss';t=pond.scoop.t
  }else if(this.act&&!w.fly&&!w.hop&&s===0&&!pond?.swimming&&(!moving||this.act==='feed')){k=this.act;t=clamp(this.age/lengths[k],0,1)}
  if(this.act==='laugh'&&(moving||s>0||!f)){this.act='';if(k==='laugh')k='idle'}
  if(k==='laugh'&&this.id!==5)k='laughSuit'
  if(!this.hero.rig.records[k])k='idle'
  const live40=this.third&&!w.fly&&!pond?.inWater&&s===0&&(k==='idle'||k==='walk'||k==='run'||k==='stairs'||k==='down'||k==='hop')?walk40(this,k,t,dt):null
  this.pose.apply(this.hero.rig,k,t,dt,w.hop?.024:w.fly||pond?.bathing?.094:.052,live40)
  this.position=[w.p[0]+(w.pose>=0?.047*cos(this.face):0),w.p[1]+(w.pose>=0?.047*sin(this.face):0),w.p[2]+.002+s*(f?.081:.05)]
  const swim=!!pond?.swimming&&!w.fly&&!w.hop
  if(this.immersed<0||!pond?.bathing)this.immersed=swim?1:0
  else this.immersed=fade(this.immersed,swim?1:0,1-exp(-dt*13))
  if(this.immersed>.001){
   // 根骨抬升以统一的胸肩水线为参照，不能让矮身材和小号奶蛙在深水沉下去。
   const waterline=f?1.251:1.166
   this.position[2]=fade(this.position[2],-.32-waterline*this.scale,this.immersed)
  }
  this.drop=!pond?.inWater&&!stairs&&!w.fly&&!w.hop&&w.vz>=-.021
 }
 setup(c,sun,dusk,inside){
  const g=this.g,{p,u}=this.program
  g.disable(g.CULL_FACE);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL)
  g.useProgram(p);g.uniformMatrix4fv(u.VP,false,c.vp)
  g.uniform3fv(u.cam,c.p);g.uniform3fv(u.key_light,sun)
  g.uniform1f(u.dusk,dusk);g.uniform1f(u.indoors,inside?1:0);g.uniform1i(u.print_map,11)
  g.activeTexture(g.TEXTURE11)
  this.cnt=0
 }
 paint(m,pose,at,ang,size,delight,bird=empty,hands=false){
  const g=this.g,{u}=this.program
  g.uniform1f(u.likeness,m.likeness||0)
  g.uniform2f(u.portrait_info,m.pupilScale||1,m.photoDetail??.5)
  g.uniform4fv(u['bones[0]'],pose.bones)
  g.uniform4f(u.place,at[0],at[1],at[2],size)
  g.uniform2f(u.angle,cos(ang),sin(ang))
  g.uniform4fv(u.face,delight);g.uniform3fv(u.bird_color,bird)
  g.bindTexture(g.TEXTURE_2D,m.imprint);g.bindVertexArray(m.vao)
  const indices=hands?m.arms:m.len
  g.drawElements(g.TRIANGLES,indices,g.UNSIGNED_INT,hands?m.len*4:0)
  this.r.stats.draws++;this.r.stats.tri+=indices/3
 }
 shadow(p,a,d,w,intensity,rise=.013){
  let n=this.cnt++*8,v=this.footprint
  v[n++]=p[0];v[n++]=p[1];v[n++]=p[2]+rise;v[n++]=d
  v[n++]=cos(a);v[n++]=sin(a);v[n++]=w;v[n]=clamp(intensity,0,1) // 负值是谷粒的绘制标记
 }
 grain(p,size,yellow,dusk){
  let n=this.cnt++*8,v=this.footprint
  v[n++]=p[0];v[n++]=p[1];v[n++]=p[2];v[n++]=size
  const k=1-.4*dusk
  v[n++]=.91*k;v[n++]=yellow*k;v[n++]=.296*k;v[n]=-1
 }
 finish(c){
  const g=this.g
  if(this.cnt){
   const {p,u}=this.atlas
   g.useProgram(p);g.uniformMatrix4fv(u.VP,false,c.vp)
   g.uniform3fv(u.right0,c.right);g.uniform3fv(u.up0,c.up)
   g.bindVertexArray(this.dropVAO);g.bindBuffer(g.ARRAY_BUFFER,this.dropBuf)
   g.bufferSubData(g.ARRAY_BUFFER,0,this.footprint,0,this.cnt*8)
   g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)
   g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,this.cnt)
   g.disable(g.BLEND);g.depthMask(true)
  }
  g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,this.r.tex[6])
  g.activeTexture(g.TEXTURE0);g.bindBuffer(g.ARRAY_BUFFER,this.r.inst)
 }
 expression(t,happy){
  const q=(t+1.39)%4.22,x=sin(t*1.946)
  const blink=max(1-ramp(abs(q-1.969),.029,.108),1-ramp(abs(q-2.364),.018,.105))
  return [happy?.24+.09*x:.033+.015*x,blink,.33*x,happy?.47:0]
 }
 draw(c){
  if(this.drawer)return
  if(this.group?.active){this.group.draw(c);return}
  const mates=this.schoolmates41?.prepare(c)
  const water=this.water?.visible(c)
  if(water&&!this.ready)this.init()
  if(!this.ready)return
  const birds=this.withBirds&&this.birds&&this.flock.site
  const show=(this.shown||this.handsOnly)&&this.matches(this.id,this.year)
  if(!show&&!birds&&!water&&!mates?.length)return
  this.setup(c,this.r.sun,this.r.dusk,this.r.room)
  if(show){
   this.paint(this.hero,this.pose,this.position,this.face,this.scale,this.pose.mood||this.expression(this.clock,this.act==='feed'||this.act==='wave'),empty,this.handsOnly)
   if(this.drop)this.shadow(this.w.p,this.face,.537,1.414,.419)
   if(this.w.hop)this.shadow(this.w.hop.base,this.face,.52,1.448,.36*exp(-2.31*max(0,this.w.p[2]-this.w.hop.base[2])))
  }
  if(mates?.length)for(const member of mates)this.schoolmates41.paint(member,c)
  if(birds)this.flock.draw(this,c)
  if(water)this.water.draw(c)
  this.finish(c)
 }

 get active(){return !!this.schoolmates41?.room.drawn||!!(this.schoolmates41?.smooth&&this.schoolmates41?.room.waiting52?.length)||this.third||!!this.flock.site||!!this.act||!!this.water?.active}
 install(){
  let panel=$('wardrobe'),box=$('fitStage')
  panel.addEventListener('click',e=>{
   let node=e.target.closest('button')
   if(!node)return
   const t=node.dataset.try,k=node.dataset.year
   if(t){
    if(['coat','summer','autumn','red'].includes(t))this.previewCard.school=true
    if(t==='wave'){this.greeting=0;this.laughter=10}
    if(t==='laugh'&&frog(this.trial)){
     this.sound.giggle?.stop()
     if(!this.sound.silent)this.sound.start().catch(()=>{})
     this.laughter=0;this.greeting=3;this.turnTo=-.797;this.preview.clip=''
    }
    if(t==='left'||t==='right')this.turnTo+=t==='left'?-PI/2:PI/2
    if(t==='frog'&&!frog(this.trial))this.trial=this.trial>6?7:4
    if(t==='raw'&&frog(this.trial))this.trial=5
    if(t==='human'){this.trial=this.trial>6?8:6;this.laughter=10}
    if(t==='coat'&&[2022,2025].includes(this.draft)){this.trial=frog(this.trial)?4:6;this.draftCoat=true}
    if(['autumn','summer','raw'].includes(t))this.draftCoat=false
    if(t==='red'&&extraSummer(this.draft,frog(this.trial))){this.trial=frog(this.trial)?7:8;this.draftRed=true;this.draftCoat=false}
    if(['autumn','summer','raw','coat'].includes(t))this.draftRed=false
    if(t==='autumn')this.trial=frog(this.trial)?4:6
    if(t==='summer')this.trial=frog(this.trial)?7:8
   }else if(k){if(this.draft!==Number(k)){this.draftCoat=false;this.draftRed=false}this.draft=Number(k)}
   else return
   this.refresh();this.ui.wake()
  })
  let drag=null
  box.addEventListener('pointerdown',e=>{
   drag={id:e.pointerId,x:JLPhone.point(e).x}
   box.setPointerCapture(e.pointerId)
  })
  box.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return
   const x=JLPhone.point(e).x;this.turnTo+=(x-drag.x)*.0135;drag.x=x;this.ui.wake()
  })
  box.addEventListener('lostpointercapture',()=>drag=null)
  box.addEventListener('keydown',e=>{
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    this.turnTo+=e.code==='ArrowLeft'?-.28:.28
    e.preventDefault()
   }
  })
 }
 refresh(){
  if(!this.drawer)return
  const v=this.trial,f=frog(v),autumn=v===4||v===6,yr=this.draft
  const extra=extraSummer(yr,f),girls=uses21(yr)&&!f&&this.previewCard.sex==='f'
  if(uses21(yr))this.draftRed=redTrim(v,this.previewCard,this.draftRed)
  this.ensure(v,this.r.q===0,yr,this.draftCoat,this.draftRed)
  for(let b of document.querySelectorAll('#wardrobe [data-year],#wardrobe [data-try]')){
   let {year,try:key}=b.dataset
   if(['wave','left','right'].includes(key))continue
   if(key==='laugh'){b.hidden=!f;continue}
   if(key==='raw'){
    b.hidden=!f
    b.parentNode.classList.toggle('thirdCut',f)
   }
   if(key==='coat'){
    b.hidden=![2022,2025].includes(yr)
    b.parentNode.classList.toggle('hasCoat',!b.hidden||extra)
    b.parentNode.classList.toggle('blueCoat',yr===2025)
   }
   if(key==='red'){
    b.hidden=!extra
    b.childNodes[1].nodeValue=yr===2023?'粉格夏装':'红袖夏装'
    b.querySelector('small').textContent=yr===2023?'粉格白衫':uses21(yr)?'红领白衫':'红袖格领'
    b.querySelector('i').style.background=yr===2023?'linear-gradient(90deg,#cc9a92 9%,#fff 10% 90%,#cc9a92 91%)':''
   }
   const on=key==='red'?extra&&this.draftRed:key==='coat'?this.draftCoat:year?Number(year)===yr:key==='frog'?f:key==='human'?!f:key==='summer'?v>6&&(!extra||!this.draftRed):key==='raw'?v===5:autumn&&!this.draftCoat
   b.setAttribute('aria-pressed',String(on))
   if(year){
    b.title=Number(year)===2021?'男生夏装白身蓝领蓝袖，女生确认用红色，领口和袖子配色推定':Number(year)===2023?'春秋装、灰格和粉格夏装，影像参考':Number(year)===2024?'春秋装、蓝袖和红袖夏装，影像参考':[2022,2025].includes(Number(year))?'春秋装、夏装与研学外套，影像参考':wearInfo(Number(year),v).source
    b.setAttribute('aria-label',year+' 年入学，'+b.title)
   }
  }
  this.wardrobeUI?.(v)
  const ok=this.matches(v,yr,this.draftCoat,this.draftRed)
  $('fitNote').textContent=ok?'拖动转身':'正在取校服…'
  $('fitNote').classList.toggle('waiting',!ok)
  $('applySuit').disabled=!ok
  const note=wearInfo(yr,v,this.draftCoat,this.draftRed),source=$('fitSource')
  $('fitLabel').textContent=(f?'奶蛙':'校友')+' · '+note.label
  const mint=yr===2025,code=yr===2020?20:yr===2022?220:yr===2023?23:yr===2024?24:21
  const autumnButton=$('wardrobe').querySelector('[data-try=autumn]')
  autumnButton.querySelector('small').textContent=code===20?'深身灰袖':code===220?'灰蓝罗纹':code===23?'浅蓝深袖':code===24?'浅蓝翻领':mint?'浅绿双条':'灰蓝斜拼'
  autumnButton.querySelector('i').style.background=code===20?'linear-gradient(90deg,#cccdd1 21%,#211f31 22% 78%,#cccdd1 79%)':code===220?'linear-gradient(90deg,#192646 21%,#bec2cc 22% 78%,#192646 79%)':[23,230].includes(code)?'linear-gradient(90deg,#142546 21%,#a8d4ee 22% 78%,#142546 79%)':[24,240].includes(code)?'linear-gradient(180deg,#adcee7 59%,#192b48 60%)':mint?'linear-gradient(155deg,#c3e0d3 50%,#111e42 51%)':''
  const summerButton=$('wardrobe').querySelector('[data-try=summer]')
  summerButton.childNodes[1].nodeValue=girls?'红袖夏装':yr===2023?'灰格夏装':yr===2024||uses21(yr)&&f?'蓝袖夏装':'夏装'
  summerButton.querySelector('small').textContent=code===20?'弧字白衫':code===220?'红蓝肩线':code===23?'灰格白衫':code===24?'蓝袖格领':mint?'浅蓝拼袖':'蓝袖白衫'
  summerButton.querySelector('i').style.background=code===20?'linear-gradient(180deg,#17234a 18%,#fff 19% 87%,#17234a 88%)':code===220?'linear-gradient(90deg,#23549c 6%,#fff 7% 10%,#bc233c 11% 16%,#fff 17% 83%,#bc233c 84% 89%,#fff 90% 93%,#23549c 94%)':code===23?'linear-gradient(90deg,#778295 9%,#fff 10% 90%,#778295 91%)':code===230?'linear-gradient(90deg,#cc9a92 9%,#fff 10% 90%,#cc9a92 91%)':code===24?'linear-gradient(90deg,#4d83c5 20%,#fff 21% 79%,#4d83c5 80%)':code===240?'linear-gradient(90deg,#b22235 20%,#fff 21% 79%,#b22235 80%)':mint?'linear-gradient(90deg,#182642 12%,#fff 13% 23%,#bfd9f2 24% 76%,#fff 77% 87%,#182642 88%)':''
  if(girls){
   summerButton.querySelector('small').textContent='红领白衫'
   summerButton.querySelector('i').style.background='linear-gradient(90deg,#b22235 20%,#fff 21% 79%,#b22235 80%)'
  }
  if(source.textContent!==note.source)source.textContent=note.source
  const photo=!f&&this.previewCard.surface&&!this.previewCard.school
  if(photo){
   $('fitLabel').textContent='我的形象 · 照片穿搭'
   for(const b of $('wardrobe').querySelectorAll('[data-try=coat],[data-try=summer],[data-try=autumn],[data-try=red]'))b.setAttribute('aria-pressed','false')
   source.textContent='选校服可保留脸和发型'
  }
  $('applySuit').textContent=(photo?'用这个形象':note.action)+'　↗'
 }
 open(){
  this.previewCard={...this.card}
  this.drawer=true;this.trial=this.id;this.draft=this.year;this.draftCoat=this.coat;this.draftRed=this.red
  this.turnTo=this.yaw=.243;this.studio=0;this.greeting=2.4;this.laughter=10
  this.preview.clip='';this.refresh()
  document.body.classList.add('tailoring')
 }
 close(){
  this.sound.giggle?.stop()
  this.drawer=false;this.previewCard=null
  document.body.classList.remove('tailoring')
  if(this.third)this.ensure(this.id,this.r.q===0)
 }
 apply(){
  this.card={...this.previewCard}
  this.id=this.trial;this.year=this.draft;this.coat=this.draftCoat;this.red=this.draftRed;this.third=true
  if(scope.JLHttp)try{localStorage.setItem('JL1-School-suit',String(this.id));localStorage.setItem('JL1-Court-cut',String(this.cut()));localStorage.removeItem('JL1-Court-pick')}catch{}
  this.reset();this.ui.save();this.ui.sync()
 }
 mirror(dt){
  this.studio+=dt;this.greeting+=dt
  const watching=this.matches(this.trial,this.draft,this.draftCoat,this.draftRed)
  if(watching)this.laughter+=dt
  this.sound.giggle?.sync(watching&&frog(this.trial)?this.laughter:-1)
  const wave=this.greeting<1.82,g=this.g,laugh=this.laughter<lengths.laugh&&frog(this.trial)
  this.yaw=fade(this.yaw,this.turnTo,1-exp(-dt*9.6))
  const w=g.drawingBufferWidth,h=g.drawingBufferHeight
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  g.viewport(0,0,w,h);g.depthMask(true)
  g.disable(g.SCISSOR_TEST)
  g.clearColor(.903,.927,.973,1)
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  if(!this.ready||!watching)return
  const box=JLPhone.rect($('fitStage')),view=JLPhone.rect(g.canvas)
  const sx=w/max(1,view.width),sy=h/max(1,view.height),r=max(.15,box.width/max(1,box.height))
  g.viewport(Math.round((box.x-view.x)*sx),Math.round((view.bottom-box.bottom)*sy),max(1,Math.round(box.width*sx)),max(1,Math.round(box.height*sy)))
  const c=JLRender.camera({p:[4.85,-.01,1.347],a:PI,pitch:-.07637,fov:27.6/max(.72,min(r/.737,1)),near:.066,far:11.},r)
  this.setup(c,[.741,.351,.569],0,false)
  if(laugh)this.preview.apply(this.hero.rig,this.trial===5?'stage':'stageSuit',this.laughter/lengths.laugh,dt)
  else this.preview.apply(this.hero.rig,wave?'wave':'idle',wave?this.greeting/1.82:this.studio/3.23%1,dt)
  this.paint(this.hero,this.preview,empty,this.yaw,1,this.preview.mood||this.expression(this.studio,wave))
  this.shadow(empty,this.yaw,.823,1.188,.367,.002)
  this.finish(c)
  g.viewport(0,0,w,h)
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={Cast,unpack,Pose}
scope.JLCast=Cast
})(globalThis)

;
/* 角色册。只有明确选择“记住”的贴图才写入本机数据库。
   清单中没有照片文件名、用户账号、外部链接或原图。 */
;(function(scope){
'use strict'
const $=id=>document.getElementById(id),{min,max,hypot,round,abs}=Math
const cap=(x,a,b)=>max(a,min(b,x))
const press=(p,v)=>p.setAttribute('aria-pressed',String(v))
const W='JL1-Looks',T='surfaces',MAX=6
const nowKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('')
const names=['左眼','右眼','左肩','右肩','衣摆左','衣摆右','左脚','右脚']
const make=(tag,text,klass='')=>{const b=document.createElement(tag);b.textContent=text;b.className=klass;return b}
function local(op,key){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(W,1)
  let stopped=false
  const failed=()=>{stopped=true;reject(Error('浏览器没有开放本机存储'))}
  req.onupgradeneeded=ev=>{
   if(stopped){ev.target.transaction?.abort();return}
   req.result.createObjectStore(T,{keyPath:'key'})
  }
  req.onerror=req.onblocked=failed
  req.onsuccess=()=>{
   const db=req.result
   if(stopped){db.close();return}
   db.onversionchange=()=>db.close()
   let tx,q
   try{
    tx=db.transaction(T,op==='getAll'?'readonly':'readwrite')
    const view=tx.objectStore(T)
    tx.oncomplete=()=>{db.close();resolve(q?.result)}
    tx.onabort=tx.onerror=()=>{db.close();reject(Error('未能写入本机形象'))}
    if(op==='put'){
     // 多个校园标签页都可能在添加形象。计数和新增在同一个写事务内完成。
     const count=view.count()
     count.onsuccess=()=>{
      if(count.result>=MAX){tx.abort();return}
      try{q=view.add(key)}catch{tx.abort()}
     }
    }else q=op==='getAll'?view.getAll(null,MAX):view.delete(key)
   }catch{db.close();failed()}
  }
 })
}
async function save(card){
 const blob=await new Promise(resolve=>card.surface.page.toBlob(resolve,'image/png'))
 if(!blob)throw Error('本机未能保存')
 await local('put',{key:card.key,at:Date.now(),traits:JLPortrait.style(card),short:card.surface.short===true,detail:card.surface.detail,palette:card.surface.palette,blob})
}
async function restore(v){
 if(!/^[0-9a-f]{16}$/.test(v.key)||v.blob?.type!=='image/png'||v.blob.size>5*1024*1024)return null
 const palette={}
 for(const item of ['skin','shirt','sleeve','pants','shoes','hair']){
  const col=v.palette?.[item]
  if(!Array.isArray(col)||col.length!==3||col.some(n=>!Number.isFinite(n)||n<0||n>255))return null
  palette[item]=col.slice()
 }
 const dye=rgb=>Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isFinite(n)&&n>=0&&n<=255)
 for(const part of ['collar','cuff'])if(dye(v.palette[part]))palette[part]=v.palette[part].slice()
 if(Array.isArray(v.palette.bands)&&v.palette.bands.length===10&&v.palette.bands.every(dye))palette.bands=v.palette.bands.map(a=>a.slice())
 const size=JLPortrait.photoHeader(await v.blob.slice(0,32).arrayBuffer())
 if(size?.w!==1024||size?.h!==1024)return null
 const page=new Image(),src=URL.createObjectURL(v.blob)
 try{
  page.src=src;await page.decode()
  if(page.naturalWidth!==1024||page.naturalHeight!==1024)return null
  return {...JLPortrait.style(v.traits),key:v.key,keep:true,surface:{page,palette,short:v.short===true,detail:Number.isFinite(v.detail)?cap(v.detail,0,1):.5}}
 }finally{URL.revokeObjectURL(src)}
}
class Atelier{
 constructor(cast,ui,state){
  this.cast=cast;this.ui=ui;this.cards=[];this.visible=false;this.loading=false;this.token=0
  cast.wardrobeUI=()=>this.refresh()
  this.install()
  // 贴图恢复前可能先关页或进入后台。只有尚未主动变更的同一张卡才延续旧索引。
  const k=state?.style?.savedKey
  if(typeof k==='string'&&/^[0-9a-f]{16}$/.test(k))this.recovering41={card:cast.card,style:{...JLPortrait.style(state.style),savedKey:k}}
  this.ready=this.recover(state?.style)
 }
 async recover(style){
  const before=this.cast.card
  try{
   if(!style?.savedKey)return
   const stored=await local('getAll')
   this.pending=stored.sort((a,b)=>a.at-b.at)
   const item=stored.find(v=>v.key===style.savedKey)
   if(!item){this.recovering41=null;return}
   const card=await restore(item)
   if(!card)return
   this.cards.push(card)
   if(before===this.cast.card){
    const p={...card,...JLPortrait.style(style)}
    this.cast.card=p;this.recovering41=null
    if(this.cast.drawer&&this.cast.previewCard&&!this.cast.previewCard.surface){
     this.cast.previewCard={...p};this.cast.refresh()
    }else this.ui.wake()
   }
   this.shelf()
  }catch{}
 }
 // 先只恢复正在穿的那一套。第一次打开合影或更衣室时，再逐张解码其余贴图。
 ensureShelf(){
  if(this.loadShelf)return this.loadShelf
  this.loadShelf=this.ready.then(async()=>{
   try{
    if(!this.pending&&!localStorage.getItem('JL1-Wardrobe-v1'))return
    const stored=this.pending||await local('getAll')
    const current=new Map(this.cards.map(c=>[c.key,c]))
    const cards=[]
    for(const v of stored.sort((a,b)=>a.at-b.at)){
     const card=current.get(v.key)||await restore(v).catch(()=>null)
     if(card)cards.push(card)
    }
    // 加载期间用户可能操作过选中项。已从本页删除的形象不能恢复。
    this.cards=cards.filter(c=>!current.has(c.key)||this.cards.includes(c))
    this.shelf()
    if(this.cast.drawer)this.refresh()
    if(this.cast.group?.active)this.cast.group.sync()
   }catch{}finally{this.pending=null}
  })
  return this.loadShelf
 }
 shelf(){
  const bin=$('looks')
  bin.replaceChildren();$('savedShelf').hidden=!this.cards.length
  this.cards.forEach((c,i)=>{
   const row=make('div','','lookRow'),use=make('button',''),thumb=make('canvas','')
   thumb.width=thumb.height=72
   thumb.getContext('2d').drawImage(c.surface.page,16,26,354,344,0,0,72,72)
   use.append(thumb,make('span','形象 '+(i+1)+'　'+(c.keep?'本机':'本次')))
   use.dataset.look=c.key;use.onclick=()=>this.wear(c)
   const del=make('button','删除')
   del.setAttribute('aria-label','删除形象 '+(i+1))
   del.onclick=async()=>{
    if(!del.dataset.check){
     del.dataset.check='y';del.textContent='确认删除'
     setTimeout(()=>{del.textContent='删除';delete del.dataset.check},4500)
     return
    }
    del.disabled=true
    try{
     if(c.keep)await local('delete',c.key)
     this.cards=this.cards.filter(v=>v!==c)
     const a=this.cast
     const remove=v=>v?.key===c.key?JLPortrait.style({...v,school:true}):v
     a.card=remove(a.card);a.previewCard=remove(a.previewCard)
     this.ui.ondelete?.(c.key)
     if(a.hero?.custom?.includes(c.key)){
      a.forget(a.hero);a.hero=null;a.task='';a.serial++
     }
     if(c.surface?.page?.tagName==='CANVAS')c.surface.page.width=1
     this.shelf();a.refresh();a.ui.save();this.ui.wake()
    }catch{del.disabled=false;del.textContent='删除失败'}
   }
   row.append(use,del);bin.append(row)
  })
 }
 wear(c){
  const a=this.cast
  a.previewCard={...c,school:false}
  a.trial=c.surface.short?8:6;a.draftCoat=a.draftRed=false;a.laughter=10
  a.turnTo=.034;a.preview.clip=''
  $('fitList').scrollTop=0
  a.refresh();this.ui.wake()
 }
 refresh(){
  const a=this.cast,p=a.previewCard
  if(!p)return
  if(a.drawer)this.ensureShelf()
  const real=a.trial===6||a.trial===8
  $('myStyle').hidden=!real
  $('myShirt').hidden=!p.surface
  $('mySleeves').hidden=!p.surface||p.school
  $('personHeight').value=p.height;$('myHeight').textContent=p.height+' cm'
  for(const el of document.querySelectorAll('[data-body]'))press(el,p.sex===el.dataset.body)
  for(const el of document.querySelectorAll('[data-hair]'))press(el,p.hair===el.dataset.hair)
  for(const el of document.querySelectorAll('[data-sleeve]'))press(el,(el.dataset.sleeve==='short')===(a.trial===8))
  for(const el of document.querySelectorAll('[data-look]'))press(el,real&&p.key===el.dataset.look)
  press($('photoWear'),!p.school);press($('photoSchool'),!!p.school)
 }
 install(){
  const c=this.cast
  const wardrobe=$('wardrobe')
  wardrobe.addEventListener('click',e=>{
   const t=e.target.closest('button')
   if(!t||!c.previewCard)return
   const p=c.previewCard,d=t.dataset
   if(d.body){
    if(p.sex!==d.body){
     p.sex=d.body
     p.hair=p.sex==='f'?'tie':'crop'
     if(p.height===177||p.height===166)p.height=p.sex==='f'?166:177
    }
   }else if(d.hair)p.hair=d.hair
   else if(t.id==='photoWear'&&p.surface){p.school=false;c.trial=p.surface.short?8:6;c.draftRed=c.draftCoat=false}
   else if(t.id==='photoSchool')p.school=true
   else if(d.sleeve){c.trial=d.sleeve==='long'?6:8;c.draftCoat=c.draftRed=false}
   else if(d.try==='human'&&p.surface){c.previewCard=JLPortrait.style({...p,school:true})}
   else if(d.year&&p.surface)p.school=true
   else return
   c.refresh();this.ui.wake()
  })
  $('personHeight').oninput=e=>{if(c.previewCard){c.previewCard.height=+e.target.value;this.refresh();this.ui.wake()}}
  $('createLook').onclick=()=>this.open()
  $('leaveEdit').onclick=()=>this.close()
  $('agreed').onchange=()=>$('chooseFile').disabled=!$('agreed').checked||this.loading
  $('chooseFile').onclick=()=>{if($('agreed').checked&&!this.loading)$('myPortrait').click()}
  $('myPortrait').onchange=e=>{const photo=e.target.files[0];e.target.value='';if(photo)this.load(photo)}
  $('skipFind').onclick=()=>this.stop?.abort()
  $('finishLook').onclick=()=>this.finish()
  $('eyeFrame').onclick=()=>this.zoom(true)
  $('fullFrame').onclick=()=>this.zoom(false)
  $('redoMarks').onclick=()=>{
   if(this.fit){this.fit.points=this.backup.map(p=>p.slice());this.reviewed=!!this.fit.exact;this.zoom(this.eyes)}
  }
  const desk=$('portraitDesk')
  desk.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.sex){
    if(this.sex!==b.dataset.sex){
     this.sex=b.dataset.sex;this.hair=this.sex==='f'?'tie':'crop'
    }
    this.setting()
   }
   if(b.dataset.lock){this.hair=b.dataset.lock;this.setting()}
  })
  this.marks()
  new ResizeObserver(()=>{if(this.visible&&!this.loading&&this.fit)this.zoom(this.eyes)}).observe($('photoBoard'))
 }
 setting(){
  for(const b of document.querySelectorAll('[data-sex]'))press(b,b.dataset.sex===this.sex)
  for(const b of document.querySelectorAll('[data-lock]'))press(b,b.dataset.lock===this.hair)
 }
 open(friend=null){
  if(this.cards.length>=MAX){this.ui.tell('最多留 6 套形象，请先在更衣室删除一套。',2757);return}
  this.ensureShelf()
  this.ui.unlock()
  this.oldFocus=document.activeElement;this.friend=friend;this.visible=true;this.token++
  $('portraitDesk').hidden=false
  $('portraitTitle').textContent=friend?'把好友请到身边':'穿着今天的衣服回校'
  const p=friend?JLPortrait.style():this.cast.previewCard||this.cast.card
  this.sex=p.sex;this.hair=p.hair
  this.setting()
  this.setState(false)
  $('agreed').checked=false;$('storeHere').checked=false
  $('autoPoints').checked=location.protocol!=='file:'
  $('autoPoints').disabled=location.protocol==='file:'
  $('chooseFile').disabled=true
  $('alignMessage').textContent=location.protocol==='file:'?'离线版请手动定位，网站还可自动对齐。':''
  $('agreed').focus({preventScroll:true})
  document.body.classList.add('makingLook')
 }
 close(){
  this.stop?.abort();this.visible=false;this.token++
  this.cancelImage();this.friend=null;this.fit=this.backup=this.drag=null
  this.setState(false)
  $('portraitDesk').hidden=true
  document.body.classList.remove('makingLook')
  if(this.oldFocus?.isConnected)this.oldFocus.focus?.({preventScroll:true})
  this.ui.wake()
 }
 cancelImage(){
  if(this.src)this.src.width=1
  this.src=null
  const c=$('landmarkCanvas');c.width=c.height=1
  $('myPortrait').value=''
 }
 setState(edit,busy=false){
  this.loading=busy
  $('beforePick').hidden=edit||busy;$('afterPick').hidden=!edit||busy
  $('autoWait').hidden=!busy;$('figureGuide').hidden=edit&&!busy
  $('landmarkCanvas').hidden=!edit||busy
  $('chooseFile').textContent=edit?'重新选图':'从相册选照片'
  $('chooseFile').className=edit?'':'primary'
  $('chooseFile').disabled=busy||!$('agreed').checked
  $('finishLook').hidden=!edit
  $('finishLook').disabled=busy
  $('finishLook').textContent=this.friend?'加入合影':'试穿 3D 形象　↗'
  $('skipFind').hidden=!busy
 }
 async load(file){
  if(!$('agreed').checked||this.loading||!this.visible)return
  const token=++this.token
  this.stop?.abort();this.stop=new AbortController()
  this.cancelImage();this.fit=null
  $('alignMessage').textContent=''
  this.setState(false,true)
  $('scanPhase').textContent='读取本机照片…'
  try{
   const image=await JLPortrait.decode(file,this.stop.signal)
   if(token!==this.token){image.width=1;return}
   this.src=image
   const fit=$('autoPoints').checked?await JLPortrait.find(image,this.stop.signal,stage=>{
    if(token===this.token)$('scanPhase').textContent=stage==='body'?'正在本机定位全身…':'正在对齐双眼…'
   }):JLPortrait.anchors(image.width,image.height)
   if(token!==this.token)return
   if(fit.why==='many')throw Error('检测到多个人，请选一张单人的正面全身照。')
   this.fit=fit;this.backup=fit.points.map(p=>p.slice());this.reviewed=!!fit.exact
   this.setState(true)
   $('alignMessage').textContent=fit.auto?(fit.exact?'已自动定位，请确认金点对齐双眼。':'已找到身体，请放大核对双眼。'):fit.why==='body'?'脚或肩膀不清楚，可手动标记或重新选图。':'已进入手动模式，请先标全身，再放大核对双眼。'
   this.zoom(false);$('landmarkCanvas').focus({preventScroll:true})
  }catch(e){
   if(token!==this.token)return
   this.cancelImage();this.setState(false)
   $('alignMessage').textContent=e.message&&e.message.length<80?e.message:'照片读取失败，请换一张试试。'
  }
 }

 zoom(eyes){
  if(!this.src||!this.fit)return
  this.eyes=eyes;this.selected=this.eyes?0:2
  if(eyes)this.reviewed=true
  $('finishLook').textContent=!this.reviewed?'下一步 · 对准双眼':this.friend?'加入合影':'试穿 3D 形象　↗'
  $('alignHelp').textContent=eyes?'拖动两个金点，分别对准画面左、右两眼。看不到脸就先点「全身」。':'绿点放在肩头、衣摆两端和脚踝。把金点移到脸上，再放大核对双眼。'
  press($('fullFrame'),!eyes);press($('eyeFrame'),eyes)
  const board=JLPhone.rect($('photoBoard')),d=min(2,devicePixelRatio||1)
  this.W=board.width;this.H=board.height
  const c=$('landmarkCanvas');c.width=max(2,round(board.width*d));c.height=max(2,round(board.height*d))
  const [l,r]=this.fit.points,ratio=min((this.W-26)/this.src.width,(this.H-26)/this.src.height)
  let scale=ratio,px=this.src.width*.5,py=this.src.height*.5
  if(eyes){
   px=(l[0]+r[0])*.5;py=(l[1]+r[1])*.5
   scale=cap(min(this.W,this.H)/(max(6,hypot(r[0]-l[0],r[1]-l[1]))*(this.fit.exact?3.51:5.3)),ratio,12)
  }
  this.dpr=d;this.zoomK=scale;this.ox=this.W*.5-px*scale;this.oy=this.H*.5-py*scale
  this.paint()
 }
 view(p){return [p[0]*this.zoomK+this.ox,p[1]*this.zoomK+this.oy]}
 paint(){
  if(!this.fit||!this.src)return
  const g=$('landmarkCanvas').getContext('2d'),img=this.src,k=this.zoomK
  const screen=this.fit.points.map(p=>this.view(p)),limit=this.eyes?2:8
  g.setTransform(this.dpr,0,0,this.dpr,0,0)
  g.clearRect(0,0,this.W,this.H)
  g.imageSmoothingQuality='high';g.drawImage(img,this.ox,this.oy,img.width*k,img.height*k)
  if(!this.eyes){
   for(const path of [[2,3,5,4,2],[4,6],[5,7]]){
    g.beginPath();path.forEach((id,j)=>{const p=screen[id];j?g.lineTo(...p):g.moveTo(...p)})
    if(path.length>2){g.fillStyle='#114f4117';g.fill()}
    g.lineWidth=2;g.strokeStyle='#ffffffce';g.stroke();g.lineWidth=1;g.strokeStyle='#0b8067';g.stroke()
   }
  }
  const order=Array.from({length:limit},(_,j)=>j).sort((a,b)=>(a===this.selected)-(b===this.selected))
  for(const i of order){
   const [x,y]=screen[i],rad=i<2&&!this.eyes?4.4:7.8
   const col=i<2?'#f4ad32':'#148c77'
   g.beginPath();g.arc(x,y,rad,0,Math.PI*2)
   g.strokeStyle='#153126a8';g.lineWidth=6;g.stroke()
   g.strokeStyle='#fff';g.lineWidth=4.1;g.stroke()
   g.strokeStyle=col;g.lineWidth=2.7;g.stroke()
   g.beginPath();g.arc(x,y,1.2,0,Math.PI*2);g.fillStyle=col;g.fill()
   if(i===this.selected){
    const u=cap(x,28,this.W-28),v=y<41?y+24:y-23
    g.fillStyle='#103a30e6';g.fillRect(u-25,v-10,50,20)
    g.fillStyle='#fff';g.textAlign='center';g.font='12px sans-serif';g.textBaseline='middle';g.fillText(names[i],u,v)
   }
  }
 }
 marks(){
  const c=$('landmarkCanvas')
  const move=(e,start)=>{
   if(!this.fit||this.loading)return
   const rect=JLPhone.rect(c),pt=JLPhone.point(e)
   const x=pt.x-rect.x,y=pt.y-rect.y
   if(start){
    let nearest=-1,d=41.
    this.fit.points.forEach((p,j)=>{
     if(this.eyes&&j>=2)return
     const [a,b]=this.view(p),d0=hypot(x-a,y-b)
     if(d0<d){d=d0;nearest=j}
    })
    if(nearest<0){
     // 标记不在正确内容附近时，允许点一下目的地来移动已选点。
     if(x<this.ox||y<this.oy||x>this.ox+this.src.width*this.zoomK||y>this.oy+this.src.height*this.zoomK)return
     nearest=this.selected;d=0
    }
    this.selected=nearest
    const mark=this.view(this.fit.points[nearest])
    this.drag={id:e.pointerId,dx:d?mark[0]-x:0,dy:d?mark[1]-y:0}
    c.setPointerCapture(e.pointerId)
   }
   const drag=this.drag
   if(!drag||drag.id!==e.pointerId)return
   this.fit.points[this.selected]=[cap((x+drag.dx-this.ox)/this.zoomK,0,this.src.width-1),cap((y+drag.dy-this.oy)/this.zoomK,0,this.src.height-1)]
   this.paint();e.preventDefault()
  }
  c.onpointerdown=e=>{if(!this.drag&&e.button===0)move(e,true)}
  c.onpointermove=e=>{if(this.drag)move(e,false)}
  c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(this.drag?.id===e.pointerId)this.drag=null}
  c.onkeydown=e=>{
   if(!this.fit)return
   if(/^[1-8]$/.test(e.key)){
    if(+e.key>2&&this.eyes)this.zoom(false)
    this.selected=+e.key-1;this.paint()
   }
   if(!e.key.startsWith('Arrow'))return
   const v=this.fit.points[this.selected],s=e.shiftKey?5:1
   v[0]=cap(v[0]+s*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),0,this.src.width-1)
   v[1]=cap(v[1]+s*((e.key==='ArrowDown')-(e.key==='ArrowUp')),0,this.src.height-1)
   e.preventDefault();this.paint()
  }
 }
 async finish(){
  if(!this.visible||!this.fit||this.loading||!$('agreed').checked)return
  if(!this.reviewed){
   this.zoom(true)
   $('alignMessage').textContent='金点偏到头发或背景时，脸和手的颜色也会偏。请确认两个点都对准了瞳孔。'
   $('landmarkCanvas').focus({preventScroll:true})
   return
  }
  const token=this.token,point=this.fit.points
  let saved=false
  const keep=$('storeHere').checked
  const problem=JLPortrait.usable(point,this.src.width,this.src.height)
  if(problem){$('alignMessage').textContent=problem;return}
  if(this.cards.length>=MAX){$('alignMessage').textContent='形象已满，请先删除一套。';return}
  const dest=this.friend
  try{
   this.loading=true
   $('finishLook').disabled=$('chooseFile').disabled=true;$('finishLook').textContent='正在制作…'
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   await this.ensureShelf()
   if(token!==this.token)return
   if(this.cards.length>=MAX){this.setState(true);$('alignMessage').textContent='形象已满，请先删除一套。';return}
   const surface=JLPortrait.bake(this.src,this.fit)
   const distance=(p,q)=>hypot(point[p][0]-point[q][0],point[p][1]-point[q][1])
   const width=cap((distance(2,3)+distance(4,5))/(distance(2,6)+distance(3,7))/.268,.896,1.126)
   const card={sex:this.sex,hair:this.hair,width:round(100*width)/100,height:this.sex==='f'?166:177,key:nowKey(),keep:false,surface,school:false}
   if(keep){
    // 写本机数据库前保持页面打开。失败时仍提供本次体验，绝不自动转存别处。
    try{
     $('leaveEdit').disabled=true
     localStorage.setItem('JL1-Wardrobe-v1','1')
     await save(card);saved=card.keep=true
    }catch{}finally{$('leaveEdit').disabled=false}
   }
   if(token!==this.token){
    if(saved)await local('delete',card.key).catch(()=>{})
    return
   }
   this.cards.push(card);this.shelf();this.close()
   if(dest)dest(card)
   else this.wear(card)
   if(keep&&!saved)this.ui.tell('本机存储不可用，形象仅保留到关闭页面。',3380)
  }catch{
   if(token!==this.token)return
   this.setState(true)
   $('alignMessage').textContent='没有做成这套形象，请换一张清晰的全身照。'
  }
 }
 key(e){
  if(!this.visible)return false
  if(e.code==='Escape'&&!$('leaveEdit').disabled){e.preventDefault();this.close()}
  if(e.code==='Tab'){
   const a=[...$('portraitDesk').querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(b=>b.getClientRects().length)
   if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus()}
   else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus()}
  }
  return true
 }
}
scope.JLAtelier=Atelier
})(window)


;
// 合影从现场的同一个 WebGL 画布取景。图片只出现在本页内存与用户主动保存的文件中。
;(function(scope){
'use strict'
const {min,max,abs,sin,cos,PI}=Math
const $=s=>document.getElementById(s)
const clamp=(x,a,b)=>max(a,min(x,b))
const frog=id=>id===4||id===5||id===7
const themes=[['heart','比心'],['wave','挥手'],['idle','站好'],['hop','跳起来'],['hover','飞起来']]
function button(label,cb,on=false){
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.onclick=cb
 if(on)b.setAttribute('aria-pressed','true')
 return b
}
class Souvenir{
 constructor(cast,atelier,ui){
  this.c=cast;this.r=cast.r;this.w=cast.w;this.atelier=atelier;this.ui=ui
  this.active=false;this.line=[];this.ticket=0;this.pointers=new Map()
  this.install()
 }
 open(graduation=null){
  if(this.active)return
  this.graduation=graduation
  const c=this.c,w=this.w
  this.active=true;this.ticket++;this.last=0;this.t=0;this.action='heart';this.spacing=.93;this.focus=0
  this.yaw=w.a;this.pitch=clamp(w.pitch,-.51,.11);this.zoom=1;this.rear=false;this.shape='auto';this.cached=null
  this.capture=this.busy=false;this.url='';this.error='';this.mood=null
  this.oldFocus=document.activeElement
  document.body.classList.add('grouping')
  $('souvenir').hidden=false;$('pictureResult').hidden=true
  this.panel('')
  this.ui.unlock();this.ui.wake();c.act='';c.sound.giggle?.stop()
  if(this.graduation){
   this.add(6,JLPortrait.style(),'男同学')
   this.add(8,JLPortrait.style({sex:'f',hair:'tie',height:166}),'女同学')
  }else{
   this.atelier.ensureShelf?.()
   this.add(c.id,c.card,'我',c.year,c.coat,c.red)
  }
  $('groupReturn').focus({preventScroll:true})
 }
 reset(){
  this.pitch=clamp(this.w.pitch,-.51,.11);this.yaw=this.w.a;this.zoom=1;this.spacing=.93;this.rear=false;this.shape='auto';this.cached=null
  this.focus=0;this.sync();this.ui.wake()
 }
 panel(name){
  this.shown=name
  for(const node of document.querySelectorAll('#souvenir [data-pane]'))node.hidden=node.dataset.pane!==name
  for(const b of document.querySelectorAll('#souvenir [data-show]'))b.setAttribute('aria-expanded',String(name===b.dataset.show))
  this.pointers.clear();this.ui.wake()
 }
 again(){
  $('pictureResult').hidden=true
  $('souvenir').classList.remove('proof')
  $('pictureJpg').removeAttribute('src');$('saveJpg').removeAttribute('href')
  if(this.url)URL.revokeObjectURL(this.url)
  this.url='';this.ui.wake()
 }
 close(){
  if(!this.active)return
  this.graduation?.finish();this.graduation=null
  this.ticket++;this.capture=this.busy=false;this.active=false;this.again();this.panel('')
  for(const row of this.line)if(row.mesh)this.c.forget(row.mesh)
  this.line=[];this.sync()
  this.c.reset()
  document.body.classList.remove('grouping')
  $('souvenir').hidden=true
  this.oldFocus?.focus?.({preventScroll:true});this.ui.restore()
 }
 forget(key){
  for(const row of this.line.slice(1))if(row.card.key===key)this.remove(row)
 }
 remove(row){
  if(this.line.indexOf(row)<=0)return
  this.line.splice(this.line.indexOf(row),1)
  if(row.mesh)this.c.forget(row.mesh)
  this.error='';this.sync();this.ui.wake()
 }
 async add(id,card,title,year,coat,red){
  if(!this.active||this.line.length>=4||this.graduation&&(card.key||card.surface))return
  const row={id,card,title,mesh:null,pose:this.c.newPose(),size:frog(id)?.873:.906*card.height/177}
  this.line.push(row)
  this.error='';this.sync();this.ui.wake()
  const current=()=>this.active&&this.line.includes(row)
  try{
   const mesh=await this.c.guest(id,card,year,coat,red,current)
   if(!current()){if(mesh)this.c.forget(mesh);return}
   if(!mesh)throw Error('未加载')
   row.mesh=mesh
  }catch(e){
   if(!current())return
   if(this.line[0]===row){if(this.graduation)this.graduation.fail();else this.close();this.ui.tell('相机暂时没能加载形象，请再试一次。');return}
   this.remove(row);this.error='这位同学没能入镜，请重试'
  }
  this.ui.wake()
 }
 addCard(card){
  this.add(card.surface?.short&&!card.school?8:6,card,'形象 '+(this.atelier.cards.indexOf(card)+1))
 }
 sync(){
  const row=$('groupRow'),choice=$('guestList'),pose=$('portraitPoses')
  row.replaceChildren();choice.replaceChildren();pose.replaceChildren()
  if(!this.active)return
  this.line.forEach((r,i)=>{
   const b=button(r.title+(r.action?' · '+themes.find(q=>q[0]===r.action)[1]:'')+(i?' ×':''),()=>this.remove(r))
   if(i)b.setAttribute('aria-label','移出'+r.title)
   else b.disabled=true
   row.append(b)
  })
  const female=JLPortrait.style({sex:'f',hair:'tie',height:166})
  const options=[['＋ 奶蛙',()=>this.add(4,JLPortrait.style(),'奶蛙')],['＋ 女同学',()=>this.add(8,female,'女同学')],['＋ 男同学',()=>this.add(6,JLPortrait.style(),'男同学')]]
  for(const [label,add] of options)choice.append(button(label,add))
  if(!this.graduation){
  this.atelier.cards.forEach((card,i)=>{
   const btn=button('形象 '+(i+1),()=>this.addCard(card))
   if(card.surface?.page){
    const cv=document.createElement('canvas');cv.width=cv.height=55
    cv.getContext('2d').drawImage(card.surface.page,0,0,390,390,0,0,55,55)
    btn.prepend(cv)
   }
   if(this.line.some(r=>r.card.key===card.key))btn.disabled=true
   choice.append(btn)
  })
  const create=button('＋ 用好友的照片',()=>{
   if(this.atelier.cards.length>=6){this.error='请先到更衣室腾出一个形象位置';return}
   this.atelier.open(card=>{if(this.active){this.addCard(card);this.panel('')}})
  })
  create.className='photoNew';choice.append(create)
  }
  if(this.line.length>=4)for(const b of choice.children)b.disabled=true
  $('poseLayout').hidden=this.line.length<3
  for(const b of document.querySelectorAll('#poseLayout button'))b.setAttribute('aria-pressed',String(b.dataset.shape===this.shape))
  $('companySize').textContent=this.line.length+' / 4'
  $('companyCount').textContent='同行 '+this.line.length
  $('poseName').textContent=themes.find(t=>t[0]===this.action)[1]
  for(const [id,label] of themes)pose.append(button(label,()=>{this.action=id;this.sync();this.panel('')},id===this.action))
  $('groupTurn').textContent=this.rear?'转向镜头':'拍背影'
  $('groupSpace').value=Math.round(this.spacing*100)
  $('groupTilt').value=Math.round(this.focus*100)
  $('groupZoom').value=Math.round(this.zoom*100)
 }
 note(msg){
  const info=$('frameNote')
  if(info.textContent!==msg){info.textContent=msg;info.hidden=!msg}
 }
 search(){
  if(!this.block||this.busy)return
  const yaw=this.yaw,pitch=this.pitch,gap=this.spacing,focus=this.focus,zoom=this.zoom
  this.error=''
  for(let pass=0;pass<2;pass++){
   if(pass){this.pitch=-.154;this.focus=0;this.spacing=min(gap,.84);this.zoom=min(zoom,.943)}
   for(let j=0;j<36;j++){
    this.yaw=yaw+(j%2?-1:1)*Math.ceil(j*.5)*PI/18
    if(!this.layout().issue){this.sync();this.ui.wake();return}
   }
  }
  Object.assign(this,{yaw,pitch,spacing:gap,focus,zoom})
  this.error='这里有点挤，返回漫游，走到空地再拍'
  this.ui.wake()
 }
 layout(){
  const w=this.w,n=this.line.length,a=this.yaw
  const anchor=w.p,width=this.spacing,depth=this.pitch,origin=[anchor[0],anchor[1],anchor[2]+1.04]
  const aspect=this.r.fbW/max(1,this.r.fbH)
  const pair=n>=3&&(this.shape==='pair'||(this.shape!=='row'&&aspect<.81))
  const offsets=pair?(n===3?[0,.637,-.637]:[0,1,-.567,.463]):[0,1,-1,2].slice(0,n)
  const mid=(max(...offsets)+min(...offsets))/2
  const forward=[cos(a),sin(a)],right=[sin(a),-cos(a)]
  const hop=this.action==='hop'?.24:this.action==='hover'?.34:0
  const prior=w.hit,deck=w.deck
  let issue=''
  const positions=[]
  for(let i=0;i<n;i++){
   const col=offsets[i],b=pair?(i>=n-2?.842:0):i?(abs(col-mid)-.5)*.102:0
   const x=anchor[0]+right[0]*col*width+forward[0]*b,y=anchor[1]+right[1]*col*width+forward[1]*b
   const z=w.fly||!i?anchor[2]:w.ground(x,y,anchor[2],.37)
   const p=[x,y,z]
   let ok=!i||(abs(z-anchor[2])<.239&&w.clear(p,.276)&&w.armSafe(origin,[x-origin[0],y-origin[1],z-anchor[2]],.17)>.997)
   if(w.fly&&i&&w.flyZ(x,y,z,z)===null)ok=false
   const cap=max(0,(this.line[i].size||.9)*1.963-1.775)
   const ceiling=w.flyZ(x,y,z,z+hop+.066+cap)
   const lift=ceiling===null?0:max(0,ceiling-z-cap)
   if(!ok)issue='同学被挡住了'
   if(ok&&(ceiling===null||ceiling<z+cap-1e-5)){ok=false;issue='头顶空间不足'}
   positions.push({p,ok,lift,angle:a+(this.rear?0:PI)-(col-mid)*.136})
  }
  w.hit=prior;w.deck=deck
  const field=aspect<.79?54:49
  const tan=Math.tan(field*PI/360)
  const half=.526+(max(...offsets)-mid)*width
  const reach=this.zoom*max(pair?1.569:1.47,half*(aspect>1.35?1.34:1.135)/aspect)/tan
  let target=[origin[0]+right[0]*mid*width,origin[1]+right[1]*mid*width,origin[2]+hop*.69+this.focus+(pair?.143:0)]
  const boom=[-reach*forward[0]*cos(depth),-reach*forward[1]*cos(depth),-reach*sin(depth)]
  const extent=Math.hypot(1,tan*Math.hypot(1,aspect))
  const near=min(.087,.15/extent)
  if(w.armSafe(origin,target.map((v,j)=>v-origin[j]),.156)<.999){
   target=origin
   issue='镜头靠墙了'
  }
  const ratio=w.armSafe(target,boom,.156)
  const p=target.map((v,i)=>v+boom[i]*ratio)
  if((ratio<.72||ratio<.92&&this.zoom*ratio<.92)&&!issue)issue='镜头靠墙了'
  if(!issue)for(const q of positions){
   if(w.armSafe(p,[q.p[0]-p[0],q.p[1]-p[1],q.p[2]+1.51-p[2]],.081)<.98){issue='视线被挡住了';break}
  }
  return {eye:{p,a,pitch:depth,fov:field,near},hop,positions,issue,pair}
 }
 place(){
  const w=this.w
  const key=[...w.p,w.revision,w.fly,this.line.length,this.yaw,this.pitch,this.focus,this.zoom,this.spacing,this.shape,this.rear,this.action,this.r.fbW,this.r.fbH].join('/')
  if(!this.cached||this.cached.key!==key||w.motion?.size)this.cached={key,...this.layout()}
  const {eye,hop,positions,issue}=this.cached
  positions.forEach(({p,ok,lift,angle},i)=>{
   const r=this.line[i]
   r.visible=ok;r.angle=angle
   r.at=[p[0],p[1],p[2]+min(lift,.006+hop+(this.action==='hover'?.058*sin(this.t*2+i*.78):0))]
   r.floor=p
  })
  this.block=!!issue
  this.note(this.error||(issue?issue+' · 找空位':this.line.some(r=>!r.mesh)?'等同学入镜…':''))
  this.ready=!this.busy&&!this.block&&this.line.every(r=>r.mesh)
  $('takeJpg').disabled=!this.ready
  return eye
 }
 tick(cam,dt){
  if(this.graduation?.busy)dt=0
  this.t+=dt
  const eye=this.place()
  this.line.forEach((r,i)=>{
   if(!r.mesh||!r.visible)return
   const phase=this.t*1.62+i*.72,t=(this.t+i*.26)/3.19
   let k=this.action,u=k==='heart'?.50+.036*sin(phase*.7):k==='wave'?.487+.109*sin(phase*3.14):k==='hop'?.489+.044*sin(phase):t%1
   if(k==='idle'&&this.w.fly)k='hover'
   r.pose.apply(r.mesh.rig,k,u,dt,.055)
  })
  return eye
 }
 draw(cam){
  const c=this.c
  if(!c.ready||!this.active)return
  c.setup(cam,this.r.sun,this.r.dusk,this.r.room)
  for(const row of this.line){
   if(!row.mesh||!row.visible)continue
   const {mesh,pose,at,angle,size}=row
   c.paint(mesh,pose,at,angle,size,[.239,0,.014,.34])
   if(!this.w.fly&&this.w.p[2]>-.02){
    const air=at[2]-row.floor[2]
    c.shadow(row.floor,angle,.49,1.15,air>.15?.19:.403)
   }
  }
  c.finish(cam)
 }
 shoot(){
  if(!this.ready||this.busy||this.url||!this.active)return
  if(this.graduation)return this.graduation.shoot()
  this.panel('');this.capture=this.busy=true;this.error=''
  this.ui.wake()
 }
 before(){
  if(!this.capture)return
  const {fbW:w,fbH:h}=this.r
  const scale=min(2048/max(w,h),Math.sqrt((this.r.q===0?1350000:2000000)/max(1,w*h)))
  this.size=[w,h]
  if(!JLArt.pixel&&scale>1.08)this.r.size(2*Math.round(w*scale/2),2*Math.round(h*scale/2))
 }
 // 同帧编码，不启用 preserveDrawingBuffer，也不截取控制台或照片原件。
 after(){
  if(!this.capture)return
  this.capture=false
  const id=++this.ticket
  const restore=()=>{if(this.size)this.r.size(...this.size);this.size=null}
  const done=blob=>{
   if(id!==this.ticket||!this.active)return
   this.busy=false
   if(!blob||!blob.size){this.error='没有存下画面，请再试一次。';this.ui.wake();return}
   this.url=URL.createObjectURL(blob)
   $('pictureJpg').src=$('saveJpg').href=this.url
   $('saveJpg').download='吉林一中·合影-'+new Date().toISOString().slice(0,19).replace(/\D/g,'')+'.jpg'
   $('pictureResult').hidden=false
   $('souvenir').classList.add('proof')
   $('againJpg').focus({preventScroll:true});this.ui.wake()
  }
  try{JLArt.still(this.r.canvas).toBlob(done,'image/jpeg',.945)}catch(e){done(null)}
  finally{restore()}
 }
 key(e){
  if(!this.active)return false
  if(e.altKey||e.ctrlKey||e.metaKey)return true
  if(this.graduation?.key(e))return true
  if(e.code==='Escape'||e.code==='KeyI'){
   e.preventDefault()
   if(!e.repeat){if(this.url)this.again();else if(this.shown)this.panel('');else this.close()}
  }else if(e.code==='Space'&&!e.repeat&&!this.url){
   e.preventDefault();this.shoot()
  }else if(e.target?.type!=='range'&&!this.url){
   if(e.code==='ArrowLeft')this.yaw+=.069
   if(e.code==='ArrowRight')this.yaw-=.069
   if(e.code==='ArrowUp')this.pitch=clamp(this.pitch+.039,-.856,.22)
   if(e.code==='ArrowDown')this.pitch=clamp(this.pitch-.039,-.856,.22)
   this.ui.wake()
  }
  return true
 }
 install(){
  $('frameNote').onclick=()=>this.search()
  for(const b of document.querySelectorAll('#poseLayout button'))b.onclick=()=>{
   this.shape=b.dataset.shape;this.error='';this.sync();this.ui.wake()
  }
  $('groupReturn').onclick=()=>this.close()
  $('takeJpg').onclick=()=>this.shoot()
  $('againJpg').onclick=()=>this.again()
  $('endJpg').onclick=()=>this.close()
  $('groupReset').onclick=()=>this.reset()
  $('groupTurn').onclick=()=>{this.rear=!this.rear;this.sync();this.ui.wake()}
  for(const b of document.querySelectorAll('#souvenir [data-show]'))b.onclick=()=>{
   this.error='';this.sync();this.panel(this.shown===b.dataset.show?'':b.dataset.show)
  }
  for(const [name,field] of [['groupSpace','spacing'],['groupZoom','zoom'],['groupTilt','focus']]){
   $(name).oninput=e=>{this[field]=+e.target.value/100;this.ui.wake()}
  }
  const drag=$('compose')
  const gap=()=>{const [a,b]=this.pointers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
  drag.onpointerdown=e=>{
   if(this.shown){this.panel('');return}
   if(e.button!==0||this.pointers.size>=2)return
   e.preventDefault();drag.setPointerCapture(e.pointerId)
   this.pointers.set(e.pointerId,JLPhone.point(e));this.ui.wake()
  }
  drag.onpointermove=e=>{
   const v=this.pointers.get(e.pointerId)
   if(!v)return
   const p=JLPhone.point(e),before=gap()
   this.pointers.set(e.pointerId,p)
   if(this.pointers.size===1){
    this.yaw-=(p.x-v.x)*.0067
    this.pitch=clamp(this.pitch+(p.y-v.y)*.0042,-.856,.22)
   }else if(before>4&&gap()>4){
    this.zoom=clamp(this.zoom*before/gap(),.42,1.78)
    $('groupZoom').value=Math.round(this.zoom*100)
   }
   this.ui.wake()
  }
  drag.onpointerup=drag.onlostpointercapture=drag.onpointercancel=e=>this.pointers.delete(e.pointerId)
  drag.onwheel=e=>{
   e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(e.deltaY*.001),.42,1.78)
   $('groupZoom').value=Math.round(this.zoom*100);this.ui.wake()
  }
 }
}
scope.JLSouvenir=Souvenir
})(window)

;
/* 三楼大厅。用游戏已有的 AudioContext 实时合成琴音，自由录音限本页，接力谱存在本机，不使用麦克风。 */
;(function(scope){
'use strict'
const $=id=>document.getElementById(id),keys='AWSEDFTGYHUJK',names='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const label=n=>names[n%12]+(Math.floor(n/12)-1)
const initial=()=>JLPhone.size().w<607?13:25
// 自编的四小节练习。音高相对于中央 C，以八分音符为一拍。
const melody=[[0,2,4],[2,4,2],[3,7,2],[4,9,3],[6,7,2],[8,4,3],[10,2,2],[12,0,4],[16,5,2],[18,7,2],[20,9,2],[21,12,3],[24,7,2],[26,4,2],[28,0,5]]
const now=()=>performance.now()
// 120 拍/分，4/4。独立谱夹不读写自由弹录音。首键起拍，无麦克风权限。
class DeskRelay{
 constructor(piano){
  this.p=piano;this.active=false
  this.key='JL1-Recess41-Relay'
  this.toggle=$('relayToggle')
  this.toggle.onclick=()=>this.active?this.leave():this.enter()
  this.root=$('pRelay')
  this.ctrl=[...this.root.querySelectorAll('[data-rl]')]
  this.ctrl.forEach(b=>b.onclick=()=>this.action(b.dataset.rl))
  this.meter=Array.from({length:16},()=>$('rlMeter').appendChild(document.createElement('i')))
  this.takes=[[],[]]
  try{
   const data=JSON.parse(localStorage.getItem(this.key))
   const valid=v=>Number.isInteger(v)&&v>=0
   if(Array.isArray(data)&&data.length===2&&data.every(a=>Array.isArray(a)&&a.length<=256&&a.every(z=>
    Array.isArray(z)&&z.length===3&&z.every(valid)&&z[0]>=36&&z[0]<=96&&z[1]<8000&&z[2]>0&&z[1]+z[2]<=8000)))
    this.takes=data
  }catch{}
 }
 enter(){
  const p=this.p
  p.cancel();this.active=true;this.sustain=p.sustain;p.sustain=false
  this.octave=p.start;p.start=60;p.build()
  this.toggle.textContent='自由弹';this.toggle.setAttribute('aria-pressed','true')
  this.root.hidden=false;p.root.classList.add('relayOn')
  this.warning='';this.hint()
 }
 leave(){
  if(!this.active)return
  const p=this.p
  this.active=false;this.root.hidden=true;p.root.classList.remove('relayOn')
  this.toggle.textContent='接一段';this.toggle.setAttribute('aria-pressed','false')
  p.cancel();p.sustain=this.sustain;p.start=this.octave;p.build();p.help()
 }
 hint(){
  if(!this.active)return
  const s=this.session,a=this.takes[0].length,b=this.takes[1].length
  const recording=s?.mode==='rec',running=!!s
  this.p.info.textContent=this.p.sound.silent?'已静音 · 仍可录谱':'120 拍 / 分 · 4/4 · 只在本机留谱'
  $('rlStep').textContent=running?(recording?(s.part?'同桌接':'我先弹'):s.name):(a?'甲 '+a+' 音':'四小节')+(b?' · 乙 '+b+' 音':'')
  $('rlHelp').textContent=this.warning||(recording?(s.at==null?'按第一个音起拍，弹满 16 拍自动收尾':'再按一次可提前收尾'):
   running?'可以跟着弹':!a?'选「我先弹」录四小节，可独自分两次弹':!b?'把琴递给同桌，选「同桌接」续四小节':'回听前后两段，或一起合奏')
  const labels=[a?'重弹甲':'我先弹',b?'重弹乙':'同桌接','回听','慢听','合奏',this.confirm?'确定清空':'清空']
  this.ctrl.forEach((btn,i)=>{
   const current=running&&s.id===btn.dataset.rl
   btn.textContent=current?(recording?(s.at==null?'取消':'收尾'):'停止'):labels[i]
   btn.setAttribute('aria-pressed',String(!!current))
   btn.disabled=running?!current:(!a&&i>0)||(i===4&&!b)
  })
  if(!running||s.at==null)this.meter.forEach(el=>el.className='')
 }
 action(id){
  const p=this.p
  if(this.session){if(this.session.mode==='rec')this.finish();else p.cancel();return}
  const yes=this.confirm
  p.cancel();this.warning=''
  if(id==='clear'){
   if(!yes){this.confirm=true;this.warning='再点一次清空两段琴谱';this.hint();return}
   this.takes=[[],[]];this.persist();this.hint();return
  }
  if(id==='0'||id==='1'){
   this.session={id,mode:'rec',part:Number(id),events:[],at:null}
   this.hint();return
  }
  const slow=id==='slow'?1.5:1,duet=id==='duet'
  const span=(!duet&&this.takes[1].length?16000:8000)*slow
  this.session={id,mode:'play',name:duet?'合奏':slow>1?'慢听':'回听',at:now()}
  this.hint();if(!p.sound.silent)p.sound.start().catch(()=>{})
  this.takes.forEach((clip,i)=>{
   for(const [n,t,d] of clip){
    const key=Symbol(),start=slow*(t+(duet?0:8000*i))
    p.timers.push(setTimeout(()=>p.down(key,n,true),start),setTimeout(()=>p.up(key),start+d*slow))
   }
  })
  this.beat(slow,span)
 }
 beat(slow,span){
  const s=this.session,step=()=>{
   if(this.session!==s)return
   const time=now()-s.at
   if(time>=span){if(s.mode==='rec')this.finish();else this.p.cancel();return}
   const i=Math.floor(time/(500*slow))%16
   const who=s.mode==='rec'?(s.part?'乙':'甲'):s.id==='duet'?'合奏':time<8000*slow?'甲':'乙'
   $('rlStep').textContent=who+' · '+(1+(i>>2))+' 小节'
   this.meter.forEach((el,j)=>el.className=j===i?'now':j<i?'done':'')
   this.timer=setTimeout(step,Math.min(span-time,500*slow-time%(500*slow))+1)
  }
  step()
 }
 press(held,n){
  const s=this.session
  if(s?.mode!=='rec')return
  if(s.at==null){s.at=now();this.hint();this.beat(1,8000)}
  const offset=Math.round(now()-s.at)
  if(offset>=8000||s.events.length>=256)return
  held.rel=[n,offset,0];s.events.push(held.rel)
  if(s.events.length>=256)queueMicrotask(()=>{if(this.session===s)this.finish()})
 }
 release(h){
  const s=this.session
  if(h.rel&&s?.mode==='rec')h.rel[2]=Math.min(8000-h.rel[1],Math.max(64,Math.round(now()-s.at)-h.rel[1]))
 }
 finish(){
  const s=this.session
  if(s.events.length){
   for(const h of this.p.hand.values())this.release(h)
   for(const e of s.events)if(!e[2])e[2]=Math.min(160,8000-e[1])
   this.takes[s.part]=s.events;this.persist();this.session=null
  }
  this.p.cancel()
 }
 persist(){
  try{
   if(this.takes[0].length)localStorage.setItem(this.key,JSON.stringify(this.takes))
   else localStorage.removeItem(this.key)
   this.warning=''
  }catch{this.warning='无法写入本机，改动只在本页有效'}
 }
 cancel(){
  clearTimeout(this.timer)
  if(this.session?.mode==='rec'&&this.session.events.length)this.warning='这次录琴已取消，之前的琴谱保留'
  else if(this.confirm)this.warning=''
  this.session=null;this.confirm=false
 }
}
class Piano{
 constructor(sound,toggle,leave){
  this.sound=sound;this.toggle=toggle;this.leave=leave
  this.root=$('piano');this.board=$('ivories');this.info=$('pianoInfo')
  this.start=60;this.hand=new Map();this.voices=new Set();this.sustain=false
  this.relay=new DeskRelay(this);this.tape=[];this.inks=new Map();this.notes=new Map();this.timers=[]
  this.ctrl=Object.fromEntries([...this.root.querySelectorAll('[data-keytool]')].map(b=>[b.dataset.keytool,b]))
  for(const [k,b]of Object.entries(this.ctrl))b.addEventListener('click',()=>this.tool(k))
  const pick=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('#ivories [data-note]')
  const gliss=e=>{
   const id='p'+e.pointerId,n=pick(e),value=n?Number(n.dataset.note):null
   if(this.hand.get(id)?.n===value)return
   this.up(id)
   if(n)this.down(id,value)
  }
  this.board.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return
   e.preventDefault()
   this.board.setPointerCapture(e.pointerId)
   gliss(e)
  })
  this.board.addEventListener('pointermove',e=>{if(this.board.hasPointerCapture(e.pointerId))gliss(e)})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])this.board.addEventListener(type,e=>this.up('p'+e.pointerId))
  this.board.addEventListener('click',e=>{
   const n=e.target.closest('[data-note]')
   if(e.detail===0&&n){const id=Symbol();this.down(id,+n.dataset.note);setTimeout(()=>this.up(id),270)}
  })
  this.board.addEventListener('contextmenu',e=>e.preventDefault())
  const rest=()=>{if(this.on){this.cancel();this.help()}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()})
  for(const k of ['blur','pagehide'])window.addEventListener(k,rest)
  this.size=new ResizeObserver(()=>{if(this.on&&initial()!==this.count){this.cancel();this.build();this.help()}})
 }
 enter(action){
  this.on=true;this.sustain=false;this.pedal=false;this.size.observe(this.root)
  $('pianoTitle').textContent=['①','②','③'][Number(action.k[1])-1]+'号楼 · 三楼钢琴'
  this.build();this.help();$('pianoExit').focus({preventScroll:true})
 }
 exit(){
  this.relay.leave();this.size.disconnect();this.cancel();this.on=false;this.notes.clear()
  if(this.bus){const b=this.bus;this.bus=null;setTimeout(()=>b.disconnect(),180)}
 }
 build(){
  const board=this.board
  this.count=initial();this.inks.clear();board.replaceChildren()
  const total=this.count===13?8:15
  board.style.setProperty('--count',total)
  let j=0
  for(let i=0;i<this.count;i++){
   const n=this.start+i,dark=names[n%12].includes('♯')
   const el=document.createElement('button')
   el.type='button';el.dataset.note=n;el.className=dark?'ebony':'ivory'
   el.style.setProperty('--pos',j)
   el.setAttribute('aria-label',label(n))
   const txt=document.createElement('span');txt.textContent=label(n)
   el.append(txt)
   if(!dark)j++
   if(i<keys.length){const hot=document.createElement('kbd');hot.textContent=keys[i];el.append(hot)}
   board.append(el);this.inks.set(n,el)
  }
  this.update()
 }
 update(){
  const c=this.ctrl
  $('pianoRange').textContent=label(this.start)
  c.lower.disabled=this.start<=36||!!this.playing
  c.higher.disabled=this.start>=72||!!this.playing
  c.sound.textContent=this.sound.silent?'开声音':'静音'
  c.sustain.setAttribute('aria-pressed',!!(this.sustain||this.pedal))
  c.capture.setAttribute('aria-pressed',!!this.rec)
  c.capture.lastChild.textContent=this.rec?'停止':'录下'
  c.listen.disabled=!this.tape.length||!!this.rec
  for(const k of ['lesson','listen']){
   c[k].setAttribute('aria-pressed',this.playing===k)
   c[k].textContent=this.playing===k?'停止':k==='lesson'?'示范':'回放'
  }
 }
 help(){
  this.update()
  if(this.relay.active){this.relay.hint();return}
  this.info.textContent=this.sound.silent?'声音已关，点「开声音」继续':!this.sound.ctx?'点琴键开始':this.rec?'正在记录琴键 · 最长 45 秒':this.playing==='lesson'?'三楼午后 · 跟着亮起的键一起弹':this.playing?'正在回放刚才的琴声':this.tape.length?'留在本页的旋律 · '+this.tape.length+' 个音':matchMedia('(pointer:coarse)').matches?'多指按下和弦，滑动连奏':'A 到 K 弹奏 · Shift 升八度 · 空格延音 · Esc 起身'
 }
 // 一对轻微失谐的弦，加独立衰减的泛音和极短的琴槌声。只生成按到的键。
 sample(ctx,n){
  if(this.notes.has(n))return this.notes.get(n)
  const rate=24000,f=440*2**((n-69)/12),t=Math.min(5.2,4.8*(260/f)**.26)
  const b=ctx.createBuffer(1,Math.floor(rate*t),rate),samples=b.getChannelData(0)
  const partials=[[1,.59,4.8],[1.00145,.30,5.4],[2.001,.32,6.9],[3.004,.137,10.2],[4.009,.063,15.2],[5.018,.055,22],[6.038,.024,28],[7.061,.023,35]]
  for(const [p,g,decay]of partials){
   if(f*p>rate*.43)continue
   const w=f*p*2*Math.PI/rate,k=2*Math.cos(w),s=Math.exp(-decay/samples.length)
   let x=0,y=-Math.sin(w),amp=g
   for(let i=0;i<samples.length&&amp>.00016;i++){
    const z=x*k-y;y=x;x=z;samples[i]+=amp*x;amp*=s
   }
  }
  let seed=37
  for(let i=0;i<samples.length;i++){
   if(i<800){seed=seed*16807%2147483647;samples[i]+=(seed/2147483647-.5)*.051*(1-i/800)**3}
   samples[i]*=.232*Math.min(1,i/83,(samples.length-i)/1800)
  }
  if(this.notes.size>29)this.notes.delete(this.notes.keys().next().value)
  this.notes.set(n,b)
  return b
 }
 strike(n,soft){
  if(this.sound.silent)return
  this.sound.start().catch(()=>{})
  const ctx=this.sound.ctx
  if(!ctx||!this.sound.g){this.info.textContent='当前设备无法播放钢琴声音';return}
  if(!this.bus){
   const b=this.bus=ctx.createDynamicsCompressor()
   b.threshold.value=-7;b.ratio.value=3;b.attack.value=.003;b.release.value=.18
   b.connect(this.sound.g)
  }
  const src=ctx.createBufferSource(),amp=ctx.createGain()
  const v={src,amp,n};amp.gain.value=soft?.72:1
  src.buffer=this.sample(ctx,n)
  src.connect(amp);amp.connect(this.bus)
  if(this.voices.size>=16)this.end(this.voices.values().next().value,.02)
  this.voices.add(v)
  src.onended=()=>{this.voices.delete(v);src.disconnect();amp.disconnect()}
  src.start()
  return v
 }
 end(v,t=.068){
  if(!v||!this.voices.delete(v))return
  const c=this.sound.ctx.currentTime
  v.amp.gain.setTargetAtTime(0,c,t)
  v.src.stop(c+t*6)
 }
 down(id,n,auto=false){
  if(!this.on||this.hand.has(id))return
  const held={n,auto,voice:this.strike(n,auto)}
  if(!auto)this.relay.press(held,n)
  if(this.rec&&!auto){
   held.event={n,t:now()-this.rec.start,d:0}
   this.rec.events.push(held.event)
  }
  this.hand.set(id,held)
  this.inks.get(n)?.classList.add('pressed')
  if(!this.relay.active&&!this.rec&&!this.playing&&!this.sound.silent)this.info.textContent=[...new Set([...this.hand.values()].map(v=>label(v.n)))].join('  ·  ')
 }
 up(id){
  const h=this.hand.get(id);if(!h)return
  this.hand.delete(id)
  if(![...this.hand.values()].some(v=>v.n===h.n))this.inks.get(h.n)?.classList.remove('pressed')
  this.relay.release(h)
  if(h.event&&this.rec)h.event.d=Math.max(64,now()-this.rec.start-h.event.t)
  if(this.sustain||this.pedal){if(h.voice)h.voice.pedalled=true}
  else this.end(h.voice)
  if(this.hand.size===0&&!this.playing&&!this.rec)this.help()
 }
 lift(){
  if(!this.pedal&&!this.sustain)for(const v of this.voices)if(v.pedalled)this.end(v)
  this.update()
 }
 cancel(){
  this.relay.cancel()
  for(const t of this.timers)clearTimeout(t)
  this.timers.length=0
  for(const id of this.hand.keys())this.up(id)
  for(const v of this.voices)this.end(v,.019)
  if(this.rec){
   if(this.rec.events.length){
    const t0=this.rec.events[0].t
    this.tape=this.rec.events.map(({n,t,d})=>({n,t:t-t0,d}))
    this.tapeStart=this.rec.octave
   }
   this.rec=null
  }
  this.pedal=false;this.playing=''
  this.help()
 }
 tool(k){
  if(k==='sound'&&this.relay.active){this.toggle();this.help();return}
  if(k==='sustain'){this.sustain=!this.sustain;this.lift();return}
  const stop=(k==='capture'&&this.rec)||k===this.playing
  this.cancel()
  if(stop)return
  if(k==='sound'){this.toggle();this.help();return}
  if(k==='lower'||k==='higher'){
   this.start=Math.min(72,Math.max(36,this.start+(k==='higher'?12:-12)))
   this.build();return
  }
  if(k==='capture'){
   this.rec={events:[],start:now(),octave:this.start}
   this.timers.push(setTimeout(()=>this.cancel(),45000))
   this.help();return
  }
  if(this.sound.silent){this.help();return}
  if(k==='listen'&&!this.tape.length)return
  this.sound.start().catch(()=>{})
  this.playing=k
  if(k==='listen'){this.start=this.tapeStart;this.build()}
  this.help()
  const score=k==='lesson'?melody.map(([t,n,d])=>({n:this.start+n,t:t*202,d:d*183})):this.tape
  let last=0
  for(const {n,t,d}of score){
   const id=Symbol()
   this.timers.push(setTimeout(()=>this.down(id,n,true),t),setTimeout(()=>this.up(id),t+d))
   last=Math.max(last,t+d)
  }
  this.timers.push(setTimeout(()=>{this.playing='';this.timers.length=0;this.help()},last+160))
 }
 key(e,up=false){
  if(e.code==='Escape'&&!up){e.preventDefault();this.leave();return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(e.code==='Space'){e.preventDefault();this.pedal=!up;this.lift();return}
  const idx=e.code.startsWith('Key')?keys.indexOf(e.code.slice(3)):-1
  if(idx<0)return
  e.preventDefault()
  if(up)this.up(e.code)
  else if(!e.repeat)this.down(e.code,this.start+idx+(e.shiftKey?12:0))
 }
}
scope.JLPiano=Piano
})(globalThis)

;
/* 本地启动、步行交互、当年上学的路、楼层索引与可保存的粉笔书写。 */
'use strict'
;(async function(){
const $=id=>document.getElementById(id)
const {Walk,Guide,clamp,wrap}=JLPhysics
const {Engine,readDB,nextFrame}=JLRender
const {cos,sin,hypot,PI,min,max,abs}=Math,view=$('view')
const args=new URLSearchParams(location.search)
let panoBack=null
const defaultTouch=matchMedia('(pointer:coarse)').matches
const flags={touch:defaultTouch,eco:false,pad:false,info:false,perf:false,hidden:false,run:false,paused:false,active:false}
let db,w,renderer,sound,folio,court,cast,shoal,atelier,souvenir,profile,keyName,cached={},ready=false,panel='',timer,playing=null,recent=[],keys=new Set(),dx=0,dy=0,rise=0
let frames=0,stats=[],prev=0,quality=Number(args.get('quality')||1),scale=1,duskGoal=0,labels=[],current=[],pickIndex=0,anchor=0,activeK='T1',activeF=3,group='全部',hasInk={},placing=false,fromGate=false
const native={w:0,h:0},allowLoop=!args.has('pause')
const cadence=new JLRender.Cadence()
const lockRate=[24,30,48,60].includes(+args.get('hz'))?+args.get('hz'):0
const frameGoal=()=>lockRate||Math.min(flags.eco?30:60,flags.eco?cadence.eco:cadence.active)
function loopSafe(fn){return (...args)=>{try{return fn(...args)}catch(e){console.warn(e.message)}}}
const read=loopSafe((key)=>JSON.parse(localStorage.getItem(key)))
const write=loopSafe((key,v)=>localStorage.setItem(key,JSON.stringify(v)))

const budget={token:'',level:1,audio:false,timer:0,failures:0,defer:false}
const inWindow=u=>u
function bar(p,txt){$('loader').firstElementChild.style.width=p*100+'%';if(txt)$('loadingText').innerText=txt}
function tell(t,duration=2450){
 $('toast').innerText=t;$('toast').hidden=false;clearTimeout(timer)
 timer=setTimeout(()=>$('toast').hidden=true,duration)
}
function hint(t,t0=5500){
 $('hint').hidden=false;$('hint').innerText=t
 clearTimeout(hint.t);hint.t=setTimeout(()=>$('hint').hidden=true,t0)
}
const qualityNames=['流畅','均衡','精细']
function setSize(){
 return applySize(renderer.q)
}
// 用户切档、自动调节和屏幕转向都可能重新申请缓冲。失败时同样回退。
function applySize(requested){
 try{
  renderer.quality(requested);fitView()
 }catch{
  if(renderer.gl.isContextLost())return false
  try{renderer.quality(0);fitView()}catch(e){
   if(!ready)throw e
   flags.paused=true;resetThumbs();showFailure('浏览器没有足够的图形资源切换画质。');return false
  }
  if(budget.level===1)quality=0
  qualityUI()
  if(ready){storeLater();tell('图形资源不足，已切回流畅画质。',3200)}
 }
 return true
}
function fitView(){
 wake()
 if(folio?.on)folio.fit()
 const rect=JLPhone.rect(view)
 const q=renderer.q
 // 隐藏触屏操控、连接键盘或从主屏幕横屏启动时，仍沿用 iOS 的画面预算。
 const target=renderer.iosWeb?[824*464,1024*576,1280*720][q]:
  db.meta.lightWeb&&flags.touch?[907*510,1160*653,1560*877][q]:(renderer.integrated?[1280*720,1440*810,1920*1080]:[1280*720,1600*900,2304*1440])[q]
 const ratio=renderer.iosWeb?[1.2,1.48,1.8][q]:q===2?1.8:1.25
 let factor=Math.min(ratio,Math.sqrt(target/(rect.width*rect.height)),window.devicePixelRatio)*scale
 let w=max(160,2*Math.round(rect.width*factor/2)),h=max(120,2*Math.round(rect.height*factor/2))
 if(JLArt.pixel){
  const fit=JLArt.fit(rect.width,rect.height,q,scale)
  try{renderer.size(...fit)}
  catch(e){if(renderer.gl.isContextLost())throw e;JLArt.fallback();renderer.size(w,h)}
 }else renderer.size(w,h)
 native.w=view.width;native.h=view.height
}
function soundOn(){if(sound&&!sound.silent)sound.start().catch(e=>console.warn(e))}
function soundHint(){
 if(!playing||!sound)return
 const b=$('listenAlong'),state=sound.ctx?.state
 const locked=!sound.silent&&(state==='suspended'||state==='interrupted')
 if(b.hidden===locked)b.hidden=!locked
}
// 从分享链接直接进入时，浏览器可能在第一次触摸之前挂起声音。
// 音频一定在手势中请求，路线本身不等待解锁。
function activateSound(){
 if(ready&&flags.active&&!sound.silent&&sound.ctx?.state!=='running'&&!document.hidden)soundOn()
}
for(const e of ['click','keydown','pointerup'])document.addEventListener(e,activateSound,{capture:true,passive:true})
function unlock(){if(document.pointerLockElement===view)document.exitPointerLock()}
function pointer(){
 if(panel||!ready||!flags.active||flags.touch||court?.active||playing||folio?.on||document.pointerLockElement===view)return
 if(view.requestPointerLock)try{
  const t=view.requestPointerLock()
  if(t?.catch)t.catch(()=>hint('按住画面拖动，也能转头。'))
 }catch(e){hint('按住画面拖动，也能转头。')}
}
// 等待目的地分区时已可接收触摸，封面后排机位始终不作为游览存档。
let atCover=true
function remember(){
 // 离页、收藏、历史位置和拍照均使用落地坐标，绝不把跳跃高度当成楼层。
 const r={p:(w.hop?.from||w.p).slice(),a:w.a,pitch:w.pitch,fly:!!w.fly,pose:w.pose,chair:w.pose>=0?profile.anchor(w.pose):undefined,rest:w.rest}
 return r
}
function storePos(){
 if(!ready)return
 // 仅保存已确认的选项，内存保护档和换档中的 renderer.q 都不覆盖用户偏好。
 const value={states:w.toJSON(),quality,dusk:duskGoal,silent:sound.silent,ink:hasInk,actor:cast?.saved()}
 const pendingStyle=atelier?.recovering41
 if(pendingStyle&&cast?.card===pendingStyle.card&&value.actor)value.actor.style={...pendingStyle.style}
 else if(pendingStyle)atelier.recovering41=null
 recess.mask(value.states)
 value.walkInput={turn:stride.turn,walk:stride.walk,fly:stride.fly,goal:atlas.mark,eco:flags.eco,pad:flags.pad,touch:flags.touch,coarse:defaultTouch,run:flags.run}
 if(flags.active&&!atCover)value.position=remember()
 else if(cached?.position)value.position=cached.position
 visit41.protect(value)
 window.JLSports41?.protect?.(value)
 cached=profile.stamp(value);write(keyName,cached)
 if(window.JLHttp&&value.position)try{localStorage.setItem('JL1-LastStop','yes')}catch{}
}
function storeLater(){clearTimeout(storeLater.id);storeLater.id=setTimeout(storePos,290)}
function onUse(i,on){
 const a=db.actions[i]
 sound.action(a,on)
 if(a.type!=='seat'&&cast&&cast.third)cast.gesture('door')
 if(a.type==='door'||a.type==='curtain'){
  clearTimeout(onUse.id)
  onUse.id=setTimeout(()=>renderer.nearStale=1,a.type==='door'?745:1181)
 }
 storeLater()
}
function rememberOld(){
 if(flags.active){recent.push(remember());if(recent.length>34)recent.shift()}
}
function goActive(){
 wake()
 flags.active=true;flags.hidden=false;$('cover').hidden=true;$('hud').hidden=false
 if(!sound.silent){soundOn();if(sound.g)sound.g.gain.setTargetAtTime(sound.level,sound.ctx.currentTime,.185)}
}
function close(){
 if(side41.closing())return
 window.JLSports41?.closing?.(panel)
 if(atelier?.visible)atelier.close()
 wake()
 if(panel==='rFind')recess.stop()
 if(panel==='piano'){
  keysRoom.exit()
  const rest=w.rest
  if(w.stand()){
   if(rest){w.a=rest.a;w.pitch=rest.pitch}
   cast?.reset();updateUI();storeLater()
  }
 }
 if(panel==='mailDesk')atDesk?.closed()
 visit41.finish(panel)
 if(panel==='visitPanel41'||panel==='common41')schoolTrip41.close()
 if(panel==='writer')saveInk()
 if(panel==='atlas')atlas.release()
 if(panel==='wardrobe')cast.close()
 if(panel)$(panel).hidden=true
 $('veil').hidden=true;panel='';keys.clear();dx=dy=rise=0
 folio?.sync()
}
function open(id){
 if(visit41.moving()||side41.closing())return
 wake();resetThumbs();sound?.giggle?.stop()
 if(id===panel){close();return}
 if(panel)close()
 // 过时的换装或地点提示不遮住新面板的标题与操作。
 clearTimeout(timer);$('toast').hidden=true
 unlock()
 panel=id;$(id).hidden=false;$('veil').hidden=false;keys.clear();dx=dy=rise=0
 if(id==='map')map()
 if(id==='atlas')atlas.show()
 if(id==='more')settings()
 if(id==='wardrobe')cast.open()
 if(id==='trips')fillTrips()
 folio?.sync()
}
async function goto(p,a=PI,pitch=0,fly=false,hist=true,pose=-1,rest=null,retain=false){
 if(placing)return
 if(court?.active)court.exit(true)
 if(folio?.on)await folio.camera(false)
 placing=true;resetThumbs()
 current=[];pickIndex=0
 $('act').hidden=$('stand').hidden=$('cycle').hidden=true
 $('cross').classList.remove('active')
 if(hist)rememberOld()
 close();if(!retain)take(false)
 goActive()
 if(pose>=0&&!fly){
  const choice=window.JLVisit41.chooseSeat41(pose)
  if(choice!==pose){
   if(choice>=0)p=db.actions[choice].foot
   pose=choice;rest=null
  }
 }
 const pos=fly?p.slice():(w.free(p,4.)||w.drop(p))
 if(!pos){tell('附近没有可站立的位置。可以从楼层地图进入。');placing=false;nearby();return}
 try{
  await renderer.around(pos,true)
  w.place(pos,a,pitch,fly,true)
  atCover=false
  if(pose>=0){
   w.seat(pose);w.a=a;w.pitch=pitch
   if(rest)w.rest=rest
   w.eyeZ=w.snap+w.p[2]
  }
  cast?.reset();renderer.nearStale=1;pickIndex=0
  updateUI();storeLater()
 }finally{
  placing=false
  nearby()
  if(renderer.iosWeb){prev=0;resetBudgetWindow();wake()}
 }
}
async function locate(o,hist=true){await goto(o.p,o.a,o.pitch||0,!!o.fly,hist,o.pose??-1,o.rest)}
async function placeIn(o){
 if(!o)return
 await locate(o)
 tell(o.name)
}
async function seeFlowers(k){
 const garden=db.meta.garden?.views
 if(!garden)return commands.go()
 const view=garden[['T1','T2','T3'].includes(k)?k:'T1']
 if(view)await placeIn(view)
}
async function jumpSeat(){
 const seat=db.actions[db.demo.seat]
 const dest=db.demo.walk.at(-1)
 await goto(dest,seat.a-.256,-.026,false,true,db.demo.seat)
 tell('最后一排　·　向左转看南窗')
}
function back(){
 const p=recent.pop()
 if(!p){tell('当前位置是起点');return}
 locate(p,false)
}
function stateButton(id,now,next,active,suffix='',note=''){
 const el=$(id),label='当前'+now+'，'+note+'切换到'+next+suffix
 el.textContent=now+(id==='moreEye'?suffix:'')
 el.title=label;el.setAttribute('aria-label',label)
 el.setAttribute('aria-pressed',String(active));el.classList.toggle('on',active)
}
function inputUI(){
 const third=!!cast?.third,eye=third?'第三人称':'第一人称'
 for(const id of ['switchEye','moreEye'])stateButton(id,eye,third?'第一人称':'第三人称',third,'　V')
 const normal=w.fly?'慢飞':flags.touch?'快走':'步行',fast=w.fly?'快飞':'快跑'
 stateButton('run',flags.run?fast:normal,flags.run?normal:fast,flags.run)
 document.body.classList.toggle('padWalk',flags.pad)
 $('usePad').setAttribute('aria-pressed',String(flags.touch&&flags.pad))
 $('useStick').setAttribute('aria-pressed',String(flags.touch&&!flags.pad))
 $('touchOption').textContent=flags.touch?'隐藏触屏操控':'显示触屏操控'
 $('walkTip').textContent=!flags.touch?'选择一种方式即可显示触屏操控。':flags.pad?'滑到两键之间斜走，滑回中心停步。选「摇杆」恢复原操作。':'轻推慢走，推满快走。点右下角的速度键切换步速。'
 $('stickArea').setAttribute('aria-label',flags.pad?'方向键，滑动换向，斜向移动，回到中心停步':'移动摇杆，轻推慢走，推满快走')
 $('jump').hidden=w.pose>=0||!!w.fly
 $('jump').classList.toggle('inAir',!!w.hop)
}
function chooseInput(pad){
 resetThumbs()
 flags.pad=pad;flags.touch=true
 updateUI();storePos()
}
function updateUI(){
 $('resume').hidden=!cached.position
 document.body.classList.toggle('withTouch',flags.touch);document.body.classList.toggle('flying',!!w.fly)
 $('fly').innerText=w.fly?'落地':'飞行'
 inputUI()
 $('groupBtn').hidden=!cast?.third&&!w.fly||w.pose>=0
 $('hello').hidden=!cast?.third||w.fly||w.pose>=0
 $('giggle').hidden=$('hello').hidden||![4,5,7].includes(cast?.id)
 $('fly').classList.toggle('on',!!w.fly)
 $('audio').innerText=sound.silent?'开声音':'静音'
 $('dusk').innerText=duskGoal?'白天':'黄昏'
 $('dusk').classList.toggle('on',duskGoal>0)
 $('perf').hidden=!flags.perf
 $('facts').hidden=!flags.info
 $('stand').hidden=w.pose<0
 $('stand').textContent=flags.touch?'起身':'起身　Esc'
 $('hud').hidden=flags.hidden||!flags.active
 folio?.sync()
}
function qualityUI(){
 for(const t of $('quality').querySelectorAll('[data-quality]')){
  const chosen=Number(t.dataset.quality)===quality
  t.classList.toggle('on',chosen)
  t.setAttribute('aria-pressed',String(chosen))
 }
 const actual=qualityNames[renderer.q]
 $('qualityStatus').textContent='当前画质 · '+actual+(renderer.q===quality?'':'，恢复后用'+qualityNames[quality])
 if(flags.perf)describe(0)
}
function settings(){
 $('walkBack41').disabled=recent.length===0
 for(const id of ['walk','fly','turn']){
  $(id+'Gain').value=String(Math.round(100*stride[id]))
  $(id+'Label').textContent=$(id+'Gain').value+'%'
 }
 for(const b of document.querySelectorAll('[data-cadence]'))b.setAttribute('aria-pressed',String((b.dataset.cadence==='save')===flags.eco))
 qualityUI()
 $('evidence').textContent=flags.info?'关闭资料标注':'打开资料标注'
 for(let name of ['dusk','audio']){
  let b=document.querySelector('#more [data-cmd="'+name+'"]')
  if(!b){
   b=document.createElement('button');b.dataset.cmd=name
   $('more').querySelector('.grid2').appendChild(b)
  }
  b.textContent=$(name).textContent
 }
}
let keysRoom
async function byPiano(k){
 if(placing)return
 const a=db.actions.find(a=>a.type==='piano'&&a.k===k)||db.actions.find(a=>a.type==='piano')
 if(!a){tell('本次浏览没有载入三楼大厅。');return}
 const p=a.foot,aim=a.trigger
 await goto(p,Math.atan2(aim[1]-p[1],aim[0]-p[0]),-.405)
 nearby()
 tell('三楼大厅　·　'+(flags.touch?'点「弹钢琴」':'按 E 弹钢琴'),2350)
}
function playPiano(i){
 if(!w.seat(i))return
 endGlance(true);haltStride()
 w.eyeZ=w.p[2]+w.snap
 cast?.reset();sound.play('seat',.74)
 keysRoom??=new JLPiano(sound,()=>commands.audio(),close)
 open('piano')
 keysRoom.enter(db.actions[i])
 pickIndex=0;storeLater()
}
const opText={piano:['弹钢琴','弹钢琴'],door:['推门','关门'],light:['开灯','关灯'],book:['翻开书','合上书'],curtain:['拉开窗帘','合上窗帘'],chalk:['写黑板','写黑板'],seat:['坐下','坐下'],bell:['上课铃','上课铃']}
function nearby(){
 if(placing||!flags.active||panel||court?.active)return
 let list=playing||w.fly||w.hop?[]:w.targets()
 if(!list.length||!current.length||list[0].i!==current[0].i)pickIndex=0
 current=list
 if(current.length)pickIndex%=current.length
 const ob=current[pickIndex]
 const hoop=!ob&&!playing&&!w.hop&&court?.nearby()
 const feed=!ob&&!hoop&&!playing&&!w.hop&&cast?.flock.available()
 const koi=!ob&&!hoop&&!playing&&!feed&&shoal?.prompt
 $('ashore').hidden=!shoal?.inWater||playing||!!w.fly||!!w.hop
 const aquatic=!w.fly&&!w.hop&&shoal?.swimming
 const jumpLabel=aquatic?'划水':shoal?.chain?'翻越':'跳'
 if($('jump').querySelector('span').textContent!==jumpLabel){
  $('jump').querySelector('span').textContent=jumpLabel
  $('jump').classList.toggle('swim',!!aquatic)
  $('jump').title=aquatic?'向前划水加速':shoal?.chain||'跳跃，按住拖动可转头'
  $('jump').setAttribute('aria-label',$('jump').title)
 }
 if(koi)$('actionName').textContent=koi
 const fowl=!ob&&!hoop&&!feed&&!koi&&!playing&&!w.hop&&cast?.water?.prompt()
 if(fowl)$('actionName').textContent=fowl
 const cross=!ob&&!hoop&&!feed&&!koi&&!fowl&&!playing&&shoal?.chain
 if(cross)$('actionName').textContent=cross
 $('act').hidden=!ob&&!hoop&&!feed&&!koi&&!fowl&&!cross;$('cycle').hidden=current.length<2
 $('cross').hidden=!!(shoal?.scoop||shoal?.bathing)
 $('cross').classList.toggle('active',!!ob||!!hoop||!!feed||!!koi||!!fowl||!!cross)
 if(feed)$('actionName').textContent='喂鸽子　·　'+cast.flock.site.name
 if(hoop)$('actionName').textContent='拿球　·　半场独练'
 $('stand').hidden=w.pose<0
 if(ob){
  let label=opText[ob.a.type]?.[w.states[ob.i].on]||'互动'
  if(ob.a.type==='door'&&ob.a.name)label+='　'+ob.a.name
  if(ob.a.type==='seat'&&w.pose>=0)label='换座位'
  $('actionName').textContent=label
 }
}
function stand(){
 if(w.pose<0)return
 if(w.stand()){sound.play('stand');tell('已起身',1160);storeLater();updateUI()}
}
function use(){
 if(placing||panel)return
 haltStride()
 if(w.hop)return
 if(playing)take()
 if(w.fly){tell('先落地，再靠近门、座位或物品。');return}
 nearby()
 let item=current[pickIndex]
 if(!item){
  const hoop=court?.nearby()
  if(hoop){court.show(hoop);return}
  if(cast?.flock.available()){soundOn();tell(cast.flock.offer(cast),1350);return}
  if(shoal?.near){soundOn();shoal.use();wake();nearby();return}
  const line=cast?.water?.use()
  if(line){tell(line,1660);nearby();return}
  if(shoal?.chain){tryJump();return}
  if(shoal?.swimming){tryJump();return}
  if(w.pose>=0)stand()
  else tell('靠近门、座位或物品，让白点对准它。')
  return
 }
 const {i,a}=item
 if(a.type==='piano'){playPiano(i);return}
 if(a.type==='chalk'){edit(i);return}
 if(a.type==='seat'){
  if(w.seat(i)){
   sound.play('seat',.91);updateUI();storeLater();tell('已坐下　·　可转头看窗外')
  }
 }else{
  w.interact(i)
  if(a.type==='light')tell(w.states[i].on?'教室灯亮了':'教室灯已关',1200)
  if(a.type==='book')tell(w.states[i].on?'摊开书页':'合上书',1300)
 }
 pickIndex=0;nearby()
}
function cycle(){
 if(!current.length)return
 pickIndex=(pickIndex+1)%current.length
 nearby()
}
function toggleFly(){
 if(w.hop)return
 resetThumbs()
 if(playing)take(false)
 if(w.pose>=0)w.stand()
 if(w.fly){
  let feet=w.drop()
  if(feet)goto(feet,w.a,clamp(w.pitch,-.65,.47),false)
  else tell('下方有屋顶或障碍，请平飞到空地再落地。')
 }else{
  const [x,y,z]=w.p
  const lift=shoal?.bathing?w.flyZ(x,y,z,max(z,-.229)):z
  if(lift==null||lift<z-.001||shoal?.bathing&&lift<-.23){tell('上方有遮挡，游到开阔水面再起飞。',1770);return}
  rememberOld();w.fly=true;w.vz=0;w.bob=0
  if(shoal?.inWater){shoal.cancelCatch();w.p[2]=lift;w.eyeZ=lift+1.63}
  cast?.reset();updateUI()
  hint(flags.touch?'左手平飞，右侧 ↑ ↓ 升降。拖动画面低头看，飞行高度不变。':'WASD 或方向键平飞　·　空格上升　Q 或 Shift 下降　·　Y 加速　·　F 落地')
 }
}
const fieldLabel41=(()=>{
 const fields=[[["操场","田径场"],-273.896,-157.682,-69.616,110.913,[[-273.896,-69.616],[-157.682,-69.616],[-157.682,110.913],[-273.896,110.913]]],[["排球场","体艺中心北侧"],-342.191,-281.607,73.898,107.815,[[-342.191,73.898],[-281.607,73.898],[-281.607,107.815],[-342.191,107.815]]],[["西侧球场","教学区西侧"],-157.682,-75.906,-53.46,110.913,[[-157.682,110.913],[-119.59,110.913],[-116.923,109.765],[-114.87,98.44],[-111.675,82.511],[-103.115,51.263],[-99.271,41.682],[-86.481,16.763],[-75.906,-4.34],[-76.784,-9.186],[-79.262,-11.17],[-151.61,-51.05],[-156.387,-53.46],[-157.682,-52.861]]],[["东门球场","绿地与树荫"],191.517,284.254,114.814,141.444,[[191.673,116.017],[193.414,114.949],[282.382,114.814],[284.254,116.468],[284.062,138.712],[281.691,141.36],[251.397,141.444],[222.813,141.232],[220.57,136.62],[216.337,131.659],[212.479,130.552],[207.07,130.19],[201.288,131.25],[196.973,134.314],[194.998,137.601],[191.517,136.36]]]]
 const axis=['魁星楼南面轴线','向北往三孔门']
 return (x,y)=>{
  for(const [label,left,right,bottom,top,p] of fields){
   if(x<left||x>right||y<bottom||y>top)continue
   let inside=false
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[c,d]=p[i]
    const cross=(c-a)*(y-b)-(x-a)*(d-b)
    if(Math.abs(cross)<1e-8&&(x-a)*(x-c)<=0&&(y-b)*(y-d)<=0)return label
    if((b>y)!==(d>y)&&(cross>0)===(d>b))inside=!inside
   }
   if(inside)return label
  }
  // landscape.py 的南面轴线机位和 history 路线起点。仅在机位周围 4 米提示。
  return Math.hypot(x-184.349,y-149.906)<=4?axis:null
 }
})()
function status(){
 let room=w.room(),title,desc,src,note,grade
 if(room){
  title=room.name;desc=db.buildings[room.k]?.name+'　'+room.f+' 层'
  note=room.note;src=room.src;grade=room.grade
  if(flags.info){
   if(/^T[123]-3-05$/.test(room.id)&&!src.includes('FZU1'))src+=' FZU1'
   if(room.id==='K-1'||room.id==='K-2')note+='现址魁星楼于 2018 年竣工，2019 年揭牌。室内为示意。'
   if(room.id==='KE-1'||room.id==='KW-1')note+='两翼的真实厅名和分配待核。'
   if(room.id==='L-1-东')note+='资料为 2026 年 2 月，2023 年布置待核。'
   if(!note&&grade==='示意补全')note='这里只能参照相关资料示意，缺少本间独立依据。用途、位置与陈设待核。'
  }
 }else{
  const [x,y,z]=w.p
  let near=1e5,best=null,place41
  for(let k in db.buildings){
   const b=db.buildings[k];if(!db.spots.some(v=>v.k===k))continue
   if(!b.box)continue
   const [l,r,t,b1]=b.box
   let d=hypot(max(l-x,0,x-r),max(t-y,0,y-b1))
   if(d<near){near=d;best=b}
  }
  if(w.fly&&z>51){title='校园上空';desc='飞行　'+Math.round(z+1.63)+' 米'}
  else if(near<17){title=best.name;desc=near<.6?'公共区域':'楼前　·　步行'}
  else if(x>278&&y>96&&y<159){title='东门';desc='松江南路'}
  else if((place41=fieldLabel41(x,y))){title=place41[0];desc=place41[1]}
  else if(x>93&&x<190&&y>68&&y<161){title='综合楼前';desc='鲤跃广场'}
  else if(x>137&&y<59){title='学子湖一带';desc='临水步道'}
  else if(x>23&&x<=137&&y< -28&&y> -111){title='南侧湖岸';desc='林间步道'}
  else if(x>154&&y>159){title='北园';desc='魁星楼方向'}
  else {title='校园';desc='步行'}
  if(near<17&&best){src=best.src;note=best.note;grade=best.grade}
 }
 if(!room&&!w.fly&&cast?.flock.site&&hypot(...cast.flock.local(w.p))<8.63){
  title=cast.flock.site.name;desc='步道　·　喂鸽子'
  grade='校友确认';note='湖边和食堂外都能喂鸽子，群体数量和具体落点为示意。';src='校友回忆'
 }
 if(!room&&!w.fly&&shoal?.bathing){
  title=w.p[0]<=137?'南侧湖区':'学子湖'
  desc=shoal.swimming?(shoal.kick>0?'奋力划水':'游泳　·　空格划水'):'浅水　·　涉水'
  if(flags.touch&&shoal.swimming&&shoal.kick<=0)desc='游泳　·　点划水加速'
  grade='游戏设定';note='岸线沿用校模。浅滩、水深、游泳和翻越只用于游戏。';src='校园漫游'
 }
 if(!room&&!w.fly&&shoal?.near){
  title='鲤跃广场';desc=(shoal.wet?'池中':'池边')+'　·　'+shoal.count+' 尾'
  grade='影像证实';note='水面和石沿依据现场影像，鱼的数量为示意。下水抓鱼是游戏彩蛋。';src='广场影像'
 }
 if(w.pose>=0)desc='已落座　·　'+desc
 if(w.fly&&!desc.includes('飞行'))desc='飞行　·　'+desc
 $('where').textContent=title;$('here').textContent=desc
 atlas.follow()
 if(flags.info){
  const q=$('facts')
  q.innerHTML=''
  for(const [tag,v]of [['b',grade||'多视角推算'],['p',note||'公共影像与开放地图相互对齐，步道和家具保留示意。'],['small',src||'M1　M2　V03']]){
   let e=document.createElement(tag);e.innerText=v;q.appendChild(e)
  }
 }
 sound.fade(room?.k||w.deck&&w.p[2]>.546&&!w.fly?(room?.name==='开放弧廊'?.315:1.):.03)
}
function mainStair(k,level){
 return db.spots.find(v=>v.kind==='splitStair'&&v.k===k&&v.f===Number(level))
}
async function toStairs(k='T1',level=3){
 const entry=mainStair(k,level)||mainStair('T1',3)
 if(entry)await placeIn(entry)
 else{open('map');tell('请从楼层地图中选教学楼')}
}
// 自由选点沿用总图和碰撞数据。地图北向朝上，只有转为 SVG 时才反转 Y。
const atlas=(()=>{
 const svg=$('atlasSvg'),touch=new Map(),axis=x=>Math.round(x*1000)/1000
 let zoom=1,cx=0,cy=-3,scale=1,loc=null,feet=null,sky=null,mark=null,previous=null,last=null,moved=false
 const within=(x,y,p)=>{
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[c,d]=p[j]
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
  }
  return hit
 }
 const contains=(x,y,polys)=>polys.reduce((inside,p)=>within(x,-y,p)?!inside:inside,false)
 const campus=(x,y)=>contains(x,y,db.meta.siteMap.edge)
 const water=(x,y)=>contains(x,y,db.meta.siteMap.lakes)||w.terrain(x,y)<-.01
 const building=(x,y)=>Object.values(db.buildings).find(b=>within(x,y,b.p)||b.parts?.some(p=>within(x,y,p)))
 const pointOK=(x,y)=>{
  if(!campus(x,y)||building(x,y))return null
  const z=w.ground(x,y,.026,.37),q=[x,y,z]
  if(z< -1.55||!w.clear(q,.334))return null
  // 垂直路径也必须无遮挡，防止点中庭院边缘时从天台穿进封闭空间。
  const end=w.flyZ(x,y,91,z)
  return end!==null&&abs(end-z)<.001&&w.flyZ(x,y,z,z)!==null?q:null
 }
 function survey(x,y){
  const {deck,hit,flyNX,flyNY}=w
  try{
   const h=w.fly?clamp(w.p[2],54,128):59
   sky=w.flyZ(x,y,h,h)!==null&&w.clear([x,y,h])?[x,y,h]:null
   if(!sky&&w.flyZ(x,y,115,115)!==null&&w.clear([x,y,115]))sky=[x,y,115]
   let q=pointOK(x,y);if(q)return q
   // 只找很近的落脚点，清楚标出偏移，点楼顶不替用户选楼层。
   for(const d of [.55,1.25,2.18,3.56,5.4,7.35]){
    const count=Math.ceil(7+d*3.6)
    for(let i=0;i<count;i++){
     const angle=2*PI*i/count
     q=pointOK(x+d*cos(angle),y+d*sin(angle))
     if(q)return q
    }
   }
   return null
  }finally{Object.assign(w,{deck,hit,flyNX,flyNY})}
 }
 const area=(x,y,b)=>{
  if(b)return b.name
  if(water(x,y))return x>138&&x<170&&y>104&&y<134?'鲤跃广场 · 水池':'学子湖 · 水面'
  const place41=fieldLabel41(x,y)
  if(place41)return place41[0]
  let best=39,name=''
  for(const s of db.spots)if(s.outdoor&&!s.fly){
   const d=hypot(x-s.p[0],y-s.p[1])
   if(d<best){best=d;name=s.name}
  }
  return name?name+'附近':'校园空地'
 }
 function icon(id,point,dir=0){
  const el=$(id)
  el.style.display=point?'':'none'
  if(point)el.setAttribute('transform','translate('+axis(point[0])+' '+axis(-point[1])+') scale('+(1/scale)+') rotate('+dir+')')
 }
 function marks(){
  const direct=feet||loc
  $('navLine').setAttribute('d',direct?'M'+w.p[0]+','+(-w.p[1])+' L'+direct[0]+','+(-direct[1]):'')
  // 按屏幕空间避让地标，缩小时只留主要建筑。保持手指放大前后的文字可读。
  const boxes=[]
  const box=(p,dx,dy)=>[p[0]*scale,p[1]*scale,dx,dy]
  boxes.push(box(w.p,11,13))
  if(loc)boxes.push(box([loc[0],loc[1]+15/scale],15,21))
  const font=zoom>2.5?14:scale<.6?11:12.5
  for(const el of $('atlasNames').children){
   const pos=el.mapXY
   const [x,y,v,h]=box(pos,el.textContent.length*font*.5+2,font*.54+1)
   const clash=boxes.some(([a,b,w,h1])=>abs(x-a)<v+w&&abs(y-b)<h+h1)
   el.style.display=clash?'none':''
   if(!clash){
    el.style.fontSize=font/scale+'px';el.style.strokeWidth=3.3/scale+'px'
    boxes.push([x,y,v,h])
   }
  }
  icon('navFoot',w.p,90-w.a*180/PI)
  icon('navPin',loc)
  icon('navSafe',loc&&feet&&hypot(loc[0]-feet[0],loc[1]-feet[1])*scale>5?feet:null)
 }
 function refresh(){
  if(panel!=='atlas')return
  const r=JLPhone.rect(svg)
  if(!r.width||!r.height)return
  scale=min(r.width/760,r.height/650)*zoom
  const dx=r.width/(2*scale),dy=r.height/(2*scale)
  const u=max(0,390-dx),v=max(0,342-dy)
  cx=clamp(cx,-u,u);cy=clamp(cy,-3-v,-3+v)
  svg.setAttribute('viewBox',[cx-dx,-cy-dy,dx*2,dy*2].join(' '))
  const m=[1,2,5,10,20,50,100,200].filter(m=>m*scale<76).pop()||1
  $('navScale').style.width=m*scale+'px';$('navScale').textContent=m+' 米'
  marks()
 }
 const set=(x,y)=>{
  const valid=Number.isFinite(x)&&Number.isFinite(y)&&campus(x,y)
  loc=valid?[axis(x),axis(y)]:null
  sky=null;feet=null
  let title='点一下想去的地方',info='拖动地图，用双指或滚轮缩放。蓝绿色箭头是你。'
  if(valid){
   const b=building(x,y)
   feet=survey(...loc)
   title=area(x,y,b)
   const offset=feet?hypot(feet[0]-loc[0],feet[1]-loc[1]):0
   if(feet&&feet[2]<-.31)info=feet[1]>104?'落在池里，等锦鲤靠近再伸手。':'可直接下水。往岸边游，或点「上岸」回到附近的岸边。'
   else if(offset>.05)info='附近 '+offset.toFixed(1)+' 米有空地，落地和路标会选这里。'
   else if(feet)info='可以直接落地。设路标后自己走，箭头会指向目标。'
   else if(b)info='这里是楼房。可从空中看，进楼请回总图选楼层。'
   else info='下方有遮挡，可从空中看，落地请换个位置。'
  }else if(x!=null){title='校园边界外';info='请点校园范围内的路面、草地或建筑。'}
  $('navPlace').textContent=title
  const target=feet||loc
  $('navFar').textContent=valid?'直线 '+Math.round(hypot(target[0]-w.p[0],target[1]-w.p[1]))+' 米':''
  $('navWalk').disabled=!feet
  $('navDrop').disabled=!feet
  $('navDrop').textContent=feet&&feet[2]<-.31?'到水里':'到地面'
  $('navLift').disabled=!sky
  $('navHint').textContent=info
  $('navClear').hidden=!mark
  marks()
 }
 function show(){
  if(!db.meta.siteMap?.edge?.length){open('map');return}
  if(!$('plan').childElementCount)map()
  const scene=$('atlasScene')
  scene.innerHTML=$('plan').innerHTML
  for(const el of scene.querySelectorAll('[data-building]')){
   el.setAttribute('fill','#4d786d');el.removeAttribute('data-building')
  }
  scene.lastElementChild?.remove()
  for(const el of scene.querySelectorAll('text'))el.remove()
  const names=$('atlasNames');names.replaceChildren()
  const note=(x,y,word)=>{
   const el=document.createElementNS(svg.namespaceURI,'text')
   el.setAttribute('x',x);el.setAttribute('y',-y);el.textContent=word;el.mapXY=[x,y];names.appendChild(el)
  }
  for(const [x,y,name] of [
   [-215,22,'操场'],[223,4,'学子湖'],[64,139,'综合楼'],[-71,-78,'食堂'],
   [180,271,'魁星楼'],[-310,-10,'体艺中心'],[-222,-159,'学生公寓'],
   [13,35,'1 号楼'],[-18,89,'2 号楼'],[-42,141,'3 号楼'],[108,28,'图书馆'],
   [14,195,'实验楼'],[237,140,'东门球场'],[-184,172,'球馆'],[297,107,'东门'],
   [202,97,'钟塔'],[-254,164,'卫生间'],[-126,52,'西球场'],[151,111,'鲤跃广场']
  ])note(x,y,name)
  touch.clear();full()
  set(...(mark||[null,null]))
  svg.focus({preventScroll:true})
 }
 function full(){zoom=1;cx=0;cy=-3;refresh()}
 function mine(){cx=w.p[0];cy=w.p[1];zoom=max(zoom,2.5);refresh();set(...w.p)}
 function home(){
  if(!db.meta.siteMap?.edge?.length){open('map');return}
  if(panel!=='map')map()
  open('atlas')
 }
 const local=e=>{
  const r=JLPhone.rect(svg),p=JLPhone.point(e)
  return {x:p.x-r.left-r.width/2,y:p.y-r.top-r.height/2}
 }
 function pan(prior,next,by=1){
  const before=zoom
  zoom=clamp(zoom*by,1,12)
  const after=scale*zoom/before
  cx+=prior.x/scale-next.x/after;cy-=prior.y/scale-next.y/after
  refresh()
 }
 function enlarge(by){
  if(loc){cx=loc[0];cy=loc[1]}
  zoom=clamp(zoom*by,1,12);refresh()
 }
 function sample(){
  const [a,b]=touch.values()
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:max(12,hypot(a.x-b.x,a.y-b.y))}:a
 }
 svg.addEventListener('pointerdown',e=>{
  if(panel!=='atlas'||e.button!==0||touch.size>=2)return
  e.preventDefault();svg.setPointerCapture(e.pointerId)
  const pt=local(e)
  if(!touch.size){last=pt;moved=false}else moved=true
  touch.set(e.pointerId,pt);previous=sample()
 })
 svg.addEventListener('pointermove',e=>{
  if(!touch.has(e.pointerId))return
  const pt=local(e);touch.set(e.pointerId,pt)
  if(!moved&&hypot(pt.x-last.x,pt.y-last.y)<6)return
  moved=true
  const next=sample()
  pan(previous,next,next.gap&&previous.gap?next.gap/previous.gap:1)
  previous=next
 })
 function finish(e){
  if(!touch.delete(e.pointerId))return
  if(e.type==='pointerup'&&!moved&&panel==='atlas'){
   const pt=local(e)
   set(cx+pt.x/scale,cy-pt.y/scale)
  }
  previous=sample()
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,finish)
 svg.addEventListener('wheel',e=>{
  if(panel!=='atlas')return
  e.preventDefault()
  const q=local(e)
  pan(q,q,Math.exp(-.0021*clamp(e.deltaY*(e.deltaMode?34:1),-360,360)))
 },{passive:false})
 function key(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return false
  const c=e.code
  if(c==='Tab'){
   const list=Array.from($('atlas').querySelectorAll('button:not([hidden]):not(:disabled),svg[tabindex]'))
   list[(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length]?.focus()
  }else if(c==='KeyG'){open('map')}
  else if(c==='Digit0'||c==='Numpad0'||c==='Escape')close()
  else if(c==='Equal'||c==='NumpadAdd')enlarge(1.63)
  else if(c==='Minus'||c==='NumpadSubtract')enlarge(1/1.63)
  else if(c==='Home')mine()
  else if(c.startsWith('Arrow')){
   const n=(e.shiftKey?21:5)/scale
   const [x,y]=loc||[cx,cy]
   const tx=x+n*((c==='ArrowRight')-(c==='ArrowLeft')),ty=y+n*((c==='ArrowUp')-(c==='ArrowDown'))
   if(campus(tx,ty)){set(tx,ty);if(abs(tx-cx)*scale>svg.clientWidth*.42||abs(ty-cy)*scale>svg.clientHeight*.42){cx=tx;cy=ty;refresh()}}
  }else if(c==='Enter'&&e.target===svg)walk()
  else return false
  e.preventDefault();return true
 }
 const face=()=>Math.atan2(mark[1]-w.p[1],mark[0]-w.p[0])
 function reset(){
  mark=null;$('locButton').classList.remove('hasGoal')
  $('locButton').title='打开总图和楼层选择'
  $('pinOpen').querySelector('span').textContent='自由选点'
  if(ready)storeLater()
 }
 function label(){
  $('locButton').classList.add('hasGoal')
  $('locButton').title='点箭头朝向路标，点地名打开总图'
  $('pinOpen').querySelector('span').textContent='查看路标'
 }
 function walk(){
  if(!feet||placing)return
  take(false);close();goActive()
  mark=feet.slice();label();orient();storeLater()
  tell('路标已设好，点左上角箭头重新对准。',2400)
 }
 function orient(){
  if(!mark||playing||panel)return
  endGlance(true);w.a=face();w.pitch=w.fly?-.26:-.085
  cast?.reset();wake()
 }
 function clear(){reset();close();tell('已清除路标',1300)}
 function follow(){
  if(!mark||playing||folio?.on)return
  const d=hypot(mark[0]-w.p[0],mark[1]-w.p[1]),dz=abs(w.p[2]-mark[2])
  if(d<2.45&&dz<1.73&&!w.fly){reset();tell('到达路标附近',1720);return}
  $('here').textContent=d<2.45&&dz>=1.73?'路标在下方':'路标 '+Math.round(d)+' 米'
 }
 function heading(){return mark&&!playing&&!folio?.on?face():PI*.5}
 function load(p){
  if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&campus(p[0],p[1])&&p[2]>=-1.55&&p[2]<1){
   mark=p.slice();label()
  }
 }
 async function jump(air){
  if(!loc||placing||!(air?sky:feet))return
  const p=(air?sky:feet).slice(),a=w.a
  reset()
  const wet=!air&&p[2]<-.31
  await goto(p,a,air?-1.24:wet?(p[1]>104?-.432:-.16):-.07,air)
  tell(air?'方向键平飞，单独升降。可从空地或水面落地。':wet?(p[1]>104?'已下水，等锦鲤游到手边。':'已下水，向岸边游就能上岸。'):'已到达空地',1660)
 }
 function release(){touch.clear();previous=null}
 return {show,home,refresh,release,key,full,mine,enlarge,clear,jump,walk,heading,follow,orient,load,
  get mark(){return mark},get feet(){return feet},get sky(){return sky},get zoom(){return zoom},get position(){return [cx,cy,scale]}}
})()
function map(){
 const has=k=>db.spots.some(s=>s.k===k)
 const atStairs=$('map').querySelector('[data-cmd=stairs]')
 if(atStairs){
  const pt=mainStair(activeK,activeF)||mainStair('T1',3)
  atStairs.hidden=!pt
  if(pt)atStairs.textContent=pt.k.slice(1)+' 号楼 '+pt.f+' 层主梯'
 }
 $('map').querySelector('[data-trip=stairs]').hidden=!db.meta.trips?.stairs
 const all=Object.values(db.buildings).filter(b=>has(b.id))
 let p=$('plan'),sel=activeK
 if(!has(sel))sel=activeK=all[0].id
 let str='<path d="M-350 -109L-273 -121L-273 -218L-120 -220L-89 -237L231 -291L300 -170L298 -109L354 -50L345 -15L-200 291L-235 291L-335 159Z" fill="#d2e3cc"></path><rect x="-262" y="-111" width="92" height="178" rx="42" fill="#bc7155"/><rect x="-249" y="-97" width="66" height="150" rx="33" fill="#87af8d"/><path d="M156 38L277 -87Q318 -109 340 -25L271 14Z" fill="#9dc8ce"/>'
 const bg=db.meta.siteMap
 if(bg){
  const sg=(name,fill)=>'<path fill-rule="evenodd" d="'+bg[name].map(part=>'M'+part.map(a=>a.join(',')).join('L')+'Z').join(' ')+'" fill="'+fill+'"/>'
  str=sg('edge','#cbddbb')+sg('drive','#f8f4e8')+sg('square','#e0be9d')+sg('path','#e9ceac')+sg('pool','#fff9ed')+sg('athletics','#8cb69a')+sg('lakes','#8dbdc8')
  str+='<rect x="-261.63" y="-111.11" width="92.52" height="176.91" rx="46.2" fill="#ae6a51"/><rect x="-251.88" y="-101.36" width="73" height="157.41" rx="36.5" fill="#9aba81"/><path d="M-249.37 -74.97h68v105h-68zM-249.37 -22h68" stroke="#f4f5df" fill="none" stroke-width="1.6"/>'
  str+='<path d="M-360 126L-338 156L-236 290 M-273 -229L-96 -245L205 -309 M257 -294L357 -121" fill="none" stroke="#e2dacb" stroke-width="7" />'
 }
 for(const b of all){
  const pts=b.p,x=pts.reduce((v,p)=>v+p[0],0)/pts.length,y=-pts.reduce((v,p)=>v+p[1],0)/pts.length
  for(const poly of [b.p,...(b.parts||[])])str+='<polygon fill="'+(b.id===sel?'#b74f2d':'#507870')+'" data-building="'+b.id+'" points="'+poly.map(p=>p[0]+','+-p[1]).join(' ')+'"><title>'+b.name+'</title></polygon>'
  if(['G','T1','T2','T3','K','D','E','R','L','B','X'].includes(b.id))str+='<text x="'+x+'" y="'+(y-13)+'">'+b.name.slice(0,2)+'</text>'
 }
 str+='<circle cx="'+w.p[0]+'" cy="'+(-w.p[1])+'" r="10" fill="#fb7d36" stroke="white" stroke-width="4"/>'
 p.innerHTML=str
 const ext=$('outside')
 const names0=['题字墙外','鲤跃广场','学子湖岸','隔湖望钟塔','藤架下看木桥','夏天的藤廊','桥边看荷叶','旗台前','草坪中圈','教学楼南广场','南面轴线']
 ext.innerHTML=db.spots.map((v,i)=>v.outdoor&&names0.includes(v.name)?'<button data-locate="'+i+'">'+v.name+'</button>':'').join('')
 if(cast?.water?.enabled)ext.insertAdjacentHTML('afterbegin','<button data-cmd="waterfowl">学子湖抓鸭子、追大鹅</button>')
 if(w.db.lakes)ext.insertAdjacentHTML('afterbegin','<button data-cmd="swim">学子湖游泳</button>')
 if(shoal?.fish.length)ext.insertAdjacentHTML('afterbegin','<button data-cmd="fish">鲤跃广场抓鱼</button>')
 if(db.meta.garden?.views)for(const k of ['T1','T2','T3']){
  const view=db.meta.garden.views[k]
  if(!view)continue
  const button=document.createElement('button')
  button.dataset.flowers=k
  button.textContent=view.name
  button.title='花色和枝叶按照片制作，花丛位置推算'
  ext.appendChild(button)
 }
 let bb=db.buildings[sel]
 const names=['全部',...new Set(all.map(b=>b.kind))]
 $('types').innerHTML=names.map(v=>'<button class="'+(v===group?'on':'')+'" data-type="'+v+'">'+v+'</button>').join('')
 $('buildings').innerHTML=all.filter(b=>group==='全部'||group===b.kind).map(b=>'<button class="'+(sel===b.id?'on':'')+'" data-building="'+b.id+'">'+b.name+'</button>').join('')
 $('buildingInfo').innerHTML='<h3>'+bb.name+'<span>'+bb.grade+'</span></h3><p>'+bb.note+'</p><small>需补证　'+bb.missing+'</small>'
 let floors=[...new Set(db.spots.filter(t=>t.k===sel).map(t=>t.f))].sort((a,b)=>a-b)
 if(!floors.includes(activeF))activeF=floors[0]
 $('floors').innerHTML=floors.map(f=>'<button class="'+(f===activeF?'on':'')+'" data-floor="'+f+'">'+f+' 层</button>').join('')
 const here=r=>r.k===sel&&r.f===activeF
 let roomList=db.rooms.filter(here)
 const truth=roomList.filter(r=>r.grade==='影像证实')
 const traced=roomList.filter(r=>r.grade==='多视角推算').length
 $('spots').innerHTML='<h4>'+(truth.length?'本层部分空间有实景依据，房门位置多为推算':traced?'本层为多视角推算或示意补全':'本层空间布局为示意补全')+'</h4>'+db.spots.map((s,i)=>here(s)?'<button data-locate="'+i+'">↗ '+s.name+'</button>':'').join('')
 let counts={}
 const method=db.meta.nav?'<div id="wayMethod"><button data-method="jump" class="'+(!fromGate?'on':'')+'">直接进入</button><button data-method="walk" class="'+(fromGate?'on':'')+'">从东门步行</button></div>':''
 const hasWindow=roomList.some(r=>windowSeats[r.id])
 const endChoice=hasWindow?'<button type="button" id="windowOption" data-window-choice="toggle" aria-pressed="'+preferWindow+'"><span aria-hidden="true">'+(preferWindow?'✓':'')+'</span>普通教室坐靠窗后排</button>':''
 $('rooms').innerHTML=method+endChoice+'<h4>'+(fromGate?'沿路自动走到所选房间，可随时接管':'室内定位　·　同名空间按方位顺序区分')+'</h4>'+roomList.map(r=>{
  const n=counts[r.name]=(counts[r.name]||0)+1,repeat=roomList.filter(v=>v.name===r.name).length>1
  return '<button title="'+r.grade+'" data-room="'+r.id+'">'+r.name+(repeat?' · '+n:'')+(flags.info?'<i>'+r.grade+'</i>':'')+'</button>'
 }).join('')+'<small>操作编号只用于在模型里找路。进入后打开资料标注可看本处的依据。</small>'
}
function overview(){
 return goto([95.,-371.,382.],1.797,-.759,true)
}
function reset(){
 return locate(db.spots[db.starts['E:1']||0])
}

// 学生路线按实际速度积分，与键盘移动使用相同的门与楼梯。
function take(show=true){
 if(!playing)return
 // 从暂停或慢帧中接管时，从本帧重新计时，不把上一段等待算成手动步幅。
 // 保留 Walk 的脚下支撑面和当前视角。重新落地可能在回折楼梯上选到别层。
 playing=null;anchor=0;prev=0;wake()
 haltStride();keys.clear();dx=dy=rise=0
 if(pair)pair.cancel=true
 $('rail').hidden=true;nearby()
 if(ready&&!atCover&&!placing)storeLater()
 if(show)tell('现在可以自己走了',1450)
}
function walkingTitle(name){
 $('routeLabel').textContent=name
 $('routeStage').textContent=''
 $('routeProgress').style.width='0%'
 $('halt').textContent='暂停'
}
async function excursion(id){
 if(id==='memory')return walkAgain()
 if(!Object.hasOwn(db.meta.trips||{},id))return
 const v=db.meta.trips?.[id]
 if(!v||placing||v.paused)return
 take(false)
 const stages=v.stages.map(s=>({...s}))
 let [a,b]=stages[0].points
 await goto(a,Math.atan2(b[1]-a[1],b[0]-a[0]),id==='history'?.067:id==='terrace'?.121:.034)
 if(Math.hypot(...w.p.map((x,k)=>x-a[k]))>.35){tell('请从总图重新选择起点');return}
 playing={stages,i:0,t:0,g:null,total:0,done:0,duration:v.duration,trip:id}
 walkingTitle(v.title)
 $('rail').hidden=false;$('hint').hidden=true;unlock();soundHint()
 tell('开始散步　·　'+v.title+'　·　随时走动即可接管',3215)
}
function localTrips(){
 return profile.places()
}
function numbered(n){return String(n).padStart(2,'0')}
function rememberHere(){
 if(!flags.active||placing)return
 if(w.hop){close();tell('落地后再收藏位置。');return}
 const collection=localTrips()
 if(collection.length>=8){tell('已收藏八处，请先移除一个位置。');return}
 const canvas=document.createElement('canvas')
 canvas.width=400;canvas.height=225
 const c=canvas.getContext('2d',{alpha:false})
 renderer.render(w.camera(),loopTime)
 c.imageSmoothingEnabled=!JLArt.pixel
 const f=max(canvas.width/view.width,canvas.height/view.height)
 c.drawImage(view,(canvas.width-view.width*f)*.5,(canvas.height-view.height*f)*.5,view.width*f,view.height*f)
 const image=canvas.toDataURL('image/jpeg',.874)
 status()
 const room=w.room(),date=new Date(),when=(date.getMonth()+1)+' 月 '+date.getDate()+' 日　'+numbered(date.getHours())+':'+numbered(date.getMinutes())
 let label=$('where').textContent
 if(room)label=db.buildings[room.k].name+' · '+room.f+' 层 '+room.name
 if(w.pose>=0)label='座位　'+label
 const item={label,where:remember(),dusk:duskGoal,when,image}
 if(!storeTrips([item,...collection]))return
 storePos();fillTrips()
 tell('位置已收藏')
 $('memories').scrollIntoView({block:'nearest',behavior:'smooth'})
}
function storeTrips(list){
 try{localStorage.setItem(keyName+'-places',JSON.stringify(list));return true}
 catch(e){tell('这个浏览器暂时无法保存，请先检查本机存储空间。',4053);return false}
}
async function revisit(i){
 const o=localTrips()[i]
 if(!o||placing)return
 duskGoal=o.dusk||0
 renderer.dusk=duskGoal
 await locate(o.where)
 tell(o.label)
}
function fillTrips(){
 const list=$('journeyList')
 list.replaceChildren()
 list.classList.toggle('withInfo',flags.info)
 const el=(par,name,cls,txt)=>{
  const e=document.createElement(name);e.className=cls
  if(txt!=null)e.textContent=txt
  par.append(e);return e
 }
 const first={title:'当年上学的路',note:'东门、人梯、最后一排。等铃响后，去操场。',proof:'座位在①号楼三层。具体教室、班级和分区均为示意。',duration:559}
 for(const [id,v]of Object.entries({memory:first,...db.meta.trips})){
  const btn=el(list,'button','goTrip');btn.dataset.trip=id
  el(btn,'span','idx',numbered(list.childElementCount))
  const a=el(btn,'div','tripDescription')
  el(a,'strong','',v.title);el(a,'span','desc',v.note)
  el(a,'span','qual',v.proof)
  el(btn,'span','dur',Math.floor(Math.round(v.duration)/60)+':'+numbered(Math.round(v.duration)%60)+'　›')
 }
 const my=$('memories')
 my.replaceChildren()
 const l=localTrips()
 const txt=flags.active?'保留位置、视角、座位和天色。门窗与板书沿用当前进度。':'进入校园后，按 J 就能收藏此刻的风景。'
 $('savedNote').textContent=txt+'　'+l.length+' / 8　仅存在当前浏览器。'
 document.querySelector('#trips .keep').disabled=!flags.active||placing
 l.forEach((s,i)=>{
  const card=el(my,'article','')
  const back=el(card,'button','returnHere')
  back.dataset.place=i;back.title='回到'+s.label
  const pic=el(back,'img','')
  pic.alt='';pic.src=s.image
  el(back,'span','tag',s.label);el(back,'span','clock',s.when)
  const drop=el(card,'button','dropHere','×');drop.setAttribute('aria-label','移除收藏 '+s.label)
  drop.onclick=()=>{if(drop.textContent==='×'){
    drop.textContent='确认移除'
    setTimeout(()=>{drop.textContent='×'},3443)
   }else if(storeTrips(l.filter((_,j)=>i!==j)))fillTrips()
  }
 })
}
async function walkAgain(){
 walkingTitle('当年上学的路')
 take(false)
 await reset()
 const stages=[]
 for(let [name,points]of Object.entries(db.meta.route)){
  stages.push({name,points})
  if(name==='后门')stages.push({name:'最后一排',hold:8.4,seat:true})
  if(name==='窗边')stages.push({name:'上课铃',hold:9.14,window:true})
 }
 stages.push({name:'操场回望',back:true,hold:3.84})
 playing={stages,i:0,t:0,g:null,total:0,done:0}
 $('rail').hidden=false;$('hint').hidden=true;unlock();soundHint()
 tell('沿路步行约 9 分钟　·　按方向键或点接管，随时离开路线',4100)
}
// 选自本版 130 间普通教室的靠窗后排。所选的是模型座位，房间编号不对应真实班号。
// 仅在座位、楼层、几何与可操作性都吻合时扩展路线，失配就回到原房间入口。
const windowSeats={
 'T1-1-02':[3252,-19.13636,31.205,0.184,3.14804],
 'T1-1-03':[3315,-9.49337,31.17,0.184,3.12711],
 'T1-1-04':[3367,0.14489,31.18,0.184,3.13954],
 'T1-1-06':[3424,19.2046,31.205,0.184,3.13912],
 'T1-1-07':[3485,28.75111,31.17,0.184,3.13387],
 'T1-1-08':[3536,38.27975,31.205,0.184,3.13942],
 'T1-1-09':[3591,47.78857,31.18,0.184,3.13602],
 'T1-1-10':[3640,57.32557,31.205,0.184,3.14205],
 'T1-1-11':[3697,66.84631,31.205,0.184,3.12697],
 'T1-2-02':[3820,-19.13931,31.18,4.144,3.13829],
 'T1-2-03':[3870,-9.48116,31.205,4.144,3.1578],
 'T1-2-04':[3927,0.15979,31.205,4.144,3.15167],
 'T1-2-06':[3990,19.1986,31.205,4.144,3.14643],
 'T1-2-07':[4047,28.75141,31.18,4.144,3.1508],
 'T1-2-08':[4102,38.25448,31.17,4.144,3.15243],
 'T1-2-09':[4153,47.7889,31.205,4.144,3.14519],
 'T1-2-10':[4210,57.30807,31.205,4.144,3.13042],
 'T1-2-11':[4266,66.83962,31.205,4.144,3.13008],
 'T1-3-02':[4381,-19.13146,31.205,8.104,3.13336],
 'T1-3-03':[4437,-9.50036,31.205,8.104,3.15679],
 'T1-3-04':[4494,0.14199,31.205,8.104,3.14899],
 'T1-3-06':[4558,19.21712,31.205,8.104,3.13433],
 'T1-3-07':[4613,28.7201,31.205,8.104,3.14388],
 'T1-3-08':[4670,38.24189,31.205,8.104,3.12831],
 'T1-3-09':[4727,47.78884,31.205,8.104,3.13825],
 'T1-3-10':[4782,57.30223,31.205,8.104,3.1576],
 'T1-3-11':[4840,66.84795,31.205,8.104,3.15486],
 'T1-4-02':[4956,-19.13476,31.17,12.064,3.15809],
 'T1-4-03':[5008,-9.50546,31.18,12.064,3.12673],
 'T1-4-04':[5059,0.12381,31.205,12.064,3.13201],
 'T1-4-06':[5127,19.18927,31.17,12.064,3.14077],
 'T1-4-07':[5178,28.75171,31.205,12.064,3.14371],
 'T1-4-08':[5233,38.24717,31.18,12.064,3.1473],
 'T1-4-09':[5285,47.80329,31.205,12.064,3.12621],
 'T1-4-10':[5349,57.30167,31.17,12.064,3.13415],
 'T1-4-11':[5401,66.85053,31.205,12.064,3.1439],
 'T1-5-02':[5509,-19.12998,31.205,16.024,3.15262],
 'T1-5-03':[5565,-9.51617,31.205,16.024,3.12989],
 'T1-5-04':[5621,0.16699,31.205,16.024,3.14051],
 'T1-5-06':[5685,19.1996,31.18,16.024,3.15285],
 'T1-5-07':[5735,28.70993,31.205,16.024,3.14109],
 'T1-5-08':[5792,38.25942,31.205,16.024,3.13014],
 'T1-5-09':[5849,47.80609,31.205,16.024,3.1503],
 'T1-5-10':[5905,57.2988,31.205,16.024,3.14927],
 'T1-5-11':[5960,66.81396,31.18,16.024,3.1566],
 'T2-1-02':[6315,-42.15412,83.205,0.184,3.1562],
 'T2-1-03':[6372,-32.49691,83.18,0.184,3.13619],
 'T2-1-04':[6423,-22.84651,83.205,0.184,3.1417],
 'T2-1-06':[6486,-3.91942,83.205,0.184,3.15581],
 'T2-1-07':[6541,5.52444,83.205,0.184,3.15181],
 'T2-1-08':[6599,14.94831,83.18,0.184,3.1375],
 'T2-1-09':[6648,24.33336,83.205,0.184,3.15342],
 'T2-1-10':[6706,33.79,83.205,0.184,3.13595],
 'T2-2-02':[6815,-42.16089,83.205,4.144,3.14017],
 'T2-2-03':[6873,-32.4779,83.205,4.144,3.14701],
 'T2-2-04':[6930,-22.85988,83.205,4.144,3.14338],
 'T2-2-06':[6994,-3.92174,83.18,4.144,3.13189],
 'T2-2-07':[7045,5.51937,83.205,4.144,3.12893],
 'T2-2-08':[7104,14.91425,83.205,4.144,3.14166],
 'T2-2-09':[7161,24.34212,83.205,4.144,3.14291],
 'T2-2-10':[7217,33.78412,83.205,4.144,3.13458],
 'T2-3-02':[7337,-42.13739,83.17,8.104,3.13581],
 'T2-3-03':[7389,-32.49772,83.205,8.104,3.1435],
 'T2-3-04':[7447,-22.84014,83.18,8.104,3.13959],
 'T2-3-06':[7510,-3.8973,83.17,8.104,3.15409],
 'T2-3-07':[7561,5.53622,83.205,8.104,3.15427],
 'T2-3-08':[7618,14.91516,83.205,8.104,3.15751],
 'T2-3-09':[7674,24.34728,83.18,8.104,3.14576],
 'T2-3-10':[7732,33.79041,83.17,8.104,3.13338],
 'T2-4-02':[7856,-42.14698,83.18,12.064,3.13085],
 'T2-4-03':[7907,-32.51361,83.205,12.064,3.12586],
 'T2-4-04':[7963,-22.83614,83.205,12.064,3.15044],
 'T2-4-06':[8030,-3.8927,83.205,12.064,3.14197],
 'T2-4-07':[8087,5.52987,83.18,12.064,3.14378],
 'T2-4-08':[8137,14.94789,83.205,12.064,3.14988],
 'T2-4-09':[8193,24.33937,83.205,12.064,3.15089],
 'T2-4-10':[8248,33.78841,83.205,12.064,3.12622],
 'T2-5-02':[8356,-42.1489,83.205,16.024,3.1467],
 'T2-5-03':[8411,-32.48424,83.205,16.024,3.15837],
 'T2-5-04':[8472,-22.83294,83.17,16.024,3.13284],
 'T2-5-06':[8532,-3.90243,83.205,16.024,3.14307],
 'T2-5-07':[8590,5.50011,83.205,16.024,3.13671],
 'T2-5-08':[8647,14.92492,83.205,16.024,3.15547],
 'T2-5-09':[8702,24.35339,83.205,16.024,3.14209],
 'T2-5-10':[8759,33.77365,83.84,16.024,3.14553],
 'T3-1-02':[9092,-53.12603,137.18,0.184,3.13819],
 'T3-1-03':[9143,-43.47809,137.205,0.184,3.15214],
 'T3-1-04':[9199,-33.86865,137.205,0.184,3.15785],
 'T3-1-06':[9262,-14.37752,137.205,0.184,3.14737],
 'T3-1-07':[9319,-4.38173,137.18,0.184,3.15007],
 'T3-1-08':[9370,5.55914,137.205,0.184,3.12942],
 'T3-1-09':[9425,15.51224,137.205,0.184,3.12641],
 'T3-1-10':[9482,25.48304,137.205,0.184,3.15534],
 'T3-1-11':[9539,35.4432,137.205,0.184,3.1569],
 'T3-2-02':[9651,-53.14244,137.17,4.144,3.13211],
 'T3-2-03':[9702,-43.49872,137.205,4.144,3.15146],
 'T3-2-04':[9760,-33.85772,137.205,4.144,3.1462],
 'T3-2-06':[9829,-14.38867,137.17,4.144,3.15199],
 'T3-2-07':[9880,-4.40138,137.205,4.144,3.14013],
 'T3-2-08':[9937,5.56367,137.205,4.144,3.13615],
 'T3-2-09':[9993,15.49827,137.205,4.144,3.14989],
 'T3-2-10':[10049,25.46663,137.18,4.144,3.14642],
 'T3-2-11':[10099,35.43899,137.205,4.144,3.14619],
 'T3-3-02':[10214,-53.15589,137.205,8.104,3.15844],
 'T3-3-03':[10271,-43.51289,137.18,8.104,3.12852],
 'T3-3-04':[10320,-33.85067,137.205,8.104,3.14206],
 'T3-3-06':[10383,-14.3879,137.205,8.104,3.14131],
 'T3-3-07':[10439,-4.38437,137.205,8.104,3.15526],
 'T3-3-08':[10497,5.54672,137.18,8.104,3.13144],
 'T3-3-09':[10546,15.54089,137.205,8.104,3.12861],
 'T3-3-10':[10602,25.45801,137.205,8.104,3.1261],
 'T3-3-11':[10664,35.41792,137.17,8.104,3.14637],
 'T3-4-02':[10772,-53.14399,137.205,12.064,3.12627],
 'T3-4-03':[10828,-43.51254,137.205,12.064,3.15617],
 'T3-4-04':[10888,-33.85641,137.17,12.064,3.14629],
 'T3-4-06':[10948,-14.38826,137.18,12.064,3.13659],
 'T3-4-07':[10998,-4.42708,137.205,12.064,3.15736],
 'T3-4-08':[11054,5.55125,137.205,12.064,3.12574],
 'T3-4-09':[11110,15.54034,137.205,12.064,3.15771],
 'T3-4-10':[11166,25.46481,137.205,12.064,3.14332],
 'T3-4-11':[11223,35.4522,137.18,12.064,3.15632],
 'T3-5-02':[11334,-53.12037,137.205,16.024,3.14866],
 'T3-5-03':[11391,-43.5005,137.205,16.024,3.14247],
 'T3-5-04':[11446,-33.83819,137.18,16.024,3.13057],
 'T3-5-06':[11507,-14.37528,137.205,16.024,3.15171],
 'T3-5-07':[11565,-4.38004,137.205,16.024,3.152],
 'T3-5-08':[11623,5.55634,137.205,16.024,3.14778],
 'T3-5-09':[11679,15.49913,137.18,16.024,3.15118],
 'T3-5-10':[11728,25.49672,137.205,16.024,3.13251],
 'T3-5-11':[11787,35.42298,137.205,16.024,3.13632]
}
let preferWindow=false
function seatAim(p,s){
 const x=s.p[0]-p[0],y=s.p[1]-p[1],z=p[2]+1.63
 return {p:[p[0],p[1],z],a:Math.atan2(y,x),pitch:Math.atan2(s.p[2]+.561-z,Math.hypot(x,y))}
}
function windowTarget(dest,requested){
 const ref=windowSeats[dest.id],i=ref?.[0],s=db.actions[i]
 const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
 if(!ref||requested!==String(i)||s?.type!=='seat'||s.r!==dest.id||s.k!==dest.k||s.f!==dest.f||
   !xyz(s.p)||!xyz(s.foot)||s.p.some((v,j)=>v!==ref[j+1])||s.a!==ref[4]||s.eye!==1.19||w.room(s.p)!==dest)return null
 const p=w.free(s.foot,0)
 if(!p||w.room(p)!==dest||Math.abs(p[2]-s.p[2])>=.05)return null
 if(w.pose!==i&&w.targets(seatAim(p,s))[0]?.i!==i)return null
 return {i,p,a:s.a}
}
function queryWindow(dest,key){
 if(args.getAll(key).length!==1||args.getAll('windowSeat').length!==1||args.has(key==='room'?'walkto':'room'))return null
 return windowTarget(dest,args.get('windowSeat'))
}
function windowNote(r){
 const near=w.targets()[0]
 if(near?.a?.type==='curtain'&&!w.states[near.i].on)
  return '靠窗后排　·　'+(flags.touch?'点「拉开窗帘」看看窗外':'按 E 拉开窗帘，按 Esc 起身')
 return r.name+'　·　靠窗后排　·　'+(flags.touch?'拖动看教室，点「起身」离座':'拖动看教室，按 Esc 起身')
}
async function enterRoom(dest,seat=null){
 if(placing)return
 if(!seat&&/^T[123]-3-05$/.test(dest.id)&&db.actions.some(a=>a.type==='piano'&&a.r===dest.id))return byPiano(dest.k)
 if(seat){
  await goto(seat.p,-Math.PI/2,-.02,false,true,seat.i)
  if((w.pose===seat.i||w.pose>=0&&dest.id==='T1-3-10')&&w.room()===dest){tell(windowNote(dest),3900);return}
 }
 await goto(dest.at,dest.a,-.085);tell(dest.name+'　·　'+dest.grade)
}
function roomStages(room,points,seat){
 const stages=[{name:db.buildings[room.k].name+'　·　'+room.f+' 层　·　'+room.name,points}]
 if(seat){
  // 过后门后沿最后一排走到椅后，转向、坐下，再看窗外。座位保留到玩家起身。
  stages.push({name:'沿后排走到南窗',points:[seat.p]},
   {name:'转向课桌',face:[seat.a,-.315],hold:1.42},
   {name:'坐在最后一排',seatAt:seat.i,stay:true,face:[seat.a,-.057],hold:1.09},
   {name:'望向窗外',stay:true,face:[-Math.PI/2,-.02],hold:3.4})
 }
 return stages
}
function atSeat(i){
 const s=db.actions[i]
 return w.pose<0&&w.room()?.id===s?.r&&w.clear(w.p)&&w.targets(seatAim(w.p,s))[0]?.i===i
}
async function walkTo(room,seat=null){
 walkingTitle('从东门步行')
 if(placing)return
 const [travel,...points]=db.meta.nav[room.id]
 await reset()
 const stages=roomStages(room,points,seat)
 const duration=seat?travel+10:travel
 playing={stages,room,windowSeat:seat?.i,i:0,t:0,g:null,total:0,done:0,duration}
 $('rail').hidden=false;$('hint').hidden=true;unlock();soundHint()
 tell('从东门出发，约 '+Math.floor(duration/60)+' 分 '+Math.ceil(duration%60)+' 秒　·　按方向键可接管',3602)
}
function guide(dt){
 let v=playing
 if(!v||placing||v.paused)return
 const s=v.stages[v.i]
 if(!s&&v.room){
  let r=v.room
  take(false)
  tell(v.windowSeat===w.pose?windowNote(r):'到了　·　'+r.name+'　/　'+r.grade,3850)
  storeLater();return
 }
 if(!s){
  take(false)
  tell(v.trip==='lotus'?'到对岸了。转身就能沿湖接着走。':v.trip==='history'?'回到校道了。可以继续自己走。':v.trip==='north'?'到了综合楼北门。可以继续自己走。':v.trip==='terrace'?'到了五楼，低头可以看见刚走过的平台。':v.trip==='homeroom'||v.trip==='stairs'?(v.ring?'上课铃响了。':'到窗边了。')+'转身就能看到教室，还能再坐一会儿。':'回到操场了。可以继续自己走。',3485)
  storeLater();return
 }
 v.total+=dt
 if(v.t===0){
  $('routeStage').textContent=s.name
  if(s.points)v.g=new Guide(w,s.points,{speed:v.trip?1.575:v.room?1.565:1.555})
  if(s.back){s.startA=w.a;s.startT=w.pitch}
  if(s.seat||s.seatAt!==undefined){
   const id=s.seatAt??db.demo.seat
   if(s.stay&&!atSeat(id)){take(false);tell('已到后排，朝椅子看可以自己坐下。',3200);return}
   const chair=s.stay?window.JLVisit41.chooseSeat41(id,1.32):id
   if(chair<0){take(false);tell('旁边已有同学，换个位置坐吧。',2400);return}
   if(w.seat(chair)){sound.play('seat');updateUI()}
  }
  v.ring=v.ringRequested=false
 }
 v.t+=dt
 let done=false
 if(s.points){
  v.g.run(dt)
  if(v.g.fault){
   take(false)
   tell('前方通道被挡住了。可以手动绕行，或用总图继续。',5550)
   return
  }
  done=v.g.done
 }else if(s.back){
  const f=clamp((v.t-.115)/3.132,0,1),t=f*f*(3-2*f)
  if(!anchor||performance.now()-anchor>1500){
   w.a=s.startA+t*wrap(.072-s.startA)
   w.pitch=s.startT*(1-t)+t*.061
  }
  w.step(0,0,0,dt);done=v.t>s.hold
 }else{
  let goal=s.face?.[0]??(s.seat?(v.t<3.1?2.986:v.t<6.136?4.116:2.94):4.37)
  if(!anchor||performance.now()-anchor>1500){
   w.a+=wrap(goal-w.a)*(1-Math.exp(-dt*1.49))
   w.pitch+=((s.face?.[1]??(s.seat?-.038:-.156))-w.pitch)*(1-Math.exp(-dt*1.12))
  }
  w.step(0,0,0,dt)
  if(s.window&&v.t>1.357&&!v.ringRequested){
   if(sound.ctx?.state==='running'&&!sound.silent){
    v.ringRequested=true
    const here=()=>playing===v&&v.stages[v.i]===s
    sound.bell(here).then(ok=>{if(here())v.ring=ok})
   }
   else if(!sound.silent&&!v.prompted){v.prompted=true;tell('点「开声音」听上课铃',3774)}
  }
  if(v.t>s.hold){
   if(!s.stay&&(s.seat||s.seatAt!==undefined))stand()
   done=true
  }
 }
 $('routeProgress').style.width=min(99,v.total*100/(v.duration||559))+'%'
 if(done){v.i++;v.t=0;v.g=null}
}
// 自己的粉笔字。画迹保留在本机浏览器。黑板随房间坐标参与深度测试。
const chalk=$('chalk'),ctx=chalk.getContext('2d')
let ink=-1,pen='#fff9da',erase=false,draw=null,strokes=[],revert=[],lastChalk=0
function line(c,s){
 c.save()
 if(s.erase)c.globalCompositeOperation='destination-out'
 c.strokeStyle=s.col;c.fillStyle=s.col
 c.lineCap='round';c.lineJoin='round'
 c.lineWidth=s.erase?39:s.size||4.1
 if(s.text){
  c.font='500 '+s.font+'px "Noto Serif CJK SC","Noto Sans CJK SC",serif'
  c.fillText(s.text,s.x,s.y,c.canvas.width-60)
 }else if(s.p.length){
  c.beginPath();c.moveTo(...s.p[0])
  if(s.p.length===1)c.lineTo(s.p[0][0]+.73,s.p[0][1]+.03)
  else for(let j=1;j<s.p.length;j++)c.lineTo(...s.p[j])
  c.stroke()
 }
 c.restore()
}
function clearInk(){
 ctx.clearRect(0,0,chalk.width,chalk.height)
 for(const s of strokes)line(ctx,s)
}
function loadInk(i,data){
 const ob=db.actions[i];chalk.width=1184;chalk.height=Math.round(chalk.width*ob.h/ob.w);strokes=data||[]
 clearInk()
}
function edit(i){
 ink=i;revert=[];erase=false;pen='#fff9da'
 open('writer');loadInk(i,JSON.parse(JSON.stringify(hasInk[i]||[])))
 $('typeIn').value='';pens()
}
// 复用一张单独的画布，恢复其他房间的板书时不改变当前正在编辑的内容。
let inkCanvas
function trackInk(i){
 const data=hasInk[i]
 if(!data?.length){renderer.trackInk(i,null);return}
 renderer.trackInk(i,()=>{
  const ob=db.actions[i],page=inkCanvas??=document.createElement('canvas')
  const h=Math.round(1184*ob.h/ob.w)
  if(page.width!==1184)page.width=1184
  if(page.height!==h)page.height=h
  const c=page.getContext('2d')
  c.clearRect(0,0,page.width,page.height)
  for(const s of data)line(c,s)
  return page
 })
}
function saveInk(){
 if(ink<0)return
 if(strokes.length)hasInk[ink]=strokes
 else delete hasInk[ink]
 trackInk(ink)
 storeLater();ink=-1;draw=null
}
function pens(){
 document.querySelectorAll('[data-ink]').forEach(b=>b.classList.toggle('chosen',!erase&&b.dataset.ink===pen))
 $('eraser').classList.toggle('chosen',erase)
}
function undo(){if(!strokes.length&&revert.length)strokes=revert.pop();else strokes.pop();clearInk()}
function clean(){revert.push(strokes);strokes=[];clearInk();sound.play('wipe')}
function addPoint(e){
 let r=JLPhone.rect(chalk),p=JLPhone.point(e);let x=(p.x-r.left)/r.width*chalk.width,y=(p.y-r.top)/r.height*chalk.height
 if(!draw)return
 const last=draw.p.at(-1);if(last&&hypot(last[0]-x,last[1]-y)<1.21)return
 draw.p.push([Math.round(x*2)/2,Math.round(y*2)/2])
 line(ctx,{...draw,p:draw.p.slice(-2)})
 if(e.timeStamp-lastChalk>239){sound.play(erase?'wipe':'chalk',.52,.95+Math.random()*.29);lastChalk=e.timeStamp}
}
chalk.addEventListener('pointerdown',e=>{
 e.preventDefault();chalk.setPointerCapture(e.pointerId)
 draw={col:pen,erase,p:[]};strokes.push(draw);addPoint(e)
})
chalk.addEventListener('pointermove',e=>{if(draw)addPoint(e)})
chalk.addEventListener('lostpointercapture',()=>draw=null)
$('writeForm').addEventListener('submit',e=>{
 e.preventDefault()
 const st=$('typeIn').value.trim();if(!st)return
 let font=min(73,Math.floor((chalk.width-92)/st.length)),height=strokes.filter(x=>x.text).length
 const s={text:st,x:42,y:Math.min(chalk.height-25,93+(height%max(1,Math.floor((chalk.height-37)/98)))*97),font,col:pen}
 strokes.push(s);line(ctx,s);$('typeIn').value='';sound.play('chalk')
})
async function swimHere(){
 if(!db.lakes)return
 const x=275.52,y=7.36
 const q=[x,y,w.terrain(x,y)]
 if(!w.clear(q)||q[2]>-1.4)return
 await goto(q,2.395,-.165)
 tell('朝岸边游就能上岸。'+(flags.touch?'点「划水」加速。':'按空格划水。'),2654)
}
async function poolSide(returning=false){
 if(returning&&shoal.bathing){
  const near=shoal.shore()
  if(!near){tell('这里岸上有遮挡，往开阔处游一段再试。',2060);return}
  await goto(near.slice(0,3),near[3],near[4])
  tell('回到岸上了',1330)
  return
 }
 const pt=returning&&shoal.savedBank||JLShoal.bank[(returning?shoal.pool:args.get('pool')==='south')?'other':'start']
 shoal.wade=null
 const p=pt.slice(0,3)
 if(!returning){p[0]+=.45*Math.cos(pt[3]);p[1]+=.45*Math.sin(pt[3])}
 await goto(p,pt[3],pt[4])
 tell(returning?'已回到岸上':'走进池里，或'+(flags.touch?'点「下水抓鱼」':'按 E 下水')+'。抓到鱼会放回去。',3422)
}
async function visitFlock(site){
 const o=JLBanks.find(s=>s.id===site)
 await locate(o);soundOn()
 tell(o.name+'　·　'+(flags.touch?'点下方按钮':'按 E ')+'喂鸽子')
}
function gesture(k){
 if(k==='laugh'&&![4,5,7].includes(cast.id)){tell('请先在更衣室换成奶蛙');return}
 if(w.pose>=0||w.fly){tell('先到地面站好');return}
 if(!cast.third)cast.toggle()
 if(k==='laugh')soundOn()
 cast.gesture(k)
}
async function takeGroup(){
 if(placing||!souvenir||souvenir.active||court?.active)return
 if(folio?.on)await folio.camera(false)
 if(playing)take(false)
 if(panel)close()
 if(!flags.active)await reset()
 if(w.pose>=0)stand()
 if(w.hop||w.pose>=0){tell('站稳后就能打开相机。');return}
 if(shoal)shoal.wade=null
 resetThumbs();flags.hidden=false;updateUI()
 $('toast').hidden=true
 souvenir.open()
}
let atDesk
function initDesk(){
 const M=window.JLSeatMail
 const area=document.createElement('aside')
 area.hidden=true;area.id='mailDesk';area.setAttribute('role','dialog');area.setAttribute('aria-modal','true')
 area.setAttribute('aria-labelledby','mlTitle')
 document.body.append(area)
 const peek=document.createElement('button')
 peek.id='mailDot';peek.hidden=true;peek.type='button'
 const tag=$('postMenu')
 $('hud').append(peek)
 const web=M.publicHome
 let paper=null,shown=false,act='',ui,previous
 const current=()=>paper&&w.pose===M.byId(paper.id).seat&&w.room()?.id===paper.id&&!playing&&!placing
 function display(){
  if(panel==='mailDesk')return
  previous=document.activeElement
  peek.hidden=true;open('mailDesk')
  ui??=M.panel({root:area,web,close,enter,visit})
 }
 function closed(){
  ui?.reset()
  area.replaceChildren()
  if(previous?.isConnected)previous.focus?.({preventScroll:true})
  previous=null
 }
 function readNote(){
  if(!current())return
  display();shown=true
  soundOn()
  if(!sound.silent)sound.play('page',.49)
  ui.arrived(paper)
 }
 async function visit(o){
  const target=M.places[o.to].key
  close()
  if(target==='court'){
   storePos()
   location.assign(JLArt.carry('../court/'))
   return
  }
  if(target==='flowers')await seeFlowers('T'+M.byId(o.id).b)
  else await commands[target]()
 }
 function bind(o){
  if(!o)return false
  const r=db.rooms.find(a=>a.id===o.id),c=M.byId(o.id)
  if(!c||!r||windowSeats[o.id]?.[0]!==c.seat)return false
  const s=db.actions[c.seat]
  if(!s||s.type!=='seat'||s.r!==o.id||s.k!==r.k||s.f!==r.f)return false
  paper={...o};shown=false
  renderer.dusk=duskGoal=o.sun;updateUI()
  M.save(o)
  return true
 }
 function incoming(key){
  if(!location.hash.startsWith('#seat='))return
  const k=M.match(location.hash),o=M.parse(k)
  if(!o||args.get(key)!==o.id||!queryWindow(db.rooms.find(v=>v.id===o.id)||{},key))return
  bind(o)
 }
 async function enter(o,walk){
  const r=db.rooms.find(v=>v.id===o.id),c=M.byId(o.id)
  if(!r||!c||placing)return
  const s=windowTarget(r,String(c.seat))
  if(!s||!bind(o)){close();tell('这间教室已调整，请重新留座。');return}
  close()
  await (walk?walkTo(r,s):enterRoom(r,s))
 }
 function menu(){
  if(current()){readNote();return}
  if(playing)take(false)
  const r=w.room()
  display()
  // 即使中途接管步行，也能从更多里一次回到约定的座位。
  if(paper&&!shown)ui.receipt(paper)
  else ui.compose(r?.id)
 }
 function update(){
  if(!paper&&w.pose<0&&act==='')return
  const arrived=current(),seated=!playing&&!placing&&w.pose>=0&&M.byId(db.actions[w.pose]?.r)
  const mode=arrived?(shown?'再读纸条':'拆纸条'):seated?'给同桌留座':''
  if(act!==mode){
   act=mode
   peek.classList.toggle('ml-waiting',!!arrived&&!shown)
   if(tag)tag.textContent=arrived?'读纸条':paper&&!shown?'找同桌的座位':'给同桌留座'
  }
  const hide=!mode||!!panel||flags.hidden||folio?.on||souvenir?.active||!!court?.active||
   !$('toast').hidden||!$('rail').hidden
  if(mode){
   const label=mode+(document.pointerLockElement?'　Y':'')
   if(peek.dataset.label!==label){peek.dataset.label=label;peek.innerHTML=M.icon('envelope')+label}
  }
  if(peek.hidden!==hide)peek.hidden=hide
 }
 // 停步后引擎会暂停绘制。提示消失等 DOM 事件单独刷新入口，不为了等纸条持续渲染。
 const change=new MutationObserver(update)
 for(const id of ['toast','rail','stand','veil'])change.observe($(id),{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('pointerlockchange',update)
 peek.addEventListener('click',()=>{
  if(!flags.active||panel||placing||playing||w.pose<0)return
  if(current())readNote()
  else menu()
 })
 // 鼠标锁定时也可从座位直接拆纸条。监听仅在游戏活动且没有输入框时生效。
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyY'||e.altKey||e.ctrlKey||e.metaKey||e.repeat||!ready||!flags.active||panel||placing||playing||court?.active||souvenir?.active||folio?.on||w.pose<0)return
  if(!current()&&!M.byId(db.actions[w.pose]?.r))return
  e.preventDefault();menu()
 })
 return {menu,update,closed,incoming}
}

// jlRecess41 · 只用已校验的窗边座位和本机游戏画面。不触碰留座码与游览存档格式。
// 毕业照。这里不读用户形象，不调用照片编辑器，不改主角、时间偏好或画质档。
// 课间活动只代管 position。门窗、板书、形象等沿用 storePos 当次采集的值。
const visit41=(()=>{
 let trip=null
 const moving=()=>!!trip?.moving||!!window.JLSports41?.moving?.()
 function begin(kind){
  if(trip||moving()||placing||court?.pending||court?.active||folio?.on||souvenir?.active||w.hop)return
  endGlance(true);haltStride()
  if(playing)take(false)
  const origin=flags.active&&!atCover?remember():null
  return trip={kind,origin,saved:origin||cached.position,history:recent.slice(),moving:false,returning:false}
 }
 function protect(value){
  if(!trip)return
  if(trip.saved)value.position=trip.saved
  else delete value.position
 }
 // goto 找不到站立点时也正常返回。Walk.place / seat 成功才会换一份坐标数组。
 async function travel(load){
  const t=trip,p=w.p
  t.moving=true
  try{
   await load()
   if(placing||panel||atCover||!flags.active||w.p===p)throw Error('未能定位')
  }finally{t.moving=false}
 }
 function restored(o){
  return !placing&&!atCover&&flags.active&&w.pose===o.pose&&!!w.fly===!!o.fly&&
   w.a===o.a&&w.pitch===o.pitch&&Math.hypot(...w.p.map((v,i)=>v-o.p[i]))<.01
 }
 function fallback(saved){
  placing=false;flags.active=false;atCover=true
  $('cover').hidden=false;$('hud').hidden=true;$('resume').hidden=!saved
  if(saved)cached.position=saved
  else delete cached.position
  storePos();coverCam()
 }
 // 仅在临时活动内部返回，或直达活动未能完成初始化时回退。重复退出不会再启动一次定位。
 async function restore(cleanup){
  const t=trip
  if(!t||t.returning)return
  t.returning=t.moving=true
  let failed=false
  try{
   try{cleanup?.()}finally{if(panel)close()}
   if(t.kind==='graduate'&&souvenir.active)souvenir.close()
   recent.splice(0,recent.length,...t.history)
   if(t.origin&&!restored(t.origin)){
    await locate(t.origin,false)
    if(!restored(t.origin))throw Error('未能回到原处')
   }
  }catch{failed=true}
  finally{
   // 原处分区也载入失败时保留「回到上次位置」，不允许下一次定时存档写入临时地点。
   try{if(failed||!t.origin)fallback(t.saved)}
   finally{trip=null}
   updateUI();storeLater();wake()
  }
  if(failed)tell('未能回到原处，请点「回到上次位置」重试')
  else if(!t.origin)recess.menu()
  return !failed
 }
 // 窗边、毕业照和课间直达钢琴正常收起后留在现场，仍可按 R 回去。
 async function enter(kind,fn){
  const t=begin(kind)
  if(!t)return
  try{await fn()}
  catch{
   if(trip===t&&await restore())tell('暂时无法进入这项活动，请稍后再试')
  }
 }
 function finish(kind){
  if(!trip||trip.kind!==kind||trip.returning||trip.moving||kind==='rExtra')return
  trip=null;storeLater()
 }
 // 捕获阶段还要挡住直接绑定 onclick 的按钮和触屏手势。保持失焦、翻页存档正常工作。
 function block(e){
  if(!moving())return
  e.preventDefault();e.stopImmediatePropagation()
 }
 for(const type of ['keydown','pointerdown','click'])window.addEventListener(type,block,true)
 return {begin,enter,travel,protect,finish,restore,restored,fallback,moving}
})()
// 一局只改当前视图。弹出的练习板使用单独画布；桌椅、灯光与机位在退场时还原。
const side41=(()=>{
 const root=$('rExtra'),tools=$('xTools'),board=$('xBoard'),slate=$('xInk')
 let game=null,stroke=null
 const choose=(list)=>list[Math.floor(Math.random()*list.length)]
 function mix(list){
  const out=list.slice()
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out
 }
 function button(id,label,fn,detail=''){
  const b=document.createElement('button')
  b.setAttribute('aria-keyshortcuts',String(1+tools.querySelectorAll('button').length))
  b.id='x'+id;b.textContent=label
  if(detail){
   const sub=document.createElement('small')
   sub.textContent=detail;b.append(sub)
  }
  b.onclick=()=>go(fn)
  tools.append(b)
  return b
 }
 const go=fn=>{
  if(!game||game.trip.moving)return
  Promise.resolve().then(fn).catch(async()=>{if(await end())tell('暂时无法继续，已经退出本轮')})
 }
 function card(title,line,mode=''){
  root.dataset.mode=mode
  board.hidden=mode!=='wipe'
  $('xTitle').textContent=title;$('xLine').textContent=line
  tools.replaceChildren();root.focus({preventScroll:true});wake()
 }
 function sync(){
  renderer.nearStale=1;renderer.reuse=null;wake()
 }
 function clear(){
  const g=game
  if(!g)return
  if(g.kind==='sounds'){
   clearTimeout(g.timer);sound.stopBell()
   if(keysRoom&&!keysRoom.on)keysRoom.cancel()
  }
  if(g.items)shift(0)
  if(g.lamp){
   g.lamp.val=g.lastLight
   renderer.dusk=g.lastDusk
   sync()
  }
  board.hidden=true;stroke=null;document.body.classList.remove('extraLive')
 }
 async function end(){
  const g=game
  if(!g||g.trip.moving)return
  try{return await visit41.restore(clear)}
  finally{if(game===g)game=null}
 }
 async function travel(p,a,t=-.04,pose=-1){
  await visit41.travel(()=>goto(p,a,t,false,false,pose))
  if(w.pose!==pose)throw Error('座位未准备好')
  document.body.classList.add('extraLive')
  open('rExtra');$('hint').hidden=true
 }
 async function start(k){
  if(game)return
  const trip=visit41.begin('rExtra')
  if(!trip)return
  game={trip,kind:k}
  try{
   if(k==='duty')await duty()
   else if(k==='lunch')await lunch()
   else await sounds()
  }catch{if(await end())tell('该场景尚未准备好，请稍后再试')}
 }
 function again(){
  const k=game.kind
  clear()
  game={kind:k,trip:game.trip}
  return k==='lunch'?lunch():k==='duty'?duty():sounds()
 }
 function replay(){
  button('Replay','再来一次',again)
  button('End',game.trip.origin?'回原处':'返回',end)
 }
 // 一楼「半分拼」。颜色由游戏菜品标记，所有菜与搭配题均属示意。
 const dishes=[['锅包肉','荤','热','甜'],['葱油鸡','荤','凉','咸'],['酱牛肉','荤','凉','辣'],['拌黄瓜','素','凉','咸'],['烧茄子','素','热','辣'],['糖拌柿子','素','凉','甜']]
 const pairs=[['荤素各半','一凉一热'],['荤素各半','有一道甜口'],['一凉一热','有一道辣口']]
 async function lunch(){
  const dest=db.rooms.find(r=>r.id==='D-1-档')
  await travel(dest.at,dest.a)
  const g=game
  g.goal=choose(pairs);g.misses=0;g.pass=0
  mealSelect()
 }
 function mealSelect(){
  const g=game
  card('半分拼　/　食堂一楼',g.goal.join(' · ')+'　'+(!g.pass?'你选半份，再把设备递给同桌。':'同桌选另一半，猜猜第一份是什么。')+'　菜单为游戏示意。','meals')
  for(const [i,d] of dishes.entries()){
   const b=button('Dish'+i,d[0],()=>{
    if(!g.pass){
     g.first=i;g.pass=1
     card('半分拼　/　藏好第一份','选好了。递给同桌，也可以自己接着选。')
     button('Pass','接过餐盘',mealSelect)
    }else reveal(i)
   },d.slice(1).join(' · '))
   b.dataset.flavor=d[3]
  }
 }
 function reveal(j){
  const g=game,a=dishes[g.first],b=dishes[j]
  const check=rule=>rule==='荤素各半'?a[1]!==b[1]:rule==='一凉一热'?a[2]!==b[2]:[a[3],b[3]].includes(rule[3])
  const ok=g.goal.every(check)
  g.meal=a[0]+' ＋ '+b[0]
  card('半分拼　/　'+(ok?'合拍':'再调一下'),g.meal+'　'+g.goal.map(rule=>(check(rule)?'✓ ':'还缺 ')+rule).join(' · '))
  if(ok)button('Table','去找座位',table)
  else{
   g.misses++
   button('Swap','换第二份',mealSelect)
   button('Change','重选两份',()=>{g.pass=0;mealSelect()})
  }
 }
 function table(){
  const g=game
  const room=db.rooms.find(r=>r.id==='D-1-餐')
  const [x,y,,width,depth,a]=room.rect
  const ids=mix([13914,13939,14136]),local=id=>{
   const [X,Y]=db.actions[id].p
   return [(X-x)*cos(a)+(Y-y)*sin(a),(Y-y)*cos(a)-(X-x)*sin(a)]
  }
  const closest=ids.slice().sort((i,j)=>local(j)[1]-local(i)[1])[0]
  card('半分拼　/　带餐去找座','选离窗侧最近的餐桌。上方是外墙，下方是取餐口。座位按模型布置。','table')
  const plan=document.createElement('div')
  plan.id='xPlan';tools.append(plan)
  for(const [i,id]of ids.entries()){
   const [X,Y]=local(id)
   const b=button('Seat'+i,'ABC'[i],async()=>{
    if(id!==closest){b.disabled=true;$('xLine').textContent='还可以再往窗边走一步。';return}
    const s=db.actions[id]
    await travel(s.foot,s.a,-.26,id)
    sound.play('seat',.76)
    card('半分拼　/　入座',g.meal+'　'+(g.misses?'调整了 '+g.misses+' 次':'一次就配对了')+'，开饭！')
    replay()
   })
   const zone=Y>depth*.2?'窗侧排':Y<-depth*.2?'取餐侧排':'中间排'
   b.setAttribute('aria-label','ABC'[i]+' 桌 · '+zone)
   b.style.left=100*(.5+X/width)+'%';b.style.top=100*(.5-Y/depth)+'%'
   plan.append(b)
  }
 }
 // 值日的粉笔图案和进度在独立练习板内，前后两块真实黑板不参与擦写。
 async function duty(){
  const g=game
  const r=db.rooms.find(r=>r.id==='T1-3-10')
  await travel(r.at,r.a)
  g.view={p:[51.88,35.538,9.833],a:PI,pitch:0}
  card('最后一个值日生　/　1 擦黑板','按住拖动擦掉三处图案。也可以用下方按钮分区擦。','wipe')
  const c=slate.getContext('2d',{willReadFrequently:true})
  c.clearRect(0,0,660,270)
  c.fillStyle='#fff4d6';c.strokeStyle='#ffda82';c.lineWidth=5
  c.font='italic 52px serif';c.textAlign='center'
  for(let i=0;i<3;i++){
   const x=110+220*i
   c.save();c.translate(x,132);c.rotate((i-1)*.077)
   c.fillText(['a²+b²','y = x','π r²'][i],0,0)
   c.beginPath();c.moveTo(-73,19);c.lineTo(73,17);c.stroke();c.restore()
   button('Area'+i,['擦左边','擦中间','擦右边'][i],()=>{c.clearRect(220*i,0,220,270);checkWipe()})
  }
  g.ctx=c;g.last=0
 }
 function checkWipe(){
  const g=game
  if(!g||root.dataset.mode!=='wipe')return
  const pic=g.ctx.getImageData(0,0,660,270).data
  const parts=[0,0,0]
  for(let i=3;i<pic.length;i+=4)if(pic[i]>48)parts[Math.floor(((i>>2)%660)/220)]++
  parts.forEach((v,i)=>{$('xArea'+i).disabled=v<90})
  if(performance.now()-g.last>130){sound.play('wipe',.6);g.last=performance.now()}
  if(parts.every(v=>v<90)){stroke=null;desk()}
 }
 function wipe(e){
  const r=JLPhone.rect(slate),p=JLPhone.point(e)
  const x=(p.x-r.left)*660/r.width,y=(p.y-r.top)*270/r.height
  const c=game.ctx
  c.save();c.globalCompositeOperation='destination-out';c.strokeStyle='white';c.lineCap='round';c.lineWidth=82
  c.beginPath();c.moveTo(stroke.x??x,stroke.y??y);c.lineTo(x+.01,y+.01);c.stroke();c.restore()
  stroke.x=x;stroke.y=y
 }
 slate.onpointerdown=e=>{
  if(e.button||stroke)return
  slate.setPointerCapture(e.pointerId);stroke={id:e.pointerId};wipe(e)
 }
 slate.onpointermove=e=>{if(stroke?.id===e.pointerId)wipe(e)}
 slate.onpointercancel=slate.onpointerup=slate.onlostpointercapture=e=>{if(stroke?.id===e.pointerId){stroke=null;checkWipe()}}
 function desk(){
  const g=game,s=db.actions[4784]
  g.view={p:[58.21,32.47,9.69],a:-2.64,pitch:-.78}
  g.items=db.dat.filter(o=>o.r===s.r&&(o.act===4783||o.mode==='furn'&&hypot(o.x-s.p[0],o.y-s.p[1])<.01)).map(o=>[o,o.x,o.b[0]])
  if(!g.items.length){end();return}
  card('最后一个值日生　/　2 对齐桌椅','拖动滑块或按左右键，把摊开书的桌椅推回原位。','desk')
  const range=document.createElement('input')
  range.type='range';range.min=-22;range.max=32;range.step=1;range.value=29
  range.id='xPush';range.setAttribute('aria-label','向左推入，向右拉出')
  tools.append(range)
  const ok=button('Align','检查',()=>{
   if(abs(+range.value)>3){$('xLine').textContent=+range.value>0?'还露在外面，往左再推一点。':'推太深了，向右拉回一点。';return}
   shift(0);sound.play('stand',.62);light()
  })
  // 快速擦完即点「检查」，Chromium 偶尔只给触点抬起，不合成 click。
  // 保留原生键盘/读屏点击，只有同一按钮的短轻点并且没有原生点击才补一次。
  const activate=ok.onclick
  let finger=null,tapTimer=0
  ok.addEventListener('pointerdown',e=>{
   clearTimeout(tapTimer)
   finger=e.pointerType==='touch'&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,v:range.value}:null
  })
  ok.addEventListener('pointercancel',()=>{finger=null;clearTimeout(tapTimer)})
  ok.addEventListener('pointermove',e=>{
   if(finger&&Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>9)finger=null
  })
  ok.addEventListener('pointerup',e=>{
   const tap=finger;finger=null
   if(!tap||e.pointerId!==tap.id||e.timeStamp-tap.t>480||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9)return
   tapTimer=setTimeout(()=>{
    if(ok.isConnected&&!document.hidden&&game===g&&panel==='rExtra'&&range.value===tap.v)activate()
   },360)
  })
  ok.onclick=()=>{clearTimeout(tapTimer);activate()}
  range.oninput=()=>{
   const v=+range.value,ready=abs(v)<=3
   shift(v/100);ok.textContent=ready?'摆正了 ✓':'检查'
   range.setAttribute('aria-valuetext',ready?'桌椅已对齐':v>0?'还在外面，向左推一点':'推得太深，向右拉一点')
  }
  range.oninput();range.focus({preventScroll:true})
 }
 function shift(v){
  for(const [o,x,b]of game.items){o.x=x+v;o.b[0]=b+v}
  sync()
 }
 function light(){
  const g=game
  g.view={p:[58.04,37.48,9.68],a:-2.73,pitch:-.16}
  g.lamp=w.states[4769];g.lastLight=g.lamp.val;g.lastDusk=renderer.dusk
  g.lamp.val=1;sync()
  card('最后一个值日生　/　3 最后一盏灯','教室收拾好了。关灯，再回头看看。')
  button('Light','关灯',()=>{
   g.lamp.val=0;g.sunset=true;sync()
   card('最后一个值日生　/　放学','灯关好了。离开时恢复你原来的灯、桌椅和时间。')
   button('Look','窗边看晚霞',()=>{
    g.view={p:[57.30223,31.205,9.294],a:-1.82,pitch:.08}
    card('最后一个值日生　/　放学','擦干净了，桌椅齐了，明天见。')
    replay()
   })
   button('End','结束值日',end)
  })
 }
 // 声音来自原游戏。静音时用节奏与语言提示，不访问麦克风。
 const noises=[
  ['三楼大厅','叮　叮　叮——　·　黑白键',()=>db.actions.find(o=>o.type==='piano'&&o.k==='T1')],
  ['学子湖边','咕咕　扑棱棱　·　白羽毛',()=>JLBanks.find(o=>o.id==='lake')],
  ['教室前排','沙沙　沙沙　·　白色粉末',()=>db.rooms.find(o=>o.id==='T1-3-10')]
 ]
 async function sounds(){
  const g=game
  g.order=mix([0,1,2]);g.score=0;g.turn=0
  const spot=db.spots.find(o=>o.name==='教学楼南广场')||db.spots[0]
  await travel(spot.p,spot.a)
  ask()
 }
 function ask(){
  const g=game,n=g.order[g.turn]
  g.wrong=false;g.heard=false
  card('放学声音地图　/　'+(g.turn+1)+' · 3','听一听，声音最像来自哪里？静音会显示文字线索。','hear')
  button('Listen','听声音',async()=>{
   g.heard=true
   for(const el of tools.querySelectorAll('button'))el.disabled=false
   if(sound.silent){$('xLine').textContent=noises[n][1];return}
   await sound.start().catch(()=>{})
   if(g!==game||g.trip.moving||g.order[g.turn]!==n||root.dataset.mode!=='hear')return
   if(!sound.started){$('xLine').textContent=noises[n][1];return}
   if(n===0){
    keysRoom??=new JLPiano(sound,()=>commands.audio(),close)
    keysRoom.cancel()
    const play=i=>{
     if(game!==g||g.trip.moving||g.order[g.turn]!==n||root.dataset.mode!=='hear')return
     const v=keysRoom.strike([60,64,67][i],true)
     setTimeout(()=>keysRoom.end(v),i===2?650:290)
     if(i<2)g.timer=setTimeout(()=>play(i+1),310)
    }
    clearTimeout(g.timer);play(0)
   }else if(n===1){sound.play('coo',.84);sound.play('wings',.75,1,.46)}
   else{sound.play('wipe');sound.play('wipe',1,1,.45)}
   $('xListen').textContent='再听'
  })
  button('Clue','文字线索',()=>{
   $('xLine').textContent=noises[n][1];for(const el of tools.querySelectorAll('button'))el.disabled=false
  })
  for(const i of mix([0,1,2]))button('Guess'+i,noises[i][0],async()=>{
   if(i!==n){g.wrong=true;$('xGuess'+i).disabled=true;$('xLine').textContent='再听听 · '+noises[n][1];return}
   if(!g.wrong)g.score++
   const spot=noises[n][2]()
   clearTimeout(g.timer)
   if(keysRoom&&!keysRoom.on)keysRoom.cancel()
   await travel(spot.foot||spot.at||spot.p,spot.a)
   g.turn++
   card('放学声音地图　/　'+noises[n][0],g.turn===3?'走了三处，第一次就听对了 '+g.score+' 处。':'到了，看看周围。')
   if(g.turn===3)replay()
   else button('Next','下一段',ask)
  }).disabled=true
 }
 function key(e){
  if(e.code==='Escape'){e.preventDefault();end();return}
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const buttons=[...root.querySelectorAll('button:enabled,input')]
  if(e.code==='Tab'){
   e.preventDefault()
   const pos=buttons.indexOf(document.activeElement)
   buttons[pos<0?(e.shiftKey?buttons.length-1:0):(pos+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
  }else if(!e.repeat&&/^Digit[1-9]$/.test(e.code))tools.querySelectorAll('button')[Number(e.code.slice(5))-1]?.click()
 }
 function eye(c){
  if(game?.view)Object.assign(c,game.view)
 }
 $('xExit').onclick=end
 for(const id of ['lunch','duty','sounds'])$('x'+id).onclick=()=>start(id)
 function closing(){
  if(game&&!game.trip.moving&&panel==='rExtra'){end();return true}
 }
 return {start,eye,key,end,closing,get dusk(){return !!game?.sunset&&!game.trip.returning}}
})()
const graduation=(()=>{
 const root=$('souvenir'),day=$('gradAM'),eve=$('gradPM'),stage=$('gradView'),slider=$('gradSlide')
 let session=null,pair=null,percent=50,drag=null
 const info=text=>$('gradInfo').textContent=text
 const set=(value)=>{
  percent=clamp(Math.round(value),0,100)
  stage.style.setProperty('--split',percent+'%')
  slider.setAttribute('aria-valuenow',String(percent))
  slider.setAttribute('aria-valuetext','白天 '+percent+'%，黄昏 '+(100-percent)+'%')
 }
 async function openCamera(lake=true){
  if(placing||souvenir.active||court?.active||folio.on||w.hop)return
  const spot=lake||!flags.active?db.spots.find(o=>o.name==='隔湖望钟塔'):null
  if((lake||!flags.active)&&!spot){tell('这次未能找到湖岸，请在校园里选择一个地点');return}
  if(!spot&&(w.fly||w.pose>=0)){tell('请先回到地面站好，再来拍照');return}
  return visit41.enter('graduate',async()=>{
   if(spot)await visit41.travel(()=>goto(spot.p,spot.a,-.017))
   else close()
   if(placing||panel||w.pose>=0||w.fly)throw Error('未到拍照地点')
   resetThumbs();flags.hidden=false;updateUI()
   $('toast').hidden=true;$('hint').hidden=true
   session={where:lake?'学子湖':'校园合影'}
   root.classList.add('graduating')
   $('gradIntro').hidden=false
   $('takeJpg').setAttribute('aria-label','毕业照重拍 · 拍摄白天和黄昏')
   souvenir.open(api)
   if(lake){
    souvenir.pitch=-.012; souvenir.focus=.16; souvenir.zoom=1.05; souvenir.sync()
   }
   if(souvenir.layout().issue){souvenir.block=true;souvenir.search()}
  })
 }
 function shoot(){
  if(!session||pair||souvenir.line.some(row=>row.card.surface||row.card.key||row.mesh?.likeness)){
   if(!pair)tell('请只用游戏内置同学来拍这张照片')
   return
  }
  souvenir.panel('')
  souvenir.busy=true;souvenir.error=''
  pair={width:view.width,height:view.height,style:!!window.JLArt?.pixel,phase:0,where:session.where}
  $('gradWait').hidden=false;root.classList.add('gradBusy')
  wake()
 }
 function reset(){
  drag=null;pair=null;day.width=eve.width=1;day.height=eve.height=1
  $('gradWait').hidden=$('gradProof').hidden=true
  root.classList.remove('gradBusy')
  souvenir.busy=false
  wake()
 }
 function finish(){
  reset();session=null;visit41.finish('graduate')
  $('gradIntro').hidden=true;root.classList.remove('graduating')
  $('takeJpg').setAttribute('aria-label','拍照')
 }
 function draw(cam,time){
  const shot=pair,old=renderer.dusk
  if(!shot||shot.phase===2)return
  if(shot.width!==view.width||shot.height!==view.height||shot.style!==!!window.JLArt?.pixel||
    renderer.gl.isContextLost()||souvenir.block){
   reset();souvenir.error='画面有变化，请站稳再拍一次';return
  }
  try{
   if(!shot.phase){
    shot.eye=cam;shot.time=time
    const scale=min(shot.style?4:1,1600/max(view.width,view.height),Math.sqrt(1360000/(view.width*view.height)))
    shot.w=Math.round(view.width*scale);shot.h=Math.round(view.height*scale)
    for(const dst of [day,eve]){dst.width=shot.w;dst.height=shot.h}
   }
   renderer.dusk=shot.phase;renderer.mirrorCam=null;renderer.reuse=null
   renderer.render(shot.eye,shot.time,0)
   const dst=shot.phase?eve:day
   const ctx=dst.getContext('2d',{alpha:false})
   ctx.imageSmoothingEnabled=!shot.style
   ctx.drawImage(view,0,0,shot.w,shot.h)
   if(++shot.phase===2){
    $('gradWait').hidden=true;$('gradProof').hidden=false
    $('gradSave').disabled=false;$('gradSave').textContent='存入取景册'
    stage.style.setProperty('--photoAspect',String(shot.w/shot.h))
    set(50)
    info(flags.touch?'左右拖动分隔线 · 保存当前构图到本机':'拖动或按左右键比较 · 保存当前构图到本机')
    slider.focus({preventScroll:true})
    sound.play('page',.65)
   }
  }catch{
   reset();souvenir.error='暂时无法生成对照，请再试一次'
  }finally{
   renderer.dusk=old;renderer.mirrorCam=null;renderer.reuse=null
  }
 }
 function again(){
  reset();$('takeJpg').focus({preventScroll:true})
 }
 async function save(){
  const shot=pair
  if(shot?.phase!==2||$('gradSave').disabled)return
  $('gradSave').disabled=true;info('正在冲印…')
  try{
   const {w:width,h:height}=shot,x=Math.round(width*percent/100)
   const flat=document.createElement('canvas')
   flat.width=width;flat.height=height
   const ctx=flat.getContext('2d',{alpha:false})
   ctx.drawImage(eve,0,0)
   if(x)ctx.drawImage(day,0,0,x,height,0,0,x,height)
   if(x>0&&x<width){ctx.fillStyle='#fffcee';ctx.fillRect(x,0,max(1,width/660),height)}
   const thumb=document.createElement('canvas')
   thumb.width=384;thumb.height=216
   const sm=thumb.getContext('2d',{alpha:false}),scale=max(384/width,216/height)
   sm.drawImage(flat,(384-width*scale)/2,(216-height*scale)/2,width*scale,height*scale)
   const when=new Date()
   const id='grad41-'+Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join('-')
   const item={id,time:+when,when:when.toLocaleDateString('zh-CN'),title:'毕业照重拍',serial:'毕业合影',quest:null,
    where:shot.where,where3:remember(),w:width,h:height,zoom:1,ev:0,dusk:+(percent<50),ratio:width+' × '+height,
    note:'',pic:thumb.toDataURL('image/jpeg',.88)}
   const blob=await new Promise(ok=>flat.toBlob(ok,'image/jpeg',.94))
   if(!blob?.size)throw Error()
   const ok=await folio.book.add(item,blob,true)
   folio.thumb()
   if(pair!==shot)return
   $('gradSave').textContent=ok?'已保存':'本页暂存'
   info(ok?'已新增 1 张 · 校园取景册 → 相册':'无法写入本机 · 关闭网页前可到取景册另存')
  }catch{
   if(pair===shot){$('gradSave').disabled=false;info('冲印失败，可以重试')}
  }
 }
 function key(e){
  if(!pair)return false
  if(e.code==='Escape'||e.code==='KeyI'){
   e.preventDefault()
   if(!e.repeat)again()
   return true
  }
  if(e.code==='Tab'){
   const items=[slider,$('gradAgain'),$('gradSave'),$('gradExit')].filter(el=>!el.disabled)
   e.preventDefault()
   items[(items.indexOf(document.activeElement)+(e.shiftKey?-1:1)+items.length)%items.length].focus()
  }else if(['ArrowLeft','ArrowRight','Home','End'].includes(e.code)){
   e.preventDefault();set(e.code==='Home'?0:e.code==='End'?100:percent+(e.code==='ArrowRight'?2:-2))
  }else if(e.code==='Space'&&document.activeElement===slider){e.preventDefault();set(50)}
  return true
 }
 const pointer=e=>{
  const b=JLPhone.rect(slider)
  set(100*(JLPhone.point(e).x-b.left)/b.width)
 }
 slider.onpointerdown=e=>{
  if(e.button||drag!==null)return
  drag=e.pointerId;slider.setPointerCapture(drag);pointer(e)
 }
 slider.onpointermove=e=>{if(e.pointerId===drag)pointer(e)}
 slider.onpointercancel=slider.onlostpointercapture=slider.onpointerup=e=>{if(e.pointerId===drag)drag=null}
 $('gradAgain').onclick=again
 $('gradSave').onclick=save
 $('gradExit').onclick=()=>souvenir.close()
 $('rGrad').onclick=()=>openCamera(true).catch(()=>tell('湖岸尚未准备好'))
 $('rHere').onclick=()=>openCamera(false).catch(()=>tell('请在地面空旷处再试'))
 const api={open:openCamera,key,draw,shoot,finish,fail:()=>visit41.restore(),get busy(){return !!pair},get proof(){return pair?.phase===2}}
 return api
})()
const recess=(()=>{
 const windows=[
  {k:'T1',seat:4782,curtain:4766,room:'T1-3-10',a:-2.147,t:.110,title:'树梢上的风',place:'①号楼 · 三层',hint:'白色窗框右边，最高的那片树叶'},
  {k:'T2',seat:7856,curtain:7840,room:'T2-4-02',a:-1.500,t:.179,title:'一块天蓝',place:'②号楼 · 四层',hint:'花叶上方，楼顶冒出的蓝色方块'},
  {k:'T3',seat:11787,curtain:11769,room:'T3-5-11',a:-1.266,t:.113,title:'转角的黄檐',place:'③号楼 · 五层',hint:'左边外廊顶上，金黄色的斜线'}
 ]
 // 面板内循环焦点，避免 Tab 误入下面的行走或覆盖页。
 $('jlRecess41').addEventListener('keydown',e=>{
  if(e.code!=='Tab')return
  const controls=[...$('jlRecess41').querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length)
  const i=controls.indexOf(document.activeElement)
  if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===controls.length-1){
   e.preventDefault();(e.shiftKey?controls.at(-1):controls[0])?.focus()
  }
 })
 const choose=k=>windows.find(o=>o.k===k)||windows[0]
 const cache={},prefix='JL1-Recess41-'
 function put(id,value){
  cache[id]=value
  try{
   if(value===null)localStorage.removeItem(prefix+id)
   else localStorage.setItem(prefix+id,JSON.stringify(value))
   return true
  }catch{return false}
 }
 const get=id=>id in cache?cache[id]:read(prefix+id)
 const card=o=>{
  const data=get(o.k)
  return typeof data==='string'&&data.length<400000&&data.startsWith('data:image/jpeg;base64,')?data:null
 }
 const run=f=>()=>Promise.resolve().then(f).catch(()=>tell('暂时到不了这里，请从总图试试。'))
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label
  b.onclick=run(fn);return b
 }
 function menu(show=null){
  if(visit41.moving()||placing||court?.pending||court?.active||folio?.on||souvenir?.active)return
  if(panel!=='jlRecess41')open('jlRecess41')
  const tabs=[...$('rMenuJump').children]
  function filter(n){
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
   $('rSports').hidden=!window.JLSports41||n!==0&&n!==3
   $('rMore').hidden=n===3
   $('xlunch').hidden=n===2;$('xduty').hidden=n===2;$('xsounds').hidden=n===1
   $('rMore').querySelector('div').style.gridTemplateColumns=n===1?'repeat(2,1fr)':n===2?'1fr':''
   for(const k of ['Find','Keys','Photo','Route'])$('rBlock'+k).hidden=!!n&&n!==(['Keys','Photo'].includes(k)?1:2)
   $('jlRecess41').scrollTop=0
  }
  tabs[3].hidden=!window.JLSports41
  tabs.forEach((b,i)=>b.onclick=()=>filter(i));filter(0)
  for(const [id,k]of [['rPing','ping'],['rTrack','track']])$(id).onclick=run(()=>{close();return window.JLSports41?.start(k)})
  $('rEcho').onclick=run(()=>{close();court.show(null,true)})
  const grid=$('rWindows')
  $('rCount').textContent=windows.filter(card).length+' / 3'
  grid.replaceChildren()
  for(const o of windows){
   const col=document.createElement('div'),img=card(o)
   const findBtn=button(o.title,()=>find(o.k))
   const v=document.createElement('small');v.textContent=o.place;findBtn.prepend(v)
   col.append(findBtn)
   if(img)col.append(button('看明信片',()=>album(o)))
   grid.append(col)
  }
  $('rAlbum').hidden=true
  if(show){album(show);$('rAlbum').scrollIntoView({block:'nearest'})}
  $('rPlay').onclick=run(()=>piano(w.room()?.k))
  $('rHere').hidden=!flags.active||w.pose>=0||w.fly||!!w.hop
  refreshTrip()
  if(!show)$('jlRecess41').scrollTop=0
  ;(show?$('rStamp'):tabs[0]).focus({preventScroll:true})
 }
 function album(o){
  const data=card(o)
  if(!data)return
  $('rAlbum').hidden=false;$('rArt').src=data
  $('rStamp').textContent=o.place+'　'+o.title
  const forget=$('rForget')
  forget.textContent='移去这张'
  forget.onclick=()=>{
   if(forget.textContent==='移去这张'){forget.textContent='确定移去';return}
   if(!put(o.k,null))tell('改动只在本页生效')
   menu()
  }
 }
 function piano(k){return visit41.enter('piano',async()=>{
  const site=choose(k).k
  await visit41.travel(()=>byPiano(site))
  const id=db.actions.findIndex(a=>a.type==='piano'&&a.k===site)
  if(id<0||w.room()?.id!==db.actions[id].r)throw Error('未到钢琴前')
  playPiano(id)
  if(panel!=='piano')throw Error('未能入座')
  keysRoom.relay.enter()
 })}
 let focus=null,dragging=null
 const findUI=$('rFind'),sketch=$('rSketch')
 async function find(k){
  if(placing)return
  const o=choose(k),r=db.rooms.find(r=>r.id===o.room)
  const seat=r&&windowTarget(r,String(o.seat)),c=db.actions[o.curtain]
  if(!seat||c?.type!=='curtain'||c.r!==r.id){tell('这扇窗还没有准备好');return}
  return visit41.enter('rFind',async()=>{
   const start=o.k==='T1'?.78:-.87
   await visit41.travel(()=>goto(seat.p,o.a+start,-.09,false,true,o.seat))
   if(w.pose!==o.seat||w.room()!==r)throw Error('未到窗边')
   focus={...o,curtainOn:w.states[o.curtain].on,ready:false,need:false,help:false,miss:false}
   open('rFind')
   document.body.classList.add('rFinding')
   $('hint').hidden=true
   $('rName').textContent=o.title;$('rSpot').textContent=o.place
   $('rShow').textContent='提示';$('rSnap').textContent=flags.touch?'拍下':'拍下 · 空格'
   sketch.hidden=true;findUI.focus({preventScroll:true})
   refresh()
  })
 }
 // 拉帘是活动的临时操作，不进入原有存档。离开时恢复活动前的开合状态。
 function mask(states){
  if(!focus)return
  const {curtain:i,curtainOn}=focus
  if(curtainOn===+!!db.actions[i].on)delete states[i]
  else states[i]=curtainOn
 }
 function stop(){
  if(focus){
   const {curtain:i,curtainOn}=focus
   if(w.states[i].on!==curtainOn||w.motion.has(i)){w.set(i,curtainOn,true,true);renderer.nearStale=1}
  }
  dragging=null;focus=null
  document.body.classList.remove('rFinding')
  keys.clear();storeLater()
 }
 function look(x,y){
  if(!focus)return
  w.a=wrap(w.a-x);w.pitch=clamp(w.pitch-y,-.91,.91);wake()
 }
 findUI.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0||dragging)return
  e.preventDefault();findUI.setPointerCapture(e.pointerId)
  dragging={...JLPhone.point(e),id:e.pointerId}
 }
 findUI.onpointermove=e=>{
  if(e.pointerId!==dragging?.id)return
  const {x,y}=JLPhone.point(e),s=clamp(2.5/JLPhone.size().w,.002,.0046)
  look((x-dragging.x)*s,(y-dragging.y)*s)
  dragging.x=x;dragging.y=y
 }
 findUI.onpointerup=findUI.onpointercancel=findUI.onlostpointercapture=e=>{
  if(e.pointerId===dragging?.id)dragging=null
 }
 window.addEventListener('blur',()=>{dragging=null})
 function key(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const code=e.code
  if(code==='Tab'){
   e.preventDefault()
   const btns=[...findUI.querySelectorAll('button:not(:disabled)')]
   btns[(btns.indexOf(document.activeElement)+(e.shiftKey?-1:1)+btns.length)%btns.length].focus()
   return
  }
  if(code==='Enter'&&e.target.closest?.('button'))return
  e.preventDefault()
  if(code.startsWith('Arrow')){keys.add(code);wake();return}
  if(e.repeat)return
  if(code==='Escape')close()
  if(code==='Space'||code==='Enter')shoot()
  if(code==='KeyE')curtain()
  if(code==='KeyH')tip()
 }
 function curtain(){
  if(!focus)return
  w.interact(focus.curtain);focus.miss=false;wake();refresh()
 }
 function tip(){
  if(!focus)return
  focus.help=!focus.help;focus.miss=false
  $('rShow').textContent=focus.help?'藏提示':'提示'
  refresh()
 }
 function shoot(){
  if(!focus)return
  focus.need=true;wake()
 }
 $('rShow').onclick=tip;$('rCurtain').onclick=curtain;$('rSnap').onclick=shoot
 function step(dt){
  if(!focus)return
  if(w.pose!==focus.seat||w.room()?.id!==focus.room){close();return}
  const press=k=>+keys.has('Arrow'+k)
  if(keys.size)look((press('Right')-press('Left'))*dt*1.05,(press('Down')-press('Up'))*dt*.73)
  w.step(0,0,0,dt);refresh()
 }
 function refresh(){
  const f=focus,st=w.states[f.curtain]
  const x=wrap(f.a-w.a),y=f.t-w.pitch
  f.open=st.on&&st.val>.99
  f.match=f.open&&abs(x)<.082&&abs(y)<.068
  const direction=(abs(x)<.082?'':x>0?'向左':'向右')+(abs(y)<.068?'':y>0?' 抬头':' 低头')
  const label=!st.on?'先拉开身边的窗帘':!f.open?'等窗帘拉开…':!f.ready?'取景中…':
   f.match?'对上了，拍下这一刻':f.help?f.hint+' · '+direction:f.miss?'再试一次 · '+direction.trim():
   flags.touch?'拖动画面，让框里和小图一样':'拖动或方向键转头 · E 拉帘 · H 提示'
  if($('rStatus').textContent!==label)$('rStatus').textContent=label
  const text=st.on?'合上窗帘':'拉开窗帘'
  if($('rCurtain').textContent!==text)$('rCurtain').textContent=text
  $('rSnap').disabled=!f.open||!f.ready
  findUI.classList.toggle('rAligned',!!f.match)
 }
 function eye(c){
  // 先把谜面渲染到正常的一帧，生成轮廓后立刻回到玩家的观察方向。
  if(focus&&!focus.ready&&focus.open){c.a=focus.a;c.pitch=focus.t}
 }
 function crop(canvas,scale){
  const ctx=canvas.getContext('2d')
  const sw=min(view.width*.93,view.height*scale),sh=sw*canvas.height/canvas.width
  if(window.JLArt?.pixel)ctx.imageSmoothingEnabled=false
  ctx.drawImage(view,(view.width-sw)*.5,(view.height-sh)*.5,sw,sh,0,0,canvas.width,canvas.height)
  return ctx
 }
 function trace(){
  const ctx=crop(sketch,.44),width=sketch.width,h=sketch.height
  const pix=ctx.getImageData(0,0,width,h),d=pix.data
  const tone=new Uint8Array(width*h)
  for(let i=0;i<tone.length;i++)tone[i]=(d[4*i]*3+d[4*i+1]*6+d[4*i+2])/10
  const ink=[[21,50,71],[70,106,117],[156,181,171],[242,235,209]]
  for(let i=0;i<tone.length;i++){
   const l=tone[i],edge=abs(l-tone[i+1])+abs(l-tone[i+width])
   const rgb=ink[edge>32?0:l<82?1:l<155?2:3]
   d.set(rgb,i*4)
  }
  ctx.putImageData(pix,0,0);sketch.hidden=false
 }
 function painted(){
  const f=focus
  if(!f)return
  if(!f.ready&&f.open){
   try{trace()}catch{sketch.hidden=true;f.help=true;$('rShow').textContent='藏提示'}
   f.ready=true;wake();return
  }
  if(!f.need)return
  f.need=false
  if(!f.match){f.miss=true;refresh();return}
  try{
   const canvas=document.createElement('canvas')
   canvas.width=600;canvas.height=400
   crop(canvas,.76)
   const image=canvas.toDataURL('image/jpeg',.86)
   if(!image.startsWith('data:image/jpeg;base64,'))throw Error()
   const saved=put(f.k,image)
   sound.play('page',.58);menu(f)
   if(!saved)tell('浏览器无法保存，这张明信片仅本页可见')
  }catch{tell('画面暂时无法保存，可以继续拍摄')}
 }
 // 课间只记录抵达过的游戏地点。离开课堂后，回到任意普通教室即可收卡。
 let trip=null
 function stops(){
  return [
   {name:'楼下看花',at:db.meta.garden?.views?.T1},
   {name:'学子湖岸',at:db.spots.find(s=>s.name==='学子湖岸')},
   {name:'篮球场边',at:db.spots.find(s=>s.name==='篮球场边')},
   {name:'三楼钢琴',at:db.actions.find(a=>a.type==='piano'&&a.k==='T1'),piano:true}
  ].filter(s=>s.at?.p)
 }
 const classroom=()=>w.room()?.name?.startsWith('普通教室')
 const stamp=ms=>Math.floor(ms/60000)+' 分 '+String(Math.floor(ms/1000)%60).padStart(2,'0')+' 秒'
 function refreshTrip(){
  const ways=$('rWays')
  ways.replaceChildren()
  const old=get('Trip')
  $('rTicket').hidden=typeof old!=='string'
  $('rLine').textContent=typeof old==='string'?old.slice(0,160):''
  $('rNote').textContent=trip?'已过 '+stamp(performance.now()-trip.start)+' · '+(trip.line.join(' → ')||'任选一处，或自己逛逛'):'从①号楼教室出发，找花、看湖、去球场或弹琴。回教室收路线卡，晚了也能继续逛。'
  $('rTrip').textContent=trip?'回教室收卡':'下课了'
  $('rEnd').hidden=!trip
  if(trip)for(const s of trip.stops){
   const buttonEl=button((trip.line.includes(s.name)?'✓ ':'')+s.name,async()=>{
    if(s.piano)await byPiano('T1')
    else await placeIn(s.at)
    pass()
   })
   ways.append(buttonEl)
  }
 }
 $('rEnd').onclick=()=>{trip=null;refreshTrip();tell('已结束这次课间')}
 $('rTrip').onclick=run(async()=>{
  if(placing)return
  if(!trip){
   const dest=db.rooms.find(r=>r.id===windows[0].room)
   await enterRoom(dest)
   if(!classroom())return
   trip={start:performance.now(),line:[],stops:stops(),halls:new Set(db.actions.filter(a=>a.type==='piano').map(a=>a.r))}
   sound.play('page',.8);menu()
   $('rTrip').scrollIntoView({block:'center'})
  }else{
   if(!trip.line.length){tell('先去一处看看，再回来收卡');return}
   await enterRoom(db.rooms.find(r=>r.id===windows[0].room))
   pass()
   if(!trip){menu();$('rTicket').scrollIntoView({block:'nearest'})}
  }
 })
 function pass(){
  if(!trip||visit41.moving()||placing||!flags.active||w.fly)return
  const r=w.room()
  if(trip.line.length&&classroom()){
   const elapsed=performance.now()-trip.start
   const saved=put('Trip','①号楼 → '+trip.line.join(' → ')+' → 教室 · '+stamp(elapsed)+(elapsed>600000?' · 晚一点到':' · 赶上铃声'))
   trip=null
   if(!playing&&!sound.silent)sound.bell(()=>!panel||panel==='jlRecess41')
   tell(saved?'课间路线卡已收好 · 课间活动里查看':'路线卡仅本页可见',3200)
   return
  }
  for(const s of trip.stops){
   const near=s.piano?trip.halls.has(r?.id):hypot(...s.at.p.map((x,i)=>x-w.p[i]))<8
   if(near&&!trip.line.includes(s.name)){
    trip.line.push(s.name)
    if(!s.piano)tell('记下了 · '+s.name+'　回教室收卡')
   }
  }
 }
 return {menu,piano,find,key,stop,step,eye,painted,pass,mask}
})()
// 台面为本项目校景38的 1.525 × 2.74 m，台高 .76，顶缝另有 3 mm。z 从台面算起。
// 每板分初始抛物线、台面法向恢复、向前过线三段。采样只依赖累积时间，不靠帧数判定。
class Rally41{
 constructor(pair=false,random=Math.random){
  this.pair=pair;this.random=random
  this.count=0;this.shots=0;this.errors=[];this.hits=[0,0,0];this.best=0
  this.netLow=Infinity;this.tot=0;this.hand=0;this.feed=0
  this.volley([-.32,1.495,.274],-1,.19)
 }
 get player(){return this.side===-1?0:1}
 get auto(){return !this.pair&&this.side===1}
 get left(){return this.land-this.t}
 get open(){return !this.over&&!this.auto&&!this.tap&&this.left<=this.lenience&&this.left>=-this.late}
 get flying(){return this.pos(this.t)}
 volley(pos,side,target){
  this.t=0;this.side=side;this.start=pos.slice()
  const x=Math.min(.577,Math.max(-.577,target)),s=Math.min(10,this.count)
  const t=(this.land=(this.pair?.592:.572)-s*.0078+this.random()*.02)
  this.lenience=.166-.003*s;this.y=side*(.738+this.random()*.207)
  this.x=x;this.vx=(x-pos[0])/t;this.vy=(this.y-pos[1])/t;this.vz=(.021-pos[2])/t+4.905*t
  this.rebound=(9.81*t-this.vz)*.827
  this.at=t+(1.47*side-this.y)/(this.vy*.94);this.late=Math.min(.161,this.at-t+.008)
  this.tap=null;this.bounced=false
  const net=this.pos(-pos[1]/this.vy)
  this.netLow=Math.min(this.netLow,net[2]-.161-.021)
 }
 pos(t){
  if(t<=this.land)return [this.start[0]+this.vx*t,this.start[1]+this.vy*t,this.start[2]+(this.vz-4.905*t)*t]
  const b=t-this.land
  return [this.x+this.vx*.577*b,this.y+this.vy*.94*b,.021+(this.rebound-4.905*b)*b]
 }
 aim(u){
  if(this.tap&&Number.isFinite(u))this.tap.u=Math.max(-1,Math.min(1,u))
 }
 stroke(player,dir=0){
  if(this.over||this.auto||this.tap)return ''
  if(this.pair&&player!==this.player)return '换边'
  if(!this.open)return this.left>0?'还早':'晚了'
  this.tap={u:0,dt:-this.left};this.aim(dir)
  return '收到'
 }
 step(dt,signal){
  if(this.over)return
  this.t+=dt;this.tot+=dt
  if(!this.bounced&&this.t>=this.land){this.bounced=true;signal('table')}
  if(this.t<this.at)return
  const overshoot=this.t-this.at
  const next=this.pos(this.at),old=this.player
  if(!this.tap&&!this.auto){
   // 失球继续落向地面，在碰地前结束。这一板不计入连续数。
   if(this.t>this.at+.242){this.over='miss';this.final=next;signal('miss')}
   return
  }
  this.shots++
  if(!this.auto){
   const e=Math.round(this.tap.dt*1000)
   this.errors.push(e)
   this.hits[this.tap.u<-.37?0:this.tap.u>.37?2:1]++
   this.count++;this.best=Math.max(this.count,this.best)
  }
  const direction=this.tap?this.tap.u*.54:(this.random()-.5)*1.042
  this.hand=old;this.feed=this.tot
  if(this.count>=10){
   this.over='win';this.t=this.at;signal('win');return
  }
  this.volley(next,-this.side,direction)
  this.t=overshoot;signal('hit')
 }
}
// 只使用 400 米跑道的直线段。标记是临时的游戏指示，原有场地没有新增永久设施。
class Baton41{
 constructor(walk=false){
  this.walk=walk;this.distance=0;this.time=0;this.speed=0;this.boost=0
  this.marks=[12,28,46];this.next=0;this.errors=[];this.times=[];this.lock=0;this.samples=[0]
 }
 get left(){return this.next<3?this.marks[this.next]-this.distance:Infinity}
 get open(){return this.next<3&&Math.abs(this.left)<=1.72}
 get gates(){return this.errors.filter(x=>x!==null).length}
 get finish(){return this.distance>=56}
 pass(signal){
  if(this.over||this.next>=3||this.lock>0)return
  this.lock=.21
  if(!this.open){signal('wait');return}
  const offset=-this.left
  this.errors.push(Math.round(offset*100))
  this.times.push(Math.round(this.time*1000))
  this.next++;this.boost=1.9-.70*Math.abs(offset)
  signal(Math.abs(offset)<.49?'perfect':'pass')
 }
 step(dt,advance,signal){
  if(this.over)return
  this.lock=Math.max(0,this.lock-dt)
  this.boost=Math.max(0,this.boost-dt)
  const target=this.walk?1.684:4.205+.77*Math.min(this.boost,1.21)
  this.speed+=(target-this.speed)*(1-Math.exp(-dt*4.0))
  const x0=this.distance,t0=this.time,remain=56-x0
  const fullStep=this.speed*dt,d=Math.min(remain,fullStep)
  if(d<=0)return
  const moved=advance(d,dt)
  if(!Number.isFinite(moved)||moved<d*.32){this.over='blocked';signal('blocked');return}
  this.distance=remain<=fullStep&&moved>=d-.001?56:x0+moved
  this.time+=dt*d/fullStep
  while(this.samples.length*.1<=this.time)this.samples.push(Math.round(100*(x0+(this.distance-x0)*(this.samples.length*.1-t0)/(this.time-t0))))
  if(this.left< -1.72){this.errors.push(null);this.next++;signal('drop')}
  if(this.finish){this.over='finish';signal('finish')}
 }
 static valid(v){
  return v&&Number.isInteger(v.ms)&&v.ms>9800&&v.ms<=22000&&Array.isArray(v.path)&&
   v.path.length===Math.floor(v.ms/100)+1&&v.path[0]===0&&v.path.every((z,i)=>Number.isInteger(z)&&z>=0&&z<=5600&&(!i||z-v.path[i-1]>=0&&z-v.path[i-1]<58))
 }
 static at(best,t){
  const z=best.path,i=Math.floor(10*t),f=t*10-i
  if(i>=z.length-1)return z[z.length-1]/100+(56-z[z.length-1]/100)*Math.min(1,Math.max(0,(1000*t-100*(z.length-1))/Math.max(1,best.ms-100*(z.length-1))))
  return (z[i]+f*(z[i+1]-z[i]))*.01
 }
 stamp(){
  const ms=Math.floor(this.time*1000)
  return {ms,path:this.samples.slice(0,Math.floor(ms/100)+1)}
 }
}
// 运动道具直接写校园同一个深度缓冲。蓝台面、交叉腿、球网、白线和跑道由原场景绘制。
// 球和拍只在比赛画面存在。共享四个静态网格，退出活动时释放。
class Kit41{
 constructor(renderer){
  this.renderer=renderer
  const gl=this.gl=renderer.gl
  JLShaders['play41.vert']=[
   'layout(location=0)in vec3 p;layout(location=1)in vec3 n;',
   'uniform mat4 VP;uniform mat3 frame;uniform vec3 at;uniform vec3 sun;',
   'uniform vec3 extent;uniform vec3 eye;out float diffuse;out float gleam;',
   'void main(){ vec3 pos=at+frame*(extent*p);',
   'vec3 normal=normalize(frame*(n/extent));',
   'diffuse=.72+.09*normal.z+.22*max(0.,dot(normal,sun));',
   'vec3 h=normalize(sun+normalize(eye-pos));',
   'gleam=pow(max(0.,dot(h,normal)),16.);',
   'gl_Position=VP*vec4(pos,1.);}'
  ].join('\n')
  JLShaders['play41.frag']=[
   'in float diffuse;in float gleam;uniform vec4 ink;uniform float dusk;out vec4 px;',
   'void main(){vec3 color=ink.rgb*(diffuse+.12)+.08*gleam;',
   'px=vec4(color*mix(vec3(1.),vec3(.99,.84,.80),dusk),ink.a);}'
  ].join('\n')
  this.prog=JLRender.shader(gl,'play41.vert','play41.frag')
  this.vao=gl.createVertexArray();this.vbo=gl.createBuffer()
  if(!this.vao||!this.vbo){this.release();throw Error('球拍未就绪')}
  const vertices=[],offset=()=>vertices.length/6
  const tri=(a,b,c)=>vertices.push(...a,...b,...c),quad=(a,b,c,d)=>{tri(a,b,c);tri(c,d,a)}
  const ring=(a,r=1,z=0,top=0)=>[Math.cos(a)*r,Math.sin(a)*r,z,top?0:Math.cos(a),top?0:Math.sin(a),top]
  const sphere=(a,z)=>{const x=Math.cos(a)*Math.cos(z),y=Math.sin(a)*Math.cos(z),h=Math.sin(z);return [x,y,h,x,y,h]}
  this.shapes={}
  const shape=(name,n,draw)=>{
   const start=offset()
   for(let i=0;i<n;i++)draw(i*2*Math.PI/n,(i+1)*2*Math.PI/n)
   this.shapes[name]=[start,offset()-start]
  }
  shape('orb',16,(a,b)=>{
   for(let j=0;j<9;j++){
    const f=Math.PI*(j/9-.5),n=f+Math.PI/9
    quad(sphere(a,f),sphere(b,f),sphere(b,n),sphere(a,n))
   }
  })
  shape('tube',22,(a,b)=>{
   quad(ring(a,1,-1),ring(b,1,-1),ring(b,1,1),ring(a,1,1))
   for(const s of [-1,1])tri(ring(a,0,s,s),ring(a,1,s,s),ring(b,1,s,s))
  })
  shape('ring',36,(a,b)=>quad(ring(a,1,0,1),ring(b,1,0,1),ring(b,.843,0,1),ring(a,.843,0,1)))
  shape('disk',26,(a,b)=>tri(ring(a,0,0,1),ring(a,1,0,1),ring(b,1,0,1)))
  shape('lane',1,()=>{
   const v=(x,y)=>[x,y,0,0,0,1]
   quad(v(-1,-1),v(1,-1),v(1,1),v(-1,1))
  })
  gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,renderer.inst)
  this.flat=[1,0,0,0,1,0,0,0,1]
 }
 release(){
  const g=this.gl
  if(!g.isContextLost()){
   g.deleteBuffer(this.vbo);g.deleteVertexArray(this.vao);g.deleteProgram(this.prog.p)
  }
 }
 begin(c){
  const g=this.gl,r=this.renderer,{p,u}=this.prog
  g.useProgram(p);g.bindVertexArray(this.vao)
  g.uniformMatrix4fv(u.VP,false,c.vp);g.uniform3fv(u.sun,r.sun);g.uniform3fv(u.eye,c.p)
  g.uniform1f(u.dusk,r.dusk);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE)
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
 }
 shape(key,at,size,color,mat=this.flat){
  const g=this.gl,{u}=this.prog,[s,n]=this.shapes[key]
  g.depthMask(color[3]>.995)
  g.uniform3fv(u.at,at);g.uniform3fv(u.extent,size)
  g.uniformMatrix3fv(u.frame,false,mat);g.uniform4fv(u.ink,color)
  g.drawArrays(g.TRIANGLES,s,n)
  this.renderer.stats.draws++;this.renderer.stats.tri+=n/3
 }
 end(){
  const g=this.gl
  g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null)
 }
 printPing(g,c){
  this.begin(c)
  const {r,center}=g
  const to=(x,y,z)=>[center[0]-y,center[1]+x,center[2]+.763+z]
  const [x,y,z]=g.phase==='ready'?[-.25,1.08,.13]:r.flying
  const tint=r.open?[.37,1,.68,.95]:r.tap?[.94,.94,1,.87]:[1,.84,.4,.84]
  if(!r.over&&g.phase!=='ready'){
   const radius=.082+Math.max(0,r.left)*.15
   this.shape('ring',to(r.x,r.y,.006),[radius,radius,.01],tint)
   if(r.bounced){
    const d=r.t-r.land
    if(d<.22)this.shape('ring',to(r.x,r.y,.007),[.042+d*.955,.042+d*.955,.01],[.95,.99,1,.76-d*3.4])
   }
  }
  if(Math.abs(y)<1.35&&Math.abs(x)<.743){
   const f=.028+z*.064
   this.shape('disk',to(x,y,.005),[f*.79,f,.003],[.015,.045,.10,.53-.52*z])
  }
  // 球心及球心下方投影严格按实算位置。迎光侧使用暖白，淡色外缘帮助小屏追球。
  if(z>-.74){
   this.shape('orb',to(x,y,z),[.021,.021,.021],[1,.91,.56,1])
   this.shape('orb',to(x,y,z),[.030,.030,.030],[1,.63,.05,.135])
  }
  for(const s of [-1,1]){
   const near=s===-1,gap=r.tot-r.feed
   const forward=(near?0:1)===r.hand&&r.feed>0?Math.max(0,1-gap/.235):0
   const hit=s===r.side&&!!(r.tap||r.auto)
   const reach=hit?Math.min(1,Math.max(0,1-(r.at-r.t)/.32)):0
   const pos=r.pos(r.at)
   const side=near?0:1
   const swing=forward+reach
   const u=g.phase==='ready'?(near?.32:-.29):g.pads[side]
   const v=s*(1.665-swing*.158-forward*.14)
   const h=.128+(hit?(pos[2]-.128)*reach:forward*(r.start[2]-.128))+.036*Math.sin(swing*Math.PI)
   const angle=-s*(.22+.143*swing-.205*forward),co=Math.cos(angle),si=Math.sin(angle)
   const mat=[0,1,0,si,0,co,co,0,-si],mid=to(u,v,h)
   const skin=near?[.86,.155,.13,1]:[.102,.182,.252,1]
   this.shape('tube',mid,[.089,.094,.010],[.94,.706,.445,1],mat)
   for(const flip of [-1,1])this.shape('tube',[mid[0]+co*.011*flip,mid[1],mid[2]-si*.011*flip],[.087,.092,.002],skin,mat)
   const a=near?1:-1,m=Math.SQRT1_2,dir=[-si*m,a*m,-co*m]
   const handle=[co,0,-si,si*a*m,m,co*a*m,...dir]
   const grip=d=>mid.map((v,i)=>v+d*dir[i])
   this.shape('tube',grip(.130),[.017,.017,.073],[.59,.293,.147,1],handle)
   this.shape('tube',grip(.153),[.018,.018,.016],[.967,.74,.31,1],handle)
  }
  this.end()
 }
 ghost(g,c,cast){
  const r=g.r,best=g.best
  if(!best||r.walk||g.phase==='ready'||!cast.shown||!cast.hero||!cast.matches(cast.id,cast.year))return
  if(!g.pose)g.pose=cast.newPose()
  const d=Baton41.at(best,r.time),gl=this.gl
  const x=g.start[0]+1.22,y=g.start[1]+d
  const stopped=r.time*1000>=best.ms
  const period=[4,5,7].includes(cast.id)?1.76:2.27
  g.pose.apply(cast.hero.rig,stopped?'idle':'run',stopped?.18:(d/(period*cast.scale))%1,1/60)
  cast.setup(c,this.renderer.sun,this.renderer.dusk,null)
  // 复用当前角色与同一套骨架，只回放距离。无历史肤色、贴图或逐帧骨骼写盘。
  const draw=()=>cast.paint(cast.hero,g.pose,[x,y,g.start[2]+.005],Math.PI/2,cast.scale,cast.expression(r.time,false))
  // 先只写深度，重放时同一个像素只混合最靠近镜头的衣料。背向跑步也不会透出正面的眼睛。
  gl.colorMask(false,false,false,false);gl.depthMask(true);draw()
  gl.colorMask(true,true,true,true)
  gl.depthFunc(gl.EQUAL);gl.depthMask(false)
  gl.enable(gl.BLEND);gl.blendColor(.375,.568,.688,.55)
  gl.blendFunc(gl.CONSTANT_COLOR,gl.ONE_MINUS_CONSTANT_COLOR)
  draw()
  gl.disable(gl.BLEND);gl.blendColor(0,0,0,0);gl.depthFunc(gl.LEQUAL);gl.depthMask(true)
  cast.shadow([x,y,g.start[2]],Math.PI/2,.55,1.38,.23)
  cast.finish(c)
 }
 printTrack(g,c,cast){
  this.ghost(g,c,cast);this.begin(c)
  const {r,start:[x,y,z]}=g
  const marks=[...r.marks,56],gold=[1,.722,.103,1],ice=[.785,.964,1,1]
  for(let i=0;i<4;i++){
   const dy=marks[i]
   if(dy-r.distance>38||dy-r.distance< -5.3)continue
   const col=i===3?ice:i<r.next?r.errors[i]===null?[.6,.68,.74,1]:[.18,.98,.61,1]:gold
   if(i!==3){
    this.shape('lane',[x,y+dy,z+.029],[.563,1.72,.01],[col[0],col[1],col[2],.205])
    for(const f of [-1,1])this.shape('lane',[x,y+dy+f*1.72,z+.032],[.59,.037,.01],col)
   }
   this.shape('lane',[x,y+dy,z+.033],[.57,.062,.013],col)
   for(const f of [-1,1]){
    const h=i===3?1.15:.718,p=[x+.645*f,y+dy,z+h*.5]
    this.shape('tube',p,[.027,.027,h*.5],col)
    this.shape('tube',[p[0],p[1],z+.082],[.093,.093,.082],[.085,.18,.25,1])
    this.shape('tube',[p[0],p[1],z+h*.842],[.031,.031,.066],ice)
    this.shape('orb',[p[0],p[1],z+h],[.052,.052,.052],col)
   }
  }
  if(cast.shown&&cast.pose?.prev&&cast.matches(cast.id,cast.year)){
   // 第 12/15 号为实际腕部关节。由指根平均值给持棒中心，换手时随腕部运动。
   const left=r.gates%2===1,p=cast.pose.prev,v=left?15:12,d=left?21:16
   const coord=k=>.37*p[v*7+k]+.315*(p[d*7+7+k]+p[d*7+14+k])
   const co=Math.cos(cast.face),si=Math.sin(cast.face),a=coord(0)*cast.scale,b=coord(1)*cast.scale
   const origin=cast.position
   const hand=[origin[0]+co*a-si*b,origin[1]+si*a+co*.022,origin[2]+coord(2)*cast.scale]
   const axis=[1,0,0,0,.792,-.61,0,.61,.792]
   const baton=t=>[hand[0],hand[1]+.61*t,hand[2]+.792*t]
   this.shape('tube',baton(.061),[.022,.022,.155],left?[.23,.83,.99,1]:gold,axis)
   this.shape('tube',baton(.159),[.023,.023,.023],ice,axis)
  }
  this.end()
 }
}
// 只在活动中接管按键、取景和计时。返回时恢复原视角、坐姿、存档和物理行走，不占用普通比赛的数据。
window.JLSports41=(()=>{
 const el=id=>$('s'+id+'41')
 const root=el('Play'),card=el('Card'),tray=el('Tray'),left=el('Left'),right=el('Right')
 const place=el('Place'),title=el('Title'),story=el('Story'),note=el('Hint'),score=el('Score'),choice=el('Choice')
 const flash=el('Flag'),line=el('Line'),cursor=line.lastElementChild,target=line.firstElementChild
 const pingKey='JL1-Ping-41-',trackKey='JL1-Track-41'
 // 校景38的最东一张室外蓝台，跑道东侧直段第四道中心。
 const center=[-19.49,66.94,.027],lane=[-215.37+36.5+1.22*3.5,22.667-42.195,.025]
 let g=null,drag=null,timeout=0
 const active=()=>!!g&&panel==='sPlay41'
 const moving=()=>!!g&&(g.phase==='loading'||g.phase==='exit')
 const playingNow=()=>active()&&g.phase==='live'
 const running=()=>active()&&g.kind==='track'
 const put=(node,s)=>{if(node.textContent!==s)node.textContent=s}
 const seconds=ms=>(ms/1000).toFixed(2)+' 秒'
 const safeKey=()=>pingKey+(g.mode?'pair':'solo')
 // 只缓存这页的三种最佳成绩。每次结算重读，避免覆盖另一页刚留下的更好成绩。
 const records=new Map()
 function result(key,next){
  const race=key===trackKey
  const valid=v=>race?Baton41.valid(v):Number.isInteger(v?.best)&&v.best>0&&v.best<=10
  const better=(a,b)=>!b||(race?a.ms<b.ms:a.best>b.best)
  let row=records.get(key),raw,readable=true
  try{raw=localStorage.getItem(key)}catch{readable=false}
  if(raw)try{
   const saved=JSON.parse(raw)
   if(valid(saved)&&(!row||!better(row.best,saved)))row={best:saved,temporary:false}
  }catch{}
  const previous=row?.best
  const won=valid(next)&&better(next,previous)
  if(won){
   row={best:next,temporary:true}
   // 读权限不足时不能判断旧纪录，保留原存档。写入成功才提示已保存。
   if(readable)try{
    localStorage.setItem(key,JSON.stringify(next))
    row.temporary=false
   }catch{}
  }
  if(row)records.set(key,row)
  return {previous,won,...row}
 }
 function show(msg,good=false,duration=650){
  flash.hidden=false;flash.textContent=msg;flash.toggleAttribute('data-good',good)
  clearTimeout(timeout);timeout=setTimeout(()=>{flash.hidden=true},duration)
 }
 function soundMark(hz,q,dur=.064){
  const ctx=sound?.ctx
  if(!ctx||sound.silent||!sound.g||ctx.state!=='running')return
  const src=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  src.type='sine';src.frequency.value=hz;src.frequency.exponentialRampToValueAtTime(.67*hz,t+dur)
  gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(q,t+.002)
  gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
  src.connect(gain);gain.connect(sound.g);src.start();src.stop(t+dur)
 }
 function protect(value){
  if(!g)return
  if(g.saved)value.position=g.saved
  else delete value.position
  if(value.actor)value.actor.third=g.third
 }
 function clear(){
  drag=null;clearTimeout(timeout);flash.hidden=true
  document.body.classList.remove('sports41')
  root.removeAttribute('data-cue')
 }
 async function leave(stay=false){
  const old=g
  if(!old||old.phase==='exit')return
  old.phase='exit';clear();old.kit?.release();old.kit=null
  cast.third=old.third
  if(panel==='sPlay41')close()
  try{
   if(!stay&&old.origin){
    await locate(old.origin,false)
    if(!visit41.restored(old.origin))throw Error('返回位置尚未恢复')
   }
   else if(!stay&&!old.started){
    flags.active=false;$('cover').hidden=false;$('hud').hidden=true;coverCam()
   }else{w.step(0,0,0,1/60);w.pitch=0}
  }catch{
   visit41.fallback(old.saved)
   tell('暂时没能回到原位，可在首页继续漫游')
  }finally{
   g=null;flags.hidden=old.hidden;cast.reset()
   updateUI();storeLater();prev=0;wake()
   if(!stay&&!old.started)recess.menu()
  }
 }
 function closing(id){
  // Android 返回和游戏自带的收起操作也走同一条退出路径。
  if(id==='sPlay41'&&g&&g.phase!=='exit'){
   const closingGame=g
   queueMicrotask(()=>{if(g===closingGame&&g.phase!=='exit')leave()})
  }
 }
 function option(label,id,fn){
  const button=document.createElement('button');button.type='button';button.id='s'+id+'41'
  button.textContent=label;button.onclick=fn;choice.append(button)
 }
 function stat(label,v){
  const span=document.createElement('span'),n=document.createElement('b')
  span.textContent=label;n.textContent=v;span.append(n);score.append(span);score.hidden=false
 }
 function describe(a,b,c){
  title.textContent=a;story.textContent=b;note.textContent=c
  card.hidden=false;tray.hidden=true;score.hidden=true;score.replaceChildren();choice.replaceChildren()
  card.scrollTop=0;el('Pause').hidden=true
  flash.hidden=true;root.removeAttribute('data-cue');drag=null
 }
 function focus(){
  if(!active())return
  ;(card.hidden?root:choice.firstElementChild)?.focus({preventScroll:true})
 }
 function readyGame(){
  if(!active())return
  g.phase='ready'
  if(g.kind==='ping'){
   g.r=new Rally41();g.pads=[.32,-.29]
   const {best,temporary}=result(pingKey+'solo')
   describe('能接住十板吗？','球在你这边落台时点一下。手指往左或右划，下一板就打向那边。','单人用空格接球。双人同屏，甲用左边或 F，乙用右边或 J。'+(best?'　单人最高 '+best.best+' 板。'+(temporary?'仅本页有效。':''):''))
   option('单人练球','Solo',()=>begin(false));option('两人接力','Pair',()=>begin(true))
  }else{
   g.r=new Baton41()
   const record=result(trackKey);g.best=record.best
   describe('直道上的三次交棒','沿直道跑 56 米，脚下进入金色区时点一下交棒。白色指针越靠近金色区中线，交棒后提速的时间越长。',g.best?'上次最快 '+seconds(g.best.ms)+'。'+(record.temporary?'仅本页有效。':'')+'旁边跑道会重放这段脚程。':'按空格也能交棒。接齐三棒会留下本机成绩，慢走不计时。')
   option('计时起跑','Run',()=>begin(false));option('慢走练习','Walk',()=>begin(true))
  }
  put(el('Count'),'');focus();wake()
 }
 async function start(k){
  if(g||placing||court?.active||souvenir?.active||folio?.on||w.hop||!['ping','track'].includes(k))return
  haltStride();endGlance(true);if(playing)take(false)
  if(panel)close()
  const origin=flags.active&&!atCover?remember():null,track=k==='track'
  const first=track?lane.slice():[center[0]+2.72,center[1],.025],angle=track?PI/2:PI
  g={kind:k,mode:false,started:flags.active,hidden:flags.hidden,origin,saved:origin||cached.position,phase:'loading',
     third:cast.third,first,center,kit:null,start:lane.slice(),angle}
  try{
   await goto(first,angle,track?-.052:-.315,false,false)
   if(!g)return
   if(placing||panel||hypot(w.p[0]-first[0],w.p[1]-first[1])>.3)throw Error('场地未就绪')
   cast.third=track;cast.reset()
   if(track)cast.ensure(cast.id,renderer.q===0)
   g.kit=new Kit41(renderer);g.phase='ready'
   open('sPlay41');$('hint').hidden=true;document.body.classList.add('sports41')
   root.toggleAttribute('data-run',track);el('Name').textContent=track?'跑道换棒':'楼下接球'
   place.textContent=track?'田径场　/　直道':'教学楼下　/　球台位置示意'
   readyGame()
  }catch(e){
   console.warn('课间运动',String(e.message).slice(0,99));await leave();tell('场地还没准备好，请稍后再来')
  }
 }
 function begin(mode){
  if(!active())return
  const run=g.kind==='track'
  if(run){
   w.place(g.first.slice(),g.angle,-.052,false,true);cast.reset()
   g.r=new Baton41(mode);g.pose=null;g.noted=-1
  }else{
   g.r=new Rally41(mode);g.pads=[.30,-.28]
  }
  g.mode=mode;g.phase='live';g.lock=null;g.lag=0
  choice.replaceChildren();card.hidden=true;tray.hidden=false;flash.hidden=true;el('Pause').hidden=false
  right.hidden=run||!mode
  left.textContent=run?'交棒　空格':mode?'甲　F':'落台时点按　空格'
  left.setAttribute('aria-label',run?'交棒':mode?'甲接球':'接球')
  right.textContent='乙　J'
  g.direction=0;prev=0;sync();soundOn();focus();wake()
 }
 function pause(){
  if(!playingNow())return
  g.phase='pause'
  describe('歇一会儿',running()?'停在刚才的位置，计时也暂停了。':'球还在原来的位置，准备好了就继续。','返回原位会结束这一轮。')
  option('继续','Keep',resume);option('返回原位','Back',()=>leave())
  focus();wake()
 }
 function resume(){
  if(!active()||g.phase!=='pause')return
  g.phase='live';prev=0;card.hidden=true;tray.hidden=false;el('Pause').hidden=false
  focus();wake()
 }
 function done(){
  const {r,mode}=g
  if(!playingNow()||!r.over)return
  g.phase='ended'
  if(!running()){
   const {best,temporary}=result(safeKey(),{best:r.count})
   const perfect=r.errors.filter(x=>Math.abs(x)<55).length
   const directions=r.hits.filter(n=>n>0).length
   describe(r.over==='win'?(mode?'这一球接得真好':'十板，一口气！'):'再来一球？',
    r.over==='win'?(directions===3?'左、中、右都打到了。下次试试每一拍都踩准落点。':'接下来试试在击球时横划，打到左、中、右三条线。'):(r.pair?(r.player?'乙':'甲')+'没赶上这一板。':'这一球擦过了拍面。')+'看白色指针进绿区再按，不用等球弹高。',
    '本轮落点　左 '+r.hits[0]+'　中 '+r.hits[1]+'　右 '+r.hits[2]+(temporary?'　最高成绩仅本页有效。':''))
   stat('连续',r.count+' 板');stat('正点',perfect+' 次');stat(temporary?'本页最高':'本机最高',(best?.best||0)+' 板')
  }else{
   const stamp=r.stamp()
   const record=result(trackKey,!mode&&r.gates===3&&r.finish?stamp:null)
   const {previous:best,won,temporary}=record
   g.best=record.best
   describe(r.over==='blocked'?'前方暂时走不通':mode?'慢走到终点':won?best?'跑出了新成绩':'记住这一棒':'跑过终点线',
    r.over==='blocked'?'可以回到原位，或留在跑道上看看。':r.gates<3?'还有 '+(3-r.gates)+' 次没赶上。每个金色区都能交棒，错过也可以跑到终点。':
    mode?'跑动时也在相同的位置交棒。慢走不计时，不会改变已有成绩。':won?temporary?'未能保存到本机，最快成绩仅本页有效。再跑一趟可以和自己比。':'这次的脚程保存在本机。再跑一趟，旁边一道会重放你的最佳成绩。':'下次等指针更靠近中线再交棒。',
    (r.errors.length?'交棒位置　'+r.errors.map(e=>e===null?'错过':Math.abs(e)<9?'中心':(e<0?'早':'晚')+(Math.abs(e)*.01).toFixed(1)+' m').join('　'):'')+(!won&&!mode&&temporary?'　最快成绩仅本页有效。':''))
   stat('接到',r.gates+' / 3')
   if(!mode&&r.finish){stat('这一趟',seconds(stamp.ms));if(best)stat('先前最快',seconds(best.ms))}
  }
  option(running()?'再跑一次':'再来一局','Again',()=>begin(mode))
  option('换玩法','Mode',readyGame);option('留在这里','Stay',()=>leave(true))
  focus();wake()
 }
 function signal(type){
  const r=g.r
  if(type==='table'){soundMark(902,.113);return}
  if(type==='hit'){
   soundMark(598,.135,.088)
   if(r.player||r.pair){
    const d=r.errors.at(-1)||0
    show(abs(d)<55?'正点！':(d<0?'稍早 ':'稍晚 ')+abs(d)+' ms',true,420)
   }
  }
  if(type==='wait'){show('还没进交棒区',false,500);return}
  if(type==='drop'){show('错过一棒，继续跑');return}
  if(type==='pass'||type==='perfect'){
   show(type==='perfect'?'正中交棒区！':'接住了，继续！',true)
   soundMark(type==='perfect'?1046:783,.14,.23)
  }
  if(type==='win'||type==='finish')soundMark(1148,.13,.421)
 }
 function sync(){
  const r=g.r,track=running(),pair=!track&&r.pair
  let x,width,on,txt,aux
  if(!track){
   const playable=!r.auto&&!r.tap
   x=.5-r.left/1.03;width=(r.lenience+r.late)/1.03
   on=r.player
   txt=r.tap?'等球过网':r.auto?'对面回球':r.open?'现在接！':pair?(on?'乙 · 远端':'甲 · 近端'):'看落点'
   aux=r.tap?(abs(r.tap.u)<.37?'回中路':r.tap.u<0?'打左边':'打右边'):playable?'左右划调方向':'准备接下一板'
   for(const [i,b]of [left,right].entries()){
    b.toggleAttribute('data-on',on===i&&playable)
    b.toggleAttribute('data-go',on===i&&r.open)
   }
   put(el('Count'),r.count+' / 10')
  }else{
   x=.5-r.left/9.72;width=3.44/9.72
   txt=r.next===3?'冲过终点':r.open?'现在交棒！':r.left>0?'还有 '+r.left.toFixed(1)+' 米':'等下一棒'
   aux=r.walk?'慢走 · 不计时':(r.time).toFixed(1)+' s　'+Math.floor(r.distance)+' / 56 m'
   left.toggleAttribute('data-on',r.next<3)
   left.toggleAttribute('data-go',r.open)
   put(left,r.next===3?'最后一段':'交棒　空格')
   put(el('Count'),r.gates+' / 3')
  }
  root.toggleAttribute('data-cue',r.open)
  line.style.visibility=(track?r.next===3:r.auto)?'hidden':'visible'
  put(el('Who'),txt);put(el('Data'),aux)
  target.style.width=width*100+'%';target.style.left=(1-width)*50+'%'
  cursor.style.left=clamp(x,0,1)*100+'%'
 }
 function frame(dt){
  if(!playingNow())return
  // 同一套固定步长处理前进、弹跳和接棒区，后台暂停期间不追时。
  if(document.hidden||pace.inactive){pause();return}
  const r=g.r
  g.lag+=Math.min(dt,.12)
  const step=1/120
  while(g.lag>=step&&!r.over){
   if(running()){
    r.step(step,(d,t)=>{
     const y=w.p[1];w.step(0,d/t,0,t)
     return w.p[1]-y
    },signal)
   }else{
    r.step(step,signal)
    for(let i=0;i<2;i++){
     const to=i===r.player?r.pos(r.at)[0]:(i===0?.29:-.29)
     const a=i===r.player&&r.left<.22?23:7
     const stay=i===r.hand&&r.feed>0&&r.tot-r.feed<.12
     if(!stay)g.pads[i]+=(to-g.pads[i])*(1-Math.exp(-a*step))
    }
   }
   g.lag-=step
  }
  sync()
  if(r.over)done()
 }
 function eye(c){
  if(!active())return c
  const aspect=renderer.fbW/max(1,renderer.fbH),port=aspect<.94
  if(!running()){
   const distance=port?3.77:3.18
   const pane=!card.hidden&&!port,shift=pane?.27:0
   return {p:[g.center[0]+distance,g.center[1]-shift,port?2.34:2.036],a:PI+(pane?.145:0),pitch:port?-.432:aspect>1.95?-.517:-.477,near:.058,fov:port?59:aspect>1.95?49:51}
  }
  // 侧移一点，让选手与相邻跑道的个人记录分开。输入速度由 Walk.step 统一处理。
  return {p:[w.p[0]+.233,w.p[1]-(port?4.49:3.31),2.05+w.p[2]],a:PI/2,pitch:port?-.218:-.160,near:.09,fov:port?55:53}
 }
 function draw(c){
  if(!active()||!g.kit||!g.r)return
  if(running())g.kit.printTrack(g,c,cast)
  else g.kit.printPing(g,c)
 }
 function tap(side,dir=0){
  if(!playingNow())return
  if(running())g.r.pass(signal)
  else{
   const v=g.r.stroke(side,dir)
   if(v==='换边')show('换同桌来接',false,450)
   if(v==='还早')show('等球落台再点',false,425)
   if(v==='收到')show('接住了',true,180)
  }
  sync();wake()
 }
 function key(e){
  if(!active())return false
  const code=e.code
  if(e.metaKey||e.ctrlKey||e.altKey)return true
  if(code==='Tab'){
   const a=[...root.querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length)
   if(a.length){
    let i=a.indexOf(document.activeElement)
    a[(i+(e.shiftKey?-1:1)+a.length)%a.length].focus({preventScroll:true})
   }
   e.preventDefault();return true
  }
  if(code==='Escape'){e.preventDefault();leave();return true}
  if(code==='KeyP'&&!e.shiftKey){e.preventDefault();if(!e.repeat)g.phase==='pause'?resume():pause();return true}
  if(!playingNow())return true
  if(['KeyA','ArrowLeft','ArrowRight','KeyD'].includes(code)){
   e.preventDefault();g.direction=code==='KeyA'||code==='ArrowLeft'?-1:1
   if(!running())g.r.aim(g.direction)
   return true
  }
  if(['Space','Enter','KeyF','KeyJ'].includes(code)){
   if(code==='Enter'&&e.target?.tagName==='BUTTON')return true
   e.preventDefault()
   if(!e.repeat){
    if(!running()&&g.r.pair&&code!=='KeyF'&&code!=='KeyJ')show('甲按 F，乙按 J')
    else tap(code==='KeyJ'?1:0,g.direction)
    g.direction=0
   }
   return true
  }
  return true
 }
 // 场地空白处可点按，双人各用一侧。按钮也支持读屏器触发的合成 click。
 root.addEventListener('pointerdown',e=>{
  if(!playingNow()||!e.isPrimary||e.button!==0||e.target.closest('nav')||e.target.closest('#sCard41'))return
  const p=JLPhone.point(e),b=e.target.closest('button')
  const side=b?(b===right?1:0):p.x<JLPhone.size().w/2?0:1
  if(!running()&&!g.r.pair&&g.r.auto)return
  tap(side)
  if(!running()&&g.r.tap){
   drag={id:e.pointerId,x:p.x,tap:g.r.tap}
   try{root.setPointerCapture(e.pointerId)}catch{}
  }
  e.preventDefault()
 })
 const stroke=e=>{
  if(!drag||e.pointerId!==drag.id||!playingNow()||g.r.tap!==drag.tap)return
  const x=JLPhone.point(e).x-drag.x
  g.r.aim(x/clamp(JLPhone.size().w*.114,46,117))
 }
 root.addEventListener('pointermove',stroke)
 root.addEventListener('pointerup',e=>{stroke(e);drag=null})
 root.addEventListener('pointercancel',()=>{drag=null})
 left.onclick=e=>{if(e.detail===0)tap(0)}
 right.onclick=e=>{if(e.detail===0)tap(1)}
 el('Exit').onclick=()=>leave()
 el('Pause').onclick=pause
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('blur',pause)
 return {start,moving,protect,closing,key,eye,draw,frame,playing:playingNow,running,active}
})()
// 同游平面图与楼层图使用同一份轮廓。siteMap 已转为北向上，角色与建筑仍取世界坐标。
function schoolPlan41(canvas,db){
 const bmp=document.createElement('canvas')
 bmp.width=424;bmp.height=342
 const g=bmp.getContext('2d'),site=db.meta.siteMap
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const box=(x,y,w,h,r,color,edge)=>{
  g.beginPath()
  g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r)
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()
  g.fillStyle=color;g.fill()
  if(edge){g.lineWidth=1;g.strokeStyle=edge;g.stroke()}
 }
 const shape=(loops,mirror=false)=>{
  g.beginPath()
  for(const part of loops||[]){
   for(let i=0;i<part.length;i++){
    const [x,y]=part[i],px=Math.round(x*.5+212),py=Math.round((mirror?-y:y)*.5+171)
    if(!i)g.moveTo(px,py);else g.lineTo(px,py)
   }
   g.closePath()
  }
 }
 const lay=(loops,color,edge,width=1,mirror=false)=>{
  shape(loops,mirror)
  if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
  g.fillStyle=color;g.fill('evenodd')
 }
 rect(0,0,424,342,'#faf0d9')
 for(let i=0;i<424;i+=12)for(let j=0;j<342;j+=12)rect(i,j,1,1,'#d9c6a2')
 g.lineJoin='round'
 g.save();g.translate(0,4);lay(site.edge,'#b5b789','#b5b789',4);g.restore()
 lay(site.edge,'#b0d59b','#628f73',4)
 g.save();shape(site.edge);g.clip('evenodd')
 let spin=41
 function rand(){spin=(spin*16807)%2147483647;return spin/2147483647}
 for(let i=0;i<1530;i++){
  const x=Math.round(rand()*424),y=Math.round(rand()*342)
  const color=i%4?'#9dc78e':'#cfdf9e'
  rect(x,y,2,2,color);rect(x-1,y+1,4,1,color)
 }
 lay(site.drive,'#fff8e3','#b1be91',2)
 lay(site.square,'#edc49a','#d7b48b')
 lay(site.athletics,'#78bca5','#498875',2.4)
 lay(site.lawn,'#99cc84')
 lay(site.path,'#f3d9b2','#dcb795')
 lay(site.pool,'#fef4dc','#ceaa8b')
 lay(site.lakes,'#7fcadd','#4a99a6',3.6)
 g.save();shape(site.lakes);g.clip('evenodd')
 for(let i=0;i<166;i++){
  const x=Math.floor(rand()*150+234),y=Math.floor(rand()*121+98)
  rect(x,y,2+i%6,1,'#c1ecdf')
 }
 g.restore()
 // 手绘跑道叠在校图中的田径场上。只标游戏场地，不增设新的可达点。
 box(81,115,46,89,23,'#dc865c','#865349')
 box(84,118,40,83,20,'#d97658','#ffcb97')
 box(87,121,34,77,17,'#89b87b','#fff6cc')
 rect(88,134,32,53,'#a0c985')
 rect(88,160,32,1,'#f5efbd')
 g.restore()
 const areas=Object.values(db.buildings)
 const roof=(id)=>/^(R|B)$/.test(id)?'#83a9d5':/^T[1-3]$/.test(id)?'#ec9566':/^K/.test(id)?'#bd6062':id==='G'?'#d68058':'#e4ab75'
 for(const b of areas){
  for(const part of [b.p,...(b.parts||[])]){
   if(!part?.length)continue
   g.save();g.translate(1,3);lay([part],'#657860','#657860',2.5,true);g.restore()
   g.save();g.translate(0,1);lay([part],'#fff6c9','#8c6551',2.1,true);g.restore()
   g.save();g.translate(0,-2)
   lay([part],roof(b.id),'#674e42',1.8,true);g.clip('evenodd')
   g.fillStyle='#fff7cc61'
   for(let y=0;y<342;y+=6)g.fillRect(0,y,424,1)
   g.restore()
  }
 }
 // 页角为纸张装饰。N 指向世界的 +y。
 function cloud(x,y){
  for(const [a,b,w,h]of [[3,6,26,6],[7,3,6,5],[12,0,10,9],[22,4,4,3],[0,8,32,3]]){
   rect(x+a,y+b+2,w,h,'#deb1a0')
  }
  for(const [a,b,w,h]of [[3,6,26,6],[7,3,6,5],[12,0,10,9],[22,4,4,3],[0,8,32,3]]){
   rect(x+a,y+b,w,h,'#fffdf0')
  }
  rect(x+11,y+6,1,2,'#765365');rect(x+19,y+6,1,2,'#765365')
  rect(x+14,y+8,3,1,'#765365')
 }
 cloud(48,23);cloud(350,275);cloud(312,297)
 for(let i=0;i<21;i++){
  const x=219+(i*37)%169,y=Math.round(353-(x-150)*.39+(i*17)%39)
  rect(x-2,y,5,2,i%2?'#d8b98b':'#edab8a');rect(x,y-2,1,6,'#b6ac80')
 }
 const ink='#4d4b53'
 rect(28,40,2,14,ink)
 for(let i=0;i<11;i++){const d=Math.floor(i*.58);rect(29-d,30+i,d+1,1,ink);rect(30,30+i,d,1,'#d27463')}
 rect(22,52,14,2,ink)
 rect(352,320,51,2,ink);rect(352,317,2,5,ink);rect(401,317,2,5,ink)
 const c=canvas.getContext('2d')
 c.imageSmoothingEnabled=false;c.drawImage(bmp,0,0,848,684)
 c.save();c.scale(2,2);c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
 for(const [x,y,label,shade,size] of [
  [29,20,'N',ink,16],[377,308,'100 米',ink,14],[105,159,'操场','#294d49',16],
  [171,85,'教学楼','#6f453f',15],[248,107,'综合楼','#703f3e',15],
  [173,206,'食堂','#774a41',15],[319,169,'学子湖','#1c5a75',16],
  [365,135,'东门','#664655',15],[303,26,'魁星楼','#713c45',14]
 ]){
  c.font='bold '+size+'px system-ui,sans-serif'
  c.lineWidth=4;c.strokeStyle='#fff8e6';c.strokeText(label,x,y)
  c.fillStyle=shade;c.fillText(label,x,y)
 }
 c.restore()
}
// 仅使用房间的三款通用形象。小图从固定格子画出，不读取本机照片或角色卡。
function classFace41(canvas,model){
 canvas.width=17;canvas.height=15
 const g=canvas.getContext('2d'),kid=model===6
 const colors={'#':'#392f47',o:'#faf2d6',g:model===5?'#ffd76d':'#b3e699',h:'#526195',a:'#987051',e:'#ef9a95',b:'#94b6eb',u:'#f2bc5f',s:model===5?'#ed984d':'#659d77',p:'#fdd2a6'}
 const rows=kid?[
  '####','##aaaa##','##aaaaaaaa#','#aaauaaaaaa#','#aaaa#aa#aa##','#aa##ppp#aaa#',
  '#a#pppppp##a#','#pppp#ppp#pppp#','#p#pp#ppp#pp#p#','##eepppppee##',
  '#ppp###ppp#','##ppppp##','#b#ooo#b#'
 ]:[
  '###     ###','#ggg#   #ggg#','#go#og###go#og#','#go#ogggggo#og#',
  '#ggggggggggggg#','#ggeeggggggeeg#','#ggeeggggggeeg#','#gggg#ggg#gggg#',
  '#gggoo###ooogg#','#ggooooooooogg#','#sooooooooos#','#sooooooos#','#########'
 ]
 rows.push(...(model===5?['#ggooooogg#','#ggooooogg#']:['#hbb#o#bbh#','#hboohhoobh#']))
 for(let y=0;y<rows.length;y++){
  const row=rows[y],a=Math.floor((17-row.length)/2)
  for(let x=0;x<row.length;x++){
   const v=colors[row[x]]
   if(v){g.fillStyle=v;g.fillRect(x+a,y,1,1)}
  }
 }
}


// 印章只看房间已有的站位和挥手计数。收齐由房间服务确认，客户端仅显示进度。
// 两人即使不走集章按钮，也共享场景里同一排座位。用最近一次有效坐姿判断，
// 不把站在椅子后面的人当作占座，不预定、不阻止其他人自由移动。
function bench41(room){
 const back=[4782,4784,4795,4796,4807,4808,4820,4821]
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 let placed=-1,expires=0
 function occupied(i,older=false){
  const a=db.actions[i]
  if(!room.online||!a||a.type!=='seat')return false
  const now=performance.now()
  return room.peers.some(v=>(!older||v.birth<room.birth)&&v.state[4]===3&&now-v.stamp+v.age<2700&&dist(a.p,v.state)<.42)
 }
 function alternative(id,radius){
  if(!back.includes(id)||!occupied(id))return id
  const src=db.actions[id],choices=back.filter(i=>i!==id)
  // 两张相邻椅子只差 66 厘米。优先选能看清两人轮廓的邻桌，拥挤时才挨着坐。
  const score=i=>{const d=dist(db.actions[i].p,src.p);return d+(d<1.04?1.16:0)}
  choices.sort((i,j)=>score(i)-score(j))
  for(const i of choices){
   const a=db.actions[i]
   if(a?.type!=='seat'||a.r!==src.r||!a.foot||dist(a.p,src.p)>radius||occupied(i))continue
   const p=w.free(a.foot,.26)
   if(p&&w.room(p)?.id===src.r)return i
  }
  return -1
 }
 room.chooseSeat41=(id,radius=Infinity)=>{
  const result=alternative(id,radius)
  placed=back.includes(result)?result:-1
  expires=performance.now()+3200
  return result
 }
 room.occupied41=occupied
 // 同一帧有人点中同一张椅子时，入校较晚的一端只在刚选座的短窗里让座。
 // 不接收对方的座位编号、目的地或移动指令。只用几何相邻的八张已核座椅。
 room.settle41=()=>{
  if(placed<0||w.pose!==placed||!room.public41||performance.now()>expires||placing||!occupied(placed,true))return
  const next=alternative(placed,1.32)
  if(next<0)return
  const p=w.free(db.actions[next].foot,.26),yaw=w.a,tilt=w.pitch
  if(!p||w.room(p)?.id!=='T1-3-10'||!w.seat(next))return
  if(w.rest)w.rest.p=p.slice()
  w.a=yaw;w.pitch=tilt;w.eyeZ=w.snap+w.p[2]
  placed=next
  if(typeof updateUI==='function')updateUI()
  if(!panel)tell('两个人同时坐下了，你坐在了旁边。',1780)
  wake()
 }
}
function ridePost41(room,el,tag,signal,locked){
 bench41(room)
 const names={1:'东门',2:'学子湖岸',4:'综合楼东阶',8:'最后一排'}
 const stops=[1,2,4,8]
 function spot(p){
  const [x,y,z]=p
  if(p[4]>3)return 0
  if(z>=-.2&&z<=.7){
   if(Math.hypot(x-313.67,y-127.88)<=10)return 1
   if(Math.hypot(x-247.426,y-53.168)<=8)return 2
  }
  if(x>=93&&x<=109&&y>=120&&y<=132&&z>=0&&z<=4.5)return 4
  if(x>=55.2&&x<=58.7&&y>=30.2&&y<=38.48&&z>=7.95&&z<=8.5)return 8
  return 0
 }
 function site(){return !room.online||locked()||w.hop||shoal?.swimming?0:spot(w.p)}
 function near(peer,k){
  const a=peer.state,b=w.p
  return peer.age<2600&&spot(a)===k&&Math.abs(a[2]-b[2])<=1.6&&Math.hypot(a[0]-b[0],a[1]-b[1])<=7
 }
 function error(text){room.mapNotice41?.(text)}
 async function arrive(k){
  if(!room.active||!room.online||placing||panel!==(room.public41?'common41':tag)||!stops.includes(k))return
  const n=(room.self-1)%4
  try{
   let p,angle,seat=-1,pitch=-.095
   // 先取本机固定的候选点，四个位置彼此错开。座椅也是本地清单里的四张原座。
   if(k===8){
    const options=[4784,4795,4807,4820,4782,4796,4808,4821]
    for(let j=0;j<options.length;j++){
     const i=options[((room.self-1)+j)%options.length],a=db.actions[i]
     if(a?.type!=='seat'||a.r!=='T1-3-10'||spot(a.p)!==k||!a.foot)continue
     if(room.occupied41(i))continue
     const q=w.free(a.foot,.26)
     if(!q||w.room(q)?.id!=='T1-3-10')continue
     seat=i;p=q;angle=n%2?-.5*Math.PI:.5*Math.PI;pitch=-.047
     break
    }
   }else{
    const origin=k===1?[312.18,127.88,.025]:k===2?[247.426,53.168,.025]:[107.75,126,.025]
    const yaw=k===2?-2.519:Math.PI,forward=k===4?.68:1.46
    const seatDir=n<2?.95:-1.11
    const dx=n%2?forward:-forward
    const x=origin[0]+dx*Math.cos(yaw)+seatDir*Math.sin(yaw)
    const y=origin[1]+dx*Math.sin(yaw)-seatDir*Math.cos(yaw)
    p=w.free([x,y,origin[2]],.71)
    if(p&&spot(p)===k)angle=yaw+(dx>0?Math.PI:0)
    else p=null
   }
   if(p&&room.public41&&seat===-1){
    const clear=v=>room.peers.every(o=>o.state[4]===4||Math.hypot(...v.map((d,i)=>d-o.state[i]))>1.17)
    if(!clear(p)){
     const anchor=p;p=null
     for(let j=1;j<=45;j++){
      const radius=.87*Math.sqrt(j+1),a=j*2.399
      const q=w.free([anchor[0]+radius*Math.cos(a),anchor[1]+radius*Math.sin(a),anchor[2]],.42)
      if(!q||!clear(q)||spot(q)!==k||Math.abs(q[2]-anchor[2])>.64)continue
      p=q;angle=Math.atan2(anchor[1]-q[1],anchor[0]-q[0]);break
     }
    }
   }
   if(!p)return error(room.public41?(k===8?'后排的座位已经有人了。可点「去附近」找到同学。':'周围已经站满了同学。可点「去附近」试试。'):'这里暂时不好落脚，可以在房间里点「去附近」。')
   haltStride();endGlance(true)
   await goto(p,angle,pitch,false,true,seat)
   if(!placing&&!panel)tell(names[k]+'　·　'+(room.stamps&k?'已经盖过这一枚':flags.touch?'点同游，互相挥手':'两个人都按 X 挥手'),2550)
  }catch{tell('这处还没准备好，稍后再试。')}
 }
 function received(mask,hello,fresh){
  const earned=mask&~room.stamps
  room.stamps=mask
  if(fresh)return false
  if(earned){
   const hint=mask===15?(room.public41?'四枚全齐！按 9 看你的同校纪念册':'四枚印章都齐了　·　打开同游纪念册'):'盖好一枚　·　'+names[stops.find(k=>k&earned)]+'纪念章'
   if(panel==='common41')room.mapNotice41?.(hint)
   else if(!locked()&&panel!==tag)tell(hint,2900)
   return true
  }
  const k=site()
  if(!hello||!k||(k&mask)||!near(hello,k))return false

  const hint=hello.id+' 号在'+names[k]+'挥手　·　'+(flags.touch?'点挥手回应':'按 X 一起盖章')
  if(panel==='common41')room.mapNotice41?.(hint)
  else if(panel!==tag)tell(hint,3550)
  return true
 }
 return {received,spot,arrive,site,reset(){room.stamps=0}}
}



// 同校集章插画。300×190 的色格按整数放大；小字在最终分辨率落笔。
function afterschool41(canvas,form=5){
 canvas.width=600;canvas.height=380
 const g=canvas.getContext('2d')
 const ink='#4c364f',milk='#fff8da',peach='#ffe6b4'
 const {round:R,floor:F,sqrt}=Math
 function box(x,y,w,h,c){
  g.fillStyle=c;g.fillRect(2*R(x),2*R(y),2*R(w),2*R(h))
 }
 function line(x,y,u,v,c,w=1){
  const n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)
 }
 function plate(x,y,w,h,c){
  box(x+2,y,w-4,h,c);box(x+1,y+1,w-2,h-2,c);box(x,y+2,w,h-4,c)
 }
 function oval(x,y,w,h,c){
  for(let i=-h;i<=h;i++){
   const span=R(w*sqrt(1-i*i/(h+.35)**2))
   box(x-span,y+i,2*span+1,1,c)
  }
 }
 function label(t,x,y,size,color){
  g.font='bold '+size+'px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(t,2*x,2*y)
 }
 function pixels(x,y,art,pal,k=1){
  for(let j=0;j<art.length;j++){
   const row=art[j]
   for(let i=0;i<row.length;i++){
    const tone=pal[row[i]]
    if(tone)box(x+i*k,y+j*k,k,k,tone)
   }
  }
 }
 function star(x,y,c=milk){
  box(x-2,y,5,1,c);box(x,y-3,1,7,c);box(x-1,y-1,3,3,c)
 }
 function heart(x,y,c){
  pixels(x-3,y-2,['.aa.aa.','aaaaaaa','aaaaaaa','.aaaaa.','..aaa..','...a...'],{a:c})
 }
 // 落日、校舍和湖岸是组合插画，不作实际建筑方位图。
 box(0,0,300,190,'#ffebbd')
 for(const [y,d,c] of [
  [5,12,'#a293c6'],[17,11,'#be9ac6'],[28,9,'#d89bb9'],[37,11,'#ed9faa'],
  [48,10,'#ffada0'],[58,12,'#ffbd98'],[70,12,'#ffd298'],[82,18,'#ffe6a8']
 ])box(5,y,290,d,c)
 function cloud(x,y,w,pale){
  const low=pale?'#ffd49f':'#efadac',light=pale?'#fff0bd':'#ffd5b0'
  const h=R(w*.076)
  box(x,y,w,2,low);box(x+w*.16,y-2,w*.75,3,low)
  oval(x+R(w*.42),y-3,R(w*.16),h,low)
  oval(x+R(w*.63),y-3,R(w*.11),R(h*.61),low)
  box(x+4,y+2,w-9,1,light);box(x+w-2,y+2,6,1,light)
  box(x+w*.35,y-h-3,w*.14,1,light)
 }
 cloud(23,49,69,false);cloud(213,36,62,false)
 cloud(82,62,67,true);cloud(193,65,71,true)
 oval(195,81,22,22,'#ffda94');oval(195,81,18,18,'#ffefaf');oval(195,81,15,15,'#fff9cf')
 box(166,75,27,1,'#ffdca0');box(202,82,25,2,'#ffe4a3')
 box(176,87,36,1,'#ffe198')
 for(const [x,y]of [[149,62],[156,58],[166,64]]){
  line(x-3,y-1,x,y+1,'#995879');line(x,y+1,x+3,y-1,'#995879')
 }
 for(let i=0;i<13;i++){
  const x=6+23*i,y=85-(i*17%11)
  oval(x,y+7,21,7,'#d38d8f')
  oval(x+8,y+9,15,6,'#bf808d')
 }
 // 五层南窗，中央蓝玻璃折返平台。
 function school(x,y){
  box(x,y,86,32,'#955975')
  box(x+1,y+1,84,30,'#ffca91')
  box(x+1,y+2,84,1,'#d98b6b')
  for(let j=0;j<5;j++)for(let i=0;i<14;i++){
   const u=x+2+i*6,v=y+3+j*6
   const shine=(i+2*j)%5===1
   box(u,v,4,4,'#995e67')
   box(u,v,4,3,shine?'#fff5ac':'#836e90')
   box(u+1,v,1,3,shine?'#ffcd79':'#b496ad')
   box(u,v+4,5,1,'#fff1b6')
  }
  box(x-1,y-1,88,2,'#99576d');box(x-1,y-2,88,1,milk)
  box(x+37,y-5,13,36,'#925871')
  box(x+38,y-4,11,34,'#ffe6ad')
  for(let i=0;i<5;i++){
   box(x+39,y-2+i*6,9,5,'#6c6488')
   box(x+39,y-1+i*6,9,2,'#8cb1bb')
  }
  for(let i=0;i<4;i++)box(x+39+i*3,y-2,1,32,peach)
  box(x+36,y-5,15,2,'#c87563');box(x+36,y-6,15,1,'#fff1b4')
 }
 school(57,69)
 function shrub(x,y,h,a,b,c){
  oval(x,y,h,R(h*.65),a);oval(x-2,y-2,h-2,R(h*.58),b)
  oval(x-3,y-R(h*.38),R(h*.5),R(h*.32),c)
  box(x-2,y-R(h*.55),3,1,peach)
  box(x+3,y-1,2,1,c)
 }
 for(let i=0;i<34;i++){
  const h=6+(i*11%7)
  shrub(6+i*9,97,h,'#695472','#86708a','#cb8b84')
 }
 box(5,98,290,2,'#7f6475');box(5,100,290,1,'#ffdd91')
 for(const [y,h,c] of [[101,4,'#eba694'],[105,7,'#d4a1ac'],[112,10,'#ab98b1'],[122,16,'#799eb1']])
  box(5,y,290,h,c)
 let seed=41
 const random=n=>{seed=seed*16807%2147483647;return F(seed*n/2147483647)}
 for(let i=0;i<174;i++){
  const x=14+random(258),y=101+random(36)
  box(x,y,2+random(10),1,y<111?'#ffcdab':i%2?'#f6c1bd':'#afc1c9')
 }
 for(let j=0;j<31;j++){
  const w=3+random(12)+R(j*.47)
  box(195+random(13)-6-w*.5,101+j,w,1,j%3?'#ffecab':'#ffd391')
 }
 function duck(x,y,small){
  const art=small?['..aa..','oaaaa.','.aiaao','..ooo.']:['.aaa.....','.aia.....','oaaaw..wa','.wawwwww.','..waaaa..','...oooo..']
  pixels(x,y,art,{a:'#ffe08d',w:milk,i:ink,o:'#d67053'})
  box(x-2,y+art.length,art[0].length+3,1,'#fae2bf')
  box(x+1,y+art.length+2,4,1,'#dbc6c9')
 }
 duck(73,111,false);duck(84,115,true)
 box(5,135,290,49,'#efa26d')
 box(5,135,290,3,'#8f5e66');box(5,138,290,2,'#ffdb90')
 for(let j=0;j<5;j++){
  const y=140+j*9
  box(6,y,288,1,'#cf7961')
  for(let i=0;i<9;i++){
   const x=15+36*i+(j%2)*18
   box(x,y,1,9,'#d58261');box(x+1,y+1,19,1,'#ffcb80')
  }
 }
 // 两端枝叶框景，花丛给四角的邮票留出浅色轮廓。
 for(const side of [-1,1]){
  for(let j=0;j<6;j++){
   const x=150+side*(88+j*9)
   box(x-1,83+j%3*5,3,54,'#775466')
   shrub(x,81+j%3*5,13+j%2*3,'#72536b','#af5f67','#ed9866')
   shrub(x+side*3,99+j%2*8,9,'#4d566b','#707867','#b6945a')
  }
  for(let j=0;j<10;j++){
   const x=150+side*(67+j*9),y=184-Math.min(8,j)*4
   shrub(x,y,15,'#4d485f','#567566','#a0a755')
   for(let k=0;k<5;k++){
    const u=x+random(17)-8,d=y-random(11)-3
    box(u,d-1,1,3,k%2?milk:'#ff9d7a');box(u-1,d,3,1,k%2?milk:'#ff9d7a');box(u,d,1,1,'#ffcc53')
   }
  }
 }
 // 五字招牌逐格写笔画，先铺浅色外沿，再着墨。
 const title=[
  [[4,0,5,2],[0,5,9,5],[4,6,3,13,0,18],[4,9,8,9,7,18,5,18],
    [13,0,12,4,10,8],[12,5,19,5],[17,6,16,10,14,14,10,18],[12,8,13,12,16,16,19,18]],
  [[3,1,5,4],[8,0,10,3],[16,0,13,4],[1,8,1,5,18,5,18,8],[5,9,14,9,10,12,10,18,7,18],[1,13,18,13]],
  [[0,10,19,10]],
  [[5,0,5,7],[1,3,8,3],[0,7,9,7],[5,8,5,15],[6,11,9,11],[2,11,2,14,0,18],
    [2,14,5,16,10,18,19,18],[11,2,18,2,18,8,11,8,11,14,18,14,19,11]],
  [[9,0,9,8],[3,4,16,4],[0,8,19,8],[9,8,9,16],[9,12,16,12],[5,11,3,16,0,18],[4,13,7,16,12,18,19,18]]
 ]
 for(const [d,dy,c] of [[2,2,'#c46870'],[2,0,milk],[0,0,'#663750']]){
  title.forEach((parts,i)=>{
   for(const path of parts)for(let j=2;j<path.length;j+=2){
    const x=84+i*28-d,y=30+dy-d
    line(x+path[j-2],y+path[j-1],x+path[j],y+path[j+1],c,2+2*d)
   }
  })
 }
 plate(98,10,104,14,'#7f4868');plate(99,10,102,12,'#934f72')
 label('吉林一中 · 同校纪念',150,16,18,milk)
 for(const x of [91,209])heart(x,16,'#ffe398')
 for(const [x,y]of [[68,27],[74,41],[230,22],[222,49],[96,117],[212,108],[198,125]])star(x,y)
 // 一起挥手的小同学。内部用 2×2 逻辑格，手掌与脸部高光再补一格。
 const frog=[
  '...####.....####...',
  '..#lyyl#####lyyl#..',
  '..#lyygggggggyyl#..',
  '..#ggggggggggggg#..',
  '.#ggggggggggggggg#.',
  '.#ggggggggggggggg#.',
  '#ggggggggggggggggg#',
  '#ggggggggggggggggg#',
  '#ggggggggggggggggg#',
  '#grrrgggggggggrrrg#',
  '#dpppggigggiggpppd#',
  '.#dggccciiicccggd#.',
  '..#ddcccccccccdd#..',
  '...##dcccccccd##...',
  '.....#########.....'
 ]
 const pupil=[
  '........###........',
  '.....###aaa###.....',
  '....#aabbbaaaa#....',
  '...#aabaaaabaab#...',
  '..#baaaaabaaaaab#..',
  '..#aaabbaaaabaabb#.',
  '.#baaabbsbaabaaaab#',
  '.#bbabssspbbbabbab#',
  '.#bbspssssssbssbbb#',
  '.#pssssssssssssspb#',
  '.#pssssssssssssssp#',
  '.#srrrssisssissrrs#',
  '..#ppssssiiissspp#.',
  '...##pssssssssp##..',
  '.....##pppppp##....',
  '.......######......'
 ]
 function kid(x,id,side){
  const human=id===6,gold=id===5
  const pal={'#':ink,i:'#492b40',s:'#ffdcaf',p:'#ffb38a',a:'#995044',b:'#6c3942',
   r:'#f68575',c:'#fff5cd',l:'#fff7b7',y:'#fffbe8',g:gold?'#ffda61':'#bde794',d:gold?'#eca14e':'#6bab78',
   j:'#526298',u:'#87b2e4',v:'#c9e8f4',w:milk}
  const hand=human?pal.s:pal.g
  oval(x,157,22,4,'#c77558');oval(x,156,14,3,'#ad6558')
  for(const m of [-1,1]){
   const u=x+6*m
   box(u-4,144,8,12,ink);box(u-2,145,4,8,gold?pal.d:pal.j)
   plate(u-6,151,12,7,ink);box(u-4,152,8,3,gold?pal.g:milk)
   box(u-3,152,4,1,'#fffef7')
  }
  // 手拉手，对外挥手。
  for(const m of [-1,1]){
   const reach=m===side?-10:4,soft=gold?pal.g:pal.u
   line(x+10*m-4,136,x+21*m-4,136+reach,ink,8)
   line(x+10*m-2,138,x+21*m-2,138+reach,soft,4)
   const u=x+side*(m===side?23:-22),d=139+reach
   plate(u-5,d-5,11,11,ink);plate(u-3,d-3,7,7,hand)
   box(u-1,d-3,3,1,milk)
  }
  pixels(x-12,131,gold?[
   '..########..','.#ggccccgg#.','#ggccccccgg#','#gcccwwcccg#','#gccccccccg#',
   '#dccccccccd#','.#dccccccd#.','..########..'
  ]:[
   '.##########.','#ujjvwwvjju#','#uujjwwjjuu#','#uvuujjuuvu#','#uuuujjuuyu#',
   '#uuuujjuuuu#','#jjuujjuujj#','.##########.'
  ],pal,2)
  pixels(x-19,human?103:105,human?pupil:frog,pal,2)
  for(const m of [-1,1]){
   const u=x+(human?1:0)+m*(human?8:11),y=human?121:109
   if(side===1&&m===1){
    line(u-3,y+4,u,y+1,ink,2);line(u,y+1,u+2,y+4,ink,2)
   }else{
    plate(u-2,y,5,7,ink);box(u-1,y+1,2,2,'#fffdf0')
   }
  }
  if(human){box(x-7,108,5,2,'#cb7850');box(x-11,110,3,2,'#cb7850')}
  else{box(x-5,111,3,1,pal.l);box(x+3,111,3,1,pal.l)}
  const a=x+side*26
  line(a,119,a+3*side,115,milk,2);line(a+4*side,123,a+8*side,121,milk,2)
 }
 const main=form===4||form===6?form:5
 kid(126,main,-1);kid(174,main===5?4:5,1)
 heart(150,106,'#ac4957');heart(150,105,'#ff9083')
 plate(92,163,116,15,'#a95958');plate(92,162,116,14,milk)
 label('谢谢你陪我回来',150,169,20,'#7d4250')
 for(const x of [105,195])heart(x,169,'#d66762')
 // 每枚小邮票带齿孔和双色套印。站名与在线纪念册一致。
 function stamp(x,y,i){
  const [name,dye,wash]=[
   ['东门','#ad4f4d','#ffdbac'],['学子湖','#21706f','#c3ead6'],
   ['综合楼东阶','#425c8c','#d3def3'],['最后一排','#8d4a6f','#f7d3cf']
  ][i]
  const a=x-23,b=y-25
  plate(a,b+3,46,50,'#77335255')
  plate(a,b,46,50,milk)
  for(let j=0;j<7;j++)for(const m of [-1,1]){
   box(a+3+j*6,m<0?b-1:b+49,4,2,milk)
   box(m<0?a-1:a+45,b+5+j*6,2,4,milk)
  }
  box(a+2,b+2,42,46,dye);box(a+3,b+3,40,44,milk)
  box(a+4,b+4,38,29,wash)
  const h=y-8
  if(i===0){
   // 东门：题字墙、校碑与收在两侧的伸缩门。
   box(x-19,h+6,38,6,'#dfa475')
   box(x-17,h-7,11,14,dye);box(x-16,h-6,9,12,'#fff0ca')
   for(let j=0;j<3;j++)box(x-15,h-3+3*j,7,1,'#e9ad81')
   box(x+7,h-10,7,18,dye);box(x+8,h-9,5,15,'#547896')
   oval(x+10,h-7,1,1,milk)
   for(let j=0;j<4;j++)box(x+10,h-4+2*j,1,1,milk)
   for(const m of [-1,1]){
    const u=x+5*m
    box(u-1,h+1,3,6,dye);box(u,h+2,1,3,milk)
   }
   box(x-3,h+8,7,1,milk);box(x-13,h+9,5,1,milk)
   star(x,h-6)
  }else if(i===1){
   oval(x-8,h-5,5,5,'#fff6ae')
   for(let j=-2;j<=2;j++)oval(x+j*7,h,5,2,j%2?'#91c588':'#60a887')
   box(x-19,h+1,38,11,'#5eacb0')
   for(let j=0;j<8;j++)box(x-17+j*4,h+3+j*7%9,4,1,'#a6e7d6')
   pixels(x-6,h-5,['...aaa.....','..awwwa....','..wiwwa....','oowwwaa...a','..awwwwawwa','..awwwwwwa.','...ayyyya..'],{a:dye,w:milk,i:ink,o:'#ed8152',y:'#e5c069'})
   box(x-8,h+3,16,1,milk)
   star(x+11,h-7)
  }else if(i===2){
   box(x-17,h-10,34,15,dye);box(x-16,h-9,32,13,'#779ec7')
   for(let j=-2;j<=2;j++){
    const u=x+j*6
    box(u-2,h-9,4,12,'#4f789c')
    box(u-2,h-7,4,2,'#9dc9d8')
    box(u-2,h-3,4,1,milk)
    box(u+2,h-9,1,12,'#f8b652')
   }
   box(x-18,h-11,36,1,'#fffde1')
   box(x-5,h-2,10,6,'#293f66');box(x,h-1,1,4,milk)
   for(let j=0;j<4;j++){
    box(x-7-j*2,h+3+j*2,14+j*4,2,dye)
    box(x-6-j*2,h+3+j*2,12+j*4,1,milk)
   }
  }else{
   box(x-16,h-10,32,14,dye);box(x-15,h-9,30,12,'#8eb9d5')
   box(x-14,h-5,8,2,milk);box(x+4,h-7,6,1,milk)
   for(const k of [-10,0,10])box(x+k,h-9,1,12,milk)
   box(x-15,h-2,30,1,milk)
   for(const m of [-1,1])box(x+(m<0?-15:11),h-9,4,13,'#686b9b')
   box(x-13,h+7,2,5,dye);box(x+11,h+7,2,5,dye)
   box(x-16,h+4,32,4,dye);box(x-15,h+4,30,2,'#efa964')
   box(x-6,h+2,13,4,milk);box(x,h+2,1,4,'#c07b71')
   box(x-4,h+3,3,1,'#e4ac8a');box(x+2,h+4,3,1,'#e4ac8a')
  }
  box(a+4,b+33,38,1,dye)
  label(name,x,y+15,name.length>4?14:16,dye)
 }
 stamp(36,37,0);stamp(264,37,1);stamp(36,153,2);stamp(264,153,3)
 // 双色纸边压住景物外沿。
 box(0,0,300,5,milk);box(0,185,300,5,milk)
 box(0,0,5,190,milk);box(295,0,5,190,milk)
 for(const [p,c]of [[0,ink],[1,'#ffdc98'],[2,milk],[5,'#a96167'],[6,'#ffdcaf']]){
  box(p,p,300-2*p,1,c);box(p,189-p,300-2*p,1,c)
  box(p,p,1,190-2*p,c);box(299-p,p,1,190-2*p,c)
 }
 for(let x=6;x<294;x+=8)for(const y of [3,185])box(x,y,4,2,x%16===6?'#df7772':'#72a7a4')
 for(let y=7;y<180;y+=8)for(const x of [3,295])box(x,y,2,4,y%16===7?'#72a7a4':'#df7772')
}

// 只在玩家点「指方向」后取当前可见快照。不改变位置、镜头、同学动作或收发频率。
function bearing41(room,api){
 const button=$('vOpen41'),badge=$('vBadge41'),flat=!!$('yard')&&!!$('guide41')
 const title=()=>{button.title='在线校园　9　'+badge.textContent;button.setAttribute('aria-label','在线校园，'+badge.textContent+'，按 9 展开')}
 let selected=null,timer=0,tape,arrow,value,prior=0,visible=false
 function display(){
  if(tape)return
  tape=document.createElement('span')
  tape.className='vPointer41'
  arrow=document.createElement('i');arrow.setAttribute('aria-hidden','true')
  value=document.createElement('span');tape.append(arrow,value);button.append(tape)
 }
 function off(){
  clearTimeout(timer);timer=0
  if(selected&&room.aim41?.id===selected.id&&room.aim41.birth===selected.birth)room.aim41=null
  selected=null
  if(!visible)return
  visible=false
  button.removeAttribute('data-bearing')
  if(tape){value.textContent='';arrow.style.transform=''}
  if(room.public41)title()
  wake()
 }
 function same(v){return !!selected&&v?.id===selected.id&&v.birth===selected.birth}
 function tick(){
  clearTimeout(timer);timer=0
  if(!selected)return
  const v=room.online&&room.public41&&(room.people50??room.peers).find(same)
  if(!v||v.state[4]===4||v.age+performance.now()-v.stamp>=2700||document.hidden){
   const left=!!v
   off()
   if(!left&&room.online&&!document.hidden&&!panel)tell('同学已离开，方向提示已收起。',2050)
   return
  }
  if(!visible){
   display();visible=true;button.setAttribute('data-bearing','')
  }
  const dx=v.state[0]-w.p[0],dy=v.state[1]-w.p[1],dz=v.state[2]-w.p[2],dist=Math.hypot(dx,dy)
  const vertical=dist<3.8&&Math.abs(dz)>2.15,near=dist<1.5&&!vertical
  // 俯视上北下南，三维以角色当前朝向为准。角度只走最短弧，不随 0/360° 回卷。
  const rad=flat?Math.atan2(dx,dy):w.a-Math.atan2(dy,dx)
  const target=vertical?(dz>0?0:180):Math.round(rad*180/Math.PI)
  const diff=((target-prior+180)%360+360)%360-180
  if(Math.abs(diff)>=1||!arrow.style.transform){
   prior+=diff;arrow.style.transform='rotate('+prior+'deg)'
  }
  const distText=vertical?(dz>0?'楼上':'楼下'):near?'身边':Math.max(1,Math.round(dist))+'m'
  const next=v.id+'号 · '+distText
  if(value.textContent!==next)value.textContent=next
  arrow.toggleAttribute('data-close-by',near)
  const note='指向 '+v.id+' 号同学，'+(vertical||near?distText:'直线约 '+Math.round(dist)+' 米')+'。按 9 可取消'
  if(button.title!==note){button.title=note;button.setAttribute('aria-label',note)}
  // 人物站定后也能转头看方向。不依赖额外渲染循环。
  timer=setTimeout(tick,flat?150:90)
 }
 function on(v){
  if(!room.online||!room.public41||!v||v.id===room.self||v.state[4]===4||v.age+performance.now()-v.stamp>=2700)return
  selected={id:v.id,birth:v.birth};room.aim41={...selected,until:Infinity}
  api.close();tick()
  if(selected)tell((flat?'按地图朝向':'跟着箭头转身')+'找 '+v.id+' 号，显示直线距离。按 9 可取消。',2600)
 }
 return {on,off,tick,same,get current(){return selected}}
}

// 只读取当前在线校园的快照。面板由两种视角的宿主显示、刷新及收起。
function onlineMap41(room,api){
 const el=k=>$('common'+k+'41'),panel=el(''),paper=el('Paper'),pins=el('Pins'),roster=el('Roster')
 const trail=el('Trail'),ctx=trail.getContext('2d'),slots=new Map()
 const buttons=Array.from(el('Looks').children),messages=[]
 const stopList=[],album=el('Album'),page=el('Page')
 const compass=bearing41(room,api),pointer=el('Point')
 pointer.onclick=()=>{
  const person=(room.people50??room.peers).find(match)
  if(compass.same(person)){compass.off();notice('已取消方向提示。');paint();return}
  if(person&&fresh(person)&&api.mayRest?.()!==false)compass.on(person)
  else notice('等同学重新出现，再选方向。')
 }
 const picture=el('Picture'),canvas=el('Card'),gift=el('Gift')
 const showPicture=on=>{
  on=!!(on&&room.stamps===15)
  page.toggleAttribute('data-card',on);picture.hidden=!on
  gift.setAttribute('aria-expanded',String(on))
  if(on){
   afterschool41(canvas,api.model())
   text('CardNote','只在这台设备上生成，图片里没有编号和姓名。')
   el('Back').focus({preventScroll:true});panel.scrollTop=0
  }else canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height)
 }
 gift.onclick=()=>showPicture(true)
 el('Back').onclick=()=>{showPicture(false);gift.focus({preventScroll:true});panel.scrollTop=0}
 el('Save').onclick=()=>{
  if(picture.hidden||room.stamps!==15)return
  try{
   const link=document.createElement('a')
   link.href=canvas.toDataURL('image/png')
   link.download='回到吉林一中-放学一起走.png'
   link.hidden=true;picture.append(link);link.click();link.remove()
   text('CardNote','图片已交给浏览器保存。如果没有下载，可以截图留念。')
  }catch{ text('CardNote','这里不支持直接下载，可以截图留念。') }
 }
 const drawMode=on=>{
  if(!picture.hidden)showPicture(false)
  panel.toggleAttribute('data-album',on)
  page.hidden=!on;album.setAttribute('aria-expanded',String(on));panel.scrollTop=0
  el('Note').hidden=true;cache=''
 }
 for(const src of $('vSites41').querySelectorAll('button')){
  const b=src.cloneNode(true),k=+src.dataset.site
  b.type='button';b.removeAttribute('data-site');b.dataset.stamp=k
  b.onclick=()=>api.stamps.arrive(k)
  stopList.push({b,k,label:b.querySelector('small')});el('Stops').append(b)
 }
 el('Sign').onclick=()=>api.wave()
 album.onclick=()=>{drawMode(page.hidden);paint()}
 function updateAlbum(online){
  const mask=room.stamps||0,here=api.stamps.site()
  const n=stopList.filter(s=>s.k&mask).length
  write(album,!page.hidden?'找同学':'集章 '+n+'/4')
  if(page.hidden)return
  gift.hidden=n!==4
  if(n<4&&!picture.hidden)showPicture(false)
  text('Day',n===4?'四枚全齐　·　放学一起走':'同校纪念册　'+n+' / 4')
  let company=0
  for(const {b,k,label}of stopList){
   const peers=(room.people50??room.peers).filter(v=>fresh(v)&&api.stamps.spot(v.state)===k)
   const near=k===here&&peers.some(v=>Math.abs(v.state[2]-w.p[2])<=1.6&&Math.hypot(v.state[0]-w.p[0],v.state[1]-w.p[1])<=7)
   if(near)company++
   b.disabled=!online;b.toggleAttribute('data-here',here===k);b.toggleAttribute('data-signed',!!(k&mask))
   write(label,(k&mask?'已盖章':k===here?'在这里':'去这里')+(peers.length?' · '+peers.length+' 位同学':''))
  }
  el('Sign').disabled=!online||!here||!company
  text('Tip',!online?room.online?'暂离中，回到地面后继续。':'重新连接后可以继续。':!here?'先挑一站。':company?'现在挥手，等身边的同学回应。':'这里还没有同学站在 7 米以内。')
 }
 let chosen=null,manual=false,until=0,made=false,cache='',faceModel=0,opened=false
 const now=()=>performance.now()
 const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
 const attr=(node,name,value)=>{if(node.getAttribute(name)!==value)node.setAttribute(name,value)}
 const text=(key,value)=>write(el(key),value)
 const self=v=>v.id===room.self
 const name=v=>v.id+' 号'+(self(v)?' · 我':'同学')
 const match=v=>v.id===chosen?.id&&v.birth===chosen.birth
 const fresh=v=>v.state[4]!==4&&(self(v)||v.age+now()-v.stamp<2700)
 const canVisit=v=>room.online&&!self(v)&&fresh(v)&&v.state[4]<4
 const greeting=v=>v.mood&&v.mood[2]+now()-v.stamp<4000?api.words[v.mood[0]-1]||'':''
 const identify=v=>({id:v.id,birth:v.birth})
 function notice(msg){
  if(panel.hidden)return
  text('Note',msg||'');el('Note').hidden=!msg;until=msg?now()+3600:0
 }
 function choose(v,focus=false){
  if(!room.online||!self(v)&&!(room.people50??room.peers).some(p=>p.id===v.id&&p.birth===v.birth))return
  manual=true;chosen=identify(v)
  room.aim41=self(v)?null:{...chosen,until:now()+18000}
  notice('');paint()
  const node=slots.get(v.id)?.key
  if(!node)return
  if(focus)node.focus({preventScroll:true})
  // 只滚动号码簿，点地图时保留原来的视野。
  const r=node.getBoundingClientRect(),box=roster.getBoundingClientRect()
  if(r.top<box.top+4)roster.scrollTop+=r.top-box.top-4
  else if(r.bottom>box.bottom-4)roster.scrollTop+=r.bottom-box.bottom+4
 }
 function remove(s){
  s.key.remove();s.pin.remove();slots.delete(s.id);cache=''
 }
 function clear(){
  drawMode(false)
  stackList42([])
  for(const s of slots.values())remove(s)
  ctx?.setTransform(1,0,0,1,0,0);ctx?.clearRect(0,0,trail.width,trail.height)
  chosen=null;manual=false;until=0;faceModel=0;cache='';opened=false
  for(const k of ['Count','Status','Lag','Hint','Name','Mood','Place','Note'])text(k,'')
  el('Note').hidden=true;el('Meet').disabled=true
  el('Face').getContext('2d')?.clearRect(0,0,17,15)
  panel.removeAttribute('data-live')
 }
 function slot(v){
  let s=slots.get(v.id)
  if(s&&s.birth!==v.birth){remove(s);s=null}
  if(!s){
   const key=document.createElement('button'),pin=document.createElement('button')
   const face=document.createElement('canvas'),icon=document.createElement('canvas'),badge=document.createElement('b')
   key.type=pin.type='button';pin.tabIndex=-1;pin.hidden=true
   key.dataset.mate=v.id
   for(const x of [face,icon])x.setAttribute('aria-hidden','true')
   key.append(face,self(v)?'我':String(v.id));pin.append(icon,badge)
   const next=Array.from(roster.children).find(n=>+n.dataset.mate>v.id)
   roster.insertBefore(key,next||null);pins.append(pin)
   s={...identify(v),key,pin,face,icon,badge,group:[]}
   slots.set(v.id,s)
   key.onclick=()=>choose(s)
   pin.onclick=()=>{
    const list=s.group
    if(list.length)choose(list[(list.findIndex(match)+1)%list.length])
   }
  }
  if(s.model!==v.state[6])classFace41(s.face,s.model=v.state[6])
  const word=greeting(v),away=!fresh(v)
  const title=name(v)+(away?'，暂离':word?'，'+word:'')
  attr(s.key,'aria-label',title);attr(s.key,'title',title)
  s.key.toggleAttribute('data-away',away);s.key.toggleAttribute('data-mood',!!word)
  attr(s.key,'tabindex',match(v)?'0':'-1');attr(s.key,'aria-pressed',String(match(v)))
 }
 // 默认仍列全校。点击同一处的数字头像可逐个换人，也可以只看该组的号码。
 const stack42=document.createElement('button')
 stack42.id='commonStack42';stack42.type='button';stack42.hidden=true
 stack42.setAttribute('aria-controls',roster.id)
 el('Hint').after(stack42)
 let expanded42=false
 function stackList42(list){
  const many=list.length>1
  if(!many)expanded42=false
  stack42.hidden=!many;el('Hint').hidden=many
  attr(stack42,'aria-expanded',String(expanded42))
  write(stack42,!many?'':expanded42?'返回全校':'展开这组 · '+list.length+' 人')
  roster.toggleAttribute('data-group',expanded42)
  const group=expanded42?new Set(list.map(v=>v.id)):null
  for(const s of slots.values()){
   const hide=!!group&&!group.has(s.id)
   if(s.key.hidden!==hide)s.key.hidden=hide
  }
 }
 stack42.onclick=()=>{
  expanded42=!expanded42;cache=''
  const v=slots.get(chosen?.id)
  if(v&&match(v))choose(v)
  else stackList42([])
 }
 function layout(group){
  const width=paper.clientWidth,height=paper.clientHeight
  if(!width||!height||!ctx)return
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
  const pts=[]
  for(const v of group)if(fresh(v)){
   const x=clamp(Math.round(width*(.5+v.state[0]/848)),3,width-3)
   const y=clamp(Math.round(height*(.5-v.state[1]/684)),3,height-3)
   pts.push({...identify(v),x,y,model:v.state[6]})
  }
  const hash=[width,height,chosen?.id,...pts.map(p=>[p.id,p.x,p.y,p.model].join(','))].join('/')
  if(hash===cache)return
  cache=hash
  const groups=[],shown=new Set()
  // 固定有限的候选点。小组分开摆，密集的人群共用头像，点同一处轮换。
  for(const p of pts){
   let near=null,d=Infinity
   for(const t of groups){
    const r=(p.x-t.p.x)**2+(p.y-t.p.y)**2
    if(r<d){near=t;d=r}
   }
   if(pts.length>4&&d<15**2){near.list.push(p);continue}
   let free=null
   for(const [dx,dy] of [[0,-29],[0,29],[-32,0],[32,0],[-45,-31],[45,-31],[-45,31],[45,31],[0,-59],[0,59]]){
    const x=clamp(p.x+dx,23,width-27),y=clamp(p.y+dy,26,height-21)
    if(Math.hypot(x-p.x,y-p.y)<22||groups.some(g=>Math.abs(g.x-x)<47&&Math.abs(g.y-y)<43))continue
    free={x,y,p,list:[p]};break
   }
   if(free)groups.push(free)
   else if(near)near.list.push(p)
  }
  ctx.setTransform(trail.width/width,0,0,trail.height/height,0,0)
  ctx.clearRect(0,0,width,height);ctx.lineCap='round'
  function line(x,y,u,v,color){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
   ctx.strokeStyle='#fff9e8';ctx.lineWidth=4;ctx.stroke()
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
  }
  const me=pts.find(self),other=pts.find(match)
  stackList42(other?groups.find(g=>g.list.includes(other))?.list||[]:[])
  if(me&&other&&me!==other){
   ctx.setLineDash([3,6]);line(me.x,me.y,other.x,other.y,'#276957');ctx.setLineDash([])
  }
  for(const g of groups){
   const s=slots.get(g.p.id),v=g.list.find(match)||g.p,many=g.list.length>1
   const pin=s.pin
   shown.add(g.p.id);s.group=g.list
   if(s.iconModel!==v.model)classFace41(s.icon,s.iconModel=v.model)
   pin.hidden=false;pin.style.left=g.x+'px';pin.style.top=g.y+'px'
   pin.dataset.mate=v.id;pin.toggleAttribute('data-me',self(v))
   attr(pin,'aria-pressed',String(match(v)))
   write(s.badge,many?'×'+g.list.length:self(v)?'我':String(v.id))
   const title=name(v)+(many?'，这里有 '+g.list.length+' 人，再点换人':'')
   attr(pin,'aria-label',title);attr(pin,'title',title)
   line(g.x,g.y,v.x,v.y,self(v)?'#913752':'#375e70')
  }
  for(const s of slots.values())if(!s.pin.hidden&&!shown.has(s.id)){s.pin.hidden=true;s.group=[]}
  for(const p of pts.sort((a,b)=>Number(match(a))-Number(match(b)))){
   ctx.beginPath();ctx.arc(p.x,p.y,match(p)?4.8:3.2,0,Math.PI*2)
   ctx.fillStyle=self(p)?'#a33b59':'#226355';ctx.fill()
   ctx.strokeStyle='#fffbda';ctx.lineWidth=1.6;ctx.stroke()
  }
 }
 function paint(){
  if(panel.hidden)return
  if(!opened){
   opened=true;el('Close').focus({preventScroll:true})
   if(compass.current){chosen={...compass.current};manual=true}
  }
  if(!made&&ctx){schoolPlan41(el('Town'),db);made=true}
  if(until&&now()>=until)notice('')
  const online=!!room.online&&room.self>0,model=api.model()
  const present=online&&api.mayRest?.()!==false
  updateAlbum(present)
  const me={id:room.self,birth:-1,state:[w.p[0],w.p[1],w.p[2],w.a,!present?4:w.pose>=0?3:0,0,model]}
  const group=online?[me,...(room.people50??room.peers).slice().sort((a,b)=>a.id-b.id)]:[]
  const ids=new Set(group.map(v=>v.id))
  for(const s of slots.values())if(!ids.has(s.id))remove(s)
  let v=group.find(match)
  if(!v&&chosen&&online){
   expanded42=false
   manual=true;if(!room.fun50?.ignored(chosen))notice('这位同学已离开，请重新选择。')
  }
  if(!v||!manual&&self(v))v=manual?me:group.find(canVisit)||group.find(u=>!self(u))||me
  if(!online){chosen=null;manual=false}
  else chosen=identify(v)
  for(const item of group)slot(item)
  panel.toggleAttribute('data-live',online)
  text('Count',online?(room.peers.length+1)+' 人在线':'未连接')
  text('Status',online&&!present?'暂离中 · 结束飞行或返回漫游':online?'我是 '+room.self+' 号　·　点头像选同学':api.status()||'等待连接校园…')
  text('Lag',api.line50()+' · '+(online&&Number.isFinite(room.latency)?Math.round(room.latency)+' ms':'50 版'))
  el('Retry').hidden=online
  el('Retry').disabled=!online&&!!api.busy43?.()

  room.fun50?.select(v,present)
  el('Wave').disabled=!present
  el('Meet').disabled=!canVisit(v)
  pointer.disabled=!present||self(v)||!fresh(v)
  write(pointer,compass.same(v)?'取消指向':'指方向')
  attr(pointer,'aria-pressed',String(compass.same(v)))
  for(const button of messages)button.disabled=!present
  for(const button of buttons)attr(button,'aria-pressed',String(+button.dataset.model===model))
  text('Hint',!online?'重新连接后显示':group.length===1?'等同学来吧':group.length>4?'点人数换人，或展开看编号':'按编号也能选人')
  if(faceModel!==v.state[6])classFace41(el('Face'),faceModel=v.state[6])
  text('Name',online?name(v):'我的形象')
  const word=greeting(v)
  text('Mood',word?' 「'+word+'」':'')
  text('Place',!online?'尚未加入在线校园。':self(v)?group.length<2?(room.peers.length?'其他同学已在你这边隐藏。':'暂时只有你。请同学进校，保持前台。'):'选一位同学，看看在哪儿。':
   !fresh(v)?'位置已收起，等同学回来。':api.place(v)+(canVisit(v)?'':' · 等站稳再会合'))
  if(page.hidden)layout(group)
 }
 // Esc 由游戏统一收起面板，Tab 只在这个对话框内移动。
 panel.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return
  const first=el('Album'),last=el('Solo')
  if(e.target===(e.shiftKey?first:last)){
   e.preventDefault();(e.shiftKey?last:first).focus()
  }
 })
 roster.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  const list=Array.from(roster.children).filter(b=>!b.hidden),i=list.indexOf(e.target)
  if(i<0)return
  e.preventDefault();e.stopPropagation()
  const row=list.findIndex(b=>b.offsetTop!==list[0].offsetTop),n=row>0?row:list.length
  const j={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-n,ArrowDown:i+n,Home:0,End:list.length-1}[e.key]
  const next=list[Math.min(Math.max(j,0),list.length-1)]
  choose(slots.get(+next.dataset.mate),true)
 })
 for(const b of buttons){
  const n=+b.dataset.model
  classFace41(b.firstElementChild,n)
  b.onclick=()=>api.change(n)
 }
 api.words.forEach((word,i)=>{
  const b=document.createElement('button')
  b.type='button';b.dataset.code=i+1;b.textContent=word
  b.onclick=()=>{if(room.online)api.message(i+1)}
  el('Words').append(b);messages.push(b)
 })
 el('Meet').onclick=()=>{
  const v=(room.people50??room.peers).find(match)
  if(v&&canVisit(v)){compass.off();api.meet(v.id,v.birth)}
  else{paint();notice('位置已变化，请稍后再试。')}
 }
 el('Close').onclick=()=>api.close()
 el('Retry').onclick=()=>api.retry()
 el('Wave').onclick=()=>{if(room.online)api.wave()}

 el('Solo').onclick=()=>api.solo()
 $('commonHome42').onclick=()=>location.assign('../index.html')
 return {paint,notice,clear,choose,compass}
}

// 同校 42 的服务器和两种镜头共用这一份协议。只发游戏场景里的米制坐标。
// 帧头含当下可见的 100 位编号。每个变动 20 字节，远处的位置可合并，离开和挥手优先送达。
function jlWire42(){
 const limit=100,head=21,width=20
 const whole=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi
 const slot=id=>whole(id,limit)&&id>0
 function legal(s){
  if(!Array.isArray(s)||s.length!==7)return false
  const [x,y,z,a,m,w,f]=s
  return Number.isFinite(x)&&x>=-570&&x<=550&&Number.isFinite(y)&&Math.abs(y)<=440&&
   Number.isFinite(z)&&z>=-3&&z<=755&&Number.isFinite(a)&&Math.abs(a)<=3.15&&
   whole(m,6)&&whole(w,65535)&&(f===4||f===5||f===6)
 }
 function mask(ids){
  const a=new Uint8Array(13)
  for(const id of ids){const bit=id-1;a[bit>>3]|=1<<(bit&7)}
  return a
 }
 function encode(rows,bits,at,first,gap){
  const buf=new ArrayBuffer(head+width*rows.length),d=new DataView(buf)
  d.setUint8(0,42);d.setUint8(1,+first);d.setUint8(2,rows.length)
  d.setUint8(3,Math.round(gap/10))
  d.setUint32(4,at>>>0)
  new Uint8Array(buf,8,13).set(bits)
  let p=head
  for(const r of rows){
   const [x,y,z,a,mode,w,form]=r.state
   d.setUint8(p,r.id)
   d.setUint32(p+1,r.birth)
   d.setInt16(p+5,Math.round(x*50));d.setInt16(p+7,Math.round(y*50))
   d.setUint16(p+9,Math.round((z+3)*80))
   d.setInt16(p+11,Math.round(a*1000))
   d.setUint8(p+13,mode+8*(form-4));d.setUint16(p+14,w)
   const age=at-r.moodAt
   if(r.mood&&age<4000){
    d.setUint8(p+16,r.mood);d.setUint8(p+17,r.serial)
    d.setUint8(p+18,Math.max(0,Math.floor(age/20)))
   }
   // 静止同学由服务器维护在线状态。行走中的位置需要保留样本的真实间隔。
   if(mode!==0&&mode!==3)d.setUint8(p+19,Math.max(0,Math.min(250,Math.floor((at-r.at)/10))))
   p+=width
  }
  return buf
 }
 function unpack(buf){
  if(!(buf instanceof ArrayBuffer)||buf.byteLength<head)return null
  const d=new DataView(buf),n=d.getUint8(2),gap=d.getUint8(3)*10
  if(d.getUint8(0)!==42||d.getUint8(1)>1||n>limit||d.byteLength!==head+n*width||d.getUint8(20)>15||gap<200||gap>2000)return null
  const rows=[],seen=new Set(),present=id=>(d.getUint8(8+((id-1)>>3))&(1<<((id-1)&7)))!==0
  for(let p=head;p<buf.byteLength;p+=width){
   const id=d.getUint8(p),birth=d.getUint32(p+1),meta=d.getUint8(p+13)
   if(!slot(id)||!birth||seen.has(id)||!present(id))return null
   seen.add(id)
   const s=[d.getInt16(p+5)/50,d.getInt16(p+7)/50,d.getUint16(p+9)/80-3,
    d.getInt16(p+11)/1000,meta&7,d.getUint16(p+14),4+(meta>>3)]
   const m=d.getUint8(p+16),age=d.getUint8(p+19)*10
   if(!legal(s)||s[4]===4||m>8||d.getUint8(p+18)>=200)return null
   const peer={id,birth,age,state:s}
   if(m)peer.mood=[m,d.getUint8(p+17)+1,d.getUint8(p+18)*20]
   rows.push(peer)
  }
  const first=!!d.getUint8(1)
  if(first)for(let i=1;i<=limit;i++)if(present(i)!==seen.has(i))return null
  return {first,rows,gap,present,at:d.getUint32(4)}
 }
 return {limit,slot,whole,legal,mask,encode,unpack}
}

// 两个镜头共用一所学校。短时凭据只留在本页，离开时交回。
// 线上互动只走已加入校园的现有连接。面板的刷新和合影的生命周期相互独立。
function classNotes50(room,api,view,transport,pose,paint){
 const el=k=>$('fun'+k+'50')
 const strip=el('Invite'),hint=el('Hint'),list=el('MutedList'),restore=el('Restore')
 const laugh=el('Laugh'),five=el('Five'),photo=el('Photo'),block=el('Block'),mute=el('Mute')
 const outfits=$('commonLooks41').querySelectorAll('button')
 const yes=el('Yes'),no=el('No'),cancel=el('Cancel')
 const blocked=new Map(),keys=new Map()
 let capable=false,armed=false,enabled=false,quiet=false,chosen=null,pending=null,clock,done=0
 let lastList=null,filtered=[],cards=null,avoidUntil=0,frameOwner=null
 const same=(p,q)=>!!p&&!!q&&p.id===q.id&&p.birth===q.birth
 const seat=v=>({id:v.id,birth:v.birth})
 const target=m=>Number.isSafeInteger(m?.id)&&m.id>0&&m.id<=100&&Number.isSafeInteger(m.birth)&&m.birth>0&&m.birth<=0xffffffff
 const ignored=p=>!!p&&blocked.get(p.id)===p.birth
 const silenced=p=>quiet||ignored(p)
 const printing=()=>!!document.getElementById('funPrint50')
 const drawing=()=>cards??=classCard50(document.getElementById('funCanvas50'))
 const now=()=>performance.now()
 const writable=()=>room.active&&room.public41&&room.online&&!document.hidden
 const present=()=>writable()&&api.mayRest?.()!==false
 const text=(node,v)=>{if(node.textContent!==v)node.textContent=v}
 const tellMe=v=>{
  if(document.hidden)return
  if(panel==='common41')view.notice(v)
  else if(!panel)tell(v,3300)
 }
 const consent={five:'击掌',photo:'合影'}
 const endings={
  declined:'对方谢绝了邀请。',cancelled:'这份邀请已撤回。',expired:'邀请已过期，可以再发一次。',
  away:'两人都得站稳。暂离、走动或坐下会结束邀请。',distance:'靠近到同一层的 8 米以内再试。',
  busy:'有一份邀请正在等回应。',cooldown:'先歇一会儿再试。',old:'对方还没开启互动，更新后就能一起玩。',
  unavailable:'暂时无法和这位同学互动。'
 }
 // 保留 room.peers 作为真实在线名单。画面、交互和地图只看按入校批次过滤的名单。
 Object.defineProperty(room,'people50',{get(){
  const source=room.peers
  if(!blocked.size&&!quiet)return source
  if(source!==lastList){
   lastList=source
   filtered=source.filter(v=>!ignored(v))
   if(quiet)filtered=filtered.map(v=>{
    if(!v.mood&&!v.state[5])return v
    // 静止同学的 stamp 会原地续期。保留实时引用，免打扰只隐藏问候、挥手和笑声。
    const state=v.state.slice();state[5]=0
    return {...v,state,mood:null,get stamp(){return v.stamp}}
   })
  }
  return filtered
 }})
 const match=v=>v&&room.people50.find(p=>same(p,v))
 function refilter(){
  lastList=null;filtered=[]
  if(ignored(chosen))chosen=null
  if(ignored(view.compass?.current))view.compass.off()
  if(ignored(room.aim41))room.aim41=null
  // 立即释放远端姿势与模型，避免遮挡后留下一帧旧头像、气泡、点击区域或插值轨迹。
  api.clearModels();room.debugDraw=[];room.drawn=0
  if(!printing()&&(quiet||ignored(frameOwner)))cards?.clear()
  updateList();paint(true);wake()
 }
 function updateList(){
  restore.hidden=!blocked.size
  for(const [id,b]of keys){
   if(blocked.get(id)!==+b.dataset.birth){b.remove();keys.delete(id)}
  }
  for(const [id,birth]of blocked){
   let b=keys.get(id)
   if(!b){
    b=document.createElement('button');b.type='button';b.dataset.unblock=id;b.dataset.birth=birth
    b.textContent='解除 '+id+' 号'
    b.onclick=()=>{
     if(blocked.get(id)===birth&&send('unblock',{id,birth}))tellMe('正在解除屏蔽。')
    }
    keys.set(id,b);list.append(b)
   }
   b.disabled=!enabled||!room.online
  }
 }
 function select(v,can){
  const p=v&&v.id!==room.self&&!ignored(v)?v:null
  chosen=p&&seat(p)
  const active=enabled&&can&&present(),available=active&&!quiet&&!pending&&!printing()
  const reason=why(p)
  for(const b of outfits)b.disabled=!!pending
  laugh.disabled=!available
  five.disabled=photo.disabled=!available||!!reason
  block.disabled=!enabled||!room.online||!p
  block.title=p?'本次只在你这边隐藏 '+p.id+' 号同学':'请先选一位同学'
  const suffix=blocked.size?'　已屏蔽 '+blocked.size+' 人':''
  text(hint,!room.online?'进校后可以和同学互动。':!capable?'当前服务只支持挥手和问候。':!enabled?'正在开启互动…':
   quiet?'已静音，自动谢绝邀请，隐藏笑声和招呼。':!can?'暂离中。回到地面后继续。':
   pending?'请在邀请条上回应。':printing()?'先保存或关闭合影。':
   !p?(room.people50.length?'点同学头像，邀请击掌或合影。':'附近的同学能看到你的笑脸。')+suffix:
   p.id+' 号同学 · '+(reason||'双方同意后互动。屏蔽只在你这边生效。'))
 }
 function why(p){
  if(!p)return '请点一位同学的头像。'
  if(pose()?.[6]!==api.model())return '正在同步新形象。'
  if(p.age+now()-p.stamp>=2700||p.state[4]===4)return '等同学回来。'
  if(Math.abs(w.p[2]-p.state[2])>1.61||Math.hypot(w.p[0]-p.state[0],w.p[1]-p.state[1])>8.015)return '到同一层 8 米内再邀请。'
  if(p.state[4]!==0||pose()?.[4]!==0||w.pose>=0||w.hop||w.fly)return '两人站稳后再邀请。'
  return ''
 }
 function inSight(p){
  if(!p||why(p))return false
  const eye=v=>[v[0],v[1],v[2]+1.41]
  return !w.rayclear||!!w.rayclear(eye(w.p),eye(p.state))
 }
 function send(act,extra={}){
  if(!writable()||!capable||(!enabled&&act!=='on'))return false
  return transport({op:'fun',act,...extra})
 }
 function arm(){
  if(!armed&&capable&&writable())armed=send('on')
 }
 function arrive(intro){
  capable=intro?.fun===1
  enabled=armed=false;done=0
  if(!intro?.resumed)blocked.clear()
  lastList=null;filtered=[];updateList();arm()
 }
 function leave(final=false){
  capable=enabled=armed=false;chosen=null;lastList=null;filtered=[];finish()
  if(final){
   blocked.clear();quiet=false;mute.setAttribute('aria-pressed','false')
   cards?.clear();cards=null;frameOwner=null;avoidUntil=0
  }
  updateList()
 }
 function sync(){
  if(!blocked.size)return
  let changed=false
  for(const p of room.peers)if(blocked.has(p.id)&&!ignored(p)){
   blocked.delete(p.id);changed=true
  }
  if(changed){lastList=null;filtered=[];updateList()}
 }
 function finish(){
  clearTimeout(clock)
  if(pending?.token)done=Math.max(done,pending.token)
  pending=null;strip.hidden=true
  for(const b of outfits)b.disabled=false
  yes.hidden=no.hidden=cancel.hidden=true
  text(el('Title'),'');text(el('Why'),'');text(el('Clock'),'')
 }
 function tick(){
  clearTimeout(clock)
  const s=pending
  if(!s)return
  const remaining=Math.ceil((s.until-now())/1000)
  if(remaining<=0){
   if(s.token&&!s.accepted)send(s.incoming?'no':'cancel',{token:s.token})
   finish();paint(true);tellMe(endings.expired);return
  }
  text(el('Clock'),remaining+' 秒')
  if(s.incoming&&!s.accepted)yes.disabled=!present()||!!why(match(s))
  clock=setTimeout(tick,Math.min(350,Math.max(50,s.until-now())))
 }
 function show(s){
  pending=s
  if(document.pointerLockElement)document.exitPointerLock?.()
  const kind=consent[s.kind]
  text(el('Title'),s.accepted?'正在确认…':s.incoming?s.id+' 号邀请你'+kind:
   s.token?'等 '+s.id+' 号回应'+kind+'邀请':'正在邀请 '+s.id+' 号'+kind)
  text(el('Why'),s.kind==='photo'?'只画游戏形象。双方都能保存合影。':'两人站稳，同意后一起击掌。')
  yes.hidden=no.hidden=!s.incoming||!!s.accepted
  cancel.hidden=!!s.incoming
  strip.hidden=false;tick();paint(true)
 }
 function endLocal(note){
  const s=pending
  if(s?.token&&!s.accepted)send(s.incoming?'no':'cancel',{token:s.token})
  finish();paint(true)
  if(note)tellMe(note)
 }
 function offer(kind){
  const p=match(chosen)
  if(!present()||!enabled||pending||quiet||printing())return
  const reason=why(p)
  if(reason||!inSight(p))return tellMe(reason||'和同学面对面站好，别隔着墙。')
  if(send(kind,seat(p)))show({...seat(p),kind,token:0,incoming:false,until:now()+9000})
 }
 yes.onclick=()=>{
  const s=pending
  if(!s?.incoming||s.accepted||!enabled)return
  if(!present()||ignored(s)||quiet||printing()||!inSight(match(s))||now()>=s.until)
   return endLocal('邀请已结束。请靠近同学并站稳。')
  if(send('yes',{token:s.token}))show({...s,accepted:true,until:now()+9000})
 }
 no.onclick=()=>{if(pending?.incoming&&!pending.accepted)endLocal('已谢绝邀请。')}
 cancel.onclick=()=>{if(pending&&!pending.incoming)endLocal('已撤回邀请。')}
 strip.addEventListener('keydown',e=>{
  if(e.key==='Tab'||e.key===' '||e.key==='Enter')e.stopPropagation()
 })
 for(const k of ['pointerdown','pointerup','click'])strip.addEventListener(k,e=>e.stopPropagation())
 laugh.onclick=()=>{if(present()&&!pending&&!quiet&&!printing())send('laugh')}
 five.onclick=()=>offer('five')
 photo.onclick=()=>offer('photo')
 block.onclick=()=>{
  const p=match(chosen)
  if(p&&send('block',seat(p)))tellMe('正在屏蔽 '+p.id+' 号同学。')
 }
 mute.onclick=()=>{
  quiet=!quiet;mute.setAttribute('aria-pressed',String(quiet))
  if(quiet&&pending)endLocal()
  refilter()
  tellMe(quiet?'已开启免打扰。自动谢绝邀请，隐藏笑声和招呼。':'已恢复互动提醒。')
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   if(pending)finish()
  }else arm()
 })
 function received(m){
  if(!capable||!room.online||!room.active||!m)return
  if(m.fun==='ready'){
   if(!armed||enabled)return
   enabled=true;updateList();paint(true);return
  }
  if(!enabled)return
  if(m.fun==='end'){
   if(!Number.isSafeInteger(m.token)||m.token<0||!Object.prototype.hasOwnProperty.call(endings,m.why))return
   if(m.token?pending?.token!==m.token:pending?.token)return
   finish();paint(true)
   if(!quiet)tellMe(endings[m.why])
   return
  }
  if(!target(m))return
  if(m.fun==='laugh'){
   if(quiet||!present()||printing()||pending||ignored(m)||(m.id!==room.self&&now()<avoidUntil))return
   const self=m.id===room.self&&m.birth===room.birth
   const form=self?api.model():match(m)?.state[6]
   if(![4,5,6].includes(form))return
   frameOwner=seat(m)
   drawing().laugh(m.id,form)
   avoidUntil=now()+(self?400:900)
   return
  }
  if(m.id===room.self)return
  if(m.fun==='blocked'||m.fun==='unblocked'){
   const on=m.fun==='blocked'
   if(on){
    if(room.peers.some(p=>p.id===m.id&&!same(p,m)))return
    const duplicate=ignored(m)
    blocked.set(m.id,m.birth)
    if(same(pending,m))finish()
    if(duplicate){updateList();return}
   }else{
    if(!ignored(m))return
    blocked.delete(m.id)
   }
   refilter()
   if(!on&&panel==='common41'&&match(m))view.choose(match(m))
   tellMe((on?'本次已在你这边隐藏 ':'已解除屏蔽 · ')+m.id+' 号同学。')
   return
  }
  if(!['ask','sent','pair'].includes(m.fun)||!['five','photo'].includes(m.kind)||!Number.isSafeInteger(m.token)||m.token<=done)return
  const s=pending,kind=m.kind,token=m.token
  if(m.fun==='pair'){
   if(!same(s,m)||s.token!==token||s.kind!==kind||s.incoming&&!s.accepted)return
   const p=match(m)
   finish();paint(true)
   if(!p||!present()||quiet||printing())return
   if(panel==='common41')api.close()
   if(document.pointerLockElement)document.exitPointerLock?.()
   frameOwner=seat(m)
   drawing().pair(kind,{id:room.self,form:api.model()},{id:p.id,form:p.state[6]},'吉林一中 · 夏日校园')
   return
  }
  if(s?.token===token)return
  const inbound=m.fun==='ask',allowed=present()&&!ignored(m)&&!quiet&&!printing()
  if(!allowed||s?.token||(!inbound&&(!same(s,m)||s.kind!==kind))){
   send(inbound?'no':'cancel',{token});return
  }
  if(inbound&&match(m)&&!why(match(m))&&!inSight(match(m))){send('no',{token});return}
  show({...seat(m),token,kind,incoming:inbound,until:now()+15000})
 }
 return {select,silenced,ignored,arrive,leave,sync,received}
}

// 匿名账号。设备端仅保存不可导出的签名钥匙。备份文本由用户自己保存，绝不发给服务端。
function identity50(){
 const origin='https://cs-yb633.github.io',ok=()=>location.origin===origin&&window===window.top&&isSecureContext&&!!crypto?.subtle
 const dbName='jl1-credentials-50',store='accounts'
 const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{16}$/.test(s)
 const nonce=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{32}$/.test(s)
 const alg={name:'ECDSA',namedCurve:'P-256'}
 async function local(op,value){
  if(!ok()||!window.indexedDB)throw Error('local')
  return new Promise((resolve,reject)=>{
   let done=false,db,ret
   function finish(good){
    clearTimeout(timer);db?.close()
    if(done)return
    done=true
    if(good)resolve(ret)
    else reject(Error('local'))
   }
   const timer=setTimeout(()=>finish(false),4200)
   const req=indexedDB.open(dbName,1)
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store)}
   req.onblocked=req.onerror=()=>finish(false)
   req.onsuccess=()=>{
    db=req.result
    if(done){db.close();return}
    try{
     const tx=db.transaction(store,op==='load'?'readonly':'readwrite')
     tx.oncomplete=()=>finish(true);tx.onerror=tx.onabort=()=>finish(false)
     const s=tx.objectStore(store)
     if(op==='load'){const r=s.get('current');r.onsuccess=()=>{ret=r.result}}
     else if(op==='remove'){
      const r=s.get('current')
      r.onsuccess=()=>{ret=!r.result||r.result.id===value;if(ret)s.delete('current')}
     }
     else if(op==='save'){
      const r=s.get('current')
      r.onsuccess=()=>{
       ret=!r.result||r.result.id===value.id
       if(ret)s.put({id:value.id,key:value.key},'current')
      }
     }
    }catch{finish(false)}
   }
  })
 }
 async function read(){
  const a=await local('load')
  return a&&valid(a.id)&&a.key?.type==='private'&&!a.key.extractable&&a.key.algorithm?.name==='ECDSA'?a:null
 }
 async function prove(a,flow,salt){
  if(!ok()||!nonce(salt)||!a?.key||!['enrol','access','admin','play','replace'].includes(flow))throw Error('invalid')
  const bytes=new TextEncoder().encode('jl1:50:'+flow+':'+a.id+':'+salt)
  return b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},a.key,bytes))
 }
 // 本页只复核自己的设备存档。通信时不传设备信息，不把另一个账号换进已经打开的游戏。
 async function current53(expected){
  let fresh
  try{fresh=await read()}catch{throw Error('local53')}
  if(!expected||!fresh||fresh.id!==expected.id)throw Error('signedout')
  return fresh
 }
 return {read,prove,nonce,current53}
}
// 同校留影：独立于渲染器。只接收临时编号、三款校内形象与约定地点。
// 两端使用完全相同的排序和构图。动画只画一个临时小画布，合照只绘制一次。
function classCard50(root){
 const ink='#382e4d',milk='#fff8de',peach='#f58679',teal='#245d65',sky='#83c8f0'
 const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif'
 const round=Math.round,clamp=x=>Math.max(0,Math.min(1,x))
 const motion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const valid=(id,form)=>Number.isInteger(id)&&id>=1&&id<=100&&[4,5,6].includes(form)
 const short=s=>{
  const clean=typeof s==='string'?s.trim().replace(/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g,'').replace(/\s+/g,' '):''
  const letters=Array.from(clean)
  return letters.length>16?letters.slice(0,15).join('')+'…':clean||'吉林一中'
 }
 const tag=(type,text)=>{
  const el=document.createElement(type)
  if(text)el.textContent=text
  return el
 }
 function sheet(w,h,scale){
  const canvas=tag('canvas')
  canvas.width=w*scale;canvas.height=h*scale
  const g=canvas.getContext('2d')
  if(!g)return null
  g.scale(scale,scale)
  g.imageSmoothingEnabled=false
  const b=(x,y,a,d,c)=>{g.fillStyle=c;g.fillRect(x,y,a,d)}
  function plate(x,y,a,d,c,e=2){
   b(x+e,y,a-2*e,d,c)
   b(x,y+e,a,d-2*e,c)
   if(e>=2)b(x+1,y+1,a-2,d-2,c)
  }
  function oval(x,y,rx,ry,c){
   for(let i=-ry;i<=ry;i++){
    const half=round(rx*Math.sqrt(1-(i/(ry+.25))**2))
    b(x-half,y+i,half*2+1,1,c)
   }
  }
  function line(x,y,u,v,c,w=1){
   const steps=Math.max(Math.abs(u-x),Math.abs(v-y),1),o=Math.floor(w/2)
   for(let k=0;k<=steps;k++)b(round(x+(u-x)*k/steps)-o,round(y+(v-y)*k/steps)-o,w,w,c)
  }
  function print(text,x,y,size,c,width,weight=800){
   g.save()
   g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+size+'px '+font
   g.fillStyle=c;g.fillText(text,x,y,width)
   g.restore()
  }
  function star(x,y,r,c,d=milk){
   b(x,y-r,1,2*r+1,c);b(x-r,y,2*r+1,1,c)
   if(r>2){b(x-1,y-1,3,3,c);b(x,y,1,1,d)}
   if(r>4){b(x-1,y-2,3,5,c);b(x-2,y-1,5,3,c);b(x-1,y-1,3,3,d)}
  }
  function heart(x,y,scale=1){
   const rows=['.dd..dd.','drrddrrd','drwrrrrd','drrrrrrd','.drrrrd.','..drrd..','...dd...']
   const colors={r:'#f76976',w:'#ffc4ae',d:'#b33e60'}
   rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(colors[row[i]])b(x+(i-4)*scale,y+(j-3)*scale,scale,scale,colors[row[i]])
   })
  }
  // 角色以脚下为原点。正向内侧的手从前臂末端抬起，掌缘在 x=17 相合。
  function pupil(form,x,y,k,mirror,pose,m=1,shake=0){
   g.save();g.translate(x,y);g.scale(mirror?-k:k,k)
   const kid=form===6,bare=form===5,uniform=!bare
   const base=kid?'#ffd09e':bare?'#ffda71':'#afe48d'
   const light=kid?'#fff0bf':bare?'#fff3a0':'#dcfaa3',shadow=kid?'#e99574':bare?'#eca151':'#57a780'
   const blue='#89b5e9',denim='#5272ab',dark='#394d81',white='#fffdf0'
   const laughing=pose==='laugh',card=pose==='photo',five=pose==='five'
   const shift=laughing?round(shake):0,rise=five?-round(m):0,hip=rise+round(shift*.42)
   const shoulder=-13+rise-shift
   const head=shoulder-1+shift
   const lift=card?2:five?round(m*2):0
   // 两脚分开，外侧脚在拍照时轻轻翘起。
   for(const d of [-1,1]){
    const boot=d<0?-4:3,end=d<0?-4-lift:3,heel=d<0?-2-lift:-2
    line(boot,-6+hip,end,heel,ink,5);line(boot,-6+hip,end,heel,bare?base:dark,3)
    if(uniform)line(boot+1,-6+hip,end+1,heel,blue,1)
    plate(end-3,heel-1,7,4,ink,1);b(end-2,heel,5,2,uniform?white:base)
    b(end-2,heel+1,5,1,uniform?blue:shadow);b(end-2,heel,2,1,light)
   }
   function hand(d,ax,ay,px,py,high){
    const ox=d*5,oy=shoulder+1
    for(const [c,w]of [[ink,5],[uniform?blue:base,3]]){
     line(ox,oy,ax,ay,c,w);line(ax,ay,px,py,c,w)
    }
    line(ox,oy-1,ax,ay-1,uniform?white:light)
    line(ax,ay-1,px,py-1,uniform?white:light)
    if(high){
     // 掌心、三指和拇指。最靠近中线的一列是接触边缘。
     const left=px-2
     plate(left,py-3,5,7,ink,1)
     b(left+1,py-2,3,5,base);b(left+1,py-3,3,1,ink)
     b(left+2,py-3,1,1,base);b(left+2,py-4,1,1,ink)
     if(d===1){
      b(px-3,py-1,2,3,ink);b(px-2,py,1,1,base)
     }else{
      b(px+2,py-1,2,3,ink);b(px+2,py,1,1,base)
     }
     b(left+1,py-1,1,2,light);b(left+1,py+2,3,1,shadow)
    }else{
     plate(px-2,py-2,5,5,ink,1);b(px-1,py-1,3,3,base);b(px-1,py-1,2,1,light);b(px-1,py+1,3,1,shadow)
    }
   }
   if(laughing){
    for(const d of [-1,1])hand(d,d*8,shoulder+3,d*9,shoulder, false)
   }else{
    const half=round(6*m),reach=round(5*m)
    hand(1,9+round(2*m),shoulder+4-half,9+reach,-7-round(13*m),m>.48)
    if(card)hand(-1,-10,-10,-13,-15,true)
    else hand(-1,-9,-8+rise,-10,-6-round(3*m),false)
   }
   // 校服外套的肩缝、条纹裤和胸口小徽章。
   b(-5,shoulder-4,10,5,ink)
   plate(-7,shoulder-2,14,12+hip-rise+shift,ink,2)
   plate(-6,shoulder-1,12,10+hip-rise+shift,uniform?blue:base,1)
   const hem=-6+hip
   b(-5,hem,10,2,uniform?denim:shadow)
   if(uniform){
    b(-1,shoulder,2,hem-shoulder,white)
    b(-5,shoulder+1,10,2,white);b(-4,shoulder,8,1,denim)
    b(-6,hem-2,3,2,denim);b(3,hem-2,3,2,denim)
    b(2,shoulder+3,2,2,'#ec655d');b(3,shoulder+3,1,1,'#ffda90')
   }else{
    oval(0,shoulder+4,4,4,milk);b(-2,hem+1,5,1,'#ffefb6')
   }
   g.save();g.translate(0,head)
   const happy=laughing||five&&m>.76||card&&mirror
   function eye(cx,cy){
    if(happy){
     b(cx-1,cy-1,3,1,ink);b(cx-2,cy,1,1,ink);b(cx+2,cy,1,1,ink)
    }else{
     plate(cx-1,cy-2,3,5,ink,1);b(cx,cy-1,1,1,white)
    }
   }
   if(!kid){
    plate(-10,-13,20,13,ink,3)
    for(const j of [-6,5])plate(j-4,-17,9,9,ink,3)
    plate(-9,-12,18,11,base,2)
    for(const j of [-6,5]){
     plate(j-3,-16,7,9,base,2)
     b(j-1,-16,3,1,light);plate(j-3,-14,7,6,milk,2)
     eye(j,-11)
    }
    b(-2,-12,4,1,light)
    b(-8,-3,16,1,shadow);b(-7,-2,14,1,shadow)
    plate(-6,-5,12,4,milk,1)
   }else{
    const hair='#946048',hue='#bb8052',under='#664151'
    plate(-10,-16,20,15,ink,4);plate(-6,-17,11,4,ink,1)
    b(-3,-18,5,2,ink);plate(-9,-15,18,12,hair,3);b(-5,-16,9,2,hair);b(-2,-17,3,1,hue)
    b(-8,-10,17,6,under);b(-4,-14,5,1,hue);b(-6,-13,3,1,'#edb771');b(3,-13,2,1,hue)
    for(const j of [-10,9]){plate(j-1,-8,4,5,ink,1);b(j,-7,2,3,base);b(j,-6,1,1,shadow)}
    plate(-8,-10,16,10,ink,3);plate(-7,-10,14,9,base,2)
    b(-7,-9,14,3,base);b(-5,-2,10,1,shadow)
    for(const [a,length]of [[-7,3],[-5,1],[-3,2],[-1,0],[1,1],[3,2],[5,3]]){
     b(a,-11,2,length+1,under);b(a,-12,2,length+1,hair)
    }
    eye(-4,-6);eye(3,-6)
   }
   const blush=kid?-4:-7
   for(const j of [kid?-7:-9,kid?5:6]){
    b(j,blush,kid?2:3,2,peach);b(j,blush,1,1,'#ffd5ae')
   }
   const lips=kid?-4:-7
   if(laughing){
    const h=kid?3:4
    plate(-3,lips,6,h,ink,1);b(-2,lips,4,1,ink);b(-1,lips+h-2,2,1,peach)
    b(-2,lips+1,4,1,'#ac4a60')
   }else{
    b(-2,lips,1,1,ink);b(1,lips,1,1,ink);b(-1,lips+1,2,1,ink)
   }
   g.restore()
   if(laughing)for(const d of [-1,1]){
    const x=d*8,y=shoulder-1
    plate(x-2,y-2,5,5,ink,1);b(x-1,y-1,3,3,base);b(x-1,y-1,2,1,light)
   }
   g.restore()
 }
 function scene(left,right,place){
  // 统一的画幅和种子，彩色像素对齐到同一格。
  let seed=63821
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const step=(y0,y1,colors)=>{
   for(let j=0;j<colors.length;j++){
    const y=y0+Math.floor(j*(y1-y0)/colors.length)
    b(0,y,300,Math.ceil((y1-y0)/colors.length),colors[j])
   }
  }
  b(0,0,300,244,milk)
  g.save();g.beginPath();g.rect(6,6,288,192);g.clip()
  step(6,127,['#5cb6e1','#63bde5','#72c3e9','#84cee9','#91d7ee','#a9e3ed','#c1ebe8','#e8f1d6'])
  oval(247,42,17,17,'#ffeca6');oval(247,42,15,15,'#fff8c3')
  function cloud(x,y,m){
   b(x,y,m,3,'#d4f6f4')
   for(let i=0;i<m;i+=5){
    const r=pick(6)+3
    plate(x+i,y-r,8+r,r+3,white,2)
   }
   b(x-7,y+2,m+7,2,'#cff1f3');b(x+3,y+5,round(m/3),1,white)
  }
  const white='#fffce8'
  for(const [x,y,m]of [[11,41,41],[49,62,28],[72,58,21],[168,51,19],[223,56,60],[195,68,31]])cloud(x,y,m)
  // 远山和校园南侧的浅色楼群。
  for(let x=0;x<300;x+=3){
   const h=round(17+7*Math.sin(x/17)+3*Math.cos(x/6))
   b(x,92-h,3,h,'#8cc3c9')
  }
  for(let i=0;i<11;i++){
   const x=7+i*28,h=13+pick(19)
   b(x,101-h,26,h,'#91b6d0');b(x,101-h,22,h,'#d4e7df');b(x,101-h,26,2,white)
   for(let y=105-h;y<100;y+=5)for(let j=0;j<4;j++)b(x+2+j*5,y,3,2,'#88aac0')
  }
  // 白柱、弧形窗带和银色穹顶。左右翼向远处退半个开间。
  const slate='#405a78',shade='#8aa8bd',blue='#5185a5'
  function wing(x,rows){
   b(x,82,79,66,'#90a5ac');b(x+2,83,74,56,'#f9efdc')
   b(x,81,78,3,white);b(x+1,84,77,2,shade)
   for(let j=0;j<rows;j++)for(let i=0;i<7;i++){
    const u=x+5+10*i,v=89+j*12
    b(u-1,v+1,8,8,'#e0d9cc');b(u,v,7,7,slate)
    b(u,v+1,6,5,blue);b(u,v+1,2,4,'#8bc5d3');b(u+3,v,1,7,'#c2dbde')
   }
   for(const i of [0,25,55,76]){
    b(x+i,84,2,54,'#bfd1d4');b(x+i+1,84,1,53,white)
   }
   b(x,134,76,3,shade)
  }
  wing(26,4);wing(199,4)
  b(78,82,6,54,'#cf5e57');b(79,82,2,54,'#ff9c74')
  for(let j=0;j<21;j++){
   const r=round(21*Math.sqrt(1-((j-20)/20)**2))
   b(150-r,50+j,2*r+1,1,'#63809f')
   if(r>2){
    b(151-r,50+j,2*r-2,1,j<9?'#fffdef':j<16?'#dae5e4':'#95b3ce')
    b(150+round(r*.42),50+j,round(r*.48),1,j<8?'#ebf6ec':j<14?'#bed2e1':'#82a1c3')
    b(150-round(r*.61),50+j,round(r*.19),1,white)
   }
  }
  for(const y of [62,67])b(133-(y-62)/5,y,36,1,'#9faebe')
  b(129,70,43,4,slate)
  b(95,76,110,50,slate)
  for(let x=96;x<=204;x+=18){b(x-2,67,4,25,slate);b(x-1,67,2,25,'#ebf5ed')}
  b(94,65,112,2,shade);b(95,64,110,1,white)
  for(let x=99;x<202;x++){
   const t=Math.abs(x-150)/51,d=round(5*(1-t*t))
   b(x,72+d,1,49,'#f5c66b')
   for(let j=0;j<2;j++){
    const y=72+d+j*17
    b(x,y,1,2,'#fff3b6');b(x,y+8,1,9,slate)
    if(x%5!==0)b(x,y+9,1,6,x%8<3?'#7eb4cc':'#5189ad')
    else b(x,y+8,1,9,'#c5e6ed')
   }
   b(x,112+d,1,4,'#d7975a');b(x,116+d,1,3,white);b(x,119+d,1,7,'#425977')
  }
  b(96,124,110,22,'#3b5b70')
  b(99,127,102,3,'#8da7b7')
  for(let x=100;x<=200;x+=20){b(x-3,122,5,24,'#7a97a9');b(x-3,122,3,23,'#fff2cc')}
  // 阳光草坪、红砖路和地面倒影。
  step(141,198,['#679766','#9cc659','#b5d563','#c8df72','#b4d564'])
  for(let y=145;y<200;y++){
   const r=22+Math.floor((y-145)*1.78)
   b(146-r,y,2*r+8,1,'#fce3a8')
   b(150-r,y,2*r,1,'#efbc8a')
   if((y-145)%8===0)b(150-r,y,2*r,1,'#eca579')
   for(let j=0;j<3;j++)b(150-r+pick(2*r),y,pick(6)+1,1,j?'#f5c892':'#da9477')
  }
  const leaf=(x,y,r,layer)=>{
   const colors=layer?['#23595a','#337a59','#5ba753','#93c553','#c8df6b']:['#347959','#58a65d','#86bf55','#b2d656','#e0e875']
   oval(x,y,r,Math.max(1,round(r*.69)),colors[0])
   for(let k=1;k<4;k++)for(let i=0;i<5;i++){
    const h=round(r*.35)+pick(Math.max(1,round(r*.29)))
    oval(x+pick(r+1)-Math.floor(r*.5),y+round(r*.15)-round(k*.22*r)+pick(3),h,Math.max(1,round(h*.71)),colors[k])
   }
   for(let i=0;i<r+5;i++)b(x+pick(r*2+1)-r,y+pick(r+3)-round(r*.72),pick(3)+1,1,colors[2+pick(3)])
  }
  for(const sign of [-1,1]){
   for(let i=0;i<6;i++){
    const x=150+sign*(64+i*14),y=144+pick(6),h=22+i*5
    b(x-2,y-h,5,h,'#71465a');b(x-1,y-h,2,h,'#ae785c');b(x-2,y-6,4,6,'#f5e7c8')
    leaf(x,y-h,12+pick(7),i%2);leaf(x+sign*6,y-h-9,11+pick(5),i%2)
   }
   const x=150+sign*132
   b(x-4,61,10,106,'#543d54');b(x-1,76,4,90,'#976155')
   b(x-4,153,10,15,'#cee3ce');b(x-1,153,4,15,'#fff8d7')
   line(x,107,x-25*sign,75,'#594456',5)
   for(const [u,y,r]of [[123,93,16],[106,81,17],[124,69,26],[137,50,22],[146,19,20],[126,38,17],[92,91,12]])leaf(150+sign*u,y,r,1)
   for(let j=0;j<4;j++)leaf(150+sign*(99+14*j),154+pick(5),12+pick(6),0)
   for(let i=0;i<7;i++)leaf(150+sign*(86+i*10),202-pick(13),11+pick(7),1)
   for(let i=0;i<40;i++){
    const u=150+sign*(80+pick(62)),v=179+pick(21),color=[white,'#ffdb5c','#ff8e78'][i%3]
    b(u,v,1,5,'#477b4a');b(u-2,v,5,1,color);b(u,v-2,1,5,color);b(u,v,1,1,'#db7a55')
   }
  }
  // 两只鸽子飞过屋顶。
  for(const [x,y,sd]of [[102,50,1],[119,57,-1]]){
   g.save();g.translate(x,y);g.scale(sd,1)
   line(-6,-4,-1,0,'#547698',2);line(1,0,6,-3,'#547698',2)
   line(-6,-5,-1,-1,white,2);line(1,-1,6,-4,white,2)
   b(-2,-1,6,3,white);b(2,-3,3,3,white);b(4,-2,1,1,ink);b(5,-1,2,1,'#ee9a45')
   g.restore()
  }
  // 六个字逐笔着色，让不同设备的标题字形相同。
  const title=[
   [[1,1,14,1,14,14,1,14,1,1],[5,5,10,5,10,10,5,10,5,5]],
   [[0,1,9,1],[5,2,1,7,8,6],[7,4,9,7],[5,8,5,13],[1,10,9,10],[0,14,9,13],[11,4,11,11],[14,0,14,14,12,14]],
   [[1,3,14,3],[8,0,8,7],[3,7,13,7],[3,10,13,10,13,14,3,14,3,10]],
   [[0,5,6,5],[3,0,3,15],[3,6,0,11],[3,7,6,10],[8,5,15,5],[11,0,11,15],[11,6,6,13],[11,6,15,13]],
   [[0,8,15,8]],
   [[2,4,14,4,14,11,2,11,2,4],[8,0,8,15]]
  ]
  for(const [dy,w,c]of [[2,6,'#398396'],[0,6,white],[0,2,'#284861']]){
   title.forEach((paths,i)=>{
    for(const row of paths)for(let j=2;j<row.length;j+=2){
     const x=87+i*22,y=19+dy
     line(x+row[j-2],y+row[j-1],x+row[j],y+row[j+1],c,w)
    }
   })
  }
  star(73,24,5,'#fff5a2');star(224,31,5,white);star(84,41,2,white);star(213,14,2,'#fff4a8')
  for(const x of [108,192]){
   oval(x,188,26,4,'#d48f71');oval(x,187,18,3,'#b17668')
  }
  pupil(left.form,107.5,185,2.5,false,'photo')
  pupil(right.form,192.5,185,2.5,true,'photo')
  heart(150,102,2);star(149,120,4,'#ffdb65');star(157,119,3,white);star(142,118,2,white)
  for(const [x,y]of [[60,148],[234,142],[82,101],[218,110]])star(x,y,4,'#ffe568')
  g.restore()
  // 小票底栏。无需地点时仍保留校名，不暴露具体坐标和设备信息。
  for(const [x,n]of [[108,left.id],[192,right.id]]){
   plate(x-23,194,46,17,'#b57563',3);plate(x-23,193,46,16,teal,3)
   print(n+' 号',x,201,10.5,milk,37)
  }
  heart(150,204)
  b(17,222,36,1,'#ceaa85');b(247,222,36,1,'#ceaa85')
  for(const [x,d]of [[21,1],[279,-1]]){
   b(x+(d===1?0:-12),217,12,2,'#ec8f73');b(x+(d===1?16:-20),217,4,2,'#eac380')
   star(x+d*35,222,3,'#ec9671')
  }
  print('同游留影 · '+place,150,222.5,11.5,teal,175)
  b(6,237,288,1,'#edcc96')
 }
 function laughFrame(person,t){
  const cycle=Math.sin(t*Math.PI*7.7),kick=Math.max(0,cycle)
  oval(35,69,20,3,'#281e493d')
  pupil(person.form,35,67-round(2*kick),2,false,'laugh',1,round(cycle))
  const y=7-round(3*kick)
  plate(54,y,51,27,ink,4);plate(56,y+2,47,23,milk,3)
  for(let j=0;j<5;j++){b(60-j,y+24+j,9-j,1,ink);b(61-j,y+23+j,6-j,1,milk)}
  print('哈哈！',81,y+13,13,'#a1425d',40)
  star(11,19,3,'#ffce59');star(61,45-round(2*kick),4,'#ffdf55');star(97,38,2,milk)
  plate(57,50,43,16,ink,3);print(person.id+' 号',78.5,58,10,milk,35)
 }
 function fiveFrame(left,right,t,still){
  const smooth=x=>{const n=clamp(x);return n*n*(3-2*n)}
  const up=still?1:smooth((t-.13)/.43)*(1-.93*smooth((t-.94)/.42))
  const pop=still?.42:clamp((t-.52)/.56)
  oval(42,74,24,3,'#281e493d');oval(110,74,24,3,'#281e493d')
  pupil(left.form,42,72,2,false,'five',up)
  pupil(right.form,110,72,2,true,'five',up)
  if(pop>0&&pop<1){
   const n=round(4*Math.sin(Math.PI*pop))
   for(const [dx,dy]of [[0,-1],[-.6,-.8],[.62,-.72],[-.46,.84],[.46,.84]]){
    const r=8+16*pop
    star(76+round(dx*r),32+round(dy*r),Math.max(1,n-1),'#ffdc64')
   }
   star(76,29,n+1,'#ffbe46');star(75,8,n,milk)
  }
  for(const [x,id]of [[41,left.id],[111,right.id]]){
   plate(x-17,72,34,14,ink,2)
   print(id+' 号',x,79,9.5,milk,29)
  }
 }
 return {canvas,g,scene,laughFrame,fiveFrame}
 }
 let photo=null,flight=null
 function stop(){
  if(!flight)return
  const {canvas,raf,timer}=flight
  flight=null
  cancelAnimationFrame(raf);clearTimeout(timer)
  canvas.remove();canvas.width=canvas.height=1
 }
 function release(){
  if(!photo)return
  const p=photo
  photo=null
  window.removeEventListener('keydown',p.key,true)
  p.sheet.remove();p.link.removeAttribute('href')
  if(p.image){p.image.onload=p.image.onerror=null;p.image.removeAttribute('src')}
  if(p.url)URL.revokeObjectURL(p.url)
  p.canvas.width=p.canvas.height=1
 }
 function clear(){stop();release()}
 function gesture(a,b){
  if(photo||document.hidden||(!b&&flight?.five))return
  stop()
  const still=motion(),w=b?152:110,h=b?88:76,art=sheet(w,h,3)
  if(!art)return
  const {canvas,g}=art
  canvas.className=b?'fcFive50':'fcLaugh50'
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',b?a.id+' 号和 '+b.id+' 号击掌':a.id+' 号笑了起来')
  root.append(canvas)
  const state=flight={canvas,five:!!b,raf:0,timer:0}
  const duration=b?1620:1460,start=performance.now()
  let last=-100
  const draw=now=>{
   if(flight!==state)return
   const elapsed=Math.max(0,now-start)
   if(elapsed>=duration||document.hidden){stop();return}
   if(elapsed-last>=38){
    last=elapsed
    const seconds=still?0:elapsed/1000
    g.clearRect(0,0,w,h)
    g.globalAlpha=still?1:Math.min(1,.44+elapsed/130,(duration-elapsed)/200)
    if(b)art.fiveFrame(a,b,seconds,still)
    else art.laughFrame(a,seconds)
   }
   if(!still)state.raf=requestAnimationFrame(draw)
  }
  state.timer=setTimeout(()=>{if(flight===state)stop()},duration+30)
  draw(start)
 }
 function picture(a,b,place){
  clear()
  const art=sheet(300,244,4)
  if(!art)return
  art.scene(a,b,place)
  const {canvas}=art
  const box=tag('section'),frame=tag('div'),tools=tag('div'),note=tag('p','正在冲印…')
  const link=tag('a','保存图片'),close=tag('button','关闭')
  box.className='fcPhoto50';box.setAttribute('role','dialog');box.setAttribute('aria-label','双人合影')
  frame.id='funPrint50';tools.className='fcTools50'
  const label='吉林一中 · '+a.id+' 号和 '+b.id+' 号合影 · '+place
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label)
  link.id='funSave50';link.setAttribute('aria-disabled','true')
  link.download='回到吉林一中-'+a.id+'号与'+b.id+'号.png'
  close.id='funClose50';close.type='button';close.onclick=release
  note.setAttribute('role','status')
  frame.append(canvas);tools.append(link,close,note);box.append(frame,tools)
  const key=e=>{
   if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='Escape'){
    e.stopPropagation();e.preventDefault();release()
   }else if(e.key==='Tab'||box.contains(e.target)&&[' ','Enter'].includes(e.key)){
    // 游戏用 Tab、Space 操作。这里把未取消的默认动作留给浏览器。
    e.stopPropagation()
   }
  }
  const state=photo={key,canvas,sheet:box,link,image:null,url:null}
  root.append(box);window.addEventListener('keydown',key,true)
  const error=()=>{if(state===photo){note.textContent='图片未能导出，可以截图保存。';link.hidden=true}}
  try{
   canvas.toBlob(blob=>{
    if(state!==photo)return
    if(!blob){error();return}
    try{
     // 在点击之前生成链接，保存动作仍由用户本人触发。手机还可直接长按图像。
     const url=state.url=URL.createObjectURL(blob)
     link.href=url;link.removeAttribute('aria-disabled')
     note.textContent='图片只保存在本机'
     const img=state.image=tag('img')
     img.alt=label
     img.onload=()=>{
      if(state!==photo)return
      frame.replaceChildren(img)
      canvas.width=canvas.height=1
      note.textContent='也可以长按图片保存'
     }
     img.src=url
    }catch{error()}
   },'image/png')
  }catch{error()}
 }
 function laugh(id,form){if(valid(id,form))gesture({id,form})}
 function pair(kind,me,peer,place){
  if(!me||!peer||me.id===peer.id||!valid(me.id,me.form)||!valid(peer.id,peer.form))return
  const copy=v=>({id:v.id,form:v.form})
  const [a,b]=[copy(me),copy(peer)].sort((x,y)=>x.id-y.id)
  if(kind==='five')gesture(a,b)
  else if(kind==='photo')picture(a,b,short(place))
 }
 return {laugh,pair,clear}
}
function commonGround41(room,api){
 const gates43=['wss://jl1-songjiang-43.pages.dev/jl42/yard','wss://jl1-yard-42.songjiang-yard-5398ba65.workers.dev/jl42/yard'],codec=jlWire42(),tick=()=>performance.now()
 const byId=new Map(),words=['嗨，同学！','一起走吧','等我一下','去湖边吧','去打球吗','好球！','谢谢你','明天见']
 const labels={full:'校园已满 100 人，空出位置后自动再试',busy:'进校的人有点多，稍等片刻',expired:'正在重新进校',rate:'操作太快，稍后重试',bad:'版本不一致，请刷新页面',origin:'请从校园网站进入',quota:'免费联机额度已用完，北京时间早上 8 点恢复'}
 const badge=$('vBadge41'),button=$('vOpen41'),whole=x=>Number.isSafeInteger(x)&&x>0
 let route43=0,other43=false,changing43=false,opened43=0,drops43=0,slow43=0
 let socket=null,key='',faults=0,sequence=0,revision=0,awaiting=0,intro=null
 let timer,deadline,checkAt=0,sent=0,text='',lastPrint=0,started=false,arrived=false
 let lastState=null,pendingMood=0,inTransit=0,sinceMood=-Infinity,reopen=false
 let hiddenTimer,gap=250,until=0,latest=0,queue=false,falling=false
 const view=onlineMap41(room,{
  ...api,words,status:()=>text,line50:()=>route43?'备用':'主线',busy43:()=>!!socket||changing43,message,retry,change,meet:api.meet,
  solo:()=>{if(!started)return;api.remember?.('solo');stop();tell('已切换到单机。按 9 可重新进校。',2700)}
 })
 const fun50=room.fun50=classNotes50(room,api,view,payload=>{
  if(!started||!room.online||document.hidden||socket?.readyState!==1)return false
  try{socket.send(JSON.stringify(payload));return true}catch{return false}
 },()=>lastState,paint)
 function paint(force=false){
  if(!started)return
  const label=room.online?(falling?'暂离':'在线 '+(room.peers.length+1)):changing43?'换线路':text===labels.quota?'今日单机':text===labels.full?'已满':text===labels.bad?'需刷新':text===labels.origin?'未连接':faults>3?'单机 · 重试':faults?'重连中':'进校中'
  if(badge.textContent!==label){
   badge.textContent=label
   button.title='在线校园　9　'+label
   button.setAttribute('aria-label','在线校园，'+label+'，按 9 展开')
   button.toggleAttribute('data-joined',room.online)
   button.toggleAttribute('data-away',!room.online)
  }
  if(panel==='common41'&&(force||tick()-lastPrint>=265)){
   lastPrint=tick();view.paint()
  }
 }
 function openMap(){
  haltStride();endGlance(true)
  open('common41')
  if(panel==='common41'){$('common41').scrollTop=0;paint(true)}
 }
 function change(n){
  if(!started||![4,5,6].includes(n))return
  api.setModel(n);paint(true);wake();kick()
 }
 function message(n){
  if(!started||!room.public41||!room.online||!whole(n)||n>8)return
  if(document.hidden||api.mayRest?.()===false)return view.notice('暂离中。回到校园地面再打招呼。')
  if(pendingMood||inTransit)return view.notice('在等上一次招呼送达。')
  if(tick()-sinceMood<1550)return view.notice('歇一下，再打招呼。')
  sinceMood=tick();pendingMood=n;kick();close();wake()
 }
 // 默认东门的相同落点向校内展开。只移动新进来的自己；找人和恢复座位仍由本人决定。
 // 仅初次到东门、视线仍向校园内时使用。保留第一个人的视角，第二个人在他面前。
function spaceOut(){
  if(w.fly||w.pose>=0||w.hop||placing||panel||!room.peers.length)return
  const p=db.spots[db.starts['E:1']].p
  const dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
  if(dist2(w.p,p)>.3**2||Math.abs(Math.cos(w.a)+1)>.04)return
  const others=room.peers.filter(u=>u.state[4]!==4&&dist2(p,u.state)<32**2)
  // 快照有两类同学：已站好的人避开实际位置，仍在原点的前来者依次预留空位。
  // 入校回包按先后生成。已用空位与预留数之和不因前几位的首个同步顺序改变。
  let pending=others.filter(u=>dist2(p,u.state)<1.55**2).length
  if(!pending)return
  const probe=Object.create(w),eye=[p[0],p[1],p[2]+1.48]
  // 向内渐宽，过门柱时收窄。相邻排错开，稍微朝向东门弯曲；末排为避障预留。
  const rows=[3,5,7,9,11,11,11,9,9,9,9,9,9,9,9]
  for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i];j++){
   const col=(j%2?1:-1)*Math.ceil(j/2),seed=i*17+j*7
   const depth=3.55+i*1.76-.105*Math.abs(col)+.082*Math.sin(seed)
   const side=col*1.73+(i===0?0:i%2 ? .37 : -.37)+.081*Math.sin(seed*5)
   // 只取精确、同高度、无遮挡的位置。不能让 free 搜索偏移到隔壁同学处。
   const v=probe.free([p[0]-depth,p[1]+side,p[2]],0,.36)
   if(!v||Math.abs(v[2]-p[2])>.41||others.some(u=>dist2(v,u.state)<1.49**2))continue
   if(!probe.rayclear(eye,[v[0],v[1],v[2]+1.47]))continue
   if(--pending)continue
   w.place(v,Math.atan2(p[1]-v[1],p[0]-v[0]),-.125,false,true)
   wake();return
  }
 }
 function forget(){
  view.compass?.off()
  const had=room.peers.length||room.drawn
  room.peers=[];room.drawn=0;room.debugDraw=[];room.latency=null;room.myMood=null
  byId.clear();room.aim41=null;api.clearModels()
  if(had)wake()
 }
 function drop(leave=false){
  fun50.leave(leave)
  clearTimeout(timer);clearTimeout(deadline);clearTimeout(hiddenTimer)
  const s=socket
  socket=null;awaiting=0;intro=null;inTransit=pendingMood=0;queue=false;sinceMood=-Infinity;lastState=null
  if(s){
   s.onclose=s.onmessage=s.onerror=s.onopen=null
   try{if(leave&&s.readyState===1)s.send('{"op":"exit"}');s.close(1000)}catch{}
  }
 }
 function stop(){
  if(!started)return
  const showing=panel==='common41'
  checking53=0;started=arrived=false;drop(true);key=''
  room.public41=room.active=room.online=false;room.self=room.birth=room.stamps=0
  forget();room.mapNotice41=null;api.reset();view.clear()
  button.title='进入在线校园　9';button.removeAttribute('aria-label')
  button.removeAttribute('data-away');button.removeAttribute('data-joined')
  badge.textContent='单机'
  if(showing)close()
 }
 const auth50=identity50()
 let account50=null,take50=false,waiting50=false,asking50=false,open50=0
 const help50=$('accountSheet50')
 const tell50=$('accountHint50'),sign50=$('goLogin50'),change50=$('takeover50'),solo50=$('stay50')
 function hint50(kind){
  if(document.hidden)return
  if(panel==='common41')api.close()
  if(document.pointerLockElement)document.exitPointerLock?.()
  const texts={
   guest:'游客可以单机逛校园。和同学一起玩，请先在首页注册或导入登录备份。',
   occupied:'这个账号已经在线。如果在这里接管，另一台设备会回到单机。两个人同时玩，请分开注册。',
   taken:'账号已在另一台设备进校。本页已转为单机，仍可继续游览。',
   signedout:'本机登录已退出或切换，这一页已转为单机。',
   local53:'暂时读不到本机账号，已转为单机。请回到前台再试。',
   auth:'账号已注销，或本机凭据无法验证。请回首页重新登录。'
  }
  const occupied=kind==='occupied'
  tell50.textContent=texts[kind]||texts.guest
  change50.hidden=!occupied
  sign50.hidden=occupied
  sign50.href=kind==='auth'||kind==='signedout'||kind==='local53'?'../index.html?reauth=1#account':'../index.html?enter='+(document.getElementById('yard')?'pixel':'natural')+'#account'
  if(!help50.open)help50.showModal()
  solo50.focus({preventScroll:true})
 }
 function close50(){if(help50.open)help50.close()}
 function offline50(why){
  open50++;waiting50=asking50=take50=false
  api.remember?.('solo')
  stop()
  if(why!=='occupied')account50=null
  badge.textContent=why==='auth'||why==='signedout'?'注册联机':'单机'
  button.title='单机游览 · 点此查看联机账号'
  hint50(why)
 }
 solo50.onclick=close50
 change50.onclick=()=>{
  close50()
  if(started||!account50||document.hidden)return
  take50=true;api.remember?.('yard');begin50()
 }
 help50.addEventListener('keydown',e=>e.stopPropagation())
 try{
 if('BroadcastChannel'in window){
  const bus50=new BroadcastChannel('jl1-school-50')
  bus50.onmessage=e=>{if(e.data?.op==='signedout'&&((account50?.id===e.data.id&&(started||account50))||waiting50))offline50('signedout')}
 }
 }catch{}

 async function start(interactive=false){
  if(started||room.active||waiting50)return
  const request=++open50
  waiting50=true
  badge.textContent='读账号'
  const row=await auth50.read().catch(()=>null)
  if(request!==open50)return
  waiting50=false
  if(!row){
   badge.textContent='注册联机';button.title='游客单机 · 注册或登录'
   button.setAttribute('aria-label','游客单机，注册或登录后联机')
   api.remember?.('solo')
   if(interactive)hint50('guest')
   return
  }
  account50=row;take50=false;begin50()
  if(interactive&&started)openMap()
 }
 async function proof50(challenge){
  const current=socket,take=take50,who=account50
  take50=asking50=false
  if(!current||!who)return
  try{
   const fresh=await auth50.current53(who)
   if(socket!==current||account50!==who||!started)return
   const proof=await auth50.prove(fresh,take?'replace':'play',challenge)
   if(socket!==current||account50!==who||!started)return
   if(document.hidden){pause();return}
   const pos=api.state()
   if(!codec.legal(pos))return lost('bad')
   const hello={op:'enter',v:42,state:pos,account:who.id,proof,take}
   if(key)hello.ticket=key
   lastState=pos;sent=tick();timeout(13500)
   current.send(JSON.stringify(hello))
  }catch(e){
   if(socket!==current||account50!==who||!started)return
   if(e.message==='signedout'||e.message==='local53')offline50(e.message)
   else if(current.readyState!==1)lost()
   else offline50('auth')
  }
 }
 function begin50(){
  if(started||room.active)return
  started=true;arrived=false;faults=0;drops43=0;other43=changing43=false;text='正在进校…'
  room.public41=room.active=true;room.online=false;room.words=words
  room.peers=[];room.self=room.birth=room.stamps=0;room.reserved=0
  api.reset();room.mapNotice41=view.notice;paint(true);connect()
 }
 function lost(reason=''){
  if(!started)return
  const was=room.online
  drop();room.online=false;forget()
  if(reason==='expired'||reason==='full')key=''
  const offline=navigator.onLine===false||reason==='offline'
  // 连接尚未成功或刚连上就连续掉线时换路。切后台、主动断网和服务器明示的错误不换路。
  const broken=!reason&&!offline&&!document.hidden
  if(!broken)drops43=0
  else if(was)drops43=tick()-opened43<18000?Math.min(8,drops43+1):0
  const hop=broken&&(!was||drops43>=2)
  changing43=hop&&!other43
  if(hop)route43=1-route43
  other43=changing43
  if(changing43){
   text='正在换一条线路进校…';paint(true)
   const wait=was?Math.min(20000,460*2**(drops43-2)):80
   timer=setTimeout(connect,wait+Math.random()*140)
   return
  }
  faults=Math.min(faults+1,12)
  text=labels[reason]||(offline?'网络已断开，联网后自动进校':was?'连接中断，正在自动重连':'两条线路都未接通，试试切换 Wi-Fi 或流量')
  if(reason==='quota')until=Date.now()+86400000-Date.now()%86400000+3000
  if(!document.hidden&&!panel&&(was||faults===1))tell(text+'　·　可继续单人游览',3000)
  paint(true)
  if(reason==='origin'||reason==='bad')return
  const delay=reason==='expired'?140:reason==='full'?13000:reason==='rate'?4500:Math.min(35000,740*2**(faults-1))
  if(!document.hidden)timer=setTimeout(connect,Math.max(until-Date.now(),delay)+Math.random()*(delay>3000?2300:320))
 }
 function retry(){
  if(!started||room.online||document.hidden||socket)return
  if(until>Date.now()){view.notice(labels.quota);return}
  clearTimeout(timer);faults=0;drops43=0;other43=changing43=false;text='正在进校…';paint(true);connect()
 }
 function timeout(ms){
  clearTimeout(deadline)
  const s=socket
  deadline=setTimeout(()=>{
   if(!s||socket!==s)return
   if(s.readyState===0)slow43|=1<<route43
   lost()
  },ms)
 }
 function connect(){
  if(!started||document.hidden||socket)return
  if(until>Date.now()){timer=setTimeout(connect,until-Date.now()+100);return}
  until=0
  if(location.origin!=='https://cs-yb633.github.io'||window.top!==window)return lost('origin')
  if(navigator.onLine===false)return lost('offline')
  let s
  changing43=other43
  text=changing43?'正在换一条线路进校…':arrived?'正在重新进校…':'正在进校…'
  try{s=socket=new WebSocket(gates43[route43]);s.binaryType='arraybuffer'}catch{return lost()}
  paint(true)
  sequence=0;gap=250;sent=latest=0;falling=false
  s.onopen=()=>{
   if(socket!==s)return
   if(document.hidden){pause();return}
   asking50=true;timeout(13500)
   try{s.send('{"op":"knock","v":50}')}catch{lost()}
  }
  s.onmessage=e=>{if(socket===s)read(e.data)}
  s.onerror=s.onclose=()=>{if(socket===s)lost()}
  // 两条路都试过后，给慢热的线路一次完整的建连机会。始终只保留一个连接。
  timeout(slow43&(1<<route43)?14000:other43?8500:4900)
 }
 function soon(ms){
  clearTimeout(timer)
  if(started&&room.online&&!document.hidden)timer=setTimeout(sample,Math.max(8,ms))
 }
 function kick(){
  if(!started||!room.online)return
  queue=true
  if(!awaiting)soon(Math.max(0,sent+180-tick()))
 }
 // 不变时只发低频保活。按服务端建议的间隔采样移动，换装、挥手和暂停可以插队。
 function sample(){
  if(checking53&&!document.hidden)return
  if(!socket||socket.readyState!==1||!room.online||awaiting)return
  const at=tick(),elapsed=at-sent
  if(at-latest>9200&&lastState?.[4]!==4)return lost()
  const pos=api.state()
  if(!codec.legal(pos))return lost('bad')
  const away=pos[4]===4,last=lastState
  const urgent=queue||last&&((last[4]===4)!==away||pos[5]!==last[5]||pos[6]!==last[6])
  const moving=pos[4]!==0&&pos[4]!==3&&!away
  const changed=!last||pos.some((v,i)=>v!==last[i])
  const pureTurn=changed&&last&&pos.every((v,i)=>v===last[i]||i===3)
  // 全校仍以一张地图互见。没有同学在周围时，走路只需赶上远处地图的秒拍。
  const near=(moving||changed)&&room.peers.some(p=>(pos[0]-p.state[0])**2+(pos[1]-p.state[1])**2<52**2)
  const resting=moving&&!changed&&pos[4]===5
  const wait=urgent?180:moving||changed?Math.max(gap,resting?1080:!near?810:pureTurn?490:0):8600
  if(!document.hidden&&elapsed+2<wait){
   const left=wait-elapsed,period=moving?Math.min(180,gap):102
   return soon(left<period+52?left:period)
  }
  const packet={op:'step',seq:++sequence,state:pos}
  if(pendingMood&&!away&&at-sinceMood<2300)packet.mood=pendingMood
  else if(pendingMood&&!document.hidden)tell('刚才的招呼没能发出，稍后可以再试。',2100)
  inTransit=packet.mood||0;pendingMood=0;queue=false
  lastState=pos;sent=at;awaiting=sequence;timeout(7800)
  if(away&&!falling){falling=true;forget();paint(true)}
  if(!away)falling=false
  try{socket.send(JSON.stringify(packet))}catch{lost()}
 }
 function latency(elapsed){
  room.latency=Math.round(room.latency==null?elapsed:room.latency*.76+elapsed*.24)
 }
 function read(raw){
  const at=tick()
  if(raw instanceof ArrayBuffer){
   const frame=codec.unpack(raw)
   if(!frame||frame.first!==!room.online||frame.first&&!intro)return lost('bad')
   latest=at;gap=frame.gap;room.gap42=gap
   if(frame.first){
    clearTimeout(deadline);latency(at-sent);faults=0;other43=changing43=false;opened43=at
    room.online=true;text='已进入在线校园'
    room.self=intro.self;room.birth=intro.birth;key=intro.ticket
   }
   if(frame.first)fun50.arrive(intro)
   if(!falling)accept(frame,at)
   if(frame.first){
    intro=null
    if(document.hidden)pause()
    else soon(100)
   }
   return
  }
  let data
  if(typeof raw!=='string'||raw.length>512)return lost('bad')
  try{data=JSON.parse(raw)}catch{return lost('bad')}
  if(!room.online&&asking50&&auth50.nonce(data?.challenge)){proof50(data.challenge);return}
  if(['occupied','taken','signedout','auth'].includes(data?.error))return offline50(data.error)
  if(data?.error)return lost(Object.hasOwn(labels,data.error)?data.error:'bad')
  if(!room.online){
   if(intro||data?.v!==42||!codec.slot(data.self)||!whole(data.birth)||data.limit!==100||
     typeof data.resumed!=='boolean'||typeof data.ticket!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(data.ticket)||!codec.whole(data.stamps,15))return lost('bad')
   // 新凭据自服务端回执起已生效。首个位置包到达前切屏也能续接。
   key=data.ticket;intro=data;return
  }
  if(typeof data?.fun==='string'){fun50.received(data);return}
  if(codec.whole(data?.award,15)){
   api.stamps.received(data.award,null,false);paint(true);return
  }
  if(!Array.isArray(data)||data.length!==3||!awaiting||data[0]!==awaiting||!codec.whole(data[1],15)||!codec.whole(data[2],2000)||data[2]<200)return lost('bad')
  awaiting=0;gap=data[2];room.gap42=gap;clearTimeout(deadline)
  const elapsed=at-sent
  latency(elapsed)
  if(inTransit&&!document.hidden&&api.mayRest?.()!==false){
   if(elapsed<2700){room.myMood=[inTransit,at];tell('我　·　'+words[inTransit-1],1640);wake()}
   else tell('网络慢，刚才的招呼延迟了。',1900)
  }
  inTransit=0
  if(api.stamps.received(data[1],null,false))paint(true)
  if(lastState[4]===4)latest=at
  if(document.hidden){
   if(lastState[4]!==4)sample()
  }else soon(queue?180-elapsed:Math.min(96,gap-elapsed))
 }
 function accept(frame,at){
  const first=frame.first,changed=[]
  let hello='',sign=null,min=32
  // 位图确认同学仍在。省略的静止位置不生成动作样本，不让聊天气泡的年龄倒退。
  for(const [id,p] of byId){
   if(!frame.present(id)){changed.push(p);byId.delete(id);continue}
   if(p.state[4]===0||p.state[4]===3){
    const delta=at-p.stamp
    if(p.mood){
     p.mood[2]+=Math.max(0,delta)
     if(p.mood[2]>=4000){delete p.mood;changed.push(p)}
    }
    p.stamp=at
   }
  }
  for(const next of frame.rows){
   if(next.id===room.self)continue
   const old=byId.get(next.id),current=old?.birth===next.birth,st=next.state
   const fresh=next.mood&&(!current||next.mood[1]!==old.mood?.[1])
   const d=Math.hypot(st[0]-w.p[0],st[1]-w.p[1],st[2]-w.p[2])
   if(!current||at-old.stamp+old.age>=2700||fresh||!!next.mood!==!!old.mood||st.some((n,i)=>n!==old.state[i]))changed.push(next)
   if(!fun50.silenced(next)&&current&&d<min&&(fresh||old.state[5]!==st[5])){
    min=d;sign=old.state[5]!==st[5]?next:null;hello=next.id+' 号同学'+(fresh?'　·　'+words[next.mood[0]-1]:'挥了挥手')
   }
   next.seq=++revision;next.stamp=at
   byId.set(next.id,next)
  }
  if(changed.length||first||frame.rows.length){
   room.peers=Array.from(byId.values())
   fun50.sync()
  }
  if(frame.rows.length)room.settle41?.()
  const card=api.stamps.received(first?intro.stamps:room.stamps,sign,first)
  if(first){
   if(!intro.resumed&&!arrived)spaceOut()
   arrived=true
   if(!panel&&!document.hidden)tell(intro.resumed?'已重新进校':'已进校　·　按 9 找同学、集章或切回单机',3500)
  }else if(!card&&hello&&!panel&&!document.hidden&&at-checkAt>1700){checkAt=at;tell(hello,1600)}
  if(view.compass?.current&&(!byId.has(view.compass.current.id)||document.hidden))view.compass.off()
  if(first||changed.length)api.refresh(changed)
  paint(first||card)
 }
 function pause(){
  clearTimeout(timer);clearTimeout(hiddenTimer)
  if(room.online&&!awaiting)sample()
  if(!room.online&&socket){drop();return}
  hiddenTimer=setTimeout(()=>{
   if(!started||!document.hidden)return
   drop();room.online=false;forget();text='暂时离开';paint(true)
  },4400)
 }
 // 休眠标签可能漏收退出通知。恢复前台后等本机核对结束，再发送移动。
 let checkSeq53=0,checking53=0
 async function resume53(restore=false){
  const who=account50,request=open50
  if(document.hidden||!started||!who)return
  const seq=++checkSeq53
  checking53=seq
  const current=()=>seq===checking53&&request===open50&&started&&who===account50
  try{
   await auth50.current53(who)
   if(!current())return
   checking53=0
   if(document.hidden)return
   clearTimeout(hiddenTimer)
   if(restore&&!socket)connect()
   else if(room.online)kick()
  }catch(e){
   if(!current())return
   checking53=0
   offline50(e.message==='signedout'?'signedout':'local53')
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(!started)return
  if(document.hidden){checking53=0;pause()}
  else void resume53(true)
 })
 window.addEventListener('focus',()=>{if(started&&!document.hidden&&!checking53&&socket)void resume53()})
 window.addEventListener('online',retry)
 window.addEventListener('offline',()=>{if(started)lost('offline')})
 window.addEventListener('pagehide',e=>{if(started){reopen=e.persisted;stop()}})
 window.addEventListener('pageshow',()=>{if(reopen){reopen=false;start()}})
 return {start,stop,kick,paint,openMap,change,locate:p=>{if(room.public41&&room.online&&(room.people50??room.peers).includes(p)){openMap();view.choose(p)}},clear:()=>view.clear(),notice:s=>view.notice(s)}
}

// 两个游戏页面共用同一份地点表。手动切页时暂借本标签页保存一次落点。
// 不保存线上身份、邀请、同学、装扮照片或外部输入，站点和地址栏里没有位置参数。
function changeView41(room,api){
 const flat=!!$('guide41')&&!!$('yard')
 const KEY='JL41-view-transfer',link=$('commonView41'),canMove=()=>!w.hop&&!w.fly&&!placing
 const dest=flat?'campus':'pixel',caption=flat?'换到原画':'换成像素'
 const scene=flat?'pixel':'campus'
 // 仅手动切换才改写当前条目，刷新与故障重试沿用选择。下一次直接进站仍会自动同校。
 function remember(mode){
  const key='online',value=mode==='solo'?'0':'1'
  const other='visit'
  args.delete(other);args.set(key,value)
  try{
   const u=new URL(location.href)
   u.searchParams.delete(other);u.searchParams.set(key,value)
   if(u.href!==location.href)history.replaceState(history.state,'',u.href)
  }catch{}
 }
 function target(){
  const url=new URL('../'+dest+'/',location.href)
  const params=url.searchParams
  params.set('start','go');params.set('quality','0');params.set('hz','30')
  if(flat)params.set('art','natural')
  else params.set('map','ready')
  params.set('v','54')
  params.set('online',room.active?'1':'0')
  return url
 }
 function transfer(){
  const url=target(),time=Date.now()
  try{
   sessionStorage.removeItem(KEY)
   const a=w.pose>=0?db.actions[w.pose]:null,p=(w.rest?.p||a?.foot||w.p).slice()
   if(canMove()&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[2])<755){
    const note={from:scene,t:time,p,yaw:w.a,pitch:w.pitch||0,seat:a?.type==='seat'?w.pose:-1,form:api.model()}
    sessionStorage.setItem(KEY,JSON.stringify(note))
    url.searchParams.set('transfer','1')
   }
  }catch{}
  // 同一趟换视角留一个历史条目。切回单机后，后退不会复活换页前的在线身份。
  location.replace(url.href)
 }
 async function resume(){
  if(args.get('transfer')!=='1'||window.parent!==window)return
  let note
  try{
   const url=new URL(location.href)
   url.searchParams.delete('transfer');history.replaceState(history.state,'',url.href)
   const value=sessionStorage.getItem(KEY)
   sessionStorage.removeItem(KEY)
   if(!value||value.length>400)return
   note=JSON.parse(value)
  }catch{return}
  if(note?.from!==dest||!Number.isInteger(note.t)||Math.abs((performance.timeOrigin||Date.now()-performance.now())-note.t)>40000||
     !Array.isArray(note.p)||note.p.length!==3||!note.p.every(Number.isFinite)||
     Math.abs(note.p[0])>570||Math.abs(note.p[1])>440||note.p[2]<-3||note.p[2]>755||
     !Number.isFinite(note.yaw)||Math.abs(note.yaw)>10000||!Number.isFinite(note.pitch)||
     !Number.isSafeInteger(note.seat)||![4,5,6].includes(note.form))return
  const p=w.free(note.p,1.2)
  if(!p||Math.abs(note.p[2]-p[2])>1)return
  const seat=db.actions[note.seat],good=seat?.type==='seat'&&seat.foot&&
   Math.hypot(...seat.foot.map((v,i)=>v-p[i]))<3.5&&seat.r===w.room(p)?.id
  await goto(p,note.yaw,Math.max(-.88,Math.min(.88,note.pitch)),false,false,good?note.seat:-1)
  api.setModel(note.form)
 }
 link.textContent=caption
 link.onclick=transfer
 if(flat){
  $('large').onclick=e=>{e.preventDefault();transfer()}
 }
 function update(){
  if(!flat)return
  const away=room.public41
  const court=new URL($('court').href)
  court.searchParams.set('from','pixel')
  court.searchParams.set('online',away?'1':'0')
  $('court').href=court.href
  $('large').href=target().href
  $('travelNote41').textContent=away?'换到 3D 会保留落点，重新进校。离开本页会清空这次的在线印章。':'换到 3D 后仍是单机。想见其他人，点「单机」或按 9 进校。'
 }
 return {resume,update,remember}
}

// 独立同游版。会话凭据只在本页内存中，房号由玩家转告，不进入网址或存档。
const schoolTrip41=(()=>{
 const tag='visitPanel41',el=name=>$('v'+name+'41')
 const room=window.JLVisit41={active:false,public41:false,stamps:0,reserved:0,peers:[],drawn:0,debugDraw:[],self:0,online:false,latency:null}
 const local=false
 const states=['站着','走路','跑步','坐着','暂离','戏水','跳跃']
 let gestureId=0,model=5,previous=null,lastWave=-Infinity
 let hand=null
 const now=()=>performance.now()
 function refreshScene(changed){
  if(!ready||panel||suspend())return
  if(room.public41&&room.inView41&&changed){
   if(!changed.some(p=>room.inView41(p.state)||room.debugDraw.some(q=>q.id===p.id)||room.waiting52?.some(q=>q.id===p.id)))return
  }else if(!room.public41){
   const radius=renderer.q===0?58:88
   if(!room.drawn&&!room.peers.some(p=>p.state[4]!==4&&Math.hypot(p.state[0]-w.p[0],p.state[1]-w.p[1])<radius))return
  }
  if(pace.inactive){pace.rest=false;pace.last=now();pace.still=0;return}
  wake()
 }
 function status(message){plaza?.notice(message)}
 const guarded=()=>!flags.active||atCover||placing||!!w.fly||!!court?.active||!!court?.pending||!!playing&&!playing.room||!!folio?.on||!!atelier?.visible||!!souvenir?.active||!!graduation.busy||!!graduation.proof||!!flags.paused||!!renderer?.gl.isContextLost()||visit41.moving()||['wardrobe','writer','piano','rFind','rExtra'].includes(panel)||!$('sPlay41').hidden
 const suspend=()=>document.hidden||guarded()
 const stamps=ridePost41(room,el,tag,wave,suspend)
 const packed=(v,lo,hi,m=100)=>Math.round(Math.min(hi,Math.max(lo,v))*m)/m
 function state(){
  const away=suspend(),at=now(),[x,y,z]=w.p,prev=previous
  if(away){
   previous=hand=null
   return [0,0,0,0,4,gestureId,model]
  }
  const step=prev?Math.hypot(x-prev.x,y-prev.y):0
  const vel=step<4&&prev?step/Math.max(.065,(at-prev.at)*.001):0
  previous={x,y,at}
  const mode=w.pose>=0?3:w.hop?6:shoal?.swimming?5:vel>3.08?2:vel>.29?1:0
  const facing=mode===3?db.actions[w.pose].a:w.a
  if(hand){
   // 上个包未确认时不要把旧动作挪到新的地点。只发一次近处、未过期的挥手。
   if(mode<=3&&at-hand.time<=990&&Math.hypot(x-hand.p[0],y-hand.p[1],z-hand.p[2])<=2.4&&stamps.spot(w.p)===hand.stop)
    gestureId=(gestureId+1)%65536
   hand=null
  }
  return [packed(x,-570,550),packed(y,-440,440),packed(z,-3,755,1000),packed(Math.atan2(Math.sin(facing),Math.cos(facing)),-3.15,3.15,1000),mode,gestureId,model]
 }
 function place(peer){
  const [x,y,z,,mode]=peer.state
  if(mode===4||peer.age+now()-peer.stamp>=2700)return mode===4?'暂时离开':'等同学回来'
  const distance=Math.hypot(w.p[0]-x,w.p[1]-y),above=z-w.p[2]
  const delta=Math.atan2(y-w.p[1],x-w.p[0])-w.a
  const sides=['前方','左前方','左侧','左后方','身后','右后方','右侧','右前方']
  const index=angle=>((Math.round(angle*4/Math.PI)%8)+8)%8
  const side=$('yard')&&$('guide41')?['东','东北','北','西北','西','西南','南','东南'][index(Math.atan2(y-w.p[1],x-w.p[0]))]+'边':sides[index(delta)]
  const loc=w.cameraRoom([x,y,z+1.35])
  const b=loc?.k
  const name=b&&/^T[123]$/.test(b)?b.slice(1)+' 号楼':({G:'综合楼',D:'食堂',P:'圆厅',L:'图书馆',X:'实验楼',R:'体艺中心',B:'蓝顶球馆',K:'魁星楼'})[b]||db.buildings?.[b]?.name
  const spot=name&&loc.f?name+' '+loc.f+' 层':Math.abs(above)>2.2?(above>0?'高处':'低处'):null
  const dir=distance<1.4?(Math.abs(above)>2.2?(above>0?'楼上':'楼下'):'就在身边'):side+' '+Math.round(distance)+' 米'
  return [spot,dir,states[mode]].filter(Boolean).join(' · ')
 }
 async function meet(id,birth){
  if(!room.active||!room.online||placing||panel!==(room.public41?'common41':tag))return
  const p=(room.people50??room.peers).find(v=>v.id===id&&v.birth===birth)
  if(!p||p.state[4]>=4||p.age+now()-p.stamp>=2700)return status('等同学站稳后再试。',true)
  const [x,y,z,yaw]=p.state
  // 由本人点选，校验游戏的站立面与可达高度。任何远端数据都不能直接设置本地相机。
  let target=null
  for(const radius of (p.state[4]===3?[1.84,2.34,1.32,.88]:[3.25,2.47,1.8,1.28,.87])){
   for(const delta of [0,.75,-.75,1.44,-1.44,Math.PI,2.36,-2.36]){
    const a=yaw+delta
    const v=w.free([x+radius*Math.cos(a),y+radius*Math.sin(a),z],.53)
    if(!v||Math.abs(v[2]-z)>.72||Math.hypot(v[0]-x,v[1]-y)<.66)continue
    const next=w.cameraRoom([v[0],v[1],v[2]+1.4]),rr=w.cameraRoom([x,y,z+1.4])
    if(next?.id!==rr?.id||room.peers.some(u=>u!==p&&u.state[4]!==4&&u.age+now()-u.stamp<2700&&Math.hypot(...v.map((n,i)=>n-u.state[i]))<1.06))continue
    target=v;break
   }
   if(target)break
  }
  if(!target)return status('身边没有合适的落脚处，请同学在开阔位置等一下。',true)
  try{
   haltStride();endGlance(true)
   const h=Math.hypot(x-target[0],y-target[1])
   if(room.public41)room.aim41={id,birth,until:now()+18000}
   const pitch=Math.max(-.56,Math.min(.31,Math.atan2(z-target[2]-(p.state[4]===3?.724:.592),h)))
   await goto(target,Math.atan2(y-target[1],x-target[0]),pitch)
   if(!placing&&!panel)tell('到了 '+id+' 号同学附近　·　'+(flags.touch?'点在线人数可以挥手':cast.third?'按 V 换视角，按 R 返回':'按 X 挥手，按 R 返回'),2200)
  }catch{tell('这里还没加载好，请稍后重试。')}
 }
 function wave(){
  if(panel===tag||panel==='common41')close()
  if(room.active&&room.online){
   if(now()-lastWave<580)return
   if(suspend()||w.hop||shoal?.swimming)return tell('请在地面站稳或坐好再挥手。')
   lastWave=now()
   hand={time:lastWave,p:w.p.slice(),stop:stamps.spot(w.p)}
   plaza.kick()
   if(w.pose>=0||!cast.third){
    tell(w.pose>=0?'坐在这里向同学挥手':'你向同学挥了挥手')
    return
   }
  }
  gesture('wave')
 }
 function show(){
  if(placing||!ready||!flags.active||court?.active||court?.pending||folio?.on||!$('sPlay41').hidden||visit41.moving())return
  if(!room.public41){view.remember('yard');start(true)}
  if(room.public41)plaza.openMap()
 }
 document.addEventListener('keydown',e=>{
  if(panel!==(room.public41?'common41':tag)||!room.active||!room.online||e.code!=='KeyX'||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)wave()
 },true)
 let plaza,launched=false
 function setModel(n){
  model=n;el('Style').value=String(n)
 }
 function resetPublic(){
  previous=hand=null;lastWave=-Infinity;gestureId=0;stamps.reset()
  setModel(+el('Style').value||5)
 }
 const view=changeView41(room,{model:()=>model,setModel})
 function start(interactive=false){
  if(room.active||!ready)return
  plaza??=commonGround41(room,{
   local,meet,place,wave,close,state,stamps,model:()=>model,setModel,
   remember:view.remember,reset:resetPublic,refresh:refreshScene,mayRest:()=>!guarded(),
   clearModels:()=>{cast?.clearVisit41?.()},
  })
  plaza.start(interactive)
 }
 function launch(){
  if(launched||!ready||!flags.active||placing)return
  launched=true
  if(args.get('online')!=='0'&&window.parent===window)start()
  else el('Badge').textContent='单机'
 }
 return {show,wave,launch,focus:p=>plaza?.locate(p),resume:view.resume,refreshView:view.update,model:()=>model,change:n=>plaza?.change(n),close:()=>{
  plaza?.clear()
 }}
})()

// 三维画面的临时气泡。只给近景、没有隔墙且没有被更近的人挡住的同学挂牌。
function otherLabels41(){
function pixelKids41(){
 const paint={
  '#':'#382f46',m:'#794643',r:'#ed8878',p:'#ffbf9b',s:'#ffd4aa',S:'#ffe8bd',q:'#d38972',
  w:'#fffef0',c:'#fff5d2',y:'#ffdb77',i:'#493148',
  A:'#cf8857',a:'#a06246',b:'#77433e',h:'#553448',
  u:'#b7dcf5',U:'#93b7ed',j:'#7691ca',J:'#526398',n:'#394b7a',v:'#e8f4ff'
 }
 // 图案居中。仅在初始化时把同色的连续像素合并成横条。
 function sprite(rows,pal){
  const spans=[]
  for(let y=0;y<rows.length;y++){
   const row=rows[y],offset=row.length>>1
   for(let x=0;x<row.length;){
    const key=row[x],color=pal[key],start=x
    while(row[x]===key)x++
    if(color)spans.push(start-offset,y,x-start,color)
   }
  }
  return spans
 }
 function blit(g,s,x,y,edge=Infinity){
  for(let i=0;i<s.length;i+=4){
   if(s[i+1]+y>=edge)return
   g.fillStyle=s[i+3]
   g.fillRect(s[i]+x,s[i+1]+y,s[i+2],1)
  }
 }
 // 每组从南、东南、东、东北到北。侧转时远眼藏进额头，后脑只留斑点与轮廓。
 const frog=[
  [
   '..####.....####..',
   '.#lwwl#####lwwl#.',
   '.#lwgglllllggwl#.',
   '.#ggggggggggggg#.',
   '.#ggllgggggllgg#.',
   '#lgggggggggggggg#',
   '#ggggggggggggggg#',
   '#ggggggggggggggg#',
   '#grrgggggggggrrg#',
   '#dppggigggiggppd#',
   '.#dgccciiicccgd#.',
   '..#dcccccccccd#..',
   '...##ttttttt##...',
   '.....#######.....'
  ],
  [
   '....####....###..',
   '...#lwwl####lwl#.',
   '..#glgggllllggg#.',
   '.#ggggggggggggg#.',
   '.#glgggggllgggl#.',
   '#lgldggggggggggg#',
   '#ggggggggggggggg#',
   '#ggggggggggggggg#',
   '#gdgggrrrggggggr#',
   '#dggggppggigggig#',
   '.#ddgggcccciiic#.',
   '..#ddgcccccccc#..',
   '...##dtttttt##...',
   '.....#######.....'
  ],
  [
   '........####.....',
   '......##lwwl##...',
   '...###llgggggl#..',
   '..#lwlgggggggg#..',
   '.#llgggggggggg#..',
   '.#ggggggggggggg#.',
   '.#gddggggggggggg#',
   '.#gggggggggggggg#',
   '.#gggdggrrrggggg#',
   '.#ddggggppgggiii#',
   '..#ddgggggcccccc#',
   '...#dddggcccccc#.',
   '....##ddttttt##..',
   '......#######....'
  ],
  [
   '.....###..####...',
   '....#lwl##lwwl#..',
   '...#lggllllggg#..',
   '..#lllgggggggg#..',
   '.#llggggggggggg#.',
   '#lgggggggggggggg#',
   '#ggggddggggggggg#',
   '#ggggdggdggggggg#',
   '#dggggggggggggrr#',
   '#ddgggggggggggg#.',
   '.#ddgggggggggdc#.',
   '..#ddddggggddt#..',
   '...##ddddddd##...',
   '.....#######.....'
  ],
  [
   '..####.....####..',
   '.#lwwl#####lwwl#.',
   '.#llgglllllggll#.',
   '.#ggglllllllggg#.',
   '.#glggggggggggg#.',
   '#lgggggggggggggg#',
   '#ggggddggggggggg#',
   '#ggggdgggddggggg#',
   '#gggggggggdggggg#',
   '#ddgggggggggggdd#',
   '.#dgggggggggggd#.',
   '..#dddgggggddd#..',
   '...##ddddddd##...',
   '.....#######.....'
  ]
 ]
 const pupil=[
  [
   '......###......',
   '....##AAA###...',
   '...#aAAaAAaa#..',
   '..#aHaAAaAaaa#.',
   '.#aAaahaaahab#.',
   '#aaaahsbaabhab#',
   '#aahhssshhssab#',
   '#ahssssssssssh#',
   '#bsssssssssssb#',
   '#qsssssssssssq#',
   '#psrrmsssmrrsp#',
   '.#psssmmmsssp#.',
   '..##ppssspp##..',
   '....#######....'
  ],
  [
   '......###......',
   '....##AAA###...',
   '..##aAAaAAaa#..',
   '.#aHaAAaAaaaa#.',
   '.#aAaaaahaaah#.',
   '#aaaaaahsbbaab#',
   '#abaahhsssshhs#',
   '#bbbhsssssssss#',
   '#bpphsssssssss#',
   '#bsqssssssssss#',
   '.#ppssrrmsssmr#',
   '..#ppssssmmms#.',
   '...##ppsssspp#.',
   '.....########..'
  ],
  [
   '.....###.......',
   '...##AAA###....',
   '..#aAAaAAaa#...',
   '.#aHaAAaAaaa#..',
   '#aaAaaaaaaaaa#.',
   '#aaaaaaabbaaab#',
   '#aabaaabsshhaa#',
   '#baabbbhsssshb#',
   '#bbppphssssss#.',
   '#bbsqpssssssss#',
   '.#bppssrrsssss#',
   '..#bhpsssssmm#.',
   '...##ppppssp#..',
   '.....#######...'
  ],
  [
   '.....###.......',
   '...##AAA###....',
   '..#aAAaAAaa#...',
   '.#aHaAAaAaaa#..',
   '#aaAaaaaaaaaa#.',
   '#aaaaaaaaaaaaa#',
   '#aaaaaabaaabbb#',
   '#bbaabaabbbbah#',
   '#bbbabbbbpphss#',
   '.#bbbbbbbsqpss#',
   '.#bhbbhbbppss#.',
   '..#hhbhhhpss#..',
   '...##hhpppp#...',
   '.....######....'
  ],
  [
   '......###......',
   '....##AAA##....',
   '..##aAAaAAa##..',
   '.#aHaAAaAaaaa#.',
   '#aaAaaaaaaaaaa#',
   '#aaaaaaaaaaaaa#',
   '#abaaabaaaabaa#',
   '#bbaabaabaaabb#',
   '#pbbabbabbbabp#',
   '#phbbbbbbbbbhp#',
   '.#hhbbhbhbbhh#.',
   '..#hhhbhbhhh#..',
   '...##hppph##...',
   '.....#####.....'
  ]
 ]
 const jacket=[
  ['..#######..','.#JjvwvjJ#.','#UJJuwuJJU#','#UUJvnvJUU#','#UuUUnUUyU#','#UUUUnUUUU#','#jUUUnUUUj#','.#JJJnJJJ#.','..#######..'],
  ['..#######..','.#JjjvwwJ#.','#jUJJJuvJU#','#UUUJJUvJU#','#UuUUyJnUU#','#jUUUUUnUU#','#jUUUUUnUj#','.#JJJJJnJ#.','..#######..'],
  ['..#####..','.#jJJJv#.','#JUuUJUU#','#jUUUJUU#','#jUUUUnU#','#jUUUUnj#','#jjUUUjJ#','.#JJJJJ#.','..#####..'],
  ['..#######..','.#JjjjJJJ#.','#jJJJJJJUU#','#UuuuvvUUU#','#UUUUUUUUU#','#jUUUUUUUj#','#jjUUUUUUj#','.#JJJJJJJ#.','..#######..'],
  ['..#######..','.#JjuuujJ#.','#UJJJJJJJU#','#UuvvvvvuU#','#UUUUUUUUU#','#jUUUUUUUj#','#jjUUUUUjj#','.#JJJJJJJ#.','..#######..']
 ]
 const belly=[
  ['..#######..','.#ggtttgg#.','#ggcccccgg#','#gcccccccg#','#gccwwwccg#','#dcccccccd#','#dtccccctd#','.#dtttttd#.','..#######..'],
  ['..#######..','.#ggggttt#.','#ggggccccc#','#gggcccccc#','#gggcwwwcc#','#dggcccccc#','#dggtcccct#','.#dddtttt#.','..#######..'],
  ['..#######..','.#ggggggt#.','#gggggggct#','#gggggggcc#','#gggggggcc#','#dggggggcc#','#dgggggdct#','.#dddddtt#.','..#######..'],
  ['..#######..','.#ggggggg#.','#glggggggg#','#gggddgggg#','#gdggggggg#','#dgggggggg#','#ddggggggd#','.#ddddddd#.','..#######..'],
  ['..#######..','.#ggggggg#.','#ggggggggg#','#ggddggggg#','#gggggddgg#','#dgggggggd#','#ddgggggdd#','.#ddddddd#.','..#######..']
 ]
 function costume(id){
  const raw=id===5,boy=id===6
  const p={...paint,...(raw?{l:'#fff5a8',g:'#ffdf77',d:'#eca452',t:'#ffd889'}:
    {l:'#daf6a5',g:'#b3e699',d:'#71b080',t:'#efdc9b'})}
  const make=a=>sprite(a,p)
  return {
   farFace:(boy?[
    ['...#####...','..#aAAaa#..','.#aAaaaab#.','.#aa#ppab#.','.#p#sp#sp#.','.#prpsspr#.','..#ppipp#..','...#####...'],
    ['...#####...','..#aAAaa#..','.#aAaaaab#.','.#aaaappb#.','.#baapp#p#.','..#abrppp#.','...#bppp#..','....####...'],
    ['...#####...','..#aAAaa#..','.#aAaaaab#.','.#aaaaaab#.','.#aaaaabb#.','..#bbbbh#..','..#hbhhh#..','...#####...']
   ]:[
    ['..##...##..','.#ll###ll#.','.#w#ggg#w#.','.##wgggw##.','#ggggggggg#','#grgg#gggr#','.#gcccccgg#','..##ddd##..'],
    ['...##..##..','..#gl##ll#.','..#gggw#w#.','.#gggggwg#.','.#ddgggggg#','.#ggggrgg##','..#dggccc#.','...######..'],
    ['..##...##..','.#ll###ll#.','.#lgggggg#.','.#ggggggg#.','#ggggggggg#','#ggggggggg#','.#dgggggd#.','..#######..']
   ]).map(make),
   farBody:make(raw?['.#####.','#ggcgg#','#gcccg#','#dcccd#','.#####.']:['.#####.','#uJwJu#','#uUnUU#','#jUUUj#','.#####.']),
   face:(boy?pupil:frog).map(make),torso:(raw?belly:jacket).map(make),
   cuff:make(raw?['.##.','#ll#','#gg#','#dg#','.##.']:['.##.','#uU#','#Uj#','#jJ#','#Jn#','.##.']),
   hand:make(boy?['.##.','#Ss#','#sp#','.##.']:['.##.','#ll#','#gd#','.##.']),
   palm:make(boy?['.###.','#sSs#','#SsS#','#pss#','.###.']:['.###.','#llg#','#lgl#','#dgg#','.###.']),
   leg:make(raw?['#gg#','#gg#','#dd#','#dg#']:['#Jn#','#uj#','#uJ#','#Jn#']),
   toe:make(raw?['.###.','#lgg#','#ggd#','.###.']:['.###.','#wwv#','#vuj#','.###.']),
   sole:make(raw?['.###.','#tdg#','#dgd#','.###.']:['.###.','#vuv#','#JnJ#','.###.']),
   side:make(raw?['.##..','#gg##','#dlgg#','.####.']:['.##..','#ju##','#vwww#','.####.']),
   blink:make(['iii']),eye:make(boy?['#w','##','ii']:['cw#c','w##w','cccc']),
   eyes:boy?[[-3,3],[-1,5],[4],[],[]]:[[-4,5],[-2,5],[2],[4],[]]
  }
 }
 const looks={4:costume(4),5:costume(5),6:costume(6)}
 const shadow=sprite(['.....ooooooo.....','..ooooOOOOOoooo..','ooOOOOOOOOOOOOOoo','..oooOOOOOOOooo..','.....ooooooo.....'],
  {o:'#39334a23',O:'#272e4348'})
 const water=sprite(['.ee....eee....ee.','eeeeeeeeeeeeeeeee','..hheeewwweeeeh..','.....hhhhhh......'],
  {e:'#50aebd',h:'#a6ece3',w:'#fffedd'})
 const round=Math.round
 function arm(g,style,x,y,dx,dy,high){
  const h=high?style.palm:style.hand
  blit(g,style.cuff,x,y)
  if(Math.abs(dx)>1||dy<1)blit(g,style.cuff,x+round(dx*.5),y+round((dy-3)*.5))
  blit(g,h,x+dx,y+dy)
 }
 // clock 和 wave 以秒计，step 为累计米数。模式 4 保留半透明暂离姿态。
 function draw(ctx,x,y,model,yaw,mode,clock,step,wave=Infinity,scale=1){
  const style=looks[model]||looks[6]
  const oct=(round(yaw*4/Math.PI)+2)&7,mirror=oct>4
  const dir=mirror?8-oct:oct,diagonal=dir===1||dir===3,side=dir===2
  const walk=mode===1||mode===2,run=mode===2,sit=mode===3,away=mode===4,swim=mode===5,jump=mode===6
  const hello=wave>=0&&wave<1.4&&!away
  const back=dir>=3
  const t=clock+model*.71
  // 完整左右两步分别约为 1.42 米、2.16 米。双脚交换时身体升高。
  const beat=walk?Math.sin(step*(run?2.91:4.42)):0
  const stride=run?4:3,reach=side?1:diagonal?.65:0
  const bob=walk?round((run?2:1)*beat*beat):Math.sin(t*2.71)>.64?1:0
  const base=swim?6-round(Math.sin(t*5)):sit?3:jump?-4:away?0:-bob
  const lean=side||diagonal?run?2:walk||sit?1:0:0
  const head=base-24
  const blink=away||t%3.61<.14
  ctx.save()
  ctx.translate(round(x),round(y))
  ctx.scale(mirror?-scale:scale,scale)
  if(mirror)ctx.translate(-1,0)
  if(away)ctx.globalAlpha*=.5
  if(!swim)blit(ctx,shadow,0,-3)
  // 远腿、近腿、上衣。脚掌在支撑期贴地，摆动腿提膝。
  if(!swim&&!sit){
   for(let pass=0;pass<2;pass++){
    const sign=pass===0?1:-1
    const swing=beat*sign
    const spread=side?1:diagonal?2:3
    const heel=jump?sign*2:round(swing*stride)
    const foot=sign*spread+round(heel*reach)
    const lift=jump?5+(pass?1:0):walk?round(Math.max(0,-swing)*(run?3:2)):0
    const knee=base-6
    blit(ctx,style.leg,sign*spread+round(heel*reach*.5),knee)
    blit(ctx,side||diagonal?style.side:style.toe,foot,-4-lift)
   }
  }
  const shoulder=base-12
  const fore=round(beat*(run?4:2))
  const reachOut=jump?3:run?1:0
  const rise=jump?-3:sit?2:4
  const span=side?2:5
  if((!hello||back)&&!swim)arm(ctx,style,span,shoulder,1+reachOut-round(fore*reach),rise-(run?1:0)+round(fore*(1-reach)*.64),false)
  blit(ctx,style.torso[dir],0,base-13,swim?-3:0)
  if(sit){
   if(side||diagonal)blit(ctx,style.side,5,-4)
   if(!back){
    blit(ctx,style.sole,side?3:diagonal?-1:-3,-4)
    if(!side&&!diagonal)blit(ctx,style.sole,3,-4)
   }
  }
  if(swim){
   const paddle=round(1.6*Math.cos(t*6))
   blit(ctx,style.hand,-8-paddle,-6)
   if(!hello)blit(ctx,style.hand,8+paddle,-6)
  }else if(!(hello&&back)){
   if(side||diagonal)arm(ctx,style,side?-1:-4,shoulder+1,round(fore*reach)-reachOut+(sit?2:0),rise-(run?2:0),false)
   else arm(ctx,style,-5,shoulder,-1-reachOut,rise-(run?1:0)-round(fore*.64),false)
  }
  blit(ctx,style.face[dir],lean,head)
  const eyes=style.eyes[dir]
  for(let n=0;n<eyes.length;n++){
   blit(ctx,blink?style.blink:style.eye,lean+eyes[n],head+(model===6?8:2)+(blink?1:0))
  }
  if(hello){
   const lift=Math.min(1,wave*7,(1.4-wave)*7)
   const swing=round(Math.sin(wave*13.46)*lift*2)
   const sign=back?-1:1
   const handX=round((7+3*lift+swing)*sign)
   arm(ctx,style,sign*6,swim?-10:shoulder,handX-sign*6,swim?1-round(7*lift):4-round(10*lift),true)
  }
  if(swim){
   blit(ctx,water,0,-5)
   ctx.fillStyle='#e5fff5'
   const d=round(Math.sin(6*t)*2)
   ctx.fillRect(-11+d,-4,3,1);ctx.fillRect(8-d,-3,3,1)
  }
  ctx.restore()
 }
 // 密集同学用手工小格子，保留每个人的装扮、朝向、脚步和挥手。
 function tiny(g,x,y,model,yaw,mode,t,step,wave){
  const style=looks[model]||looks[6],s=mode===3||mode===5,jump=mode===6
  const direction=Math.sin(yaw),side=Math.cos(yaw)<0?-1:1
  const beat=mode===1||mode===2?Math.sin(step*(mode===2?2.91:4.42)):0
  const h=s?2:jump?-2:-round(beat*beat)
  g.save();g.translate(x,y);g.scale(side,1)
  if(!s){
   g.fillStyle='#42374845';g.fillRect(-5,-1,11,2)
   for(const i of [-1,1]){
    const a=2*i+round(i*beat),b=jump?-3:beat*i>.2?-2:-1
    g.fillStyle=paint['#'];g.fillRect(a-1,b-2,3,3)
    g.fillStyle=model===5?paint.y:paint.w;g.fillRect(a,b-1,2,1)
   }
  }
  blit(g,style.farBody,0,h-6)
  blit(g,style.farFace[direction>.48?2:direction<-.48?0:1],0,h-13+(mode===5?2:0))
  if(wave>=0&&wave<1.4){
   const a=6+round(Math.cos(wave*13))
   g.fillStyle=paint['#'];g.fillRect(a-1,h-10,3,5)
   g.fillStyle=model===5?paint.y:paint.S;g.fillRect(a,h-9,1,2)
  }
  if(mode===5){g.fillStyle='#d5fbf6';g.fillRect(-6,0,12,1)}
  g.restore()
 }
 return {draw,tiny}
}
 // 借用校园俯视版的同一套角色。最多使用当前标签数的 36 × 38 画布，不下载新图片。
 const sprites54=[]
 let paint54=null
 function dismiss54(slot){
  const entry=sprites54[slot]
  if(entry&&!entry.canvas.hidden){
   entry.canvas.hidden=true
   entry.context.clearRect(0,0,36,38)
   entry.key=''
  }
 }
 function pose54(slot,item,t,c){
  const {it,sy,sx,top,depth}=item
  if(!it.waiting||!it.model||!hits.get(it.id)?.lower){dismiss54(slot);return sy}
  const below=depth-top*c.fw[2]
  if(below<=.38){dismiss54(slot);return sy}
  const feetY=Math.round(innerHeight*.5-((innerHeight*.5-sy)*depth-innerHeight*.5*top*c.up[2]/c.ty)/below)
  const feetX=Math.round(innerWidth*.5+((sx-innerWidth*.5)*depth-innerWidth*.5*top*c.right[2]/c.tx)/below)
  if(!Number.isFinite(feetX+feetY)||feetY<=sy+9||feetY>innerHeight+69){dismiss54(slot);return sy}
  const swim=it.mode===5
  const size=Math.max(.8,Math.min(5,(feetY-sy-8)/(swim?16:25)))
  const px=Math.round(36*size),ratio=px/36
  const anchor=Math.max(88,Math.min(innerHeight-32,Math.round(feetY-(swim?18:25)*ratio-8)))
  let row=sprites54[slot]
  if(!row){
   const canvas=document.createElement('canvas')
   canvas.width=36;canvas.height=38;canvas.className='guest54';canvas.hidden=true
   const context=canvas.getContext('2d')
   if(!context)return sy
   surface.prepend(canvas)
   row=sprites54[slot]={canvas,context,key:''}
  }
  const a=Math.cos(it.yaw),b=Math.sin(it.yaw)
  const angle=Math.atan2(c.fw[0]*a+c.fw[1]*b,c.right[0]*a+c.right[1]*b)
  const wave=(t-it.waveAt)*.001
  const tick=wave<1.4||it.mode===1||it.mode===2||swim?83:300
  const key=[it.id,it.birth,it.model,it.mode,Math.round(angle*4/Math.PI),Math.floor(t/tick),it.waveAt].join('/')
  if(row.key!==key){
   if(!paint54)paint54=pixelKids41()
   row.context.clearRect(0,0,36,38)
   paint54.draw(row.context,18,32,it.model,angle,it.mode,t*.001+it.id*.57,it.stride,wave)
   row.key=key
  }
  const transform='translate3d('+Math.round(feetX-18*ratio)+'px,'+Math.round(feetY-32*ratio)+'px,0)'
  if(row.canvas.style.transform!==transform)row.canvas.style.transform=transform
  if(row.canvas.style.width!==px+'px')row.canvas.style.width=px+'px'
  if(row.canvas.hidden)row.canvas.hidden=false
  return anchor
 }
 const surface=$('vSpeech41'),nodes=[],hits=new Map(),labels42=new Map()
 const put=(x,y,slot,words,mark,accent,waiting)=>{
  const chip=nodes[slot]||document.createElement('span')
  if(!nodes[slot]){nodes.push(chip);surface.append(chip)}
  const pos='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)'
  if(chip.style.transform!==pos)chip.style.transform=pos
  if(chip.textContent!==words)chip.textContent=words
  chip.toggleAttribute('data-word',mark);chip.toggleAttribute('data-follow',accent)
  chip.toggleAttribute('data-loading',!!waiting)
  chip.hidden=false
 }
 function reset(){
  surface.hidden=true
  for(const node of nodes){node.hidden=true;node.textContent=''}
  for(let i=0;i<sprites54.length;i++)dismiss54(i)
  hits.clear();labels42.clear()
 }
 function show(room){
  if(!room?.online||!room.public41||(!room.drawn&&!room.waiting52?.length)||!room.screen41||panel||!flags.active||placing||document.hidden){
   if(!surface.hidden)reset()
   return
  }
  const t=performance.now(),c=room.screen41,frames=[],accepted=[]
  const aim=room.aim41,limit=flags.touch?3:5,wide=innerWidth,high=innerHeight
  const items=room.waiting52?.length?room.debugDraw.concat(room.waiting52):room.debugDraw
  for(const it of items){
   const {id,birth,p,mode,mood,distance,waiting}=it
   const focus=aim?.id===id&&aim.birth===birth&&aim.until>t
   const speech=mood&&mood[2]<4000&&room.words[mood[0]-1]
   if(distance>(focus?42:speech?26:14)||distance<.86)continue
   const x=p[0]-c.p[0],y=p[1]-c.p[1],top=mode===5?.37:waiting?(mode===3?1.06:1.34):mode===3?1.45:1.82,z=p[2]-c.p[2]+top
   const dot=a=>a[0]*x+a[1]*y+a[2]*z,depth=dot(c.fw)
   if(depth<.44)continue
   const sx=wide*(.5+.5*dot(c.right)/(depth*c.tx)),sy=high*(.5-.5*dot(c.up)/(depth*c.ty))
   const half=waiting?74:speech?74:id===100?34:28
   if(sx<half+6||wide-sx<half+6||sy<86||sy>high-40)continue
   const height=high*.5*top/(depth*c.ty)
   frames.push({it,depth,id,birth,distance,focus,speech,waiting,sx,sy,p,top,height,half,weight:distance-(speech?38:0)-(focus?90:0)-(labels42.get(id)===birth ? .95 : 0)})
  }
  labels42.clear()
  frames.sort((a,b)=>a.weight-b.weight||a.id-b.id)
  for(const item of frames){
   const {id,birth,distance,sx:x,sy:y,half,p,top,speech,focus,waiting}=item
   if(accepted.length>=limit)break
   if(accepted.some(u=>Math.abs(u.sx-x)<u.half+half+6&&Math.abs(u.sy-y)<31))continue
   if(frames.some(u=>u.distance<distance-.08&&Math.abs(u.sx-x)<half+u.height*.18&&u.sy<y-3&&u.sy+u.height>y-17))continue
   const prior=hits.get(id)
   let pass=prior?.pass
   if(!prior||prior.birth!==birth||prior.waiting!==waiting||prior.top!==top||prior.until<t||prior.revision!==w.revision||
     Math.hypot(...c.p.map((n,i)=>n-prior.eye[i]))>.32||Math.hypot(...p.map((n,i)=>n-prior.at[i]))>.32){
    pass=w.rayclear(c.p,[p[0],p[1],p[2]+top-.36])
    const lower=pass&&waiting&&w.rayclear(c.p,[p[0],p[1],p[2]+Math.min(.28,top*.54)])
    hits.set(id,{birth,pass,lower,waiting,top,until:t+203,at:p.slice(),eye:c.p.slice(),revision:w.revision})
   }
   if(!pass)continue
   labels42.set(id,birth)
   const label=waiting?id+' 号 · 形象加载中':speech?id+'  '+speech:id+' 号'
   const at=pose54(accepted.length,item,t,c)
   put(x,at-3,accepted.length,label,!!speech,focus,waiting);accepted.push(item)
  }
  for(let i=accepted.length;i<nodes.length;i++){nodes[i].hidden=true;dismiss54(i)}
  surface.hidden=!accepted.length
 }
 return {show,reset}
}

const greetings41=otherLabels41()
const commands={
 tripRoom:schoolTrip41.show,
 recess:recess.menu,
 seatPost:()=>atDesk.menu(),
 group:takeGroup,cruise,
 pin:atlas.home,pinMore:()=>atlas.enlarge(1.75),pinLess:()=>atlas.enlarge(1/1.75),pinCenter:atlas.full,pinMe:atlas.mine,
 pinDrop:()=>atlas.jump(false),pinLift:()=>atlas.jump(true),pinWalk:atlas.walk,pinClear:atlas.clear,
 normalView:()=>{stride.turn=stride.fly=stride.walk=1;if(cast){cast.zoom=3.18;wake()}settings();storeLater()},
 diy:()=>{if(panel!=='wardrobe')open('wardrobe');atelier.open()},
 swim:swimHere,fish:()=>poolSide(),ashore:()=>poolSide(true),
 stairs:()=>toStairs(activeK,activeF),piano:()=>byPiano(/^T[123]$/.test(activeK)?activeK:w.room()?.k),
 waterfowl:async()=>{if(cast?.water){await locate(window.JLWaterfowl.spawn);tell('沿岸转身，对准鸭子或大鹅'+(flags.touch?'点互动按钮':'按 E'),2700)}},
 lake:()=>visitFlock('lake'),dining:()=>visitFlock('dining'),
 wardrobe:()=>open('wardrobe'),wave:schoolTrip41.wave,laugh:()=>gesture('laugh'),look:()=>gesture('look'),
 dress:async()=>{
  if(!cast.matches(cast.trial,cast.draft,cast.draftCoat,cast.draftRed))return
  cast.apply();court.style=cast.id;court.cut=cast.cut();close()
  if(!flags.active)await reset()
  updateUI();storeLater()
  tell(cast.wornLabel())
 },
 perspective:()=>{endGlance(true);close();cast.toggle()},
 go:async()=>{await reset();hint(flags.touch?'左手移动，右手转头、跳跃　·　更多里可切换方向键':'点画面转头　·　WASD 走路　·　空格跳跃　·　Shift 加速　·　E 互动　·　G 总图　·　? 帮助',8200)},
 reset:async()=>{await reset();tell('东门前　·　西行进入校园')},
 seat:jumpSeat,guide:walkAgain,take,stand,cycle,use,fly:toggleFly,overview,
 trips:()=>open('trips'),keep:rememberHere,
 camera:()=>folio.camera(),folio:()=>folio.open(),courts:()=>{if(w.hop){close();tell('落地后再进入球场。');return}return court.show()},
 listenAlong:()=>{soundOn();soundHint()},
 halt:()=>{if(!playing)return;playing.paused=!playing.paused;$('halt').textContent=playing.paused?'继续':'暂停'},
 home:()=>{sound.stopBell();if(court?.active)court.exit(true);if(folio?.on)folio.camera(false);storePos();take(false);close();unlock();flags.active=false;updateUI();$('cover').hidden=false;coverCam();if(sound.g)sound.g.gain.setTargetAtTime(0,sound.ctx.currentTime,.44)},
 resume:()=>{if(cached.position)locate(cached.position)},
 map:()=>{
  const r=w.room()
  if(r){activeK=r.k;activeF=r.f}
  open('map')
 },more:()=>open('more'),close,
 back:back,hide:()=>{resetThumbs();close();flags.hidden=!flags.hidden;updateUI();if(flags.hidden)tell(flags.touch?'双指轻点恢复界面':'按 H 恢复界面',1554)},
 dusk:()=>{duskGoal=1-duskGoal;updateUI();storeLater();if(panel==='more')settings()},
 audio:()=>{sound.toggle();if(!sound.silent){soundOn();if(sound.g)sound.g.gain.setTargetAtTime(sound.level,sound.ctx.currentTime,.185)};updateUI();storeLater();if(panel==='more')settings()},
 bell:async()=>{
  close()
  if(sound.silent){tell('声音已静音',1688);return}
  const request=sound.bell(),id=sound.ringID,ok=await request
  if(id===sound.ringID&&!document.hidden)tell(ok?'上课铃':'点一下屏幕，再试试上课铃',1688)
 },
 metrics:()=>{flags.perf=!flags.perf;updateUI();close();if(flags.perf)describe(0)},
 wide:()=>{if(flags.touch){JLPhone.change();wake()}},
 stickMode:()=>chooseInput(false),padMode:()=>chooseInput(true),jump:tryJump,
 touch:()=>{resetThumbs();flags.touch=!flags.touch;if(!flags.touch){flags.run=false;if(JLPhone.turn)JLPhone.change()}updateUI();storePos();close()},
 run:()=>{flags.run=!flags.run;updateUI();storeLater();tell('已切换到'+$('run').textContent,1080)},
 evidence:()=>{flags.info=!flags.info;updateUI();status();close()},
 eraser:()=>{erase=!erase;pens()},undo,clean,save:close,
 landing:()=>{storePos();unlock();location.replace(inWindow(JLArt.carry('../index.html'+(args.get('ram')==='light'?'?ram=light':''))))},
 film:()=>{storePos();if(panoBack){unlock();location.replace(inWindow(panoBack));return}if(window.parent!==window)commands.landing();else if(args.get('film')){unlock();location.replace(inWindow('../index.html'+(args.get('ram')==='light'?'?ram=light':'')+'#film='+Number(args.get('film'))))}}
}
for(const id of ['turn','walk','fly'])$(id+'Gain').addEventListener('input',e=>{
 const el=e.target
 stride[id]=clamp(+el.value,+el.min,+el.max)/100
 $(id+'Label').textContent=el.value+'%';storeLater()
})
document.addEventListener('click',e=>{
 const t=e.target.closest('button,[data-building]')
 if(!t||!ready)return
 const d=t.dataset
 if(atlas.mark&&t.id==='locButton'&&e.target.id==='compass'&&!playing){atlas.orient();return}
 if(d.cmd&&commands[d.cmd]){
  const run=commands[d.cmd]()
  if(run?.catch)run.catch(error)
  return
 }
 if(d.trip){excursion(d.trip).catch(error);return}
 if(d.place!==undefined){revisit(+d.place).catch(error);return}
 if(d.ink){pen=d.ink;erase=false;pens()}
 if(d.windowChoice){preferWindow=!preferWindow;map();$('windowOption')?.focus({preventScroll:true});return}
 if(d.method){fromGate=d.method==='walk';map();$('wayMethod').scrollIntoView({block:'nearest'})}
 if(d.type){group=d.type;map()}
 if(d.building){activeK=d.building;activeF=1;group='全部';map();$('buildingInfo').scrollIntoView({block:'nearest',behavior:'smooth'})}
 if(d.floor){activeF=+d.floor;map();$('spots').scrollIntoView({block:'nearest',behavior:'smooth'})}
 if(d.flowers)seeFlowers(d.flowers).catch(error)
 if(d.locate!==undefined)placeIn(db.spots[+d.locate])
 if(d.room){
  let r=db.rooms.find(v=>v.id===d.room)
  if(r){
   const seat=preferWindow&&windowSeats[r.id]?windowTarget(r,String(windowSeats[r.id][0])):null
   if(fromGate&&db.meta.nav?.[r.id])walkTo(r,seat).catch(error)
   else enterRoom(r,seat).catch(error)
   return
  }
 }
 if(d.cadence){
  flags.eco=d.cadence==='save';settings();resetBudgetWindow()
  pace.lock=0;storeLater();wake()
 }
 if(d.quality!==undefined){
  const requested=+d.quality
  if(budget.level>1){quality=requested;qualityUI();storePos();return}
  if(requested===renderer.q&&requested===quality&&renderer.fbW&&renderer.shadows.length===2){qualityUI();return}
  stopQueue();scale=1;renderer.spare=false
  pace.running=0;pace.lock=0;prev=0;resetBudgetWindow()
  if(!applySize(requested))return
  quality=renderer.q;qualityUI();storePos()
 }
})
$('veil').addEventListener('click',close)
function keydown(e){
 if(!ready||budget.level===3)return
 const code=e.code
 if(window.JLSports41?.key?.(e))return
 if(panel==='rExtra'){side41.key(e);return}
 if(panel==='rFind'){recess.key(e);return}
 if(panel==='piano'){
  if(e.code==='Tab'){
   const a=[...$('piano').querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length)
   if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus()}
   else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus()}
  }
  keysRoom.key(e);return
 }
 if(atelier?.key(e)||souvenir?.key(e))return
 if(court?.key(e))return
 if(folio?.key(e))return
 if(panel==='atlas'&&atlas.key(e))return
 if(code==='Escape'){
  haltStride();endGlance(true)
  if(panel)close()
  else if(playing)take()
  else if(w.pose>=0)stand()
  else if(flags.hidden){flags.hidden=false;updateUI()}
  unlock();keys.clear();return
 }
 if(panel==='mailDesk')return
 if(panel==='writer'&&document.activeElement===$('typeIn'))return
 if(panel==='wardrobe'){
  if(!e.repeat&&code==='KeyU')close()
  return
 }
 if(panel){if((code==='KeyG'&&panel==='map')||(code==='KeyJ'&&panel==='trips')||code==='Slash')close();return}
 if(!flags.active){if(code==='KeyU')commands.wardrobe();if(code==='Enter')commands.go();if(code==='KeyK'&&!e.altKey&&!e.ctrlKey&&!e.metaKey)commands.courts();return}
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const one={Digit9:'tripRoom',Numpad9:'tripRoom',Digit8:'recess',Numpad8:'recess',Digit0:'pin',Numpad0:'pin',Equal:'cruise',NumpadAdd:'cruise',KeyI:'group',KeyE:'use',KeyK:'courts',KeyF:'fly',KeyG:'map',KeyJ:'trips',KeyV:'perspective',KeyU:'wardrobe',KeyO:'overview',KeyX:'wave',KeyL:'laugh',KeyZ:'look',KeyR:'back',KeyT:'dusk',KeyB:'bell',KeyM:'audio',KeyH:'hide',Tab:'cycle',Slash:'more',KeyP:'metrics',Home:'reset'}
 if(one[code]){
  e.preventDefault()
  if(!e.repeat)commands[one[code]]()
  return
 }
 if(code==='Space'&&!w.fly){
  e.preventDefault()
  if(!e.repeat)tryJump()
  return
 }
 if(/^Key[WASDQ]$|^Arrow|^Shift|^Space/.test(code)||(w.fly&&code==='KeyY')){
  if(playing)take()
  if(stride.on&&(/^Key[WASD]$/.test(code)||w.fly&&code.startsWith('Arrow'))){
   if(e.repeat)return
   haltStride()
  }
  if(w.pose>=0&&/^Key[WASD]$/.test(code))stand()
  e.preventDefault();keys.add(code)
 }
}
document.addEventListener('keydown',keydown)
document.addEventListener('keyup',e=>{keys.delete(e.code);if(panel==='piano')keysRoom.key(e,true)})
window.addEventListener('blur',()=>{pace.inactive=true;keys.clear();dx=dy=rise=0;storePos()})
window.addEventListener('focus',focusPage)
document.addEventListener('visibilitychange',()=>{prev=0;if(document.hidden){sound?.giggle?.stop();sound?.stopBell();keys.clear();dx=dy=rise=0;stopQueue();storePos()}else focusPage()})
for(const event of ['pointerdown','keydown','wheel','click'])window.addEventListener(event,wake,{capture:true,passive:true})
window.addEventListener('pagehide',()=>{resetThumbs();sound?.giggle?.stop();sound?.stopBell();storePos()})
// 自动前进只提供一个向前的输入。抬升、楼梯、落地与碰撞都仍交给 Walk。
const stride={on:false,blocked:0,armed:false,turn:1,walk:1,fly:1}
let glance=null,pair=null
function showStride(armed=false,suggest=false){
 const b=$('moving')
 stride.armed=armed
 const live=stride.on
 const text=live?(w.fly?'平飞中 · 停止':'前进中 · 停止'):armed?'松开保持':'↑ 上滑自动走'
 const hidden=!live&&!armed&&!suggest
 if(b.hidden!==hidden)b.hidden=hidden
 if(!hidden&&b.textContent!==text)b.textContent=text
 if(b.disabled===live)b.disabled=!live
 b.classList.toggle('hold',armed)
}
function haltStride(){
 stride.on=false;stride.blocked=0;showStride()
}
function cruise(){
 if(stride.on){haltStride();return}
 if(!ready||!flags.active||placing||document.hidden||budget.level===3||court?.active||court?.pending||folio?.on||souvenir?.active)return
 if(panel==='more')close()
 if(panel)return
 if(w.pose>=0)stand()
 if(w.pose>=0||shoal?.wade){tell('先起身或上岸，再自动前进。',1450);return}
 if(playing)take(false)
 resetThumbs();activateSound()
 flags.hidden=false;$('hud').hidden=false
 stride.on=true;showStride();wake()
}
function beginGlance(){
 if(!playing&&!folio?.on&&!panel&&!placing&&!souvenir?.active&&!glance)
  glance={a:w.a,pitch:w.pitch,back:false}
 if(glance)glance.back=false
}
function endGlance(instant=false){
 if(!glance)return
 const g=glance
 if(instant){w.a=g.a;w.pitch=g.pitch;glance=null;return}
 g.back=true;g.x=wrap(w.a-g.a);g.y=w.pitch-g.pitch;g.t=0
 g.span=.145+min(1,hypot(g.x,g.y)/PI)*.27;wake()
}
function follow(dt){
 if(!glance?.back)return
 const g=glance,u=min(1,(g.t+=dt)/g.span),v=1-u*u*(3-2*u)
 w.a=wrap(g.a+g.x*v);w.pitch=g.pitch+g.y*v
 if(u>=1)glance=null
}
function turn(x,y){
 if(panel||!flags.active||!w||court?.active)return
 wake();anchor=performance.now()
 if(glance?.back)glance=null
 if(folio?.on){x/=Math.max(1,folio.zoom);y/=Math.max(1,folio.zoom)}
 if(playing?.g)playing.g.spectate=true
 w.a=wrap(w.a-x*stride.turn);w.pitch=clamp(w.pitch-y*stride.turn,-1.491,1.491)
}
let drag=null,touchIds=new Map(),lookMouse=null
function distance(value){
 if(!cast?.third||!Number.isFinite(value))return
 cast.zoom=clamp(value,1.48,6.65);storeLater();wake()
}
view.addEventListener('wheel',e=>{
 if(!cast?.third||court?.active||panel||folio?.on||!flags.active||e.ctrlKey)return
 e.preventDefault();distance(cast.zoom*Math.exp(clamp(e.deltaY*(e.deltaMode===1?.041:.00106),-.53,.53)))
},{passive:false})
view.addEventListener('contextmenu',e=>{if(flags.active&&!panel&&!court?.active)e.preventDefault()})
view.addEventListener('pointerdown',e=>{
 if(!flags.active||panel||court?.active||placing)return
 soundOn()
 const p=JLPhone.point(e)
 if(e.pointerType==='touch'||e.pointerType==='pen'){
  if(!capture(view,e))return
  touchIds.set(e.pointerId,p)
  if(touchIds.size===2){
   const [a,b]=touchIds.values()
   pair={start:performance.now(),x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,span:max(14,hypot(a.x-b.x,a.y-b.y)),initial:cast.zoom,pan:false,pinch:false}
   drag=null;return
  }
  if(touchIds.size>2){if(pair)pair.cancel=true;return}
 }else if(e.button===2){
  if(!document.pointerLockElement)capture(view,e)
  lookMouse=e.pointerId;beginGlance()
 }else if(e.button===1&&cast?.third&&!folio?.on){
  e.preventDefault();distance(3.18);return
 }else if(e.button===0&&!flags.touch)pointer()
 drag={...p,id:e.pointerId}
})
const dragRate=()=>clamp(3.86/JLPhone.size().w,.00377,.00521)
view.addEventListener('pointermove',e=>{
 if(document.pointerLockElement===view)return
 const id=e.pointerId
 if(touchIds.has(id)){
  touchIds.set(id,JLPhone.point(e))
  if(pair&&touchIds.size===2&&!pair.cancel){
   const [a,b]=touchIds.values(),x=(a.x+b.x)*.5,y=(a.y+b.y)*.5,d=max(14,hypot(a.x-b.x,a.y-b.y))
   const dx=x-pair.x,dy=y-pair.y
   if(!pair.pinch&&abs(d-pair.span)>8)pair.pinch=true
   if(pair.pinch&&!folio?.on)distance(pair.initial*pair.span/d)
   if(!pair.pan&&hypot(dx,dy)>(pair.pinch?15:8)){beginGlance();pair.pan=true}
   if(pair.pan&&glance){const k=dragRate();turn(dx*k,dy*k);pair.x=x;pair.y=y}
   return
  }
 }
 if(!drag||id!==drag.id)return
 const k=e.pointerType==='touch'?dragRate():.00353
 const p=JLPhone.point(e)
 turn((p.x-drag.x)*k,(p.y-drag.y)*k)
 drag.x=p.x;drag.y=p.y
})
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view)turn(e.movementX*.00205,e.movementY*.00205)})
const release=e=>{
 if(touchIds.delete(e.pointerId)&&pair&&touchIds.size<2){
  const tap=e.type==='pointerup'&&!pair.cancel&&!pair.pan&&!pair.pinch&&performance.now()-pair.start<305
  pair=null;endGlance()
  if(tap&&!panel&&!court?.active)commands.hide()
 }
 if(lookMouse===e.pointerId){lookMouse=null;endGlance()}
 if(drag?.id===e.pointerId)drag=null
}
for(let k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,release)
const stick=$('stickArea')
let stickId=null,riseId=null,jumpLook=null
let jumpRelease=-Infinity
const padPoints=new Map(),padMarks=$('walkPad').querySelectorAll('b'),jumpButton=$('jump')
function tryJump(){
 if(!ready||!flags.active||flags.paused||panel||placing||playing||document.hidden||
    budget.level===3||court?.active||court?.pending||folio?.on||w.fly||w.pose>=0||w.hop)return false
 if(shoal?.scoop)shoal.cancelCatch()
 if(shoal?.swimming){
  const ok=shoal.stroke()
  if(ok)wake()
  return ok
 }
 if(!shoal?.vault()&&!w.jump()){tell('站稳并确认头顶有空间后再跳。',1100);return false}
 wake();jumpButton.classList.add('inAir')
 return true
}
function capture(el,e){
 try{el.setPointerCapture(e.pointerId);return true}catch{return false}
}
function dropCapture(el,id){
 if(id!=null&&el.hasPointerCapture(id))el.releasePointerCapture(id)
}
// 跳键不占用画布的转头指针。右拇指按下后也可以直接从跳键拖动。
jumpButton.addEventListener('pointerdown',e=>{
 if(e.button!==0||jumpLook||!flags.touch||!capture(jumpButton,e))return
 e.preventDefault()
 jumpLook={id:e.pointerId,...JLPhone.point(e)}
 tryJump()
})
jumpButton.addEventListener('pointermove',e=>{
 if(e.pointerId!==jumpLook?.id)return
 const p=JLPhone.point(e),k=clamp(3.86/JLPhone.size().w,.00377,.00521)
 turn((p.x-jumpLook.x)*k,(p.y-jumpLook.y)*k)
 jumpLook.x=p.x;jumpLook.y=p.y
})
for(const name of ['pointerup','pointercancel','lostpointercapture'])jumpButton.addEventListener(name,e=>{
 if(e.pointerId===jumpLook?.id){jumpLook=null;jumpRelease=performance.now()}
})
jumpButton.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&performance.now()-jumpRelease>520)tryJump()})
// 两根手指也可分别按住相邻方向。相反方向抵消，斜向和直行共用同一速度。
function padVector(){
 let x=0,y=0
 for(const v of padPoints.values()){x+=v[0];y+=v[1]}
 x=Math.sign(x);y=Math.sign(y)
 const d=max(1,hypot(x,y))
 dx=x/d;dy=y/d
 for(const b of padMarks){
  const k=b.dataset.way
  b.classList.toggle('on',k==='n'?y>0:k==='s'?y<0:k==='w'?x<0:x>0)
 }
}
function stickReset(){
 const old=stickId
 stickId=null
 for(const id of padPoints.keys())dropCapture(stick,id)
 padPoints.clear();dropCapture(stick,old)
 padVector();stick.firstElementChild.style.transform=''
 stick.style.bottom=''
 stick.classList.remove('pushed','quick')
}
function stickMove(e){
 if(!(flags.pad?padPoints.has(e.pointerId):e.pointerId===stickId)||!stick.hasPointerCapture(e.pointerId))return
 const r=JLPhone.rect(stick),p=JLPhone.point(e)
 if(!r.width||!r.height){stickReset();return}
 const x=p.x-r.x-r.width*.5,y=p.y-r.y-r.height*.5,d=hypot(x,y)
 const lead=!folio?.on&&!shoal?.wade&&padPoints.size<2&&-y>r.height*.39&&abs(x)<-y*.43
 showStride(lead&&-y>r.height*.76,lead)
 if(flags.pad){
  const v=padPoints.get(e.pointerId),idle=d<r.width*.135
  v[0]=idle||abs(x)<abs(y)*.414214?0:Math.sign(x)
  v[1]=idle||abs(y)<abs(x)*.414214?0:-Math.sign(y)
  padVector();return
 }
 // 轻推控制门槛和楼梯，外圈推满。斜向与直行等速，中心留小段防漂移。
 const maxReach=r.width*.326,dist=Math.min(d,maxReach),u=clamp((dist/maxReach-.087)/.913,0,1)
 const f=(u*(.773+.227*u))/max(.001,d)
 dx=x*f;dy=-y*f
 const rPx=dist/max(.001,d)
 stick.firstElementChild.style.transform='translate('+x*rPx+'px,'+y*rPx+'px)'
 stick.classList.toggle('pushed',u>.05);stick.classList.toggle('quick',u>.87)
}
stick.addEventListener('pointerdown',e=>{
 if(!ready||!flags.active||!flags.touch||panel||placing||court?.active||court?.pending||e.button!==0)return
 if(flags.pad?padPoints.size>=2:stickId!==null)return
 if(!capture(stick,e))return
 e.preventDefault()
 // 竖屏路线条收起会让摇杆中心下移。按下时保持原位置，最后一根手指松开再归位。
 if(playing)stick.style.bottom=getComputedStyle(stick).bottom
 haltStride();take(false);soundOn()
 if(flags.pad)padPoints.set(e.pointerId,[0,0])
 if(stickId===null)stickId=e.pointerId
 if(w.pose>=0)stand()
 stickMove(e)
})
stick.addEventListener('pointermove',stickMove)
// 指针捕获意外中断后，松手事件可能落在画布上。只清理本摇杆登记的指针。
function releaseStick(e){
 if(!padPoints.has(e.pointerId)&&e.pointerId!==stickId)return
 const keep=e.type==='pointerup'&&stride.armed
 if(padPoints.delete(e.pointerId)){
  stickId=padPoints.keys().next().value??null
  if(stickId===null)stickReset()
  else padVector()
 }else if(e.pointerId===stickId)stickReset()
 showStride()
 if(keep)cruise()
}
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,releaseStick,true)
stick.addEventListener('lostpointercapture',releaseStick)
function resetThumbs(){
 haltStride();endGlance(true);lookMouse=null;pair=null
 const id=jumpLook?.id
 if(id!=null)jumpRelease=performance.now()
 jumpLook=null;dropCapture(jumpButton,id)
 stickReset();drag=null;touchIds.clear();riseId=null;rise=0;keys.clear()
}
window.addEventListener('blur',resetThumbs)
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetThumbs()})
for(let n of ['up','down']){
 $(n).addEventListener('pointerdown',e=>{
  $(n).setPointerCapture(e.pointerId);riseId=e.pointerId;rise=n==='up'?1:-1
 })
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$(n).addEventListener(ev,e=>{
  if(riseId===e.pointerId){riseId=null;rise=0}
 })
}
function manual(dt){
 const k=key=>+keys.has(key)
 follow(dt)
 if(stride.on&&(w.pose>=0||shoal?.wade||folio?.on))haltStride()
 let x=dx+k('KeyD')-k('KeyA'),y=stride.on?1:dy+k('KeyW')-k('KeyS')
 if(shoal?.scoop&&!w.fly){if(stride.on)haltStride();w.step(0,0,0,dt);return}
 if(shoal?.wade&&shoal.approach(dt,!!(x||y||rise||drag)))return
 if(w.fly){x+=k('ArrowRight')-k('ArrowLeft');y+=k('ArrowUp')-k('ArrowDown')}
 else if(k('ArrowUp')||k('ArrowDown')||k('ArrowLeft')||k('ArrowRight'))turn((k('ArrowRight')-k('ArrowLeft'))*dt*1.79,(k('ArrowDown')-k('ArrowUp'))*dt*1.25)
 const shift=k('ShiftLeft')||k('ShiftRight')
 const fast=flags.run||(w.fly?k('KeyY'):shift)
 const up=clamp(rise+k('Space')-(k('KeyQ')||shift),-1,1)
 const thumb=flags.touch&&(stickId!==null||stride.on)
 const paceOnFoot=thumb?(fast?2.72+2.55*clamp((hypot(x,y)-.31)/.69,0,1):2.72):(fast?3.83:1.666)
 const beforeX=w.p[0],beforeY=w.p[1]
 const walk=paceOnFoot*stride.walk
 const a=glance?.a??w.a,s=sin(a),c=cos(a),speed=w.fly?(fast?47.:12.3)*stride.fly:(shoal?.stepSpeed(walk)??walk),rate=speed/max(1,hypot(x,y))
 const push=!w.fly&&shoal?.swimming&&!x&&!y?shoal.sprint*3.17:0
 // 低于常规下限的池畔参考视点可原位接管。抬升后只许回到常规高度。
 const floorBefore=w.fly?clamp(w.p[2],-1.24,-1.):-1.
 w.step((y*c+x*s)*rate+c*push,(y*s-x*c)*rate+s*push,w.fly?up*speed:0,dt)
 w.p[0]=clamp(w.p[0],-564,541);w.p[1]=clamp(w.p[1],-434,432)
 if(w.fly){w.p[2]=clamp(w.p[2],floorBefore,749.);w.eyeZ=w.p[2]+1.63}
 if(stride.on){
  const ahead=c*(w.p[0]-beforeX)+s*(w.p[1]-beforeY)
  stride.blocked=ahead<.19*speed*dt?stride.blocked+dt:0
  if(stride.blocked>.29){haltStride();tell('前方有障碍，已停下',1150)}
 }
}

let byTime=0,statsTime=0,loopTime=0,interval=[]
// 动的时候每帧一次绘制。静止时在各次刷新间分摊额外采样，最后沿用画面。
// 页面回到前台后丢掉暂停时长，以免一次移动数米。
const pace={last:0,rest:false,inactive:false,lost:false,quiet:0,still:0,steady:0,
 smooth:0,slow:0,lock:0,scene:null,mode:'载入',presented:0,running:0,wait:0,syncs:[]}
function wake(){
 if(pace.rest||pace.inactive){prev=0;interval=[];statsTime=0}
 pace.rest=false;pace.last=performance.now();pace.still=0
}
// 页面切换、改画幅或主动慢更新后，第一帧只重建采样起点。物理时钟保持原样。
function resetBudgetWindow(){
 interval.length=0;statsTime=-1
 pace.slow=pace.smooth=0
}
function focusPage(){
 pace.inactive=false;wake();prev=0;resetBudgetWindow()
}
function chooseBudget(fps,t,now,tail){
 const r=renderer
 if(args.has('fixed')||budget.level>1||pace.running<23||now<pace.lock||placing)return
 const goal=frameGoal()
 const slow=fps<goal*.785||fps<goal*.9&&tail>2200/goal
 pace.slow=slow?pace.slow+1:0
 pace.smooth=fps>goal*.937&&tail<1830/goal?pace.smooth+1:0
 // 先减少要再画一次的镜面与室外远物。一次慢帧不足以触发连续缩放。
 if(slow&&r.q>0&&!r.spare){
  r.spare=true;r.mirrorCam=null;r.reuse=null;pace.lock=now+1240
  return
 }
 const floor=r.q===2?.76:r.q===1?.78:.736
 let next=scale
 if(pace.slow>=2||fps<21){
  next=max(floor,scale-(fps<19?.132:.078))
 }else if(pace.smooth>=4){
  if(scale>=.999&&r.spare){r.spare=false;r.reuse=null;pace.lock=now+5100}
  else next=min(1,scale+.064)
  pace.smooth=0
 }
 if(abs(next-scale)>.001){
  scale=next;setSize();pace.lock=now+(slow?2200:4700);pace.slow=0
 }
}
function stopQueue(){
 const g=renderer?.gl
 if(g&&!g.isContextLost())for(const q of pace.syncs)g.deleteSync(q)
 pace.syncs.length=0
}
function onTime(t){
 const g=renderer.gl
 while(pace.syncs.length){
  const q=pace.syncs[0]
  const f=g.clientWaitSync(q,0,0)
  if(f===g.TIMEOUT_EXPIRED)break
  g.deleteSync(q);pace.syncs.shift()
 }
 // 显卡还没有处理完前两帧时，让浏览器处理键鼠，不堵在同步读回。
 if(pace.syncs.length>=2){
  pace.wait++
  if(t-prev<275)return false
  stopQueue();renderer.spare=true
 }
 return true
}
function describe(fps){
 const t=renderer.stats
 if(flags.perf)$('perf').innerText=(fps?fps.toFixed(1)+' fps':pace.mode)+'　'+native.w+'×'+native.h+
  '\n'+(t.tri/1e4).toFixed(1)+' 万三角形　'+t.draws+' 批次\n几何 '+t.mb+' MiB　'+t.ready+' 个分区'+
  '\n'+qualityNames[renderer.q]+(t.samples?' · 静止 '+t.samples+' 次采样':renderer.spare?' · 减轻反射负担':'')+
  (renderer.packed?' · 压缩贴图':' · 兼容贴图')+(flags.eco?' · 省电':'')
}
function nextScene(t){
 if(flags.active&&!atCover&&!placing)schoolTrip41.launch()
 if(cast?.schoolmates41&&!window.JLVisit41?.active)cast.clearVisit41()
 if(!ready||document.hidden||pace.lost||court?.pending||budget.level===3)return
 // iOS 换区会先释放原楼层。在目的地准备好前保留最后一帧，避免用旧机位画空楼。
 if(placing&&renderer.iosWeb)return
 cadence.sample(t)
 const r=renderer,idleCourt=court?.active&&court?.solo?.guide
 const settled=!placing&&!r.inflight&&!r.queue.length&&!r.nearStale&&!r.stale&&
  abs(duskGoal-r.dusk)<.0024&&!w.motion.size
 if(court?.active&&settled&&!panel&&!idleCourt&&!dx&&!dy&&court.solo?.shouldHold?.(t)){
  if(!pace.rest){pace.rest=true;pace.mode='球场待机';stopQueue();describe(0)}
  return
 }
 if(atelier?.visible||souvenir?.url||graduation.proof||panel==='atlas')return
 if(souvenir?.active&&!souvenir.capture&&t-prev<(pace.inactive?325:32))return
 if(panel==='wardrobe'){
  if(t-prev>=(pace.inactive?300:35)&&onTime(t))render(t)
  return
 }
 const activeSport=window.JLSports41.playing()
 const panelUp=!flags.active||panel&&panel!=='rFind'&&!activeSport||idleCourt
 const changed=pace.scene&&(
  w.a!==pace.scene.a||w.pitch!==pace.scene.pitch||w.p.some((v,i)=>v!==pace.scene.p[i])||w.revision!==pace.scene.rev)
 if(stride.on&&(panelUp||playing||court?.active||souvenir?.active||folio?.on||placing))haltStride()
 const act=!panelUp&&(activeSport||stride.on||glance||pair||souvenir?.active||playing&&!playing.paused||court?.active||keys.size||dx||dy||rise||abs(w.bob)>.014||w.hop||abs(w.vz)>.006||drag||changed)
 if(act){if(pace.rest)wake();pace.last=t}
 if(!settled&&(pace.rest||pace.still)){wake()}
 const quiet=panelUp?t-pace.last>180:t-pace.last>1540
 // 释放前台预算给用户的其他窗口，保留分区加载队列的推进。
 if(pace.inactive&&t-prev<325)return
 let samples=0,ambient=false
 if(quiet&&settled&&!act&&!panelUp&&!court?.active&&!folio?.on&&(cast?.active||shoal?.active||shoal?.bathing||shoal?.wave.length)){
  const smooth=cast.schoolmates41?.smooth||!!cast.act||cast.water?.busy||shoal?.wave.some(v=>v.amp>.5)||shoal?.cool>0||!!cast.flock.site&&cast.flock.t<6||cast.flock.birds?.some(b=>b.air>0)
  ambient=!smooth
  if(ambient&&t-prev<(shoal?.inWater?46:shoal?.near?64:cast.flock.site?73:cast.pose.live&&t-pace.last<9200?63:149))return
 }else if(quiet&&settled&&!act){
  const n=r.q&&!r.pixel41&&!idleCourt&&!court?.active&&!r.noSample&&!panel&& !args.has('nostill')?(r.q===1?4:8):0
  if(pace.still>=n&&prev){
   if(!pace.rest){pace.mode='静止省电';pace.rest=true;describe(0);stopQueue()}
   return
  }
  if(t-prev<51)return
  if(n){
   if(!pace.still){r.superN=0;pace.quiet=loopTime}
   samples=n
  }
 }else if(pace.rest)wake()
 const desired=lockRate?1000/lockRate-1.1:cadence.gap(flags.eco)
 const gap=panelUp&&settled?78:budget.level===2?max(30.28,desired):desired
 if(!samples&&prev&&t-prev<gap)return
 if(!onTime(t))return
 if(!samples&&pace.still){prev=0;pace.still=0}
 pace.mode=samples?'细化画面':panelUp?'浏览菜单':'漫游'
 render(t,samples,ambient)
 if(samples)pace.still++
 pace.scene={a:w.a,pitch:w.pitch,p:w.p.slice(),rev:w.revision}
 pace.presented++
 if(!pace.lost){
  const g=r.gl,sync=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(sync)pace.syncs.push(sync)
 }
}

function coverCam(){
 atCover=true
 let s=db.demo.seat
 const a=db.actions[s];w.place(a.p,2.764,.028,true,true);w.eyeZ=a.p[2]+1.23
 // 让开场画面成为后排的真实一瞥，点击后从东门开始
 return {p:[a.p[0]+.243,a.p[1]-.148,a.p[2]+1.324],a:2.54,pitch:-.034,fov:59.}
}
function render(now,samples=0,ambient=false){
 let diff=prev?Math.max(.001,Math.min(.125,(now-prev)/1000)):1/60
 const delta=prev?now-prev:16.67
 prev=now;if(samples)diff=0;else loopTime+=diff
 if(!ready)return
 if(cast&&(window.JLVisit41?.active||cast.schoolmates41))
  cast.visitFrame41(flags.active&&!placing&&!panel&&!court?.active&&!court?.pending&&!folio?.on&&
   !souvenir?.active&&!atelier?.visible&&!graduation.busy&&!graduation.proof&&(!playing||!!playing.room))
 JLPhone.detach(!!court?.active)
 if(panel==='wardrobe'){cast.mirror(diff);return}
 if(flags.active&&!panel&&!placing&&!souvenir?.active){
  if(court?.active)court.update(diff,now)
  else if(playing&&folio?.on){w.step(0,0,0,diff)}
  else if(playing){const steps=Math.ceil(diff*60);for(let i=0;i<steps&&playing;i++)guide(diff/steps)}
  else manual(diff)
 }
 if(panel==='sPlay41')window.JLSports41.frame(diff)
 if(panel==='rFind')recess.step(diff)
 let c=w.camera()
 if(panel==='rExtra')side41.eye(c)
 if(panel==='rFind')recess.eye(c)
 if(!flags.active)c=coverCam()
 else if(court?.active)c=court.eye(c)
 else if(folio?.on){folio.tick(now,c);c=folio.eye(c)}
 if(shoal)shoal.update(panel?0:diff,flags.active&&!souvenir?.active&&!court?.active&&!folio?.on&&!playing)
 if(souvenir?.capture)souvenir.before()
 if(cast)c=cast.tick(c,panel&&!(panel==='sPlay41'&&window.JLSports41.playing())?0:diff,flags.active&&!court?.active&&!folio?.on&&panel!=='piano'&&panel!=='rFind'&&panel!=='rExtra'&&(panel!=='sPlay41'||window.JLSports41.running()))
 if(panel==='sPlay41')c=window.JLSports41.eye(c)
 if(shoal?.scoop)shoal.pin()
 if(!court?.active&&cast)sound.giggle.sync(!panel&&flags.active&&!folio?.on&&cast.third&&!w.fly&&cast.act==='laugh'&&cast.matches(cast.id,cast.year)?cast.age:-1)
 if(!panel&&flags.active&&!court?.active&&!souvenir?.active){
  if(now-byTime>88){nearby();status();atDesk?.update();recess.pass();if(playing)soundHint();byTime=now}
  $('compass').style.transform='rotate('+((w.a-atlas.heading())*180/PI)+'deg)'
 }
 renderer.dusk+=(duskGoal-renderer.dusk)*(1-Math.exp(-diff*.916))
 if(side41.dusk)renderer.dusk=1
 if(graduation.busy)graduation.draw(c,loopTime)
 else renderer.render(c,samples?pace.quiet:loopTime,samples)
 greetings41.show(window.JLVisit41)
 if(souvenir?.capture)souvenir.after()
 if(panel==='rFind')recess.painted()
 frames++
 if(flags.active&&(!panel||window.JLSports41.playing())&&!placing&&!samples&&!ambient&&!pace.inactive&&!court?.solo?.guide){
  if(statsTime<0){statsTime=now;return}
  pace.running++
  stats.push(delta);interval.push(delta)
  if(stats.length>420)stats.shift()
  if(now-statsTime>1160&&interval.length>8){
   const fps=1000*interval.length/interval.reduce((a,b)=>a+b,0)
   // 自适应和面板都使用实际绘制间隔，目标间隔已包含用户选择的帧率上限。
   if(flags.perf)describe(fps)
   const sorted=interval.slice().sort((a,b)=>a-b)
   chooseBudget(fps,renderer.stats,now,sorted[Math.floor(.95*sorted.length)])
   interval=[];statsTime=now
  }
 }else resetBudgetWindow()
}
function loop(t){
 if(allowLoop&&!flags.paused){
  nextScene(t)
  requestAnimationFrame(loop)
 }
}
function compareReturn(){}
async function resumeMovie(obj){
 if(!obj||!Array.isArray(obj.p)||obj.p.length!==3||![...obj.p,obj.a,obj.pitch].every(Number.isFinite))return
 const pano=false
 if(pano)duskGoal=renderer.dusk=+!!obj.dusk
 else if(args.has('film')){
  if(Number.isFinite(obj.dusk))duskGoal=renderer.dusk=clamp(obj.dusk,0,1)
  // 过门机位先让出门洞，再从实际楼面找站立点。不强制关上玩家主动打开的门。
  if(Array.isArray(obj.doors))db.meta.filmDoors?.forEach((id,k)=>{
   if(Number.isFinite(obj.doors[k])&&obj.doors[k]>.03&&db.actions[id]?.type==='door')w.set(id,1,true,true)
  })
 }
 if(obj.seat){
  await goto(db.demo.walk.at(-1),obj.a,obj.pitch,false,true,db.demo.seat)
 }
 else{
  let p=obj.p.slice();p[2]-=1.63
  if(pano&&obj.pano==='west'){
   const o=db.spots.find(x=>x.k==='T2'&&x.name==='转角的落日')
   if(o){
    p=o.p.slice()
    // 视点落在窗里侧，朝向③号楼时从最北格看出去，避免转角承重墙正好挡住视线。
    p[0]=35.827;p[1]=95.768
   }
  }
  let fly=!!obj.fly
  if(!fly){
   let q=w.free(p,3.3)
   if(q)p=q
   else if(!obj.indoor)fly=true
   else p=w.drop(p)||p
  }
  await goto(p,obj.a,obj.pitch,fly)
 }
 $('movieBar').hidden=!pano&&window.parent===window&&!args.has('film')
 $('movieBar').querySelector('button').textContent=pano?'↶　回到全景':'↶　回到短片'
 if(!pano)compareReturn()
 if(pano){tell(obj.seat?'仍在最后一排，按 E 或 Esc 起身':obj.pano==='west'?'落在窗内的走廊上':obj.fly?'从全景机位开始飞行':'已到达全景附近的可站立位置');return}
 tell(args.has('ref')?'从对照图的方向继续，视野按当前窗口调整':obj.indoor?'从镜头附近的可站立位置继续':'已回到短片机位')
}
function showFailure(text){
 if($('restHelp'))return
 const layer=document.createElement('section')
 layer.id='restHelp';layer.setAttribute('role','alertdialog');layer.setAttribute('aria-label','校园暂停')
 const box=document.createElement('div'),title=document.createElement('h2'),p=document.createElement('p')
 title.innerText='先歇一会儿';p.innerText=text
 const retry=document.createElement('a')
 retry.href=window.JLHttp.retry()
 retry.textContent='用流畅画质重新打开'
 const leave=document.createElement('a')
 leave.href=inWindow('../index.html');leave.textContent='回到首页'
 box.append(title,p,retry,leave);layer.append(box);document.body.append(layer);retry.focus({preventScroll:true})
}
// 分区缺失时只保留一个轻量计时器，不为等待网络持续重画。转身、换楼后不追回旧楼层。
let floorTimer=0
// 主屏缓存和本机 WebView 在无外网时也可能正常响应。允许静止时补读一轮，
// 若仍然离线且失败则停下，恢复联网、重新进入或换位置时再试。
function retryAllowed(key){
 return navigator.onLine!==false||(renderer.failedLoads?.get(key)??0)<2
}
function planRetry(){
 clearTimeout(floorTimer)
 const queue=renderer?.pendingRetry
 if(!queue?.size||document.hidden||pace.lost||budget.level===3)return
 let due=Infinity
 for(const [key,at] of queue)if(retryAllowed(key)&&at<due)due=at
 if(!Number.isFinite(due))return
 floorTimer=setTimeout(retryNearby,Math.max(24,due-performance.now()+8))
}
async function retryNearby(){
 const queue=renderer?.pendingRetry
 if(!queue?.size||document.hidden||pace.lost||budget.level===3)return
 if(!ready||placing||renderer.iosPlacement){
  clearTimeout(floorTimer);floorTimer=setTimeout(retryNearby,800);return
 }
 const t=performance.now()
 let pending=false
 for(const [key,due] of queue)if(due<=t&&retryAllowed(key)){queue.delete(key);pending=true}
 if(!pending){planRetry();return}
 wake()
 try{await renderer.around(w.camera().p)}
 finally{wake();planRetry()}
}
window.addEventListener('jl-room-deferred',planRetry)
window.addEventListener('online',()=>{
 const queue=renderer?.pendingRetry
 if(!queue?.size)return
 for(const key of queue.keys()){queue.set(key,0);renderer.failedLoads?.delete(key)}
 planRetry()
})
window.addEventListener('pageshow',planRetry)
document.addEventListener('visibilitychange',planRetry)
window.addEventListener('jl-room-missing',()=>tell('本层模型尚未到齐，稍后会自动重试',4200))
view.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 pace.lost=true;flags.paused=true;resetThumbs()
 if(ready)storePos()
 unlock();sound?.ctx?.suspend().catch(()=>{})
 showFailure('浏览器已释放图形资源，画面和声音都已暂停。可以关闭其他占用较高的窗口后再回来。')
})
function error(e){
 console.error(e.stack||e)
 bar(0,'未能打开校园。'+e.message)
 if(ready)tell(e.message,5800)
 else if(!pace.lost)showFailure(e.message)
}
try{
 bar(.07,'读取房间和行走路线')
 // 校园取景缩略图等内存预检通过后，才与场景数据并行读入。
 db=await readDB(p=>bar(.074+p*.052,'读取房间和行走路线'))
 bar(.128,'整理楼梯、门和座位')
 await JLRender.yieldWork()
 profile=JLProgress.open(db,read)
 keyName=profile.key
 cached=profile.current
 const input=cached.walkInput
 stride.turn=Number.isFinite(input?.turn)?clamp(input.turn,.5,1.65):1
 stride.walk=Number.isFinite(input?.walk)?clamp(input.walk,.55,1.65):1
 stride.fly=Number.isFinite(input?.fly)?clamp(input.fly,.25,1.5):1
 if(db.meta.siteMap?.edge)atlas.load(input?.goal)
 else $('pinOpen').hidden=true
 flags.eco=input?.eco===true
 flags.pad=input?.pad===true
 if(input?.coarse===defaultTouch&&typeof input.touch==='boolean'){
  flags.touch=input.touch;flags.run=flags.touch&&input.run===true
 }
 JLShoal.configure(db)
 w=await Walk.open(db,cached.states||{},JLRender.yieldWork)
 quality=args.has('quality')?+args.get('quality'):cached.quality??(db.meta.lightWeb?0:1)
 if(![0,1,2].includes(quality))quality=1
 hasInk=cached.ink||{}
 duskGoal=cached.dusk||0
 sound=new JLSound();sound.silent=!!cached.silent
 w.onchange=onUse;w.stepCb=()=>!(cast?.third&&cast.shown&&cast.pose.live)&&w.p[2]>-.26&&sound.step(keys.has('ShiftLeft')||keys.has('ShiftRight')||flags.run)
 w.landCb=()=>{
  $('jump').classList.remove('inAir')
  if(w.p[2]>-.26)sound.step(true)
 }
 // 从分享链接进入时，先画东门并直接准备目的地。普通首页保留后排开场镜头。
 const first=args.get('start')||''
 const fromSchool=!args.has('solo')&&(
  ['go','guide','lake','dining','milk','wardrobe','lotus','trellis','bridge','stairs','flowers','diy','group','fish','swim','waterfowl','piano','relay','window','graduate','ping','track','lunch','duty','sounds'].includes(first)
  ||(!first&&(args.has('walkto')&&db.meta.nav?.[args.get('walkto')]
   ||args.has('room')&&w.byRoomId?.has(args.get('room'))
   ||args.has('point')&&db.spots[+args.get('point')]
   ||args.has('trip')&&Object.hasOwn(db.meta.trips||{},args.get('trip'))
   ||args.has('recover'))))
 const gateView=()=>{
  atCover=true
  const o=db.spots[db.starts['E:1']||0]
  w.place(o.p,o.a,o.pitch||0,true,true)
  const eye=o.p.slice()
  eye[2]+=1.62
  return {p:eye,a:o.a,pitch:o.pitch||0,fov:64}
 }
 const home=fromSchool?gateView():coverCam()
 bar(.154,'布置窗帘、课桌和光线')
 renderer=await Engine.open(view,db,w,budget.level===2?0:quality,p=>bar(.154+p*.092,'布置窗帘、课桌和光线'))
 if(budget.level===1)quality=renderer.q
 let whenResize
 JLPhone.init(()=>{
  resetThumbs();resetBudgetWindow()
  if(panel==='atlas'){atlas.release();requestAnimationFrame(atlas.refresh)}
  clearTimeout(whenResize);wake()
  whenResize=setTimeout(setSize,65)
 },flags.touch&&args.get('wide')==='1')
 document.body.classList.toggle('withTouch',flags.touch)
 JLArt.bind(()=>{
  if(pace.lost||renderer.gl.isContextLost())return false
  stopQueue();resetBudgetWindow();pace.lock=0;pace.running=0;prev=0
  if(!setSize())return false
  if(court?.solo)court.solo.stillSince=0
  renderer.mirrorCam=null;renderer.reuse=null
  wake();return true
 })
 setSize();qualityUI();renderer.dusk=duskGoal
 renderer.quickEntry=!!fromSchool
 if((first==='go'||first==='guide')&&fromSchool)renderer.atGate=home.p.slice()
 await renderer.boot(p=>bar(p,p<.6?'准备校园和校舍':'载入教室与走廊'))
 for(const key in hasInk)if(db.actions[+key]?.type==='chalk')trackInk(+key)
 bar(.942,'校准窗外视线')
 if(!fromSchool)await renderer.around(home.p,true)
 else if(first==='milk'||first==='wardrobe'||first==='diy')await renderer.load('T1_f3',true)
 renderer.render(home,0.)
 renderer.quickEntry=false
 if(db.meta.first){
  $('edition').innerText='首条路线试走　/　东门到最后一排'
  $('coverNote').innerText='阶段版　·　楼内含推算与示意，窗外楼群和景观正在补建'
 }
 if(db.meta.study){$('edition').textContent='全校建筑试走　/　22 个分区';$('coverNote').textContent='阶段版　·　室内含推算和示意。场地、植被与光照施工中。'}
 $('resume').hidden=!cached.position
 folio=new JLFolio({db,w,renderer,flags,sound,remember,open,close,reset,goto,unlock,take,tell,status,size:setSize,ui:updateUI,sfx:soundOn,get panel(){return panel},get busy(){return placing},get dusk(){return duskGoal},setDusk(v){renderer.dusk=duskGoal=v?1:0;updateUI();storeLater()},clear:resetThumbs})
 court=new JLPlayHub({db,w,renderer,folio,storePos,resumeClock(){wake();prev=0;interval=[];statsTime=0;stopQueue()},flags,sound,commands,soundOn,open,close,goto,take,tell,unlock,ui:updateUI,axes:()=>[dx,dy],clear:resetThumbs,save:storeLater,get panel(){return panel},get busy(){return placing}})
 cast=renderer.cast=new JLCast(renderer,w,sound,cached.actor||{},{sync:updateUI,tell,wake,save:storeLater})
 atelier=new JLAtelier(cast,{wake,tell,unlock,ondelete:key=>souvenir?.forget(key)},cached.actor)
 souvenir=cast.group=new JLSouvenir(cast,atelier,{wake,tell,unlock,restore(){resetThumbs();prev=0;updateUI();wake()}})
 shoal=renderer.shoal=new JLShoal(w,renderer,sound,cast,tell)
 const catchLog=read('JL1-Koi')
 if(Number.isSafeInteger(catchLog?.count)&&catchLog.count>=0){
  shoal.count=catchLog.count;shoal.gold=catchLog.gold&7;shoal.all=shoal.gold===7
 }
 shoal.persist=(count,gold)=>write('JL1-Koi',{count,gold})
 if(cached.actor||court.style===cast.id)court.cut=cast.cut()
 window.JL={db,w,renderer,folio,court,cast,pace,cadence,stride,wake,get pressure(){return budget.level},get solo(){return court.solo},commands,flags,atlas,locate,goto,render,storePos,nearby,guide,get playing(){return playing},get selected(){return current[pickIndex]},get stats(){return stats},get dt(){return prev},get ink(){return hasInk},get audio(){return sound},resumeMovie}
 atDesk=initDesk()
 bar(1,'准备好了');ready=true
 await nextFrame()
 $('loading').hidden=true;$('pick').hidden=false
 if(args.has('solo'))court.show()
 else if(args.get('start')==='milk'){
  await commands.wardrobe()
  cast.trial=5;cast.turnTo=cast.yaw=-.797;cast.laughter=0;cast.refresh()
 }
 else if(['lotus','trellis','bridge'].includes(args.get('start'))&&db.spots.find(s=>s.kind===args.get('start')))await locate(db.spots.find(s=>s.kind===args.get('start')))
 else if(args.get('start')==='group')await takeGroup()
 else if(args.get('start')==='diy')commands.diy()
 else if(['fish','swim'].includes(args.get('start'))){
  if(args.get('view')==='third')cast.third=true
  if(args.get('start')==='fish')await poolSide()
  else await swimHere()
 }
 else if(args.get('start')==='flowers')await seeFlowers(args.get('building'))
 else if(args.get('start')==='piano')await byPiano(args.get('building'))
 else if(['lunch','duty','sounds'].includes(args.get('start')))await side41.start(args.get('start'))
 else if(args.get('start')==='graduate')await graduation.open(true)
 else if(args.get('start')==='recess')recess.menu()
 else if(['ping','track'].includes(args.get('start'))&&window.JLSports41)await window.JLSports41.start(args.get('start'))
 else if(args.get('start')==='window')await recess.find(args.get('building'))
 else if(args.get('start')==='relay')await recess.piano(args.get('building'))
 else if(args.get('start')==='stairs')await toStairs(args.get('building')||'T1',args.get('level')||3)
 else if(['go','seat','guide','map','pin','lake','dining','waterfowl','wardrobe','trips'].includes(args.get('start')))await commands[args.get('start')]()
 else if(args.has('walkto')){
  atDesk.incoming('walkto')
  const dest=db.rooms.find(v=>v.id===args.get('walkto'))
  if(dest&&db.meta.nav?.[dest.id])await walkTo(dest,queryWindow(dest,'walkto'))
  else tell('暂时没有这条路线，可以在楼层地图中选择。')
 }
 else if(args.has('room')){
  atDesk.incoming('room')
  const dest=db.rooms.find(v=>v.id===args.get('room'))
  if(dest)await enterRoom(dest,queryWindow(dest,'room'))
 }
 else if(args.has('point')){
  let o=db.spots[+args.get('point')]
  if(o)await locate(o)
 }else if(args.has('recover')){if(cached.position)await locate(cached.position);else await commands.go()}
 else if(args.has('trip'))await excursion(args.get('trip'))
 else if(args.has('shot')){
  let a=null
  try{a=JSON.parse(args.get('shot'))}catch{}
  if(Array.isArray(a?.p)&&a.p.length===3&&a.p.every(n=>Number.isFinite(n)&&Math.abs(n)<2000))await resumeMovie(a)
  else tell('未识别这个机位，可以从东门开始。')
 }
 await schoolTrip41.resume()
 if(flags.active&&!atCover&&!placing)schoolTrip41.launch()
 compareReturn()
 requestAnimationFrame(loop)
}catch(e){error(e)}
})()
