// Offline rigid-box study. Samples do not certify continuous motion or the final mesh.
import {lstat,open} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'

const axes=[[1,0,0],[0,1,0],[0,0,1]]
const add=(a,b)=>a.map((x,i)=>x+b[i])
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const scale=(a,k)=>a.map(x=>x*k)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const apply=(basis,[x,y,z])=>basis[0].map((n,i)=>n*x+basis[1][i]*y+basis[2][i]*z)
function rotate(v,axis,degrees){
  const a=degrees*Math.PI/180,c=Math.cos(a)
  return add(add(scale(v,c),scale(cross(axis,v),Math.sin(a))),scale(axis,dot(axis,v)*(1-c)))
}

function assemble(parts,from,to,fraction){
  const world=new Map([[null,{origin:[0,0,0],basis:axes}]])
  const boxes=[]
  for(const part of parts){
    const {id,parent,joint}=part,base=world.get(parent)
    let basis=base.basis,origin=add(base.origin,apply(basis,part.pivot))
    if(joint){
      const value=from[id]+(to[id]-from[id])*fraction
      const axis=apply(basis,part.axis)
      if(joint.type==='hinge')basis=basis.map(v=>rotate(v,axis,value))
      else origin=add(origin,scale(axis,value))
    }
    world.set(id,{origin,basis})
    boxes.push({id,internal:part.internal,basis,center:add(origin,apply(basis,part.center)),half:part.half})
  }
  return boxes
}

// Separating axis test for two oriented boxes. A shared face or edge is legal.
const epsilon=1e-9
function radius(box,axis){
  return box.half[0]*Math.abs(dot(axis,box.basis[0]))+
    box.half[1]*Math.abs(dot(axis,box.basis[1]))+box.half[2]*Math.abs(dot(axis,box.basis[2]))
}
function intersects(a,b){
  const delta=sub(a.center,b.center)
  function separate(axis,length=1){
    return Math.abs(dot(delta,axis))+epsilon*length>=radius(a,axis)+radius(b,axis)
  }
  for(const v of a.basis)if(separate(v))return false
  for(const v of b.basis)if(separate(v))return false
  for(const v of a.basis)for(const w of b.basis){
    const axis=cross(v,w),length=Math.sqrt(dot(axis,axis))
    if(length>1e-10&&separate(axis,length))return false
  }
  return true
}

// At the required zero pose all boxes are axis aligned. Once containment and
// non-overlap hold, exterior rectangles tile a face iff their areas sum to it.
function checkClosed(boxes,{envelope,closedShell},issue){
  const {center,size}=envelope
  for(let i=0;i<3;i++)for(const sign of [-1,1]){
    const face=(sign<0?'-':'+')+'XYZ'[i],j=(i+1)%3,k=(i+2)%3
    const area=size[j]*size[k]
    let covered=0
    for(const box of boxes){
      const gap=size[i]/2-sign*(box.center[i]-center[i])-box.half[i]
      if(gap < -epsilon)issue(`t=0: ${box.id} protrudes through envelope ${face}`)
      else if(gap<=epsilon){
        if(box.internal)issue(`t=0: internal part ${box.id} touches exterior ${face}`)
        covered+=4*box.half[j]*box.half[k]
      }
    }
    if(closedShell&&Math.abs(area-covered)>area*1e-9)issue(`t=0: incomplete shell coverage on face ${face}`)
  }
}

function fields(value,required,optional=[]){
  return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
    required.every(k=>Object.hasOwn(value,k))&&Object.keys(value).every(k=>required.includes(k)||optional.includes(k))
}
const bounded=n=>Number.isFinite(n)&&Math.abs(n)<=1e6
const vector=v=>Array.isArray(v)&&v.length===3&&bounded(v[0])&&bounded(v[1])&&bounded(v[2])
const box=v=>vector(v.center)&&vector(v.size)&&v.size.every(n=>n>=1e-6)
const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(id)
const failure=message=>({ok:false,issues:[message],samples:0})

