#!/usr/bin/env node
// The published copy contains a fixed list of reviewed files and their byte hashes.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const files={
  "README.md": "e4d4fc07c80853e38fc796a133e16240bbaac550dd72ad9b94ccf68f4dd0b959",
  "director.mjs": "21883d51c3a738b5628651f033c147fbf01c2b4ebbb3f286ec9712b820dd1e6b",
  "director-review.mjs": "d2dbc0490550236d37db2f1e3e4cf3ee02f28ebf1cdda137fb4dcd7119bc5c58",
  "final-pack.mjs": "e7316e14f30a3b334b1f7c59a12887b1883eace44f076404c6cb3f8f38f5715b",
  "studio-glb.mjs": "b19ee97bb8ab6df7b1e0b038296ca1b45055775faba0baa65cf48b51585b4f05",
  "playtest.mjs": "9f87b30510a537f7f4f64082367641e36b2c889c6d9ba421d7ed03614ec6ff6b",
  "reference.md": "b963d1a0664cbba21cbdf4b6531fe58c6f6d771d051f4487ee2cbd9846f7124a",
  "bridge.mjs": "ca4c40b6ab2cb0a02b64c3bd6cadcb2ce47571463edaac063063c86b116de656",
  "game-standard.mjs": "b1ce7e80de50c35096fb73d29857f778ff6503d57c5c44d4a1657c78cc0a00e1",
  "install.mjs": "cbd9b688af12ddffd454ddcc0d0233197ff23c60b2109416630a18c6c8c3db43",
  "ninebix-flight/SKILL.md": "244575f1874963ea2960f6aed4fb40398d9a6a77e28123168ebc38ee0eb9917c",
  "export-mesh.py": "58d13abe7310046d44d049012ae6f340871824249f2212d70883f01893e5f2ed",
  "pixel-art.py": "26133f0b26e78aaacfb1b23a9f305be7fff2ddbafc3f6020719869ff48144ffe",
  "mechanism.mjs": "6f69fdd563ee1cb20ba1c302b787f342f5b3d495e5d6c293183dc6f71f49f153"
}

// Fetch only the public kit into a new directory. Never execute fetched files.
async function getFiles([commit,...extra]){
  if(!files||!/^[a-f0-9]{40}$/.test(commit)||extra.length)throw Error('Expected fetch <40-character Git commit>')
  const root='https://cdn.jsdelivr.net/gh/CopikProjeckId/jatpop-creator@'+commit+'/'
  const fallback='https://raw.githubusercontent.com/CopikProjeckId/jatpop-creator/'+commit+'/'
  const content=await Promise.all(Object.entries(files).map(async ([name,expected])=>{
    let bytes
    for(const origin of [root,fallback]){
      try{
        const response=await fetch(origin+name,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)})
        if(!response.ok)continue
        bytes=new Uint8Array(await response.arrayBuffer())
        break
      }catch{}
    }
    if(!bytes)throw Error('Cannot fetch '+name)
    if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Digest mismatch for '+name)
    return [name,bytes]
  }))
  const directory=resolve('jatpop-creator-'+commit.slice(0,12))
  await mkdir(directory)
  await mkdir(resolve(directory,'ninebix-flight'))
  for(const [name,bytes] of content)await writeFile(resolve(directory,name),bytes,{flag:'wx'})
  console.log(JSON.stringify({directory,verified:content.length,installed:false}))
}

async function main([command,...args]){
  if(command==='fetch')return getFiles(args)
  if(!command||command==='--help'){
    console.log('jatpop-creator fetch <commit> | install <codex|claude> [--install] | direct | guide TOPIC | review game.js | finish project.json game.jatpop | handoff game.jatpop [APPROVED_SLUG] | standard | start run.json | jobs [PROJECT_ID] | progress JOB_ID preview.json | complete JOB_ID artifact.json | blender | pack <game.js> <project.json> | skills')
    return
  }
  if(command==='install'){
    const {install}=await import('./install.mjs')
    console.log(JSON.stringify(await install(args)))
    return
  }
  const {bridge}=await import('./bridge.mjs')
  await bridge([command,...args])
}
if(import.meta.main)main(process.argv.slice(2)).catch(error=>{
  console.error(error.code==='EEXIST'?'Destination exists. Choose a new empty folder.':
    error.name==='Error'&&!error.code?error.message:'Jatpop command failed')
  process.exitCode=1
})
