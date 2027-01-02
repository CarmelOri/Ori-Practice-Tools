'use strict';
// Pitch class controls sound and color; letter spelling follows the musical context.
const LETTERS=['C','D','E','F','G','A','B'], LETTER_PC=[0,2,4,5,7,9,11], LETTER_HE=['דו','רה','מי','פה','סול','לה','סי'];
const ROOT_NAMES=['C','C♯','D♭','D','D♯','E♭','E','F','F♯','G♭','G','G♯','A♭','A','A♯','B♭','B','C♭','B♯','E♯','F♭'];
function notePC(name){return pc(LETTER_PC[LETTERS.indexOf(name[0])]+(name.match(/♯/g)||[]).length-(name.match(/♭/g)||[]).length)}
function noteHebrew(name){const base=LETTER_HE[LETTERS.indexOf(name[0])];return base+(name.includes('♯')?(name.includes('♯♯')?' דיאז כפול':' דיאז'):name.includes('♭')?(name.includes('♭♭')?' במול כפול':' במול'):'')}
function spellTone(rootName,rootPc,semitones,degree){const letter=LETTERS[(LETTERS.indexOf(rootName[0])+degree-1)%7],natural=LETTER_PC[LETTERS.indexOf(letter)],offset=pc(rootPc+semitones-natural+6)-6;return letter+(offset>0?'♯'.repeat(offset):'♭'.repeat(-offset))}
const SCALE_CATALOG=[
 ['major','מז׳ור / יוני · Major / Ionian',[0,2,4,5,7,9,11],[1,2,3,4,5,6,7],'בסיסיים'],
 ['minor','מינור טבעי / אאולי · Natural minor / Aeolian',[0,2,3,5,7,8,10],[1,2,3,4,5,6,7],'בסיסיים'],
 ['pent','פנטטוני מינורי · Minor pentatonic',[0,3,5,7,10],[1,3,4,5,7],'בסיסיים'],
 ['majorPent','פנטטוני מז׳ורי · Major pentatonic',[0,2,4,7,9],[1,2,3,5,6],'בסיסיים'],
 ['blues','בלוז · Blues',[0,3,5,6,7,10],[1,3,4,5,5,7],'בסיסיים'],
 ['dorian','דורי · Dorian',[0,2,3,5,7,9,10],[1,2,3,4,5,6,7],'מודוסים'],
 ['mixolydian','מיקסולידי · Mixolydian',[0,2,4,5,7,9,10],[1,2,3,4,5,6,7],'מודוסים'],
 ['phrygian','פריגי · Phrygian',[0,1,3,5,7,8,10],[1,2,3,4,5,6,7],'מודוסים'],
 ['lydian','לידי · Lydian',[0,2,4,6,7,9,11],[1,2,3,4,5,6,7],'מודוסים'],
 ['locrian','לוקרי · Locrian',[0,1,3,5,6,8,10],[1,2,3,4,5,6,7],'מודוסים'],
 ['harmonic','מינור הרמוני · Harmonic minor',[0,2,3,5,7,8,11],[1,2,3,4,5,6,7],'מינור מתקדם'],
 ['melodic','מינור מלודי (ג׳אז / עולה) · Melodic minor',[0,2,3,5,7,9,11],[1,2,3,4,5,6,7],'מינור מתקדם'],
 ['chromatic','כרומטי · Chromatic',[0,1,2,3,4,5,6,7,8,9,10,11],[1,1,2,2,3,4,4,5,5,6,6,7],'מתקדמים וסימטריים'],
 ['whole','טונים שלמים · Whole tone',[0,2,4,6,8,10],[1,2,3,4,5,7],'מתקדמים וסימטריים'],
 ['halfWhole','מוקטן חצי–שלם · Half–Whole diminished',[0,1,3,4,6,7,9,10],[1,2,3,3,4,5,6,7],'מתקדמים וסימטריים'],
 ['wholeHalf','מוקטן שלם–חצי · Whole–Half diminished',[0,2,3,5,6,8,9,11],[1,2,3,4,5,6,6,7],'מתקדמים וסימטריים'],
 ['altered','אלטרד · Altered (דומיננטי)',[0,1,3,4,6,8,10],[1,2,2,3,5,6,7],'מתקדמים וסימטריים']
];
const SCALE_DEGREES=Object.fromEntries(SCALE_CATALOG.map(([id,,,d])=>[id,d]));
function contextNames(root,intervals,degrees){let map=new Map();intervals.forEach((n,i)=>map.set(pc(notePC(root)+n),spellTone(root,notePC(root),n,degrees[i])));return map}
const CHORD_TYPES=[
 ['','מז׳ור','major',[0,4,7],[1,3,5]],['m','מינור','minor',[0,3,7],[1,3,5]],['dim','מוקטן','triad',[0,3,6],[1,3,5]],['aug','מוגדל','triad',[0,4,8],[1,3,5]],['sus2','סאס 2','sus',[0,2,7],[1,2,5]],['sus4','סאס 4','sus',[0,5,7],[1,4,5]],['7','דומיננטי 7','seventh',[0,4,7,10],[1,3,5,7]],['maj7','מז׳ור 7','seventh',[0,4,7,11],[1,3,5,7]],['m7','מינור 7','seventh',[0,3,7,10],[1,3,5,7]],['m(maj7)','מינור מז׳ור 7','seventh',[0,3,7,11],[1,3,5,7]],['m7♭5','חצי מוקטן','seventh',[0,3,6,10],[1,3,5,7]],['dim7','מוקטן 7','seventh',[0,3,6,9],[1,3,5,7]],['7sus4','7 סאס 4','seventh',[0,5,7,10],[1,4,5,7]],['7♯5','7 עם קווינטה מוגדלת','seventh',[0,4,8,10],[1,3,5,7]],['7♭5','7 עם קווינטה מוקטנת','seventh',[0,4,6,10],[1,3,5,7]],['6','מז׳ור 6','extra',[0,4,7,9],[1,3,5,6]],['m6','מינור 6','extra',[0,3,7,9],[1,3,5,6]],['add9','מז׳ור add9','extra',[0,4,7,14],[1,3,5,9]],['madd9','מינור add9','extra',[0,3,7,14],[1,3,5,9]],['add11','מז׳ור add11','extra',[0,4,7,17],[1,3,5,11]],['6/9','מז׳ור 6/9','extra',[0,4,7,9,14],[1,3,5,6,9]],['9','דומיננטי 9','extra',[0,4,7,10,14],[1,3,5,7,9]],['maj9','מז׳ור 9','extra',[0,4,7,11,14],[1,3,5,7,9]],['m9','מינור 9','extra',[0,3,7,10,14],[1,3,5,7,9]],['7♭9','דומיננטי 7♭9','extra',[0,4,7,10,13],[1,3,5,7,9]],['7♯9','דומיננטי 7♯9','extra',[0,4,7,10,15],[1,3,5,7,9]],['augMaj7','מוגדל עם ספטימה גדולה','seventh',[0,4,8,11],[1,3,5,7]]
];
const COMMON_ROOTS=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
function recognizeChords(pitches){const pitchesSet=new Set(pitches);if(pitchesSet.size<3)return [];const matches=[];for(const root of pitchesSet){for(const type of CHORD_TYPES){const target=new Set(type[3].map(i=>pc(root+i)));if(target.size===pitchesSet.size&&[...target].every(p=>pitchesSet.has(p))){const rootName=COMMON_ROOTS[root];matches.push({root,rootName,type,name:rootName+type[0],map:contextNames(rootName,type[3],type[4])})}}}return matches.sort((a,b)=>CHORD_TYPES.indexOf(a.type)-CHORD_TYPES.indexOf(b.type)||a.root-b.root)}

