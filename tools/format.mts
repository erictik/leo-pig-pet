import {readFileSync,lstatSync} from 'node:fs'
import {basename,dirname} from 'node:path'
export const layers=['rightEar','body','leftEar','nose','feet','tail'] as const
type Layer=typeof layers[number]
export type Pack={version:1,id:string,author:string,name:string,license:'CC-BY-4.0',color:string,accent:string}&Record<Layer,string>
export function load(file:string):Pack{
 const stat=lstatSync(file)
 if(!stat.isFile()||stat.size>32768)throw Error(file)
 const p=JSON.parse(readFileSync(file,'utf8'))
 const keys=['version','id','author','name','license','color','accent',...layers]
 if(!p||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k)))throw Error('Unexpected fields')
 if(p.version!==1||p.license!=='CC-BY-4.0'||p.id!==basename(dirname(file))||!/^[a-z][a-z0-9-]{1,39}$/.test(p.id))throw Error('Invalid metadata')
 for(const key of ['name','author'])if(typeof p[key]!=='string'||!p[key].trim()||!/^[\p{L}\p{N} ._-]{1,40}$/u.test(p[key]))throw Error(key)
 for(const key of ['color','accent'])if(typeof p[key]!=='string'||!/^#[a-f0-9]{6}$/i.test(p[key]))throw Error(key)
 for(const key of layers){
  const path=p[key]
  if(typeof path!=='string'||!/^M[MLQCZ0-9 .,-]{3,4096}$/.test(path))throw Error(key)
  for(const segment of path.match(/[MLQCZ][^MLQCZ]*/g)){
   const values=segment.slice(1).trim().split(/[ ,]+/).filter(Boolean)
   if(values.length!==({M:2,L:2,Q:4,C:6,Z:0} as Record<string,number>)[segment[0]]||
      values.some((n:string)=>!/^[-]?\d+(\.\d+)?$/.test(n)||Math.abs(Number(n))>500))throw Error(key+': '+segment)
  }
 }
 return p
}
