# Jatpop reference

Consult the heading you need. The platform rails in SKILL.md apply to every section, and everything else here is guidance to adapt. The installed scripts and this file live together. New games are built and checked on the creator’s PC and packaged with `finish`. The last section applies only when the creator explicitly asks to maintain an existing connected project.

## Host services: online, ads, purchases and saves

- Default to client-only gameplay. Genre, real-time combat, duels, AI opponents, lobbies and shared-device play do not imply online play. Add online features only on explicit creator request. Let a supported host connect matchmaking, rooms or chat after player opt-in. Keep account saves, ads and purchases independent.
- For an online request, recommend asynchronous play first unless simultaneous play was explicitly requested. Offer a concrete loop in the creator's language, such as sharing a course code and comparing scores manually at different times, or racing a locally recorded ghost. Explain solo play and retry. If timing is unclear, ask whether players need to see each other move. Never promise unavailable rankings, shared saves, replay uploads or combat servers. Read `standard.online` for current plan and ad rules.
- Invite-only score matches require a simultaneous start. Support solo scoring and finish with the individual score. The host alternates teams by join order and compares team totals. No shared positions or channel directive are needed. Only the platform host can offer an ad for room creation or a supported quota extension. Never open ads from game code or grant resources upon a client ad event.
- For explicitly requested live shared movement on Jatpop, add `// @channel small` in the first five lines after the graphics and input directives. Use the optional `input.party` snapshot described by game-standard.mjs. Render each player once, interpolate positions, distinguish the local player and handle join or departure. Support solo play when absent. The real-time subscription covers one reviewed title at a time, one channel, up to 20 players and 250 full-capacity hours per month. Score rooms are separate from this title. The host handles entry and inputs and reconstructs full snapshots from WebSocket changes or HTTP fallback. Never open sockets, add shards or treat player actions as verified rewards.
- Get creator consent for `game.ads=true` before submitting a new game for review. On Free, Single and exhausted plans, the platform requires reward buttons at the lobby, safe breaks and each result. Leave room for the host UI in both orientations. Never hide the required buttons or add a second ad SDK. Multi and Small default to ads off within allowance. Creators can enable and configure those placements. Paid promotion campaigns remain exempt.
- During planning, mark any existing reward buttons and leave clear space for missing placements in both layouts. After creator consent, Jatpop automatically places missing offers at appropriate lobby, pause or result screens. Respect eligible paid opt-outs. Never duplicate an authored button or insert a third-party ad SDK. Client ad events cannot grant server access or establish revenue.
- Call `finish(score, won)` exactly once at a final clear or result. Keep Play, Replay and Exit usable without watching. A pause may show an offer. During long solo sessions the host looks for three idle seconds without combat every 180 seconds. Report `inCombat` during threats and recovery in solo games too. Respect 90 seconds of quiet after viewing under the required policy. Never start playback without a fresh player press. Newly confirmed ad revenue under the current agreement goes 40% to the creator, 20% to marketing, 20% to maintenance and 20% to 9BIX. House videos earn no ad revenue.
- For an approved external website with `data-jatpop-results`, call `Jatpop.lobby(id)` before play, `Jatpop.startRound(id)` when controls become active, `Jatpop.pause(id)` at a safe break, `Jatpop.resume(id)` before restoring controls, `Jatpop.clear(id)` or `Jatpop.result(id)` at the outcome and `Jatpop.cancelRound(id)` on exit. Use a fresh ID per run. Required placements take precedence over local tag settings. Match the round and placement on `jatpop:reward` and deduplicate by attempt. Restrict client rewards to local game bonuses. Keep account data and scores private.
- Keep quota, plan and billing messages out of the game. For live games, return `inCombat` as a boolean in the first 24 frame status fields. Keep it true during incoming threats, automatic combat and recovery. Return false at safe breaks. After three idle seconds the host announces a live extension ad and shows it three seconds later. The player may leave instead, and activity before the notice restarts the wait. Leave ads and save confirmation to the host.
- No publishing, billing, secret collection, independent ad scripts or calls to additional AI services. A successful check is not publication approval.
- For commercial distribution under Jatpop terms, direct the owner to register the approved title and exact site in Studio. Place the official SDK button in the **host page** only after approval. Use a public site key only. Never generate a key, upload a token, change the SDK, auto-play an ad, or simulate a financial receipt. For paid brand campaigns use the supplied Jatpop promo link or iframe, with no ad script.
- Sell paid items and any premium currency only as approved Pop items through input.store.purchase(id). Never invent a second paid currency or show real-money prices; currencies earned in play can stay. The platform shows each player's Pop balance.
- Request a 9BIX bonus or approved Pop item on a deliberate tap using input.store.reward("bonus"), input.store.purchase(id), input.store.restore(id) or input.store.use(id). Wait for input.store.result with the matching action and id. A consumable purchase adds stock. Apply the effect only on successful use. Cancelling or disabling commerce must leave a playable route.
- For persistent progress in an approved published Studio original, the optional host `input.save` requires a subscribed developer and signed-in player. When `available`, validate and restore `data` once (null means new). When `writable`, call `checkpoint(data)` only after meaningful changes with a JSON object up to 16 KiB. Check `status`. Keep play possible without saving. Exclude credentials, personal data, Pop and verified rewards.

