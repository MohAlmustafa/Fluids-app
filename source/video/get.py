# after the voice is made: python3 get.py lesson3 [url]  -> voice.mp3, tim.js (captions get the short signs: Pf, YP, KCl ...)
import sys,json,subprocess,re,os
d=sys.argv[1]
if len(sys.argv)>2: subprocess.run(['curl','-sS','-f','-o',d+'/voice.mp3',sys.argv[2]],check=True)
print(subprocess.run(['python3','align.py',d+'/script.txt',d+'/voice.mp3',d+'/tim.json'],capture_output=True,text=True).stdout)
T=json.load(open(d+'/tim.json'));os.remove(d+'/tim.json')
R=[('H T H P','HTHP'),('R P M','rpm'),('p s i','psi'),('E D T A','EDTA'),('A P I','API'),('P H P A','PHPA'),('L G S','LGS'),('M B T','MBT'),('C E C','CEC'),('L C M','LCM'),('M W D','MWD'),('E C D','ECD'),('C O D','COD'),('B O D','BOD'),('B H A','BHA'),('C M C','CMC'),('P A C','PAC'),('H E C','HEC'),('H two S','H₂S'),('C O two','CO₂'),('K C L','KCl'),('P F','Pf'),('M F','Mf'),('P M','Pm'),('P V','PV'),('Y P','YP'),('K O H','KOH'),('E S','ES'),('N T U','NTU')]
for j,b in enumerate(T['jobs']):
  for k,s in enumerate(b['s']):
    v=len(s[2])/(s[1]-s[0])
    if (v<9.5 or v>22) and k: print('CHECK',j,k,round(v,1),s)
    for a,z in R: s[2]=re.sub(r'\b'+a+r'\b',z,s[2])
# numbered parts: the voice says only the title, so an empty first sentence keeps the place of the number (it stays on the screen)
P=re.split(r'\n\s*\n',open(d+'/script.txt').read().strip())
for p,b in zip(P,T['jobs']):
  if p.startswith('[long pause]') and not re.search(r'\] Remember( three things\.|:)',p): b['s'].insert(0,[b['s'][0][0],b['s'][0][0],''])
open(d+'/tim.js','w').write('window.TIM='+json.dumps(T,ensure_ascii=False));print([len(b['s']) for b in T['jobs']],T['end'])
