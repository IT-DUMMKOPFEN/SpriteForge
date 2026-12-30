// node tools/test.js - prueft Bildaufbau, Farbregeln, Schatten, Sprite-Daten, PNG und Uebersetzung
const F=require('../ui/all.js'),I=require('../ui/i18n.js'),assert=require('assert');
let n=0;const still=new Set(),kl=[];
const chk=c=>{const cols=F.outColors(c),rows=F.rowsFor(c),{w,h}=F.field(c),L=w*h;
 for(const r of rows)for(let f=0;f<c.phases;f++){const p=F.frame(c,r,f,{}),id=[c.kind,c.size,r.id,f,c.phases,c.mode].join(' ');n++;assert.equal(p.length,L);
  assert(p.some(v=>v>=0&&(!F.isMono(c)||v===1)),'leer '+id);for(const v of p)assert(v>=-1&&v<cols.length);
  if(F.isMono(c))assert.equal(p.includes(-1),c.shadow);
  if(F.isC64(c))for(let y=0;y<h;y++)for(const x of[0,1,22,23])assert.equal(p[y*w+x],-1,'ausserhalb 20x20 '+id);
  if(c.mode==='multi')for(let i=0;i<L;i+=2)assert.equal(p[i],p[i+1],'Doppelpixel');
  if(r.dir==='L'){const q=F.frame(c,rows.find(z=>z.id===r.base+'R'),f,{});for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(p[y*w+x],q[y*w+w-1-x]);}
  if(F.hasShadow(c)){const s=F.shadow(c,r,f,{});for(let i=0;i<L;i++)if(p[i]>=0)assert(s[i]===0,'Schatten deckt nicht '+id);}}
 for(const r of rows.filter(r=>r.dir!=='L')){const s=new Set();for(let f=0;f<c.phases;f++)s.add(F.frame(c,r,f,{}).join());if(s.size<2)still.add([c.kind,c.size,r.base,c.phases,c.mode].join(' '));}};