// Scale degrees are diatonic, including compound degrees (9, 11, 13).
function degreeLabel(semitones,degree){const natural=LETTER_PC[(degree-1)%7]+12*Math.floor((degree-1)/7),delta=semitones-natural;return (delta>0?'♯'.repeat(delta):'♭'.repeat(-delta))+degree}
// One-octave root-to-root routes, strictly ascending in pitch on consecutive
// or adjacent physical strings. At most four frets of span (prefer <=3).
function arpIntervals(intervals){return [...new Set(intervals.map(pc))].sort((a,b)=>a-b)}
function arpeggioRoutes(strings,end,root,intervals,minF=0,maxF=end,startKey=null){
 const target=arpIntervals(intervals);if(!target.includes(0)||target.length<3||target.length>4)return [];
 target.push(12);const routes=[];
 for(let s=strings.length-1;s>=0;s--)for(let f=minF;f<=Math.min(end,maxF);f++){
  const start=strings[s]+f;if(pc(start)!==root||startKey&&startKey!==s+':'+f)continue;
  function walk(i,path,min,max,cost){
   if(i===target.length){const span=max-min;routes.push({steps:path,score:cost+span*4+(span===4?9:0),position:Math.min(...path.map(x=>x.f)),top:Math.max(...path.map(x=>x.f))});return}
   const prev=path.at(-1),m=start+target[i];
   for(let k=prev.s;k>=Math.max(0,prev.s-1);k--){const n=m-strings[k];if(n<minF||n>Math.min(end,maxF)||Math.abs(n-prev.f)>5)continue;
    const lo=n>0?Math.min(min,n):min,hi=n>0?Math.max(max,n):max;if(hi-lo>4)continue;
    walk(i+1,[...path,{s:k,f:n,m}],lo,hi,cost+Math.abs(n-prev.f)*.65+(k===prev.s?1.2:0));
   }
  }
  walk(1,[{s,f,m:start}],f||Infinity,f||0,0);
 }
 return routes.sort((a,b)=>a.position-b.position||a.score-b.score||b.steps[0].s-a.steps[0].s);
}
function arpeggioEdges(strings,end,root,intervals,minF=0,maxF=end,startKey=null){
 const ints=arpIntervals(intervals),edges=[],seen=new Set();
 if(ints.length<3||ints.length>4)return [];
 function next(pos,idx){const jump=(ints[(idx+1)%ints.length]-ints[idx]+12)%12,out=[];
 for(let s=pos.s;s>=Math.max(0,pos.s-1);s--){const f=pos.m+jump-strings[s];if(f>=minF&&f<=Math.min(end,maxF)&&Math.abs(f-pos.f)<=5)out.push({s,f,m:strings[s]+f})}return out}
 function add(a,b){const key=a.s+':'+a.f+'-'+b.s+':'+b.f;if(!seen.has(key)){seen.add(key);edges.push([a,b])}}
 if(startKey){const [s,f]=startKey.split(':').map(Number);if(s<0||s>=strings.length||f<minF||f>maxF||pc(strings[s]+f)!==root)return [];const visited=new Set();function walk(a,i){const key=a.s+':'+a.f;if(visited.has(key))return;visited.add(key);for(const b of next(a,i%ints.length)){add(a,b);walk(b,i+1)}}walk({s,f,m:strings[s]+f},0);return edges}
 for(let s=0;s<strings.length;s++)for(let f=minF;f<=Math.min(end,maxF);f++){const a={s,f,m:strings[s]+f},i=ints.indexOf(pc(a.m-root));if(i>=0)for(const b of next(a,i))add(a,b)}
 return edges
}
function enharmonicNames(root){const r=notePC(root);return [...new Set([root,...ROOT_NAMES.filter(n=>notePC(n)===r&&n.length<=2)])]}
function tuningTarget(hz,reference=440,step=1,offset=0,selected=null){
 const m=69+12*Math.log2(hz/reference),target=selected===null?Math.round((m-offset/100)/step)*step+offset/100:selected+12*Math.round((m-selected-offset/100)/12)+offset/100;
 return {m,target,frequency:reference*2**((target-69)/12),cents:(m-target)*100};
}

