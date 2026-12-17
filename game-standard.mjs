// Public, portable production contract. Keep free of credentials, private
// instructions, project data, Node dependencies and executable game code.
export const gameStandard = Object.freeze({
  version:2,defaultMode:'3d',
  display:{directive:'// @size adaptive-hd',landscape:{width:1920,height:1080},portrait:{width:1080,height:1920},
    resize:'Reflow the scene, HUD and hit areas on input.resized. Keep round state on rotation.'},
  design:{
    author:'You are the game designer and builder. Honor the creator’s request and review points. Make the remaining creative decisions yourself. Use existing plan fields and local working notes. No visual template, preliminary drawing, concept image or image generator is required.',
    loop:'In mechanics and flow design the first action, meaningful choices, state changes, immediate feedback, success or failure, recovery and reason to replay. Trace a fresh start through an achievable outcome and retry.',
    content:'In leveling choose a learning curve and concrete numbers. Design the actual levels, challenges, rewards and variations that fit the game. Test the first, middle and final challenge. For open play define milestones and what changes after each.',
    operations:'Plan how to extend content, tune balance from playtest results, preserve saves and roll back a bad update. Set an update cadence or a maintenance-only plan that suits this game. Use supported host features only. Planning gives no permission to publish, charge, collect data or start online services.',
    merge:'In a merge game define what happens at the highest tier. When continued play fits the goal, keep the board and score playable after reaching it. Test another move, full-board loss and retry. Respect explicit endings.',
    freeForAll:'For an individual free-for-all support starts with 2, 3 or 4 players, maximum 4. Resolve each player’s rank and ties. Keep dedicated 1v1 duels at two and preserve team rules. Use only supported local or explicitly requested host modes.',
    defense:'For slot-based defense design 16–50 irregularly placed build slots around the routes. Vary reach and trade-offs. Check route clearance, distinct hit areas and usability in both orientations.'
  },
  graphics:{
    '3d':{directive:'// @three',engine:'Three.js r180',assets:'Build actual models using your chosen methods, including procedural geometry. For local Blender work use GPU when available and keep the .blend source and .glb export.',
      view:'Use real geometry, lights and camera. 2.5D is a camera view of the 3D scene.'},
    '2d':{directive:'// @2d',engine:'Canvas 2D',when:'Explicitly requested 2D only. Phaser 3 is standalone only, not available in the Studio worker.'},
    headers:'Size first, mode second, optional // @controls action third. Use // @models for supplied Studio models only.',
    blender:'When setting up Blender run the bridge blender check. Verify NumPy import and version inside Blender’s bundled Python. If missing, check the embedded Python path, get permission to repair that installation and retest. Keep system Python unchanged. Verify actual model export and GPU separately.'
  },
  art:{
    localConcept:'Default for new runs. Go from plan to assets to game. The flag skips the concept job. Keep working files on the device. Stream text and normalized scene placements with empty visuals. Finish local game preflight and isolated offline layout checks before uploading runtime assets once on assets completion. Play only in private Studio QA.',
    pixelArt:{
      when:'For 2D pixel art or dot sprites set mode 2d and pixelArt true. Leave pixelArt absent for ordinary 2D, 2.5D, 3D and voxel worlds.',
      prepare:'Create your own pixel assets. For optional grid cleanup run uv run --script scripts/pixel-art.py locally on pixel-style PNGs. Proper Pixel Art corrects the pixel grid by default. Use native only for exact pixel grids. Keep the same canvas, ground line and pivot across poses.',
      atlas:'Group animation clips for one subject in one RGBA8 PNG using the atlas command. On assets completion send --image ID name.png --atlas ID name.json. Exclude local paths and source frames.',
      playback:'Use drawSprite(id,clip,elapsedSeconds,x,y,scale,flipX=false) with an integer scale and pixel pivot. Test loops, final frames, pose changes and both layouts. Keep the HUD separate.'
    },
    quality:'For 3D and 2.5D, imagine the most beautiful, exhilarating version of this world and carry that ambition into every playable moment. Make light, materials, weight and motion feel as close to real life as the chosen style allows, from a quiet idle to the instant of impact. Let the finest details tell the player what just happened. Unless a style is specified, pursue the highest practical photorealism in every shot. Preserve the creator’s style, legible play, performance and reduced motion.',
    refinement:'Connected agents must refine every draft at least twice before delivery. First improve form, materials, light and composition. Then improve motion, impact, effects, sound and clarity. Recheck both orientations after each pass. On localConcept assets send direction first. For jobs with refinement, report form then motion in distinct progress updates with only fields.reply, empty visuals and zero codeChars. Each report names an observed issue, the change and what you verified. Never fabricate a pass. Only internal quick creation may deliver a first-pass voxel build.',
    images:'Choose the style, palette, materials, subjects and production tools for the game. Create the actual playable assets yourself. Keep lettering and controls editable. Use PNG for raster uploads.',
    generation:'Model, draw, program or use optional authorized tools. Inspect the final assets in the playable scene. Handle registration yourself using real asset IDs. Keep private inputs out of tools and submissions.',
    svg:'Use SVG freely for local work. For Studio SVG visual submissions supply the applicable fallback reason of unavailable or generation-failed.',
    views:['front','back','left','right','top','bottom'],
    reference:'Design and inspect the main 3D subjects from six orthographic views at a common scale. Use the actual geometry, coordinates or model projections. Separate image files are optional.',
    drawings:'Design with CAD precision in a form you choose, including numeric specifications or model code. Align plans, elevations, sections and details on shared axes, origin, units and scale. Give overall and part dimensions, thickness, materials, tolerances, assembly order, attachment points, pivots, travel and collision bounds as applicable.',
    transformation:'For a transforming model account for the same physical parts in every state. Give each part an ID, parent, volume, stowed and deployed transforms, pivot, axis, travel limits and clearances. Fit the folded assembly inside the closed shell. Sequence unlocking, clearance, extension and locking. For example, a die robot starts fully enclosed by six pipped faces. Reuse those panels and the folded robot throughout.',
    runtime:'For transformations build the parent hierarchy once. Drive local joint angles and offsets from a shared phase clock in dependency order. Preserve part dimensions and update world transforms and colliders together. Never swap models, hide parts or scale them away to bypass a mechanical transition.',
    validation:'Check assembly, joints, silhouette, grounding and readability in the gameplay camera. For transformations keep local closed and deployed snapshots and a per-part checklist. Test swept volumes for collisions throughout travel including intermediate poses, shell gaps, joint limits, endpoint alignment and reverse travel where supported.',
    mechanism:'Optional offline check for transforming rigid parts: node scripts/mechanism.mjs design.json (omit scripts/ in the unpacked kit). Box samples can flag collisions. Verify actual mesh clearance separately. Keep the file local.'
  },
  controls:{action:'// @controls action',move:'WASD/arrows or lower left touch stick',attack:'J/Space or lower right touch attack',skill:'K or touch skill above attack',
    rule:'Default actionHud to false. Use the action header only for continuous player-controlled movement with combat. Describe movement and attacks in mechanics. Dice, cards, board games, turn-based choices, automatic movement and stationary actions keep their own controls. A genre, menu shortcut or mention of a joystick cannot enable this HUD.',
    visibility:'For action games return a boolean actionHud among the first 24 status fields on every frame. Set it true only while the player can move directly. Set it false on the title screen, in menus, dialogs, pause, turn selection and results. Keep the entire playfield available for their own inputs.',
    inputs:['input.stick','input.attackPressed','input.skillPressed'],other:'Use the genre’s native touch, pointer and keyboard inputs.',
    camera:'Automatic zoom, shake and camera effects off until enabled in settings.'},
  audio:{
    rule:'Every game requires original background music and action-synchronized SFX. Plan the music, motion, impacts and results together. Verify first input, mute, pause, hidden tab, replay and overlapping cues.',
    compose:'Compose your own loop in setup. Add one single-line comment after initial declarations: // MUSIC bpm root scale chords melody kick lead motor hit chips. Replace fields with space-separated values. Integers bpm 72-168, root MIDI 34-45, scale minor or major, chords exactly 8 scale degrees (digits 1-7, one per bar). Melody is 8 bars separated by / with 8 eighth notes per bar: digits 1-9 for scale degrees, dot rest, hyphen sustain. Write a memorable motif and vary the last two bars. Kick is 16 steps using x and dot. Lead is soft, bright or pulse. SFX integers motor 70-130 percent pitch, hit 100-300 Hz, chips 3-9 debris sounds. Use sound.hit for timed events. The Studio host plays these data and handles audio devices.'
  },
  interface:{
    grid:{unit:'CSS px',base:8,fine:4,columns:4,wideColumns:12,wideMin:768,minTouch:48,gap:8},
    typography:{
      koreanTitle:'NinebixJua,NinebixRound,system-ui,sans-serif',ui:'NinebixRound,NinebixJua,system-ui,sans-serif',
      weight:800,title:34,button:18,body:16,
      rule:'Keep text editable. Choose typography that suits the game within the supported fonts. Keep labels and changing HUD numbers crisp on a contrasting surface. Measure and wrap long names and translations within their bounds.'
    },
    entry:'Make the goal and first action obvious. Preserve requested starts and gestures. Give controls clear labels, real destinations and Back where needed. Keep the playfield clear and show immediate feedback for accepted and rejected actions.',
    progression:'Choose progression to suit the game. A shop and upgrades are optional. If used, give starting balance, earn rate, price, before/after benefit and cap. Show balance, owned, maximum and insufficient states. Spend once per deliberate choice. Keep the first goal, ending and retry reachable without spending or ads.',
    joystick:{
      anchor:'bottom-left',landscape:{widthPercent:34,heightPercent:43},portrait:{widthPercent:50,heightPercent:32},
      behavior:'In touch action mode, the first contact anywhere in the movement zone is the neutral center. Drag relative to that origin with a dead zone and bounded output. Track one movement pointer independently of attack and skill. Clear on release, cancel, lost capture, pause, blur, resize or mode change. Keep menus and other gestures outside this input layer.'
    },
    safeArea:'On mobile web and installed apps, including fullscreen, extend scenery to the edges but keep HUD, touch controls, tabs and dialogs inside the safe area on all four sides. Account for cutouts, home indicator and system bars once at the outer host. Use the resulting game surface without subtracting insets again. Reflow on rotation, viewport changes and fullscreen entry/exit. Test portrait and both landscape directions.',
    platform:{
      device:['desktop','mobile'],surface:['web','app'],controlMode:['keyboard','touch'],
      defaults:{desktop:'keyboard',mobile:'touch'},
      rule:'Use the runtime host for device, surface and input mode. Width changes grid density only. Preserve explicit hybrid mode switches across rotations. Require confirmed host support for app-only features.',
      keyboard:'Desktop uses keyboard by default even in narrow windows. Respect the creator’s controls first, otherwise choose inputs and teaching moments that suit the game. RPG lobbies may use bottom tabs with mouse and number shortcuts. No virtual joystick in keyboard mode. In portrait and landscape, teach keys briefly on first use or in help. Never pin a direction guide or reserve a keyboard strip. Studio action defaults are WASD/arrows to move, J/Space to attack and K for skill. For your own guidance or none, return keyboardGuide:false among the first 24 frame status fields. Keep actual controls working.',
      touch:'Mobile uses touch by default even in landscape. Use bottom tabs for multi-section menus. Only for direct movement and combat, clear the tabs for a lower left joystick and right attack and skill buttons. Preserve other genres’ gestures.'
    },
    navigation:{minTabs:3,maxTabs:5,rule:'For multi-section lobbies use equal fixed bottom tabs on both mobile and desktop. Keep icon, label, order and active state consistent. Open details in a bottom sheet above the tabs. Keep primary actions visible and scroll only long content. Use mouse and number hotkeys on desktop. Hide tabs in combat. Respect safe areas and genre controls.'},
    icon:{size:24,rule:'Make each control recognizable at gameplay size. Pair it with a short label or accessible name. Distinguish pressed, selected, disabled and focused states even without color or sound.'},
    dialog:'Align title, scrollable body and fixed actions to the same grid. Keep the close button reachable, block input behind the modal and return focus to the opener.',
    motion:{minMs:160,maxMs:220,rule:'Ease panel transitions without delaying input. Skip decorative motion in reduced motion mode.'},
    combat:{outgoing:'hit',incoming:'damage',rule:'In combat distinguish a crisp confirmed hit from a lower damage cue. Trigger once per resolved contact, never on press or per frame. Limit overlap, respect mute and show distinct visual cues.'},
    monsters:{
      events:['step','leap','land','windup','attack','hurt','defeat'],
      rule:'When monsters are present, pair every supported movement, leap and attack animation with a synchronized sound. For each creature map motion phases to event markers, poses, sounds and cancellation. Match footfalls or glide pulses to movement, crouch and takeoff to leap, contact to landing, readable warning to windup, release to attack, then recovery. Use distinct hurt and defeat reactions. Do not add unsupported actions or monsters.',
      audio:'Use sound.monster(kind, strength) in Studio at animation markers, once per occurrence. Strength is proximity from 0 (silent) to 1 (near). Filter distant actors and repetitive crowd noise. A missed attack can play a swing but never a damage sound. Prioritize player damage and nearby warnings. Avoid duplicate contact tones.',
      qa:'Test idle versus motion, interrupted and missed actions, simultaneous enemies, pause, restart and mute. Confirm readable poses and warning timing even with sound and motion effects off.'
    },
    checks:{
      plan:'Specify both layouts, component bounds, selected, pressed, disabled and focus states, transitions and event-to-SFX mapping. Reserve clear space for host reward offers at the lobby, safe breaks and results. Preserve authored placements.',
      concept:'Only when a concept job is assigned, check both compositions with editable UI overlays. Reserve clear space for labels, lists, controls and dialogs outside the focal action.',
      assets:'Keep every control glyph and state independent of scene art and text. Inspect silhouettes at final size and record separate combat cues when applicable.',
      game:'Rebuild shared draw and hit rectangles on resize. Keep selection and progress. In Studio use W/input.cssWidth and H/input.cssHeight to scale CSS to logical coordinates on input.resized. If missing or zero, assume 291x518 portrait or 518x291 landscape and verify on device. Honor input.reducedMotion. Leave missing reward placements to the host. Never duplicate buttons, autoplay ads or cover input. Report inCombat through active threats and recovery. Call finish(score, won) once per result.',
      qa:'Test a narrow desktop window, a landscape phone and hybrid mode changes. Rotate with an open menu, try long labels, keyboard and touch. Verify no clipping or overlap. Trace first action, held input and replay. If applicable test Back, first affordable upgrade, insufficient balance and cap. Decline a host reward when offered and verify free play continues. Compare rapid hits and damage with audio on and muted when relevant. Verify client-only gameplay by default, including AI and shared-device play. Launch and retry must not open rooms, matchmaking, chat or sockets. Test requested online play separately on a supported host after player opt-in. Report untested paths.'
    }
  },
  online:{
    default:'Default to client-only gameplay and resolve state and rules locally. Genre, real-time combat, duels, AI, co-op, shared-device play and a lobby do not imply online play. Require an explicit creator request for online features. Only a supported host may connect rooms, matchmaking or chat after player opt-in. Game code never opens sockets. Keep account saves, ads and purchases separate from multiplayer.',
    planning:'For an online request, recommend asynchronous play first unless the creator explicitly needs simultaneous play. In their language, propose a genre-specific loop playable at different times, such as a shared challenge code with a deterministic course and manual score comparison, or racing a locally recorded ghost. Explain how to start, compare, retry and play alone without occupying a channel. If shared live movement is unclear, ask whether players must see each other move before selecting a live channel. Never invent server APIs, offline progress, cross-player storage, rankings or replay uploads.',
    plans:'Free and Single (KRW 5,500) allow unlimited monthly 1v1 starts with a host-confirmed ad per room opened by the inviter. Multi (KRW 9,900) includes 3,000 monthly rooms from 1v1 to 4v4. Small (KRW 20,900) includes 3,000 monthly 1v1 starts for separate games without a live channel. It excludes team rooms. Multi and Small waive room ads within the included quota. Server saves cover 300 players per Single game and 1,000 per Multi or Small game. Free uses device storage. Keep the device fallback.',
    extensions:'When a supported quota is exhausted, only the platform host may offer an explicit rewarded ad for one room, one game download within ten minutes or five minutes for one live player. Wait for verification or offer retry and cancel. Do not grant extra seats, saves, points or cash. Never implement ads or entitlement checks in authored game code. Keep monthly usage, plan details and infrastructure out of player-facing UI. The host alone shows available play actions and confirmed save status. Call finish(score, won) exactly once when the round is settled. The host detects final clears and results. Damage, intermediate scores and sound cues never trigger an ad. '+
      'New review submissions require creator consent for game.ads=true. On Free, Single and exhausted plans, reserve space for host reward buttons at the lobby, safe breaks and each result. The host enforces these placements and a 90-second quiet period after viewing. Support pause and resume. In long solo sessions the host checks for three idle seconds without combat every 180 seconds. Return boolean inCombat among the first 24 status fields even in solo combat games. Keep it true through threats and recovery. '+
      'After creator consent, the host automatically places missing reward buttons at appropriate safe points. Preserve existing placements and avoid duplicates. Multi and Small default to ads off within allowance. Creators can enable them and adjust placement, spacing, rounds and approved videos. Respect eligible opt-outs. Paid promo campaigns remain exempt. Newly confirmed ad revenue under the current agreement goes 40% to the creator, 20% to marketing, 20% to maintenance and 20% to 9BIX. House videos do not earn ad revenue. A fresh player press is required for each video. Preserve Play, Replay and Exit, even on cancellation or ad failure. Check both orientations for overlap and test replay before a delayed reward arrives. Never autoplay or repeat a reward on duplicate end events.'
  },
  scoreRooms:{
    host:'Invite-only score rooms require a simultaneous start. The host alternates teams by join order, starts all players together and compares team totals. No shared movement. Keep gameplay local and finish with the individual score. Do not open sockets or add a channel directive for score matches.'
  },
  channel:{
    directive:'// @channel small',
    host:'Only for an explicit shared online world request. Put this directive in the first five lines after graphics and control directives. Keep the solo path playable. The player opts in on Jatpop. Small includes one channel for one reviewed game at a time per creator, up to 20 players and 250 full-capacity hours per month. No score room in the same live title, custom servers, shards or MMO.',
    snapshot:'input.party may be absent. When present, use me, capacity, rev and players [{id,x,y,dx,dy,action}]. The host reconstructs full snapshots from WebSocket changes or HTTP fallback. Positions are normalized 0..1, velocity axes -1..1, action 0 idle, 1 attack, 2 skill. Interpolate shared movement. Only the host reads controls. No chat, damage, inventory or award authority. Return a top-level boolean inCombat among the first 24 frame status fields. Set it true during combat, incoming threats, automatic attacks and recovery, and false at safe breaks. After three idle seconds the host may show a live extension button. Only a fresh player press begins a cancellable five-second countdown. Any combat or resumed input cancels it. Keep solo controls usable while no peers are present.'
  },
  save:{
    host:'input.save is optional in standalone play of approved Studio originals. Requires a signed-in player and a developer subscription for writes.',
    read:'When available, validate and restore data once. Null means new. Preserve read-only progress and allow guest play. The host automatically handles per-game cloud limits and device-only saves.',
    write:'When writable, checkpoint(data) accepts a JSON object up to 16 KiB after meaningful changes. Check status for confirmation. Never store credentials, personal data, Pop or verified rewards.'
  },
  workflow:['plan','asset inventory','assets','game','offline preflight and layout checks in both orientations','playable QA','private review'],
  qa:['portrait','landscape','rotate mid-round','input and feedback','goal, outcome and replay'],
  verification:'Preflight is a non-executing structural check. Before uploading runtime files, inspect isolated offline layouts on desktop and mobile, each at 1920x1080 and 1080x1920. Never auto-run untrusted code. Actual play requires a deliberate Play action in private Studio. Check inputs, title, play, pause, rotation, results and retry. Keep evidence local and report untested cases.'
})

