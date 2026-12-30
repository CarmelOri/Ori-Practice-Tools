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
 const a=getAudio(),p=instruments[kind]||instruments.classical,sr=24000,f=midiHz(midi),len=Math.round(p.length*sr),buf=a.createBuffer(1,len,sr),data=buf.getChannelData(0);
 const partials=Math.min(p.partials,Math.floor((sr*.45)/f));let peak=0;
 if(kind==='piano'){
  // Hammer-struck string model: correlated detuned strings, dispersive partials,
  // strike-position spectrum and a fast attack / slower soundboard decay.
  const stiffness=.000065*Math.pow(2,(midi-60)/36),strings=midi<48?1:midi<55?2:3;
  for(let h=1;h<=partials;h++){
   const harmonic=f*h*Math.sqrt((1+stiffness*h*h)/(1+stiffness)),amplitude=(h===1?1:Math.sin(Math.PI*h*.13)*1.5/(h**.83))*Math.exp(-h/18),baseDecay=(.40+(h-1)*.30)*Math.pow(2,(midi-60)/50);
   for(let k=0;k<strings;k++){
    const detune=strings===1?0:(k-(strings-1)/2)*(1.5+Math.max(0,midi-60)*.038),w=2*Math.PI*harmonic*2**(detune/1200)/sr,cs=Math.cos(w),sn=Math.sin(w),phase=.12*h+.12*k;
    let x=Math.sin(phase),y=Math.cos(phase),v=amplitude/strings,fast=v*.38,slow=v*.62;
    const dFast=Math.exp(-(baseDecay+3.8+h*.52)/sr),dSlow=Math.exp(-baseDecay/sr);
    for(let i=0;i<len;i++){data[i]+=x*(fast+slow);const nx=x*cs+y*sn;y=y*cs-x*sn;x=nx;fast*=dFast;slow*=dSlow}
   }
  }
 }else for(let h=1;h<=partials;h++){
  const pluck=Math.sin(Math.PI*h*p.pos),amplitude=h===1?1:pluck*p.bright/(h**1.07),freq=f*h;
  const w=2*Math.PI*freq/sr,cs=Math.cos(w),sn=Math.sin(w),phase=(h%4)*.10;
  let x=Math.sin(phase),y=Math.cos(phase),v=amplitude;
  const decay=Math.exp(-(1/p.sustain+(h-1)*p.decay*.72)/sr);
  for(let i=0;i<len;i++){data[i]+=x*v;const nx=x*cs+y*sn;y=y*cs-x*sn;x=nx;v*=decay}
 }
 let prev=0,seed=(midi*131+7)>>>0;
 for(let i=0;i<len;i++){const t=i/sr;seed=(1664525*seed+1013904223)>>>0;const noise=(seed/4294967296)*2-1;const pick=(noise-prev)*p.noise*Math.exp(-t*95);prev=noise;
  const attack=Math.min(1,t/(kind==='piano'?.003:.005));const tail=Math.min(1,(len-i)/(sr*.12));data[i]=(data[i]+pick)*attack*tail;peak=Math.max(peak,Math.abs(data[i]));}
 if(peak)for(let i=0;i<len;i++)data[i]=data[i]/peak*.74;
 cached.set(key,buf);if(cached.size>48)cached.delete(cached.keys().next().value);return buf
}
function playPitch(midi,when=0,duration=1.55,volume=.43,kind){
 const a=getAudio();if(!a)return null;const selected=kind||settings.instrument||'classical',sample=createSample(midi,selected),start=Math.max(a.currentTime+.008,when||a.currentTime+.025);
 const src=a.createBufferSource(),g=a.createGain();src.buffer=sample;g.gain.setValueAtTime(volume,start);const end=start+Math.min(src.buffer.duration,duration);
 g.gain.setValueAtTime(volume,Math.max(start,end-.12));g.gain.linearRampToValueAtTime(0,end);src.connect(g);g.connect(voiceBus);src.start(start);src.stop(end+.015);activeVoices.add(src);src.onended=()=>{activeVoices.delete(src);src.disconnect();g.disconnect()};return src
}
function stopPitches(){for(const s of activeVoices){try{s.stop()}catch{}}activeVoices.clear()}
function playClick(when,level,sub){
 if(!level)return null;const a=getAudio();if(!a)return null;const s=a.createOscillator(),g=a.createGain();s.type='sine';s.frequency.setValueAtTime(sub?720:level===2?1430:1000,when);const volume=(level===2?.27:.11)*(sub?.52:1);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(volume,when+.002);g.gain.exponentialRampToValueAtTime(.0001,when+.055);s.connect(g);g.connect(clickBus);s.start(when);s.stop(when+.06);s.onended=()=>{s.disconnect();g.disconnect()};return s
}
function strum(notes){const a=getAudio();if(!a)return;stopPitches();notes.forEach(m=>createSample(m,settings.instrument));const t=a.currentTime+.035;notes.forEach((m,i)=>playPitch(m,t+i*.038,2.0,.30))}
function playStack(notes){const a=getAudio();if(!a||!notes.length)return;stopPitches();notes.forEach(m=>createSample(m,settings.instrument));let t=a.currentTime+.04;notes.forEach(m=>playPitch(m,t,2.15,.30/Math.max(1,Math.sqrt(notes.length)/1.3)))}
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
