# Baut icon.png (1024 x 1024): Kaempferin mit Sprungtritt vor einer Explosion. Danach: npx tauri icon icon.png -o src-tauri/icons
import subprocess, json, math
from PIL import Image, ImageDraw, ImageFilter
js = """const F=require('./ui/all.js');const c={...F.preset(F.PRESETS.find(p=>p.name==='Karateka-Frau')),look:'real',palette:'auto',res:64,outline:false};c.colors.accent='#e2401c';
const row=id=>F.ROWS.find(r=>r.id===id);const e={...F.DEF,sheet:'fx',palette:'auto',res:64,fxseed:5};
console.log(JSON.stringify({a:Array.from(F.frame(c,row('jumpkickR'),3,{})),ac:F.outColors(c),b:Array.from(F.frame(e,row('fx_gross'),2,{})),bc:F.outColors(e)}))"""
d = json.loads(subprocess.check_output(['node', '-e', js]))
def grid(p, cols, k):
    im = Image.new('RGBA', (64*k, 64*k)); g = ImageDraw.Draw(im)
    for i, v in enumerate(p):
        if v >= 0: g.rectangle((i % 64*k, i//64*k, i % 64*k+k-1, i//64*k+k-1), fill=cols[v])
    return im
N = 1024; base = Image.new('RGBA', (N, N)); mask = Image.new('L', (N, N)); ImageDraw.Draw(mask).rounded_rectangle((84, 84, 939, 939), 190, fill=255)
bg = Image.new('RGBA', (N, N)); g = ImageDraw.Draw(bg)
for y in range(N):
    t = y/N; g.line((0, y, N, y), fill=(int(34+30*t), int(26+10*t), int(58-6*t), 255))
for i in range(16):  # Strahlen
    a = i*math.pi/8+.1; g.polygon([(512, 512), (512+900*math.cos(a), 512+900*math.sin(a)), (512+900*math.cos(a+.18), 512+900*math.sin(a+.18))], fill=(92, 40, 74, 255))
fx = grid(d['b'], d['bc'], 14); bg.alpha_composite(fx, (512-448, 512-448))
fig = grid(d['a'], d['ac'], 13); box = fig.getbbox(); fig = fig.crop(box); pos = (512-fig.width//2, 520-fig.height//2)
sil = Image.new('RGBA', fig.size, (22, 14, 34, 255)); sil.putalpha(fig.getchannel('A'))
for dx in (-13, 0, 13):
    for dy in (-13, 0, 13): bg.alpha_composite(sil, (pos[0]+dx, pos[1]+dy))
bg.alpha_composite(fig, pos)
sh = Image.new('RGBA', (N, N)); sh.paste((0, 0, 0, 120), (0, 14), mask); base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18))); base.paste(bg, (0, 0), mask)
ImageDraw.Draw(base).rounded_rectangle((88, 88, 935, 935), 186, outline=(255, 170, 80, 255), width=9)
base.save('icon.png')
