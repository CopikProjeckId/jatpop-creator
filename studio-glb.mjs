// Shared by the upload server and the isolated Three.js worker. Never resolve
// names as file paths. All resources must fit in this single GLB buffer.
const MiB=1024*1024
export const agentModelBytes=32*MiB
function check(ok){
  if(!ok)throw Object.assign(Error('invalid_model'),{code:'invalid_model',status:400})
}
const uint=n=>Number.isSafeInteger(n)&&n>=0
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const privatePath=/(?:[a-z]:[\\/]|[\\/](?:users|home|tmp|private|var)[\\/]|(?:https?|file):[\\/]{2}|\.(?:blend\d*|env)\b)/i
const credential=/\bsk-[\w-]{16,}|(?:9bx_|hf_|gh[pousr]_|github_pat_|npm_)[\w-]{16,}|Bearer\s+\S{12,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i
function list(value,max=65536){
  check(Array.isArray(value)&&value.length>0&&value.length<=max)
  return value
}
function ref(values,id){
  check(uint(id)&&id<values.length)
  return values[id]
}
function vector(values,n){
  check(Array.isArray(values)&&values.length===n&&values.every(Number.isFinite))
}
function parse(bytes){
  if(bytes instanceof ArrayBuffer)bytes=new Uint8Array(bytes)
  check(bytes instanceof Uint8Array&&bytes.length>=32&&bytes.length<=agentModelBytes)
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const u32=i=>view.getUint32(i,true)
  check(u32(0)===0x46546c67&&u32(4)===2&&u32(8)===bytes.length&&u32(16)===0x4e4f534a)
  const end=20+u32(12)
  check(end%4===0&&end<=bytes.length-8&&u32(12)<=4*MiB&&u32(end+4)===0x004e4942)
  const n=u32(end)
  check(n>0&&n%4===0&&end+8+n===bytes.length)
  const json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,end)))
  check(record(json)&&json.asset?.version==='2.0'&&list(json.buffers,1))
  const size=json.buffers[0].byteLength
  check(uint(size)&&size>0&&size<=n&&n-size<=3)
  // Reject external resources, extension loaders and prototype keys at every
  // depth, including escaped keys. Bound metadata traversal independently.
  let count=0
  function visit(obj,depth){
    check(depth<=32)
    for(const k in obj){
      check(++count<=500000&&!/^(?:uri|url|extensions(?:Used|Required)?|__proto__|constructor|prototype|cameras?|sparse|targets)$/i.test(k))
      check(!/^(?:extras|metadata|prompt|history|messages|notes?|report|author|sourcePath)$/i.test(k))
      const v=obj[k]
      if(v&&typeof v==='object')visit(v,depth+1)
      if(typeof v==='number')check(Number.isFinite(v))
      if(typeof v==='string')check(!privatePath.test(v)&&!credential.test(v))
      if(k==='name')check(typeof v==='string'&&v.length<=512&&!/[\x00-\x1f\x7f]/.test(v))
    }
  }
  visit(json,0)
  return {json,bin:bytes.subarray(end+8,end+8+size)}
}

