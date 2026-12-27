const cv=document.getElementById('c'),g=cv.getContext('2d');let C={x:540,y:330,z:1};
const CY='#35d6e8',HOLE=92,PO=36,PI_=21,BITY=1352,MWD=[960,1060],MOT=[1090,1250];
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
/* ---------- background, drawn once ---------- */
const BX=-1700,BY=-900,BW=3500,BH=2900,Q=1.4,bg=document.createElement('canvas');bg.width=BW*Q;bg.height=BH*Q;
(function(){const c=bg.getContext('2d'),r=rng(7);c.scale(Q,Q);c.translate(-BX,-BY);
 let s=c.createLinearGradient(0,-560,0,0);s.addColorStop(0,'#7fc4dd');s.addColorStop(1,'#dff1f4');c.fillStyle=s;c.fillRect(BX,BY,BW,900);
 c.fillStyle='rgba(255,255,255,.75)';[[-700,-330,1.3],[-250,-430,.9],[520,-400,1.2],[880,-300,.9]].forEach(([x,y,k])=>{[[0,0,60],[55,-18,48],[105,4,42],[-50,8,40]].forEach(q=>{c.beginPath();c.arc(x+q[0]*k,y+q[1]*k,q[2]*k,0,7);c.fill()});c.fillRect(x-70*k,y+4*k,200*k,40*k)});
 const wave=(y,a,p)=>x=>y+a*Math.sin(x/170+p)+a*.5*Math.sin(x/61+p*2.3);
 const L=[[0,'#5f8f3e','g'],[26,'#6b4a30','d'],[190,'#8a633f','d'],[330,'#7d5a3c','d'],[520,'#76706a','s'],[690,'#c79547','w'],[930,'#b0652f','w'],[1130,'#71594a','r'],[1430,'#3f2d24','d']];
 L.forEach((l,i)=>{const w=wave(l[0],i<2?3:13,i*1.7);c.save();c.beginPath();c.moveTo(BX,BY+BH);for(let x=BX;x<=BX+BW;x+=12)c.lineTo(x,w(x));c.lineTo(BX+BW,BY+BH);c.closePath();const gr=c.createLinearGradient(0,l[0],0,l[0]+320);gr.addColorStop(0,l[1]);gr.addColorStop(1,'#2c1f18');c.fillStyle=l[1];c.fill();c.globalAlpha=.35;c.fillStyle=gr;c.fill();c.globalAlpha=1;c.clip();
  c.strokeStyle='rgba(20,10,5,.45)';c.lineWidth=5;c.beginPath();for(let x=BX;x<=BX+BW;x+=12)c.lineTo(x,w(x));c.stroke();
  const y1=(L[i+1]||[1700])[0],n=l[2];
  if(n==='d')for(let k=0;k<(y1-l[0])*3.7;k++){const x=BX+r()*BW,y=l[0]+r()*(y1-l[0]+20),q=1.5+r()*5;c.fillStyle=r()<.5?'rgba(0,0,0,.22)':'rgba(255,225,190,.16)';c.beginPath();c.ellipse(x,y,q*1.3,q,r()*3,0,7);c.fill()}
  if(n==='s')for(let k=0;k<1500;k++){const x=BX+r()*BW,y=l[0]+r()*(y1-l[0]+20),q=30+r()*100;c.strokeStyle=r()<.55?'rgba(0,0,0,.28)':'rgba(255,255,255,.13)';c.lineWidth=1+r()*3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+q/2,y+r()*8-4,x+q,y+r()*6-3);c.stroke()}
  if(n==='w'){for(let k=0;k<290;k++){const x=BX+r()*BW,y=l[0]+r()*(y1-l[0]+20),q=90+r()*240;c.strokeStyle=r()<.5?'rgba(90,40,0,.25)':'rgba(255,230,170,.22)';c.lineWidth=2+r()*4;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+q/3,y-9,x+q*.66,y+11,x+q,y);c.stroke()}for(let k=0;k<1500;k++){c.fillStyle='rgba(70,30,0,.22)';c.beginPath();c.arc(BX+r()*BW,l[0]+r()*(y1-l[0]+20),1+r()*1.8,0,7);c.fill()}}
  if(n==='r')for(let k=0;k<2500;k++){const x=BX+r()*BW,y=l[0]-10+r()*(y1-l[0]+40),q=14+r()*30,m=6+Math.floor(r()*3),b=95+r()*65;c.beginPath();for(let j=0;j<m;j++){const a=j/m*6.283+r()*.5,d=q*(.7+r()*.4);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.85)}c.closePath();c.fillStyle=`rgb(${b},${b*.8|0},${b*.66|0})`;c.fill();c.strokeStyle='rgba(35,22,15,.9)';c.lineWidth=3;c.stroke();c.beginPath();c.moveTo(x-q*.45,y-q*.25);c.lineTo(x+q*.1,y-q*.45);c.strokeStyle='rgba(255,240,220,.28)';c.lineWidth=2.5;c.stroke()}
  c.restore()});
})();
/* ---------- helpers ---------- */
const steel=(x0,x1)=>{const q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'#4e565e');q.addColorStop(.28,'#c3cad0');q.addColorStop(.55,'#8b939b');q.addColorStop(1,'#383f46');return q};
const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
function arrow(x,y,len,ang,col,w=11){g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=col;g.beginPath();g.moveTo(-len/2,-w*.38);g.lineTo(len/2-w*1.1,-w*.38);g.lineTo(len/2-w*1.1,-w);g.lineTo(len/2,0);g.lineTo(len/2-w*1.1,w);g.lineTo(len/2-w*1.1,w*.38);g.lineTo(-len/2,w*.38);g.closePath();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=5;g.fill();g.restore()}
const R0=rng(21),CUT=Array.from({length:150},()=>({side:R0()<.5?-1:1,p:R0(),x:R0(),s:.75+R0()*.8,k:.72+R0()*.5,r:R0()*6,v:Array.from({length:6},()=>.7+R0()*.5),c:R0()<.5?'#b98352':(R0()<.5?'#8f6a4a':'#cda77b')}));
function stone(x,y,q,rot,v,c){if(!v.forEach)v=CUT[3].v;g.save();g.translate(x,y);g.rotate(rot);g.beginPath();v.forEach((d,j)=>{const a=j/v.length*6.283;g.lineTo(Math.cos(a)*q*d,Math.sin(a)*q*d*.8)});g.closePath();g.fillStyle=c;g.fill();g.lineWidth=1.6;g.strokeStyle='#3b2413';g.stroke();g.restore()}

