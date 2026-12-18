// Explicit offline rehearsals only. There is no server, account, renderer
// emulator or JS import from the project. The shipping sandbox runs the game.
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import {lstat,mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {dirname,extname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {localFile} from './bridge.mjs'

const usage='node playtest.mjs --play project.json [--actions steps.json] [--out directory] [--player directory] [--lang en]'
const help=usage+'\nPlay only after explicit local permission. Keep inspection notes and captures private.\n'+
  'Place game.js beside project.json, or pass the JSON from bridge pack. The verified player and Playwright with Chromium must be local.\n'+
  'Actions are repeated in separate desktop and phone contexts. Coordinates are fractions of the canvas. Times are milliseconds.\n'+
  'Host buttons, tabs and segmented options are pressed by their exact label. A host code field is filled by its label.\n'+
  '[{"button":"Start"},{"tap":[0.5,0.5]},{"device":"mobile","drag":[0.2,0.8,0.35,0.75],"withTap":[0.82,0.86],"hold":500},{"device":"desktop","key":"Space"},'+
  '{"fill":"123456","field":"Room code"},'+
  '{"wait":10500},{"capture":"battle"},{"expect":{"phase":"play"}},{"rotate":true}]'
const origin='https://studio.invalid'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const check=(ok,message)=>{if(!ok)throw Error(message)}
const mib=1024*1024,maxProject=256*mib

async function json(path){
  check(extname(path)==='.json','Expected a local JSON file')
  const raw=await localFile(path,maxProject)
  try{return JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''))}catch{throw Error('Invalid JSON')}
}
async function project(path){
  const doc=await json(path),dir=dirname(path)
  const game=doc.artifacts?.game??doc
  const code=doc.artifacts?game.code:(await localFile(join(dir,'game.js'),maxProject)).toString('utf8')
  check(typeof game.title==='string'&&game.title.trim()&&typeof code==='string'&&code.trim(),'Expected a title and game.js or packed game')
  const files=new Map(),visuals=[],ids=new Set()
  let size=Buffer.byteLength(code)
  for(const item of doc.artifacts?.assets?.visuals??game.visuals??[]){
    const {id,name,atlas}=item
    check(typeof id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(id)&&!ids.has(id),'Invalid or duplicate visual ID')
    ids.add(id)
    // Only flat PNG/GLB names inside this project are accepted. No URLs,
    // path segments, Windows streams, reserved devices or symbolic links.
    const ref={id,name:typeof name==='string'?name:id}
    async function attach(file,model,expected){
      const ext=model?'.glb':'.png'
      check(typeof file==='string'&&/^[\p{L}\p{N}_ -][\p{L}\p{N}_ .-]*$/u.test(file)&&extname(file).toLowerCase()===ext&&
        !/^(con|prn|aux|nul|com\d|lpt\d)\s*\./i.test(file),'Use a local filename ending in .png or .glb')
      const body=await localFile(join(dir,file),(model?32:4)*mib),hash=sha(body)
      check(!expected||expected===hash,'Asset digest mismatch')
      if(model){
        check(code.split(/\r?\n/,4).some(s=>s.trim()==='// @models'),'GLB assets need // @models')
        check(body.length>=32&&body.readUInt32LE(0)===0x46546c67&&body.readUInt32LE(8)===body.length,'Invalid GLB')
        ref.model=hash
      }else{
        check(body.length>=33&&body.toString('hex',0,8)==='89504e470d0a1a0a','Invalid PNG')
        Object.assign(ref,{png:hash,width:body.readUInt32BE(16),height:body.readUInt32BE(20)})
        if(atlas)ref.atlas=atlas
      }
      const key='/api/studio-'+(model?'models/':'images/')+hash
      if(!files.has(key))size+=body.byteLength
      check(size<=maxProject,'Local project exceeds the 256 MiB package budget')
      files.set(key,{body,contentType:model?'model/gltf-binary':'image/png'})
    }
    if(item.file!==undefined)await attach(item.file,/\.glb$/i.test(item.file))
    else if(item.png||item.model){
      if(item.png)await attach(item.png+'.png',false,item.png)
      if(item.model)await attach(item.model+'.glb',true,item.model)
    }else if(item.terrain)Object.assign(ref,{terrain:item.terrain,width:128,height:128})
    else if(typeof item.svg==='string')ref.svg=item.svg
    else throw Error('Missing local visual data')
    visuals.push(ref)
  }
  return {game:{template:'original',title:game.title,description:'',code,visuals},files}
}

