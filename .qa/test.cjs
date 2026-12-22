const {chromium}=require('playwright'),sharp=require('sharp'),path=require('path'),url=require('url'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
p.setDefaultTimeout(4000);
p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
await p.evaluate(()=>document.fonts.ready);
await p.context().setOffline(true);
async function shot(name){
 await p.waitForTimeout(460);
 assert(await p.evaluate(()=>[...document.querySelectorAll('button')].every(e=>{if(!e.offsetWidth)return true;let r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth})),name);
 let data=await p.screenshot();
 await sharp(data).resize(1060).png().toFile('.qa/'+name+'.png');
 if(name==='home')await sharp(data).jpeg({quality:92}).toFile('.qa/menu.jpg');
 console.log(name,await p.evaluate(()=>[...document.querySelectorAll('.talk,.choice,.conversation,.bubble,.caption,.slots,.tools,dialog[open],.task,.board,.summary,.card,.key')].filter(e=>e.scrollWidth-e.clientWidth>2||e.scrollHeight-e.clientHeight>2).map(e=>e.className)));
}
const act=(a,i)=>p.locator('[data-action="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')).click();
await shot('home');
await p.click('#help');await shot('tips');await p.click('#ok');
await act('start',0);await shot('word');
await act('key',0);await act('erase');
await p.keyboard.type('eidmaten');await act('check');await shot('wrong');
await act('hint');await p.keyboard.press('Backspace');
for(const [i,w] of ['dieTomaten','dieBananen','dieKartoffeln','diePaprikas','dieÄpfel'].entries()){
 if(i===2)await shot('long');
 if(i===4){await p.keyboard.type('die');await p.getByText('Ä',{exact:true}).click();await p.keyboard.type('pfel')}
 else await p.keyboard.type(w);
 console.log(await p.locator('#slots').textContent());
 await act('check');if(!i)await shot('success');await act('next');
}
await shot('result');await act('goTalk');await shot('talk');
await act('sentence',4);await shot('wrongtalk');
assert.equal(await p.locator('#count').innerText(),'0 / 9');
await act('sentence',0);await act('reset');await p.click('#talkModal .action.alt');
assert.equal(await p.locator('#count').innerText(),'1 / 9');
await act('reset');await act('restart');
await p.locator('[data-i="0"]').dragTo(p.locator('.conversation'));
assert.equal(await p.locator('#count').innerText(),'1 / 9');
for(let i=1;i<9;i++){
 await act('sentence',i);
 if(i===1){await shot('two');await p.screenshot({path:'.qa/2b.png'})}
 if(i===3){await p.click('#back');await act('start',1)}
 if(i===7)await shot('eight');
}
await shot('win');await p.click('#talkModal .action.alt');await shot('done');await p.click('#choices .action');
assert.equal(await p.locator('.done').count(),2);
await p.setViewportSize({width:1280,height:720});await shot('small');await p.click('#help');await shot('helpsmall');await p.click('#close');
await act('start',1);await shot('smalltalk');assert.deepEqual(errors,[])
await p.click('#back');await act('start',0);
await p.setViewportSize({width:1366,height:768});await shot('tablet');
for(const s of ['diematen','dienanen','diertoffeln','dieprikas','dieÄpfel']){
 for(const k of s)await p.locator('.key:enabled').filter({hasText:new RegExp('^'+k+'$')}).first().click({timeout:2000});
 await act('check');await act('next');
}
await act('again');await p.click('#sound');await p.click('#full');await p.waitForTimeout(400);console.log('fullscreen',await p.evaluate(()=>!!document.fullscreenElement));await p.click('#full');
assert.deepEqual(errors,[]);console.log('PASS')
}finally{await browser.close()}
})()