/* timing: window.TIM.jobs[j].s[k] = [start,end,text] */
const J=TIM.jobs,END=TIM.end,q=(j,k)=>J[j].s[Math.min(k,J[j].s.length-1)][0],B=J.map((x,j)=>j?x.s[0][0]-.45:0);B.push(END+9);
let OFF=[];const pump=t=>{let v=1;for(const[a,b]of OFF)v=Math.min(v,1-ease((t-a)/.8)*(1-ease((t-b)/.8)));return v};
const PH=[0];let phReady=0;function phi(t){if(!phReady){for(let i=1;i<24*400;i++)PH[i]=PH[i-1]+pump(i/24)/24;phReady=1}const k=t*24,i=Math.floor(k);return mix(PH[i],PH[i+1],k-i)}
const on=(t,a,b,f=.45)=>ease((t-a)/f)*(1-ease((t-b+f)/f)),ramp=(t,a,b)=>ease((t-a)/(b-a));
function world(t,st={}){const f=phi(t),pu=pump(t),Z=Object.assign({ann:.8,gel:0,fall:0,heat:0,cake:0,filt:0,pulse:0,px:0,bulge:0,salt:0,wash:0,kick:0,frac:0,gas:0,buoy:0},st);
 g.drawImage(bg,BX,BY,BW,BH);
 /* derrick and surface */
 g.strokeStyle='#5d6770';g.lineWidth=7;g.beginPath();g.moveTo(-105,-60);g.lineTo(-38,-520);g.lineTo(38,-520);g.lineTo(105,-60);g.stroke();g.lineWidth=3.2;g.beginPath();for(let i=0;i<8;i++){const y=-60-i*57,y2=y-57,w=105-i*8.3,w2=w-8.3;g.moveTo(-w,y);g.lineTo(w2,y2);g.moveTo(w,y);g.lineTo(-w2,y2);g.moveTo(-w2,y2);g.lineTo(w2,y2)}g.stroke();
 g.fillStyle='#48525b';g.fillRect(-150,-62,300,14);[[-140],[-70],[62],[130]].forEach(q=>g.fillRect(q[0],-48,10,50));
 /* hole */
 g.fillStyle='#0d2238';g.beginPath();g.moveTo(-HOLE,-30);g.lineTo(HOLE,-30);g.lineTo(HOLE,BITY-30);g.quadraticCurveTo(HOLE,BITY+34,0,BITY+36);g.quadraticCurveTo(-HOLE,BITY+34,-HOLE,BITY-30);g.closePath();g.fill();
 const mg=g.createLinearGradient(-HOLE,0,HOLE,0);mg.addColorStop(0,'#14627c');mg.addColorStop(.25,'#1c869f');mg.addColorStop(.75,'#1c869f');mg.addColorStop(1,'#14627c');g.fillStyle=mg;g.fill();
 /* heat on the rock below the bit */
 rockfx(t,f,Z);const ht=Z.heat;if(ht>0){const q=g.createRadialGradient(0,BITY+10,10,0,BITY+10,150);q.addColorStop(0,`rgba(255,80,20,${.85*ht})`);q.addColorStop(1,'rgba(255,80,20,0)');g.fillStyle=q;g.fillRect(-190,BITY-150,380,300)}
 g.strokeStyle='#2b1c12';g.lineWidth=4;g.beginPath();g.moveTo(-HOLE,470);g.lineTo(-HOLE,BITY-30);g.quadraticCurveTo(-HOLE,BITY+34,0,BITY+36);g.quadraticCurveTo(HOLE,BITY+34,HOLE,BITY-30);g.lineTo(HOLE,470);g.stroke();
 /* flow streaks in the annulus */
 g.lineCap='round';for(let i=0;i<70;i++){const s=i%2?1:-1,x=s*(PO+8+(i*37%46)),y=BITY-((f*170*(1+(i%5)*.06)+i*97)%(BITY-10));if(y<-20)continue;g.strokeStyle='rgba(150,240,250,.33)';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+22);g.stroke()}
 /* cuttings */
 CUT.forEach((c,i)=>{const T=BITY+10,y=Math.min(T-((f*115*c.k+c.p*T)%T)+Z.fall*c.k,Z.fall>0?1285-(i*13%150):1e9),x=c.side*(PO+11+c.x*(HOLE-PO-22))+Math.sin(f*2+i)*2;if(y>10&&y<T-12)stone(x,y,6.2*c.s,c.r+f*(i%3-1)*1.1,c.v,c.c)});
 for(let i=0;i<26;i++){const u=((f*1.5+i/26)%1),a=-Math.PI*(.06+.88*((i*7%26)/26)),d=20+u*62;const x=Math.cos(a)*d*1.0,y=BITY+20+Math.sin(a)*d*.25-u*40;if(Math.abs(x)<HOLE-6&&pu>.3)stone(x*1.05,y,4+i%4,i+u*4,CUT[i].v,CUT[i].c)}
 /* gel network */
 const ge=Z.gel;if(ge>0){g.save();g.beginPath();g.rect(-HOLE+3,520,HOLE-PO-4,760);g.rect(PO+1,520,HOLE-PO-4,760);g.clip();g.globalAlpha=ge*.75;g.strokeStyle='#a9f7ff';g.lineWidth=1.3;g.beginPath();const r=rng(5),N={};for(let a=-7;a<=7;a++)for(let b=0;b<56;b++)N[a+'_'+b]=[a*15+r()*9,520+b*14+r()*8];for(let a=-7;a<7;a++)for(let b=0;b<55;b++){const p=N[a+'_'+b];[[a+1,b],[a,b+1],[a+1,b+1]].forEach((q,k)=>{if(k<2||(a+b)%2){const z=N[q[0]+'_'+q[1]];g.moveTo(...p);g.lineTo(...z)}})}g.stroke();g.fillStyle='#d9fcff';for(const k in N){g.beginPath();g.arc(N[k][0],N[k][1],1.7,0,7);g.fill()}g.restore()}
 /* filter cake on the permeable sands (690 to 1130) */
 const ck=Z.cake;if(ck>.05){[-1,1].forEach(s=>{g.fillStyle='#6d4a2c';g.beginPath();g.moveTo(s*HOLE,672);for(let y=690;y<=1120;y+=8)g.lineTo(s*(HOLE-ck*(1+.16*Math.sin(y/9)+.1*Math.sin(y/3.7))),y);g.lineTo(s*HOLE,1138);g.closePath();g.fill();g.strokeStyle='#d3a270';g.lineWidth=1.4;g.stroke()});
  }const dr=Z.filt;if(dr>0){for(let i=0;i<44;i++){const s=i%2?1:-1,u=(t*.33+i*.137)%1;if((i%11)/11>dr)continue;const x=s*(HOLE+2+u*44),y=700+(i*53%410);g.globalAlpha=(1-u)*.95;g.fillStyle='#8fecff';g.beginPath();g.ellipse(x,y,4.4,2.7,0,0,7);g.fill();g.globalAlpha=1}}
 /* casing */
 [-1,1].forEach(s=>{g.fillStyle='#9b9a94';g.fillRect(s>0?HOLE:-HOLE-15,0,15,470);g.fillStyle=steel(s*HOLE-6,s*HOLE+6);g.fillRect(s*HOLE-6,-34,11,512);g.fillStyle='#59636c';g.beginPath();g.moveTo(s*(HOLE-6),478);g.lineTo(s*(HOLE+22),478);g.lineTo(s*(HOLE+5),440);g.fill()});
 annfx(t,f,Z);g.save();g.translate(Z.px,0);
 /* drill string */
 g.fillStyle=steel(-PO,PO);g.fillRect(-PO,-240,PO*2,1530);for(let y=-120;y<900;y+=170){g.fillStyle=steel(-PO-8,PO+8);rr(-PO-8,y,PO*2+16,34,6);g.fill()}
 g.fillStyle=steel(-PO-11,PO+11);rr(-PO-11,930,PO*2+22,360,6);g.fill();
 const ig=g.createLinearGradient(-PI_,0,PI_,0);ig.addColorStop(0,'#1295ad');ig.addColorStop(.5,'#46dcec');ig.addColorStop(1,'#1295ad');g.fillStyle=ig;g.fillRect(-PI_,-236,PI_*2,1536);
 for(let y=-230;y<1290;y+=66){const Y=-230+((y+230+f*150)%1520);if(!(Y>MOT[0]-25&&Y<MOT[1]+10))arrow(0,Y,34,Math.PI/2,pu>.4?'#f4ffff':'rgba(244,255,255,.35)',10)}
 /* annulus arrows, up */
 const aa=Z.ann;if(aa&&pu>.3)for(let y=0;y<1290;y+=105){const Y=1290-((y+f*115)%1290);[-1,1].forEach(s=>{g.globalAlpha=aa;arrow(s*(PO+HOLE)/2*1.02,Y,40,-Math.PI/2,CY,11);g.globalAlpha=1})}
 /* motor */
 g.save();rr(-PI_-5,MOT[0],PI_*2+10,MOT[1]-MOT[0],5);g.fillStyle='#0f3b4d';g.fill();g.clip();g.lineWidth=13;for(let k=0;k<2;k++){g.strokeStyle=k?'#ffb545':'#e8edf0';g.beginPath();for(let y=MOT[0]-10;y<=MOT[1]+10;y+=4)g.lineTo(Math.sin(y/17-f*7+k*Math.PI)*13,y);g.globalAlpha=k?.95:.9;g.stroke()}g.globalAlpha=1;g.restore();
 /* MWD tool and pulses */
 rr(-11,MWD[0],22,MWD[1]-MWD[0],7);g.fillStyle='#f0a02c';g.fill();g.strokeStyle='#5b3500';g.lineWidth=2;g.stroke();g.fillStyle='#fff3d6';for(let i=0;i<3;i++){g.beginPath();g.arc(0,MWD[0]+24+i*26,4.5,0,7);g.fill()}
 const pl=Z.pulse;if(pl>0)for(let i=0;i<9;i++){const u=((t*.55+i/9)%1),y=MWD[0]-u*640;g.globalAlpha=pl*(1-u*.6);g.strokeStyle='#ffd166';g.lineWidth=5;g.beginPath();g.arc(0,y+18,20,-Math.PI*.82,-Math.PI*.18);g.stroke();g.globalAlpha=1}
 /* bit */
 const bx=0,by=BITY-62;g.fillStyle=steel(-48,48);g.beginPath();g.moveTo(-34,by);g.lineTo(34,by);g.lineTo(72,by+44);g.quadraticCurveTo(76,by+86,0,by+90);g.quadraticCurveTo(-76,by+86,-72,by+44);g.closePath();g.fill();g.strokeStyle='#22282d';g.lineWidth=2.5;g.stroke();
 const hot=ht;for(let b=0;b<6;b++){const a=b/6*6.283+f*3.2,q=Math.cos(a),x=Math.sin(a);if(q<-.05)continue;g.strokeStyle='rgba(30,36,42,.75)';g.lineWidth=3;g.beginPath();g.moveTo(x*32,by+4);g.quadraticCurveTo(x*80,by+44,x*20,by+89);g.stroke();for(let j=0;j<5;j++){const v=j/4,px=x*(66-46*v*v)+3,py=by+36+v*49;g.beginPath();g.arc(px,py,5.6,0,7);g.fillStyle=`rgb(${mix(40,255,hot)|0},${mix(46,110,hot)|0},${mix(52,40,hot)|0})`;g.fill();g.strokeStyle='#dfe5e9';g.lineWidth=1.6;g.stroke()}}
 if(pu>.2){[-46,-16,16,46].forEach((x,i)=>{const e=(t*2.4+i*.3)%1;g.strokeStyle='rgba(120,245,255,.9)';g.lineWidth=7;g.setLineDash([13,10]);g.lineDashOffset=-t*170;g.beginPath();g.moveTo(x*.5,by+84);g.quadraticCurveTo(x*1.15,BITY+30,x*1.75,BITY+4);g.stroke();g.setLineDash([])})}
 if(Z.buoy>0)[-52,0,52].forEach(x=>{g.globalAlpha=Z.buoy;arrow(x,1452+Math.sin(t*4)*7,112,-Math.PI/2,'#ffd166',22);g.globalAlpha=1})
 g.restore();surface(t,f,pu)}
