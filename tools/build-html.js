// Baut die Browser-Fassung als eine einzige Datei: Sprite-Forge.html
const fs=require('fs'),p=f=>fs.readFileSync(__dirname+'/../ui/'+f,'utf8');
let h=p('index.html');
h=h.replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+p('style.css')+'</style>');
for(const f of ['i18n.js','core.js','palettes.js','presets.js','real.js','wesen.js','misch.js','bosse.js','bewegung.js','reiter.js','fallen.js','plus.js','gesicht.js','fx.js','app.js'])h=h.replace(`<script src="${f}"></script>`,()=>'<script>\n'+p(f)+'</script>');
fs.writeFileSync(__dirname+'/../Sprite-Forge.html',h);console.log('Sprite-Forge.html',h.length);
