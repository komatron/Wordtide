import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createHash,randomBytes,randomInt} from 'node:crypto'
const ranked=`Ocean life:whale squid shark coral skate
On the road:drive truck wheel speed lanes
Greenhouse:roots stems seeds bloom vines
Autumn walk:woods acorn maple trail crisp
Game night:cards tiles chips score bluff
Winter trip:frost scarf boots lodge slope
Dinner time:plate glass spoon knife table
Dance floor:beats music moves steps disco
Birdwatching:heron eagle raven goose robin
The big screen:drama scene actor movie story
Sunny shores:beach waves coast shell tides
Book club:novel words pages prose genre
Bakery counter:bread rolls flour yeast dough
Thunderstorm:cloud storm winds flash flood
Sweet treats:fudge candy cakes icing tarts
City skyline:tower glass roofs steel light
After dark:stars night lunar comet orbit
Treasure hunt:coins chest jewel clues vault
Sports day:coach score teams field match
Mountain trek:ridge peaks rocky climb trail
Signal fire:flame smoke spark ember ashes
At the zoo:tiger zebra panda otter camel
Fresh produce:apple melon mango peach grape
Making art:paint brush easel frame paper
Band practice:drums piano flute brass chord
Getting dressed:shirt pants socks shoes dress
Farm life:horse sheep ducks goats wheat
By the lake:trout reeds canoe water shore
At the fair:rides games prize clown music
Air travel:plane pilot wings seats cabin
Craft room:beads cloth paper paint tools
Exploration:globe atlas north south earth`.split('\n').map(s=>{let [name,w]=s.split(':');return {name,words:w.trim().toUpperCase().split(' ')}})
const make=Function('packs',readFileSync(new URL('./boards.js',import.meta.url),'utf8').split('function makeBoard')[1].replace(/^/,'return function makeBoard'))([ranked])
const countries='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const db=new DatabaseSync(process.env.DB_PATH||'wordtide.db')
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,region TEXT,secret TEXT UNIQUE,last INTEGER,streak INTEGER DEFAULT 0,best INTEGER DEFAULT 0,pearls INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS puzzles(day INTEGER PRIMARY KEY,seed INTEGER);
CREATE TABLE IF NOT EXISTS games(uid INTEGER,day INTEGER,start INTEGER,last INTEGER,found TEXT DEFAULT '[]',points INTEGER,secs INTEGER,misses INTEGER DEFAULT 0,PRIMARY KEY(uid,day));
CREATE INDEX IF NOT EXISTS days ON games(day,points);`)
const get=(s,...a)=>db.prepare(s).get(...a),run=(s,...a)=>db.prepare(s).run(...a)

db.exec(`CREATE TABLE IF NOT EXISTS recovery(uid INTEGER PRIMARY KEY,secret TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS hidden(uid INTEGER,target INTEGER,PRIMARY KEY(uid,target));
CREATE TABLE IF NOT EXISTS reports(uid INTEGER,target INTEGER,reason TEXT,day INTEGER,PRIMARY KEY(uid,target));
CREATE TABLE IF NOT EXISTS suspended(uid INTEGER PRIMARY KEY);`)
function atomic(fn){db.exec('BEGIN IMMEDIATE');try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
const hash=s=>createHash('sha256').update(s).digest('hex'),key=()=>randomBytes(24).toString('hex')
const D=86400000,fail=m=>{throw new Error(m)}
const limits=new Map()
function limit(k,n,t){
let a=limits.get(k)
if(!a||a.until<=t){a={until:t+60000,count:0};limits.set(k,a)}
if(++a.count>n)fail('Please wait a minute and try again.')}
setInterval(()=>{for(let [k,v] of limits)if(v.until<Date.now())limits.delete(k)},60000).unref()
function play(route,b,token,ip,now){
const day=Math.floor(now/D),monday=day-(day+3)%7
let user=get('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE hash=? AND expires>?',hash(token),now)
let code,cookie,backup
if(user&&get('SELECT uid FROM suspended WHERE uid=?',user.id))fail('Account suspended.')
if(route==='logout'){run('DELETE FROM sessions WHERE hash=?',hash(token));return {cookie:''}}
if(['register','login','recover'].includes(route)){
limit('auth'+ip,20,now)
if(route==='register'){
if(typeof b.name!=='string'||!/^[A-Za-z0-9_]{3,18}$/.test(b.name)||!['',...countries].includes(b.region))fail('Choose a name with 3–18 letters, numbers or underscores.')
if(/admin|moderator|wordtide|support|fuck|shit|cunt|nigg|bitch|nazi|porn/i.test(b.name.toLowerCase().replaceAll('_','').replaceAll('0','o').replaceAll('1','i').replaceAll('3','e')))fail('Please choose another username.')
if(get('SELECT id FROM users WHERE name=?',b.name))fail('That name is taken.')
code=key()
run('INSERT INTO users(name,region,secret) VALUES(?,?,?)',b.name,b.region,hash(code))
}else if(route==='recover'){
let found=get('SELECT uid FROM recovery WHERE secret=?',hash(String(b.code||'').trim()))
if(!found||get('SELECT uid FROM suspended WHERE uid=?',found.uid))fail('Check your recovery key.')
code=key()
atomic(()=>{run('UPDATE users SET secret=? WHERE id=?',hash(code),found.uid);run('DELETE FROM recovery WHERE uid=?',found.uid);run('DELETE FROM sessions WHERE uid=?',found.uid)})
}else code=String(b.code||'').trim()
user=get('SELECT * FROM users WHERE secret=?',hash(code))
if(!user)fail('Check your sign-in code.')
if(get('SELECT uid FROM suspended WHERE uid=?',user.id))fail('Account suspended.')
if(route==='login')code=undefined
else {backup=key();run('INSERT OR REPLACE INTO recovery VALUES(?,?)',user.id,hash(backup))}
cookie=key()
run('DELETE FROM sessions WHERE expires<=? OR hash=?',now,hash(token))
run('INSERT INTO sessions VALUES(?,?,?)',hash(cookie),user.id,now+30*D)
route='me'}
if(route==='ranks'){
const region=b.region||''
if(region&&!countries.includes(region))fail('Unknown country')
let start=b.period==='week'?monday:b.period==='previous'?monday-7:day,end=b.period==='previous'?monday-1:day
let rows=db.prepare(`WITH totals AS (SELECT u.id,u.name,u.region,sum(g.points) points,count(*) games FROM games g JOIN users u ON g.uid=u.id WHERE g.day BETWEEN ? AND ? AND g.points IS NOT NULL AND u.id NOT IN (SELECT uid FROM suspended) AND (?='' OR u.region=?) GROUP BY u.id), ranks AS (SELECT *,rank() OVER(ORDER BY points DESC) pos,row_number() OVER(ORDER BY points DESC,id) idx FROM totals) SELECT name,region,points,games,pos,id=? me FROM ranks WHERE (idx<=50 OR id=?) AND id NOT IN (SELECT target FROM hidden WHERE uid=?) ORDER BY idx`).all(start,end,region,region,user?.id||0,user?.id||0,user?.id||0)
return {rows,start,end,day,countries}}
if(!user){if(route==='me')return {countries,day};fail('Sign in to compete.')}
let id=user.id
if(route==='moderate'){
limit('report'+id,12,now)
let target=get('SELECT id FROM users WHERE name=?',b.name)?.id
if(!target||target===id||!['Report','Hide','Unhide'].includes(b.action))fail('Choose another player.')
if(b.action==='Unhide')run('DELETE FROM hidden WHERE uid=? AND target=?',id,target)
else{if(b.action==='Report'){
if(!['Abusive name','Impersonation','Suspected cheating'].includes(b.reason))fail('Select a reason.')
run('INSERT OR REPLACE INTO reports VALUES(?,?,?,?)',id,target,b.reason,day)}
run('INSERT OR IGNORE INTO hidden VALUES(?,?)',id,target)}
return {ok:true}}
if(route==='rotate'){
code=key();backup=key();cookie=key()
atomic(()=>{run('DELETE FROM sessions WHERE uid=?',id)
run('UPDATE users SET secret=? WHERE id=?',hash(code),id)
run('INSERT OR REPLACE INTO recovery VALUES(?,?)',id,hash(backup))
run('INSERT INTO sessions VALUES(?,?,?)',hash(cookie),id,now+30*D)})
return {cookie,code,backup}}
if(route==='delete'){
if(b.name!==user.name)fail('Type your exact username.')
atomic(()=>{for(let table of ['games','recovery','sessions','hidden','reports','suspended'])run('DELETE FROM '+table+' WHERE uid=?',id)
for(let table of ['reports','hidden'])run('DELETE FROM '+table+' WHERE target=?',id)
run('DELETE FROM users WHERE id=?',id)})
return {cookie:'',deleted:true}}
if(route==='me'){
let earned=0
if(user.last!==day){
user.streak=user.last===day-1?user.streak+1:1
user.best=Math.max(user.streak,user.best)
earned=Math.min(user.streak,7);user.pearls+=earned
run('UPDATE users SET last=?,streak=?,best=?,pearls=? WHERE id=?',day,user.streak,user.best,user.pearls,id)}
let stats=get('SELECT count(*) wins, min(secs) fastest, coalesce(sum(points),0) total,coalesce(max(points),0) high, count(CASE WHEN misses=0 THEN 1 END) clean FROM games WHERE uid=? AND points IS NOT NULL',id)
return {cookie,code,backup,countries,day,earned,profile:{name:user.name,region:user.region,streak:user.streak,best:user.best,pearls:user.pearls,...stats}}}
if(!['start','move'].includes(route))fail('Unknown request')
if(route==='start'){
run('INSERT OR IGNORE INTO puzzles VALUES(?,?)',day,randomInt(1,2147483647))
run('INSERT OR IGNORE INTO games(uid,day,start,last) VALUES(?,?,?,?)',id,day,now,now)}
let g=get('SELECT * FROM games WHERE uid=? AND day=?',id,day)
if(!g||route==='move'&&b.day!==day)fail('Round expired. Open Daily again.')
const seed=get('SELECT seed FROM puzzles WHERE day=?',day).seed
let p=make(0,seed),letters=[],found=JSON.parse(g.found)
p.paths.forEach((a,i)=>a.forEach((x,j)=>letters[x]=p.words[i][j]))
let wrong=false
if(route==='move'&&!g.points&&b.seq===found.length){
limit('play'+id,50,now)
let a=b.path,used=found.flatMap(i=>p.paths[i])
if(!Array.isArray(a)||a.length!==5||new Set(a).size!==5||!a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<25&&!used.includes(v)&&(!i||Math.max(Math.abs(v%5-a[i-1]%5),Math.abs(Math.floor(v/5)-Math.floor(a[i-1]/5)))===1)))fail('Invalid path.')
let k=p.words.indexOf(a.map(v=>letters[v]).join(''))
if(k<0||found.includes(k)){wrong=true;run('UPDATE games SET misses=misses+1 WHERE uid=? AND day=?',id,day)}
else{
if(now-g.last<400||found.length===4&&now-g.start<3500)fail('Too fast. Trace that word again.')
found.push(k)
if(found.length===5){g.secs=Math.ceil((now-g.start)/1000);g.points=Math.max(1,10000-5*g.secs)}
run('UPDATE games SET found=?,last=?,points=?,secs=? WHERE uid=? AND day=?',JSON.stringify(found),now,g.points,g.secs,id,day)}}
return {day,wrong,name:p.name,letters,elapsed:now-g.start,points:g.points,time:g.secs,solved:found.map(k=>({word:p.words[k],cells:p.paths[k]}))}}
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const scriptHash=createHash('sha256').update(page.split('<script>')[1].split('</script>')[0].replace(/\r\n?/g,'\n')).digest('base64')
const files={'/privacy':['privacy.html','text/html;charset=utf-8'],'/terms':['terms.html','text/html;charset=utf-8'],'/support':['support.html','text/html;charset=utf-8'],'/delete':['delete.html','text/html;charset=utf-8'],'/':['index.html','text/html;charset=utf-8'],'/sw.js':['sw.js','text/javascript'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/192.png':['192.png','image/png'],'/512.png':['512.png','image/png']}
export const server=createServer(async(req,res)=>{
res.setHeader('Cache-Control','no-store')
res.setHeader('X-Content-Type-Options','nosniff')
res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'sha256-" + scriptHash + "'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
let path=req.url.split('?')[0]
if(req.method==='GET'&&Object.hasOwn(files,path)){
let [file,type]=files[path];res.setHeader('Content-Type',type);return res.end(readFileSync(new URL(file,import.meta.url)))}
res.setHeader('Content-Type','application/json')
try{
if(req.method!=='POST'||!path.startsWith('/api/')||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')fail('Invalid request.')
let ip=req.socket.remoteAddress
if(process.env.TRUST_PROXY==='1')ip=req.headers['x-forwarded-for']?.split(',').at(-1).trim()||ip
let now=Date.now();limit('ip'+ip,240,now)
let raw='';for await(let chunk of req){raw+=chunk;if(raw.length>2048)fail('Request too large.')}
let mobile=req.headers['x-wordtide-app']==='mobile'&&!req.headers.origin
let token=mobile?(req.headers.authorization||'').slice(7):req.headers.cookie?.match(/(?:^|; *)wt=([a-f0-9]{48})(?:;|$)/)?.[1]||''
let result=play(path.slice(5),JSON.parse(raw),token,ip,now)
if(result.cookie!==undefined&&mobile){result.session=result.cookie;delete result.cookie}
if(result.cookie!==undefined){res.setHeader('Set-Cookie','wt='+result.cookie+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+(result.cookie?2592000:0)+(process.env.COOKIE_SECURE==='1'?'; Secure':''));delete result.cookie}
res.end(JSON.stringify(result))
}catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.constructor===Error&&!e.code?e.message:'Invalid request.'}))}})
export const testing=process.env.TEST_MODE?{play,db,make,ranked}:null
if(!testing)server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')


