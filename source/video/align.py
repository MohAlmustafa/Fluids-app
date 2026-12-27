# finds the start and end of every sentence: python3 align.py script.txt voice.mp3 out.js
import re,subprocess,sys,json
txt=open(sys.argv[1],encoding='utf-8').read().strip()
jobs=[[x.strip() for x in re.findall(r'[^.!?]+[.!?]+',b.replace('[long pause]','').strip().replace('\n',' '))] for b in re.split(r'\n\s*\n',txt)]
o=subprocess.run(['ffmpeg','-i',sys.argv[2],'-af','silencedetect=-36dB:0.12','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.-]+)',o)];en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
dur=[int(a)*3600+int(b)*60+float(c) for a,b,c in re.findall(r'Duration: (\d+):(\d+):([\d.]+)',o)][0]
sil=[(a,b) for a,b in zip(st,en) if a>.05 and b<dur-.05]
big=sorted(sorted(sil,key=lambda s:s[0]-s[1])[:len(jobs)-1]); print('job pauses',[round(b-a,2) for a,b in big]); third=sorted([b-a for a,b in sil],reverse=True); print('next longest',[round(x,2) for x in third[len(jobs)-1:len(jobs)+2]])
out=[];edge=[(0,0)]+big+[(dur,dur)]
for j,S in enumerate(jobs):
    a=edge[j][1];b=edge[j+1][0];ins=[s for s in sil if s[0]>a+.1 and s[1]<b-.1];sp=(b-a)
    W=[len(s)+4 for s in S];tot=sum(W);n=len(S)-1
    # DP: choose n silences in order, close to expected time and long
    INF=1e9;m=len(ins);best=[[INF]*(m+1) for _ in range(n+1)];bk=[[0]*(m+1) for _ in range(n+1)]
    for k in range(m+1):best[0][k]=0
    def cost(i,k,pk):
        t0=a if pk==0 else ins[pk-1][1];r=(ins[k-1][0]-t0);exp=W[i-1]/tot*sp;return ((r-exp)/(.35*exp+.35))**2-3.2*min(.9,ins[k-1][1]-ins[k-1][0])
    # full DP over previous
    D={(0,0):(0,None)}
    for i in range(1,n+1):
        for k in range(i,m+1):
            c=[(D[(i-1,p)][0]+cost(i,k,p),p) for p in range(i-1,k) if (i-1,p) in D]
            if c:D[(i,k)]=min(c)
    if n:
        def last(k):
            r=b-ins[k-1][1];e=W[-1]/tot*sp;return ((r-e)/(.35*e+.35))**2
        k=min((x for x in range(n,m+1) if (n,x) in D),key=lambda x:D[(n,x)][0]+last(x));seq=[]
        for i in range(n,0,-1):seq.append(k);k=D[(i,k)][1]
        seq=seq[::-1]
    else:seq=[]
    ts=[a]+[ins[k-1][1] for k in seq];te=[ins[k-1][0] for k in seq]+[b]
    out.append({'s':[[round(x,2),round(y,2),s] for x,y,s in zip(ts,te,S)]})
    if '-v' in sys.argv:
        for x in out[-1]['s']:print(j,x)
json.dump({'jobs':out,'end':round(dur+1.8,2)},sys.stdout if 0 else open(sys.argv[3],'w'),ensure_ascii=False);print('end',dur)