// Blender 5.3 adds this exact 72 dpi TIFF to its in-memory generated PNGs.
// Other EXIF data may include locations or paths. Reject rather than rewrite
// any final model after the creator has inspected its local render.
const dpiOnly='4d4d002a00000018000000480000000100000048000000010002011a00050000000100000008011b0005000000010000001000000000'
// Inspect metadata and dimensions before any decode. The server also checks
// PNG streams and JPEG structure. The worker checks actual output dimensions.
function dimensions(bytes,mime){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  if(mime==='image/png'){
    check(bytes.length>=45&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&
      v.getUint32(8)===13&&v.getUint32(12)===0x49484452)
    let count=0
    for(let p=8;p<bytes.length;){
      const n=v.getUint32(p)
      check(++count<=4096&&p+12+n<=bytes.length)
      const type=String.fromCharCode(...bytes.subarray(p+4,p+8))
      check(!['iTXt','tEXt','zTXt'].includes(type))
      if(type==='eXIf')check(n*2===dpiOnly.length&&bytes.subarray(p+8,p+8+n).every((b,i)=>
        b===parseInt(dpiOnly.slice(2*i,2*i+2),16)))
      p+=n+12
    }
    return {width:v.getUint32(16),height:v.getUint32(20)}
  }
  check(mime==='image/jpeg'&&v.getUint16(0)===0xffd8)
  let sizeInfo,segments=0
  for(let p=2;p<bytes.length;){
    check(bytes[p++]===255)
    while(bytes[p]===255)p++
    const marker=bytes[p++]
    if(marker===0xd9&&p===bytes.length&&sizeInfo)return sizeInfo
    const size=v.getUint16(p)
    check(++segments<=4096&&marker!==0xfe&&marker!==0xe1&&marker!==0xed&&size>=2&&p+size<=bytes.length)
    if(marker===0xc0||marker===0xc1||marker===0xc2){
      check(!sizeInfo&&size>=8)
      sizeInfo={width:v.getUint16(p+5),height:v.getUint16(p+3)}
    }
    p+=size
    if(marker===0xda){
      while(p<bytes.length){
        if(bytes[p]!==255){p++;continue}
        if(bytes[p+1]===0||(bytes[p+1]>=0xd0&&bytes[p+1]<=0xd7)){p+=2;continue}
        break
      }
    }
  }
  check(false)
}

function textures(json,bin,inspect){
  let textureBytes=0,encoded=0
  const imageSizes=[]
  const images=json.images===undefined?[]:list(json.images,4096)
  const textures=json.textures===undefined?[]:list(json.textures)
  const filters=json.samplers===undefined?[]:list(json.samplers)
  const materials=json.materials===undefined?[]:list(json.materials)
  for(const image of images){
    const v=ref(json.bufferViews,image.bufferView),start=v.byteOffset??0
    check(v.byteStride===undefined&&(encoded+=v.byteLength)<=agentModelBytes)
    const bytes=bin.subarray(start,start+v.byteLength)
    const {width,height}=dimensions(bytes,image.mimeType)
    check(width>0&&height>0&&width<=4096&&height<=4096&&(textureBytes+=width*height*4)<=64*MiB)
    imageSizes.push({width,height})
    if(inspect){
      const checked=inspect(bytes,image.mimeType)
      check(checked.width===width&&checked.height===height)
    }
  }
  for(const sampler of filters){
    if(sampler.magFilter!==undefined)check([9728,9729].includes(sampler.magFilter))
    if(sampler.minFilter!==undefined)check([9728,9729,9984,9985,9986,9987].includes(sampler.minFilter))
    for(const key of ['wrapS','wrapT'])if(sampler[key]!==undefined)check([33071,33648,10497].includes(sampler[key]))
  }
  for(const texture of textures){
    ref(images,texture.source)
    if(texture.sampler!==undefined)ref(filters,texture.sampler)
  }
  for(const mat of materials){
    const pbr=mat.pbrMetallicRoughness
    check(record(mat)&&(pbr===undefined||record(pbr)))
    for(const entry of [pbr?.baseColorTexture,pbr?.metallicRoughnessTexture,mat.normalTexture,mat.occlusionTexture,mat.emissiveTexture]){
      if(entry===undefined)continue
      ref(textures,entry.index)
      if(entry.texCoord!==undefined)check(uint(entry.texCoord)&&entry.texCoord<=3)
    }
    if(pbr?.baseColorFactor!==undefined)vector(pbr.baseColorFactor,4)
    if(mat.emissiveFactor!==undefined)vector(mat.emissiveFactor,3)
  }
  return {materials,textureBytes,imageSizes}
}