// Keep the offline contract and the matching stage instructions in sync.
export function interfaceGuide(stage){
  const {grid:g,platform,navigation:n,icon,dialog,motion,combat,checks,joystick,monsters}=gameStandard.interface
  if(typeof stage!=='string'||!Object.hasOwn(checks,stage))return ''
  const rules=[checks[stage]]
  const {design,art}=gameStandard
  rules.push(art.quality,art.refinement)
  if(stage==='plan')rules.push(...Object.values(design))
  if(stage==='game'||stage==='qa')rules.push(design.merge,design.freeForAll,design.defense)
  if(stage==='assets')rules.push(art.images,art.generation,art.reference,art.drawings)
  if(stage!=='concept')rules.push(art.transformation)
  if(stage==='game')rules.push(art.runtime)
  if(stage==='assets'||stage==='qa')rules.push(art.validation)
  if(stage!=='assets'){
    const {typography:t,entry,progression}=gameStandard.interface
    rules.push(`Typography defaults: ${t.ui} at weight ${t.weight}, ${t.koreanTitle} for Korean titles. Default CSS px: title ${t.title}, main button ${t.button}, body and HUD ${t.body}. ${t.rule}`,entry)
    if(stage!=='concept')rules.push(progression)
    rules.push(`Use a grid in ${g.unit} with ${g.base} base, ${g.fine} fine, ${g.columns} columns below ${g.wideMin} usable width and ${g.wideColumns} from there. Align every menu, button and popup. Minimum touch ${g.minTouch}x${g.minTouch}, gap ${g.gap}.`,
      gameStandard.controls.rule,platform.rule,platform.keyboard,platform.touch,gameStandard.interface.safeArea,
      `Floating stick zone at ${joystick.anchor} of the usable playfield: landscape ${joystick.landscape.widthPercent}% x ${joystick.landscape.heightPercent}%, portrait ${joystick.portrait.widthPercent}% x ${joystick.portrait.heightPercent}%. ${joystick.behavior} In Studio the host supplies this layer for action games.`,
      `Use ${n.minTabs}-${n.maxTabs} tabs where needed. ${n.rule}`,dialog)
  }
  rules.push(`Size icons at ${icon.size} ${g.unit}. ${icon.rule}`)
  rules.push(monsters.rule)
  if(stage!=='concept')rules.push(gameStandard.audio.rule)
  if(stage==='game')rules.push(gameStandard.audio.compose)
  if(stage==='game'||stage==='qa')rules.push(monsters.audio,'Allowed monster cues: '+monsters.events.join(', ')+'.',monsters.qa)
  if(stage==='game'||stage==='qa')rules.push(gameStandard.controls.visibility)
  if(stage!=='concept'){
    if(stage!=='assets')rules.push(`Use ${motion.minMs}-${motion.maxMs} ms transitions. ${motion.rule}`)
    rules.push(combat.rule)
  }
  if(stage==='game')rules.push(
    `Read input.device (${platform.device.join('/')}), input.surface (${platform.surface.join('/')}) and input.controlMode (${platform.controlMode.join('/')}). Follow the current control mode. Only for direct action reserve the Studio host controls without drawing them twice.`,
    `In Studio combat use sound.hit('${combat.outgoing}',x,y) for dealt hits and sound.hit('${combat.incoming}',x,y) for damage taken. The host plays one contact per paint. Avoid duplicate tones.`)
  return rules.join(' ')
}

