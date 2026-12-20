interface Frame {y:number;z:number}
interface Options {miniToolEnv?:{buildVersion?:number|string}}
interface Bridge {
 setKeepScreenOn(o:{keepScreenOn:boolean}):Promise<void>
 getLaunchOptions():Promise<Options>
 vibrateShort(o:{type:string}):Promise<void>
 startGyroscope(o:{interval:string}):Promise<void>
 stopGyroscope():Promise<void>
 onGyroscopeChange(fn:(f:Frame)=>void):void
 offGyroscopeChange(fn:(f:Frame)=>void):void
}
interface Window {xhs?:{launchOptions?:Options;miniTool?:Bridge}}
const el=(id:string)=>document.getElementById(id)!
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
const room=document.querySelector('main')!
const clock=document.querySelector('time')!
const notice=document.querySelector('aside')!
let rotated=false,manual=false,messageTimer=0
function message(text:string){
 notice.textContent=text
 clearTimeout(messageTimer)
 messageTimer=window.setTimeout(()=>notice.textContent='',3200)
}
const packs:Record<string,string>[]=JSON.parse(el('packs').textContent!)

const light=el('light') as HTMLInputElement
const land=el('land') as HTMLInputElement
const sound=el('sound') as HTMLInputElement
const say=el('say')
function createPet(root:HTMLElement,i:number){
 const el=(id:string)=>root.querySelector<HTMLElement>('[data-node='+id+']')!
 const scene=el('scene'),currentId=packs[i].id
let reset=0,nap=0,center=0,count=0,last=0,angle=0
function pose(kind:string,msg:string){
 scene.setAttribute('class',kind+(currentId==='sun-cat'?' cat':''))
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
 if(sound.checked)grunt(kind==='joy jump')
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
// Damped spring rig. Coordinates are in the SVG viewBox.
const clamp=(v:number,n:number)=>Math.max(-n,Math.min(n,v))
const joint=(id:string,k:number)=>{
 const node=el(id)
 let x=0,y=0,vx=0,vy=0
 return (tx:number,ty:number,transform:(a:number,b:number)=>string)=>{
  vx=(vx+(tx-x)*k)*.71
  vy=(vy+(ty-y)*k)*.71
  x+=vx;y+=vy
  node.setAttribute('transform',transform(x,y))
  return Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(vx)+Math.abs(vy)
 }
}
const torso=joint('pet',.14),face=joint('face',.22),ear=joint('flop',.095),tip=joint('upright',.12),nose=joint('snout',.19)
const move=(x:number,y:number)=>'translate('+x+' '+y+')'
let dx=0,dy=0,pull=false,raf=0,previous=0
function draw(t:number){
 if(t-previous<13){raf=requestAnimationFrame(draw);return}
 previous=t
 const a=dx+angle*2
 let error=torso(a,dy,(x,y)=>move(x*.44,y*.5)+' rotate('+x*.21+' 180 245) scale(1 '+(1-y*.001)+')')
 error+=face(a*.29,dy*.24,move)
 error+=ear(a,dy,(x,y)=>'rotate('+(x*.43-y*.32)+' 120 78)')
 error+=tip(a,dy,(x,y)=>'rotate('+(x*.24+y*.26)+' 248 92)')
 error+=nose(pull?dx*.4:a*.075,pull?dy*.36:0,move)
 raf=error>.025?requestAnimationFrame(draw):0
}
function render(){if(!raf)raf=requestAnimationFrame(draw)}
let sign=0,change=0,turns=0,cooldown=0
function shake(speed:number,threshold:number){
 const now=performance.now()
 if(now<cooldown||Math.abs(speed)<threshold)return
 if(now-change>630){turns=0;sign=0}
 if(Math.sign(speed)===sign||now-change<75)return
 sign=Math.sign(speed);change=now
 if(++turns>=4){
  cooldown=now+2900;turns=0
  react('dizzy','晕乎乎… 抱紧我！')
 }
}
function tilt(a:number){
 if(down||document.hidden)return
 angle=clamp(a,21)
 if(Math.abs(angle)>5&&scene.classList.contains('sleep')){pose('','哼唧！');rest()}
 render()
 clearTimeout(center)
 center=window.setTimeout(()=>{angle=0;render()},650)
}
let down:{id:number;x:number;y:number;head:boolean;moved:boolean;px:number;time:number}|undefined
scene.onpointerdown=e=>{
 if(down)return
 scene.setPointerCapture(e.pointerId)
 const box=scene.getBoundingClientRect()
 down={id:e.pointerId,x:e.clientX,y:e.clientY,head:rotated?box.right-e.clientX<box.height*.385:e.clientY<box.top+box.width*.385,moved:false,px:e.clientX,time:e.timeStamp}
 pull=el('nose').contains(e.target as Node)
 angle=0;rest()
 if(scene.classList.contains('sleep'))pose('','哼唧！')
 render()
}
function rub(){react('joy','呼噜噜… 手别停呀 ♡')}
scene.onpointermove=e=>{
 if(!down||down.id!==e.pointerId)return
 const scale=360/scene.clientWidth
 const x=(rotated?e.clientY-down.y:e.clientX-down.x)*scale,y=(rotated?down.x-e.clientX:e.clientY-down.y)*scale
 if(!down.moved&&Math.abs(x)+Math.abs(y)<6)return
 if(!down.moved&&down.head)rub()
 down.moved=true
 const dt=e.timeStamp-down.time
 if(dt>=12){
  shake((e.clientX-down.px)*scale/dt,.95)
  down.time=e.timeStamp;down.px=e.clientX
 }
 dx=clamp(x*.65,48);dy=clamp(y*.7,48);render()
}
function release(e:PointerEvent){
 if(!down||down.id!==e.pointerId)return
 if(e.type==='pointerup'&&!scene.classList.contains('dizzy')){
  if(pull)tap()
  else if(!down.moved){if(down.head)rub();else react('joy jump','起飞！接住我呀！')}
  else if(dy< -35)react('joy jump','起飞！接住我呀！')
 }
 down=undefined;dx=dy=0;pull=false;rest();render()
}
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=release
function frame(f:Frame){
 if(root.hidden||down||!Number.isFinite(f.z)||!Number.isFinite(f.y))return
 const speed=Math.abs(f.z)>Math.abs(f.y)?-f.z:f.y
 shake(speed,2.6)
 if(Math.abs(speed)>.06)tilt(angle*.89+speed*3.5)
}
 const pack=packs[i]

 const layers:Record<string,string>={rightEar:'[data-node=upright] path',body:'[data-node=outline]',leftEar:'[data-node=ear]',nose:'[data-node=nose] path',feet:'[data-node=feet]',tail:'[data-node=back]'}
 for(const key of Object.keys(layers))root.querySelector(layers[key])!.setAttribute('d',pack[key])
 el('coat').setAttribute('fill',pack.color)
 root.querySelector('[data-node=nose] path')!.setAttribute('fill',pack.accent)
 el('feet').setAttribute('fill',pack.accent)

 scene.setAttribute('aria-label',pack.name)
 clearTimeout(reset);count=0;pose('','摸摸头  戳戳鼻子');rest()

 return {frame,tilt,shake,root,busy:()=>!!down,wake:()=>{pose('','哼唧！');rest()}}
}
const template=document.querySelector('section')!
const pets=packs.map((pack,i)=>{
 const root=i?template.cloneNode(true) as HTMLElement:template
 if(i)document.querySelector('article')!.appendChild(root)
 const pet=createPet(root,i)
 const label=document.createElement('label')
 const check=document.createElement('input')
 check.type='checkbox';check.checked=i<2;root.hidden=!check.checked
 label.textContent=pack.name+' · '+pack.author
 label.appendChild(check)
 check.onchange=()=>{
  if(!check.checked&&pets.filter(p=>!p.root.hidden).length===1){
   check.checked=true;message('至少保留一只宠物');return
  }
  root.hidden=!check.checked
  layout()
 }
 el('choices').appendChild(label)
 return pet
})
function frame(f:Frame){for(const pet of pets)pet.frame(f)}
function tilt(a:number){for(const pet of pets)if(!pet.root.hidden)pet.tilt(a)}
function shake(v:number,n:number){for(const pet of pets)if(!pet.root.hidden&&!pet.busy())pet.shake(v,n)}
function toggleSettings(){
 const panel=el('prefs')
 panel.hidden=!panel.hidden
 el('gear').setAttribute('aria-expanded',String(!panel.hidden))
}
el('gear').onclick=el('close').onclick=toggleSettings
land.onchange=()=>{manual=land.checked;layout()}
function layout(){
 const visible=pets.filter(p=>!p.root.hidden)
 room.classList.toggle('multi',visible.length>1)
 document.querySelector('h1')!.textContent=visible.length>1?'桌边小伙伴':packs[pets.indexOf(visible[0])].name
 const limit=91/visible.length
 for(const pet of visible)pet.root.style.maxWidth=limit+(manual&&innerHeight>innerWidth?'vh':'vw')
 rotated=manual&&innerHeight>innerWidth
 room.classList.toggle('rotated',rotated)
 room.classList.toggle('wide',rotated||innerWidth>innerHeight)
}
layout()
window.addEventListener('resize',layout)
function tick(){
 const date=new Date()
 clock.textContent=('0'+date.getHours()).slice(-2)+':'+('0'+date.getMinutes()).slice(-2)
 window.setTimeout(tick,60000-date.getSeconds()*1000-date.getMilliseconds())
}
tick()
setInterval(()=>{
 if(!document.hidden&&!pets.some(p=>p.busy())&&room.classList.contains('wide')){
  room.classList.toggle('roam')
  for(const pet of pets)if(!pet.root.hidden)pet.wake()
 }
},48000)
function bindScreen(set:(on:boolean)=>Promise<unknown>){
 let queue=Promise.resolve()
 function sync(){
  const on=!document.hidden&&light.checked
  queue=queue.then(async()=>{
   try{await set(on);el('status').textContent=on?'已开启屏幕常亮':'常亮已关闭'}catch{el('status').textContent='未能开启常亮，请检查设备设置'}
  })
 }
 light.onchange=sync
 document.addEventListener('visibilitychange',sync)
 sync()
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
 if(v>=9550000&&typeof api.setKeepScreenOn==='function')bindScreen(on=>api!.setKeepScreenOn({keepScreenOn:on}))
 document.addEventListener('visibilitychange',()=>syncMotion().catch(()=>{}))
 await syncMotion()
}


init().catch(()=>{})
