interface OrientationAccess {requestPermission?:()=>Promise<string>}
let previousGamma=0,previousTime=0,lastForce=-1000
function follow(event:DeviceOrientationEvent){
 if(event.gamma===null||document.hidden)return
 const dt=event.timeStamp-previousTime
 const diff=event.gamma-previousGamma
 if(performance.now()-lastForce>700&&dt>0&&dt<200&&Math.abs(diff)<90)shake(diff/dt,.16)
 previousGamma=event.gamma;previousTime=event.timeStamp
 tilt(event.gamma*.72)
}
function acceleration(event:DeviceMotionEvent){
 const x=event.acceleration?.x??0
 if(!document.hidden&&Math.abs(x)>11){lastForce=performance.now();shake(x,11)}
}
function enable(sensor:OrientationAccess|undefined,listen:()=>void){
 if(!sensor)return
 if(!sensor.requestPermission){listen();return}
 document.querySelector('article')!.addEventListener('pointerdown',async()=>{
  try{if(await sensor.requestPermission?.()==='granted')listen()}catch{}
 },{once:true})
}
enable(window.DeviceOrientationEvent as OrientationAccess,()=>window.addEventListener('deviceorientation',follow))
enable(window.DeviceMotionEvent as OrientationAccess,()=>window.addEventListener('devicemotion',acceleration))
if('wakeLock' in navigator){
 let lock:WakeLockSentinel|undefined
 bindScreen(async on=>{
  if(on)lock=await navigator.wakeLock.request('screen')
  else await lock?.release()
 })
}
