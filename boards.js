const packs=[
`At the beach:shore waves shell sunny coast
Night sky:stars comet orbit lunar space
Into the woods:trees trail grove leaves moss
Fresh fruit:apple grape melon peach mango
On the menu:bread pasta steak salad fries
Heavy weather:storm cloud windy rainy flood
At the wheel:drive wheel brake speed tyres
In the band:piano drums brass flute voice
Bookshop:novel pages story print words
Winter break:frost scarf boots chilly snow
Film set:scene actor props stunt movie
Riverside:water trout heron reeds stone
Kitchen shelf:flour sugar spice sauce honey
Beneath the sea:shark coral whale squid ocean
Magic show:spell trick magic wand rabbit
Out on deck:boats sails ropes knots cargo
Stage lights:stage dance music crowd seats
Get moving:climb sprint jump march skate
Dawn chorus:robin eagle raven finch goose
Hidden treasure:coins chest jewels gold vault
At the office:chair paper files mouse desks
In the garden:plant roots bloom grass seeds
City streets:shops roads signs taxis buses
Around the world:earth north south globe atlas
Sweet shop:candy fudge sweet sugar taffy
Deep in the cave:rocks caves bats tunnel light
High country:ridge slope peaks rocky trail
Puzzle box:clues solve logic brain think
Game day:score match coach teams field
In the studio:paint brush easel paper frame
Clockwork:hours alarm watch clock hands
Wild kingdom:tiger zebra panda horse otter`,
`Open water:anchor sailor island voyage vessel breeze
In the bakery:butter pastry cookie muffin loaves crumbs
Animal tracks:rabbit badger monkey donkey jaguar lizard
Summer garden:flower garden petals pollen leaves branch
At the airport:flight runway ticket travel pilot baggage
Stargazing:planet galaxy rocket meteor saturn cosmos
Winter escape:frozen gloves jacket resort slopes winter
On the stage:rhythm singer guitar melody lyrics chorus
By the shore:pebble castle shells sunset gentle breeze
In the library:author covers novels copies reader volume
Adventure:explore quest danger jungle hidden secret
In the city:street bridge subway market square towers
Cryptic clues:riddle puzzle answer reason cipher clever
Colour wheel:yellow orange purple violet indigo silver
In the kitchen:carrot garlic pepper tomato celery potato
Weather report:clouds storms shower thunder sunny breeze`].map(s=>s.trim().split('\n').map(row=>{let [name,w]=row.split(':');return {name,words:w.toUpperCase().split(' ')}}))

function parsePack(text){return text.split('\n').map(row=>{let [name,line]=row.split(':');return {name,words:line.toUpperCase().split(' ')}})}
packs.push(parsePack(`Low tide:sand wave surf tide
Warm up:camp fire tent hike
Orchard:pear lime plum kiwi
After dusk:moon star dark dusk
Trailhead:path boot peak rock
On deck:sail ship mast crew
Snow day:snow sled cold coat
Forest:pine tree moss fern
Reef:fish crab kelp reef
In bloom:rose seed soil weed
Storm:rain wind hail mist
Lakeside:boat duck reed swan`))
const banks=parsePack(`Harbour:boats ropes masts shore ships winds sails docks buoys stern
Fruit stand:apple melon peach grape mango guava lemon berry prune pears
At the café:bread cream toast latte sugar cakes mocha beans plate spoon
After dark:night stars lunar comet orbit space venus earth pluto moons
Outdoors:trail rocks trees weeds ferns grass ponds river woods shade
Ocean life:whale shark squid coral skate seals crabs trout clams prawn
House party:dance music decor chips games songs party crowd pizza punch
Bookshop:novel books print pages story genre prose words cover shelf
Stadium:teams field match coach score games crowd track goals seats
Rainy day:cloud winds storm flood water muddy drops boots misty coats
Winter:frost boots scarf lodge slope chill snowy glove coats hills
Safari:tiger zebra rhino lions hippo snake hyena birds herds grass
Kitchen:knife plate spoon glass table stove forks bowls flour spice
Art class:paint brush frame paper easel chalk shade lines board craft
Office:chair paper phone desks clips notes files mouse books clock
Mountain:climb trail peaks ridge rocks trees slope birds river views
Bakery:yeast flour dough cakes rolls bread cream tarts sugar icing
Music:drums piano flute brass chord notes songs stage sound voice
Airport:plane pilot wings cabin seats gates crews board delay tower
Garden:roots seeds plant grass trees bloom stems vines roses hedge
On the road:wheel speed drive brake roads lanes signs truck tyres motor
School:class books exams study maths learn teach grade ruler desks
City life:shops roads buses taxis train tower hotel plaza parks malls
Theatre:plays stage actor scene seats drama props dance roles music`)
function makeBoard(level,key){
let n=level===2?4:level+5,pack=packs[level],p=pack[(key*13)%pack.length],seed=key>>>0
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
if(level===0&&key>=10000000&&typeof banks!=='undefined'){
let id=(key-10000000)%(banks.length*252),group=banks[Math.floor(id/252)]
let pick=id%252,words=[]
for(let i=0;i<1024;i++){if(i.toString(2).split('1').length===6&&pick--===0){words=group.words.filter((_,j)=>i&(1<<j));break}}
p={name:group.name,words}}
let all=Array.from({length:n*n},(_,i)=>i),adj=all.map(a=>all.filter(b=>Math.max(Math.abs(a%n-b%n),Math.abs(Math.floor(a/n)-Math.floor(b/n)))===1))
let route=[],used=new Set(),budget=3000
function walk(i){
if(--budget<0)return false
route.push(i);used.add(i)
if(route.length===n*n)return true
let options=adj[i].filter(j=>!used.has(j)).map(j=>[j,adj[j].filter(k=>!used.has(k)).length+rand()*2]).sort((a,b)=>a[1]-b[1])
for(let [j] of options)if(walk(j))return true
route.pop();used.delete(i);return false}
if(!walk(Math.floor(rand()*all.length)))route=all.map(i=>Math.floor(i/n)%2?i+n-1-2*(i%n):i)
return {...p,n,paths:p.words.map(w=>route.splice(0,w.length))}}


