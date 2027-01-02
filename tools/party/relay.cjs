// The real thing: Phoenix relay, a TV page, phones, then a second TV window and a server that forgets the code.
const URL_=process.env.PARTY||'http://localhost:4000/party/index.html';const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true})
const {chromium}=require('playwright');const U=URL_+'';(async()=>{const b=await chromium.launch(),e=[];const tvc=await b.newContext({viewport:{width:1280,height:720}});const watch=p=>{p.on('pageerror',x=>e.push(x.message))}
const tv=await tvc.newPage();watch(tv);await tv.goto(U+'#tv');await tv.waitForFunction(()=>JSON.parse(localStorage['party:tv']||'{}').link?.code,null,{timeout:15000})
const code=await tv.evaluate(()=>JSON.parse(localStorage['party:tv']).link.code);console.log('code',code)
const phones=[];for(const n of ['Jo','Ana','Sam','Bo']){const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();watch(p);await p.goto(U+'#'+code);await p.fill('#name',n);await p.click('.go');phones.push(p);await p.waitForSelector('header')}
const seen=[];phones[0].on('websocket',()=>{});const ids=await Promise.all(phones.map(p=>p.evaluate(()=>localStorage['party:id'])))
console.log('ids leaked to chief page:',await phones[0].evaluate(ids=>ids.slice(1).some(i=>document.documentElement.outerHTML.includes(i)),ids))
await phones[0].click('summary');await phones[0].click('[data-r]:last-child');await phones[0].waitForFunction(()=>/3 here/.test(document.body.innerText));console.log('removed one; last phone says',(await phones[3].innerText('body')).slice(0,50))
await phones[0].click('[data-g=knock]');await tv.waitForTimeout(1500);console.log('tv',(await tv.innerText('body')).replace(/\s+/g,' ').slice(0,90))
const tv2=await tvc.newPage();watch(tv2);await tv2.goto(U+'#tv');await tv2.waitForTimeout(2000)
console.log('old window:',(await tv.innerText('body')).replace(/\s+/g,' ').slice(0,60),'| new:',(await tv2.innerText('body')).replace(/\s+/g,' ').slice(0,60))
await tv.click('button');await tv.waitForTimeout(2500);console.log('taken back:',(await tv.innerText('body')).replace(/\s+/g,' ').slice(0,60),'| second:',(await tv2.innerText('body')).replace(/\s+/g,' ').slice(0,45))
console.log('errors',e);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