// A misplaced header or boilerplate joystick diagram must never override
// an explicit opt-out or a game built around discrete, stationary choices.
export function excludesActionHud(plan){
  if(!plan||plan.spec)return true
  const controls=[plan.mechanics,plan.screens].filter(Boolean).join('\n')
  const rules=[controls,plan.idea,plan.pitch,plan.title].filter(Boolean).join('\n')
  if(/(?:조이스틱|이동\s*패드)(?:\s*[·,/및]\s*(?:공격|스킬|액션|이동)(?:존|\s*버튼|\s*영역)?)*\s*[은는을를이가]?\s*[:：]?\s*(?:없|제외|미사용|제거|사용\s*(?:안|않|하지\s*않)|필요\s*없|빼|대신|말고|불필요|금지|[x×](?!\w))/iu.test(rules))return true
  if(/\b(?:no|without|disable|remove|instead of)[ -]+(?:(?:a|the) )?(?:virtual )?(?:joystick|stick)\b|ジョイスティックなし|无摇杆|sin joystick|без джойстика/iu.test(rules))return true
  // Discrete turns and pieces can move or attack without a controllable avatar.
  if(/주사위|다이스|할리갈리|턴\s*제|덱\s*빌딩|카드\s*(?:게임|배틀|대전|대결|전투)|체스|오목|바둑|장기판|보드\s*게임|비주얼\s*노벨/iu.test(rules)||
    /\b(?:dice|yahtzee|tcg|ccg|deck[ -]?build(?:er|ing)|card (?:game|battler|battle|duel)|turn[ -]?based|chess|board game|visual novel)\b/iu.test(rules)||
    /サイコロ|さいころ|ダイス|ターン制|カードゲーム|チェス|囲碁|骰子|回合制|卡牌游戏|棋盘|象棋|\bdados?\b|por turnos|juego de cartas|ajedrez|игральн\p{L}* кост|кубик|пошагов|карточн\p{L}* игр|шахмат/iu.test(rules))return true
  if(/(?:자동|강제)\s*이동|이동(?:은|이)?\s*(?:자동|없|불가|하지\s*않)|제자리|고정된?\s*위치|\b(?:stationary|stand still|in place|auto(?:matic)?[ -]?(?:move(?:ment)?|walk|run)|moves? automatically|no (?:direct )?movement|without moving)\b|自動移動|自动移动|movimiento automático|автоматическ\p{L}* движ/iu.test(controls))return true
  if(/(?:탭|터치|클릭|누르면)(?:[^.!?\n]{0,22}(?:지점|위치|곳|칸|대상)|하여|해서|해|하[면고]|만)?(?:으?로)?\s*이동|\b(?:tap|click|point)(?: on (?:a |the )?\w+)?[ -]to[ -](?:move|walk)\b|タップで移動|点击移动/iu.test(controls))return true
  return false
}

