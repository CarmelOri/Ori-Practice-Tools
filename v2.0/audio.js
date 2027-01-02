'use strict';
/* Local, original isolated pitch synthesizer. No recording or external samples. */
const midiHz = n => 440 * 2 ** ((n - 69) / 12);
const instruments = {
 classical:{partials:13, bright:0.85, sustain:1.00, decay:1.3, pos:.21, noise:.020, length:2.8},
 acoustic:{partials:19, bright:1.14, sustain:.85, decay:1.4, pos:.16, noise:.041, length:2.8},
 electric:{partials:14, bright:.76, sustain:1.32, decay:.66, pos:.28, noise:.007, length:3.4},
 piano:{partials:25, bright:1.2, sustain:2.15, decay:.95, pos:.13, noise:.027, length:4.1},
 bass:{partials:10, bright:.56, sustain:1.35, decay:.75, pos:.19, noise:.029, length:3.3}
};
let ctx, master, voiceBus, clickBus, activeVoices=new Set(), cached=new Map(),captureAudio=false,audioRouteDirty=false;
// Safari's AudioSession API distinguishes media playback from capture. Never
// select a hardware output ourselves: the OS's current media route wins.
function audioSessionMode(){try{if(navigator.audioSession){const mode=captureAudio?'play-and-record':'playback';if(navigator.audioSession.type!==mode)navigator.audioSession.type=mode}}catch{}}
function setCaptureAudio(on){const previous=captureAudio;captureAudio=!!on;audioSessionMode();if(previous&&!captureAudio)audioRouteDirty=true}
function resetAudioRouting(){if(captureAudio)return false;stopPitches();if(ctx){const old=ctx;ctx=null;old.close().catch(()=>{})}cached.clear();clickSamples.clear();audioRouteDirty=false;audioSessionMode();return !!getAudio()}
if(typeof navigator!=='undefined'){navigator.mediaDevices?.addEventListener?.('devicechange',()=>{audioRouteDirty=true;audioSessionMode()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){audioSessionMode();if(ctx&&ctx.state==='interrupted')ctx.resume().catch(()=>{})}})}