function surface(t,f,pu){/* top drive, hose, flowline, shaker, pit, pump */
 g.fillStyle='#e0a030';rr(-44,-330,88,92,10);g.fill();g.strokeStyle='#5b3500';g.lineWidth=3;g.stroke();g.strokeStyle='#39434b';g.lineWidth=5;g.beginPath();g.moveTo(0,-520);g.lineTo(0,-330);g.stroke();
 const pipe=(pts,w,c2,dir)=>{g.lineJoin='round';[['#424c55',w+9],[c2,w]].forEach(q=>{g.strokeStyle=q[0];g.lineWidth=q[1];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()});if(pu>.3){g.strokeStyle='rgba(240,255,255,.95)';g.lineWidth=w*.28;g.setLineDash([16,24]);g.lineDashOffset=-f*110;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.setLineDash([])}};
 /* clean mud: pit > pump > standpipe > top drive */
 pipe([[560,84],[660,84],[660,20]],15,'#1aa7be');pipe([[660,-36],[660,-196],[150,-196],[110,-290],[44,-290]],14,'#1aa7be');
 /* pump */
 g.fillStyle='#c8463a';rr(612,-44,130,64,8);g.fill();g.strokeStyle='#541610';g.lineWidth=3;g.stroke();g.fillStyle='#7e251c';for(let i=0;i<3;i++){g.beginPath();g.arc(638+i*32,-12,11,0,7);g.fill()}const w=f*7;g.strokeStyle='#ffd9d3';g.lineWidth=3.5;for(let i=0;i<3;i++){g.beginPath();g.moveTo(638+i*32,-12);g.lineTo(638+i*32+Math.cos(w+i*2)*9,-12+Math.sin(w+i*2)*9);g.stroke()}
 /* bell nipple and flowline */
 g.fillStyle=steel(-HOLE,HOLE);g.fillRect(-HOLE-10,-46,22,46);g.fillRect(HOLE-12,-46,22,46);pipe([[HOLE-6,-18],[190,-18],[262,-64],[292,-64]],26,'#1c869f');
 for(let i=0;i<6;i++){const u=((f*.38+i/6)%1),x=mix(HOLE,292,u),y=x<190?-18:mix(-18,-64,cl((x-190)/72));stone(x,y+3,5.5,u*7,CUT[i].v,CUT[i].c)}
 /* pit in the ground */
 g.fillStyle='#39434b';g.beginPath();g.moveTo(300,22);g.lineTo(588,22);g.lineTo(568,126);g.lineTo(320,126);g.fill();g.fillStyle='#22a6bd';g.beginPath();g.moveTo(309,48+Math.sin(t*3)*1.5);for(let x=309;x<=579;x+=10)g.lineTo(x,48+Math.sin(x/22+t*4)*2.4*pu);g.lineTo(566,118);g.lineTo(323,118);g.fill();
 /* shaker */
 const v=Math.sin(t*75)*2.2*pu;g.fillStyle='#48525b';g.fillRect(318,-22,12,46);g.fillRect(520,-10,12,34);g.save();g.translate(v,-v*.7);g.fillStyle='#7f8a94';g.beginPath();g.moveTo(284,-88);g.lineTo(556,-50);g.lineTo(556,-14);g.lineTo(284,-34);g.fill();g.fillStyle='#14344a';g.beginPath();g.moveTo(294,-80);g.lineTo(556,-43);g.lineTo(556,-26);g.lineTo(294,-46);g.fill();g.strokeStyle='#e8eef2';g.lineWidth=3;g.setLineDash([5,4]);g.beginPath();g.moveTo(294,-44);g.lineTo(556,-24);g.stroke();g.setLineDash([]);
 for(let i=0;i<16;i++){const u=((f*.16+i/16)%1),x=mix(300,562,u),y=mix(-53,-33,u)-Math.abs(Math.sin(t*16+i))*5;stone(x,y,6.5,i+u*5,CUT[i+20].v,CUT[i+20].c)}g.restore();
 if(pu>.2)for(let i=0;i<34;i++){const u=((t*1.7+i*.171)%1),x=305+(i*37%150);g.strokeStyle='rgba(75,220,238,.85)';g.lineWidth=3;const y=mix(-36+(x-300)*.076,46,u);g.beginPath();g.moveTo(x,y);g.lineTo(x,y+9);g.stroke()}
 /* cuttings box */
 g.fillStyle='#5a4632';g.fillRect(596-34,-2+0,0,0);for(let i=0;i<6;i++){const u=((f*.5+i/6)%1);stone(566+u*16,-30+u*52,6,u*6+i,CUT[i+40].v,CUT[i+40].c)}
}
const sx=x=>540+(x-C.x)*C.z,sy=y=>330+(y-C.y)*C.z;
function brackets(x,y,w,h,c='#8df0fb'){g.strokeStyle=c;g.lineWidth=2.4;const q=13;g.beginPath();[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(p=>{g.moveTo(p[0]+q*p[2],p[1]);g.lineTo(p[0],p[1]);g.lineTo(p[0],p[1]+q*p[3])});g.stroke()}
function panel(x,y,w,h,a){g.globalAlpha=a;g.fillStyle='rgba(16,26,38,.86)';g.fillRect(x,y,w,h);brackets(x,y,w,h)}
function call(t,a,b,wx,wy,x,y,big,small,col){const k=on(t,a,b);if(k<=0)return;g.font='700 28px Inter';let w=g.measureText(big).width;g.font='500 21px Inter';w=Math.max(w,small?g.measureText(small).width:0)+40;const h=small?82:54,px=sx(wx),py=sy(wy);g.save();g.globalAlpha=k;g.strokeStyle='#fff';g.lineWidth=2.4;const ex=x>px?x:x+w,ey=y+h/2,m=x>px?-34:34;g.beginPath();g.moveTo(px,py);g.lineTo(ex+m,ey);g.lineTo(ex,ey);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(px,py,6,0,7);g.fill();panel(x,y,w,h,k);g.fillStyle=col||'#fff';g.font='700 28px Inter';g.fillText(big,x+20,y+36);if(small){g.fillStyle='#bfeff6';g.font='500 21px Inter';g.fillText(small,x+20,y+66)}g.restore()}

/* effects in the rock and in the annulus */
function rockfx(t,f,Z){
 if(Z.salt>0){g.save();g.globalAlpha=Z.salt;[-1,1].forEach(s=>{const w=70*Z.wash;g.fillStyle='#e9d9d6';g.beginPath();g.moveTo(s*1700,524);g.lineTo(s*HOLE,524);g.quadraticCurveTo(s*(HOLE+w*2),606,s*HOLE,688);g.lineTo(s*1700,688);g.fill();g.strokeStyle='rgba(160,110,110,.45)';g.lineWidth=2;const r=rng(9);for(let k=0;k<150;k++){const x=s*(HOLE+w+20+r()*900),y=534+r()*140,z=5+r()*9;g.strokeRect(x,y,z,z)}g.fillStyle='#1c869f';g.beginPath();g.moveTo(s*(HOLE-3),524);g.quadraticCurveTo(s*(HOLE+w*2),606,s*(HOLE-3),688);g.fill();for(let i=0;i<14;i++){const u=(t*.4+i/14)%1;g.globalAlpha=Z.salt*(1-u)*Z.wash;g.fillStyle='#fff';g.fillRect(s*(HOLE+w*.9-u*70),560+(i*29%100)-u*40,5,5)}g.globalAlpha=Z.salt});g.restore()}
 if(Z.frac>0){const F=(pts,w)=>{const L=Z.frac*(pts.length-1),n=Math.floor(L);g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<=n;i++)g.lineTo(...pts[i]);if(n<pts.length-1)g.lineTo(mix(pts[n][0],pts[n+1][0],L-n),mix(pts[n][1],pts[n+1][1],L-n));g.lineJoin='round';g.lineCap='round';g.strokeStyle='#23130a';g.lineWidth=w+7;g.stroke();g.strokeStyle='#2fc4d8';g.lineWidth=w;g.stroke()};const P=[[HOLE-4,900],[150,888],[205,905],[262,880],[330,896],[395,870],[470,884]];F(P,14);F([[205,905],[250,940],[310,948],[372,975]],8);F([[262,880],[300,842],[360,830],[400,800]],7);F(P.map(p=>[-p[0],p[1]+30]),11);for(let i=0;i<10;i++){const u=((t*.35+i/10)%1)*Z.frac;stone(mix(HOLE,440,u),897-u*16+Math.sin(i+u*9)*4,4.5,u*6,CUT[i].v,CUT[i].c)}}
 if(Z.kick>0)for(let i=0;i<54;i++){const u=(t*.3+i/54)%1;if(u>.34)continue;const s=i%3?1:-1,v=u/.34;g.globalAlpha=Z.kick*Math.min(1,v*4);g.fillStyle='#ffb02e';g.beginPath();g.arc(s*mix(HOLE+95,HOLE-14,v),720+(i*67%360),7+i%4,0,7);g.fill();g.strokeStyle='#8a3b00';g.lineWidth=1.5;g.stroke();g.globalAlpha=1}}