// Require positive movement instructions in the actual controls. A genre,
// title or generic joystick diagram alone cannot opt a game into the HUD.
export function requestsActionHud(plan){
  if(excludesActionHud(plan))return false
  const controls=[plan.mechanics,plan.screens].filter(Boolean).join('\n')
  if(!/공격|스킬|격투|전투|보스전|(?:마법|투사체|화살)(?:을|를)?\s*(?:쏘|발사)|\b(?:attack\w*|skills?|strike|combat|shoot\w*|cast spells?)\b|攻撃|スキル|攻击|技能|atac|ataque|habilidad|атак|умени/iu.test(controls))return false

  // Ignore camera pans, inventory drags and menu navigation, including when
  // the same plan also describes real movement on a separate play screen.
  const player=controls.replace(/(?:화면|시점|카메라|맵|지도|메뉴|카드|기물|말|커서|아이템|타일|블록|농기계)(?:을|를|의)?\s*(?:직접\s*)?(?:이동|움직|드래그)|\b(?:move|drag|pan) (?:the |a |your )?(?:cards?|pieces?|board|map|camera|screen|cursor|tiles?|items?)\b/giu,' ')
  if(/(?:직접|자유롭게|연속으로|실시간으로)\s*(?:이동|움직|조종)|(?:자유|연속|8방향)\s*이동|이동하면서|이동하며|이동키|\b(?:free movement|continuous movement|direct(?:ly)? move|(?:move|steer|control) (?:your|the) (?:player|hero|character|avatar))\b|自由に移動|自由移动|movimiento libre|свободное движение/iu.test(player))return true
  if(/(?:wasd|방향키)(?:으로|로)?\s*(?:이동|움직)|\b(?:wasd|arrow keys) (?:to )?(?:move|movement|steer)\b|\b(?:move|steer) (?:with|using) (?:the )?(?:wasd|arrow keys)\b/iu.test(player))return true
  if(/(?:조이스틱|이동\s*패드)(?:으로|로)?\s*(?:이동|조향|조종|움직)|\b(?:move|steer) (?:with |using )(?:the |a )?(?:virtual )?(?:joystick|stick)|(?:joystick|virtual stick) movement\b|(?:ジョイスティック|仮想スティック)で移動|摇杆移动|mover con (?:la )?palanca|джойстик для движения/iu.test(player))return true
  // Generic "move and attack" text can describe a puzzle piece. A hybrid
  // game with actual avatar controls can still qualify via the checks above.
  if(/방치형|농장|농사|퍼즐|パズル|拼图|益智|головолом|\b(?:idle|farm(?:ing)?|puzzles?|rompecabezas)\b/iu.test([plan.pitch,plan.idea,controls].join('\n')))return false
  return /이동(?:하고|과|하며|하면서|·|,)\s*(?:공격|스킬|전투)|\bmove and (?:attack|fight)\b/iu.test(player)
}