function getAudio(){
 audioSessionMode();
 if(audioRouteDirty&&!captureAudio&&!activeVoices.size&&!(typeof metroController!=='undefined'&&metroController?.isPlaying())&&ctx){const old=ctx;ctx=null;old.close().catch(()=>{});cached.clear();clickSamples.clear();audioRouteDirty=false}
 if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 try{ctx=new C({latencyHint:'interactive'})}catch{ctx=new C()}audioRouteDirty=false;master=ctx.createDynamicsCompressor();master.threshold.value=-12;master.knee.value=16;master.ratio.value=3.8;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-2;limiter.knee.value=0;limiter.ratio.value=20;limiter.attack.value=.001;limiter.release.value=.08;master.connect(limiter);limiter.connect(ctx.destination);
 voiceBus=ctx.createGain();voiceBus.gain.value=.92*1.30;voiceBus.connect(master);clickBus=ctx.createGain();clickBus.gain.value=.8*1.30;clickBus.connect(master)}
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});return ctx;
}
function createSample(midi,kind){
 kind=instruments[kind]?kind:'classical';const key=kind+':'+midi;if(cached.has(key)){const b=cached.get(key);cached.delete(key);cached.set(key,b);return b}
 const a=getAudio(),p=instruments[kind],sr=36000,f=midiHz(midi),len=Math.round(p.length*sr),buf=a.createBuffer(1,len,sr),data=buf.getChannelData(0);
 const piano=kind==='piano',bass=kind==='bass',electric=kind==='electric',steel=kind==='acoustic',pitchScale=2**((midi-60)/42);
 const partials=Math.min(piano?36:bass?20:steel?30:25,Math.floor(sr*.44/f));
 // Modal string model, calibrated by register: hammer contact / pluck position,
 // stiffness, pickup position and split transverse modes; no recordings.
 const pos=piano?(midi<48?.128:.105):bass?.20:steel?.14:electric?.23:.186;
 const stiffness=piano?Math.min(.001,.000095*2**((midi-60)/27)):bass?.000007:steel?.000023:.000012;
 for(let h=1;h<=partials;h++){
  const hz=f*h*Math.sqrt((1+stiffness*h*h)/(1+stiffness));
  const shape=Math.sin(Math.PI*h*pos)/Math.sin(Math.PI*pos);
  const hammerCut=6.2+Math.max(0,midi-48)*.155;
  const pickup=electric?(Math.sin(Math.PI*h*.22)*.85+Math.sin(Math.PI*h*.17)*.15)/(.85*Math.sin(Math.PI*.22)+.15*Math.sin(Math.PI*.17)):1;
  // Triangular displacement under a pluck, modified by bridge velocity and the
  // finite width of a fingertip/pick (high partials decay more quickly).
  const contactWidth=piano?.09:bass?.13:steel?.045:electric?.07:.12;
  const sinc=Math.sin(Math.PI*h*contactWidth)/(Math.PI*h*contactWidth);
  const amp=piano?shape*Math.exp(-(((h-1)/hammerCut)**2))/Math.pow(h,.56):shape*pickup*sinc*Math.exp(-(h-1)/(steel?19:bass?8:electric?15:9))/Math.pow(h,bass?.99:.92);
  const decay=(piano?.31:bass?.36:electric?.31:steel?.58:.63)*pitchScale/p.sustain+(h-1)*(piano?.28:electric?.15:bass?.24:steel?.41:.52)*Math.sqrt(pitchScale);
  const count=piano?(midi<43?1:midi<54?2:3):2;
  for(let k=0;k<count;k++){
   // Keep the centre pitch accurate; minute splitting simulates polarization / unisons.
   const detune=piano?(k-(count-1)/2)*(1.7+.012*Math.max(0,midi-50)):(k===0?-.17:.23);
   const w=2*Math.PI*hz*2**(detune/1200)/sr,cs=Math.cos(w),sn=Math.sin(w);
   const phase=piano?-.055*h+.08*k:(k===0?Math.PI/2:.16*h+Math.PI/2);
   let x=Math.sin(phase),y=Math.cos(phase);const weight=piano?1/count:k===0?.82:.18;
   let v=amp*weight*(piano?.58:.38),slow=amp*weight*(piano?.42:.62);
   const df=Math.exp(-(decay*(k===0?1:1.16)+(piano?3.7:steel?6.8:5.0)+h*.58)/sr),ds=Math.exp(-decay*(k===0?1:1.20)/sr);
   // Once a partial is below -78 dB, stop iterating its tail.
   const limit=Math.min(len,Math.ceil(sr*Math.max(.12,Math.log(Math.max(.00013,Math.abs(v)+Math.abs(slow))/.00013)/(decay||.1))));
   for(let i=0;i<limit;i++){data[i]+=x*(v+slow);const nx=x*cs+y*sn;y=y*cs-x*sn;x=nx;v*=df;slow*=ds}
  }
 }
 // Resonant bridge / soundboard transfer and a short coloured excitation sound.
 const body=piano?[[105,1.2,.15],[220,1.4,.24],[400,1.7,.22],[780,2.2,.15],[1400,1.5,.18],[2450,1.4,.14]]:bass?[[63,1.1,.3],[120,1.4,.24],[210,1,.12],[890,1.35,.19]]:electric?[[280,.9,.08],[1700,1.35,.26],[3000,.9,.13]]:steel?[[103,3.2,.40],[197,2.8,.42],[287,2.2,.24],[440,2.0,.13],[820,2.1,.22],[2500,1.4,.20]]:[[97,3.0,.35],[182,2.6,.43],[294,2.1,.31],[510,1.8,.15],[1080,1.3,.14]];
 const resonators=body.map(([hz,q,mix])=>{const w=2*Math.PI*hz/sr,alpha=Math.sin(w)/(2*q),a0=1+alpha;return {b0:alpha/a0,b2:-alpha/a0,a1:-2*Math.cos(w)/a0,a2:(1-alpha)/a0,z1:0,z2:0,mix}});
 let prev=0,seed=(midi*131+7)>>>0,lowNoise=0,low=0,dc=0,peak=0,energy=0,frames=0;
 const contact=piano?.0018:steel?.0014:electric?.0017:bass?.0026:.0036;
 for(let i=0;i<len;i++){
  const t=i/sr;seed=(1664525*seed+1013904223)>>>0;const noise=(seed/4294967296)*2-1;lowNoise+=(piano?.09:.23)*(noise-lowNoise);
  const transient=((noise-prev)*(steel?.043:electric?.009:piano?.014:bass?.024:.018)+lowNoise*(piano?.06:steel?.033:.026))*Math.exp(-t*(piano?80:steel?110:90));prev=noise;
  // A force pulse excites the attack but never changes the sustained tuning.
  const attack=(1-Math.exp(-t/contact)),tail=Math.min(1,(len-i)/(sr*.16));let v=(data[i]*attack+transient*(1-Math.exp(-t/.0006))),w=v*(piano?.82:.86);
  for(const r of resonators){const z=r.b0*v+r.z1;r.z1=-r.a1*z+r.z2;r.z2=r.b2*v-r.a2*z;w+=z*r.mix}
  if(bass){low+=.12*(w-low);w=.70*low+.30*w}
  // A weak early bridge/body reflection gives the attack depth without a
  // pronounced reverberation tail. Model the clean amp's mild saturation.
  if(i>Math.floor(.0037*sr)&&!electric){const delay=Math.floor(.0037*sr);w+=data[i-delay]*(piano?.065:steel?.075:.045)*Math.exp(-t*7)}
  if(electric)w=Math.tanh(w*1.12)*.93;
  dc+=.001*(w-dc);w=(w-dc)*tail;data[i]=w;peak=Math.max(peak,Math.abs(w));if(t>.045&&t<.40){energy+=w*w;frames++}
 }
 // Normalize the early sustained RMS, with bounded peaks/headroom. This evens
 // out different registers without compressing every partial separately.
 const rms=Math.sqrt(energy/Math.max(1,frames)),gain=Math.min(.88/Math.max(peak,1e-8),.28/Math.max(rms,1e-8));
 for(let i=0;i<len;i++)data[i]*=gain;
 cached.set(key,buf);if(cached.size>36)cached.delete(cached.keys().next().value);return buf
}
function registerVoice(src,g,start,end,volume){
 const v={src,g,start,end,volume};activeVoices.add(v);src.onended=()=>{activeVoices.delete(v);src.disconnect();g.disconnect()};return v
}
function feedbackTone(freq=1050){const a=getAudio();if(!a)return;const s=a.createOscillator(),g=a.createGain(),t=a.currentTime+.008,end=t+.15;s.type='sine';s.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.018);g.gain.exponentialRampToValueAtTime(.0001,end);s.connect(g);g.connect(clickBus);s.start(t);s.stop(end+.01);registerVoice(s,g,t,end,.13)}
function playTunerCue(){feedbackTone()}
function playQuizCue(ok){
 const a=getAudio();if(!a)return;const t=a.currentTime+.01,tones=ok?[[523.25,0],[659.25,.075],[783.99,.15]]:[[440,0],[329.63,.13]];
 for(const [freq,delay] of tones){const s=a.createOscillator(),g=a.createGain(),start=t+delay,end=start+(ok?.29:.20);s.type=ok?'sine':'triangle';s.frequency.value=freq;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(ok?.11:.065,start+.022);g.gain.exponentialRampToValueAtTime(.0001,end);s.connect(g);g.connect(clickBus);s.start(start);s.stop(end+.015);registerVoice(s,g,start,end,ok?.11:.065)}
}
function playPitch(midi,when=0,duration=2.2,volume=.50,kind){
 const a=getAudio();if(!a)return null;const selected=kind||settings.instrument||'classical',sample=createSample(midi,selected),start=Math.max(a.currentTime+.006,when||a.currentTime+.010);volume*=.97+Math.random()*.06;
 const src=a.createBufferSource(),g=a.createGain();src.buffer=sample;g.gain.setValueAtTime(volume,start);const end=start+Math.min(src.buffer.duration,duration);
 g.gain.setValueAtTime(volume,Math.max(start,end-.13));g.gain.linearRampToValueAtTime(0,end);src.connect(g);g.connect(voiceBus);src.start(start);src.stop(end+.015);registerVoice(src,g,start,end,volume);
 // Bound natural polyphony so fast repeated clicking cannot run away.
 while(activeVoices.size>18){const v=activeVoices.values().next().value;releaseVoice(v,a.currentTime)}
 return src
}
let warmToken=0;
function warmNotes(notes,kind){
 if(!ctx||ctx.state!=='running'||captureAudio)return;const token=++warmToken,a=ctx,list=[...new Set(notes)].filter(n=>n>=23&&n<=88&&!cached.has(kind+':'+n));
 const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:900}):setTimeout(fn,120);
 function advance(){if(token!==warmToken||ctx!==a||ctx.state!=='running'||captureAudio||!list.length)return;const n=list.shift();if(!cached.has(kind+':'+n))createSample(n,kind);if(list.length)idle(advance)}
 if(list.length)idle(advance)
}
function releaseVoice(v,now){
 activeVoices.delete(v);try{if(v.start>now){v.src.stop(now);return}
 const param=v.g.gain,fade=.022,current=v.volume*Math.max(0,Math.min(1,(v.end-now)/.13));
 if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);else{param.cancelScheduledValues(now);param.setValueAtTime(current,now)}
 param.linearRampToValueAtTime(0,now+fade);v.src.stop(now+fade+.004)}catch{}
}
function stopPitches(){if(!ctx)return;for(const v of [...activeVoices])releaseVoice(v,ctx.currentTime)}
const clickSamples=new Map();
function clickSample(kind,level,sub){const key=kind+':'+level+':'+!!sub;if(clickSamples.has(key))return clickSamples.get(key);const a=getAudio(),sr=24000,len=2400,b=a.createBuffer(1,len,sr),x=b.getChannelData(0);let seed=9138+level,prev=0,peak=0;for(let i=0;i<len;i++){const t=i/sr;seed=(1664525*seed+1013904223)>>>0;let n=seed/4294967296*2-1,noise=n-prev;prev=n;const sine=f=>Math.sin(2*Math.PI*f*t),p=(sub?.86:1)*(1+.12*(level-1));let v;
 if(kind==='mechanical')v=(sine(440*p)*.16+sine(1350*p)*.44+noise*.35)*Math.exp(-t*95);
 else if(kind==='wood')v=(sine(890*p)*.7+sine(1610*p)*.32+sine(2490*p)*.10)*Math.exp(-t*68)+noise*.07*Math.exp(-t*220);
 else if(kind==='rim')v=(noise*.70+sine(1780*p)*.35+sine(3100*p)*.15)*Math.exp(-t*120);
 else if(kind==='bell')v=(sine(1100*p)*.64+sine(1635*p)*.30+sine(2390*p)*.19)*Math.exp(-t*41);
 else v=sine((sub?720:880+170*level))*Math.exp(-t*93);
 v*=Math.min(1,t/.0014);x[i]=v;peak=Math.max(peak,Math.abs(v))}
 for(let i=0;i<len;i++)x[i]/=Math.max(.01,peak);clickSamples.set(key,b);return b}
