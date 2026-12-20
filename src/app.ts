interface Frame {y:number;z:number}
interface Options {miniToolEnv?:{buildVersion?:number|string}}
interface Bridge {
 getLaunchOptions():Promise<Options>
 vibrateShort(o:{type:string}):Promise<void>
 startGyroscope(o:{interval:string}):Promise<void>
 stopGyroscope():Promise<void>
 onGyroscopeChange(fn:(f:Frame)=>void):void
 offGyroscopeChange(fn:(f:Frame)=>void):void
}
interface Window {xhs?:{launchOptions?:Options;miniTool?:Bridge}}
const el=(id:string)=>document.getElementById(id)!
const scene=el('scene'),pet=el('pet'),say=el('say')
let reset=0,nap=0,center=0,count=0,last=0,angle=0
let audio:AudioContext|undefined,api:Bridge|undefined
function grunt(high:boolean){
 try{
  if(!audio)audio=new AudioContext()
  const ctx=audio
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  for(const offset of [0,.19]){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset
   osc.type='triangle'
   osc.frequency.setValueAtTime(high?390:215,t)
   osc.frequency.exponentialRampToValueAtTime(high?645:340,t+.065)
   osc.frequency.exponentialRampToValueAtTime(offset?150:195,t+.16)
   gain.gain.setValueAtTime(0,t)
   gain.gain.linearRampToValueAtTime(.15,t+.025)
   gain.gain.exponentialRampToValueAtTime(.001,t+.16)
   osc.connect(gain).connect(ctx.destination)
   osc.start(t);osc.stop(t+.17)
  }
 }catch{}
}
function pose(kind:string,msg:string){
 scene.setAttribute('class',kind)
 say.textContent=msg
}
function rest(){
 clearTimeout(nap)
 nap=window.setTimeout(()=>pose('sleep','呼噜噜…'),18000)
}
function react(kind:string,msg:string){
 clearTimeout(reset)
 rest()
 pose(kind,msg)
 reset=window.setTimeout(()=>pose('','再陪我玩一会儿嘛～'),kind==='mad'?3800:1800)
 grunt(kind==='joy jump')
 try{api?.vibrateShort({type:'medium'}).catch(()=>{})}catch{}
}
rest()
function tap(){
 const now=Date.now()
 count=now-last<950?count+1:1
 last=now
 if(count>=5){count=0;react('mad','哼！摸摸头再说！')}
 else if(count===3)react('joy jump','阿嚏！谁挠我痒痒？')
 else react('joy pop',count===1?'哼唧！再戳两下？':'啊…啊…')
}
function tilt(a:number){
 angle=Math.max(-24,Math.min(24,a))
 pet.style.transform='rotate('+angle+'deg)'
 clearTimeout(center)
 center=window.setTimeout(()=>{angle=0;pet.style.transform=''},420)
}
let down:{id:number;x:number;y:number;head:boolean;nose:boolean;moved:boolean}|undefined
scene.onpointerdown=e=>{
 if(down)return
 scene.setPointerCapture(e.pointerId)
 down={id:e.pointerId,x:e.clientX,y:e.clientY,nose:el('nose').contains(e.target as Node),head:e.clientY<scene.getBoundingClientRect().top+scene.clientWidth*.36,moved:false}
 if(down.nose)tap()
}
function rub(){react('joy','呼噜噜… 手别停呀 ♡')}
scene.onpointermove=e=>{
 if(!down||down.id!==e.pointerId)return
 const dx=e.clientX-down.x
 if(Math.abs(dx)+Math.abs(e.clientY-down.y)>9){
  if(!down.moved&&down.head)rub()
  down.moved=true
  tilt(dx*.32)
 }
}
scene.onpointerup=e=>{
 if(!down||down.id!==e.pointerId)return
 if(!down.nose&&!down.moved){
  if(down.head)rub()
  else react('joy jump','起飞！接住我呀！')
 }
 down=undefined
}
scene.onlostpointercapture=scene.onpointercancel=e=>{if(down?.id===e.pointerId)down=undefined}
function frame(f:Frame){
 if(!down&&Number.isFinite(f.z)&&Number.isFinite(f.y)&&Math.abs(f.y-f.z)>.06)tilt(angle*.85+(f.y-f.z)*4)
}
let running=false
async function syncMotion(){
 if(!api||running===!document.hidden)return
 running=!document.hidden
 if(!running){
  api.offGyroscopeChange(frame)
  await api.stopGyroscope()
 }else{
  try{
   api.onGyroscopeChange(frame)
   await api.startGyroscope({interval:'ui'})
   document.querySelector('footer')!.textContent='轻轻转动手机 · 来回摸头 · 戳戳鼻子'
  }catch{running=false;api.offGyroscopeChange(frame)}
 }
}
async function init(){
 const x=window.xhs
 if(!x?.miniTool)return
 const opts=x.launchOptions?.miniToolEnv?.buildVersion?x.launchOptions:await x.miniTool.getLaunchOptions()
 const v=Number(opts.miniToolEnv?.buildVersion)
 if(!Number.isSafeInteger(v)||v<9500000)return
 api=x.miniTool
 document.addEventListener('visibilitychange',()=>syncMotion().catch(()=>{}))
 await syncMotion()
}
init().catch(()=>{})
