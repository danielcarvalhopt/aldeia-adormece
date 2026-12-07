"""Render the presentation from actual UI captures, original cards and local narration."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import subprocess, json, math, random, textwrap, wave, bisect
ROOT=Path(__file__).resolve().parents[1]
TMP=ROOT/'tmp/video'; OUT=ROOT/'output/video'; OUT.mkdir(parents=True,exist_ok=True)
SCENES=json.loads((TMP/'timeline.json').read_text()); W,H,FPS=1920,1080,30
CREDITS=json.loads((ROOT/'src/credits.json').read_text())
BG=(19,35,47); INK=(237,231,218); COPPER=(198,154,107); MUTED=(160,178,188)
fontdir=Path('/System/Library/Fonts/Supplemental')
def font(size,bold=False,sans=False):return ImageFont.truetype(str(fontdir/('Arial Bold.ttf' if sans and bold else 'Arial.ttf' if sans else 'Georgia Bold.ttf' if bold else 'Georgia.ttf')),size)
F={s:font(s) for s in [24,26,32,64,70,78,100,116]}
def wrap(text,f,maxw):
 words=text.split();lines=[];line=''
 for word in words:
  candidate=(line+' '+word).strip()
  if f.getlength(candidate)>maxw and line:lines.append(line);line=word
  else:line=candidate
 if line:lines.append(line)
 return lines

def textblock(draw,text,xy,f,fill,maxw=None,linegap=1.23):
 lines=text.split('\n') if maxw is None else wrap(text,f,maxw)
 for i,line in enumerate(lines):draw.text((xy[0],xy[1]+i*f.size*linegap),line,font=f,fill=fill)
 return len(lines)*f.size*linegap

def rounded(im,r):
 im=im.convert('RGBA');m=Image.new('L',im.size);ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),radius=r,fill=255);im.putalpha(m);return im

def shot(name,phone=False):
 im=Image.open(TMP/f'captures/{name}.jpg').convert('RGB')
 if phone:
  im=im.resize((350,760),Image.Resampling.LANCZOS)
  layer=Image.new('RGBA',(390,800));d=ImageDraw.Draw(layer);d.rounded_rectangle((0,0,389,799),radius=46,fill=(8,16,24),outline=(84,101,112),width=2)
  layer.alpha_composite(rounded(im,30),(20,20));d.rounded_rectangle((155,7,235,12),radius=3,fill=(75,91,99));return layer
 # Remove scrollbar; keep the actual application screenshot intact.
 im=im.crop((0,0,im.width-12,im.height));im=im.resize((1080,758),Image.Resampling.LANCZOS)
 layer=Image.new('RGBA',(1092,792));d=ImageDraw.Draw(layer);d.rounded_rectangle((0,0,1091,791),radius=16,fill=(35,53,67),outline=(74,91,103),width=1)
 for x,c in [(21,(186,128,112)),(39,(194,169,112)),(57,(130,165,143))]:d.ellipse((x,11,x+7,18),fill=c)
 d.text((85,7),'A Aldeia Adormece',font=font(13,sans=True),fill=MUTED)
 layer.alpha_composite(rounded(im,9),(6,28));return layer

class Motion:
 def __init__(self,name,phone):
  self.data=json.loads((TMP/'motion'/name/'frames.json').read_text());self.phone=phone
  self.times=[f['time']-self.data['started'] for f in self.data['frames']]
  self.length=self.data['ended']-self.data['started'];self.index=-1;self.layer=None
 def frame(self,t):
  idx=max(0,bisect.bisect_right(self.times,t)-1)
  if idx==self.index:return self.layer
  self.index=idx;im=Image.open(self.data['frames'][idx]['file']).convert('RGB')
  if self.phone:
   im=im.resize((350,760),Image.Resampling.LANCZOS)
   layer=Image.new('RGBA',(390,800));d=ImageDraw.Draw(layer)
   d.rounded_rectangle((0,0,389,799),radius=42,fill=(8,16,24),outline=(84,101,112),width=2)
   layer.alpha_composite(rounded(im,26),(20,20))
  else:
   im=im.resize((1140,641),Image.Resampling.LANCZOS)
   layer=Image.new('RGBA',(1152,675));d=ImageDraw.Draw(layer)
   d.rounded_rectangle((0,0,1151,674),radius=15,fill=(35,53,67),outline=(74,91,103),width=1)
   d.text((22,7),'A Aldeia Adormece · Narrador',font=font(13,sans=True),fill=MUTED)
   layer.alpha_composite(rounded(im,8),(6,28))
  self.layer=layer;return layer

def motion_layers(scene,t):
 clips=scene.get('clips',[])
 if not clips:return []
 length=max(c.length for c,x,y in clips)
 # Both perspectives share the original capture clock; keep a brief opening and closing hold.
 speed=min(1,length/max(1,scene['duration']-3))
 cliptime=max(0,(t-1)*speed)
 return [(c.frame(cliptime),x,y) for c,x,y in clips]

def card(name,width,angle):
 im=rounded(Image.open(ROOT/f'public/assets/{name}.webp').resize((width,int(width*1.5)),Image.Resampling.LANCZOS),15)
 return im.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)

rng=random.Random(18)
base=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(base)
# Quiet engraved sky: intentional film treatment based on the original card palette.
for cx,cy,r in [(1390,520,350),(1390,520,405),(1390,520,460)]:d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(37,52,62),width=1)
for i in range(90):
 x,y=rng.randint(30,1890),rng.randint(30,1020);a=rng.randint(42,72);d.ellipse((x,y,x+1,y+1),fill=(a,a+6,a+6))
d.line((100,104,1820,104),fill=(48,64,75),width=1)
d.text((100,52),'A ALDEIA ADORMECE',font=font(22,bold=True),fill=INK)
d.text((1632,59),'A apresentação',font=font(18,sans=True),fill=MUTED)
# Thin copper timeline and consistent subtitle safe area.
d.line((100,1017,1820,1017),fill=(48,64,75),width=2)

# Split narration into readable subtitle phrases; timings proportional to speech length.
subtitles=[]
for i,s in enumerate(SCENES):
 dur=round(s['duration']*FPS)/FPS;s['duration']=dur
 s['start']=sum(x['duration'] for x in SCENES[:i])
 words=s['voice'].split();chunks=[];current=''
 for word in words:
  cand=(current+' '+word).strip()
  if len(cand)>83 and current:chunks.append(current);current=word
  else:current=cand
 if current:chunks.append(current)
 speechdur=dur-2;weight=sum(len(c) for c in chunks);offset=.7
 s['subs']=[]
 for chunk in chunks:
  length=speechdur*len(chunk)/weight
  s['subs'].append((offset,offset+length,chunk));subtitles.append((s['start']+offset,s['start']+offset+length,chunk));offset+=length

def timecode(t):
 ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
(OUT/'A-Aldeia-Adormece-legendas.srt').write_text('\n\n'.join(f'{i+1}\n{timecode(a)} --> {timecode(b)}\n{t}' for i,(a,b,t) in enumerate(subtitles))+'\n')
(OUT/'Apresentacao-guiao.md').write_text('# A Aldeia Adormece — apresentação\n\nNarração sintetizada em português de Portugal. Capturas reais da aplicação em partidas de demonstração.\n\n'+'\n\n'.join(f'## {timecode(s["start"])} — {s["title"].replace(chr(10)," ")}\n\n{s["voice"]}' for s in SCENES)+'\n\n## Créditos\n\nCoordenação e grafismo do jogo: André do Estaminé. Banda sonora: João Neves. Ilustrações: autores creditados no livro de regras original e na aplicação. Adaptação digital demonstrativa; não é uma edição oficial.\n')
frames=[]
for i,s in enumerate(SCENES):
 bg=base.copy();d=ImageDraw.Draw(bg)
 kind=s['kind'];intro=kind in ['intro','outro'];phone=kind in ['phone','motion-phone'];dual=kind=='dual'
 x,y=100,(160 if kind=='credits' else 137 if dual else 270 if intro else 310 if phone else 245)

 if not dual:d.text((x,y-65),s['label'],font=font(25,sans=True),fill=COPPER)
 titlefont=font(50 if dual else 100 if kind=='intro' else 72 if kind=='outro' else 76 if phone else 62,bold=False)
 th=textblock(d,s['title'],(x,y),titlefont,INK)
 textblock(d,s['sub'],(x,y+th+(10 if dual else 42)),font(27,sans=True),MUTED,maxw=1600 if kind=='credits' else 1150 if dual else 720 if intro else 610 if phone else 540,linegap=1.4)
 d.text((100,1034),f'{i+1:02} / {len(SCENES):02}',font=font(16,sans=True),fill=COPPER)
 d.text((1550,1034),'O jogo continua à mesa.',font=font(17,sans=True),fill=MUTED)
 layers=[]
 if intro:
  for name,width,angle,pos in [('vidente',245,18,(1020,310)),('bruxa',245,-18,(1450,300)),('lobeco',292,3,(1260,225))]:layers.append((card(name,width,angle),*pos))
  d.text((1180,800),'Ninguém é quem parece.',font=font(28),fill=COPPER)
  if kind=='outro':
   textblock(d,'Grafismo · André do Estaminé\nBanda sonora · João Neves\nIlustrações · autores creditados no jogo original',(100,750),font(20,sans=True),MUTED,linegap=1.5)
 elif kind=='credits':
  if s['page']=='illustrators':
   for index,name in enumerate(CREDITS['illustrators']):
    col,row=divmod(index,12)
    d.text((100+col*870,370+row*40),name,font=font(27,sans=True),fill=INK)
  else:
   blocks=[('COORDENAÇÃO E GRAFISMO DO JOGO',CREDITS['coordination']),('BANDA SONORA',CREDITS['soundtrack']),('THE WEREWOLVES OF MILLER’S HOLLOW (2001) · CHARACTERS (2012)','Philippe des Pallières e Hervé Marly'),('ULTIMATE WEREWOLF ARTIFACTS (2011)','Ted Alspach')]
   for index,(label,name) in enumerate(blocks):
    yblock=365+index*115
    d.text((100,yblock),label,font=font(20,sans=True),fill=COPPER)
    d.text((100,yblock+32),name,font=font(32),fill=INK)
 elif kind in ['dual','motion-phone']:
  s['clips']=[(Motion(s['motion']+'-jogador',True),1400 if dual else 1240,110)]
  if dual:
   s['clips'].append((Motion(s['motion']+'-narrador',False),100,235))
   d.text((1420,80),'JOGADOR · '+s['role'],font=font(18,sans=True),fill=COPPER)
 else:
  layers=[(shot(s['shot'],phone),1240 if phone else 748,110 if phone else 115)]
  if phone:
   # Small original illustration as a visual bridge to the tabletop game.
   decor=card('lobeco' if s['shot'] in ['secret','role-detail','player-vote'] else 'vidente',185,13)
   layers.insert(0,(decor,1000,400))
  if s.get('second'):s['second_layer']=shot(s['second'],True)
 s['background']=bg;s['layers']=layers
 # Prepared text rasters keep captions sharp at native resolution.
 caps=[]
 for a,b,txt in s['subs']:
  cap=Image.new('RGBA',(W,100));dc=ImageDraw.Draw(cap);f=font(29,sans=True);lines=wrap(txt,f,1560)
  for j,line in enumerate(lines):dc.text(((W-f.getlength(line))/2,12+j*35),line,font=f,fill=INK)
  caps.append((a,b,cap))
 s['captions']=caps
 preview=bg.convert('RGBA')
 for im,px,py in layers+motion_layers(s,s['duration']*.5):preview.alpha_composite(im,(px,py))
 if caps:preview.alpha_composite(caps[0][2],(0,916))
 preview.convert('RGB').save(TMP/f'preview-{i:02}.jpg',quality=92)

if '--preview' in __import__('sys').argv:print('Previews ready');raise SystemExit
# Voice master: each sentence starts after the scene has settled.
voice=bytearray()
for i,s in enumerate(SCENES):
 pcm=subprocess.check_output(['ffmpeg','-v','error','-i',s['audio'],'-f','s16le','-ar','48000','-ac','1','-'])
 n=round(s['duration']*48000);lead=round(.7*48000)*2;chunk=bytes(lead)+pcm;voice.extend(chunk[:n*2]+bytes(max(0,n*2-len(chunk))))
with wave.open(str(TMP/'narration.wav'),'wb') as wf:wf.setnchannels(1);wf.setsampwidth(2);wf.setframerate(48000);wf.writeframes(voice)
total=sum(s['duration'] for s in SCENES)
cmd=['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(TMP/'narration.wav'),'-stream_loop','-1','-i',str(ROOT/'public/assets/banda-sonora.mp3'),'-filter_complex',f'[1:a]volume=1.0,alimiter=limit=0.93[voice];[2:a]atrim=0:{total},asetpts=PTS-STARTPTS,volume=0.17,afade=t=in:d=3,afade=t=out:st={total-5}:d=5[music];[voice][music]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.96[a]','-map','0:v','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',str(total),str(OUT/'A-Aldeia-Adormece-Apresentacao-new.mp4')]
process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i,s in enumerate(SCENES):
 dur=s['duration'];N=round(dur*FPS);print(f'Rendering scene {i+1}/{len(SCENES)}: {s["title"].replace(chr(10)," ")}',flush=True)
 for frame in range(N):
  t=frame/FPS;im=s['background'].convert('RGBA')
  for layer,x,y in motion_layers(s,t):im.alpha_composite(layer,(x,y))
  for j,(layer,x,y) in enumerate(s['layers']):
   entrance=round(30*math.exp(-t*3));floaty=round(3*math.sin(t*.6+j))
   im.alpha_composite(layer,(x,y+entrance+floaty))
  if s.get('second_layer') and t>dur*.43:
   overlay=s['second_layer'];alpha=min(1,(t-dur*.43)/.5)
   if alpha<1:overlay=overlay.copy();overlay.putalpha(overlay.getchannel('A').point(lambda a:int(a*alpha)))
   im.alpha_composite(overlay,(1240,110+round(30*math.exp(-t*3))+round(3*math.sin(t*.6+1))))
  for a,b,cap in s['captions']:
   if a<=t<b:im.alpha_composite(cap,(0,916));break
  draw=ImageDraw.Draw(im);progress=(s['start']+t)/total;draw.line((100,1017,100+int(1720*progress),1017),fill=COPPER,width=2)
  if t<.45 or t>dur-.45:
   alpha=min(1,t/.45,(dur-t)/.45);im=Image.blend(Image.new('RGBA',(W,H),(*BG,255)),im,max(0,alpha))
  process.stdin.write(im.convert('RGB').tobytes())
process.stdin.close();code=process.wait()
if code:raise SystemExit(code)
(OUT/'A-Aldeia-Adormece-Apresentacao-new.mp4').replace(OUT/'A-Aldeia-Adormece-Apresentacao.mp4')
(OUT/'Apresentacao-guiao.md').write_text((OUT/'Apresentacao-guiao.md').read_text()+'\n\n'+(ROOT/'CREDITOS.md').read_text())
print(f'Finished: {total:.2f} seconds',flush=True)