export function validateMechanism(design){
  if(!fields(design,['unit','envelope','parts','frames'],['closedShell'])||
    typeof design.unit!=='string'||!/^[a-zA-Z]{1,16}$/.test(design.unit)||
    (Object.hasOwn(design,'closedShell')&&typeof design.closedShell!=='boolean'))
    return failure('Expected unit (letters), envelope, parts, frames and optional boolean closedShell')
  const {envelope,parts,frames}=design
  if(!fields(envelope,['center','size'])||!box(envelope))return failure('Expected XYZ envelope center and positive full size')
  if(!Array.isArray(parts)||parts.length<2||parts.length>128)return failure('Expected 2–128 rigid parts')
  if(!Array.isArray(frames)||frames.length<2||frames.length>128)return failure('Expected 2–128 ordered frames')

  const pending=new Map(),joints=[]
  for(const [i,p] of parts.entries()){
    if(!fields(p,['id','parent','pivot','center','size'],['joint','internal'])||
      !validId(p.id)||pending.has(p.id)||(p.parent!==null&&!validId(p.parent))||
      (Object.hasOwn(p,'internal')&&typeof p.internal!=='boolean'))
      return failure(`parts[${i}]: expected unique lowercase id, parent, pivot, center, size and optional joint or internal flag`)
    if(!vector(p.pivot)||!box(p))return failure(`${p.id}: expected XYZ pivot, center and positive full size`)
    const part={...p,half:scale(p.size,0.5)}
    if(Object.hasOwn(p,'joint')){
      const joint=p.joint
      if(p.parent===null||!fields(joint,['type','axis','range'])||!['hinge','slide'].includes(joint.type)||
        !vector(joint.axis)||Math.hypot(...joint.axis)<1e-9)
        return failure(`${p.id}: expected non-root hinge or slide with a nonzero XYZ axis and range`)
      const r=joint.range
      if(!Array.isArray(r)||r.length!==2||!bounded(r[0])||!bounded(r[1])||r[0]>0||r[1]<0||r[0]>=r[1])
        return failure(`${p.id}: expected increasing joint range [min,max] including zero`)
      part.axis=scale(joint.axis,1/Math.hypot(...joint.axis))
      joints.push(part)
    }
    pending.set(p.id,part)
  }
  if(parts.filter(p=>p.parent===null).length!==1)return failure('Expected one fixed root with parent:null')
  if(!joints.length)return failure('Expected at least one moving joint')
  if(design.closedShell&&!parts.some(p=>p.internal))return failure('closedShell requires at least one internal part')
  const ordered=[],placed=new Set([null])
  while(pending.size){
    const count=pending.size
    for(const [id,p] of pending)if(placed.has(p.parent)){
      placed.add(id)
      ordered.push(p)
      pending.delete(id)
    }
    if(pending.size===count)return failure(`${pending.keys().next().value}: missing parent or cycle in assembly`)
  }

  const ids=joints.map(p=>p.id),moved=new Set(),steps=[]
  const minSize=Math.min(...parts.flatMap(p=>p.size))
  let total=1
  for(const [i,frame] of frames.entries()){
    const prev=frames[i-1]
    if(!fields(frame,['t','pose'])||!Number.isFinite(frame.t)||(i===0?frame.t!==0:frame.t<=prev.t)||
      frame.t>1||(i===frames.length-1&&frame.t!==1))
      return failure(`frames[${i}]: expected strictly increasing t from 0 to 1 and pose only`)
    if(!fields(frame.pose,ids))return failure(`frames[${i}].pose: supply exactly one value per joint ID`)
    let divisions=8
    for(const {id,joint} of joints){
      const value=frame.pose[id],[min,max]=joint.range
      if(!bounded(value)||value<min||value>max||(i===0&&value!==0))
        return failure(`frames[${i}].pose.${id}: start at zero and stay in [${min},${max}]`)
      if(value!==0)moved.add(id)
      if(prev){
        const stride=joint.type==='hinge'?2:minSize/2
        divisions=Math.max(divisions,Math.ceil(Math.abs(value-prev.pose[id])/stride))
      }
    }
    if(prev){
      steps.push(divisions)
      total+=divisions
    }
  }
  for(const id of ids)if(!moved.has(id))return failure(`${id}: joint never moves, remove joint or add motion`)
  if(total>4096||total*parts.length*(parts.length-1)/2>2e6)
    return failure('Sample budget exceeded (4096 poses or 2 million pairs). Check units, travel and part sizes.')

  const issues=[],seen=new Set()
  const issue=message=>{if(issues.length<24)issues.push(message)}
  let samples=0
  for(const [i,n] of steps.entries()){
    const a=frames[i],b=frames[i+1]
    for(let step=i===0?0:1;step<=n;step++){
      const fraction=step/n,t=a.t+(b.t-a.t)*fraction
      const boxes=assemble(ordered,a.pose,b.pose,fraction)
      if(samples===0)checkClosed(boxes,design,issue)
      samples++
      for(let j=0;j<boxes.length;j++)for(let k=0;k<j;k++){
        const first=boxes[k],second=boxes[j],key=k*boxes.length+j
        if(!seen.has(key)&&intersects(first,second)){
          seen.add(key)
          issue(`t=${Number(t.toPrecision(8))}: collision between ${first.id} and ${second.id}`)
        }
      }
      if(issues.length>=24)return {ok:false,issues,samples}
    }
  }
  return {ok:issues.length===0,issues,samples}
}

async function run(args){
  const [path]=args
  if(args.length!==1||!path||/^[/\\]{2}/.test(path)||/[?*[\]{}\p{Cc}]/u.test(path)||
    path.replace(/^[a-z]:[/\\](?![/\\])/i,'').includes(':'))
    return failure('Usage: node mechanism.mjs design.json (one local file)')
  const file=resolve(path)
  if(/^[/\\]{2}/.test(file))return failure('Expected a local file')
  const dirs=[]
  for(let dir=dirname(file);dir!==dirname(dir);dir=dirname(dir))dirs.push(dir)
  for(const dir of dirs.reverse())if((await lstat(dir)).isSymbolicLink())return failure('Linked directories are not allowed')
  const info=await lstat(file)
  if(!info.isFile()||info.size>512*1024)return failure('Expected a regular file up to 512 KiB')
  const input=await open(file,'r')
  try{
    const current=await input.stat()
    if(current.dev!==info.dev||current.ino!==info.ino||current.size!==info.size)return failure('Local file changed')
    const bytes=Buffer.alloc(info.size+1)
    const {bytesRead}=await input.read(bytes)
    if(bytesRead!==info.size)return failure('Local file changed')
    return validateMechanism(JSON.parse(bytes.toString('utf8',0,bytesRead).replace(/^\uFEFF/,'')))
  }finally{await input.close()}
}

if(import.meta.main){
  const result=await run(process.argv.slice(2)).catch(()=>failure('Cannot read local design as JSON'))
  console.log(JSON.stringify(result,null,2))
  if(!result.ok)process.exitCode=1
}
