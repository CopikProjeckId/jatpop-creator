#!/usr/bin/env node
// The published copy contains a fixed list of reviewed files and their byte hashes.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const files={
  "README.md": "f12e4293e9a31c766d448c585369852be8ce405e50d7d9c798256715917d7a39",
  "director.mjs": "18b8bf33c2fe0eeb91df95d304c592d6e4e88764d6f85e88b6a3085924e65a72",
  "director-review.mjs": "cea5edcde60ca93799c2af8f6b597d297eb9c42c6077792948e8bb281e5a29b6",
  "final-pack.mjs": "e7316e14f30a3b334b1f7c59a12887b1883eace44f076404c6cb3f8f38f5715b",
  "studio-glb.mjs": "b19ee97bb8ab6df7b1e0b038296ca1b45055775faba0baa65cf48b51585b4f05",
  "playtest.mjs": "9f87b30510a537f7f4f64082367641e36b2c889c6d9ba421d7ed03614ec6ff6b",
  "reference.md": "4b6b093cd70c291792a881ee9cd3e753612c1d923740aa6149c02d4cf9338daf",
  "bridge.mjs": "21a4c8d7ffd4cb3c17b12cd7df1d945d057e1747187fa7d4d01b21a268f5586b",
  "game-standard.mjs": "fc3da566bc0c62b04b93ff0b2d01cc24f3b0098ba8d71250947cfb35c2956633",
  "install.mjs": "cbd9b688af12ddffd454ddcc0d0233197ff23c60b2109416630a18c6c8c3db43",
  "ninebix-flight/SKILL.md": "9084b2c96632b8c1265aa4ca4a415e61c3d05c97eabadb6352fe5ca089b0c0f7",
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