// Validate all offsets and count the expanded work, even for overlapping
// views and aliases. Walk each accessor once, not once per mesh instance.
function buffers(json,bin){
  const data=new DataView(bin.buffer,bin.byteOffset,bin.length)
  let viewed=0,scanned=0
  for(const v of list(json.bufferViews)){
    const start=v.byteOffset??0
    check(v.buffer===0&&uint(start)&&uint(v.byteLength)&&v.byteLength>0&&start+v.byteLength<=bin.length&&
      (viewed+=v.byteLength)<=64*MiB)
    if(v.byteStride!==undefined)check(uint(v.byteStride)&&v.byteStride>=4&&v.byteStride<=252&&v.byteStride%4===0)
  }
  const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
  const readers={5121:[1,'getUint8'],5123:[2,'getUint16'],5125:[4,'getUint32'],5126:[4,'getFloat32']}
  return list(json.accessors).map(a=>{
    const view=ref(json.bufferViews,a.bufferView)
    check(typeof a.type==='string'&&Object.hasOwn(widths,a.type)&&uint(a.componentType)&&Object.hasOwn(readers,a.componentType))
    const [size,method]=readers[a.componentType],width=widths[a.type],step=size*width
    const offset=a.byteOffset??0,start=(view.byteOffset??0)+offset,stride=view.byteStride??step
    check(uint(offset)&&start%size===0&&offset%size===0&&stride>=step&&uint(a.count)&&a.count>0&&
      offset+(a.count-1)*stride+step<=view.byteLength&&(scanned+=a.count*step)<=64*MiB)
    if(a.normalized!==undefined)check(typeof a.normalized==='boolean'&&(!a.normalized||size<=2))
    if(a.min!==undefined)vector(a.min,width)
    if(a.max!==undefined)vector(a.max,width)
    let min=Infinity,max=-Infinity,increasing=true,last
    for(let row=0;row<a.count;row++){
      for(let k=0;k<width;k++){
        const value=data[method](start+row*stride+k*size,true)
        check(Number.isFinite(value))
        min=Math.min(min,value)
        max=Math.max(max,value)
        if(width===1&&row&&value<=last)increasing=false
        last=value
      }
    }
    return {...a,min,max,increasing,step}
  })
}

function geometry(json,accessors,materials){
  let work=0
  return list(json.meshes).map(mesh=>{
    let joints=-1,allSkinned=true,vertices=0
    for(const p of list(mesh.primitives)){
      const attrs=p.attributes
      check(record(attrs)&&(p.mode===undefined||p.mode===4))
      const pos=ref(accessors,attrs.POSITION)
      check(pos.componentType===5126&&pos.type==='VEC3')
      if(p.material!==undefined)ref(materials,p.material)
      const indexed=p.indices!==undefined
      const ix=indexed?ref(accessors,p.indices):pos
      if(indexed)check(ix.type==='SCALAR'&&ix.componentType!==5126&&!ix.normalized&&ix.max<pos.count)
      check(ix.count%3===0&&(work+=ix.count)<=12e6)
      vertices+=ix.count
      check((attrs.JOINTS_0===undefined)===(attrs.WEIGHTS_0===undefined))
      if(attrs.JOINTS_0===undefined)allSkinned=false
      for(const [name,id] of Object.entries(attrs)){
        const a=ref(accessors,id)
        check(a.count===pos.count)
        const float=a.componentType===5126
        if(name==='POSITION'||name==='NORMAL')check(float&&a.type==='VEC3')
        else if(name==='TANGENT')check(float&&a.type==='VEC4')
        else if(/^TEXCOORD_[0-3]$/.test(name))check((float||a.normalized)&&a.type==='VEC2')
        else if(name==='COLOR_0')check((float||a.normalized)&&['VEC3','VEC4'].includes(a.type))
        else if(name==='JOINTS_0'){
          check([5121,5123].includes(a.componentType)&&!a.normalized&&a.type==='VEC4')
          joints=Math.max(joints,a.max)
        }else if(name==='WEIGHTS_0')check((float||a.normalized)&&a.type==='VEC4'&&a.min>=0&&(!float||a.max<=1.00001))
        else check(false)
      }
    }
    return {joints,allSkinned,vertices}
  })
}

