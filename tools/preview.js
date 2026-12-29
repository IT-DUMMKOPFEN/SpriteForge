// node tools/preview.js <modus> <vorlagen,...|*|Gruppe> <vorsatz> - Boegen zur Sichtpruefung
const F=require('../ui/all.js'),fs=require('fs');const [,,mode,names,file]=process.argv;
(async()=>{const q=names.split(','),ps=F.PRESETS.filter(p=>names==='*'||q.includes(p.name)||q.includes(p.group));
for(const [i,p] of ps.entries()){const c={...F.preset(p),mode,extras:true,objects:true};fs.writeFileSync(file+'_'+i+'.png',await F.png(F.sheet(c,{})));}console.log(ps.length)})();