## Fullscreen orientation

Quick and creator games use the same Jatpop opening splash and player top bar across preview, review and release. The host handles loading, title, sound, vibration, pause, settings, orientation, fullscreen and exit. Share and favorite are public-only host actions. Start with the actual scene, without a second loading screen, an artificial delay or duplicate system controls. Keep game rules such as a race countdown. Do not subtract the toolbar and safe area again. Use the host HUD for stats. Check first entry, long titles and the 320px mobile layout.

Choose the preferred direction from play and the user's request. For a landscape-first game such as a side-scrolling RPG, place `// JATPOP landscape` on its own line after the header directives within the first six lines. Preserve it on edits. In Studio the host requests landscape on fullscreen entry. Verify an animated phone-turn cue if the viewport stays portrait after a denied, pending or missing lock. Check reduced motion, manual portrait override, rotation and exit without losing the round. The host draws that cue, so the game adds none.

For continuous car racing use `standard.controls.drivingGuide`. Prefer landscape. The host supplies independent steering, brake, boost and handbrake controls only while `driveHud` is true. Do not substitute the combat HUD. Test steering and braking together, drift recovery, boost depletion, rotation and the garage in both orientations. Preserve explicitly requested alternative controls.

## Studio web interface

Follow `standard.interface.webFlow` within the one-shell and host-component rails of SKILL.md. To tint host actions and readouts, optionally put `// JATPOP theme #RRGGBB` on its own line within the first six lines, replacing the value with your chosen accent. The host manages contrast. Existing ocean, sunset and forest themes remain available. Use the trusted host HTML components for the entire screen flow. Keep the canvas for the scene, interactive pieces, world marks and effects. Supply plain text and state only. Never inject markup, styles, scripts, URLs or DOM access. Leave existing saved games intact when updating another feature.

- For every tick with a panel visible, call `input.ui.menu(hint, labels, disabled = [], title = input.gameTitle, kind = "menu", selected)` once. Up to six short localized strings keep the button grid. For items, prices, counts or longer lists pass rows such as `{label:"Potion", detail:"Restores 30 HP", value:"x3", icon:"potion"}`; rows or more than six entries use the host scrolling list (up to 24) and `selected` highlights the current row. Kinds are `lobby`, `menu`, `shop`, `inventory`, `dialog`, `result` and `sheet` (a bottom sheet above the tabs). Use stable ordering and offer Back. Return `menuOpen:true`, `actionHud:false`, `driveHud:false` while open. Suspend gameplay behind it.
- For a lobby with two or three implemented modes, call `input.ui.menu(hint, [start, ...modes], [], title, "lobby", selected)` with a selected index from 1 to the mode count. Positive choices only switch modes. Choice 0 starts the selected mode. Never offer unsupported online play.
- A choice is `-1` until activation. Apply a returned index ≥ 0 once, then update the current screen. Keep the panel active on each tick until it closes. Never repeat button hit testing in the game. A choice alone cannot authorize payments, rewards or external actions.
- For multi-section lobbies call `input.ui.tabs(labels, selected)` each tick with 2–5 strings or `{label, icon, value}` (value is a short badge). It returns `-1` or one tapped index; digits 1–5 (no panel open), `[` `]` and Page Up/Down also switch. Show the section with `input.ui.menu(hint, rows, disabled, title, "sheet")`. Stop sending tabs in combat.
- For a dialog with options call `input.ui.panel({title, hint, icon, kind, close, groups, actions, field})` instead of `menu`: up to three segmented `groups` `{label, options, selected, disabled, note}`, up to four `actions` `{label, value, icon, disabled}` (the first enabled one is the primary call to action), one numeric `field` `{label, digits, action}` and `close:true` for the host close button and Escape. It returns `null` or one event: `{group, index}`, `{action}`, `{field}` or `{close:true}`. Keep selections in game state and send them each tick.
- Register rules or controls with `input.ui.help(title, text)` each tick. The host shows its help button and pauses while the player reads. Never draw a separate rules screen.
- During play call `input.ui.hud(items)` each tick with 1–6 entries for game stats: short strings, gauges `{label, value, max, tone}` or figures `{label, value}`. Tones are `health`, `danger`, `energy`, `gold` and `accent`. The HUD stays visible while a menu, sheet or panel is open. Menus, tabs, sheets, panels and the HUD float over the canvas, so the playfield never moves or resizes when they change; `playtest.mjs` reports a layout shift otherwise. Keep the host top bar, driving and combat controls separate. Do not redraw them. Use `finish(score,won)` once for the actual end and let the host offer replay.
- Check real HTML button activation, keyboard operation, disabled items, index zero, return paths, rotation and no duplicate actions. Test in both layouts. Inspect the first playable moment after closing each panel. Recheck in a compact preview such as 299×168 CSS px and its portrait counterpart, then fullscreen. Shorten labels, page secondary choices and keep the primary action reachable without shrinking touch targets. Reflow at the actual display size.