function hierarchy(json,accessors,meshes){
  const nodes=list(json.nodes,32768),skins=json.skins===undefined?[]:list(json.skins)
  const seen=new Set()
  let work=0,skinWork=0
  for(const skin of skins){
    const joints=list(skin.joints,4096)
    check(new Set(joints).size===joints.length)
    for(const joint of joints)ref(nodes,joint)
    if(skin.skeleton!==undefined)ref(nodes,skin.skeleton)
    if(skin.inverseBindMatrices!==undefined){
      const a=ref(accessors,skin.inverseBindMatrices)
      check(a.type==='MAT4'&&a.componentType===5126&&a.count===joints.length)
    }
  }
  function visit(id,depth){
    const n=ref(nodes,id)
    check(record(n)&&depth<=128&&!seen.has(id))
    seen.add(id)
    if(n.matrix!==undefined){
      vector(n.matrix,16)
      check(n.translation===undefined&&n.rotation===undefined&&n.scale===undefined)
    }
    if(n.translation!==undefined)vector(n.translation,3)
    if(n.rotation!==undefined)vector(n.rotation,4)
    if(n.scale!==undefined)vector(n.scale,3)
    if(n.mesh!==undefined){
      const m=ref(meshes,n.mesh)
      check((work+=m.vertices)<=12e6)
      if(n.skin!==undefined){
        const skin=ref(skins,n.skin)
        check(m.allSkinned&&m.joints<skin.joints.length&&(skinWork+=skin.joints.length)<=65536)
      }
    }else check(n.skin===undefined)
    if(n.children!==undefined)for(const child of list(n.children))visit(child,depth+1)
  }
  const scene=list(json.scenes,1)[0]
  check(json.scene===undefined||json.scene===0)
  for(const root of list(scene.nodes))visit(root,0)
  check(seen.size===nodes.length&&work>0)
  return skinWork>0
}

function clips(json,accessors){
  if(json.animations===undefined)return []
  let bytes=0
  return list(json.animations,4096).map((clip,i)=>{
    let duration=0
    const samplers=list(clip.samplers),bound=new Set()
    for(const item of samplers){
      const times=ref(accessors,item.input),values=ref(accessors,item.output)
      check(times.type==='SCALAR'&&times.componentType===5126&&times.min>=0&&times.increasing)
      check(['STEP','LINEAR','CUBICSPLINE'].includes(item.interpolation??'LINEAR')&&values.componentType===5126&&
        values.count===times.count*(item.interpolation==='CUBICSPLINE'?3:1))
    }
    for(const c of list(clip.channels)){
      const item=ref(samplers,c.sampler),target=c.target
      const node=ref(json.nodes,target.node),times=accessors[item.input],values=accessors[item.output]
      check(node.matrix===undefined&&['rotation','translation','scale'].includes(target.path))
      check(values.type===(target.path==='rotation'?'VEC4':'VEC3'))
      const key=target.node+'-'+target.path
      check(!bound.has(key)&&(bytes+=times.count*4+values.count*values.step)<=64*MiB)
      bound.add(key)
      duration=Math.max(duration,times.max)
    }
    return {name:clip.name||'animation_'+i,duration}
  })
}

export function inspectStudioGLB(bytes,textureSize){
  try{
    const {json,bin}=parse(bytes)
    const accessors=buffers(json,bin)
    const {materials,imageSizes,textureBytes}=textures(json,bin,textureSize)
    const skinned=hierarchy(json,accessors,geometry(json,accessors,materials))
    const animations=clips(json,accessors)
    return {json,bin,imageSizes,manifest:{version:2,type:'glb',animations,skinned,images:imageSizes.length,textureBytes,refs:{},views:{}}}
  }catch(error){
    if(error.code==='invalid_model')throw error
    check(false)
  }
}
