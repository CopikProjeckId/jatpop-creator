#!/usr/bin/env node
// The published copy contains a fixed list of reviewed files and their byte hashes.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const files={
  "README.md": "483ed3197725f313bcfef04d85381d2afd90b04247f7c9b7ff21f1454939d7e0",
  "bridge.mjs": "43daa9411f25014fc786c4444ba0c94ea6ccf4e4f3158c6dcebd1d27d2246f37",
  "game-standard.mjs": "ecc8d9729aa8aba7961221bcb26ef357da5ddd52bc79977ad7bd6e9a6e826667",
  "install.mjs": "6e6b2b34d6bc6b656fae2c4659dd0e2b52c60b05e0d534655c350c4aef8dc8aa",
  "ninebix-flight/SKILL.md": "ffe31fe6d607d9e6abc5413cea604424aea759cf4f8e22907c67f0f45c175eda",
  "export-mesh.py": "58d13abe7310046d44d049012ae6f340871824249f2212d70883f01893e5f2ed",
  "pixel-art.py": "1c95fc4553aafb431280ca3c5706b97af3f394858c0ef9c603b12354ebe08fad",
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
    console.log('jatpop-creator fetch <commit> | install <codex|claude> [--install] | standard | start run.json | jobs [PROJECT_ID] | progress JOB_ID preview.json | complete JOB_ID artifact.json | blender | pack <game.js> <project.json> | skills')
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
