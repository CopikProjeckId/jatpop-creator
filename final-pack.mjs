// Offline handoff. Only explicitly selected runtime data ever enters this file.
import {createHash,randomBytes} from 'node:crypto'
import {link,lstat,open,unlink} from 'node:fs/promises'
import {dirname,extname,join,resolve} from 'node:path'
import {validPixelAtlas} from './game-standard.mjs'
import {agentModelBytes,inspectStudioGLB} from './studio-glb.mjs'

const MiB=1024*1024,limit=256*MiB
const decoder=new TextDecoder('utf-8',{fatal:true})
const check=(ok,message='Invalid final project')=>{if(!ok)throw Error(message)}
const summary=data=>({bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')})
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const biomes=['meadow','cliff','depot','bridge','night','forest','desert','snow','island','volcano','city']
const privatePath=/(?:[a-z]:[\\/]|[\\/](?:users|home|tmp|private|var)[\\/]|(?:https?|file):[\\/]{2}|\.(?:blend\d*|env)\b)/i
function label(value,max,optional=false){
  check(typeof value==='string'&&value.length<=max*2&&[...value].length<=max&&(optional||value.trim())&&
    !privatePath.test(value)&&!/[<>\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(value)&&
    !/\p{Cc}/u.test(value.replace(/[\r\n\t]/g,'')),'Invalid runtime label')
  return value
}

// The shared reader enforces self-containment and metadata rules. Check
// device-specific secrets locally and preserve the tested rig byte for byte.
function model(data,clean){
  const {json,manifest}=inspectStudioGLB(data)
  clean(json)
  return manifest.textureBytes
}

function inline(row,base){
  if(Object.hasOwn(row,'svg')){
    const svg=row.svg
    check(!Object.hasOwn(row,'terrain')&&typeof svg==='string'&&svg.length<=64000&&[...svg].length<=32000&&
      /^<svg\b[\s\S]+<\/svg>$/i.test(svg.trim())&&
      !/<(?:[!?]|script|image|foreignObject|metadata|style)|(?:\s|:)href\s*=|\bon\w+\s*=|url\s*\(\s*[^#]/i.test(svg)&&
      !privatePath.test(svg.replaceAll('http://www.w3.org/2000/svg','')),'Expected standalone SVG without scripts, links or metadata')
    return {...base,svg}
  }
  const t=row.terrain
  check(record(t)&&t.version===1&&Number.isSafeInteger(t.seed)&&t.seed>=0&&t.seed<=0xffffffff&&biomes.includes(t.biome)&&
    (row.width??128)===128&&(row.height??128)===128,'Invalid terrain')
  return {...base,terrain:{version:1,seed:t.seed,biome:t.biome},width:128,height:128}
}

async function writePackage(path,blocks){
  check(typeof path==='string'&&/\.jatpop$/i.test(path)&&!/^[/\\]{2}/.test(path)&&
    !/[?*<>"|\p{Cc}]/u.test(path)&&!path.replace(/^[a-z]:[/\\]/i,'').includes(':'),'Expected a local .jatpop output')
  const dest=resolve(path)
  check(!/^[/\\]{2}/.test(dest),'Expected a local output')
  const ancestors=[]
  for(let dir=dirname(dest);dir!==dirname(dir);dir=dirname(dir))ancestors.push(dir)
  for(const dir of ancestors.reverse()){
    const info=await lstat(dir)
    check(info.isDirectory()&&!info.isSymbolicLink(),'Output must be in an existing, unlinked folder')
  }
  const temp=join(dirname(dest),'.jatpop-'+randomBytes(16).toString('hex'))
  const file=await open(temp,'wx',0o600),digest=createHash('sha256')
  try{
    try{
      for(const block of blocks){
        await file.writeFile(block)
        digest.update(block)
      }
      await file.sync()
    }finally{await file.close()}
    // link() publishes the complete file atomically, without replacing either
    // a previous release or an existing symlink at the chosen destination.
    await link(temp,dest)
  }finally{await unlink(temp)}
  return digest.digest('hex')
}

export async function finalPack(projectPath,outputPath,{preflight,pngBytes,localFile,clean}){
  check(typeof projectPath==='string'&&extname(projectPath).toLowerCase()==='.json','Expected project.json')
  const raw=await localFile(projectPath,limit)
  let project
  try{project=JSON.parse(decoder.decode(raw))}catch{throw Error('Invalid project JSON')}
  check(record(project)&&Array.isArray(project.visuals??[]))
  const dir=dirname(resolve(projectPath))
  const code=await localFile(join(dir,'game.js'),32*MiB)
  const source=decoder.decode(code)
  await preflight(source)
  const directives=source.split(/\r?\n/,4).map(s=>s.trim())
  const visuals=[],ids=new Set(),blocks=[code]
  const header={version:1,title:label(project.title,80),description:label(project.description??'',500,true),code:summary(code),visuals}
  let bytes=12+code.length,textureBytes=0
  for(const row of project.visuals??[]){
    check(record(row)&&typeof row.id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(row.id)&&!ids.has(row.id),
      'Invalid or duplicate visual ID')
    ids.add(row.id)
    const base={id:row.id,name:label(row.name??row.id,80)}
    if(!Object.hasOwn(row,'file')){
      check(row.atlas===undefined,'Animation atlases require a PNG')
      visuals.push(inline(row,base))
      continue
    }
    const {file}=row
    check(!Object.hasOwn(row,'terrain')&&!Object.hasOwn(row,'svg')&&typeof file==='string'&&
      /^[\p{L}\p{N}_ -][\p{L}\p{N}_ .-]*\.(?:glb|png)$/iu.test(file)&&
      !/^(con|prn|aux|nul|com\d|lpt\d)\s*\./i.test(file)&&!base.name.includes(file),
      'Use one local PNG or GLB filename per visual and a separate display name')
    const kind=extname(file).slice(1).toLowerCase(),path=join(dir,file)
    const data=kind==='png'?await pngBytes(path):await localFile(path,agentModelBytes)
    bytes+=data.length
    check(bytes<=limit,'Package exceeds local resource budget')
    if(kind==='glb'){
      check(directives[1]==='// @three'&&directives.includes('// @models'),'GLB assets need // @three and // @models')
      textureBytes+=model(data,clean)
    }else textureBytes+=data.readUInt32BE(16)*data.readUInt32BE(20)*4
    check(textureBytes<=limit,'Decoded artwork exceeds the player memory budget')
    const ref={...base,kind,...summary(data)}
    if(Object.hasOwn(row,'atlas')){
      check(kind==='png'&&validPixelAtlas(row.atlas,data.readUInt32BE(16),data.readUInt32BE(20)),'Invalid PNG animation atlas')
      ref.atlas=row.atlas
    }
    visuals.push(ref)
    blocks.push(data)
  }
  check(!directives.includes('// @models')||visuals.some(v=>v.kind==='glb'),'Include the GLB file or remove // @models')
  clean(header)
  const manifest=Buffer.from(JSON.stringify(header)),prefix=Buffer.alloc(12)
  bytes+=manifest.length
  check(bytes<=limit,'Package exceeds local resource budget')
  prefix.write('JATPOP1\n')
  prefix.writeUInt32BE(manifest.length,8)
  const sha256=await writePackage(outputPath,[prefix,manifest,...blocks])
  return {packed:true,uploaded:false,executed:false,bytes,assets:visuals.length,sha256}
}
