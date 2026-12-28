# makes the pauses between the parts equal: python3 pause.py lesson10 2.0 start1-end1 start2-end2 ...  (the places come from silencedetect)
import sys,subprocess,numpy as np
d,L=sys.argv[1],float(sys.argv[2]);f=d+'/voice.mp3';SR=44100
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.int16)
out=[];p=0
for w in sys.argv[3:]:
    a,b=map(float,w.split('-'));e=min(.15,(b-a)/3)          # keep a little of the real sound on each side
    i,j=int((a+e)*SR),int((b-e)*SR);out+=[x[p:i],np.zeros(int((L-2*e)*SR),np.int16)];p=j
out.append(x[p:]);y=np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ac','1','-ar',str(SR),'-i','-','-b:a','192k',f],input=y.tobytes(),check=True)
print(d,round(len(x)/SR,2),'->',round(len(y)/SR,2))
