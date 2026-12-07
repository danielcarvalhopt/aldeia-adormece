import json,subprocess,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
scenes=json.loads((root/'scripts/presentation-story.json').read_text())
t=0
for i,s in enumerate(scenes):
 p=root/f'tmp/video/voice-{i:02}.aiff'
 subprocess.run(['say','-v','Joana (Portuguese (Portugal))','-r','166','-o',str(p),s['voice']],check=True)
 d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
 s.update(duration=round(d+2.0,2),start=round(t,2),audio=str(p));t+=s['duration']
(root/'tmp/video/timeline.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2))
print(f'{len(scenes)} cenas · {t:.1f} segundos')
