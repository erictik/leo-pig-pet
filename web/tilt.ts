interface OrientationAccess {requestPermission?:()=>Promise<string>}
function follow(event:DeviceOrientationEvent){
 if(event.gamma!==null&&!down)tilt(event.gamma*.7)
}
const permission=(window.DeviceOrientationEvent as OrientationAccess|undefined)?.requestPermission
if(permission){
 scene.addEventListener('pointerdown',async()=>{
  try{
   if(await permission.call(window.DeviceOrientationEvent)==='granted')
    window.addEventListener('deviceorientation',follow)
  }catch{}
 },{once:true})
}else window.addEventListener('deviceorientation',follow)
