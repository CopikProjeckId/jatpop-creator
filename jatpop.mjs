#!/usr/bin/env node
// The published copy contains a fixed list of reviewed files and their byte hashes.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const files={
  "README.md": "a6a85bed983c95bffb847adfe6ce770f5f0756a5456c588e1680a51e1aa05ddf",
  "director.mjs": "8e8a3f283e00c8858d3ce5f95fa09243abf481354a2e7d2eb2cf9a2c2fc69927",
  "director-review.mjs": "cea5edcde60ca93799c2af8f6b597d297eb9c42c6077792948e8bb281e5a29b6",
  "final-pack.mjs": "e7316e14f30a3b334b1f7c59a12887b1883eace44f076404c6cb3f8f38f5715b",
  "studio-glb.mjs": "b19ee97bb8ab6df7b1e0b038296ca1b45055775faba0baa65cf48b51585b4f05",
  "playtest.mjs": "d09d2e9d95d1ecf15413dd321158c63cdcfe40500dd41c1820458202f27734f6",
  "reference.md": "b2e8916f7fc2eb51af418d179b1256490ae841231b793f70e3d27ae6ed858297",
  "bridge.mjs": "888b0b5dfdddeef22673f81065ab1ccf0c5bdcf11f229b3c84cee37ad931d05e",
  "game-standard.mjs": "1619e1cb812105a48bc68e3936bb0c888eddc6b0a69c20e9c0b40fb2d79b9fd1",
  "install.mjs": "cbd9b688af12ddffd454ddcc0d0233197ff23c60b2109416630a18c6c8c3db43",
  "ninebix-flight/SKILL.md": "ba2fecf546a1bdd3eb2e259c94ba65060e4c9cf5a068c7523914e1d5dc87a39a",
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
