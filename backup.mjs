import { DatabaseSync, backup } from 'node:sqlite'
import { existsSync, mkdtempSync, chmodSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
export async function snapshot(file) {
  if (!file || !existsSync(file)) throw new Error('Existing database missing. Check the volume mount and DB_PATH.')
  const src = new DatabaseSync(file,{readOnly:true})
  try {
    const scalar=(db,sql)=>Object.values(db.prepare(sql).get())[0]
    const checks=['users','games','sessions','puzzles'].map(t=>'SELECT count(*) FROM '+t)
    const counts=checks.map(q=>scalar(src,q))
    const dir=mkdtempSync(join(dirname(file),'before-voyage-'))
    const tmp=join(dir,'copy.tmp')
    await backup(src,tmp)
    chmodSync(tmp,0o600)
    const copy=new DatabaseSync(tmp,{readOnly:true})
    try {
      if(scalar(copy,'PRAGMA integrity_check')!=='ok'||checks.some((q,i)=>scalar(copy,q)!==counts[i]))throw Error('Backup verification failed')
    } finally {copy.close()}
    const dest=join(dir,'wordtide.db')
    renameSync(tmp,dest)
    console.log('Wordtide backup verified at '+dest+' (integrity and four table counts checked)')
    return dest
  } finally {src.close()}
}
if(process.env.WORDTIDE_BACKUP_START==='1'){
  await snapshot(process.env.DB_PATH)
  await import('./server.mjs')
}