async function playwright(){
  if(process.env.PLAYWRIGHT_MODULE)return import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)))
  try{return await import('playwright')}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e}
  const driver=join(homedir(),'.codex/skills/develop-web-game/node_modules/playwright/index.mjs')
  check(existsSync(driver),'Install Playwright with Chromium locally or set PLAYWRIGHT_MODULE to a trusted local Playwright entry point')
  return import(pathToFileURL(driver))
}
function playerFolder(explicit){
  const here=import.meta.dirname
  const path=explicit||process.env.JATPOP_PLAYER||[join(here,'player'),join(here,'../../9bix-Games')]
    .find(dir=>existsSync(join(dir,'studio/original/index.html')))
  check(path&&!/^[\\/]{2}/.test(path)&&existsSync(join(path,'studio/original/index.html')),
    'Missing local Studio player. Set --player or JATPOP_PLAYER to the verified player folder')
  return resolve(path)
}
const host='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<style>body{margin:0}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style><button>Play locally</button>'
async function prepare(context,root,files,report){
  // No passthrough, including on an unexpected redirect. The virtual origin
  // exists only inside this ephemeral, offline browser context.
  await context.routeWebSocket('**/*',socket=>socket.close())
  await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname
    if(url.origin===origin&&request.method()==='GET'){
      if(path==='/studio/')return route.fulfill({contentType:'text/html',body:host})
      if(files.has(path))return route.fulfill(files.get(path))
      if(/^\/studio\/original\/(?:index\.html|[a-z0-9-]+\.(?:js|css))$/.test(path)||
        /^\/studio\/(?:illustrations|pilot-webps|game-loader|game-standard|fullscreen)\.js$/.test(path)||path==='/lib/play-effects.js'){
        const file=join(root,path)
        if(existsSync(file))return route.fulfill({path:file})
      }
    }
    report.errors.push('Blocked request outside local player inventory')
    await route.abort()
  })
}

// Actions are data. No code, selectors or output file names come from them.
const commands=['tap','drag','button','key','fill','capture','wait','rotate','expect']
const coordinates=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(n=>Number.isFinite(n)&&n>=0&&n<=1)
function checkSteps(steps){
  check(Array.isArray(steps),'Actions must be a JSON array')
  for(const step of steps){
    const keys=commands.filter(key=>Object.hasOwn(step,key))
    check(keys.length===1&&Object.keys(step).every(k=>[...keys,'device','hold','withTap',...(keys[0]==='fill'?['field']:[])].includes(k))&&
      [undefined,'desktop','mobile'].includes(step.device),'Expected one action per step')
    const [key]=keys,value=step[key]
    if(key==='expect')check(value&&typeof value==='object'&&Object.keys(value).length&&Object.entries(value).every(([k,v])=>
      /^[a-zA-Z][a-zA-Z0-9_]{0,30}$/.test(k)&&['number','string','boolean'].includes(typeof v)),'Expected plain game state fields')
    else if(key==='tap'||key==='drag')check(coordinates(value,key==='tap'?2:4),'Use normalized canvas coordinates')
    else if(key==='wait')check(Number.isInteger(value)&&value>=0&&value<=120000,'Invalid wait in milliseconds')
    else if(key==='rotate')check(value===true,'Use rotate:true')
    else if(key==='fill')check(typeof value==='string'&&/^[0-9]{1,12}$/.test(value)&&typeof step.field==='string'&&
      step.field.length>0&&step.field.length<61,'Fill a host code field with 1-12 digits by its label')
    else check(typeof value==='string'&&value.length>0&&value.length<161,'Expected a short action label')
    if(step.hold!==undefined)check(['tap','key','drag'].includes(key)&&Number.isInteger(step.hold)&&step.hold>=0&&step.hold<=30000,'Invalid hold')
    if(step.withTap!==undefined)check(key==='drag'&&step.device==='mobile'&&coordinates(step.withTap,2),'Use withTap for mobile drags')
  }
}