// Added without changing historical chord IDs used in the open-voicing library.
CHORD_TYPES.push(['(♭5)','מז׳ור עם קווינטה מוקטנת','triad',[0,4,6],[1,3,5]]);
const BASE_CHORD_IDS=[0,1,2,3,27,4,5];
const ADD_LOW=[['none','ללא'],['six','6 · סקסטה גדולה'],['minor','♭7 · ספטימה קטנה'],['major','7 · ספטימה גדולה'],['dim','𝄫7 · ספטימה מוקטנת']];
const ADD_HIGH=[['♭9',13,9],['9',14,9],['♯9',15,9],['11',17,11],['♯11',18,11],['♭13',20,13],['13',21,13]];
function constructChord(base,low='none',high=[]){
 const t=CHORD_TYPES[base]||CHORD_TYPES[0],pairs=t[3].map((n,i)=>[n,t[4][i]]);
 if(low!=='none')pairs.push(low==='six'?[9,6]:[low==='minor'?10:low==='major'?11:9,7]);
 for(const [_,n,d] of ADD_HIGH)if(high.includes(n))pairs.push([n,d]);
 pairs.sort((a,b)=>a[0]-b[0]);const intervals=pairs.map(p=>p[0]),degrees=pairs.map(p=>p[1]);
 const exact=CHORD_TYPES.find(x=>String(x[3])===String(intervals)&&String(x[4])===String(degrees));
 let suffix=t[0];
 if(exact)suffix=exact[0];else{
 if(low==='six')suffix+='6';if(low==='minor')suffix=base===2?'m7♭5':base===27?'7♭5':base===3?'7♯5':base===5?'7sus4':suffix+'7';if(low==='major')suffix=base===1?'m(maj7)':suffix+'maj7';if(low==='dim')suffix=base===2?'dim7':suffix+'(𝄫7)';
 if(high.length)suffix+=(low==='none'?'add':'(')+high.map(n=>ADD_HIGH.find(h=>h[1]===n)?.[0]).filter(Boolean).join(',')+(low==='none'?'':')');
 }
 return {name:suffix||'Major',suffix,intervals,degrees};
}
function chordPartsFromType(index){
 const t=CHORD_TYPES[index]||CHORD_TYPES[0],base=BASE_CHORD_IDS.find(i=>String(CHORD_TYPES[i][3])===String(t[3].slice(0,3)))??0;
 const i=t[4].findIndex(x=>x===6||x===7),n=t[3][i],low=i<0?'none':t[4][i]===6?'six':n===9?'dim':n===10?'minor':'major';
 return {base,low,high:t[3].filter(n=>n>12)};
}
function matchingScales(pitches,preferredRoot){
 const set=new Set(pitches),matches=[];
 for(const r of set){for(const [id,label,ints,degs] of SCALE_CATALOG){if(ints.length!==set.size||!ints.every(n=>set.has(pc(r+n))))continue;
  const rootName=preferredRoot&&notePC(preferredRoot)===r?preferredRoot:COMMON_ROOTS[r];
  matches.push({id,root:r,rootName,label,name:rootName+' '+label.split(' · ').at(-1).split(' / ')[0],map:contextNames(rootName,ints,degs),intervals:ints,degrees:degs});
 }}return matches;
}

