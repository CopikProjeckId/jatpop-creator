// Offline advice only. Never execute a draft or copy private notes, paths,
// screenshots, game state or arbitrary fields into a report.
import {createHash} from 'node:crypto'
import {artLook,gameStandard,performanceReview} from './game-standard.mjs'

const hash=value=>createHash('sha256').update(value).digest('hex')
const written=value=>typeof value==='string'&&!!value.trim()
const count=value=>Array.isArray(value)?value.filter(written).length:Number(written(value))
const positive=value=>Number.isFinite(value)&&value>0
const rounded=value=>Math.round(value*10)/10
const lenses=['art','design','player','engineering']

function condition(view,p){
  const {scene,device,width,height}=view
  const s=p.surface
  const size=[width??s?.displayWidth,height??s?.displayHeight]
  if(!written(scene)||!written(device)||!size.every(positive))return null
  const surface=[s?.canvasWidth,s?.canvasHeight,s?.displayWidth,s?.displayHeight]
  return hash(JSON.stringify([scene,device,...size,...surface.map(n=>positive(n)?n:null)]))
}

// Mirrors Studio playMeter thresholds. The host status also reflects values
// before rounding, so a "review" on a threshold must not be upgraded.
function measurement(view,stale){
  const missing=reason=>({status:'unverified',reason})
  if(stale)return missing('different-source')
  const p=view?.performance
  if(!p)return missing('missing')
  if(p.status==='stalled')return missing('stalled')
  if(p.status==='collecting')return missing('short-sample')
  if(p.reason||!['review','within-budget'].includes(p.status))return missing('inactive')
  const {samples,durationMs,fps,p95Ms,longFrames,firstPaintMs}=p
  if(!Number.isSafeInteger(samples)||!positive(durationMs)||!positive(fps)||!positive(p95Ms)||
    !Number.isSafeInteger(longFrames)||longFrames<0||longFrames>samples)return missing('invalid-sample')
  if(samples<30||durationMs<10000)return missing('short-sample')
  if(Math.abs(samples*1000/durationMs-fps)>.1)return missing('invalid-sample')
  const investigate=p.status==='review'||fps<55||p95Ms>25||longFrames>0
  return {status:investigate?'review':'within-budget',condition:condition(view,p),
    samples,durationMs,fps,p95Ms,longFrames,firstPaintMs:positive(firstPaintMs)?firstPaintMs:null}
}

function compare(prior,results){
  // Repeated names at identical sizes are ambiguous. Never compare unrelated
  // scenes by position, even when a run happens to have the same view count.
  const baselines=new Map()
  for(const row of prior){
    if(!row?.condition)continue
    baselines.set(row.condition,baselines.has(row.condition)?null:row)
  }
  return results.map(row=>{
    const before=baselines.get(row.condition)
    if(!before||!['review','within-budget'].includes(before.status)||
      !positive(before.fps)||!positive(before.p95Ms)||!positive(before.durationMs)||
      !Number.isSafeInteger(before.longFrames)||before.longFrames<0)return null
    const rate=p=>60000*p.longFrames/p.durationMs
    return {fpsDelta:rounded(row.fps-before.fps),p95MsDelta:rounded(row.p95Ms-before.p95Ms),
      ...(positive(before.firstPaintMs)&&positive(row.firstPaintMs)?{firstPaintMsDelta:rounded(row.firstPaintMs-before.firstPaintMs)}:{}),
      longFramesPerMinuteDelta:rounded(rate(row)-rate(before))}
  })
}

