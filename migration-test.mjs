import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const dir=mkdtempSync(join(tmpdir(),'wtd-migration-'))
try{
process.env.TEST_MODE='1'
process.env.DB_PATH=join(dir,'fixture.db')
const old=new DatabaseSync(process.env.DB_PATH)
old.exec(`
CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,region TEXT,secret TEXT UNIQUE,last INTEGER,streak INTEGER DEFAULT 0,best INTEGER DEFAULT 0,pearls INTEGER DEFAULT 0);
CREATE TABLE sessions(hash TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE puzzles(day INTEGER PRIMARY KEY,seed INTEGER);
CREATE TABLE games(uid INTEGER,day INTEGER,start INTEGER,last INTEGER,found TEXT DEFAULT '[]',points INTEGER,secs INTEGER,misses INTEGER DEFAULT 0,PRIMARY KEY(uid,day));
INSERT INTO puzzles VALUES(20500,12345678);
INSERT INTO games VALUES(1,20500,0,0,'[0,1,2,3,4]',9625,75,0);`)
old.prepare('INSERT INTO users VALUES(1,?,?,?,?,3,3,6)').run('OldPlayer','AU',createHash('sha256').update('fixture-code').digest('hex'),20499)
old.close()
let {testing:{play,db}}=await import('./server.mjs')
const now=20500*86400000
let response=play('login',{code:'fixture-code'},'','test',now)
assert.equal(response.profile.high,9625)
assert.equal(response.profile.pearls,10)
assert.equal(response.profile.streak,4)
assert.equal(play('start',{},response.cookie,'test',now).solved.length,5)
let fresh=play('rotate',{},response.cookie,'test',now)
assert(fresh.backup)
db.close()
let {testing:again}=await import('./server.mjs?restart')
assert.equal(again.play('me',{},fresh.cookie,'test',now).profile.wins,1)
assert.equal(again.play('ranks',{},fresh.cookie,'test',now).rows[0].points,9625)
again.db.close()
console.log('Previous schema upgrade and restart passed with test records')
}finally{rmSync(dir,{recursive:true,force:true})}