## Art and modeling

For 3D and 2.5D, imagine the most beautiful, exhilarating moment in this world. You direct silhouettes, materials, color, staging and animation within the brief. Make light, weight and motion feel as close to real life as the chosen style allows, from idle to impact. Aim for photorealism in physical response even in stylized art. Preserve the creator’s style, legible play, performance and reduced motion. Examples illustrate decisions and leave the visual design open. Keep automatic shake and zoom off by default.

Use `standard.art.motion` and `standard.art.rig`. Choose the parts that express each action. For a car, spin wheels with travel, steer around the hubs and let the body settle after braking. For a walking actor, plant the supporting foot while the hips carry the weight. Compare poses at rest, contact, release and interruption. Check the result in the gameplay camera during the motion pass.

For complex assemblies aim for CAD-level precision. Adapt these checks to the object. Choose how to express it locally, for example measured model geometry, tables or parametric code. Use one origin, XYZ axes, units and scale. Define the envelope, part IDs, dimensions, material boundaries, thickness, assembly order, attachment points, clearances, tolerances, pivots, axes, limits and collision bounds where relevant. Inspect front, back, left, right, top and bottom orthographic views at the same scale. Check sections and joints at detail scale. Identify inferred values. Verify grounding, movement and recognizability in the gameplay camera. No separate image files are needed.

### Mechanical transformations

Use these checks when the creator asks for a deployable or mechanically transforming object. Choose a mechanism that fits the requested design. A die robot, for example, begins as a completely closed die with six pipped faces and the whole folded robot inside. The panels retain their identities as they unfold into the deployed assembly.

1. Map every moving part from the closed state to its deployed role. Assign stable IDs, parent links, local volumes, origin, pivot, axis, allowed angle or travel, both endpoint transforms and clearance. Check internal volume and shell closure. Verify that all parts fit together.
2. Sequence releases, clearance moves, rotations or slides, and locks. Check swept volumes between poses, including neighboring moving parts. Build the hierarchy once in Three.js. Set local rotations and offsets from a shared phase clock, update world matrices and collision bounds together and keep dimensions constant. Keep every part present, because swapping, hiding or shrinking parts breaks the mechanical illusion.
3. Save local closed and deployed snapshots and a per-part checklist covering fit, assembly, interference, timing, pause, resume and reverse motion when supported. Inspect intermediate poses, seams, face markings, support contacts and the actual meshes in play. Keep this evidence local.
4. Optionally run `node scripts/mechanism.mjs design.json` offline for rigid box approximations. Check flagged overlaps in the model. Sampling cannot certify continuous clearance or artistic quality. Never submit this file as a Studio field.

For the optional local check, use `unit` (e.g. `mm`), `envelope` with world `center` and full `size`, `parts` and `frames`. Use right-handed XYZ triples. Give each part a unique lowercase `id`, `parent` ID (null for the one fixed root), parent-relative `pivot`, pivot-relative `center` and full `size`. Moving parts add `joint` with `type` (`hinge` in degrees or `slide` in model units), `axis` and `range` [min,max]. Each frame has increasing `t` from 0 to 1 and `pose` mapping every moving ID to its value. Start all joints at zero. For a closed box add `closedShell:true` at the top level and mark the enclosed parts `internal:true`. The unpacked kit README includes a working example.

## Layout, controls and combat sound

Apply these controls only to active continuous movement with combat. For touch action games the bottom-left movement zone is 34% wide by 43% high in landscape and 50% by 32% in portrait, within the usable field. First contact anywhere in it is the new neutral origin. Capture one pointer, apply a dead zone and clamp the drag vector. Release on lift, cancellation, lost capture, blur, pause, rotation and mode changes. Other thumbs may attack without moving the center. In Studio let the host supply this control. Test a down far from the resting circle, drag outside the zone, then lift and touch a different origin. Keep the zone inactive in keyboard mode.

