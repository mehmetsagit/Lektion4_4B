'use strict';
const $ = id => document.getElementById(id);
const icons = {
 music:'<path d="M9 17V6l12-3v11M9 10l12-3"/><g fill="currentColor"><ellipse cx="5.8" cy="17.8" rx="3.2" ry="2.7"/><ellipse cx="17.8" cy="14.8" rx="3.2" ry="2.7"/></g>',
 quiet:'<path d="M9 17v-5M9 6l12-3v11M3 3l18 18"/><ellipse cx="5.8" cy="17.8" rx="3.2" ry="2.7" fill="currentColor"/>',
 chat:'<path d="M4 4h16v13H9l-5 4zM8 9h8M8 13h5"/>',
 pencil:'<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M8.9 9a3.1 3.1 0 1 1 4.8 2.6c-1.2.7-1.7 1.1-1.7 2.4M12 17.4h.01"/>',
 sound:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5z" fill="currentColor"/><path d="M15 8q4 4 0 8M18.5 4.5q7.5 7.5 0 15"/>',
 mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
 exit:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
 home:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
 arrow:'<path stroke-width="3" d="M3 12h17m-7-7 7 7-7 7"/>',
 check:'<path stroke-width="3" d="m4 13 5 5 11-12"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 erase:'<path d="M8 5h13v14H8l-6-7zM12 9l6 6m0-6-6 6"/>',
 retry:'<path d="M3 4v6h6M3.4 10a9 9 0 1 1 1 7"/>',
 rays:'<path stroke-width="3" d="m20 7-5-4m3 10-14-1m16 6-7 3"/>'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'}
const titles=['Schreibe die Mehrzahl.','Ordne den Dialog.'];
const covers=['assets/basket.webp','assets/dialog.webp'];
const words=[
 ['die Tomate','die Tomaten','To'],
 ['die Banane','die Bananen','Ba'],
 ['die Kartoffel','die Kartoffeln','Ka'],
 ['der Paprika','die Paprikas','Pa'],
 ['der Apfel','die Äpfel','']
];
const lines=[
 'Frische Tomaten! Frische Äpfel!',
 'Guten Tag!',
 'Guten Tag! Was möchten Sie?',
 'Ich möchte 1 Kilo Tomaten und 2 Äpfel. Wie viel kostet das?',
 '1 Kilo Tomaten kostet 20 TL und die Äpfel kosten 10 TL.',
 'Okay, ich nehme das.',
 'Das macht 30 TL.',
 'Danke schön!',
 'Bitte schön!'
];
const tips=[
 ['Wähle ein leeres Feld und dann einen Buchstaben oder „Tipp“. Ohne Auswahl füllst du das erste freie Feld. Du hast zwei Tipps pro Wort.','Boş kutuya dokun, ardından bir harf seç veya „Tipp“e bas. Seçim yapmazsan ilk boş kutu dolar. Her kelimede iki ipucun var. Silmek için harfe dokun. „Prüfen“ ile kontrol et.'],
 ['Wähle einen Satz oder ziehe ihn in den Dialog. Passt er nicht, wird die Sprechblase rot und der Satz geht zurück.','Repliği seç veya konuşmaya sürükle. Sırası yanlışsa balon kırmızıya döner ve replik sağdaki listeye geri gelir. Yeşil satıcıyı, mor müşteriyi gösterir.']
];
const game=$('game');
let screen='home', audioOn=true, context, index=0, round, order, step=0;
let completed=[false,false],musicOn=true,musicPlayer;
const progressKey='auf-dem-markt.lektion4b.v1';
const hintLimit=2;
function save(){
 const active=round && {keys:round.keys,picks:round.picks,history:round.history,selected:round.selected,solved:round.solved,hints:round.hints,wrong:round.wrong};
 try{
 localStorage.setItem(progressKey,JSON.stringify({index,active,order,step,completed,audioOn,musicOn}));
 }catch{}
}
function validIds(list,size){
 return Array.isArray(list)&&new Set(list).size===list.length&&list.every(id=>Number.isInteger(id)&&id>=0&&id<size);
}
function restore(){
 try{
 const data=JSON.parse(localStorage.getItem(progressKey));
 if(!data)return;
 audioOn=data.audioOn!==false;
 musicOn=data.musicOn!==false;
 completed=[data.completed?.[0]===true,data.completed?.[1]===true];
 if(validIds(data.order,lines.length)&&data.order.length===lines.length&&Number.isInteger(data.step)&&data.step>=0&&data.step<=lines.length){
 order=data.order;step=data.step;
 }
 if(!Number.isInteger(data.index)||data.index<0||data.index>words.length)return;
 index=data.index;
 if(index===words.length||!data.active)return;
 newRound();
 const {keys,picks,solved}=data.active;
 if(!Array.isArray(keys)||keys.length!==14||!keys.every(k=>typeof k==='string'&&/^[a-zÄä]$/.test(k)))return;
 if(!Array.isArray(picks)||picks.length>round.picks.length||!validIds(picks.filter(id=>id!==null&&id!=='hint'),keys.length))return;
 if(picks.filter(id=>id==='hint').length>Math.min(hintLimit,data.active.hints||0))return;
 const pool=keys.slice();
 for(const c of [...round.target].filter((_,i)=>!given(i))){
 const slot=pool.indexOf(c);
 if(slot<0)return;
 pool.splice(slot,1);
 }
 // Older saves only include the filled prefix. Leave all other slots empty.
 round.keys=keys;
 picks.forEach((id,j)=>round.picks[j]=id);
 const selected=data.active.selected;
 if(Number.isInteger(selected)&&round.picks[selected]===null)round.selected=selected;
 const filled=round.picks.flatMap((id,j)=>id===null?[]:[j]);
 const history=data.active.history;
 round.history=validIds(history,round.picks.length)&&history.length===filled.length&&history.every(j=>filled.includes(j))?history:filled;
 if(Number.isInteger(data.active.hints))round.hints=Math.max(0,Math.min(hintLimit,data.active.hints));
 round.solved=solved===true&&[...round.target].every((c,i)=>answer(i)===c);
 if(validIds(data.active.wrong,round.target.length)){
 round.wrong=data.active.wrong.filter(i=>answer(i)&&answer(i)!==round.target[i]);
 }
 }catch{}
}
function syncMusic(){
 const play=musicOn&&!document.hidden&&!$('rotate').open;
 try{
 if(play){
 context ||= new AudioContext();
 if(context.state==='suspended')context.resume().catch(()=>{});
 musicPlayer ||= createMusic(context);
 }
 musicPlayer?.setPlaying(play);
 }catch{musicOn=false;settings()}
}
document.addEventListener('visibilitychange',()=>{if(musicPlayer)syncMusic()});
restore();
function scale(){
 const root=document.documentElement,rotate=$('rotate');
 const touch=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0;
 // Keep the 16:9 stage on classroom displays and desktop course frames.
 const mobile=touch?(innerWidth<=1440||innerHeight<=1024||innerHeight>innerWidth):
  window.self===window.top&&(innerWidth<=760||innerWidth<=960&&innerHeight<=500);
 const portrait=mobile&&innerHeight>innerWidth;
 root.classList.toggle('mobile',mobile);
 root.style.setProperty('--scale',Math.min(innerWidth/1920,innerHeight/1080));
 if(portrait!==rotate.open){
  if(portrait){
   cancelDrag();
   cancelPlacement();
   rotate.showModal();
  }else rotate.close();
  if(musicPlayer)syncMusic();
 }
 if(!portrait)scrollDialogue();
}
function scrollDialogue(){
 const log=$('sequence');
 if(log)log.scrollTop=log.scrollHeight;
 updateScrollIndicator();
}
function updateScrollIndicator(){
 const list=$('choices');
 if(!list)return;
 const panel=list.closest('.talk'),range=list.scrollHeight-list.clientHeight;
 panel.classList.toggle('scrolling',range>1);
 if(range>1){
  panel.style.setProperty('--thumb',100*list.clientHeight/list.scrollHeight+'%');
  panel.style.setProperty('--offset',100*list.scrollTop/range+'%');
 }
}
$('rotate').addEventListener('cancel',event=>event.preventDefault());
addEventListener('resize',scale);
addEventListener('pageshow',scale);
window.visualViewport?.addEventListener('resize',scale);
function shuffled(values){
 const a=values.slice();
 for(let i=a.length-1;i>0;--i){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function sound(type='tap'){
 if(!audioOn || !window.AudioContext)return;
 try{
 context ||= new AudioContext();
 if(context.state==='suspended')context.resume().catch(()=>{});
 const notes={tap:[540],bad:[295,212],hint:[620,790],right:[523,659,784],win:[523,659,784,1047,1319]}[type];
 notes.forEach((hz,i)=>{
 const osc=context.createOscillator(), g=context.createGain(),time=context.currentTime+i*.107;
 osc.type='sine';osc.frequency.value=hz;osc.connect(g).connect(context.destination);
 g.gain.setValueAtTime(.001,time);g.gain.exponentialRampToValueAtTime(.105,time+.012);
 g.gain.exponentialRampToValueAtTime(.0001,time+(type==='tap'?.105:.38));osc.start(time);osc.stop(time+.42);
 });
 }catch{}
}
function configure(id,key,label){
 const el=$(id);el.innerHTML=icon(key);el.setAttribute('aria-label',label);el.title=label;
}
function settings(){
 configure('music',musicOn?'music':'quiet',musicOn?'Musik ausschalten':'Musik einschalten');
 $('music').setAttribute('aria-pressed',musicOn);
 configure('sound',audioOn?'sound':'mute',audioOn?'Effekte ausschalten':'Effekte einschalten');
 $('sound').setAttribute('aria-pressed',audioOn);
 configure('full',document.fullscreenElement?'exit':'full',document.fullscreenElement?'Vollbild verlassen':'Vollbild');
 $('full').hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen;
}
settings();
$('sound').onclick=()=>{audioOn=!audioOn;settings();save();sound()};
$('music').onclick=()=>{musicOn=!musicOn;syncMusic();settings();save()};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('full').title='Vollbild mit F11'}
};
document.addEventListener('fullscreenchange',settings);
$('help').innerHTML=icon('help');$('close').innerHTML=icon('close');
$('help').onclick=()=>{
 $('tips').innerHTML=tips.map(([de,tr],i)=>screen==='word'&&i===1||screen==='talk'&&i===0?'':'<div class="help-row">'+label(i)+'<div><p>'+de+'</p><p lang="tr">'+tr+'</p></div></div>').join('');
 $('instructions').showModal();sound()
};
$('close').onclick=$('ok').onclick=()=>$('instructions').close();
function label(i){return '<span class="label '+(i?'orange':'')+'">'+icon(i?'chat':'pencil')+'</span>'}
function show(page,html,part){
 cancelDrag();
 cancelPlacement();
 screen=page;
 $('stage').classList.toggle('dialogue',page==='talk');
 $('stage').classList.toggle('play',page!=='home');
 $('brand').innerHTML=page==='home'?'<div class="lesson"><span class="flag"></span>Essen macht Freude!</div>':'<button class="round" aria-label="Startseite" title="Startseite" id="back">'+icon('home')+'</button>';
 if($('back'))$('back').onclick=()=>{sound();home()};
 $('heading').innerHTML=part==null?'':'<h1>'+titles[part]+'</h1>';
 game.innerHTML=html;
 game.focus({preventScroll:true});$('announcement').textContent='';
 $('confetti').replaceChildren();
}
function resumeBadge(i){
 const count=i?step:index+Number(Boolean(round?.solved));
 const total=i?lines.length:words.length;
 const active=i?step>0&&step<total:index<total&&(index>0||round?.history.length||round?.hints);
 return active?'<span class="resume">Weiter · '+count+' / '+total+'</span>':'';
}
function home(){
 show('home',`<div class="home">
 <h1 class="hero">${icon('rays')}<span>Auf dem <b>Markt!</b></span>${icon('rays')}</h1>
 <p class="invite">Wähle eine Aufgabe.</p>
 <div class="cards">${titles.map((title,i)=>`<button class="card ${i?'orange':''}" data-action="start" data-i="${i}">
 <span class="photo"><img src="${covers[i]}" alt=""></span>${resumeBadge(i)}
 ${completed[i]?'<span class="done">'+icon('check')+' Geschafft!</span>':''}
 <span class="caption">${title}<span class="arrow">${icon('arrow')}</span></span></button>`).join('')}</div>
 ${(index||round?.history.length||round?.hints||step||completed.some(Boolean))?`<button class="resetAll" data-action="clear">${icon('retry')} Fortschritt zurücksetzen</button>`:''}
 <dialog id="clearModal" aria-labelledby="clearTitle"><h2 id="clearTitle">Fortschritt zurücksetzen?</h2>
 <p lang="tr">İki etkinlikteki ilerlemen silinecek. Baştan başlamak istiyor musun?</p>
 <div class="row">${button('cancel','Abbrechen','close','action alt')}${button('confirm','Zurücksetzen','retry')}</div></dialog></div>`);
}
function start(i,fresh=false){
 syncMusic();
 if(i===0){
 if(fresh||index===words.length){index=0;round=null}
 if(!round)newRound();
 wordPage()
 }else{
 if(fresh||!order||step===lines.length){
 step=0;
 do{order=shuffled(lines.map((_,i)=>i))}while(order.some((id,i)=>id===i));
 }
 talkPage()
 }
 save();
}
function progress(n,count){
 return `<div class="progress">${Array.from({length:count},(_,i)=>'<i class="'+(i<n?'past':i===n?'active':'')+'"></i>').join('')}<span>${Math.min(n+1,count)} / ${count}</span></div>`
}
function button(action,name,key,style='action'){
 return `<button class="${style}" data-action="${action}">${key!=='arrow'?icon(key):''}${name}${key==='arrow'?icon(key):''}</button>`
}
function feedback(message='',bad=false){
 $('msg').className='feedback'+(bad?' error':'');
 $('msg').innerHTML=(message?icon(bad?'retry':'check'):'')+message;
 $('announcement').textContent=message;
}
function shake(el){el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}
function newRound(){
 const [,plural,prefix]=words[index],target=plural.replace(' ','');
 const missing=[...target.slice(0,3),...target.slice(3+prefix.length)];
 const extras=shuffled([...'snruoetmadilfkpbä'].filter(x=>!target.toLowerCase().includes(x))).slice(0,14-missing.length);
 round={target,prefix,keys:shuffled([...missing,...extras]),picks:Array(missing.length).fill(null),selected:null,history:[],solved:false,wrong:[],hints:0};
}
function wordPage(){
 const pos=(index%3*50)+'% '+(index>2?100:0)+'%';
 show('word',`<div class="task panel"><section class="singular"><div class="product" style="--pos:${pos}"></div>
 <p class="eyebrow">Einzahl</p><h2>${words[index][0]}</h2></section>
 <section class="plural">${progress(index,5)}<h2 class="eyebrow">Mehrzahl</h2>
 <div class="slots" id="slots"></div><div class="feedback" id="msg"></div>
 <div class="keys" id="keys">${round.keys.map((k,i)=>`<button class="key" data-action="key" data-i="${i}">${k}</button>`).join('')}</div>
 <div class="tools" id="tools"><button class="tool" data-action="hint">Tipp</button>${button('erase','Löschen','erase','tool')}${button('check','Prüfen','check')}</div>
 </section></div>`,0);
 updateLetters();
 if(round.solved)wordSuccess();
}
function given(i){return i>=3&&i<3+round.prefix.length}
function offset(i){return i<3?i:i-round.prefix.length}
function expected(slot){return round.target[slot<3?slot:slot+round.prefix.length]}
function answer(i){
 const pick=round.picks[offset(i)];
 return given(i)||pick==='hint'?round.target[i]:round.keys[pick];
}
function nextSlot(){return round.selected??round.picks.indexOf(null)}
function selectSlot(j){
 if(round.solved||round.picks[j]!==null)return;
 round.selected=round.selected===j?null:j;
 round.skip='';
 updateLetters();
 $('slots').querySelector('[data-i="'+j+'"]').focus({preventScroll:true});
}
function isFull(){return nextSlot()===-1}
function updateLetters(){
 save();
 const r=round;
 $('slots').innerHTML=[...r.target].map((letter,i)=>{
 const value=answer(i),j=offset(i);
 const state=r.solved?'correct':given(i)?'given':r.wrong.includes(i)?'wrong':value?'filled':nextSlot()===j?'current':'';
 if(!value)return `<button class="slot empty ${state}" aria-label="Feld ${i+1}" aria-pressed="${r.selected===j}" data-action="select" data-i="${j}"></button>`;
 return value&&!given(i)&&!r.solved?`<button class="slot ${state}" aria-label="${value} entfernen" data-action="remove" data-i="${j}">${value}</button>`:`<span class="slot ${state}">${value||''}</span>`
 }).join('');
 document.querySelectorAll('.key').forEach((b,i)=>{b.disabled=r.picks.includes(i)||isFull()});
 const hintButton=document.querySelector('[data-action="hint"]'),left=hintLimit-r.hints;
 hintButton.disabled=!left||isFull();
 hintButton.setAttribute('aria-label',left===0?'Tipp, keine mehr verfügbar':isFull()?'Tipp, kein leeres Feld':left===1?'Tipp, noch einer verfügbar':'Tipp, noch zwei verfügbar');
 document.querySelector('[data-action="erase"]').disabled=!r.history.length;
 document.querySelector('[data-action="check"]').disabled=!isFull();
}
function clearSlot(slot){
 const key=round.picks[slot];
 round.picks[slot]=null;
 round.wrong=round.wrong.filter(i=>offset(i)!==slot);
 round.history=round.history.filter(j=>j!==slot);
 // Reserve the returned tile if a hint already shows that letter elsewhere.
 const waiting=round.picks.findIndex((id,j)=>id==='hint'&&expected(j)===round.keys[key]);
 if(waiting!==-1)round.picks[waiting]=key;
}
function enterLetter(i,slot=nextSlot(),tone='tap'){
 if(round.solved||round.picks[slot]!==null)return;
 if(i!=='hint'&&(!Number.isInteger(i)||!round.keys[i]||round.picks.includes(i)))return;
 round.selected=null;
 round.picks[slot]=i;
 round.history.push(slot);
 round.skip='';feedback();updateLetters();sound(tone);
}
function removeLetter(i){
 if(round.solved||!round.history.length)return;
 clearSlot(i===-1?round.history.at(-1):i);
 round.skip='';feedback();updateLetters();sound();
}
function hint(){
 const slot=nextSlot();
 if(round.solved||round.hints>=hintLimit||slot<0)return;
 const key=round.keys.findIndex((k,j)=>k===expected(slot)&&!round.picks.includes(j));
 // A misplaced tile must stay put, even when it is the only copy of this letter.
 round.hints++;
 enterLetter(key===-1?'hint':key,slot,'hint');
}
function check(){
 if(round.solved||!isFull())return;
 round.wrong=[...round.target].map((v,i)=>answer(i)===v?-1:i).filter(i=>i>=0);
 if(round.wrong.length){
 updateLetters();feedback('Versuch es noch einmal!',true);shake($('slots'));sound('bad');return;
 }
 round.solved=true;updateLetters();wordSuccess();sound('right');
}
function wordSuccess(){
 feedback('Richtig!');
 $('keys').className='stack';$('keys').innerHTML='<h2>'+words[index][1]+'</h2>';
 $('tools').innerHTML=button('next',index===4?'Ergebnis':'Weiter','arrow');
}
function advance(){
 if(!round.solved)return;
 index++;round=null;
 if(index===words.length){finish(0);return}
 newRound();wordPage();sound()
}
function talkPage(){
 show('talk',`<section class="talk">
 <div class="instruction"><h1>Ordne den Dialog.</h1>
 <div class="meter"><div><i id="fill"></i></div><b id="count"></b></div>
 <button class="refresh" data-action="reset" title="Neu starten" aria-label="Neu starten">${icon('retry')}</button></div>
 <div class="conversation"><div class="people"><span>Verkäufer</span><span>Kunde</span></div>
 <div id="sequence" role="log" aria-label="Einkaufsdialog"></div></div>
 <div id="choices">${order.map(i=>`<button class="choice role${i%2}${lines[i].length>40?' long':''}" data-action="sentence" data-i="${i}"><b>${i%2?'Kunde':'Verkäufer'}</b><span>${lines[i]}</span></button>`).join('')}</div>
 <div id="mistake" role="status"></div></section>
 <dialog id="talkModal" aria-labelledby="modalTitle"></dialog>`);
 $('brand').insertAdjacentHTML('beforeend','<div class="crumb">der Einkaufsdialog</div>');
 $('choices').addEventListener('scroll',updateScrollIndicator,{passive:true});
 drawTalk();
}
function drawTalk(){
 $('count').textContent=step+' / '+lines.length;
 $('fill').style.width=100*step/lines.length+'%';
 $('sequence').innerHTML=lines.slice(0,step).map((s,i)=>`<div class="bubble role${i%2}">${s}</div>`).join('');
 if(step<lines.length){
 $('sequence').insertAdjacentHTML('beforeend',`<div class="bubble pending role${step%2}" aria-label="${step%2?'Kunde':'Verkäufer'}">…</div>`);
 for(const b of $('choices').children){
 if(+b.dataset.i<step&&!b.disabled){
 b.disabled=true;b.classList.add('used');b.innerHTML=icon('check');b.setAttribute('aria-label','Richtig');
 }
 }
 }else{
 $('choices').className='review';
 $('choices').innerHTML='<img alt="" src="'+covers[1]+'">'+button('home','Zur Übersicht','arrow');
 }
 scrollDialogue();
}
let placement,drag;
function cancelPlacement(){
 if(!placement)return;
 const {timer,button,content,bubble,keyboard}=placement;
 clearTimeout(timer);
 placement=null;
 bubble.remove();
 button.innerHTML=content;
 button.classList.remove('inTransit');
 button.disabled=false;
 $('mistake').textContent='';
 drawTalk();
 if(keyboard)button.focus();
}
function choose(i){
 if(i<step||screen!=='talk')return;
 if(placement?.warning)cancelPlacement();
 if(placement)return;
 const keyboard=document.activeElement.matches('.choice:focus-visible');
 const button=document.querySelector('.choice[data-i="'+i+'"]');
 const bubble=$('sequence').querySelector('.pending');
 placement={button,content:button.innerHTML,bubble,keyboard};
 button.disabled=true;
 button.classList.add('inTransit');
 button.textContent='…';
 bubble.className='bubble role'+(i%2)+' arrived';
 bubble.removeAttribute('aria-label');
 bubble.textContent=lines[i];
 scrollDialogue();
 // Give both clicks and drops the same visible placement before feedback.
 placement.timer=setTimeout(()=>evaluatePlacement(i),340);
}
function evaluatePlacement(i){
 const {button,bubble,keyboard}=placement;
 if(i!==step){
 placement.warning=true;
 bubble.classList.add('misplaced');
 shake(bubble);sound('bad');
 $('mistake').textContent='Versuch es noch einmal!';
 placement.timer=setTimeout(cancelPlacement,1550);
 return;
 }
 placement=null;
 button.disabled=false;
 button.classList.remove('inTransit');
 step++;drawTalk();
 if(step===lines.length){
 completed[1]=true;save();sound('win');talkModal(true);
 }else{
 save();
 if(keyboard)document.querySelector('.choice:enabled').focus();
 sound('right');
 }
}
function talkModal(won){
 cancelPlacement();
 const modal=$('talkModal');
 modal.innerHTML=`<button class="round dismiss" data-action="dismiss" aria-label="Schließen">${icon('close')}</button>
 <div class="emblem">${icon(won?'check':'retry')}</div>
 <h2 id="modalTitle">${won?'Super gemacht!':'Neu starten?'}</h2>
 ${won?'<p>der Einkaufsdialog · 9 von 9 richtig</p>':'<p lang="tr">Diyaloğu baştan başlatmak istiyor musun?</p>'}
 <div class="row">${button('dismiss',won?'Lösungen':'Abbrechen',won?'check':'close','action alt')}
 ${won?button('home','Zur Übersicht','arrow'):button('restart','Neu starten','retry')}</div>`;
 modal.showModal();
 modal.querySelector('.action:last-child').focus();
 if(won){
 const particles=document.createElement('div');
 particles.id='sparkles';modal.append(particles);celebrate(particles);
 }
}
function cancelDrag(){
 if(!drag)return;
 drag.button.classList.remove('moving');
 drag.ghost?.remove();
 document.querySelector('.pending')?.classList.remove('over');
 drag=null;
}
game.addEventListener('pointerdown',e=>{
 const button=e.target.closest('.choice:enabled');
 if(button&&placement?.warning)cancelPlacement();
 if(placement)return;
 if(button&&e.isPrimary&&e.button===0&&!drag){
 button.removeEventListener('click',suppressClick,true);
 drag={button,x:e.clientX,y:e.clientY,id:e.pointerId};
 button.setPointerCapture(e.pointerId);
 }
});
function insideChat(e){
 const box=document.querySelector('.conversation').getBoundingClientRect();
 return e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;
}
game.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 if(!drag.ghost){
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
 if(e.pointerType==='touch'&&Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x))return;
 const ghost=document.createElement('div');
 ghost.className='ghost';ghost.textContent=drag.button.querySelector('span').textContent;
 $('stage').append(ghost);drag.ghost=ghost;drag.button.classList.add('moving');
 }
 const rect=$('stage').getBoundingClientRect(),scale=rect.width/$('stage').offsetWidth;
 drag.ghost.style.left=(e.clientX-rect.left)/scale+'px';
 drag.ghost.style.top=(e.clientY-rect.top)/scale+'px';
 document.querySelector('.pending')?.classList.toggle('over',insideChat(e));
});
game.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 const {button,ghost}=drag;
 cancelDrag();
 if(ghost){
 // Ignore only the synthetic click following this drag.
 button.addEventListener('click',suppressClick,{capture:true,once:true});
 setTimeout(()=>button.removeEventListener('click',suppressClick,true),400);
 if(insideChat(e))choose(+button.dataset.i);
 }
});
function suppressClick(e){if(e.detail)e.stopPropagation()}
game.addEventListener('pointercancel',cancelDrag);
game.addEventListener('lostpointercapture',cancelDrag);
function celebrate(layer=$('confetti')){
 layer.innerHTML=Array.from({length:80},(_,i)=>`<i style="left:${Math.random()*97}%;background:${['#ffd046','#f67547','#61d296','#fff9cb'][i%4]};animation-delay:${Math.random()*.9}s"></i>`).join('');
}
function finish(i){
 completed[i]=true;save();
 const all=completed.every(Boolean);
 const title=all?'Alles geschafft!':'Sehr gut!';
 const detail=i===0?'Du hast alle 5 Pluralformen gefunden.':'Du hast alle 9 Sätze richtig geordnet.';
 const review=i===0?words.map(([a,b])=>'<div class="result-line"><b>'+a+'</b>'+icon('arrow')+'<b>'+b+'</b></div>').join(''):'';
 show('result',`<section class="summary panel"><div class="prize"></div><h2>${title}</h2><p>${detail}</p>${review}
 <div class="row">${button('again','Noch einmal','retry','action alt')}${i===0?button('goTalk','Weiter zum Dialog','arrow'):all?button('home','Startseite','home'):button('goWord','Weiter zur Mehrzahl','arrow')}</div></section>`,i);
 game.dataset.result=i;celebrate();sound('win');
}
game.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const i=+b.dataset.i;
 const actions={
 clear:()=>$('clearModal').showModal(),cancel:()=>$('clearModal').close(),
 confirm:()=>{
 $('clearModal').close();index=step=0;round=order=null;completed=[false,false];save();home();
 },
 start:()=>{sound();start(i)},key:()=>enterLetter(i),select:()=>selectSlot(i),remove:()=>removeLetter(i),erase:()=>removeLetter(-1),
 hint,check,next:advance,sentence:()=>choose(i),reset:()=>talkModal(false),
 dismiss:()=>$('talkModal').close(),restart:()=>{$('talkModal').close();start(1,true)},
 again:()=>start(+game.dataset.result,true),goTalk:()=>start(1),goWord:()=>start(0),home
 };
 actions[b.dataset.action]?.()
});
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 if(e.key==='Escape'&&screen!=='home'&&!document.fullscreenElement){home();return}
 if(screen!=='word')return;
 if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();round.solved?advance():check();return}
 if(round.solved)return;
 if(e.key==='Backspace'){e.preventDefault();removeLetter(-1);return}
 if(/^[a-zäİı]$/i.test(e.key)){
 const k=e.key.replace(/[İı]/,'i').toLowerCase();
 // In Paprikas the first missing letter repeats the initial P.
 const pos=nextSlot();
 if(round.selected===null&&index===3&&pos===4&&round.history.length===4&&round.history.at(-1)===3&&answer(5)==='p'&&k==='a'){removeLetter(3);return}
 if(round.selected===null&&index!==3&&pos===3&&round.prefix&&k===round.prefix[0].toLowerCase()){round.skip=round.prefix[1];return}
 if(pos===3&&round.skip===k){round.skip='';return}
 round.skip='';
 const j=round.keys.findIndex((v,n)=>v.toLowerCase()===k&&!round.picks.includes(n));
 if(j>=0)enterLetter(j);else if(!isFull()){shake($('keys'));sound('bad')}
 }
});
home();
scale();