async function rehearsal(context,game,steps,device,out,report,lang){
  const page=await context.newPage(),mobile=device==='mobile'
  page.setDefaultTimeout(5000)
  page.on('pageerror',error=>{
    // Playwright probes navigator.serviceWorker in every frame when blocking
    // registrations, including the intentionally opaque worker bootstrap.
    if(error.name==='SecurityError'&&error.message.includes("read the 'serviceWorker' property")&&
      error.message.includes("lacks the 'allow-same-origin' flag"))return
    report.errors.push(device+' player exception '+error.message.slice(0,160))
  })
  await page.goto(origin+'/studio/')
  await page.evaluate(async ({game,lang})=>{
    const {launchGame}=await import('/studio/original/launch.js')
    const start=document.querySelector('button')
    start.onclick=event=>{
      if(!event.isTrusted)return
      const frame=document.createElement('iframe')
      const portrait=()=>innerHeight>innerWidth
      const fail=phase=>{document.body.dataset.error=phase}
      addEventListener('message',e=>{
        if(e.origin!==location.origin||e.source!==frame.contentWindow)return
        if(e.data?.type==='9bix-error')fail(e.data.phase||'worker')
        if(e.data?.type==='9bix-ready')launchGame(frame,game,portrait,()=>fail('boot'))
      })
      addEventListener('resize',()=>frame.contentWindow.postMessage({type:'9bix-viewport',portrait:portrait()},location.origin))
      frame.src='/studio/original/index.html?preview=1&lang='+lang
      start.replaceWith(frame)
    }
  },{game,lang})
  await page.getByRole('button',{name:'Play locally'}).click()
  await page.waitForFunction(()=>document.body.dataset.error||document.querySelector('iframe')?.dataset.gamePhase==='ready',null,{timeout:35000})
  const failed=()=>page.evaluate(()=>document.body.dataset.error)
  const reason=await failed()
  check(!reason,startFailure(reason))
  const frame=page.frames().find(f=>f.url().startsWith(origin+'/studio/original/index.html'))
  await frame.locator('#gameOpening').waitFor({state:'detached'})
  const capture=async (label,measured=false)=>{
    const status=await frame.evaluate(()=>JSON.parse(window.render_game_to_text()))
    const {mode,state,width,height,performance,controlMode,score,won,storeIgnored}=status
    const screenshot=out&&String(report.views.length+1).padStart(3,'0')+'-'+device+'.png'
    if(out)await page.screenshot({path:join(out,screenshot)})
    // The shared player keeps the playfield in place while menus, tabs, HUD and
    // panels change. A box that moves without a screen change is a layout shift.
    const stage=await frame.evaluate(()=>{const r=document.getElementById('game')?.getBoundingClientRect();return r?[r.left,r.top,r.width,r.height,innerWidth,innerHeight].map(v=>Math.round(v*2)/2):null})
    const view={scene:label||state?.phase||mode,measured,device,controlMode,width,height,mode,state,score,won,performance,screenshot,stage,
      ...(storeIgnored?{storeIgnored}:{})}
    const before=report.views.findLast(v=>v.device===device&&v.stage&&stage&&v.stage[4]===stage[4]&&v.stage[5]===stage[5])
    if(before&&before.stage.slice(0,4).some((v,i)=>Math.abs(v-stage[i])>.5))
      report.errors.push(device+' layout shift: the playfield moved between "'+before.scene+'" and "'+view.scene+'"')
    report.views.push(view)
    check(status.device===device,'Unexpected device detection')
    const reason=await failed()
    check(mode!=='error'&&!reason,startFailure(reason||'play'))
    const portrait=page.viewportSize().height>page.viewportSize().width
    check(width===(portrait?1080:1920)&&height===(portrait?1920:1080),'Expected adaptive HD layout')
  }
  async function rotate(){
    const {width,height}=page.viewportSize()
    await page.setViewportSize({width:height,height:width})
    await frame.waitForFunction(w=>JSON.parse(window.render_game_to_text()).width===w,height>width?1920:1080)
    await page.waitForTimeout(160)
  }
  const touch=mobile?await context.newCDPSession(page):null
  async function gesture(step){
    const box=await frame.locator('#game').boundingBox()
    const [x,y,u=x,v=y]=step.drag??step.tap,hold=step.hold??(step.drag?360:60)
    async function signal(type,t){
      const pt={x:box.x+(x+(u-x)*t)*box.width,y:box.y+(y+(v-y)*t)*box.height}
      if(touch){
        const points=[{...pt,id:1}]
        if(step.withTap)points.push({id:2,x:box.x+step.withTap[0]*box.width,y:box.y+step.withTap[1]*box.height})
        await touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:points})
      }
      else if(type==='End')await page.mouse.up()
      else{
        await page.mouse.move(pt.x,pt.y)
        if(type==='Start')await page.mouse.down()
      }
    }
    await signal('Start',0)
    const count=step.drag?12:1
    for(let i=1;i<=count;i++){
      await page.waitForTimeout(hold/count)
      if(step.drag)await signal('Move',i/count)
    }
    await signal('End',1)
  }
  await capture('opening')
  for(const step of steps){
    if(step.device&&step.device!==device)continue
    if(step.wait!==undefined)await page.waitForTimeout(step.wait)
    else if(step.capture)await capture(step.capture,true)
    else if(step.expect){
      const state=await frame.evaluate(()=>JSON.parse(window.render_game_to_text()).state)
      for(const [field,value] of Object.entries(step.expect)){
        if(state?.[field]!==value){
          await capture('failed assertion')
          throw Error('Unexpected game state for '+field)
        }
      }
    }
    else if(step.rotate)await rotate()
    else{
      if(step.button){
        // Host tabs and segmented options are buttons with tab or radio roles.
        const button=frame.getByRole('button',{name:step.button,exact:true})
          .or(frame.getByRole('tab',{name:step.button,exact:true}))
          .or(frame.getByRole('radio',{name:step.button,exact:true})).first()
        if(mobile)await button.tap()
        else await button.click()
      }else if(step.fill!==undefined)await frame.getByRole('textbox',{name:step.field,exact:true}).fill(step.fill)
      else if(step.key)await page.keyboard.press(step.key,{delay:step.hold??80})
      else await gesture(step)
      await page.waitForTimeout(120)
    }
  }
  if(steps.length&&!steps.at(-1).capture)await capture()
  await rotate()
  await capture('rotated')
  await rotate()
  await capture('returned')
}

