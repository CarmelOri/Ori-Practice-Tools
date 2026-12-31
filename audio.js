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
let ctx, master, voiceBus, clickBus, activeVoices=new Set(), cached=new Map();
function getAudio(){
 if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 ctx=new C();master=ctx.createDynamicsCompressor();master.threshold.value=-16;master.knee.value=14;master.ratio.value=4;master.connect(ctx.destination);
 voiceBus=ctx.createGain();voiceBus.gain.value=.78;voiceBus.connect(master);clickBus=ctx.createGain();clickBus.gain.value=.8;clickBus.connect(master)}
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;
}
function createSample(midi,kind){
 const key=kind+':'+midi;if(cached.has(key)){const b=cached.get(key);cached.delete(key);cached.set(key,b);return b}
 const a=getAudio(),p=instruments[kind]||instruments.classical,sr=32000,f=midiHz(midi),len=Math.round(p.length*sr),buf=a.createBuffer(1,len,sr),data=buf.getChannelData(0),piano=kind==='piano',bass=kind==='bass',electric=kind==='electric';
 const partials=Math.min(piano?32:bass?16:p.partials+6,Math.floor(sr*.42/f));let peak=0;
 // Modal bridge response: a pluck excites a triangular string displacement at a
 // particular point. The bridge receives its velocity, with lossy high modes.
 // Two transverse polarizations decay separately; stiffness disperses overtones.
 const pos=piano?.115:p.pos,stiffness=piano?.000085*Math.pow(2,(midi-60)/35):bass?.000012:.000035;
 for(let h=1;h<=partials;h++){
  const frequency=f*h*Math.sqrt((1+stiffness*h*h)/(1+stiffness));
  const shape=Math.sin(Math.PI*h*pos)/Math.sin(Math.PI*pos);
  const amplitude=piano?shape*Math.pow(h,.12)*Math.exp(-(((h-1)/9)**2))/Math.pow(h,.64):shape/Math.pow(h,bass?1.1:.94)*Math.exp(-(h-1)/(electric?17:12))*Math.pow(p.bright,.45);
  const decay=(piano?.48:bass?.62:electric?.42:.76)/p.sustain+(h-1)*(piano?.21:electric?.15:bass?.24:.48);
  const stringCount=piano?(midi<45?1:midi<55?2:3):2;
  for(let k=0;k<stringCount;k++){
   const detune=piano?(k-(stringCount-1)/2)*(1.3+Math.max(0,midi-60)*.04):(k===0?-.18:.22),w=2*Math.PI*frequency*2**(detune/1200)/sr,cs=Math.cos(w),sn=Math.sin(w);
   const phase=piano?(.07*h+.045*k):(k===0?0:.35*h);
   let x=Math.sin(phase),y=Math.cos(phase);
   const weight=piano?1/stringCount:k===0?.78:.22;
   let fast=amplitude*weight*(piano?.55:.30),slow=amplitude*weight*(piano?.45:.70);
   const df=Math.exp(-(decay*(k===0?1:1.18)+(piano?3.1:5.5)+h*.53)/sr),ds=Math.exp(-decay*(k===0?1:1.22)/sr);
   for(let i=0;i<len;i++){data[i]+=x*(fast+slow);const nx=x*cs+y*sn;y=y*cs-x*sn;x=nx;fast*=df;slow*=ds}
  }
 }
 // Broad instrument-body/soundboard response. Resonators are driven by the
 // string itself, not by recorded samples. Pickup and body curves differ.
 const body=piano?[[125,.8,.15],[340,1.1,.20],[1180,1.4,.12],[2450,1.8,.13]]:bass?[[80,1.3,.17],[240,.9,.10],[800,1.4,.09]]:electric?[[190,.8,.06],[1850,1.25,.23],[3200,.9,.10]]:kind==='acoustic'?[[105,2.8,.25],[205,2.1,.32],[380,1.4,.23],[2250,1.2,.24]]:[[95,2.1,.20],[190,2.0,.31],[315,1.6,.23],[1050,1.1,.12]];
 const resonators=body.map(([hz,q,mix])=>{const w=2*Math.PI*hz/sr,alpha=Math.sin(w)/(2*q),a0=1+alpha;return {b0:alpha/a0,b2:-alpha/a0,a1:-2*Math.cos(w)/a0,a2:(1-alpha)/a0,z1:0,z2:0,mix}});
 let prev=0,seed=(midi*131+7)>>>0,lowNoise=0,low=0;
 for(let i=0;i<len;i++){
  const t=i/sr;seed=(1664525*seed+1013904223)>>>0;const noise=(seed/4294967296)*2-1;
  lowNoise+=.20*(noise-lowNoise);
  const pick=(noise-prev)*p.noise*Math.exp(-t*(piano?105:125))+lowNoise*p.noise*.55*Math.exp(-t*58);prev=noise;
  const attack=1-Math.exp(-t/(piano?.0014:electric?.0018:.0025)),tail=Math.min(1,(len-i)/(sr*.14));let v=(data[i]+pick)*attack,w=v*(piano?.86:.91);
  for(const r of resonators){const z=r.b0*v+r.z1;r.z1=-r.a1*z+r.z2;r.z2=r.b2*v-r.a2*z;w+=z*r.mix}
  if(bass){low+=.21*(w-low);w=.65*low+.35*w}
  if(electric)w=Math.tanh(w*.92);
  data[i]=w*tail;peak=Math.max(peak,Math.abs(data[i]));
 }
 if(peak)for(let i=0;i<len;i++)data[i]=data[i]/peak*.74;
 cached.set(key,buf);if(cached.size>32)cached.delete(cached.keys().next().value);return buf
}
function playTunerCue(){
 const a=getAudio();if(!a)return;const s=a.createOscillator(),g=a.createGain(),t=a.currentTime+.008;s.type='sine';s.frequency.setValueAtTime(1050,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.13);s.connect(g);g.connect(clickBus);s.start(t);s.stop(t+.14);s.onended=()=>{s.disconnect();g.disconnect()}
}
function playPitch(midi,when=0,duration=2.0,volume=.43,kind){
 const a=getAudio();if(!a)return null;const selected=kind||settings.instrument||'classical',sample=createSample(midi,selected),start=Math.max(a.currentTime+.008,when||a.currentTime+.025);
 const src=a.createBufferSource(),g=a.createGain();src.buffer=sample;g.gain.setValueAtTime(volume,start);const end=start+Math.min(src.buffer.duration,duration);
 g.gain.setValueAtTime(volume,Math.max(start,end-.12));g.gain.linearRampToValueAtTime(0,end);src.connect(g);g.connect(voiceBus);src.start(start);src.stop(end+.015);activeVoices.add(src);src.onended=()=>{activeVoices.delete(src);src.disconnect();g.disconnect()};return src
}
function stopPitches(){for(const s of activeVoices){try{s.stop()}catch{}}activeVoices.clear()}
function playClick(when,level,sub){
 if(!level)return null;const a=getAudio();if(!a)return null;const s=a.createOscillator(),g=a.createGain();s.type='sine';s.frequency.setValueAtTime(sub?720:level===2?1430:1000,when);const volume=(level===2?.27:.11)*(sub?.52:1);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(volume,when+.002);g.gain.exponentialRampToValueAtTime(.0001,when+.055);s.connect(g);g.connect(clickBus);s.start(when);s.stop(when+.06);s.onended=()=>{s.disconnect();g.disconnect()};return s
}
function strum(notes){const a=getAudio();if(!a)return;stopPitches();notes.forEach(m=>createSample(m,settings.instrument));const t=a.currentTime+.035;notes.forEach((m,i)=>playPitch(m,t+i*.038,2.55,.30))}
function playStack(notes){const a=getAudio();if(!a||!notes.length)return;stopPitches();notes.forEach(m=>createSample(m,settings.instrument));let t=a.currentTime+.04;notes.forEach(m=>playPitch(m,t,2.65,.30/Math.max(1,Math.sqrt(notes.length)/1.3)))}
/* YIN periodicity estimate, downsampled for mobile CPU; fundamental 36–1200Hz. */
function estimatePitch(raw,sampleRate,minRms=.000035){
 const step=sampleRate>32000?2:1,sr=sampleRate/step,n=Math.floor(raw.length/step),buf=new Float32Array(n);let mean=0,rms=0;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<step;j++)v+=raw[i*step+j];buf[i]=v/step;mean+=buf[i]}
 mean/=n;for(let i=0;i<n;i++){buf[i]-=mean;rms+=buf[i]*buf[i]}
 if(Math.sqrt(rms/n)<minRms)return null;
 const minLag=Math.max(2,Math.floor(sr/1400)),maxLag=Math.min(Math.floor(n/2)-2,Math.ceil(sr/32)),half=Math.floor(n/2),diff=new Float32Array(maxLag+1);let sum=0;
 for(let lag=1;lag<=maxLag;lag++){let d=0;for(let i=0;i<half;i++){const v=buf[i]-buf[i+lag];d+=v*v}sum+=d;diff[lag]=sum>0?d*lag/sum:1}
 let lag=-1;for(let i=minLag;i<maxLag;i++)if(diff[i]<.23){while(i+1<maxLag&&diff[i+1]<diff[i])i++;lag=i;break}
 if(lag<0){let best=minLag;for(let i=minLag+1;i<maxLag;i++)if(diff[i]<diff[best])best=i;if(diff[best]>.34)return null;lag=best}
 // Strong overtones can make an octave candidate appear first. Only prefer a
 // longer fundamental period when its periodicity is substantially stronger.
 const initial=lag;for(let mult=2;mult<=3;mult++){const center=initial*mult;if(center>=maxLag-2)break;let best=center;for(let i=Math.max(minLag,Math.round(center*.97));i<=Math.min(maxLag-1,Math.round(center*1.03));i++)if(diff[i]<diff[best])best=i;if(diff[lag]>.035&&diff[best]<diff[lag]*.43&&diff[lag]-diff[best]>.025)lag=best}
 const a=diff[lag-1],b=diff[lag],c=diff[lag+1],den=a-2*b+c,better=lag+(Math.abs(den)>1e-8?Math.max(-.5,Math.min(.5,.5*(a-c)/den)):0),hz=sr/better;return Number.isFinite(hz)&&hz>=32&&hz<=1400?hz:null
}
