// A table of real phone screens and a TV that somebody can play by command. Time waits for the player.
//   node playtest.cjs open <seat-number 1-9> <game> <players 3-4>   start a fresh table
//   node playtest.cjs look <n>                 photograph TV and phones to out/<n>.png, and print each phone's text
//   node playtest.cjs type <n> <Player> "<text>" [which box, from 0]   type and send
//   node playtest.cjs tap <n> <Player> "<button text>"  press a button (first one containing the text)
//   node playtest.cjs drag <n> <Player> x y [x y ...]   touch the map, pointer or paper there (0..1 across, 0..1 down), dragging through each point; put / between strokes when drawing
//   node playtest.cjs wait <n> <seconds>       watch the TV go by
//   node playtest.cjs timeup <n>               the clock runs out
//   node playtest.cjs tv <n> <file.png>       photograph only the TV
//   node playtest.cjs close <n>
const URL_=process.env.PARTY||'http://localhost:4000/party/index.html';const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true})
const {chromium}=require('playwright');const {spawn}=require('child_process');const D=OUT;
(async()=>{const [,,cmd,n,...a]=process.argv,port=9300+ +n
if(cmd==='open'){const c=spawn(chromium.executablePath(),['--headless','--no-sandbox','--remote-debugging-port='+port,'--user-data-dir='+D+'prof'+n+'-'+Date.now(),'--window-size=1500,1650'],{detached:true,stdio:'ignore'});c.unref();require('fs').writeFileSync(D+n+'.pid',''+c.pid);await new Promise(r=>setTimeout(r,2500))}
const b=await chromium.connectOverCDP('http://127.0.0.1:'+port),ctx=b.contexts()[0];let p=ctx.pages()[0]||await ctx.newPage()
if(cmd==='open'){await p.setViewportSize({width:1500,height:1650});await p.goto(`${URL_}?n=${a[1]||4}#look`);await p.waitForFunction(()=>globalThis.party?.h.table.state.players.length>2,null,{timeout:20000});await p.evaluate(g=>{party.h.do('start',{game:g});setInterval(()=>{const t=party.h.table;if(t.state.phase==='play'&&!globalThis.upnow&&t.waiting(Date.now()).length)t.state.due=Date.now()+(t.state.span||60000)},300)},a[0]);await p.waitForTimeout(1500)}
const phone=async who=>{const all=await p.$$('.phone');for(const f of all){const h=await f.$('header b');if(h&&(await h.innerText()).toLowerCase()===who.toLowerCase())return f}throw new Error('No phone called '+who)}
if(cmd==='type'){const f=await phone(a[0]),t=(await f.$$('textarea,input'))[+(a[2]||0)];if(!t)throw new Error('Nothing to type in');await t.fill(a[1]);const g=await t.evaluateHandle(e=>e.closest('form').querySelector('.go'));await g.click()}
if(cmd==='tap'){const f=await phone(a[0]);let hit;for(const x of await f.$$('button'))if((await x.innerText()).toLowerCase().includes(a[1].toLowerCase())){hit=x;break}if(!hit)throw new Error('No button like that');await hit.click({timeout:4000})}
if(cmd==='drag'){const f=await phone(a[0]),z=await f.$('.pad,.point,canvas');if(!z)throw new Error('Nothing to touch');await z.scrollIntoViewIfNeeded();const strokes=a.slice(1).join(' ').split('/');for(const s of strokes){const v=s.trim().split(/\s+/).map(Number),r=await z.boundingBox();const at=i=>[r.x+v[i]*r.width,r.y+v[i+1]*r.height];await p.mouse.move(...at(0));await p.mouse.down();for(let i=2;i<v.length;i+=2)await p.mouse.move(...at(i),{steps:8});await p.waitForTimeout(90);await p.mouse.up()}}
if(cmd==='tv'){await (await p.$('.tv')).screenshot({path:a[0]});console.log('saved');process.exit()}
if(cmd==='wait')await p.waitForTimeout(Math.min(30,+a[0])*1000)
if(cmd==='timeup'){// The phones have to hear how little time is left, because they send unfinished work just before the end.
await p.evaluate(()=>{globalThis.upnow=true;const t=party.h.table.state;t.due=Date.now()+1500;for(const q of t.players)party.h.handlers.message(q.id,{t:'hello'})});await p.waitForTimeout(2100);await p.evaluate(()=>{globalThis.upnow=false})}
if(cmd==='close'){await b.close().catch(()=>{});process.kill(+require('fs').readFileSync(D+n+'.pid','utf8'));process.exit()}
await p.waitForTimeout(700);await p.screenshot({path:D+n+'.png'});for(const f of await p.$$('.phone'))console.log('['+(await f.innerText()).replace(/\s*\n\s*/g,' | ')+']')
console.log('TV: '+(await p.innerText('.tv')).replace(/\s*\n\s*/g,' | '),'\npicture:',D+n+'.png');process.exit()})().catch(e=>{console.log('Could not:',e.message.split('\n')[0]);process.exit(1)})
