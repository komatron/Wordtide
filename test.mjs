import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
process.env.TEST_MODE='1'
process.env.DB_PATH=':memory:'
const {testing:{play,db,make,ranked},server}=await import('./server.mjs')
const D=86400000,t=20003*D
for(let i=0;i<ranked.length;i++){let p=make(0,i);assert.equal(new Set(p.paths.flat()).size,25);assert(p.words.every(w=>w.length===5),p.name)}
const call=(route,b={},token='',now=t)=>play(route,b,token,'local',now)
let a=call('register',{name:'Player_A',region:'AU'}),b=call('register',{name:'Player_B',region:'NZ'})
assert.throws(()=>call('register',{name:'player_a',region:'NZ'}))
assert.throws(()=>call('register',{name:'<script>',region:'X'}))
assert.throws(()=>call('login',{code:'no'}))
assert.throws(()=>call('start'))
assert.equal(call('me',{},a.cookie).earned,0)
assert.equal(a.profile.pearls,1)
let board=call('start',{},a.cookie)
assert(!board.seed&&!board.paths&&!board.words)
assert.deepEqual(board.letters,call('start',{},b.cookie).letters)
const day=board.day
const puzzle=make(0,db.prepare('select seed from puzzles where day=?').get(day).seed)
let second=call('login',{code:a.code})
let move=(user,seq,time,path=puzzle.paths[seq])=>call('move',{seq,path,day},user,t+time)
assert.throws(()=>move(a.cookie,0,0))
assert.throws(()=>move(a.cookie,0,2000,[1,1,2,3,4]))
assert.throws(()=>move(a.cookie,0,2000,[1,2,3,4,24]))
move(a.cookie,0,1000)
assert.equal(call('start',{},second.cookie,t+1500).solved.length,1)
assert.equal(move(a.cookie,0,1600).solved.length,1)
for(let i=1;i<5;i++)move(second.cookie,i,(i+1)*1000)
for(let i=0;i<5;i++)move(b.cookie,i,(i+1)*1000)
assert.equal(move(a.cookie,4,9999).points,9975)
assert.deepEqual(call('ranks',{}).rows.map(r=>r.pos),[1,1])
assert.equal(call('ranks',{region:'AU'}).rows.length,1)
assert.equal(call('ranks',{period:'week'}).rows.length,2)
assert.equal(call('ranks',{period:'previous'},'',t+7*D).rows.length,2)
assert.equal(call('ranks',{},'',t+D).rows.length,0)
assert.equal(call('me',{},a.cookie,t+D).profile.pearls,3)
assert.equal(call('me',{},a.cookie,t+D).profile.clean,1)
assert.equal(call('me',{},a.cookie,t+3*D).profile.streak,1)
assert.throws(()=>call('move',{day},a.cookie,t+D))
call('logout',{},a.cookie)
assert(!call('me',{},a.cookie).profile)
console.log('Server tests passed')
server.listen(0,'127.0.0.1')
await once(server,'listening')
try{
let base='http://127.0.0.1:'+server.address().port
for(let path of ['/','/?daily=12','/manifest.webmanifest','/sw.js','/192.png','/512.png'])assert.equal((await fetch(base+path)).status,200)
let post=(route,b,cookie='')=>fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(b)})
let response=await post('register',{name:'Wave123',region:''})
let cookie=response.headers.get('set-cookie')
assert(cookie.includes('HttpOnly'))
assert.equal((await (await post('me',{},cookie.split(';')[0])).json()).profile.name,'Wave123')
assert.equal((await post('start',{})).status,400)

for(let url of ['/privacy','/terms','/support','/delete'])assert.equal((await fetch(base+url)).status,200)
let mobile=(route,b={},auth='')=>fetch(base+'/api/'+route,{method:'POST',headers:{'content-type':'application/json','x-wordtide-app':'mobile',authorization:'Bearer '+auth},body:JSON.stringify(b)}).then(x=>x.json())
let acc=await mobile('register',{name:'MobileTest',region:'US'})
assert(acc.session);assert.equal((await mobile('me',{},acc.session)).profile.name,'MobileTest')
assert((await mobile('delete',{name:'MobileTest'},acc.session)).deleted)
console.log('Web and mobile HTTP routes passed')
}finally{server.close()}