export function reviewGame({code,observations,previous}){
  if(!written(code))throw Error('Expected game source')
  const data=observations??{},codeHash=hash(code)
  const stale=data.codeHash!==undefined&&data.codeHash!==codeHash
  const prior=previous?.version===1&&Array.isArray(previous.performance)?previous:null
  const views=Array.isArray(data.views)&&data.views.length?data.views:[data.observations??data]
  // Opening/rotation captures are visual evidence. Evaluate time only in
  // intentionally sampled scenes when the playtest supplied such markers.
  const measured=views.filter(v=>v?.measured===true)
  const performance=(measured.length?measured:views).map(view=>measurement(view,stale))
  const comparison=compare(prior?.performance??[],performance)
  const notes=Object.fromEntries([...lenses,'changes','retest','unverified'].map(name=>[name,stale?0:count(data[name])]))
  const unverified=lenses.filter(name=>!notes[name])
  if(performance.some(p=>p.status==='unverified'))unverified.push('performance')
  if(notes.unverified)unverified.push('reported-gaps')
  if(Array.isArray(data.errors)&&data.errors.length)unverified.push('playtest-errors')
  const revision=prior?(prior.codeHash===codeHash?'unchanged':'changed'):'initial'
  if((revision==='changed'||notes.changes)&&!notes.retest)unverified.push('retest')

  const headers=code.split(/\r?\n/,6).map(line=>line.trim())
  // Look-specific questions only for a pixel or voxel look the creator asked for.
  const look=artLook(code)
  const questions={
    art:look==='pixel'?'At phone and desktop size, does every sprite sit on whole pixels at one scale, without blur, shimmer or mixed pixel sizes?':
      look==='voxel'?'From the playing camera, do the voxel silhouettes, face shading and closed joints read clearly through the whole motion?':
      headers[1]==='// @three'?
      'Freeze anticipation, contact and recovery. Can you read the silhouette, weight and grounding from the playing camera?':
      'At phone size, can you tell the active object and the consequence of a move from the background, even with effects reduced?',
    design:'Play the same decision two ways. Which trade-off changes the outcome or makes the next attempt interesting?',
    player:'Begin with a fresh save. Where does the first action, its feedback or the route back after failure become unclear?',
    engineering:'Replay the busiest scene after a return and a rotation. Did frame pacing, input, sound or progress change?'
  }
  if(headers.includes(gameStandard.controls.driving)){
    questions.player='Hold steering through a bend while braking or boosting. Is the road visible and can you recover from a slide without lifting both thumbs?'
  }else if(headers.includes(gameStandard.controls.action)){
    questions.player='Hold movement and attack together. Do menus and results remove the stick, keep actions reachable and clear held input on return?'
  }
  const next=[]
  if(unverified.includes('playtest-errors'))next.push('Inspect the failed local run and repeat its missing steps before evaluating the change.')
  if(stale)next.push('Capture the current build. Observations from the other source were excluded.')
  if(lenses.every(name=>!notes[name]))next.push('Play the signature moment. Describe the intended effect, what happened on screen and the most distracting gap in your local notes.')
  if(unverified.includes('performance'))next.push('Record 10 uninterrupted seconds and at least 30 paint intervals during real play. Keep scene, device and viewport consistent.')
  if(performance.some(p=>p.status==='review'))next.push('Investigate slow or uneven paints in the affected view. Preserve input and feedback while tuning, then measure it again.')
  if(prior&&!comparison.some(Boolean))next.push('No matching baseline. Compare the same named scene on the same device and surface.')
  if(notes.unverified)next.push('Revisit the open questions in the private notes. Keep any unresolved cases visible to the creator.')
  if(unverified.includes('retest'))next.push('Replay the exact action after the change and record what improved, stayed broken or regressed.')
  if(comparison.some(row=>row&&(row.fpsDelta<0||row.p95MsDelta>0||row.longFramesPerMinuteDelta>0))){
    next.push('A matched timing moved in the wrong direction. Repeat the scene to distinguish jitter from a regression.')
  }
  next.push(notes.retest&&!notes.unverified?
    'Compare the replay with your intended effect. If satisfied, try a new decision later in the game and revisit the full return path.':
    'Choose the issue that most weakens the intended moment. Change it and replay the same action before expanding the content.')
  return {version:1,advisory:true,codeHash,revision,observations:notes,unverified,questions,
    performance,comparison,sourceHints:performanceReview(code),next}
}