Mobile fullscreen on web and in apps must protect all four edges. Let scenery bleed, keep status, buttons, tabs and dialogs clear of cutouts and gesture bars. Apply insets once at the outer host. Use the remaining game bounds for drawing and hit testing. Verify entry, exit, both landscape rotations and return to portrait with a dialog open.

Use `standard.interface` when planning, checking both layouts, drawing controls and testing. Keep the decisions inside the existing stage fields.

- Use `standard.interface.typography`. The host renders screen labels and buttons at display resolution. For lettering attached to world objects only, apply CSS-to-logical sizing once and use `ctx.fillText` at rounded origins. Include NinebixJua in the font stack for Korean glyphs. Keep any pixelated or reduced-resolution scene separate from lettering. Measure and wrap labels instead of squeezing them to fit. Check long Korean labels and changing counters at actual desktop and phone sizes after resize and rotation. In the private preview report, `performance.surface.scale` above 1 indicates upscaling. Inspect text at that size. A missing reading is inconclusive.
- Map every menu, button, popup, list row and footer to the same safe-area grid. A useful starting grid is 8 CSS px spacing with 4 px fine adjustments and 4 or 12 responsive columns. Align headings, rows and actions to shared edges. Keep mobile targets at least 48×48 CSS px with 8 px clear gaps. Use the same geometry for drawing, focus and hit areas.
- Check the four host profiles, desktop web, desktop app, mobile web and mobile app. Check both orientations for each. Read `input.device` (`desktop` or `mobile`), `input.surface` (`web` or `app`) and `input.controlMode` (`keyboard` or `touch`). Width sets grid density only. Keep keyboard and mouse on narrow desktops and touch on landscape phones by default. Respect a hybrid user's explicit mode change in pause. Preserve legacy host controls if flags are absent. Never infer native privileges from the app flag. Identify profile simulations separately from installed app tests.
- For an RPG lobby use `input.ui.tabs` for one row of primary tabs above the bottom safe inset and open the selected detail as a `sheet` just above the tabs. The host supports mouse, touch and hotkeys in visible tab order. An optional side panel may show secondary information only. Never duplicate the primary menu. Close the sheet in combat. For continuous direct combat in touch mode replace tabs with the floating stick and action buttons. Keep the keyboard playfield free of fixed direction labels. Disable hidden inputs. Preserve selection and scroll. Align modal edges to grid lines. Pin title and actions, scroll long content, block background input and restore focus to the opener on close.
- Make each control easy to recognize at its displayed size. Use 24 px as an icon reference. Match the game’s style. Give each action a short label or accessible name and show its pressed, selected, disabled and focused states without relying on color alone. Show accepted and rejected input immediately, ease menu changes over 160–220 ms and skip movement with reduced motion.
- On Studio `input.resized`, reflow even when logical dimensions have not changed. For scene targets only, multiply CSS rectangles by `W / input.cssWidth` horizontally and `H / input.cssHeight` vertically. Keep panel bounds under host control. Pointers are already logical. When older hosts lack display dimensions, use conservative per-orientation sizes and measure the rendered targets.
- Plan separate confirmed combat events. In Studio use `sound.hit('hit',x,y)` once on a successful strike and `sound.hit('damage',x,y)` once when the player takes damage. The first cue is sharp, the second low and falling. Use `miss` for a miss. Do not trigger a hit on button press, repeat it on sustained contact or stack tones on the same event. The host selects one contact per paint, handles mute and limits sound to a 45 ms interval. Show impact and health changes even when silent.
- Inspect both orientations with a grid and target overlay, then without it. Measure target sizes and gaps, reflow at 767/768 CSS px and check long labels, focus return, rapid input and rotation. Listen for distinct hit, damage and miss cues during bursts, mute and resume. Distinguish emitted signals from audible playback. Record unverified cases.

## Monster motion and sound

Apply this only to games with monsters and only to actions they use. Map every creature's actions to articulated motion, frame or event markers, sound cues, silent visuals and interruption rules. Include the mapping in planning, the asset list and playback checks.

- Give each creature its own movement rhythm. Match the footfall, wingbeat or compression to its anatomy. Show crouch, takeoff, airborne pose and actual landing on leaps. Stop ground steps in the air. Telegraph attacks, show commitment, resolve contact or miss and recover. React to hurt and interrupt pending actions on defeat.
- Studio provides `sound.monster(kind, strength)` for `step`, `leap`, `land`, `windup`, `attack`, `hurt` and `defeat`. Strength runs from 0 silent to 1 near (default). Use short `sound(hz,seconds)` notes only for separate markers such as crouch, air movement and recovery. Avoid duplicate tones. Use `sound.hit('damage',x,y)` only on confirmed player damage. Draw the corresponding cues yourself.
- Trigger once per actor, action instance, cycle and marker crossed. Cull remote repetitive sounds and cap crowd playback. Prioritize nearby warnings and player damage. Studio selects one monster cue per paint. Check solo and crowd scenes, missed and cancelled attacks, hurt, defeat and resume. Compare animation markers and cue requests to actual playback and hit timing. Preserve visible states under mute and reduced motion.