// A rendering request is explicit. A 2D HUD or a sprite in a 3D world is
// not a request to convert the world to 2D.
export function requestedMode(text){
  if(typeof text!=='string')return null
  const s=text.normalize('NFKC').toLowerCase()
  let two=false
  for(const match of s.matchAll(/(?<![a-z0-9])(?:2[.,]5\s*d|[23]\s*d|[23]\s*(?:차원|次元|维|維))(?![a-z0-9])/gu)){
    const before=s.slice(Math.max(0,match.index-20),match.index)
    const after=s.slice(match.index+match[0].length,match.index+match[0].length+24)
    if(/(?:\b(?:no|not|without|avoid|instead of|rather than|sin)|не)\s*$/.test(before)||
      /^\s*(?:(?:가|은|는|이|도|을|를|로)?\s*(?:아니|아닌|말고|제외|금지|빼고|대신)|(?:ui|hud)\b|じゃなく|ではなく)/i.test(after))continue
    if(!/^2\s*(?:d|차원|次元|维|維)/.test(match[0]))return '3d'
    two=true
  }
  return two?'2d':null
}

// Only an explicit art style opts in. A resolution in pixels or a 3D scene
// that happens to use pixel textures must keep its existing rendering path.
export function requestedPixelArt(text){
  if(typeof text!=='string'||requestedMode(text)==='3d')return false
  const s=text.normalize('NFKC').toLowerCase()
  if(/\bvoxel(?:s)?\b|복셀|ボクセル|体素|воксел/u.test(s))return false
  const style=/\bpixel[-\s]?(?:art|graphics|sprites?|game|platformer|rpg)\b|\bdot[-\s]?art\b|픽셀(?:\s*(?:아트|풍|그래픽|스프라이트|게임|rpg))?|도트(?:\s*(?:아트|풍|그래픽|게임))?|ドット絵|ピクセルアート|像素(?:画|風|风|游戏)|\barte\s+p[ií]xel\b|пиксельн[а-я]*\s+(?:график|игр|стил)/gu
  for(const match of s.matchAll(style)){
    const before=s.slice(Math.max(0,match.index-24),match.index)
    const after=s.slice(match.index+match[0].length,match.index+match[0].length+20)
    if(/(?:\b(?:no|non|not|without|avoid|instead of|rather than|sin)|не)[\s-]*$|\d\s*$/u.test(before)&&
       !/(?:8|16|32)[- ]?bit\s*$/u.test(before))continue
    if(/^\s*(?:(?:가|은|는|이|도|을|를|로)?\s*(?:아니|아닌|말고|제외|금지|빼고|대신)|(?:ui|hud)\b|じゃなく|ではなく)/iu.test(after))continue
    return true
  }
  return false
}

