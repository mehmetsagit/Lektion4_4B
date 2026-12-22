"use strict";

// An original 32-bar instrumental loop. Render each pitch once, then mix the
// score into a seamless buffer. Playback needs no downloads or timing timers.
function createMusic(ctx){
  const rate=24000, beat=60/100, bar=4*beat, bars=32;
  const buffer=ctx.createBuffer(2,rate*bar*bars,rate);
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  const samples=new Map();
  const tau=2*Math.PI;
  function sample(voice,note){
    const key=voice+note;
    if(samples.has(key))return samples.get(key);
    const frequency=440*2**((note-69)/12);
    const duration={keys:1.55,bass:1.05,bell:1.25,brush:.11,wood:.09}[voice];
    const data=new Float32Array(rate*duration);
    let last=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate, p=tau*frequency*t;
      let value;
      if(voice==='keys'){
        const s=p+.22*Math.exp(-9*t)*Math.sin(2*p);
        value=(Math.sin(s)+.45*Math.sin(s*1.002)+.16*Math.sin(2*s))*Math.exp(-3.7*t);
      }else if(voice==='bass'){
        value=(Math.sin(p)+.29*Math.sin(2*p)+.10*Math.sin(3*p))*Math.exp(-3.8*t);
      }else if(voice==='bell'){
        value=Math.sin(p)*Math.exp(-4.8*t)+.27*Math.sin(p*2)*Math.exp(-10*t)
          +.12*Math.sin(p*4.01)*Math.exp(-27*t);
      }else if(voice==='wood'){
        value=(Math.sin(p)+.25*Math.sin(p*1.5))*Math.exp(-58*t);
      }else{
        const noise=Math.random()-.5;
        value=(noise-last)*Math.exp(-32*t);
        last=noise;
      }
      const attack=voice==='keys' ? .018 : voice==='bass' ? .012 : .004;
      data[i]=value*Math.min(1,t/attack,(duration-t)/.04);
    }
    samples.set(key,data);
    return data;
  }
  function add(voice,note,start,gain,pan=0){
    const data=sample(voice,note), at=Math.round(start*rate);
    for(let i=0;i<data.length;i++){
      const pos=(at+i)%left.length, v=data[i]*gain;
      left[pos]+=v*(1-pan);
      right[pos]+=v*(1+pan);
    }
  }
  // Bass, fifth and three-note electric piano voicings.
  const chords={
    C:[48,43,55,59,64], F:[41,48,57,60,64], Em:[40,47,55,59,62],
    Am:[45,40,55,60,64], Dm:[38,45,53,57,60], G:[43,38,53,59,62],
    D:[38,45,54,60,64], C6:[48,43,55,57,64]
  };
  const changes=('C F Em Am Dm G C6 G C F Em Am Dm G C6 C6 '+
    'F Em Dm C6 F Em D G C F Em Am Dm G C6 G').split(' ');
  // Each pair specifies the beat and pitch of a softly struck wooden bar.
  const melody=[
    [0,67,1,64,1.5,62,2,60,3.5,64], [0,65,1.5,69,3,67],
    [0,64,1,62,2.5,59], [0,60,2.5,64], [0,65,1.5,62,2,65,3,69],
    [0,67,2,62], [0,60,1.5,64,2.5,67], [],
    [0,67,1,64,1.5,62,2,60,3.5,64], [0,65,2,69,3,72],
    [0,71,1,67,2.5,64], [0,69,2,67], [0,65,1,64,1.5,62,3,65],
    [0,67,2,59,3,62], [0,60], [],
    [0,69,1.5,72,3,69], [0,67,1,64,2.5,62], [0,65,1.5,69,3,65],
    [0,64,2,60], [0,65,1,69,2,72], [0,71,2,67,3,64],
    [0,66,1.5,69,2,66,3,62], [0,67], [0,67,1,64,1.5,62,2,60,3.5,64],
    [0,65,1.5,69,3,67], [0,64,1,62,2.5,59], [0,60,2.5,64],
    [0,65,1,64,1.5,62,3,65], [0,67,2,59,3,62], [0,60], [3,62]
  ];
  changes.forEach((name,n)=>{
    const [bass,fifth,...keys]=chords[name], start=n*bar;
    const at=b=>start+beat*b;
    add('bass',bass,at(0),.034);
    add('bass',fifth,at(2),.027);
    const rhythm=n%2?[.52,2.54]:[0,1.56,3.04];
    for(const b of rhythm)keys.forEach((pitch,j)=>add('keys',pitch,at(b)+.012*j,.0105,-.17+j*.11));
    if(n%8!==7){
      for(let j=0;j<4;j++)add('brush',0,at(j+.55),j%2 ? .008 : .005,.22);
      for(const b of [1,3])add('wood',75,at(b),.007,-.25);
    }
    const phrase=melody[n];
    for(let i=0;i<phrase.length;i+=2){
      const b=phrase[i]+(phrase[i]%1 ? .05 : 0);
      add('bell',phrase[i+1],at(b),.029,.08);
      add('bell',phrase[i+1],at(b+.75),.0035,-.34);
    }
  });
  const level=ctx.createGain();
  level.gain.value=0;
  level.connect(ctx.destination);
  let source=null, offset=0, startedAt=0;
  return {
    setPlaying(play){
      if(play===Boolean(source))return;
      const now=ctx.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setValueAtTime(level.gain.value,now);
      if(play){
        source=ctx.createBufferSource();
        source.buffer=buffer;
        source.loop=true;
        source.connect(level);
        source.start(now,offset);
        startedAt=now;
        level.gain.linearRampToValueAtTime(.78,now+.32);
      }else{
        level.gain.linearRampToValueAtTime(0,now+.06);
        source.stop(now+.06);
        offset=(offset+now-startedAt+.06)%buffer.duration;
        source=null;
      }
    }
  };
}