## Pixel art and voxel art only on request

Apply this section only when the creator explicitly asks for pixel art or voxel art in their own words. Pixel requests include pixel art, dot art, 16-bit sprites, 픽셀, 도트, ドット絵 and 像素. Voxel requests include voxel, 복셀, ボクセル and 体素. A screen resolution in pixels, chiptune sound, a retro mood, a blocky interface, a declined look such as “도트 말고” and pixel textures on a 3D scene do not count. Never pick either look yourself.

Record the request with `// JATPOP pixel` or `// JATPOP voxel` on its own line within the first eight lines of game.js. `preflight` and `finish` then enforce the matching rules. Games without the line receive no pixel or voxel checks. Declare at most one look and remove the line if the creator drops it. `guide pixel` and `guide voxel` summarize the same rules.

### Pixel art

- Use `// @2d`. If the creator also asks for a 3D scene, keep `// @three` and draw the sprites with `drawSprite` after rendering the scene.
- Draw at the final grid with a deliberate palette. Keep the frame size, ground line and pivot the same across poses. To clean up one image run `uv run --script scripts/pixel-art.py image source.png scene.png --width 320 --height 180`.
- Build one atlas per subject from a source manifest such as

```json
{"frameWidth":64,"frameHeight":64,"pivotX":32,"pivotY":58,"colors":32,
 "clips":[{"name":"idle","fps":6,"loop":true,"frames":["frames/a.png","frames/b.png"]},
          {"name":"jump","fps":10,"loop":false,"frames":["frames/c.png","frames/d.png"]}]}
```

  `uv run --script scripts/pixel-art.py atlas hero.source.json hero.png` writes hero.png and hero.json. Attach that JSON object to the PNG row in project.json:

```json
{"id":"hero","name":"Hero","file":"hero.png",
 "atlas":{"version":1,"frameWidth":64,"frameHeight":64,"pivotX":32,"pivotY":58,
          "clips":[{"name":"idle","start":0,"count":2,"fps":6,"loop":true},
                   {"name":"jump","start":2,"count":2,"fps":10,"loop":false}]}}
```

- Draw with `drawSprite(id, clip, elapsedSeconds, x, y, scale, flipX)`. It places the frame's pivot at x, y with smoothing off. The scale must be a whole number of at least 1. Any other value draws nothing and returns false. Choose one scale per scene, for example `Math.max(1, Math.floor(Math.min(W / 320, H / 180)))`, and place subjects on whole art pixels. Set `ctx.imageSmoothingEnabled = false` before drawing other pixel images yourself.
- Keep scores, labels and menus in host components at full resolution. Check loops, final frames, flips and both layouts at phone and desktop size.

### Voxel art

- Use `// @three`. The shared player supplies `voxelRig` to any game that calls it. Build every voxel character, prop and terrain chunk with it. Never write your own voxel mesher, BoxGeometry cubes, per-cube meshes or instanced cube fields, and never copy player code. Use `THREE.Box3Helper` for an outline or block cursor and `THREE.Points` or small rigs for debris.
- Paint form, up to 128 cells per side, 262,144 cells per grid and 12 parts:

```js
const hero = voxelRig({size: [24, 32, 16], unit: 0.1, parts: ['body', 'head', 'armL', 'armR', 'legL', 'legR'],
  paint: (joint, dot, box, oval, line) => {
    joint('body', 12, 9, 8); box('body', '#3d6fb6', 8, 9, 5, 15, 18, 10)
    joint('head', 12, 19, 8); oval('head', '#f2c9a0', 12, 24, 8, 5, 5, 4)
    dot('head', '#202020', 10, 25, 11); dot('head', '#202020', 14, 25, 11)
    joint('armL', 7, 17, 8); line('armL', '#3d6fb6', 6, 17, 8, 5, 10, 8, 1)
    joint('armR', 17, 17, 8); line('armR', '#3d6fb6', 18, 17, 8, 19, 10, 8, 1)
    joint('legL', 10, 8, 8); box('legL', '#2b2b38', 9, 0, 6, 11, 8, 9)
    joint('legR', 14, 8, 8); box('legR', '#2b2b38', 13, 0, 6, 15, 8, 9)
  }})
```

  `joint(part, x, y, z)` sets each part's pivot once. `dot` sets one voxel, `box` fills inclusive corners, `oval(part, color, cx, cy, cz, rx, ry, rz)` fills an ellipsoid and `line(part, color, x0, y0, z0, x1, y1, z1, r)` fills a round capsule. Colors are `#rrggbb`, or `.` to erase. Later strokes overwrite earlier ones. The first part is the root and the other parts attach to it.