function annfx(t,f,Z){
 if(Z.bulge>0)[-1,1].forEach(s=>{const b=48*Z.bulge;g.fillStyle='#8a837b';g.beginPath();g.moveTo(s*(HOLE+4),512);g.bezierCurveTo(s*(HOLE-b*1.3),550,s*(HOLE-b*1.3),660,s*(HOLE+4),704);g.fill();g.strokeStyle='#2b211a';g.lineWidth=4;g.stroke();g.strokeStyle='rgba(20,15,10,.45)';g.lineWidth=2;for(let y=548;y<680;y+=17){const w=b*Math.sin((y-512)/192*3.14);g.beginPath();g.moveTo(s*(HOLE+2),y);g.lineTo(s*(HOLE-w*.85),y+3);g.stroke()}});
 if(Z.kick>0)for(let i=0;i<54;i++){const u=(t*.3+i/54)%1;if(u<.34)continue;const s=i%3?1:-1,v=(u-.34)/.66;g.globalAlpha=Z.kick*(1-v*.4);g.fillStyle='#ffb02e';g.beginPath();g.arc(s*(PO+16+(i*17%36)),720+(i*67%360)-v*620,7+i%4+v*5,0,7);g.fill();g.strokeStyle='#8a3b00';g.lineWidth=1.5;g.stroke();g.globalAlpha=1}
 if(Z.gas>0)for(let i=0;i<90;i++){const h=CUT[i],y=1290-((f*(160+70*h.p)+h.x*4000)%1310);g.globalAlpha=Z.gas;g.fillStyle='rgba(255,236,150,.92)';g.beginPath();g.arc((i%2?1:-1)*(PO+12+h.p*40)+Math.sin(t*3+i)*3,y,3.5+(1290-y)/260+i%3,0,7);g.fill();g.globalAlpha=1}}