export async function playtest(args){
  const {values}=parseArgs({args,options:Object.fromEntries(['play','player','out','actions','lang'].map(key=>[key,{type:'string'}]))})
  check(values.play,usage)
  const lang=values.lang||'en'
  check(['en','ko','ja','zh','es','ru'].includes(lang),'Unsupported language')
  const {game,files}=await project(values.play)
  const steps=values.actions?await json(values.actions):[]
  checkSteps(steps)
  const root=playerFolder(values.player)
  const {chromium,devices}=await playwright()
  const dir=resolve(values.out||'output/studio-local')
  check(!/^[\\/]{2}/.test(dir),'Local output directory required')
  const parent=values.out?dirname(dir):dir
  for(let at=parent;at!==dirname(at);at=dirname(at)){
    if(existsSync(at))check(!(await lstat(at)).isSymbolicLink(),'Use an unlinked output path')
  }
  await mkdir(parent,{recursive:true})
  const out=values.out?dir:await mkdtemp(join(dir,'play-'))
  if(values.out){
    check(!existsSync(out),'Choose a fresh --out directory for each run')
    await mkdir(out,{mode:0o700})
  }
  const report=await runPlayer(root,game,files,steps,out,lang,{chromium,devices})
  const warnings=storeWarnings(report.views)
  if(warnings.length)report.warnings=warnings
  report.observations=report.views.reduce((best,v)=>(best?.performance?.durationMs??-1)>=(v.performance?.durationMs??0)?best:v,null)
  const file=join(out,'report.json')
  await writeFile(file,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600})
  return {file,report}
}

