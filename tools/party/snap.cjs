// node snap.cjs <game|lobby> <players> <outprefix> [everyNthStep]: plays with bots in #look and photographs each new moment.
const URL_=process.env.PARTY||'http://localhost:4000/party/index.html';const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true})
const {chromium}=require('playwright');(async()=>{
const [,,game,n='4',out='/tmp/x',limit='40']=process.argv
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:1420}}),errs=[]
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()))
await p.goto(`${URL_}?n=${n}#look`);await p.waitForFunction(()=>globalThis.party?.h.table.state.players.length>=3,null,{timeout:20000})
await p.screenshot({path:out+'-lobby.png'})
if(game!='lobby'){await p.evaluate(g=>party.h.do('start',{game:g}),game);let last='',i=0
for(let k=0;k<900&&i<+limit;k++){const st=await p.evaluate(()=>{const t=party.h.table.state;return t.phase+':'+(t.phase=='play'?t.s.step+'/'+(party.h.table.tv().key??t.stepNo):'')})
if(st!=last){last=st;await p.waitForTimeout(1300);await p.screenshot({path:`${out}-${String(i++).padStart(2,'0')}-${st.replace(/[^a-z0-9]+/gi,'_').slice(0,40)}.png`});}
if(st.startsWith('over'))break
await p.evaluate(()=>{party.round();const t=party.h.table;if(t.state.phase=='play'&&!t.waiting(Date.now()).length&&t.state.due)t.state.due=Math.min(t.state.due,Date.now()+400)});await p.waitForTimeout(150)}}
console.log(errs.length?'ERRORS '+[...new Set(errs)].join('\n'):'no errors');await b.close()})()
