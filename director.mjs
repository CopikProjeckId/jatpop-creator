// Only the creator's own agent reads these prompts. No account or hosting job.
import {gameStandard as spec} from './game-standard.mjs'

const {art,interface:ui,graphics,design,controls,performance:perf}=spec
const topics={
  design:()=>({first:design.loop,depth:design.genreDepth,progression:design.campaign,maintenance:design.operations}),
  rpg:()=>({ideas:design.rpg,progression:ui.progression}),
  racing:()=>({ideas:design.racing,optionalHostControls:controls.drivingGuide}),
  merge:()=>({ideas:design.merge}),
  defense:()=>({ideas:design.defense}),
  multiplayer:()=>({ideas:design.freeForAll,online:spec.online,scoreRooms:spec.scoreRooms,channel:spec.channel}),
  art:()=>({direction:art.quality,inventory:art.inventory,motion:art.motion,iteration:art.refinement,looks:art.looks}),
  glb:()=>({blender:graphics.blender,model:art.rig,example:'Use // @three on line 2 and // @models on the next available header line within the first four. For a visual with id hero, const actor=models.hero.clone(), mixer=new THREE.AnimationMixer(actor). Add actor to the scene. Select a real clip by name or from actor.animations and call mixer.clipAction(clip).play(). Call mixer.update(dt) on simulation ticks.',
    export:'Export one self-contained scene as a binary GLB with embedded PNG/JPEG, triangles, JOINTS_0 + WEIGHTS_0 and baked translation, rotation and scale tracks. Exclude custom properties, URIs, compression, extensions, sparse accessors and morph targets. Check clip names, interrupted actions, foot contact and independent clones locally. Save the editable rig separately.'}),
  assembly:()=>({plans:art.drawings,views:art.reference,motion:art.transformation,verification:art.mechanism}),
  pixel:()=>({gate:art.looks,when:art.pixelArt.when,grid:art.pixelArt.prepare,atlas:art.pixelArt.atlas,animation:art.pixelArt.playback,
    checks:art.pixelArt.checks,local:'Attach the atlas JSON object directly to a PNG row in project.json. Test poses at actual display sizes. See reference.md for an example.'}),
  voxel:()=>({gate:art.looks,when:art.voxelArt.when,paint:art.voxelArt.paint,compact:art.voxelArt.compact,rig:art.voxelArt.rig,
    reuse:art.voxelArt.reuse,look:art.voxelArt.look,checks:art.voxelArt.checks,example:'See the voxel art section of reference.md for a working paint example.'}),
  player:()=>({display:spec.display,headers:graphics.headers,flow:ui.webFlow,menu:ui.webMenu,tabs:ui.webTabs,panel:ui.webPanel,
    hud:ui.webHud,help:ui.webHelp,topBar:ui.topBar,engine2d:graphics['2d'].when,engine3d:graphics['3d'].renderer}),
  layout:()=>({platform:ui.platform,safeArea:ui.safeArea,grid:ui.grid,typography:ui.typography,entry:ui.entry,dialog:ui.dialog}),
  controls:()=>({rule:controls.rule,visibility:controls.visibility,inputs:controls.inputs,touch:ui.joystick,alternatives:controls.other}),
  sound:()=>({music:spec.audio,impact:ui.combat,events:ui.monsters}),
  performance:()=>({plan:perf.plan,assets:perf.assets,render:perf.render,timing:perf.timing,
    qa:'Compare first paint, sustained fps, p95Ms and frames over 50 ms in the same scene, surface and device. Use real play intervals of at least ten seconds. Check cold load and return. Simulated devices do not measure physical hardware.'}),
  save:()=>spec.save,
  commerce:()=>({host:'The host owns identity, inventory, ads, purchases and eligibility. Use input.store only when available. A deliberate user choice is required. Call reward("bonus"), purchase(id), restore(id) or use(id) as appropriate. Wait for the matching host result. Never grant from clicks or fake receipts. Keep play possible if a feature is absent. Never place a prompt over an ongoing action. Ad layout is fixed, not a design choice: open each run from an input.ui.menu lobby, call finish(score, won) once at every result (stage, round or run), report inCombat true during threats and false at safe breaks, and offer one input.store.reward("bonus") at the result for an extra run reward such as double loot or one continue. The host decides which offers and between-round full-screen ads appear there and how often.'}),
  playtest:()=>({local:'node playtest.mjs --play project.json --actions steps.json --out fresh-directory',
    inputs:[{button:'Start'},{button:'Shop'},{fill:'123456',field:'Room code'},{tap:[0.5,0.5]},{wait:10500},{capture:'encounter'},{rotate:true}],
    inspect:'Use the game’s real actions. Inspect screenshots and results yourself. Repeat on the same device, scene and input after a change. Compare with review game.js report.json previous-report.json. Cover title, first decision, difficulty, failure, recovery, ending and return as applicable.'}),
  delivery:()=>({files:'game.js and project.json alongside explicitly named final PNG and GLB files. Add standalone SVG or supported terrain directly to visuals. No working or review files are required.',
    manifest:{title:'Your title',description:'Short game summary',visuals:[{id:'hero',name:'Hero',file:'hero.glb'}]},
    limits:'No asset count or JSON character quota. Binary safety budgets are 256 MiB per package, 32 MiB per game.js or GLB, 4 MiB per PNG, 256 MiB decoded textures and images. Server storage and account quotas also apply.',
    transfer:'finish writes a new .jatpop locally. handoff returns a Studio URL only. Select the file in the signed-in browser for final review only. Use the approved game ID for an update. Keep previous releases and source files.'})
}

export const director={
  workflow:'local',
  role:'Act as the game director. Use the creator’s brief once. Decide the genre, controls, scope, look, content and process the creator leaves open. Pixel art and voxel art need the creator’s request. Build inside the shared Jatpop player: one Studio game.js on Three.js or Canvas 2D, with host menus, tabs, sheets, panels, HUD and help. Keep work and evidence on this PC.',
  loop:['Define the distinctive playable moment and what would make a player repeat it.',
    'Build that moment with real art, controls and consequences before scaling it up.',
    'Play it locally. Inspect the actual frames, input, audio and timing.',
    'Review as art director, game designer, first-time player and performance engineer. Prioritize the problem that harms the experience most.',
    'Redesign, change and replay the same situation until the evidence supports the intended quality. State anything you could not verify.',
    'Expand content, integrate the applicable host services and test the finished game and existing saves.'],
  host:['Shared player and screen transitions','Host HTML menus, tabs, sheets, panels, HUD gauges and help','Mobile and desktop layout, safe areas and rotation','Host login and saves','Host ads and payments','Supported online communication','Managed assets, loading and caching'],
  boundaries:spec.rails.join(' '),
  topics:Object.keys(topics)
}
export function topicGuide(topic){
  if(!Object.hasOwn(topics,topic))throw Error('Unknown topic. Use direct to list topics.')
  return {topic,guide:topics[topic]()}
}
