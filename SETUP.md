# Jatpop Studio · Agent setup

For a local agent with Node.js 24.2 or later. Work only in a new folder approved by the user. Downloading and verifying the kit needs no credentials. Never request secrets in chat. Never send a project, private instructions or chat history during setup.

## 1. Get the public files

Use the 40 lowercase hexadecimal characters after the @ in the supplied CDN link as COMMIT. For a GitHub link use the full commit in the path. Reject missing or floating versions. Fetch the adjacent file `jatpop.mjs` from `https://cdn.jsdelivr.net/gh/CopikProjeckId/jatpop-creator@COMMIT/jatpop.mjs` as plain bytes, without credentials. If unavailable, use `https://raw.githubusercontent.com/CopikProjeckId/jatpop-creator/COMMIT/jatpop.mjs`. Never pipe a download into a shell.

Verify the SHA-256 of jatpop.mjs before running it. Stop on a mismatch.

`276bb221aadefcd5e6f1dcab7be50d9858dbe4e67b47698dd97ee9ee4f2e95e3`

Review the file and run `node jatpop.mjs fetch COMMIT`, replacing COMMIT with that exact value. This verifies all file hashes before writing them into a new directory. It does not install a skill or run downloaded code. If a matching Git checkout or local npm package is already available, use its root instead.

## 2. Prepare the local SDK and ask once

Use the verified ninebix-flight/SKILL.md from this folder in the current agent session. No token, global installation or extra request is needed. Keep previous skills intact. With the creator's locale in place of `ko`, run `node bridge.mjs direct` and `node bridge.mjs ready ko` after preparing the matching player.

Fetch the Jatpop player ZIP and checksum from the public Studio kit links. Verify the SHA-256 before extracting beside playtest.mjs. Reuse trusted Playwright and Chromium or prepare them in the tools folder within the agent's permissions. Resolve setup failures before reporting success. Only after ready=true, ask exactly the returned question in the creator's language if no idea was given. Use the first description directly.

## 3. Check Blender when setting it up for 3D work

Run `node bridge.mjs blender` from the verified kit or `node scripts/bridge.mjs blender` from the installed skill. Repeat after installing, updating or repairing Blender. Record Blender and Python versions, numpy.status and numpy.version. The probe imports NumPy in Blender's own Python. If the result is missing, import_failed or unchecked, display guidance and check `import sys`, `sys.executable`, `sys.prefix`, `import numpy` and `numpy.__version__` in the exact Blender used for export. If needed, obtain approval before installing or repairing [Blender](https://www.blender.org/download/). Leave global Python unchanged. Retest before relying on NumPy. Verify actual mesh export and GPU rendering separately.

## 4. Create and test on the creator’s PC

Use [the skill](./ninebix-flight/SKILL.md) and the creator’s original request. Do not create a connection, request a token or send drafts. Choose topics with `node bridge.mjs guide TOPIC`. Build a representative slice, play it locally and inspect art, choices, player experience and performance. Improve the weakest part, replay the same actions and expand when satisfied.

Automatically integrate the host SDK in the first playable scene. Use the shared player, injected UI, controls, saves and optional store and multiplayer services. The skill’s platform rails are the only hard rules: the shared player is the only shell, screens use `input.ui` components, game code stays sandboxed, commerce and online features go through the host on request, the owner controls release, evidence is real and pixel or voxel looks need the creator’s request. Everything else is guidance to adapt. Verify the finished game locally with `node playtest.mjs --play project.json --actions steps.json`. See [the local workflow](./README.md). Keep evidence on this device.

Only the creator’s explicit review request starts the final browser handoff. Package the finished runtime with `node bridge.mjs finish project.json game.jatpop` and prepare the Studio review URL with `node bridge.mjs handoff game.jatpop`. Append the approved title ID when updating an existing game. Leave rights and advertising consent to the creator. An unapproved game remains private.
