import {DatabaseSync} from 'node:sqlite'
let db=new DatabaseSync(process.env.DB_PATH||'wordtide.db')
const [, ,verb,name]=process.argv
if(verb==='reports')console.table(db.prepare('SELECT u.name, r.reason, count(*) reports, max(r.day) lastUTCday FROM reports r JOIN users u ON r.target=u.id GROUP BY u.id,r.reason').all())
else {
let id=db.prepare('SELECT id FROM users WHERE name=?').get(name)?.id
if(!id)throw Error('Unknown username')
if(verb==='suspend'){db.prepare('INSERT OR IGNORE INTO suspended VALUES(?)').run(id);db.prepare('DELETE FROM sessions WHERE uid=?').run(id)}
else if(verb==='restore')db.prepare('DELETE FROM suspended WHERE uid=?').run(id)
else if(verb==='resolve')db.prepare('DELETE FROM reports WHERE target=?').run(id)
else throw Error('Use reports, suspend, restore or resolve')}
