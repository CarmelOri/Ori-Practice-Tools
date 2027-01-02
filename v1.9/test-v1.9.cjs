const fs=require('fs'),vm=require('vm'),assert=require('assert');
const app=fs.readFileSync('app.js','utf8');
const src="const pc=n=>((n%12)+12)%12; const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']; const NAT=[0,2,4,5,7,9,11]; const STRINGS={guitar:[64,59,55,50,45,40],bass:[43,38,33,28],bass5:[43,38,33,28,23]};\n"+fs.readFileSync('theory.js','utf8')+'\n'+fs.readFileSync('chord-library.js','utf8')+'\n'+app.slice(app.indexOf('function chordInfo'),app.indexOf('function chordDegree'))+'\n'+app.slice(app.indexOf('const BARRE_SHAPES'),app.indexOf('function barreDiagram'))+'\n'+fs.readFileSync('audio.js','utf8')+'\n'+`
let checks=0;const ok=(b,msg)=>{checks++;if(!b)throw Error(msg)};
const warnings=[];
for(const c of OPEN_VOICINGS){
 const inf=chordInfo(c),actual=new Set(inf.notes.map(pc));
 if(!actual.has(inf.rootPc))warnings.push('missing root '+inf.name+' '+c[2]);
 if(!inf.notes.length||pc(inf.notes[0])!==c[4])warnings.push('bass mismatch '+inf.name+' '+c[2]+' should '+pc(inf.notes[0]));
 for(const n of actual)if(!inf.map.has(n))warnings.push('non-chord pitch '+inf.name+' '+c[2]+' '+n);
 for(const f of fingerings(c)){
  ok(f.length===6,'finger count');ok(f.every((d,i)=>c[2][i]>0?d>=1&&d<=4:d===0),'finger mismatch '+inf.name+' '+c[2]+' '+f);
  for(let d=1;d<=4;d++){const idx=f.flatMap((x,i)=>x===d?[i]:[]);if(idx.length>1&&!partialBarres(c[2],f).some(b=>b.finger===d))warnings.push('invalid reused finger '+inf.name+' '+f)}
 }
 for(let capo=0;capo<=12;capo++){const sound=chordInfo(c,capo);ok(sound.rootPc===pc(inf.rootPc+capo),'capo root');ok(sound.notes.every((n,i)=>n===inf.notes[i]+capo),'capo sound')}
}
for(const sh of BARRE_SHAPES)for(let f=1;f<=12;f++){const c=barreVoicing(sh,f),i=chordInfo(c),actual=new Set(i.notes.map(pc));ok([...actual].every(n=>i.map.has(n)),'barre pitches '+i.name+' '+sh);ok(i.type[3].every(p=>actual.has(pc(i.rootPc+p))),'barre missing chord pitch '+i.name+' '+sh);ok(pc(i.notes[0])===i.rootPc,'barre bass')}
for(const [id,label,intervals,degrees] of SCALE_CATALOG)for(const root of ROOT_NAMES){const ns=contextNames(root,intervals,degrees);for(const [p,n] of ns)ok(notePC(n)===p,'scale spelling '+root+id+n)}
for(const t of CHORD_TYPES.filter(t=>t[3].length<=4&&t[3].at(-1)<12))for(let r=48;r<60;r++)for(let i=0;i<t[3].length;i++){const ns=inversionVoicing(t[3],r,i);ok(pc(ns[0])===pc(r+t[3][i]),'inversion bass '+t[0]+' '+i);ok(new Set(ns.map(pc)).size===t[3].length,'inversion pcs')}
for(const bpm of [1,80,120,400])for(let n=1;n<=16;n++){const rows=normalizeRhythm(Array.from({length:n},(_,i)=>Array.from({length:i%8+1},(_,j)=>j%4)),n,4,[]);const plan=rhythmPlan(rows,bpm);ok(plan.length===rows.flat().length,'rhythm event count');ok(Math.abs(plan.at(-1).time+plan.at(-1).duration-n*60/bpm)<1e-7,'measure duration');for(let i=1;i<plan.length;i++)ok(plan[i].time>plan[i-1].time,'monotonic');}
const am=OPEN_VOICINGS.find(c=>c[0]==='A'&&c[1]===1&&String(c[2])==='-1,0,2,2,1,0');ok(fingerings(am).some(f=>!f.includes(1)),'Am preparation');
const gmaj=OPEN_VOICINGS.find(c=>c[0]==='G'&&c[1]===7&&String(c[2])==='3,2,0,0,0,2');ok(fingerings(gmaj).some(f=>String(f)==='3,2,0,0,0,1'),'Gmaj7 alternate');
const sr=48000,fft=16384;function spectrum(notes){const db=new Float32Array(fft/2).fill(-110);for(const [m,d] of notes){const f=440*2**((m-69)/12),bin=f*fft/sr;for(let i=Math.floor(bin)-2;i<=Math.ceil(bin)+2;i++)db[i]=Math.max(db[i],d-9*(i-bin)**2)}return db}
const silence=chromagramFromSpectrum(spectrum([]),sr,fft);ok(silence.every(v=>v===0),'silence');
const mon=chromagramFromSpectrum(spectrum([[69,-20]]),sr,fft);ok(mon[9]>.9,'A4');
const pol=chromagramFromSpectrum(spectrum([[60,-20],[64,-22],[67,-24]]),sr,fft);ok(pol[0]>.8&&pol[4]>.65&&pol[7]>.55,'C/E/G '+pol);
const harmonics=chromagramFromSpectrum(spectrum([[45,-20],[57,-24],[64,-25],[69,-29]]),sr,fft);ok(harmonics[9]>harmonics[4]*2,'harmonic suppression '+harmonics);
const bass=chromagramFromSpectrum(spectrum([[23,-20]]),sr,fft);ok(bass[11]>.5,'low B '+bass);
for(const [freq,m] of [[30.8677,23],[41.2034,28],[82.4069,40],[440,69],[659.255,76]]){const samples=Float32Array.from({length:8192},(_,i)=>.1*Math.sin(2*Math.PI*freq*i/sr));const f=estimatePitch(samples,sr);ok(f&&Math.abs(1200*Math.log2(f/freq))<15,'mono estimate '+freq+' got '+f)}
const csharp=OPEN_VOICINGS.find(c=>notePC(c[0])===1&&c[1]===10&&String(c[2])==='-1,4,2,0,0,0');ok(csharp&&fingerings(csharp).some(f=>String(f)==='0,3,1,0,0,0'),'C# half diminished open shape');
for(const midi of [40,52,64,76]){const hz=440*2**((midi-69)/12);ok(Math.abs(tuningTarget(hz,440,1,0,40).cents)<.01,'same pitch class across octaves')}
for(const [a,b] of arpeggioEdges(STRINGS.guitar,12,0,[0,4,7]))ok([3,4,5].includes(b.m-a.m),'ascending triad step');ok(arpeggioEdges(STRINGS.guitar,12,0,[0,4,7]).some(([a,b])=>a.s===b.s&&b.f-a.f===5),'same-string fifth to root');
for(const c of OPEN_VOICINGS.slice(122)){const i=chordInfo(c);ok(i.type[3].every(n=>i.notes.some(m=>pc(m)===pc(i.rootPc+n))),'all new voicing degrees '+i.name)}
console.log(JSON.stringify({checks,openVoicings:OPEN_VOICINGS.length,movable:BARRE_SHAPES.length*12,warnings,poly:[...pol]},null,2));
`;
vm.runInNewContext(src,{console,Float32Array,Math,Map,Set,WeakMap});