- For deeper hierarchies use the compact form with up to 64 cells per side: `voxelRig({size, palette: {a: '#rrggbb'}, unit, parts: [{name, parent, pivot: [x, y, z], draw: stamp => stamp('a', x, y, z, sx, sy, sz)}]})`. `parent` names an earlier part, or `null` for the root. Palette keys are single letters or digits.
- The result is a `THREE.Group` with its origin at the bottom center of the grid, +Y up and one bone per part, named after the part. `unit` is the world size of one voxel. Face +Z for the front. Pose bones from a shared phase clock, for example `hero.getObjectByName('armL').rotation.x = swing`, or play your own AnimationClip. A rig allows about 50,000 faces. `hero.userData.voxels` reports voxels, exposed faces and triangles.
- Build each design once during setup and `clone()` repeats. Clones share geometry and own their bones. Split large worlds into chunk rigs. Rebuild only an edited chunk, never every frame, and dispose the replaced geometry and material.
- Light the matte vertex colors with real lights. Check silhouettes, planted feet and closed joints through the whole motion, and the busiest scene from the playing camera in both layouts.

## Rendering in the shared player

Every game draws into the player canvas through `ctx`. 2D games draw there directly or with `drawSprite`. A `// @three` game creates its renderer once on its own canvas and copies each finished frame into `ctx`:

```js
const renderer = new THREE.WebGLRenderer({canvas: new OffscreenCanvas(W, H), antialias: true})
// on each render tick
renderer.render(scene, camera)
ctx.drawImage(renderer.domElement, 0, 0, W, H)
```

The player canvas already holds the 2D context it presents, so `new THREE.WebGLRenderer({canvas})` fails during boot. On `input.resized` call `renderer.setSize(W, H, false)` and update the camera aspect. Draw when `input.render !== false` and keep simulation, input and host UI on every tick. `terrain` supplies its own renderer.

## Header lines

`game.js` starts with its header lines in this order. The host and the checks read them only in these positions.

1. `// @size adaptive-hd`
2. `// @three` or `// @2d`
3. `// @controls action`, only for direct movement with combat

Optional lines follow in this order: `// @models` for supplied GLB models within the first four lines, `// @channel small` for requested live shared movement within the first five, `// JATPOP landscape`, `// JATPOP theme #RRGGBB`, `// JATPOP driving` and, for a fully redrawn single-pass Three scene, `// JATPOP single-pass` within the first six, and `// JATPOP pixel` or `// JATPOP voxel` for a requested look within the first eight.

## Legacy connected projects only

Use this section only when the creator explicitly asks to maintain an existing connected project. It never applies to new or offline games, which follow SKILL.md and `finish`. Run none of these API commands for an offline game. The legacy JSON budget and progress messages apply only to that protocol. Keep personal materials off remote services.

### Connection

- On an authorized connection, run `node scripts/bridge.mjs skills` and inspect `capabilities.player` before targeting the player. `webFlow` exposes host menus and HUD, `renderTick` marks presentation ticks, `frameMs` reports completed display intervals, and `themeAccent` enables custom accents. The offline standard describes this kit. Treat missing flags as unavailable. On older hosts, preserve a compatible existing flow, draw when `input.render !== false`, skip missing timing samples and keep the default theme. Report any feature that needs a player upgrade before relying on it.
- For an authorized Studio connection, use the session's `NINEBIX_TOKEN` from the environment. If missing, direct the owner to the agent's secure environment settings once. Never ask for a token in chat, print it or use a dummy token. Setup or advice alone must not create a project.

### One request, one private Studio project

When the creator asks you to continue a connected Jatpop project, use the description already given in this conversation. Do not send the user back to Studio to enter it again, create a task, approve each stage or prompt you to continue. Work through the following steps in the same turn unless the user requested a checkpoint, cancelled, or an actual dependency blocks progress.