// Color identifies the quality of a triad, not its pitches.
function triadHue(intervals){
 const key=[...new Set(intervals.map(n=>((n%12)+12)%12))].sort((a,b)=>a-b).join(',');
 return ({'0,4,7':'#67aee9','0,4,8':'#7779e9','0,3,7':'#e77983','0,3,6':'#c34b74','0,2,7':'#a1aab0','0,5,7':'#a1aab0','0,4,6':'#dab264'})[key]||'#73d5af';
}
function inversionVoicing(intervals,root,inversion){
 const notes=intervals.map(n=>root+n).sort((a,b)=>a-b);
 for(let i=0;i<inversion;i++)notes.push(notes.shift()+12);
 return notes.sort((a,b)=>a-b);
}
function normalizeRhythm(data,meter,division,levels){
 return Array.from({length:meter},(_,i)=>{
 const values=Array.isArray(data?.[i])&&data[i].length?data[i].slice(0,8):Array.from({length:division},(_,j)=>j?1:levels[i]??1);
 return values.map(x=>[0,1,2,3].includes(x)?x:1)
 })
}
function rhythmPlan(rows,bpm){
 return rows.flatMap((row,beat)=>row.map((level,sub)=>({beat,sub,level,time:(beat+sub/row.length)*60/bpm,duration:60/bpm/row.length})))
}

// Pitch-class evidence (not a guaranteed source separation).
function addChroma(out,midi,value){
 const low=Math.floor(midi),f=midi-low,soft=f*f*(3-2*f);
 out[((low%12)+12)%12]+=value*(1-soft);out[((low+1)%12+12)%12]+=value*soft;
}
function chromagramFromSpectrum(db,sampleRate,fftSize,ref=440){
 const hzBin=sampleRate/fftSize,lo=Math.max(2,Math.floor(28/hzBin)),hi=Math.min(db.length-2,Math.ceil(3200/hzBin));
 const peaks=[];let strongest=-Infinity;
 for(let i=lo;i<=hi;i++)if(db[i]>db[i-1]&&db[i]>=db[i+1]&&db[i]>-92){
  const l=db[i-1],c=db[i],r=db[i+1],den=l-2*c+r,shift=Number.isFinite(den)&&den!==0?Math.max(-.5,Math.min(.5,.5*(l-r)/den)):0;
  const freq=(i+shift)*hzBin,power=c-.25*(l-r)*shift;strongest=Math.max(strongest,power);peaks.push({freq,power});
 }
 const out=new Float32Array(12);if(strongest<-86)return out;
 const selected=peaks.filter(p=>p.power>=Math.max(-88,strongest-39)).sort((a,b)=>a.freq-b.freq);
 for(const p of selected){
  // A harmonic with a strong lower fundamental contributes less, but is
  // not removed entirely: a second played note can coincide with it.
  let suppression=1;
  for(const lower of selected){if(lower.freq>=p.freq*.75)break;const ratio=p.freq/lower.freq,k=Math.round(ratio);if(k>=2&&k<=9&&Math.abs(p.freq-k*lower.freq)<Math.max(hzBin*.75,p.freq*.009)&&lower.power>=p.power-14){suppression=Math.min(suppression,k===2?.25:.14)}}
  const value=Math.pow(10,(p.power-strongest)/25)*suppression;
  addChroma(out,69+12*Math.log2(p.freq/ref),value);
 }
 const absolute=Math.max(0,Math.min(1,(strongest+88)/46));const max=Math.max(1,...out);
 return out.map(v=>Math.min(1,v/max)*absolute);
}
