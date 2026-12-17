import {access,copyFile,lstat,mkdir} from 'node:fs/promises'
import {constants} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'

export async function install(args,home=homedir()){
  const [agent,flag]=args
  if(!['claude','codex'].includes(agent)||!(args.length===1||args.length===2&&flag==='--install')){
    throw Error('Expected node install.mjs <claude|codex> [--install]')
  }
  const root=join(home,agent==='codex'?'.agents':'.claude','skills')
  const target=join(root,'ninebix-flight')
  const skill=join(import.meta.dirname,'ninebix-flight','SKILL.md')
  const extras=['director.mjs','director-review.mjs','final-pack.mjs','studio-glb.mjs','playtest.mjs','reference.md']
  const bridge=join(import.meta.dirname,'bridge.mjs')
  const standard=join(import.meta.dirname,'game-standard.mjs')
  const exporter=join(import.meta.dirname,'export-mesh.py')
  const pixel=join(import.meta.dirname,'pixel-art.py')
  const mechanism=join(import.meta.dirname,'mechanism.mjs')
  await Promise.all([...extras.map(file=>access(join(import.meta.dirname,file))),access(skill),access(bridge),access(standard),access(exporter),access(pixel),access(mechanism)])
  const exists=await lstat(target).then(()=>true,e=>{if(e.code!=='ENOENT')throw e;return false})
  if(!flag)return {agent,target,exists,installed:false}
  if(exists)throw Error('A skill already exists at '+target+'. No files were changed.')
  await mkdir(root,{recursive:true})
  await mkdir(target)
  await mkdir(join(target,'scripts'))
  for(const name of extras)await copyFile(join(import.meta.dirname,name),join(target,'scripts',name),constants.COPYFILE_EXCL)
  await copyFile(standard,join(target,'scripts','game-standard.mjs'),constants.COPYFILE_EXCL)
  await copyFile(exporter,join(target,'scripts','export-mesh.py'),constants.COPYFILE_EXCL)
  await copyFile(pixel,join(target,'scripts','pixel-art.py'),constants.COPYFILE_EXCL)
  await copyFile(mechanism,join(target,'scripts','mechanism.mjs'),constants.COPYFILE_EXCL)
  await copyFile(bridge,join(target,'scripts','bridge.mjs'),constants.COPYFILE_EXCL)
  await copyFile(skill,join(target,'SKILL.md'),constants.COPYFILE_EXCL)
  return {agent,target,installed:true}
}
if(import.meta.main)install(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result))).catch(error=>{
  console.error(error.message)
  process.exitCode=1
})