1. Run `node scripts/bridge.mjs standard`. Infer the language, mode and controls. Use the creator's game title when provided. Keep a working title editable when none was specified. In a private local file named `run.json`, write only metadata, for example `{"title":"River Garden","lang":"en","mode":"2d","actionHud":false}`. Supported languages are ko, en, ja, zh, es and ru. Use the supported mode that fits the game. A 2.5D camera over geometry uses 3d. Default `actionHud` to false. Set it true only for continuous player-controlled movement with attacks and skills. Describe that control explicitly in `mechanics`. Keep it false for rolling dice, selecting cards or board moves, turn-based choices, automatic movement, stationary attacks and menu shortcuts. Decide from the action, even if the playable hero is a die. A combat theme alone does not require a joystick. Keep the original request, transcript and private notes on the agent side.
2. Run `node scripts/bridge.mjs start run.json` once. Save the returned project, id and stage privately. Give the owner the link `https://game.9bix.com/studio/#project/PROJECT_ID` with the returned project ID. Continue immediately with the returned job. Studio may be closed. Never wait for a browser assignment.
3. New projects default to `localConcept:true`. The API saves plan → assets → game. Develop locally in whatever order best tests the idea. Keep intermediate art and concepts local. On resume omit localConcept and follow the original project's assignments. The legacy plan → concept → assets → game workflow applies only if a concept stage is assigned.
   For each assigned stage share meaningful progress when available, then run `node scripts/bridge.mjs complete JOB_ID artifact.json` with that stage’s ID. Check that the project still matches. Immediately use next.id and next.stage for the next stage. Keep the design and asset IDs in your workspace across steps. Never restart between stages. When next is null the saved game is ready for private QA. Report the Studio link and any tests still needed. Never claim a playthrough from a successful upload.
4. For a requested revision, include `"project":"PROJECT_ID"` in run.json. You may include `"stage":"assets"` or the earliest affected stage. Preserve the existing work and regenerate dependent stages. On an uncertain response, inspect `node scripts/bridge.mjs jobs PROJECT_ID` and the Studio project before resending. To resume an interrupted project use start with that same project. A completed game needs no further start unless a revision was requested. Avoid polling or creating duplicates.
5. For a pre-existing single-stage assignment only, use `node scripts/bridge.mjs jobs` and select just the requested job. A legacy acknowledgement with no next field ends that assignment. Keep other projects private.

#### Stage files

Each artifact is a single JSON object. Include exactly the stage, a short user-facing reply and the following fields. The combined artifact JSON, including code and asset metadata, has a 4 MiB transport budget. Measure UTF-8 bytes, preserve the intended game and flag transport problems before editing scope. Keep the game title within 80 characters, reply within 2,000, and description within 500. Write design sections to the depth the game needs. `node scripts/bridge.mjs check artifact.json` sends that stage to the account API. Only use it for authorized work after local verification.

- plan — title and a free-form pitch. Add the useful sections from mechanics, leveling, screens, flow, ads, idea, visualFlow, artDirection, assetPlan and qa. On older servers without capabilities.creation.guided, use the complete field set. Use this plan to drive both orientations and the full resource inventory.
- concept — only when the server assigns a concept job. Supply direction, palette (3–8 hex colors) and visuals (1–4 original studies).
- assets — `visuals` lists the finished runtime references the game needs. Use the same IDs in the game and any scene snapshots. There is no asset-count quota. Use `visuals:[]` when everything is generated at runtime. Never add filler or discard content to fit an example.
- game — title, description and code. Send only the executable Studio function body in `code`. There is no separate code character quota. The worker supplies the canvas, rendering context, dimensions, assets, sound and finish callback.

### Private Studio preview for connected jobs

The assigned external agent creates the game. Use only the Jatpop API for delivery. Check your reviewed local build offline first. Only the owner's signed-in Jatpop Studio workspace may receive the connected preview and final build. Do not start a preview server, publish a temporary page, share a file or tunnel URL, or embed a remote frame. A public release requires a separate review.

1. Share meaningful milestones with `node scripts/bridge.mjs progress JOB_ID progress.json`. These updates help the owner follow the work and are optional for new connected assignments. Coalesce continuous updates to once per 3–5 seconds. Send no fake percentages or idle heartbeats. Wait for an increasing `seq` acknowledgement before replacing the full snapshot. For localConcept projects keep `visuals` empty throughout progress. Never attach art, models, studies or diagrams to these snapshots.
2. Include `stage`, `fields`, `visuals` and `codeChars`. For `plan`, send a real decision such as `{"stage":"plan","fields":{"title":"River","pitch":"Draw a path through the reeds."},"visuals":[],"codeChars":0}`. On the assets job, describe a concrete production decision in text, e.g. `{"stage":"assets","fields":{"direction":"The boat turns around its stern."},"visuals":[],"codeChars":0}`. Then send `fields.reply` as assets are prepared. Keep text short and player-facing.
3. For `game` progress use measured code length. Optionally include both compositions when stable IDs can illustrate layout. Omit `scene` and `focusAsset` when no uploaded asset is needed. Studio renders a schematic from these positions only. Do not transmit actual art or rendered frames during work. Use known asset IDs from `jobs` only. Example with a previously assigned hero asset `{"stage":"game","fields":{"reply":"Placing the hero"},"codeChars":640,"visuals":[],"scene":{"wide":[{"id":"hero","x":0.4,"y":0.3,"w":0.2,"h":0.4}],"tall":[{"id":"hero","x":0.3,"y":0.4,"w":0.4,"h":0.2}]},"focusAsset":"hero"}`. Coordinates are normalized from the top left. Each optional schematic can show up to 32 layers per view, independent of the actual scene. Never send source, HTML, private reasoning, logs or URLs in progress.
4. For localConcept jobs, prepare the playable code and runtime files on the creator's device before completing assets. Check the asset list, IDs, pivots, both layouts and any PNG dimensions and atlas cells locally. Complete the local verification below before sending any runtime file. Keep game source and working files local. A helpful assets snapshot has a nonblank `fields.reply` reporting the checks, empty visuals and zero codeChars. Submit only final runtime resources once on assets completion, including PNGs and their animation metadata if used. Send the game body only on game completion. Play privately in Studio after completion.
5. When resuming a legacy project that actually assigns a concept stage, supply the requested concept and assets progress images for that workflow only. If a legacy host returns 422 progress_required, correct the assigned snapshot and retry with the same ID. Stop sending to that ID after completion. Respect cancellation, expiry and the limit of 30 snapshots per job per minute.

