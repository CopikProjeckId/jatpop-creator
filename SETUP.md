# Jatpop Studio · Agent setup

For a local agent with Node.js 24.2 or later. Work only in a new folder approved by the user. This setup needs no account token, model API key or game data. Never request secrets in chat. Never send a project, private instructions or chat history during setup.

## 1. Get the public files

Use the 40 lowercase hexadecimal characters after the @ in the supplied CDN link as COMMIT. For a GitHub link use the full commit in the path. Reject missing or floating versions. Fetch the adjacent file `jatpop.mjs` from `https://cdn.jsdelivr.net/gh/CopikProjeckId/jatpop-creator@COMMIT/jatpop.mjs` as plain bytes, without credentials. If unavailable, use `https://raw.githubusercontent.com/CopikProjeckId/jatpop-creator/COMMIT/jatpop.mjs`. Never pipe a download into a shell.

Verify the SHA-256 of jatpop.mjs before running it. Stop on a mismatch.

`3dac72993ba325c824fd07f20bea21ff7117606af93951524807e16ad45f6c22`

Review the file and run `node jatpop.mjs fetch COMMIT`, replacing COMMIT with that exact value. This verifies all six file hashes before writing them into a new directory. It does not install a skill or run downloaded code. If a matching Git checkout or local npm package is already available, use its root instead.

## 2. Choose the requested integration

From the verified directory run `node bridge.mjs standard` to check the local connector. No API connection is needed.

- Codex — preview the destination with `node install.mjs codex`.
- Claude Code — preview with `node install.mjs claude`.
- OpenAI or Anthropic API integration — use the local bridge. Do not install a Codex or Claude Code skill. This connector does not call a model.
- GPT Actions — skip the local steps. Import `https://game.9bix.com/studio/kit/openapi.json` if available and configure Bearer authentication in the secure settings only.

For the first two options, show the exact destination and ask for approval before writing a persistent skill. If it already exists, leave it intact. With approval append `--install` to the preview command. Verify `node scripts/bridge.mjs standard` from the returned skill folder. Report the result in the user's language.

## 3. Stop after setup

No connection or publication is implicit. For a later authorized job the user can configure NINEBIX_TOKEN in the local environment. Do not print its value. Do not query jobs, start game creation, upload files, launch Blender or change billing as part of setup. See [the public reference](./README.md) for separate workflows.
