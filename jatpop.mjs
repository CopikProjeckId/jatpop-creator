#!/usr/bin/env node
// The published copy contains a fixed list of reviewed files and their byte hashes.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const files={
  "README.md": "c9beea07f6783d6048c5eefdbfad205df2da9ade7390b7cce6aca5030f3f73fa",
  "bridge.mjs": "bd2a0c147d161cbdb4c89353cda5b094d283ce11031e29c7ad4d2bf22db02014",
  "game-standard.mjs": "cb89ca5b2ee1407983b8158ba76d3bc8636e7060db3d7f0e9442ecf1e37521c6",
  "install.mjs": "4e7cc8db92f35c05d4202eb3c7149eba414532ceb39da7ce3ce33a22520361ec",
  "ninebix-flight/SKILL.md": "f312e680da166015b5c4a4e16365b2a652d155c38df4fabce875b3dbf4932e91",
  "export-mesh.py": "58d13abe7310046d44d049012ae6f340871824249f2212d70883f01893e5f2ed"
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
    console.log('jatpop-creator fetch <commit> | install <codex|claude> [--install] | standard | blender | pack <game.js> <project.json> | skills | jobs')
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