/* camera and frames */
function camP(t,K){if(t<=K[0][0])return{x:K[0][1],y:K[0][2],z:K[0][3]};let i=0;while(i<K.length-1&&K[i+1][0]<=t)i++;const a=K[i],b=K[i+1]||a,k=b===a?0:ease((t-a[0])/(b[0]-a[0]));return{x:mix(a[1],b[1],k),y:mix(a[2],b[2],k),z:Math.exp(mix(Math.log(a[3]),Math.log(b[3]),k))}}
const vig=()=>{const v=g.createRadialGradient(560,340,330,560,340,820);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,8,20,.62)');g.fillStyle=v;g.fillRect(0,0,1280,720)};
function well(t,K,st){C=camP(t,K);g.save();g.translate(540,330);g.scale(C.z,C.z);g.translate(-C.x,-C.y);world(t,st);if(st&&st.extra)st.extra();g.restore();vig()}
const flat=()=>{C={x:540,y:330,z:1}};
function layer(t,a,b,fn,f=.5){const k=on(t,a,b,f);if(k<=0)return;if(k>=1){fn();return}const c=layer.c||(layer.c=document.createElement('canvas')),o=layer.o||(layer.o=document.createElement('canvas'));[c,o].forEach(x=>{x.width=1280;x.height=720});c.getContext('2d').drawImage(cv,0,0);fn();o.getContext('2d').drawImage(cv,0,0);g.drawImage(c,0,0);g.globalAlpha=k;g.drawImage(o,0,0);g.globalAlpha=1}
const dim=a=>{g.fillStyle=`rgba(8,18,30,${a})`;g.fillRect(0,0,1280,720)};
const txt=(s,x,y,sz=22,w=600,c='#fff',al='left')=>{g.font=`${w} ${sz}px Inter`;g.fillStyle=c;g.textAlign=al;g.fillText(s,x,y);g.textAlign='left'};
/* gauge: v 0 (too low) .. 1 (too high) */
function gauge(t,a,b,v,x=836,y=300){const k=on(t,a,b);if(k<=0)return;g.save();panel(x,y,266,186,k);const cx=x+133,cy=y+126,r=78;[['#e5484d',1,1.25],['#35b86b',1.25,1.75],['#e5484d',1.75,2]].forEach(z=>{g.strokeStyle=z[0];g.lineWidth=20;g.lineCap='butt';g.beginPath();g.arc(cx,cy,r,z[1]*Math.PI,z[2]*Math.PI);g.stroke()});const n=(1+cl(v,.02,.98))*Math.PI+Math.sin(t*3)*.02;g.strokeStyle='#fff';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(n)*62,cy+Math.sin(n)*62);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(cx,cy,8,0,7);g.fill();txt('Too low:',x+48,y+152,18,600,'#fff','center');txt('kick',x+48,y+174,18,600,'#fff','center');txt('Too high:',x+216,y+152,18,600,'#fff','center');txt('losses',x+216,y+174,18,600,'#fff','center');g.restore()}
function pressure(t,a,b,rock=1,mud=1){const k=on(t,a,b);if(k<=0)return;g.save();const p=Math.sin(t*4)*5;for(let y=600;y<=1080;y+=96)[-1,1].forEach(s=>{g.globalAlpha=k*Math.min(1,mud+.15);arrow(sx(s*(HOLE+36))+s*p*.6,sy(y),66*mix(.55,1,mud),s>0?0:Math.PI,CY,15);g.globalAlpha=k*Math.min(1,rock+.15);arrow(sx(s*(HOLE+104))-s*p*.6,sy(y+48),66*mix(.55,1,rock),s>0?Math.PI:0,'#ff4d4d',15)});g.restore()}
function pulseChart(t,a,b,bad=0){const k=on(t,a,b);if(k<=0)return;g.save();panel(800,150,300,130,k);txt('Pressure pulses at surface',818,180,19,600,'#bfeff6');g.beginPath();g.rect(816,190,268,80);g.clip();g.strokeStyle=bad>.5?'#ff7b7b':'#ffd166';g.lineWidth=4;g.beginPath();const D=[1,0,1,1,0,0,1,0,1,0,0,1,1,0];for(let i=0;i<=268;i+=2){const u=Math.floor((i+t*70)/26)%14,y=D[u]?206:256;g.lineTo(816+i,mix(y,232+Math.sin(i*.9+t*30)*9,bad))}g.stroke();g.restore()}
function chip(t,a,b,s,bg,edge,x=800){const k=on(t,a,b);if(k<=0)return;g.save();g.globalAlpha=k;g.font='700 27px Inter';const w=g.measureText(s).width+44;g.fillStyle=bg;g.fillRect(x,56,w,62);brackets(x,56,w,62,edge);txt(s,x+22,97,27,700);g.restore()}
const bad=(t,a,b,s,x)=>chip(t,a,b,s,'#8f1d22','#ffb3b3',x),good=(t,a,b,s,x)=>chip(t,a,b,s,'#17663d','#a9f5c9',x);
/* side strip, title chip, captions */
function strip(t,j,n){g.fillStyle='rgba(13,30,48,.95)';g.fillRect(1160,0,120,720);g.fillStyle='rgba(53,214,232,.6)';g.fillRect(1160,0,2,720);const d=Math.min(108,672/n),r=Math.min(30,d*.4);for(let i=1;i<=n;i++){const act=i===j,done=i<j,y=24+d/2+(i-1)*d;g.beginPath();g.arc(1220,y,act?r*1.14:r,0,7);g.fillStyle=act?CY:done?'#1d5568':'rgba(255,255,255,.05)';g.fill();g.lineWidth=2.6;g.strokeStyle=act?'#fff':done?CY:'#6d8294';g.stroke();txt(i,1220,y+8,22,700,act?'#06222b':done?'#fff':'#a9bac6','center')}}
function title(t,j,s,a,b){const k=on(t,a,b,.4);if(k<=0)return;g.save();g.font='800 32px Inter';const w=g.measureText(s).width+48;panel(36,30,w,64,k);txt(s,60,73,32,800);g.restore()}
const SUB=[];J.forEach(x=>x.s.forEach(([a,b,s])=>{const W=s.split(' '),n=Math.ceil(s.length/66),out=[];let i=0,used=0;for(let k=0;k<n;k++){let best=W.length,bs=1e9,len=0;if(k<n-1){const goal=(s.length-used)/(n-k);for(let e=i+1;e<W.length;e++){len+=W[e-1].length+1;const sc=Math.abs(len-goal)-(/[,:]$/.test(W[e-1])?14:0)+(len>70?99:0)+(s.length-used-len>70*(n-k-1)?99:0);if(sc<bs){bs=sc;best=e}}}const l=W.slice(i,best).join(' ');i=best;used+=l.length+1;out.push(l)}let c=0;out.forEach(l=>{const a1=mix(a,b,c/s.length);c+=l.length+1;SUB.push([a1,mix(a,b,Math.min(1,c/s.length)),l])})}));
function caption(t){let i=-1;for(let k=0;k<SUB.length;k++)if(t>=SUB[k][0]-.12)i=k;if(i<0||t>SUB[i][1]+.7)return;const s=SUB[i][2];g.font='600 27px Inter';const w=g.measureText(s).width;g.globalAlpha=ease((t-SUB[i][0]+.12)/.2);g.fillStyle='rgba(6,14,22,.84)';rr(580-w/2-24,642,w+48,54,10);g.fill();txt(s,580,678,27,600,'#fff','center');g.globalAlpha=1}
/* extra scenes */
function rock2(x,y,z){g.save();g.translate(540,330);g.scale(z,z);g.translate(-x,-y);g.drawImage(bg,BX,BY,BW,BH);g.restore()}
function tilt(t,o){flat();rock2(700,1010,1.25);const f=phi(t),r=t*3*o.rot;g.save();g.translate(540,350);g.rotate(o.ang);const H=135;const m=g.createLinearGradient(0,-H,0,H);m.addColorStop(0,'#14627c');m.addColorStop(.4,'#1f93ad');m.addColorStop(1,'#125a72');g.fillStyle=m;g.fillRect(-1100,-H,2200,2*H);g.strokeStyle='#2b1c12';g.lineWidth=5;g.strokeRect(-1100,-H,2200,2*H);
 for(let i=0;i<60;i++){const x=1000-((f*(i%3?230:150)+i*83)%2000),y=-H+14+(i*41%130);g.strokeStyle='rgba(150,240,250,.35)';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+30,y);g.stroke()}
 const Y=H-66,bedH=o.bed*46;if(o.bed>0){g.fillStyle='#6d4a2c';g.beginPath();g.moveTo(-1100,H);for(let x=-1100;x<=1100;x+=14)g.lineTo(x,H-bedH*(1+.14*Math.sin(x/23)+.1*Math.sin(x/9)));g.lineTo(1100,H);g.fill();for(let i=0;i<170;i++)stone(-1080+i*12.8,H-6-(i*17%Math.max(8,bedH*.95)),8,i,CUT[i%150].v,CUT[i%150].c)}
 g.save();g.translate(0,Y);const s=g.createLinearGradient(0,-46,0,46);s.addColorStop(0,'#5a636b');s.addColorStop(.3,'#cbd2d7');s.addColorStop(.6,'#8b939b');s.addColorStop(1,'#343b42');g.fillStyle=s;g.fillRect(-1100,-44,2200,88);[-640,-60,520].forEach(x=>{rr(x,-60,130,120,10);g.fill()});if(o.rot>0){g.strokeStyle='rgba(20,28,36,.55)';g.lineWidth=4;for(let x=-1060;x<1100;x+=95){const v=Math.sin(r+x);g.beginPath();g.moveTo(x,-Math.cos(r)*42*Math.sign(1));g.lineTo(x+26,Math.sin(r)*42);g.stroke()}}g.restore();
 if(o.film>0){g.strokeStyle=`rgba(255,214,90,${o.film})`;g.lineWidth=9;g.shadowColor='#ffd65a';g.shadowBlur=18;g.beginPath();g.moveTo(-1100,H-5);g.lineTo(1100,H-5);g.stroke();g.shadowBlur=0}
 const n=o.cut==null?46:o.cut;for(let i=0;i<n;i++){const c=CUT[i],lo=o.rot,x=1000-((f*(lo>.4?200:120)*c.k+c.p*2000)%2000),y=lo>.4?-H+24+Math.abs(Math.sin(t*1.3+i))*150:H-bedH-20-(i*29%70);stone(x,Math.min(y,lo>.4&&y>Y-60?Y-66:y),8.5*c.s,c.r+t*(1+lo),c.v,c.c)}
 for(let x=-560;x<600;x+=190){arrow(x-((f*120)%190)+90,-H+44,58,Math.PI,CY,15)}g.restore();vig()}
