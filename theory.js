'use strict';
// Pitch class controls sound and color; letter spelling follows the musical context.
const LETTERS=['C','D','E','F','G','A','B'], LETTER_PC=[0,2,4,5,7,9,11], LETTER_HE=['דו','רה','מי','פה','סול','לה','סי'];
const ROOT_NAMES=['C','C♯','D♭','D','D♯','E♭','E','F','F♯','G♭','G','G♯','A♭','A','A♯','B♭','B','C♭','B♯','E♯','F♭'];
function notePC(name){return pc(LETTER_PC[LETTERS.indexOf(name[0])]+(name.match(/♯/g)||[]).length-(name.match(/♭/g)||[]).length)}
function noteHebrew(name){const base=LETTER_HE[LETTERS.indexOf(name[0])];return base+(name.includes('♯')?(name.includes('♯♯')?' דיאז כפול':' דיאז'):name.includes('♭')?(name.includes('♭♭')?' במול כפול':' במול'):'')}
function spellTone(rootName,rootPc,semitones,degree){const letter=LETTERS[(LETTERS.indexOf(rootName[0])+degree-1)%7],natural=LETTER_PC[LETTERS.indexOf(letter)],offset=pc(rootPc+semitones-natural+6)-6;return letter+(offset>0?'♯'.repeat(offset):'♭'.repeat(-offset))}
const SCALE_DEGREES={major:[1,2,3,4,5,6,7],minor:[1,2,3,4,5,6,7],pent:[1,3,4,5,7],majorPent:[1,2,3,5,6],triad:[1,3,5],minorTriad:[1,3,5]};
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
function arpeggioRoutes(strings,end,root,intervals){
 const target=[...new Set(intervals.map(pc))].sort((a,b)=>a-b);if(!target.includes(0)||target.length<3||target.length>4)return [];
 target.push(12);const routes=[];
 for(let s=strings.length-1;s>=0;s--)for(let f=0;f<=end;f++){
  const start=strings[s]+f;if(pc(start)!==root)continue;let best=null,bestCost=Infinity;
  function walk(i,path,min,max,cost){
   if(i===target.length){const span=max-min,score=cost+span*4+(span===4?9:0);if(score<bestCost){bestCost=score;best=path.slice()}return}
   const prev=path.at(-1),m=start+target[i];
   for(let k=prev.s;k>=Math.max(0,prev.s-1);k--){const n=m-strings[k];if(n<0||n>end)continue;
    const lo=n>0?Math.min(min,n):min,hi=n>0?Math.max(max,n):max;if(hi-lo>4)continue;
    walk(i+1,[...path,{s:k,f:n,m}],lo,hi,cost+Math.abs(n-prev.f)*.65+(k===prev.s?1.2:0));
   }
  }
  walk(1,[{s,f,m:start}],f||Infinity,f||0,0);
  if(best)routes.push({steps:best,score:bestCost,position:Math.min(...best.map(x=>x.f)),top:Math.max(...best.map(x=>x.f))});
 }
 return routes.sort((a,b)=>a.position-b.position||a.score-b.score||b.steps[0].s-a.steps[0].s);
}