// The player counts store requests it refused before they reached the host.
// A refused bonus button is a silent dead end for players, so say so plainly.
const ignoredWhy={
  tap:'call it in the tick of a deliberate tap on the canvas (input.pressed or input.released). Host buttons, keys and taps while a menu, sheet or panel is open never count, so make the bonus a tappable piece of the scene',
  busy:'the tap was older than 0.75 s, already used or another request was still open',
  repeat:'only one store request is taken per tap',
  id:'use an id of 1 to 64 letters, digits, - or _'
}
export function storeWarnings(views){
  const warnings=[]
  for(const device of ['desktop','mobile']){
    const last=views.findLast(v=>v.device===device&&v.storeIgnored)?.storeIgnored
    if(!last||!Number.isSafeInteger(last.count)||last.count<1||!Object.hasOwn(ignoredWhy,last.reason))continue
    warnings.push(device+': input.store.'+last.action+'() was ignored '+last.count+(last.count===1?' time':' times')+
      ' and never reached the host. To make it work, '+ignoredWhy[last.reason]+'.')
  }
  return warnings
}

const startFailure=reason=>'Studio sandbox failed during '+reason+'. The game threw before or while starting: run preflight, check the setup code and, for // @three, create the WebGLRenderer on its own OffscreenCanvas and draw it into ctx.'
async function runPlayer(root,game,files,steps,out,lang,{chromium,devices}){
  const report={codeHash:sha(game.code),lang,views:[],errors:[],scope:'Local Chromium only. Inspect captures and gameplay independently.'}
  const browser=await chromium.launch({chromiumSandbox:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']})
  try{
    for(const device of ['desktop','mobile']){
      const options=device==='mobile'?{...devices['Pixel 5'],viewport:{width:390,height:844}}:{viewport:{width:1280,height:768}}
      const context=await browser.newContext({...options,offline:true,serviceWorkers:'block',acceptDownloads:false})
      try{
        await prepare(context,root,files,report)
        await rehearsal(context,game,steps,device,out,report,lang)
      }catch(error){report.errors.push(device+' '+error.message.split('\n')[0])}
      finally{await context.close()}
    }
  }finally{await browser.close()}
  return report
}

// This built-in probe runs before a brief exists. No creator files, project
// scripts, account requests, rewards, purchases or persistent QA artifacts.
const questions={
  ko:'어떤 게임을 만들까요? 아래 다섯 가지를 알려 주세요. 모르거나 비워 둔 항목은 제가 정합니다.\n1. 장르: RPG, TCG, AOS, 퍼즐, 레이싱 등 (섞어도 됩니다)\n2. 그래픽: 2D(픽셀), 2D(일러스트), 2.5D, 3D\n3. 시점: 와이드뷰 고정, 드론샷처럼 플레이어가 조절, 쿼터뷰, 1인칭 등\n4. 스토리: 어떤 세계에서 누가 무엇을 하는 이야기인지\n5. 게임 방식: 한 판이 어떻게 진행되고 무엇을 모으고 키우는지',
  en:'What game would you like to make? Tell me these five things. I will decide anything you leave blank.\n1. Genre: RPG, TCG, MOBA, puzzle, racing and so on (mixing is fine)\n2. Graphics: 2D (pixel), 2D (illustrated), 2.5D or 3D\n3. View: fixed wide view, player-controlled drone camera, isometric, first person and so on\n4. Story: who does what, in what world\n5. How it plays: how a session runs and what the player collects or grows',
  ja:'どんなゲームを作りましょうか？次の5つを教えてください。空欄の項目はこちらで決めます。\n1. ジャンル：RPG、TCG、MOBA、パズル、レースなど（組み合わせも可）\n2. グラフィック：2D（ドット絵）、2D（イラスト）、2.5D、3D\n3. 視点：固定のワイドビュー、ドローンのようにプレイヤーが操作、クォータービュー、一人称など\n4. ストーリー：どんな世界で誰が何をする物語か\n5. 遊び方：1回のプレイの流れと、集めたり育てたりするもの',
  zh:'你想制作什么游戏？请告诉我以下五点，留空的项目由我决定。\n1. 类型：RPG、TCG、MOBA、益智、竞速等（可以混合）\n2. 画面：2D（像素）、2D（插画）、2.5D、3D\n3. 视角：固定广角、像无人机一样由玩家调整、斜45度视角、第一人称等\n4. 故事：在什么世界里，谁做什么\n5. 玩法：一局如何进行，玩家收集或培养什么',
  es:'¿Qué juego quieres crear? Cuéntame estas cinco cosas; yo decidiré lo que dejes en blanco.\n1. Género: RPG, TCG, MOBA, puzle, carreras, etc. (se pueden mezclar)\n2. Gráficos: 2D (píxel), 2D (ilustrado), 2.5D o 3D\n3. Vista: vista amplia fija, cámara tipo dron controlada por el jugador, isométrica, primera persona, etc.\n4. Historia: quién hace qué y en qué mundo\n5. Forma de juego: cómo transcurre una partida y qué se recoge o mejora',
  ru:'Какую игру хотите создать? Расскажите о пяти вещах, остальное я решу сам.\n1. Жанр: RPG, TCG, MOBA, головоломка, гонки и т. д. (можно смешивать)\n2. Графика: 2D (пиксельная), 2D (рисованная), 2.5D или 3D\n3. Камера: фиксированный общий план, камера-дрон под управлением игрока, изометрия, вид от первого лица и т. д.\n4. Сюжет: кто, что и в каком мире делает\n5. Игровой процесс: как идёт одна партия и что игрок собирает или развивает'
}
export async function ready(lang='en',player){
  check(Object.hasOwn(questions,lang),'Unsupported language')
  const root=playerFolder(player)
  const code=`// @size adaptive-hd
// @2d
let started=false,hit=false
return (dt,input)=>{
  if(!started)started=input.ui.menu('Jatpop',['Start'])===0
  else if(input.pressed)hit=true
  if(started)input.ui.hud(['Jatpop'])
  ctx.fillStyle=hit?'#15977a':'#275dd5'
  ctx.fillRect(0,0,W,H)
  return {started,hit,sdk:typeof finish==='function'&&typeof input.save?.checkpoint==='function'&&
    typeof input.store?.reward==='function'&&typeof input.store?.purchase==='function'&&
    typeof input.store?.use==='function'&&typeof input.store?.restore==='function'}
}`
  const game={template:'original',title:'Jatpop SDK',code,description:'',visuals:[]}
  const steps=[{button:'Start'},{tap:[.5,.5]},{expect:{started:true,hit:true,sdk:true}}]
  const report=await runPlayer(root,game,new Map(),steps,null,lang,await playwright())
  check(!report.errors.length,'Jatpop SDK check failed. '+report.errors.join(' / '))
  for(const [device,mode] of [['desktop','keyboard'],['mobile','touch']]){
    const views=report.views.filter(v=>v.device===device)
    check(views.length===4&&views[0].state?.started===false&&views.slice(1).every(v=>
      v.controlMode===mode&&v.state?.sdk===true&&v.state.started&&v.state.hit),
    'Jatpop SDK state was not preserved on '+device)
  }
  return {ready:true,scope:'local-player',verified:['menu','touch','keyboard-layout','rotation','save-interface','store-interface'],
    liveServicesTested:false,uploaded:false,question:questions[lang]}
}
if(import.meta.main){
  try{
    if(process.argv.includes('--help')){console.log(help);process.exit(0)}
    const {file,report}=await playtest(process.argv.slice(2))
    console.log(JSON.stringify({file,captures:report.views.length,errors:report.errors,...(report.warnings?{warnings:report.warnings}:{})}))
    if(report.errors.length)process.exitCode=1
  }catch(error){
    console.error(error.message)
    process.exitCode=1
  }
}
