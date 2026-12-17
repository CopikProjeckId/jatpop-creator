# Jatpop Studio · Agent setup

For a local agent with Node.js 24.2 or later. Work only in a new folder approved by the user. Downloading and verifying the kit needs no credentials. Never request secrets in chat. Never send a project, private instructions or chat history during setup.

## 1. Get the public files

Use the 40 lowercase hexadecimal characters after the @ in the supplied CDN link as COMMIT. For a GitHub link use the full commit in the path. Reject missing or floating versions. Fetch the adjacent file `jatpop.mjs` from `https://cdn.jsdelivr.net/gh/CopikProjeckId/jatpop-creator@COMMIT/jatpop.mjs` as plain bytes, without credentials. If unavailable, use `https://raw.githubusercontent.com/CopikProjeckId/jatpop-creator/COMMIT/jatpop.mjs`. Never pipe a download into a shell.

Verify the SHA-256 of jatpop.mjs before running it. Stop on a mismatch.

`8b9317668fd2545e3d59f40c2a64b28d3d54e14cee1abf78186d931c40170e29`

Review the file and run `node jatpop.mjs fetch COMMIT`, replacing COMMIT with that exact value. This verifies all file hashes before writing them into a new directory. It does not install a skill or run downloaded code. If a matching Git checkout or local npm package is already available, use its root instead.

## 2. Choose the requested integration

From the verified directory run `node bridge.mjs standard` to check the local connector. No API connection is needed.

- Codex — preview the destination with `node install.mjs codex`.
- Claude Code — preview with `node install.mjs claude`.
- Antigravity or another local agent — read ninebix-flight/SKILL.md in the verified kit and run node bridge.mjs from the kit directory. No installation is needed. This connector does not call a model.
- GPT Actions — skip the local steps. Import `https://game.9bix.com/studio/kit/openapi.json` if available and configure Bearer authentication in the secure settings only.

For the first two options, show the destination before writing a persistent skill. With approval append `--install` to the preview command. If an existing skill is present, preserve it. Use this verified kit directly for the current session, including its ninebix-flight/SKILL.md and bridge.mjs. Do not fall back to an older queue-only connector. Verify `node bridge.mjs --help` in the kit or `node scripts/bridge.mjs --help` from the new skill folder. Check for `start run.json` and report readiness in the user's language.

## 3. Check Blender when setting it up for 3D work

Run `node bridge.mjs blender` from the verified kit or `node scripts/bridge.mjs blender` from the installed skill. Repeat after installing, updating or repairing Blender. Record Blender and Python versions, numpy.status and numpy.version. The probe imports NumPy in Blender's own Python. If the result is missing, import_failed or unchecked, display guidance and check `import sys`, `sys.executable`, `sys.prefix`, `import numpy` and `numpy.__version__` in the exact Blender used for export. If needed, obtain approval before installing or repairing [Blender](https://www.blender.org/download/). Leave global Python unchanged. Retest before relying on NumPy. Verify actual mesh export and GPU rendering separately.

## 4. Connect once and keep the game request in this agent

Respect the creator’s input design first. In both orientations teach desktop keys briefly or on demand. If supplying your own hints or none, return keyboardGuide:false. Never pin the direction keys. For 3D and 2.5D, imagine the most beautiful, exhilarating version of this world and carry that ambition into every playable moment. Make light, materials, weight and motion feel as close to real life as the chosen style allows, from a quiet idle to the instant of impact. Let the finest details tell the player what just happened. Unless a style is specified, pursue the highest practical photorealism in every shot. Preserve the creator’s style, legible play, performance and reduced motion.

Use jobs PROJECT_ID to check the current assignment. On localConcept assets send fields.direction first. Finish a local draft and make two real refinement passes. On an assignment with refinement, send separate progress snapshots with top-level refinement "form" then "motion", each with fields containing only reply (1–500 characters describing an observed issue, the change and the verification), visuals:[] and codeChars:0. Wait for each seq. Check both layouts before uploads. For a game-only revision report both passes before the normal scene. Resume at the next pending pass. Never fake checks.

Design the game yourself, including controls, concrete progression, balance, recovery, updates and save compatibility. Follow the shared layout and component rules. Start with dimensions, sections and assembly notes. Skip preliminary concept illustrations unless requested. For folding assemblies account for space occupied by every part from the requested initial state through deployment. Check parent joints, pivots, limits, collision clearance and reverse travel. Keep design.json local and run `node mechanism.mjs design.json` for a sampled box check plus a local check of actual mesh motion. See README.md for the schema.

Use NINEBIX_TOKEN only from the agent's secure environment. If missing, point the owner to Studio's AI connection and the agent's secret settings. Never print the token, put it in the prompt or use a placeholder credential. Installation alone does not authorize creation, uploads, publication or billing.

When the creator asks to build a Jatpop game, use that single description here. Read [the skill](./ninebix-flight/SKILL.md) and run `node bridge.mjs start run.json` from the verified kit. Supply title, lang, mode and actionHud. For 2D pixel games add `"pixelArt":true` with mode 2d. Use the verified pixel-art.py for local Proper Pixel Art cleanup and animation atlases during asset production. It uses uv and Python 3.11+ on first use. Keep conversation text and local instructions private. Share the signed-in project link `https://game.9bix.com/studio/#project/PROJECT_ID` using the returned project ID. Do not ask the creator to retype their idea or assign each stage in Studio.

The connector defaults to localConcept true for every new game. Follow next.id and next.stage through plan, assets and game. Send progress for each stage. Keep visuals empty. Share plan decisions, then concept text in fields.direction and asset checks in fields.reply on the assets job. Prepare the game and run `node bridge.mjs preflight game.js run.json` locally before completing assets. Review menu placement, movement controls, asset sizes, hit areas and both orientations without running untrusted code. Attach only final runtime files once on assets completion. Send both schematic layouts before game completion. On resume omit localConcept and follow the assigned workflow. Stop at next=null for the owner’s private Studio playtest. Never open or launch the game automatically. No separate preview server, exported preview, external embed or public link. On an interrupted request, inspect `node bridge.mjs jobs PROJECT_ID` and resume that project. See [the public reference](./README.md).