function pores(t,o){flat();g.fillStyle='#3a2413';g.fillRect(0,0,1280,720);const bl=o.block;
 for(let i=0;i<70;i++){const u=1-((t*.12*(1+(i%4)*.2)+i*.137)%1),keep=(i%10)/10>=bl;if(!keep)continue;const x=300+u*880,y=(i*97%700)+Math.sin(u*20+i)*22;g.fillStyle='#ffb02e';g.beginPath();g.arc(x,y,7,0,7);g.fill()}
 const r=rng(4),G=[];for(let a=0;a<9;a++)for(let b=0;b<7;b++)G.push([372+a*112+(b%2)*56+r()*16,40+b*108+r()*14,50+r()*9]);
 G.forEach((c,i)=>{const q=g.createRadialGradient(c[0]-15,c[1]-18,6,c[0],c[1],c[2]);q.addColorStop(0,'#f0cf92');q.addColorStop(1,'#b07b3d');g.fillStyle=q;g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill();g.strokeStyle='#4a2c12';g.lineWidth=3;g.stroke();if(c[0]<860)for(let k=0;k<3;k++){const an=k*2.1+i,w=mix(5,23,o.clay);g.save();g.translate(c[0]+Math.cos(an)*(c[2]+4),c[1]+Math.sin(an)*(c[2]+4));g.rotate(an+1.57);for(let m=0;m<4;m++){g.fillStyle=m%2?'#6fa58c':'#8cc4a8';g.fillRect(-17,-w/2+m*w/4,34,Math.max(1.6,w/4-1.5))}g.restore()}});
 for(let i=0;i<64;i++){const u=ease(o.solid*1.5-i/64*.6),x=mix(200,330+(i*61%330),u),y=(i*113%700)+Math.sin(u*9+i)*9;stone(x,y,8+i%5,i,CUT[i].v,'#5b3a20')}
 const m=g.createLinearGradient(0,0,300,0);m.addColorStop(0,'#1c869f');m.addColorStop(1,'#14627c');g.fillStyle=m;g.fillRect(0,0,292,720);for(let i=0;i<30;i++){const y=720-((t*110+i*67)%760);stone(20+(i*47%240),y,7+i%4,i+t,CUT[i].v,CUT[i].c)}g.fillStyle='#6d4a2c';g.fillRect(286,0,10,720);
 for(let y=90;y<620;y+=170)arrow(300+mix(70,20,bl),y+((y*7)%20),mix(100,34,bl),Math.PI,'#ff8a1f',18);vig()}