function playClick(when,level,sub,kind='digital',length=.065,exactLevel=false){
 if(!level)return null;const a=getAudio();if(!a)return null;const s=a.createBufferSource(),g=a.createGain();s.buffer=clickSample(kind,level,sub);const vol=[0,.13,.22,.32][level]*(sub&&!exactLevel?.5:1),end=when+Math.min(.095,Math.max(.012,length));g.gain.setValueAtTime(vol,when);g.gain.setValueAtTime(vol,Math.max(when,end-.009));g.gain.linearRampToValueAtTime(0,end);s.connect(g);g.connect(clickBus);s.start(when);s.stop(end+.002);s.onended=()=>{s.disconnect();g.disconnect()};return s
}
function prepareNotes(notes){const a=getAudio();if(!a||!notes.length)return null;stopPitches();notes.forEach(m=>createSample(m,settings.instrument));return a}
function strum(notes){const a=prepareNotes(notes);if(!a)return;const t=a.currentTime+.045;notes.forEach((m,i)=>playPitch(m,t+i*.036,2.65,.48/Math.sqrt(Math.max(1,notes.length/2))))}
function playStack(notes){const a=prepareNotes(notes);if(!a)return;const t=a.currentTime+.045;notes.forEach(m=>playPitch(m,t,2.7,.51/Math.sqrt(Math.max(1,notes.length/1.5))))}
function playSequence(notes){const a=prepareNotes(notes);if(!a)return;const t=a.currentTime+.045;notes.forEach((m,i)=>playPitch(m,t+i*.42,.40,.54))}
/* YIN periodicity estimate, downsampled for mobile CPU; fundamental 36–1200Hz. */
function estimatePitch(raw,sampleRate,minRms=.000035){
 const step=sampleRate>32000?2:1,sr=sampleRate/step,n=Math.floor(raw.length/step),buf=new Float32Array(n);let mean=0,rms=0;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<step;j++)v+=raw[i*step+j];buf[i]=v/step;mean+=buf[i]}
 mean/=n;for(let i=0;i<n;i++){buf[i]-=mean;rms+=buf[i]*buf[i]}
 if(Math.sqrt(rms/n)<minRms)return null;
 const minLag=Math.max(2,Math.floor(sr/1400)),maxLag=Math.min(Math.floor(n/2)-2,Math.ceil(sr/27)),half=Math.floor(n/2),diff=new Float32Array(maxLag+1);let sum=0;
 for(let lag=1;lag<=maxLag;lag++){let d=0;for(let i=0;i<half;i++){const v=buf[i]-buf[i+lag];d+=v*v}sum+=d;diff[lag]=sum>0?d*lag/sum:1}
 let lag=-1;for(let i=minLag;i<maxLag;i++)if(diff[i]<.23){while(i+1<maxLag&&diff[i+1]<diff[i])i++;lag=i;break}
 if(lag<0){let best=minLag;for(let i=minLag+1;i<maxLag;i++)if(diff[i]<diff[best])best=i;if(diff[best]>.34)return null;lag=best}
 // Strong overtones can make an octave candidate appear first. Only prefer a
 // longer fundamental period when its periodicity is substantially stronger.
 const initial=lag;for(let mult=2;mult<=3;mult++){const center=initial*mult;if(center>=maxLag-2)break;let best=center;for(let i=Math.max(minLag,Math.round(center*.97));i<=Math.min(maxLag-1,Math.round(center*1.03));i++)if(diff[i]<diff[best])best=i;if(diff[lag]>.035&&diff[best]<diff[lag]*.43&&diff[lag]-diff[best]>.025)lag=best}
 const a=diff[lag-1],b=diff[lag],c=diff[lag+1],den=a-2*b+c,better=lag+(Math.abs(den)>1e-8?Math.max(-.5,Math.min(.5,.5*(a-c)/den)):0),hz=sr/better;return Number.isFinite(hz)&&hz>=27&&hz<=1400?hz:null
}