const fresh=call('register',{name:'CheckUser',region:'US'},'',t+14*D)
const later=(route,b={},tok=fresh.cookie)=>call(route,b,tok,t+14*D)
assert.throws(()=>later('register',{name:'Admin',region:''}))
assert.equal(later('moderate',{name:'Player_B',action:'Report',reason:'Abusive name'}).ok,true)
assert.equal(db.prepare('SELECT COUNT(*) n FROM reports').get().n,1)
assert.equal(later('moderate',{name:'Player_B',action:'Unhide'}).ok,true)
assert.throws(()=>later('recover',{code:'wrong'}))
const rec=later('recover',{code:fresh.backup})
assert(!later('me').profile)
assert.throws(()=>later('login',{code:fresh.code}))
assert.throws(()=>later('recover',{code:fresh.backup}))
const keys=later('rotate',{},rec.cookie)
assert(!later('me',{},rec.cookie).profile)
assert.equal(later('me',{},keys.cookie).profile.name,'CheckUser')
later('start',{},keys.cookie)
assert.throws(()=>later('delete',{name:'wrong'},keys.cookie))
assert(later('delete',{name:'CheckUser'},keys.cookie).deleted)
assert.throws(()=>later('login',{code:keys.code}))
assert.throws(()=>later('recover',{code:keys.backup}))
assert.equal(db.prepare('SELECT COUNT(*) n FROM reports').get().n,0)
console.log('Recovery, revocation, reporting, filters and deletion passed')
const els={}
function el(){return {style:{setProperty(){}},classList:{toggle(){},add(){}},firstChild:{},get textContent(){return this.firstChild.textContent},set textContent(t){this.firstChild.textContent=t},animate(){},querySelectorAll(){return Array.from({length:(this.innerHTML.match(/class="tile"/g)||[]).length},el)},showModal(){},close(){},append(){}}}
global.document={body:{dataset:{}},addEventListener(){},getElementById:id=>els[id]??=el(),createElement:el};global.window={addEventListener(){}};global.localStorage={};global.location={protocol:'file:'}
let s=readFileSync(new URL('./index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
global.setInterval=()=>{}
global.setTimeout=()=>{}
eval(s+`
for(let l=0;l<2;l++)for(let key=0;key<96;key++){
let m=l?'expert':'hard'
data[m]=init(l,key);load(m)
assert.equal(p.words.join('').length,n*n)
assert.equal(new Set(state.paths.flat()).size,n*n)
assert.equal($('slots').innerHTML.includes('?'),!!l)
$('rotate').onclick()
for(let a of state.paths){assert(a.every((v,j)=>!j||near(v,a[j-1])));a.forEach(pick)}
assert(complete(),p.name)
assert.deepEqual(state.moves,p.paths)
}
offline()
assert.equal(mode,'local')
state.paths.forEach(a=>a.forEach(pick))
assert(complete())

console.log('192 practice rounds plus daily passed')
let variants=new Set()
for(let i=0;i<6048;i++){
let h=makeBoard(0,i+10000000)
assert.equal(new Set(h.words).size,5,h.name);assert(h.words.every(w=>w.length===5),h.name)
assert.equal(new Set(h.paths.flat()).size,25)
assert(h.paths.every(a=>a.every((v,j)=>!j||near(v,a[j-1]))))
variants.add(h.name+'-'+h.words.join(':'))
}
assert.equal(variants.size,6048)
for(let i=1;i<=60;i++){
data.stage=i;load('voyage',true)
assert.equal(n,i<=12?4:i<=42?5:6)
assert.equal(p.words.join('').length,n*n,p.name)
for(let a of state.paths)a.forEach(pick)
assert(complete(),p.name)
assert.equal(data.stars[i],3)
}
console.log('6048 themed combinations and all 60 stages passed')
`)

await eval('(async()=>{'+s+`
const user=call('register',{name:'TideRunner',region:'AU'},'',t+10*D)
let now=t+10*D
api=async(route,b)=>call(route,b,user.cookie,now)
await startDaily()
assert.equal(mode,'daily')
const rankedBoard=make(0,db.prepare('SELECT seed FROM puzzles WHERE day=?').get(day+10).seed)
assert.equal(p.words[0],'.....')
for(let i=0;i<5;i++){
$('rotate').onclick()
let route=rankedBoard.paths[i].map(v=>state.order.indexOf(v))
assert.equal(route.map(j=>tiles[j].textContent).join(''),rankedBoard.words[i])
now+=2000
route.forEach(pick)
await Promise.resolve();await Promise.resolve()
assert.equal(state.found.length,i+1)
}
assert(complete());assert.equal(state.points,9950)
online=null;await startDaily();assert(complete());assert.equal(state.points,9950)
console.log('Ranked client and server passed including rotation and resume')
})()`)
