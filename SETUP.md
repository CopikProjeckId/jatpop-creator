# Jatpop Studio · Agent setup

For a local agent with Node.js 24.2 or later. Work only in a new folder approved by the user. Downloading and verifying the kit needs no credentials. Never request secrets in chat. Never send a project, private instructions or chat history during setup.

## 1. Get the public files

Use the 40 lowercase hexadecimal characters after the @ in the supplied CDN link as COMMIT. For a GitHub link use the full commit in the path. Reject missing or floating versions. Fetch the adjacent file `jatpop.mjs` from `https://cdn.jsdelivr.net/gh/CopikProjeckId/jatpop-creator@COMMIT/jatpop.mjs` as plain bytes, without credentials. If unavailable, use `https://raw.githubusercontent.com/CopikProjeckId/jatpop-creator/COMMIT/jatpop.mjs`. Never pipe a download into a shell.

Verify the SHA-256 of jatpop.mjs before running it. Stop on a mismatch.

`1b9109748c650998d6ae8f3064c69877a741d08356d24ad42c1ac517b6dd244b`

Review the file and run `node jatpop.mjs fetch COMMIT`, replacing COMMIT with that exact value. This verifies all seven file hashes before writing them into a new directory. It does not install a skill or run downloaded code. If a matching Git checkout or local npm package is already available, use its root instead.

## 2. Choose the requested integration

From the verified directory run `node bridge.mjs standard` to check the local connector. No API connection is needed.

- Codex — preview the destination with `node install.mjs codex`.
- Claude Code — preview with `node install.mjs claude`.
- Antigravity or another local agent — read ninebix-flight/SKILL.md in the verified kit and run node bridge.mjs from the kit directory. No installation is needed. This connector does not call a model.
- GPT Actions — skip the local steps. Import `https://game.9bix.com/studio/kit/openapi.json` if available and configure Bearer authentication in the secure settings only.

For the first two options, show the destination before writing a persistent skill. With approval append `--install` to the preview command. If an existing skill is present, preserve it. Use this verified kit directly for the current session, including its ninebix-flight/SKILL.md and bridge.mjs. Do not fall back to an older queue-only connector. Verify `node bridge.mjs --help` in the kit or `node scripts/bridge.mjs --help` from the new skill folder. Check for `start run.json` and report readiness in the user's language.

## 3. Connect once and keep the game request in this agent

Use NINEBIX_TOKEN only from the agent's secure environment. If missing, point the owner to Studio's AI connection and the agent's secret settings. Never print the token, put it in the prompt or use a placeholder credential. Installation alone does not authorize creation, uploads, publication or billing.

When the creator asks to build a Jatpop game, use that single description here. Read [the skill](./ninebix-flight/SKILL.md) and run `node bridge.mjs start run.json` from the verified kit. Supply title, lang, mode and actionHud. For 2D pixel games add `"pixelArt":true` with mode 2d. Use the verified pixel-art.py for local Proper Pixel Art cleanup and animation atlases during asset production. It uses uv and Python 3.11+ on first use. Keep conversation text and local instructions private. Share the signed-in project link `https://game.9bix.com/studio/#project/PROJECT_ID` using the returned project ID. Do not ask the creator to retype their idea or assign each stage in Studio.

The connector defaults to localConcept true for every new game. Follow next.id and next.stage through plan, assets and game. Send progress for each stage. Keep visuals empty. Share plan decisions, then concept text in fields.direction and asset checks in fields.reply on the assets job. Prepare the game and run `node bridge.mjs preflight game.js run.json` locally before completing assets. Review menu placement, movement controls, asset sizes, hit areas and both orientations without running untrusted code. Attach only final runtime files once on assets completion. Send both schematic layouts before game completion. On resume omit localConcept and follow the assigned workflow. Stop at next=null for the owner’s private Studio playtest. Never open or launch the game automatically. No separate preview server, exported preview, external embed or public link. On an interrupted request, inspect `node bridge.mjs jobs PROJECT_ID` and resume that project. See [the public reference](./README.md).