#### Refine according to the game

Iterate until real inspection supports the quality claimed. Choose the order, methods and number of passes to address observed issues. A visual polish pass and a motion pass are useful examples. Preserve the requested look, including voxel or pixel art. Keep working drafts and evidence local. Do not request paid services or publish.

1. Prepare the playable draft locally. On resume inspect `node scripts/bridge.mjs jobs PROJECT_ID` to recover the current assignment.
2. **form**. Compare the actual scene or composition at both play sizes to the intended impression. Improve the weakest details of silhouette, scale, surface, light or depth. Check again. For 2D include contours, layer depth, palette or sprite alignment as appropriate.
3. **motion**. Revisit the action at normal speed and in intermediate poses. Improve timing, weight, reaction, effects, sound and clarity. For quiet or turn-based games refine the actual interactions. Repeat the local layout and safety checks below. Address remaining defects with more passes as needed.
4. Share a concise observation, change and recheck when useful. Never invent evidence. Keep links, screenshots, raw logs, source files and undeclared private data out of progress. New connected jobs have no mandatory refinement reports.

**Legacy compatibility.** Only when an older assignment explicitly requests a `refinement` phase, follow the reported order and wait for each `seq`. Examples of legacy snapshots follow. Use actual findings in the creator’s language.

```json
{"stage":"assets","refinement":"form","fields":{"reply":"The wheels appeared to float. I lowered the hubs and confirmed contact in both layouts."},"visuals":[],"codeChars":0}
```
```json
{"stage":"assets","refinement":"motion","fields":{"reply":"Debris covered the cue. I shortened its trail and checked cue visibility at impact in both views."},"visuals":[],"codeChars":0}
```

For those legacy reports use 1–500 characters per distinct reply. Resume the assigned stage and check `jobs PROJECT_ID` on `422 refinement_required`. Never send `done` as a report.

#### Local verification before upload

1. Read the current assignment with `node scripts/bridge.mjs jobs PROJECT_ID` after plan completion or resume. Its `mode` and `actionHud` reflect the saved plan. Match the local metadata to the assignment. Run `node scripts/bridge.mjs preflight game.js run.json` offline to check syntax, rendering and input declarations against that metadata. For a standalone file without run metadata, use `node scripts/bridge.mjs preflight game.js`. Neither command executes the game, uploads files or proves gameplay.
2. Review the code as text and inspect the final resources. Never auto-run untrusted, downloaded or submitted code. Run the Studio game body only in the verified isolated player, never in Node, a shell or an external preview. Inspect measured layout bounds in an isolated offline workspace. A mockup is optional. Exclude credentials, account sessions, private files, external scripts and network access.
3. Inspect desktop keyboard and mouse layouts, then mobile touch layouts, each at both 1920×1080 (16:9) and 1080×1920 (9:16). Trace entry, the first action, pause, resume, rotation, results and retry. Check visible controls and their hit rectangles. Keep the title, menus, popups and results clear of the joystick, key prompts and invisible control zones. Check the playfield after the hint fades and after rotation. For dice games check the roll, hold and score buttons in both orientations.
4. Fix failures and repeat the affected checks before uploading runtime assets or game code. Keep evidence local and distinguish layout checks from gameplay. Report any gaps and keep runtime files local if a required preflight or layout check is blocked. Share only authorized progress text and layout metadata during work.

#### Private playtest after delivery

Actual gameplay requires a deliberate Play action in the owner's private Studio. Never start the game automatically. Check mobile and desktop in both orientations, using real inputs to roll, hold and score in a dice game or to move and attack during active combat. Verify pause, fullscreen, mid-round rotation, result and retry. Check that opening a menu immediately releases the controls. Report untested steps and distinguish simulations from real device tests.