const atlasKeys=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&
  Object.keys(v).length===keys.length&&keys.every(key=>Object.hasOwn(v,key))
const bounded=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
export function validPixelAtlas(atlas,width,height){
  if(!atlasKeys(atlas,['version','frameWidth','frameHeight','pivotX','pivotY','clips'])||atlas.version!==1||
    !bounded(width,1,1920)||!bounded(height,1,1920)||width*height>1920*1080)return false
  const {frameWidth:w,frameHeight:h,pivotX,pivotY,clips}=atlas
  if(!bounded(w,1,width)||!bounded(h,1,height)||width%w||height%h||
    !bounded(pivotX,0,w)||!bounded(pivotY,0,h)||!Array.isArray(clips)||!bounded(clips.length,1,32))return false
  const cells=width/w*(height/h),names=new Set(),used=new Set()
  for(const clip of clips){
    if(!atlasKeys(clip,['name','start','count','fps','loop']))return false
    const {name,start,count,fps,loop}=clip
    if(typeof name!=='string'||!/^[a-z][a-z0-9_]{0,31}$/.test(name)||names.has(name)||
      /^(?:constructor|prototype)$|(?:9bx_|hf_)[a-z0-9_]{16,}/.test(name)||
      !bounded(start,0,cells-1)||!bounded(count,1,256)||start+count>cells||
      !bounded(fps,1,60)||typeof loop!=='boolean')return false
    names.add(name)
    for(let i=start;i<start+count;i++){
      if(used.has(i))return false
      used.add(i)
    }
  }
  return true
}
// This is a portable structural lint, not a proof of safe or playable code.
// Ignore ordinary comments and literals. Never load or execute a submission.
export function evidence(code){
  return code.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60/g,' ')
}

