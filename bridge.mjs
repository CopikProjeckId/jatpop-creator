// Jatpop local connector. No model clients, plugin loaders or execution of submitted code.
import {open,writeFile,lstat,readdir,realpath} from 'node:fs/promises'
import {basename,dirname,extname,join,resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import {crc32,inflateSync} from 'node:zlib'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {compileFunction} from 'node:vm'
import {evidence,gameStandard,standardChecks,validPixelAtlas} from './game-standard.mjs'

const usage=['standard','start run.json','jobs [PROJECT_ID]','skills','preflight game.js [run.json]','check submission.json','progress JOB_ID progress.json','complete JOB_ID artifact.json [--image ID file.png [--atlas ID file.json]]... [--svg-fallback unavailable|generation-failed]','image JOB_ID image.png [concept|assets]','draft legacy.json','pack game.js output.json [visuals.json [--svg-fallback unavailable|generation-failed]]','blender']
const stages=['plan','concept','assets','game']
const requireValid=(v,msg='Invalid input')=>{if(!v)throw Error(msg)}
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(v,keys)=>isObject(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const credential=/\bsk-[\w-]{16,}|(?:9bx_|hf_|gh[pousr]_|github_pat_|npm_)[\w-]{16,}|Bearer\s+\S{12,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i
const clean=(v,env)=>{
  const text=JSON.stringify(v).normalize('NFKC')
  requireValid(!credential.test(text)&&![env.NINEBIX_TOKEN,env.HF_TOKEN,env.OPENAI_API_KEY,env.ANTHROPIC_API_KEY]
    .some(key=>key&&text.includes(key)),'Credential detected')
  return v
}
function site(raw='https://game.9bix.com'){
  requireValid(/^https:\/\/game\.9bix\.com\/?$|^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):[1-9]\d{0,4}\/?$/.test(raw),'Unapproved service origin')
  return new URL(raw).origin
}
const projectId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{12,128}$/.test(v)
const jobId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16}$/.test(v)
function runMetadata(v){
  requireValid(isObject(v))
  const editing=Object.hasOwn(v,'project')
  const stage=Object.hasOwn(v,'stage')
  const pixel=Object.hasOwn(v,'pixelArt')
  const local=Object.hasOwn(v,'localConcept')
  requireValid(exact(v,['title','lang','mode','actionHud',...(pixel?['pixelArt']:[]),...(local?['localConcept']:[]),...(editing?['project']:[]),...(stage?['stage']:[])]),
    'Start accepts only title, lang, mode, actionHud and optional pixelArt, localConcept, project and stage')
  requireValid(!local||typeof v.localConcept==='boolean','Expected boolean localConcept')
  requireValid(!pixel||v.pixelArt===true&&v.mode==='2d','Use pixelArt true only for 2D pixel games')
  requireValid(typeof v.title==='string'&&v.title.trim()&&[...v.title].length<=80&&
    !/[\p{Cc}\p{Cs}\p{Cf}<>]|(?:https?|file|javascript):|\S+@\S+/iu.test(v.title.normalize('NFKC')),'Expected a short game title')
  requireValid(['ko','en','ja','zh','es','ru'].includes(v.lang)&&['2d','3d'].includes(v.mode)&&typeof v.actionHud==='boolean')
  requireValid((!editing||projectId(v.project))&&(!stage||editing&&stages.includes(v.stage)),'Expected a project ID for revisions')
  // The API keeps the original project policy on resume. Omission on a new
  // raw request selects the legacy, explicitly requested concept upload.
  const {localConcept,...wire}=v
  if(!editing&&localConcept!==false)wire.localConcept=true
  return wire
}
function assignment(value){
  requireValid(jobId(value?.id)&&stages.includes(value.stage),'Invalid Studio assignment')
  return {id:value.id,stage:value.stage}
}
// Only fixed protocol codes can appear in errors. Never echo server bodies.
const recoverable=new Set(['refinement_required','progress_required','svg_fallback_required','invalid_svg_fallback','job_completed',
  'job_limit','not_found','invalid_token','invalid_project','invalid_run','invalid_stage','project_changed','game_action_inputs','game_action_state'])
async function localFile(path,limit){
  requireValid(typeof path==='string'&&!/^[/\\]{2}/.test(path)&&!/[?*[\]{}\p{Cc}]/u.test(path)&&
    !path.replace(/^[a-z]:[/\\](?![/\\])/i,'').includes(':'),'Expected one local file, without URLs or wildcards')
  const full=resolve(path)
  requireValid(!/^[/\\]{2}/.test(full),'Expected a local file')
  const ancestors=[]
  for(let dir=dirname(full);dir!==dirname(dir);dir=dirname(dir))ancestors.push(dir)
  for(const dir of ancestors.reverse())requireValid(!(await lstat(dir)).isSymbolicLink(),'Linked directories are not allowed')
  const info=await lstat(full)
  requireValid(info.isFile()&&info.size<=limit,'Expected a regular file within the size limit')
  const file=await open(full,'r')
  try{
    const current=await file.stat()
    requireValid(current.dev===info.dev&&current.ino===info.ino&&current.size<=limit,'Local file changed')
    const bytes=await file.readFile()
    requireValid(bytes.length===current.size,'Local file changed')
    return bytes
  }finally{await file.close()}
}
async function source(path){
  return (await localFile(path,600*1024)).toString('utf8').replace(/^\uFEFF/,'')
}
async function json(path){
  requireValid(extname(path).toLowerCase()==='.json','Expected JSON')
  const raw=await source(path)
  try{return JSON.parse(raw)}catch{throw Error('Invalid JSON')}
}
const validSize=(width,height)=>[width,height].every(n=>Number.isInteger(n)&&n>0&&n<=1920)&&width*height<=1920*1080
// Only send image data. Local PNGs may also carry prompts, author names,
// location or tool metadata. Even a rejected file must not send those chunks.
async function pngBytes(path){
  requireValid(extname(path).toLowerCase()==='.png','Expected a local PNG')
  const file=await localFile(path,4*1024*1024),header=file.subarray(0,8)
  requireValid(file.length>=57&&header.equals(Buffer.from('89504e470d0a1a0a','hex')),'Invalid PNG')
  const width=file.readUInt32BE(16),height=file.readUInt32BE(20),color=file[25]
  requireValid(validSize(width,height)&&file[24]===8&&[2,6].includes(color)&&!file[26]&&!file[27]&&!file[28],
    'Expected non-interlaced 8-bit RGB(A), up to 1920 per side and 2073600 pixels')
  const kept=[header],compressed=[]
  let count=0,ended=false,key=false,afterData=false
  for(let i=8;i<file.length;){
    requireValid(++count<=4096&&i+12<=file.length,'Invalid PNG')
    const size=file.readUInt32BE(i),end=i+8+size,type=file.toString('latin1',i+4,i+8)
    requireValid(end+4<=file.length&&crc32(file.subarray(i+4,end))===file.readUInt32BE(end),'Invalid PNG checksum')
    if(i===8)requireValid(type==='IHDR'&&size===13)
    else if(type==='tRNS'){
      requireValid(!key&&!compressed.length&&color===2&&size===6&&!file[i+8]&&!file[i+10]&&!file[i+12])
      key=true
    }else if(type==='IDAT'){
      requireValid(!afterData)
      compressed.push(file.subarray(i+8,end))
    }else if(type==='IEND'){
      requireValid(compressed.length&&size===0&&end+4===file.length)
      ended=true
    }else{
      requireValid(type==='PLTE'||/^[a-z][A-Za-z][A-Z][A-Za-z]$/.test(type)&&!['acTL','fcTL','fdAT'].includes(type),'Unsupported PNG chunk')
      if(compressed.length)afterData=true
      i=end+4
      continue
    }
    kept.push(file.subarray(i,end+4))
    i=end+4
  }
  requireValid(ended,'Incomplete PNG')
  const stride=1+width*(color===2?3:4),expected=stride*height,data=Buffer.concat(compressed)
  const {buffer,engine}=inflateSync(data,{info:true,maxOutputLength:expected})
  requireValid(buffer.length===expected&&engine.bytesWritten===data.length,'Invalid PNG stream')
  for(let i=0;i<expected;i+=stride)requireValid(buffer[i]<=4,'Invalid PNG filter')
  return Buffer.concat(kept)
}
const visualId=id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(id)
function visuals(rows,files,stage='assets'){
  requireValid(Array.isArray(rows)&&rows.length>0&&rows.length<=16,'Expected 1 to 16 visual references')
  const ids=new Set()
  for(const v of rows){
    requireValid(isObject(v)&&visualId(v.id)&&!ids.has(v.id)&&typeof v.name==='string'&&v.name.trim())
    ids.add(v.id)
    const atlas=Object.hasOwn(v,'atlas')
    requireValid(!atlas||stage==='assets'&&!v.model,'Animation atlases require a PNG asset')
    if(files?.has(v.id)){
      requireValid(exact(v,['id','name',...(atlas?['atlas']:[])]),'Attached visuals require id and name with optional atlas')
      continue
    }
    const base=['id','name','width','height']
    if(v.terrain){
      requireValid(exact(v,[...base,'terrain'])&&exact(v.terrain,['version','seed','biome'])&&v.terrain.version===1&&
        v.width===128&&v.height===128&&Number.isInteger(v.terrain.seed)&&v.terrain.seed>=0&&v.terrain.seed<=4294967295&&
        ['meadow','cliff','depot','bridge','night','forest','desert','snow','island','volcano','city'].includes(v.terrain.biome))
    }else if(v.png){
      requireValid(exact(v,[...base,'png',...(v.model?['model']:[]),...(atlas?['atlas']:[])])&&typeof v.png==='string'&&/^[a-f0-9]{64}$/.test(v.png)&&
        (!v.model||typeof v.model==='string'&&/^[a-f0-9]{64}$/.test(v.model))&&validSize(v.width,v.height))
      requireValid(!atlas||validPixelAtlas(v.atlas,v.width,v.height),'Invalid animation atlas')
    }else requireValid(exact(v,['id','name','svg'])&&typeof v.svg==='string')
  }
  return rows
}
function artifact(v,files){
  requireValid(isObject(v)&&stages.includes(v.stage))
  const fields={plan:['title','pitch','mechanics','leveling','screens','flow','ads',...(Object.hasOwn(v,'idea')?['idea','visualFlow','artDirection','assetPlan','qa']:[])],
    concept:['direction','palette','visuals'],assets:['visuals'],game:['title','description','code']}
  requireValid(exact(v,['stage','reply',...fields[v.stage]]),'Unexpected artifact fields')
  requireValid(Object.entries(v).every(([k,val])=>k==='visuals'||k==='palette'||typeof val==='string'))
  if(Object.hasOwn(v,'palette'))requireValid(Array.isArray(v.palette)&&v.palette.every(color=>typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color)))
  if(Object.hasOwn(v,'visuals'))visuals(v.visuals,files,v.stage)
  return v
}
function progress(v,files){
  const allowed={plan:['title','pitch','mechanics','leveling','screens','flow','ads','idea','visualFlow','artDirection','assetPlan','qa'],
    concept:['direction'],assets:['direction'],game:['title','description'],chat:[]}
  requireValid(isObject(v)&&Object.hasOwn(allowed,v.stage)&&isObject(v.fields)&&Array.isArray(v.visuals))
  const optional=v.stage==='game'?['scene','focusAsset'].filter(k=>Object.hasOwn(v,k)):[]
  if(Object.hasOwn(v,'refinement')){
    requireValid(['assets','game'].includes(v.stage)&&['form','motion'].includes(v.refinement)&&
      exact(v.fields,['reply'])&&typeof v.fields.reply==='string'&&v.fields.reply.trim()&&[...v.fields.reply].length<=500&&
      !optional.length&&!v.visuals.length&&v.codeChars===0,
      'For each refinement send form or motion, a short inspection reply (1–500 characters), empty visuals and zero codeChars.')
    optional.push('refinement')
  }
  requireValid(exact(v,['stage','fields','visuals','codeChars',...optional]))
  const limits={reply:2000,title:80,description:500}
  requireValid(Object.entries(v.fields).every(([k,val])=>(k==='reply'||allowed[v.stage].includes(k))&&
    typeof val==='string'&&[...val].length<=(limits[k]??3000)&&
    !/(?:https?:\/\/|file:\/\/|<\/?[a-z][^>]*>|\b(?:javascript|vbscript):)/iu.test(val.normalize('NFKC'))),
    'Use short user-facing progress text only, without links or markup')
  requireValid(Number.isInteger(v.codeChars)&&v.codeChars>=0&&v.codeChars<=(v.stage==='game'?64000:0))
  if(v.visuals.length){
    requireValid(v.stage==='assets'||v.stage==='concept'&&v.visuals.length<=4&&!v.visuals.some(item=>item?.terrain))
    visuals(v.visuals,files,v.stage)
  }
  if(optional.includes('focusAsset'))requireValid(visualId(v.focusAsset))
  if(optional.includes('scene')){
    requireValid(exact(v.scene,['wide','tall']))
    for(const layers of Object.values(v.scene)){
      requireValid(Array.isArray(layers)&&layers.length<=32&&layers.every(layer=>
        exact(layer,['id','x','y','w','h'])&&visualId(layer.id)&&[layer.x,layer.y,layer.w,layer.h].every(Number.isFinite)&&
        layer.x>=0&&layer.y>=0&&layer.w>0&&layer.h>0&&layer.x+layer.w<=1.00001&&layer.y+layer.h<=1.00001),
        'Expected up to 32 normalized asset placements per view')
    }
  }
  return v
}
function legacy(v){
  requireValid(exact(v,['template','title','theme','difficulty','color','phrase','description','seconds','target','level','pilot','seed'])&&
    ['sky_post','sky_rush','sky_guardian'].includes(v.template)&&Object.values(v).every(val=>typeof val==='string'||Number.isInteger(val)),'Expected a legacy game')
  return v
}
function fallbackFields(rows,reason){
  const svg=rows?.some(row=>Object.hasOwn(row,'svg'))
  requireValid(!svg||['unavailable','generation-failed'].includes(reason),
    'For raster uploads use --image ID file.png (or image JOB_ID image.png). SVG needs --svg-fallback unavailable or --svg-fallback generation-failed.')
  requireValid(reason===undefined||svg,'Use --svg-fallback only for concept or asset SVGs')
  return svg?{svgFallback:reason}:{}
}
function submissionOptions(cmd,args){
  const files=new Map(),atlases=new Map()
  let fallback
  for(let i=3;i<args.length;){
    const flag=args[i++]
    if(flag==='--image'){
      const id=args[i++],path=args[i++]
      requireValid(visualId(id)&&!files.has(id)&&files.size<16&&typeof path==='string'&&path&&!path.startsWith('--'),
        'Expected --image ID file.png once per attached visual')
      files.set(id,path)
    }else if(flag==='--atlas'){
      const id=args[i++],path=args[i++]
      requireValid(visualId(id)&&!atlases.has(id)&&atlases.size<16&&typeof path==='string'&&path&&!path.startsWith('--'),
        'Expected --atlas ID file.json once per animation PNG')
      atlases.set(id,path)
    }else{
      requireValid(cmd==='complete'&&flag==='--svg-fallback'&&fallback===undefined&&i<args.length,'Unsupported submission option')
      fallback=args[i++]
    }
  }
  return {files,atlases,fallback}
}
// File paths come exclusively from explicit agent options. Prepare the entire
// batch before uploading and use those same verified bytes, never re-open files.
async function attachments(value,files,env){
  const {stage,visuals:rows}=value
  requireValid(['concept','assets'].includes(stage)&&Array.isArray(rows)&&rows.length<=(stage==='concept'?4:16),
    'Attach images only to concept (up to 4) or assets (up to 16)')
  const metadata=(text,max,required=true)=>requireValid(typeof text==='string'&&(!required||text.trim())&&
    [...text].length<=max&&!/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(text.replace(/[\r\n\t]/g,''))&&
    !/<\/?[a-z][^>]*>|\b(?:javascript|vbscript|file):/iu.test(text.normalize('NFKC')),'Invalid image metadata')
  if(value.fields){
    for(const [key,text] of Object.entries(value.fields))metadata(text,key==='reply'?2000:3000,false)
  }else{
    metadata(value.reply,2000)
    if(stage==='concept'){
      metadata(value.direction,3000)
      requireValid(value.palette.length>=3&&value.palette.length<=8,'Expected 3 to 8 palette colors')
    }
  }
  for(const row of rows){
    metadata(row.name,80)
    requireValid(!row.model&&(!row.terrain||stage==='assets')&&!/[/\\]|\.png$/i.test(row.name.trim()),'Expected a display name, not a file path')
    if(Object.hasOwn(row,'svg'))requireValid([...row.svg].length<=32000&&/^<svg\b[\s\S]+<\/svg>$/i.test(row.svg.trim())&&
      !/<(?:script|image|foreignObject)\b|\bon\w+\s*=|\bhref\s*=/i.test(row.svg),'Invalid fallback artwork')
  }
  const pending=[],payload=JSON.stringify(value)
  for(const [id,path] of files){
    const row=rows.find(v=>v.id===id)
    requireValid(row,'Each --image ID must match a visual')
    requireValid(!payload.includes(basename(path)),'Remove local file names from submitted text')
    clean([id,path],env)
    const bytes=await pngBytes(path)
    if(Object.hasOwn(row,'atlas'))requireValid(validPixelAtlas(row.atlas,bytes.readUInt32BE(16),bytes.readUInt32BE(20)),'Invalid animation atlas')
    pending.push({row,bytes})
  }
  requireValid(Buffer.byteLength(payload)+pending.length*104<=400*1024,'Artwork exceeds 400 KiB')
  return pending
}
// Local lint can flag common worker contract violations. It cannot establish
// safety or playability. Only the private, isolated Studio player runs games.
function gameSource(code,env){
  requireValid(code.trim()&&[...code].length<=64000,'Game body must be 1–64000 characters')
  clean(code,env)
  const flat=code.normalize('NFKC')
  requireValid(!/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(flat.replace(/[\r\n\t]/g,'')),'Remove hidden control characters from game code')
  requireValid(!/\b(?:NINEBIX_TOKEN|OPENAI_API_KEY|ANTHROPIC_API_KEY|HF_TOKEN|AKIA[A-Z0-9]{16}|AIza[\w-]{35})\b|\b(?:api[_-]?key|access[_-]?token|password|authorization)\s*[:=]\s*["'\x60][^"'\x60\s]{8,}/i.test(flat),
    'Credential detected. Remove keys and environment settings from the game.')
  requireValid(!/\b(?:https?|wss?|ftp|file)\s*:[/\\]{2}|\b(?:javascript|vbscript)\s*:|data:text\/(?:html|javascript)|<\/?(?:script|iframe|embed)\b|(?:^|["'\x60\s])(?:[a-z]:[/\\]|\/(?:Users|home|tmp|etc)\/|~\/|\\\\[^\\])/im.test(flat),
    'Remove URLs, embedded pages and local file paths. Use Studio visual IDs.')
  // Keep expressions inside interpolated templates visible to this lint.
  const src=evidence(code.replace(/\x60(?:\\[\s\S]|[^\x60\\])*\x60/g,
    token=>/\$\{/.test(token)?token.slice(1,-1):' '))
    .replace(/\\u(?:\{([a-f0-9]{1,6})\}|([a-f0-9]{4}))/gi,(_,a,b)=>String.fromCharCode(parseInt(a||b,16)))
  requireValid(!/(?<![\w$.])(?:fetch|XMLHttpRequest|WebSocket|WebTransport|RTCPeerConnection|EventSource|BroadcastChannel|postMessage|importScripts|SharedWorker|Worker|globalThis|navigator|document|window)\b|\b(?:sendBeacon|postMessage|fetch)\s*(?:\?\.\s*)?\(|\bself\s*\[/.test(src),
    'Remove direct network, messaging and browser access. Use the Studio worker inputs and host services.')
  requireValid(!/(?<![\w$.])(?:require|import|eval|Function|setTimeout|setInterval|requestAnimationFrame|localStorage|sessionStorage|indexedDB|FileReader|WebAssembly)\b|\.\s*constructor\s*\(|\b(?:process|caches)\s*[.?\[]|\bfs\s*\??\.\s*(?:promises|readFile|writeFile|open|createReadStream)/.test(src),
    'Remove imports, dynamic code, file or storage access and custom timers. Update in (dt,input) and use optional input.save.')
}
const gameHints={
  adaptive_hd:'Put // @size adaptive-hd once on line 1.',
  render_mode:'Match the assigned mode on line 2 with // @three or explicit // @2d.',
  frame:'Return a (dt,input) frame function.',
  viewport:'Use W and H to lay out both orientations and reflow hit areas on resize.',
  renderer:'Draw via ctx or drawSprite for 2D. Render a Three.js scene and camera or use terrain for 3D.',
  controls:'Read pointer, keyboard or host controls in the frame function.',
  action_inputs:'Only direct movement with combat uses // @controls action on line 3. Read input.stick axes, attack and skill. Remove it for turn or pointer games.',
  action_state:'Return a top-level actionHud boolean in the first 24 frame fields. Use true only during direct movement and false for menus, turn selection and results.'
}
function preflight(code,env,run){
  gameSource(code,env)
  try{compileFunction('"use strict";\n'+code,['canvas','ctx','W','H','images','finish','sound'])}
  catch{throw Error('Invalid game syntax. Supply a strict JavaScript function body without HTML or Markdown fences.')}
  const checks=standardChecks(code,{mode:run?.mode,action:run?.actionHud,requireActionState:true})
  const failed=checks.filter(c=>!c.passed).map(c=>c.id)
  requireValid(!failed.length,'Game checks failed ('+failed.join(', ')+'). '+failed.map(id=>gameHints[id]??'See standard.').join(' '))
}
async function gameFile(input,env,run){
  requireValid(/\.m?js$/i.test(input),'Expected a JavaScript input')
  const code=await source(input)
  preflight(code,env,run)
  return code
}
// Advisory only. Code may recompute layout every frame or delegate a control
// to the host. Absence of a particular spelling need not be a defect.
function playtestReview(code,run){
  const src=evidence(code),review=[]
  if(!/\.\s*resized\b/.test(src))review.push('Check that rotation reflows the scene and clears held input without resetting the round.')
  if(!/\.\s*cssWidth\b/.test(src)||!/\.\s*cssHeight\b/.test(src))
    review.push('Measure each menu target at 320x518 and 390x794 CSS px. Allow 48 px per target and 8 px gaps.')
  if(!/\.\s*(?:pressed|down|released)\b/.test(src)||!/\.\s*keys\b/.test(src)&&!run.actionHud)
    review.push('Verify touch and keyboard input, held presses, release and mode changes from pause.')
  if(!/\bfinish\s*\(/.test(src))review.push('Check that a round can end with finish(score,won) and replay without an ad.')
  review.push(run.actionHud?'Keep the touch stick out of menus, turn selection and results. Test keyboard controls after the first hint vanishes in portrait and landscape. Return keyboardGuide:false for custom guidance.':
    'Check the intended gestures with no host joystick on the board or menus.')
  return review
}
async function pack([input,file,refs,flag,reason],env){
  requireValid(flag===undefined||flag==='--svg-fallback','Expected --svg-fallback')
  requireValid(/\.json$/i.test(file),'Expected JSON output')
  const code=await gameFile(input,env)
  requireValid(refs||!/\b(?:images|models)\s*(?:\.|\[)|\bdrawSprite\s*\(/.test(evidence(code)),'Supply the visual reference list')
  const title=Array.from(basename(input,extname(input))).slice(0,80).join('').trim()
  requireValid(title&&!/[\p{Cc}\p{Cs}]/u.test(title))
  const rows=refs?visuals(await json(refs)):[{id:'bg_meadow',name:'Meadow',width:128,height:128,terrain:{version:1,seed:1,biome:'meadow'}}]
  const fallback=fallbackFields(rows,reason)
  const artifacts={assets:{stage:'assets',reply:'Local resources',visuals:rows},game:{stage:'game',title,reply:'Local game',description:'',code}}
  requireValid(Buffer.byteLength(JSON.stringify(artifacts))<=400*1024,'Project exceeds 400 KiB')
  const project=randomBytes(18).toString('base64url')
  const records=fallback.svgFallback?[{event:'assets',detail:'SVG '+fallback.svgFallback+' '+
    rows.filter(v=>v.svg).map(v=>v.id).join(','),at:new Date().toISOString()}]:[]
  const doc=clean({project,title,artifacts,messages:[],records},env)
  await writeFile(file,JSON.stringify(doc)+'\n',{flag:'wx',mode:0o600})
  return {packed:true,uploaded:false,title,...fallback}
}
// Only this fixed expression runs in Blender. Never pass project inputs or Python paths.
const numpyProbe=`import sys
try:
    import numpy
    result = numpy.__version__
except ModuleNotFoundError as error:
    result = "missing" if error.name == "numpy" else "import_failed"
except Exception:
    result = "import_failed"
print("JATPOP_NUMPY", sys.version.split()[0], result, flush=True)`
async function blender(){
  let paths=['/usr/bin/blender','/usr/local/bin/blender','/Applications/Blender.app/Contents/MacOS/Blender']
  if(process.platform==='win32'){
    const dir='C:\\Program Files\\Blender Foundation'
    paths=(await readdir(dir).catch(()=>[])).filter(n=>/^Blender \d+\.\d+$/.test(n))
      .sort((a,b)=>b.localeCompare(a,'en',{numeric:true})).map(n=>join(dir,n,'blender.exe'))
  }
  for(const path of paths){
    if(await realpath(path).catch(()=>null)!==path)continue
    // A failed launch or timeout cannot establish that NumPy is missing. Never echo subprocess logs.
    const run=(args,timeout)=>promisify(execFile)(path,args,{timeout,maxBuffer:64*1024,cwd:dirname(path),windowsHide:true,shell:false,
      env:process.platform==='win32'?{SystemRoot:process.env.SystemRoot}:{}}).then(({stdout})=>stdout,()=>'')
    const version=(await run(['--version'],15000)).match(/^Blender (\d+)\.(\d+)(?:\.\d+)?/)
    const info={installed:true,version:version?.[0]||'Unknown'}
    const unchecked={...info,numpy:{status:'unchecked'},
      guidance:'Open this Blender and run import numpy and numpy.__version__ in its Python Console. Retry the blender check.'}
    if(!version)return unchecked
    const flags=['--background','--factory-startup','--disable-autoexec']
    if(+version[1]>4||+version[1]===4&&+version[2]>=2)flags.push('--offline-mode')
    const probe=await run([...flags,'--python-exit-code','1','--python-expr',numpyProbe],30000)
    const match=probe.match(/^JATPOP_NUMPY (\d+\.\d+\.\d+) (missing|import_failed|\d+\.\d+\.\d+[a-zA-Z0-9.+_-]{0,32})$/m)
    if(!match)return unchecked
    const [,pythonVersion,result]=match
    if(result==='missing'||result==='import_failed')return {...info,pythonVersion,numpy:{status:result},
      guidance:'Check sys.executable and sys.prefix in this Blender’s Python Console. With permission repair that Blender installation and rerun the blender check. Leave system Python unchanged.'}
    return {...info,pythonVersion,numpy:{status:'ok',version:result}}
  }
  return {installed:false,download:'https://www.blender.org/download/',numpy:{status:'unchecked'},
    guidance:'Blender was not found in the standard locations. Check the installation or get permission to install Blender, then rerun the blender check for NumPy in Blender’s Python.'}
}
export async function bridge(args,{env=process.env,fetcher=fetch,output=v=>console.log(JSON.stringify(v))}={}){
  const [cmd,a,b]=args
  if(!cmd||cmd==='--help')return output({usage})
  if(cmd==='standard'&&args.length===1)return output(gameStandard)
  if(cmd==='preflight'&&[2,3].includes(args.length)){
    const run=args.length===3?runMetadata(clean(await json(b),env)):undefined
    const code=await gameFile(a,env,run)
    return output({ok:true,codeChars:[...code].length,executed:false,uploaded:false,
      ...(run?{review:playtestReview(code,run)}:{})})
  }
  if(cmd==='pack'&&[3,4,6].includes(args.length))return output(await pack(args.slice(1),env))
  if(cmd==='blender'&&args.length===1)return output(await blender())
  const image=cmd==='image'
  const submit=cmd==='complete'||cmd==='progress'
  const job=jobId(a)&&
    (submit&&args.length>=3||image&&(args.length===3||args.length===4&&['concept','assets'].includes(args[3])))
  requireValid(job||['jobs','skills'].includes(cmd)&&args.length===1||cmd==='jobs'&&args.length===2&&projectId(a)||
    ['start','draft','check'].includes(cmd)&&args.length===2,'Unsupported command. See --help')
  const {files,atlases,fallback}=submit?submissionOptions(cmd,args):{}
  const origin=site(env.NINEBIX_URL),token=env.NINEBIX_TOKEN
  requireValid(/^9bx_[a-zA-Z0-9_-]{43}$/.test(token),'Expected NINEBIX_TOKEN')
  async function request(route,body,stage){
    const binary=Buffer.isBuffer(body)
    const response=await fetcher(origin+'/api/v1/'+route,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(30000),
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':binary?'image/png':'application/json'}:{}),
        ...(stage?{'X-Jatpop-Stage':stage}:{})},
      ...(body?{body:binary?body:JSON.stringify(clean(body,env))}:{})})
    if(!response.ok){
      const error=(await response.json().catch(()=>null))?.error
      throw Error('Jatpop HTTP '+response.status+(recoverable.has(error)?' '+error:''))
    }
    return response
  }
  async function upload(bytes,stage){
    const response=await request('jobs/'+a+'/image',bytes,stage)
    const {png,width,height}=await response.json()
    requireValid(typeof png==='string'&&/^[a-f0-9]{64}$/.test(png)&&width===bytes.readUInt32BE(16)&&height===bytes.readUInt32BE(20),'Invalid image response')
    return {png,width,height}
  }
  // Check one authenticated, unambiguous assignment before any PNG bytes
  // leave the device. Only final assets are eligible on local-concept runs.
  async function confirmImageStage(stage){
    const queue=await (await request('jobs')).json()
    const matches=Array.isArray(queue?.jobs)?queue.jobs.filter(row=>row?.id===a):[]
    const current=matches[0],target=stage??current?.stage
    const finalAssets=cmd==='complete'&&target==='assets'
    const legacy=current&&!Object.hasOwn(current,'localConcept')
    requireValid(!finalAssets||!current?.refinement||current.refinement==='done',
      'refinement_required: report the form and motion checks in order before uploading any final files.')
    requireValid(matches.length===1&&['concept','assets'].includes(target)&&
      (legacy&&(current.stage===target||current.conversational===true)||
       finalAssets&&current.localConcept===true&&current.stage==='assets'),
      finalAssets?'Final files require a matching assets assignment.':
        'Preview images require a matching legacy assignment. Send text only and attach final files on assets completion.')
  }
  if(image){
    const bytes=await pngBytes(b)
    await confirmImageStage(args[3])
    return output(await upload(bytes,args[3]))
  }
  if(cmd==='start'){
    const input=runMetadata(await json(a))
    const response=await request('runs',input)
    const data=clean(await response.json(),env)
    requireValid(projectId(data?.project)&&(!input.project||data.project===input.project),'Invalid Studio project')
    return output({project:data.project,...assignment(data)})
  }
  let body
  if(submit||cmd==='draft'||cmd==='check'){
    const v=await json(job?b:a)
    if(atlases?.size){
      requireValid(v?.stage==='assets'&&Array.isArray(v.visuals),'Animation atlases are assets only')
      for(const [id,path] of atlases){
        const row=v.visuals.find(item=>item?.id===id)
        requireValid(files.has(id)&&row&&!Object.hasOwn(row,'atlas'),'Each --atlas requires one matching --image and visual without inline atlas')
        clean([id,path],env)
        requireValid(!JSON.stringify(v).includes(basename(path)),'Remove local file names from submitted text')
        row.atlas=await json(path)
      }
    }
    if(cmd==='progress'){
      body=progress(v,files)
    }else if(cmd==='check'){
      const item=exact(v,['stage','artifact'])?v.artifact:v
      requireValid(v.stage===item?.stage)
      body={stage:v.stage,artifact:artifact(item)}
    }else if(cmd==='complete'&&v?.stage==='chat'){
      requireValid(exact(v,['stage','reply'])&&typeof v.reply==='string'&&v.reply.trim().length>0&&[...v.reply].length<=2000)
      body={artifact:v}
    }else body=cmd==='complete'&&v?.stage?{artifact:artifact(v,files)}:{game:legacy(v)}
    if(body.artifact?.stage==='game'){
      // "check" remains useful for server feedback on structurally incomplete games.
      if(cmd==='check')gameSource(body.artifact.code,env)
      else preflight(body.artifact.code,env)
    }
    if(cmd==='complete')Object.assign(body,fallbackFields(v.visuals,fallback))
    // Embedded artwork and previously issued image references must follow
    // the same preview policy, even without an explicit file attachment.
    if(files?.size||cmd==='progress'&&v.visuals.length||cmd==='complete'&&v.stage==='concept'){
      clean(body,env)
      const pending=files.size?await attachments(v,files,env):[]
      await confirmImageStage(v.stage)
      for(const {row,bytes} of pending)Object.assign(row,await upload(bytes,v.stage))
    }
  }
  const route=job?'jobs/'+a+'/'+cmd:cmd==='draft'?'drafts':cmd==='check'?'skills/check':cmd
  const response=await request(route,body)
  if(cmd==='progress'){
    // Acknowledgements order Studio snapshots. Never echo server text or URLs.
    const ack=await response.json()
    requireValid(ack?.ok===true&&Number.isSafeInteger(ack.seq)&&ack.seq>0,'Invalid progress acknowledgement')
    const images=body.visuals.filter(v=>files.has(v.id)).map(({id,png,width,height,atlas})=>({id,png,width,height,...(atlas?{atlas}:{})}))
    return output({ok:true,id:a,seq:ack.seq,...(images.length?{images}:{})})
  }
  if(job){
    const ack=clean(await response.json(),env)
    requireValid(ack?.ok===true,'Invalid completion acknowledgement')
    const done={ok:true,id:a,...(fallback?{svgFallback:fallback}:{})}
    if(Object.hasOwn(ack,'next')||Object.hasOwn(ack,'project')){
      const index=stages.indexOf(body.artifact?.stage)
      requireValid(projectId(ack.project)&&index>=0,'Invalid Studio project')
      const next=ack.next===null?null:assignment(ack.next)
      const localConcept=index===0&&next?.stage==='assets'
      requireValid(next?(localConcept||next.stage===stages[index+1])&&next.id!==a:index===stages.length-1,'Invalid next stage')
      return output({...done,project:ack.project,next})
    }
    return output(done)
  }
  const data=clean(await response.json(),env)
  if(cmd==='draft')return output({project:data.project})
  if(cmd==='jobs'){
    requireValid(Array.isArray(data.jobs))
    return output({jobs:data.jobs.filter(row=>!a||row.project===a)
      .map(({id,project,prompt,lang,stage,conversational,supportsProgress,requireProgress,assets,mode,actionHud,pixelArt,localConcept,refinement,standard})=>
      ({id,...(projectId(project)?{project}:{}),prompt,lang,stage,conversational,supportsProgress,...(requireProgress?{requireProgress:true}:{}),
        ...(['3d','2d'].includes(mode)?{mode,actionHud:actionHud===true}:{}),
        ...(mode==='2d'&&pixelArt===true?{pixelArt:true}:{}),
        ...(localConcept===true?{localConcept:true}:{}),
        ...(localConcept===true&&['assets','game'].includes(stage)&&['form','motion','done'].includes(refinement)?{refinement}:{}),
        ...(standard?.version===gameStandard.version?{standard:gameStandard}:{}),
        ...(Array.isArray(assets)?{assets:assets.map(({id,width,height,kind,atlas})=>({id,width,height,kind,
          ...(mode==='2d'&&kind==='image'&&validPixelAtlas(atlas,width,height)?{atlas}:{})}))}:{})}))})
  }
  if(cmd==='skills')return output({version:data.version,skills:data.skills.map(({id,name})=>({id,name})),capabilities:data.capabilities,
    ...(data.standard?.version===gameStandard.version?{standard:gameStandard}:{})})
  return output({ok:data.ok,stage:data.stage,checks:data.checks.map(({id,passed})=>({id,passed}))})
}
if(import.meta.main)bridge(process.argv.slice(2)).catch(error=>{
  console.error(error.name==='Error'&&!error.code?error.message:'Connector failed')
  process.exitCode=1
})