function rust(t,o){flat();const m=g.createLinearGradient(0,0,0,400);m.addColorStop(0,'#14627c');m.addColorStop(1,'#1c869f');g.fillStyle=m;g.fillRect(0,0,1280,420);const s=g.createLinearGradient(0,400,0,720);s.addColorStop(0,'#c3cad0');s.addColorStop(.35,'#8b939b');s.addColorStop(1,'#4a525a');g.fillStyle=s;g.fillRect(0,400,1280,320);
 [[190,78],[420,120],[640,92],[850,112],[1050,70]].forEach((p,i)=>{const d=p[1]*o.pit;g.fillStyle='#1a7d95';g.beginPath();g.ellipse(p[0],400,p[1]*.62*Math.sqrt(o.pit),d,0,0,Math.PI);g.fill();g.strokeStyle='#8a3d12';g.lineWidth=9*o.pit;g.stroke();for(let k=0;k<7;k++){const u=(t*.4+k/7)%1;g.globalAlpha=o.att*(1-u);stone(p[0]+(k-3)*9,400+d*.6-u*130,6,k,CUT[k].v,'#b4531c');g.globalAlpha=1}});
 if(o.film>0){g.globalAlpha=o.film;g.strokeStyle='#ffd65a';g.lineWidth=11;g.beginPath();g.moveTo(0,398);[[190,78],[420,120],[640,92],[850,112],[1050,70]].forEach(p=>{const w=p[1]*.62*Math.sqrt(o.pit);g.lineTo(p[0]-w,398);g.ellipse(p[0],398,w,p[1]*o.pit,0,Math.PI,0,true)});g.lineTo(1280,398);g.stroke();g.globalAlpha=1}
 const N=[['O₂','#e5484d'],['CO₂','#8e6bd8'],['H₂S','#d9a514']];for(let i=0;i<21;i++){const k=i%3,u=(t*(.16+CUT[i].p*.12)+CUT[i].x)%1,x=60+((i*8)%21)*52,down=60+u*300,y=o.film>.5?60+Math.abs(Math.sin(t*.7+i))*200:down;g.globalAlpha=(o.film>.5?1-.55*o.film:Math.min(1,(1-u)*5,u*8))*o.gas;g.beginPath();g.arc(x,y,29,0,7);g.fillStyle=N[k][1];g.fill();g.strokeStyle='#fff';g.lineWidth=2.5;g.stroke();txt(N[k][0],x,y+8,21,800,'#fff','center');g.globalAlpha=1}vig()}
/* people, trees and sea at surface */
function folk(){const P=(x,c)=>{g.fillStyle='#22303c';g.fillRect(x-13,-46,10,46);g.fillRect(x+3,-46,10,46);g.fillStyle=c;rr(x-19,-104,38,62,9);g.fill();g.fillStyle='#ffe95c';g.fillRect(x-19,-76,38,7);g.fillStyle='#c98d5f';g.beginPath();g.arc(x,-120,14,0,7);g.fill();g.fillStyle='#ffcf33';g.beginPath();g.arc(x,-124,16,Math.PI,0);g.fill();g.fillRect(x-21,-126,42,5)};P(-260,'#e0642a');P(-330,'#2a78c8');[[-470,1],[-545,.75],[-620,1.1]].forEach(([x,k])=>{g.fillStyle='#6b4a30';g.fillRect(x-6,-46*k,12,48*k);g.fillStyle='#4c9148';[[0,-92,44],[-26,-66,34],[27,-66,34]].forEach(z=>{g.beginPath();g.arc(x+z[0]*k,z[1]*k,z[2]*k,0,7);g.fill()})})}