// Placement hints only. The host confirms actual breaks and reward requests.
export function rewardSignals(code){
  if(typeof code!=='string')return {manual:false,finishes:false,live:false}
  const src=evidence(code)
  return {
    manual:/\bstore\s*\??\.\s*reward\s*(?:\?\.\s*)?\(/.test(src),
    finishes:/\bfinish\s*\(/.test(src),
    live:code.slice(0,512).split(/\r?\n/,5).some(line=>line.trim()===gameStandard.channel.directive)
  }
}

function inputEvidence(src){
  const names=new Set(['input']),used=new Set(),sticks=new Set()
  for(const m of src.matchAll(/\(\s*\w+\s*,\s*(\w+)\s*\)\s*(?:=>|\{)/g))names.add(m[1])
  let axis=false
  for(const m of src.matchAll(/\b(\w+)\s*\??\.\s*(x|y|down|pressed|released|keys|stick|attack(?:Pressed)?|skill(?:Pressed)?)\b(\s*\??\.\s*[xy]\b)?/g)){
    if(!names.has(m[1]))continue
    used.add(m[2])
    if(m[2]==='stick'&&m[3])axis=true
  }
  // Recognize local aliases and destructured axes without running any code.
  if(used.has('stick')&&!axis){
    for(const m of src.matchAll(/\b(\w+)\s*=\s*(\w+)\s*\??\.\s*stick\b/g))if(names.has(m[2]))sticks.add(m[1])
    for(const m of src.matchAll(/\b(\w+)\s*\??\.\s*[xy]\b/g))if(sticks.has(m[1]))axis=true
    for(const m of src.matchAll(/\{[^{}]{0,96}\b[xy]\b[^{}]{0,96}\}\s*=\s*(\w+)\s*\??\.\s*stick\b/g))if(names.has(m[1]))axis=true
  }
  return {used,axis}
}

// An attack key may double as a menu shortcut. Only moving axes need a stick.
export function usesActionInputs(source){
  return inputEvidence(evidence(source)).axis
}

export function standardChecks(code,{mode,action,lighting=false,requireActionState=false}={}){
  const header=code.split(/\r?\n/,4).map(s=>s.trim())
  const checks=[]
  const check=(id,passed)=>checks.push({id,passed:!!passed})
  const hd=header[0]===gameStandard.display.directive&&!header.slice(1).some(line=>/^\/\/\s*@size\b/.test(line))
  check('adaptive_hd',hd)
  if(!hd)return checks
  const three=header[1]==='// @three',two=header[1]==='// @2d'
  const controls=header[2]===gameStandard.controls.action
  const src=evidence(code)
  check('render_mode',(three||two)&&(!mode||mode===(three?'3d':'2d'))&&
    !header.slice(2).some(s=>/^\/\/\s*@(2d|three)$/.test(s)))
  check('frame',/\breturn\b/.test(src)&&/\bfunction\b|=>/.test(src))
  check('viewport',(/\bW\b/.test(src)&&/\bH\b/.test(src))||
    (/\.\s*width\b/.test(src)&&/\.\s*height\b/.test(src)))
  const scene=/\bTHREE\b/.test(src)&&/\bWebGLRenderer\b/.test(src)&&/\bScene\b/.test(src)&&
    /\b(?:Perspective|Orthographic)Camera\b/.test(src)&&
    /\b(?:InstancedMesh|SkinnedMesh|Mesh|Points|models|terrain|voxelRig(?=\s*\())\b/.test(src)&&
    /\.\s*render\s*\(/.test(src)
  // Terrain supplies its own Three.js renderer, scene, geometry and camera.
  const terrain=/\bterrain\s*\.\s*(?:draw|render)\s*\(/.test(src)
  check('renderer',three?scene||terrain:two&&(/\bctx\b/.test(src)&&
    /\.\s*(?:fillRect|strokeRect|stroke|fill|drawImage|putImageData|fillText|strokeText)\s*\(/.test(src)||
    /\bdrawSprite\s*\(/.test(src)))
  if(lighting&&three)check('lighting',/\b(?:Hemisphere|Directional|Point|Spot|Ambient|RectArea)Light\s*\(/.test(src))
  const {used,axis}=inputEvidence(src)
  check('controls',used.size>0)
  const declared=header.includes(gameStandard.controls.action)
  if(action===false&&(declared||used.has('stick')))check('action_inputs',false)
  else if(action||declared||requireActionState&&used.has('stick')){
    check('action_inputs',controls&&(action||requireActionState?axis:used.has('stick'))&&
      (used.has('attack')||used.has('attackPressed'))&&(used.has('skill')||used.has('skillPressed')))
    if(requireActionState&&controls)check('action_state',/[,{]\s*actionHud\s*[:,}]|\.\s*actionHud\s*=(?!=)/.test(src))
  }
  return checks
}