const chk0=c=>{const L=F.outColors(c).length;for(const r of F.rowsFor(c))for(let f=0;f<c.phases;f++)for(const v of F.frame(c,r,f,{}))assert(v>=-1&&v<L);};
(async()=>{
for(const mode in F.MODES)for(const phases of[2,4,8]){const o={mode,phases,extras:true,objects:true,shadow:phases!==4,rim:phases===2,fight:phases===8};
 if(o.shadow&&!F.canShadow({mode}))o.shadow=false;
 const all=process.argv.includes('alles'),k=Object.keys(F.MODES).indexOf(mode)+phases/2;for(const [i,p] of F.PRESETS.entries())if(all||(i+k)%23===0)chk({...F.preset(p),...o});for(let s=1;s<=(all?60:5);s++)chk({...F.randomize(F.DEF,s,{},s%2?'alle':'tiere'),...o});}
for(const mode in F.MODES)for(const ph of[2,4,8]){const c={...F.preset(F.PRESETS[1]),mode,phases:ph},{w,h}=F.field(c),b=Buffer.from(await F.png(F.sheet(c,{})));assert.equal(b.readUInt32BE(16),ph*w);assert.equal(b.readUInt32BE(20),21*h);}
for(const res of[32,48,64])for(const mode of['bit','dither','color'])for(const [i,p] of F.PRESETS.entries())if((i+res)%(process.argv.includes('alles')?3:37)===0)chk({...F.preset(p),mode,res,phases:[2,4,8][i/3%3|0],extras:true,objects:true,shadow:mode!=='color'&&i%2===0,rim:i%4===0,outline:i%2===1,style:i%5?'16':'8'});
for(const res of[32,48,64]){const c={...F.preset(F.PRESETS[1]),res},b=Buffer.from(await F.png(F.sheet(c,{})));assert.equal(b.readUInt32BE(16),8*res);assert.equal(b.readUInt32BE(20),21*res);}
for(const [i,p] of F.PRESETS.entries())if(process.argv.includes('alles')||i%4===0){const ms=Object.keys(F.MODES),mode=ms[(i/4|0)%6],res=[16,32,48,64][(i>>1)%4];chk({...F.preset(p),look:'real',palette:i%2?'auto':'c64',mode,res,phases:[8,4,2][i%3],extras:true,fight:true,objects:false,shadow:F.canShadow({mode})&&i%4===1,rim:i%8===1});}
for(const [i,p] of F.PRESETS.entries())if(process.argv.includes('alles')||i%5===0){const ms=Object.keys(F.MODES),mode=ms[(i/5|0)%6],res=[64,48,32,16][(i>>1)%4];chk({...F.preset(p),look:'manga',palette:i%2?'auto':'c64',mode,res,phases:[2,8,4][i%3],extras:true,fight:true,objects:false,outline:i%3>0,shadow:F.canShadow({mode})&&i%4===1,rim:i%8===1});}
// 32 und 64 Farben: Anzahl, gueltige Nummern, PNG-Palette
for(const depth of[32,64])for(const look of['comic','real','manga'])for(const [i,p] of F.PRESETS.entries())if(i%61===depth%5){const c={...F.preset(p),look,mode:'color',depth,res:[16,32,48,64][i%4],palette:['auto','amiga32','own','nes64'][i%4],phases:4,extras:true,outline:i%2===0},L=F.outColors(c);assert(L.length===(c.palette==='nes64'&&depth===64?55:depth),'Farbzahl '+L.length);chk(c);}
for(const depth of[32,64])chk0({...F.DEF,sheet:'fx',mode:'color',depth,res:64});
{const c={...F.preset(F.PRESETS[3]),look:'manga',mode:'color',depth:64,res:64,palette:'auto'},used=new Set(F.sheet(c,{}).data);assert(used.size>30,'zu wenig Farben benutzt '+used.size);}
// Tiere und Monster in jedem Stil und jeder Groesse, neue Monster auch in den C64-Modi
{const X=F.WESEN_KINDS;assert(F.NEU.every(k=>F.OPT.kind[k]&&F.isCreature(k)&&X.includes(k)),'neue Art nicht eingetragen');for(const k in F.OPT.kind)if(F.isCreature(k))assert(X.includes(k),'ohne Real und Manga: '+k);
 X.forEach((kind,i)=>{for(const face of Object.keys(F.facesOf(kind)))for(const look of['real','manga'])for(const [j,res] of[16,32,48,64].entries())chk0({...F.DEF,kind,face,look,res,size:['klein','mittel','gross'][(i+j)%3],palette:'auto',depth:[16,32,64][j%3],phases:4,extras:true,fight:true,outline:look==='manga'});
  for(const mode of['bit','hires','hdither','multi'])chk({...F.DEF,kind,face:Object.keys(F.facesOf(kind))[0],look:F.NEU.includes(kind)?'comic':'real',mode,phases:4,extras:true,fight:true});});
 for(const k of F.NEU)assert(F.PRESETS.some(p=>p.o.kind===k),'keine Vorlage '+k);}
// Feste Paletten: Farbzahl, Grundfarben, gelten fuer jede Figur, aus heisst unveraendert
{const ids=new Set();for(const d of[16,32,64]){const L=F.FIXPAL[d];assert(L.length>=20&&L.length<=30,'Anzahl Paletten '+d);for(const [i,p] of L.entries()){assert(!ids.has(p.id));ids.add(p.id);assert(p.colors.length===d&&p.colors.every(h=>/^#[0-9a-f]{6}$/.test(h)),p.id);assert(F.FIXGROUPS[p.group],p.id);
  const hue=p.colors.map(h=>{const [r,g,b]=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),x=Math.max(r,g,b),n=Math.min(r,g,b),e=x-n;return e<30?-1:((x===r?(g-b)/e+6:x===g?(b-r)/e+2:(r-g)/e+4)*60)%360;});for(const [n,z] of[['Rot',h=>h>=342||h>=0&&h<20],['Gelb',h=>h>=36&&h<76],['Gruen',h=>h>=74&&h<170],['Blau',h=>h>=185&&h<256]])assert(hue.some(z),n+' fehlt in '+p.id);
  for(let k=0;k<4;k++){const c={...F.preset(F.PRESETS[(i*41+k*97)%F.PRESETS.length]),mode:'color',depth:d,look:['comic','real','manga'][k%3],res:[16,32,48,64][k],palette:['c64','own','auto','nes'][k],phases:4,fix:true,fixed:{...F.DEF.fixed,[d]:p.id}};assert.deepEqual(F.colorsOf(c),p.colors);assert.deepEqual(F.outColors(c),p.colors);chk0(c);assert.deepEqual(F.colorsOf({...c,fix:false}),F.colorsOf({...c,fix:false,fixed:F.DEF.fixed}));}
  if(i%7===0)chk0({...F.DEF,sheet:'fx',depth:d,mode:'color',phases:4,fix:true,fixed:{...F.DEF.fixed,[d]:p.id}});}}
 assert.equal(F.colorsOf({...F.DEF,mode:'hires',fix:true}).join(),F.colorsOf({...F.DEF,mode:'hires'}).join());}
// Brustgroesse wirkt nur bei erwachsenen Frauen in Mittel oder Gross
for(const look of['comic','real','manga']){const g=o=>F.frame({...F.DEF,sex:'w',look,res:64,palette:'auto',weapon:'keine',...o},F.ROWS.find(r=>r.id==='idleR'),1,{}).join();const s=new Set(['klein','normal','gross'].map(brust=>g({brust})));assert.equal(s.size,3,'Brust '+look);
 for(const o of[{age:'jung'},{size:'klein'},{sex:'m'}]){assert.equal(g({...o,brust:'klein'}),g({...o,brust:'gross'}));assert(!F.hasBust({...F.DEF,sex:'w',...o}));}}
// Krabbeln: beide Einstellungen fuer Haare und Umhang ergeben andere Bilder, Stehen bleibt gleich
for(const look of['comic','real','manga'])for(const o of[{hair:'mega'},{hair:'flechtpferd'},{hair:'zoepfe'},{back:'umhang'}]){const c={...F.DEF,look,res:64,palette:'auto',weapon:'keine',sex:'w',...o},g=(fall,id)=>F.frame({...c,fall},F.ROWS.find(r=>r.id===id),1,{}).join();assert.notEqual(g('ruecken','crawlR'),g('boden','crawlR'),look+JSON.stringify(o));assert.equal(g('ruecken','idleR'),g('boden','idleR'));}
// Knappe Kleidung nie an jungen oder kleinen Menschen
for(const [age,size]of[['jung','gross'],['erwachsen','klein']])for(const k of['top','bottom','bein'])for(const v in F.OPT[k]){const d=F.dress({...F.DEF,age,size,[k]:v});assert(!['bikini','badeanzug','mini','korsett','traeger','netz'].includes(d.top)&&!['slip','hotpants','minirock','keine'].includes(d.bottom)&&!['netz','over'].includes(d.bein),k+v);}
// Krabbeln im realen Stil: Haende und Knie auf dem Boden, nichts darunter
for(const look of['real','manga'])for(const size of['gross','mittel','klein'])for(let f=0;f<8;f++){const c={...F.DEF,look,size,res:64,palette:'auto',phases:8,weapon:'keine'},p=F.frame(c,F.ROWS.find(r=>r.id==='crawlR'),f,{});let n=0;for(let x=30;x<64;x++)if(p[62*64+x]>=0||p[63*64+x]>=0||p[61*64+x]>=0)n++;assert(n>=2,'Hand in der Luft '+look+size+f);}
for(let s=1;s<=60;s++)chk({...F.randomize(F.DEF,s*7,{},'menschen'),look:'real',palette:'auto',mode:'color',res:48,phases:4,extras:true,fight:true});
for(const k in F.OPT)for(const v in F.OPT[k])for(const r of F.ROWS.filter(r=>r.dir!=='L'&&!r.fx))F.frame({...F.DEF,[k]:v,face:Object.keys(F.facesOf(k==='kind'?v:'mensch'))[0],look:'real',res:32,palette:'auto'},r,3,{});
for(const k in F.OPT)for(const v in F.OPT[k])for(const r of F.ROWS.filter(r=>r.dir!=='L'&&!r.fx))F.frame({...F.DEF,[k]:v,face:Object.keys(F.facesOf(k==='kind'?v:'mensch'))[0],look:'manga',res:48,depth:32,palette:'auto'},r,2,{});
let fxn=0;for(const mode in F.MODES)for(const res of[16,64])for(const q in process.argv.includes('alles')?F.FXCOLORS:{original:1})for(const phases of[2,4,8]){const c={...F.DEF,sheet:'fx',mode,res,fxcolor:q,phases,shadow:F.canShadow({mode})},L=F.outColors(c).length;for(const r of F.rowsFor(c)){let full=0;for(let f=0;f<phases;f++){const p=F.frame(c,r,f,{});fxn++;if(p.some(v=>v>0||v===0&&!F.isMono(c)))full++;for(const v of p)assert(v>=-1&&v<L);if(mode==='multi')for(let i=0;i<p.length;i+=2)assert.equal(p[i],p[i+1]);}assert(full>=phases-2,'leer '+r.id+mode+res);}}
console.log(fxn+' Explosionsbilder geprueft');
// Sprite-Daten zurueckrechnen
for(const mode of['bit','dither','hires','hdither','multi']){const c={...F.preset(F.PRESETS[5]),mode,shadow:mode!=='multi',extras:true},sp=F.sprites(c,{},false),{w,h}=F.field(c),dx=F.isC64(c)?0:4,dy=F.isC64(c)?0:5;assert.equal(sp.front.length,31*8*64);
 sp.table.forEach(t=>t.idx.forEach((ix,f)=>{const p=F.frame(c,t.row,f,{}),d=sp.front.subarray(ix*64);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+dx,B=d[(y+dy)*3+(X>>3)];if(mode==='multi'){const v=B>>(6-(X&6))&3;assert.equal(v-1,p[y*w+x]);}else assert.equal(B>>(7-(X&7))&1,p[y*w+x]>=0&&!(F.isMono(c)&&p[y*w+x]===0)?1:0);}}));
 const u=F.sprites(c,{},true);assert(u.count<sp.count);u.table.forEach((t,a)=>t.idx.forEach((ix,f)=>assert.deepEqual(u.front.subarray(ix*64,ix*64+64),sp.front.subarray((a*8+f)*64,(a*8+f)*64+64))));}
I.lang='en';Object.assign(I.EN,F.PRESET_EN);const all=[...F.PRESETS.flatMap(p=>[p.name,p.group]),...F.ROWS.map(r=>r.name),...Object.values(F.MODES),...F.C64_NAMES,...Object.values(F.FXCOLORS),...Object.values(F.RANDOM_GROUPS),...Object.values(F.PALETTES).map(p=>p.name),...Object.values(F.OPT).flatMap(Object.values),...Object.keys(F.OPT.kind).flatMap(k=>Object.values(F.facesOf(k)))];all.forEach(I.t);assert.equal([...I.miss].join('|'),'');
for(const p of F.PRESETS)for(const k in p.o)assert(k==='face'?F.facesOf(p.o.kind||'mensch')[p.o[k]]:F.OPT[k][p.o[k]],p.name+' '+k);
for(const k in F.OPT)for(const v in F.OPT[k])for(const mode in F.MODES)for(const r of F.ROWS)F.frame({...F.DEF,[k]:v,face:Object.keys(F.facesOf(k==='kind'?v:'mensch'))[0],mode},r,3,{});
{const m=new Map();for(const p of F.PRESETS){const k=F.frame({...F.preset(p)},F.ROWS[1],2,{}).join();if(m.has(k))console.log('gleich aussehend:',p.name,m.get(k));m.set(k,p.name);}}
assert.equal(new Set(F.PRESETS.map(p=>p.name)).size,F.PRESETS.length,'Name doppelt');
console.log(n+' Frames geprueft,',F.PRESETS.length,'Vorlagen,',Object.keys(F.OPT.kind).length,'Arten');if(still.size)console.log('ohne sichtbare Bewegung:',still.size,[...still].slice(0,60).join(' | '));})().catch(e=>{console.error(e.stack);process.exit(1)});
