OFF=[[q(3,2)+.2,q(3,3)+.2],[q(3,4)-.3,q(3,4)+3.2],[q(3,5)-.1,q(3,5)+2.9]];
const NAMES=['Clean the hole','Control the pressure','Hold and release solids','Protect the formation','Seal the wall','Cool and lubricate','Power tools, send data','Protect people, nature','Give information','Limit corrosion','Carry part of the string','Drill fast, save money'];
/* a move: arrive at time b, start at a */
const K=[[0,-130,40,.62]];const go=(a,b,x,y,z)=>{const l=K[K.length-1];K.push([a,l[1],l[2],l[3]],[b,x,y,z])};
go(q(0,2)-.3,q(0,2)+2.2,150,1120,1.02);go(q(0,3)-.4,q(0,3)+1.6,290,-70,1.12);go(B[1]-.3,B[1]+1.6,95,1010,1.75);
go(B[2]-.4,B[2]+1.2,150,810,1.12);go(B[3]-.4,B[3]+1.2,85,860,1.85);go(B[4]-.4,B[4]+1.4,105,606,1.9);
go(B[5]-.4,B[5]+1.2,120,830,2.5);go(B[6]-.4,B[6]+1.2,75,1330,2.25);go(B[7]-.4,B[7]+1.2,110,1110,1.5);
go(B[8]-.4,B[8]+1.6,-240,-70,1.3);go(q(8,4)-.4,q(8,4)+1.2,300,-70,1.12);go(q(9,2)-.5,q(9,2)+.7,440,-20,1.9);go(q(9,3)-.4,q(9,3)+.9,130,760,1.02);
go(B[11]-.4,B[11]+1.2,120,1180,1.02);go(q(13,3)-.6,q(13,3)+1.8,150,470,.44);
const tw=(t,a,b,v0,v1)=>mix(v0,v1,ramp(t,a,b));
function state(t){const Z={};
 const w=t<q(1,0)?.9:t<B[2]?1:t<B[3]?.35:t<B[4]?.6:t<B[5]?.6:t<B[6]?0:.8;Z.ann=w;
 Z.kick=on(t,q(2,3)+.6,q(2,5)+.2,.7);
 Z.frac=t<B[3]?ramp(t,q(2,5)+1.6,q(2,5)+3)*(1-ramp(t,q(2,6)-.2,q(2,6)+.5)):ramp(t,q(3,5)+3.4,q(3,5)+4.7)*(1-ramp(t,B[4]-.2,B[4]+.5));
 Z.gel=Math.max(on(t,q(3,2)+1.6,q(3,3)+1.6,.9),on(t,q(3,5)+.3,q(3,5)+4,.8),.22*on(t,q(3,4),q(3,4)+3.3,.6));
 Z.fall=330*Math.pow(ramp(t,q(3,4)+.7,q(3,4)+3.4),1.3)*(1-ramp(t,q(3,5)-.5,q(3,5)+.1));
 Z.bulge=ramp(t,q(4,2)+.8,q(4,3)+.9)*(1-ramp(t,q(4,4)-.4,q(4,4)+.3));
 Z.salt=on(t,q(4,4)-.2,q(4,5)+.9,.7);Z.wash=ramp(t,q(4,4)+.7,q(4,4)+3);
 const c1=6*ramp(t,q(5,3)+.2,q(5,3)+2.6),c2=20*ramp(t,q(5,5)+.2,q(5,5)+1.8);Z.cake=t<B[5]-1?0:t<B[6]+.6?c1+c2:5;
 Z.filt=t<q(5,2)-.3||t>B[6]+.5?0:ramp(t,q(5,2)-.3,q(5,2)+.6)*(1-.82*ramp(t,q(5,3)+.4,q(5,4)+.4));
 Z.px=24*ramp(t,q(5,5)+1.4,q(5,5)+2.6)*(1-ramp(t,B[6]-.2,B[6]+.7));
 Z.heat=ramp(t,B[6]+.3,q(6,2)+.7)*(1-.85*ramp(t,q(6,3)+.2,q(6,3)+2.4))*(1-ramp(t,B[7],B[7]+1));
 Z.pulse=on(t,q(7,3),B[8]+.2,.6);Z.gas=on(t,q(9,3)-.2,q(9,4)+.8,.6);Z.buoy=on(t,q(11,2)-.2,B[12]+.4,.6);
 if(t>B[8]-1&&t<q(9,3)+1)Z.extra=folk;return Z}
/* small panels */
function box(t,a,b,x,y,w,h,fn){const k=on(t,a,b);if(k<=0)return;g.save();panel(x,y,w,h,k);fn(k);g.restore()}
function bar(x,y,w,h,v,col,bgc='rgba(255,255,255,.14)'){g.fillStyle=bgc;g.fillRect(x,y,w,h);g.fillStyle=col;g.fillRect(x,y,w*cl(v),h)}
/* mud weight window */
function windowBar(t,a,b){box(t,a,b,560,430,560,176,()=>{const X=v=>590+(v-9)/3*500;txt('Example, lb/gal',1092,462,18,600,'#bfeff6','right');g.fillStyle='#e5484d';g.fillRect(X(9),500,X(9.5)-X(9),34);g.fillRect(X(11.5),500,X(12)-X(11.5),34);g.fillStyle='#35b86b';g.fillRect(X(9.5),500,X(11.5)-X(9.5),34);txt('Kick',X(9.25),562,19,700,'#ffb3b3','center');txt('Safe window',X(10.95),562,19,700,'#a9f5c9','center');txt('Losses',X(11.75),562,19,700,'#ffb3b3','center');
 const e=10+.4*ramp(t,q(2,6)+.8,q(2,6)+2.4),mk=(v,s,y,c,al)=>{g.strokeStyle=c;g.lineWidth=5;g.beginPath();g.moveTo(X(v),488);g.lineTo(X(v),540);g.stroke();txt(s,X(v)+(al==='right'?6:-6),y,19,700,c,al)};mk(10,'Mud 10.0',482,'#fff','right');if(e>10.05){mk(e,'ECD '+e.toFixed(1),482,'#ffd166','left')}txt('ECD = mud weight + friction in the annulus',590,594,18,600,'#fff')})}
/* one cutting: mud up, slip down */
function slip(t){flat();const m=g.createLinearGradient(0,0,1160,0);m.addColorStop(0,'#14627c');m.addColorStop(.5,'#2199b3');m.addColorStop(1,'#125a72');g.fillStyle=m;g.fillRect(0,0,1280,720);g.lineCap='round';for(let i=0;i<60;i++){const y=720-((t*230+i*131)%800);g.strokeStyle='rgba(170,245,255,.35)';g.lineWidth=3;g.beginPath();g.moveTo((i*211)%1160,y);g.lineTo((i*211)%1160,y+46);g.stroke()}
 const s5=ramp(t,q(1,6)-.2,q(1,6)+.5),y=390-170*ramp(t,q(1,6)+.3,B[2]-2);stone(470,mix(360,y-20,s5),66,.5+Math.sin(t)*.15,CUT[4].v,'#b98352');const cy=mix(360,y-20,s5);
 arrow(330,cy-20,230,-Math.PI/2,CY,34);txt('Mud goes up',300,cy-20,28,700,'#fff','right');txt('120 ft/min',300,cy+14,24,600,'#d8fbff','right');
 const k=ramp(t,q(1,4)+.6,q(1,4)+1.4);if(k>0){g.globalAlpha=k;arrow(610,cy+30,80,Math.PI/2,'#ff5b5b',26);txt('Slip: falls back',650,cy+24,28,700,'#fff');txt('40 ft/min',650,cy+58,24,600,'#ffd9d9');g.globalAlpha=1}
 if(s5>0){g.globalAlpha=s5;panel(730,130,390,112,s5);txt('Cutting really goes up',752,170,25,700);txt('120 − 40 = 80 ft/min',752,212,28,800,'#7ef0a8');g.globalAlpha=1}
 good(t,q(1,7),q(1,8)-.1,'Guide: 100 ft/min or more',690);vig()}
const STONE=[['Shale','#6f6a66'],['Sandstone','#d6a85a'],['Limestone','#d9d5c8']];
function list(t){flat();dim(.62);txt('One mud, twelve jobs',580,86,38,800,'#fff','center');NAMES.forEach((n,i)=>{const k=ramp(t,q(0,4)+.2+i*.24,q(0,4)+.6+i*.24);if(k<=0)return;const x=70+(i%2)*540,y=122+Math.floor(i/2)*84;g.save();panel(x,y,500,68,k);g.fillStyle=CY;g.beginPath();g.arc(x+38,y+34,22,0,7);g.fill();txt(i+1,x+38,y+43,24,800,'#06222b','center');txt(n,x+76,y+44,28,700);g.restore()})}
function money(t){flat();rock2(300,900,.9);dim(.72);const a=q(12,2),k=ramp(t,a+.3,a+1.6);
 if(t<q(12,3)-.1){txt('Cost of the well',90,170,32,800);const W=960;g.fillStyle='#48606f';g.fillRect(90,210,W*k,120);const p=.075*W*ramp(t,a+1,a+2.4);g.fillStyle=CY;g.fillRect(90,210,p,120);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(90,210,W*k,120);if(k>.9){txt('Mud',90,372,30,800,CY);txt('5 to 10%',90,408,28,700);txt('Rig, casing, services, time',600,282,28,700,'#fff','center')}const z=ramp(t,a+3.2,a+4);if(z>0){g.globalAlpha=z;arrow(330,470,300,0,'#ffd166',24);txt('The mud controls much of this time',500,480,29,700,'#ffd166');g.globalAlpha=1}}
 else{const z=ramp(t,q(12,3),q(12,3)+1.6),z2=ramp(t,q(12,4),q(12,4)+1.4);txt('Total cost, example',90,150,30,800);const row=(y,n,m,l,c,v)=>{txt(n,90,y-14,28,700);const w=[m,l];g.fillStyle=CY;g.fillRect(90,y,w[0]*v,74);g.fillStyle=c;g.fillRect(90+w[0]*v,y,w[1]*v,74);if(v>.9){txt('Mud',90+w[0]/2,y+47,24,700,'#06222b','center');txt(l>400?'Losses, stuck pipe, lost time':'Time',90+w[0]+w[1]/2,y+47,25,700,'#fff','center')}};row(220,'Cheapest mud',90,850,'#b03a3f',z);row(400,'Right mud',150,330,'#2f7d55',z2);if(z2>.9){txt('Less in total',600,447,30,800,'#7ef0a8')}}vig()}
function seesaw(t){flat();rock2(300,900,.9);dim(.72);const a=q(13,1),T=t<q(13,2)?.17*Math.sin(cl((t-a-.4)/3)*Math.PI*1.0)*1:0,h=t<a+.4?0:t<q(13,2)?.17*ramp(t,a+.6,a+2.4):.17*(1-ramp(t,q(13,2),q(13,2)+1.4));
 txt(t<q(13,2)?'More viscosity':'Good mud is a balance',580,150,38,800,'#fff','center');g.fillStyle='#8b939b';g.beginPath();g.moveTo(580,390);g.lineTo(640,560);g.lineTo(520,560);g.fill();g.save();g.translate(580,390);g.rotate(h);g.fillStyle='#c3cad0';rr(-400,-10,800,20,8);g.fill();[[-300,'Hole cleaning',CY],[300,'ECD',(t<q(13,2)&&h>.1)?'#ff6b6b':CY]].forEach(([x,n,c])=>{g.fillStyle=c;rr(x-110,-104,220,92,12);g.fill();txt(n,x,-48,28,800,'#06222b','center')});g.restore();
 if(h>.05&&t<q(13,2)){arrow(110,330,90,-Math.PI/2,'#7ef0a8',20);txt('better',110,410,24,700,'#7ef0a8','center');arrow(1050,320,90,-Math.PI/2,'#ff6b6b',20);txt('higher',1050,400,24,700,'#ff6b6b','center')}vig()}
function draw(t){let j=0;while(j<13&&t>=B[j+1])j++;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#1b130e';g.fillRect(0,0,1280,720);well(t,K,state(t));
 /* 0 */
 call(t,q(0,2)+.3,q(0,3)-.2,0,1010,800,150,'Down','inside the pipe');call(t,q(0,2)+1.9,q(0,3)-.2,20,1366,800,520,'Out of the bit','through the nozzles');call(t,q(0,2)+2.9,q(0,3)-.2,66,1130,800,330,'Up the annulus','with the cuttings');
 call(t,q(0,3)+.9,q(0,4)-.2,430,-46,560,40,'Shale shaker','takes the cuttings out');call(t,q(0,3)+1.6,q(0,4)-.2,430,90,420,500,'Clean mud','back to the pump');
 const ti=on(t,.1,q(0,2)-.2,.5);if(ti>0){g.save();panel(40,40,470,124,ti);txt('Functions of',64,92,40,800);txt('Drilling Fluids',64,140,40,800);g.restore()}
 layer(t,q(0,4),B[1]+.3,()=>list(t));
 /* 1 */
 call(t,q(1,2),q(1,3),66,1000,790,300,'Cuttings','must go up to surface');call(t,q(1,3)+.6,q(1,4),66,960,770,250,'Annular velocity','speed of the mud going up');
 layer(t,q(1,4)-.3,q(1,8)-.1,()=>slip(t));
 layer(t,q(1,8)-.4,B[2]+.2,()=>{const r=ramp(t,q(1,9)-.1,q(1,9)+.6);tilt(t,{ang:-.22,bed:.35+.75*ramp(t,q(1,8),q(1,8)+3.2)-.8*ramp(t,q(1,9)+.3,q(1,9)+2),rot:r});call(t,q(1,8)+1.2,q(1,9)-.1,640,452,800,500,'Cuttings bed','on the low side');good(t,q(1,9),B[2]+.1,'Pipe rotation',800)});
 /* 2 */
 {const lo=on(t,q(2,3),q(2,5)-.1,.7),hi=on(t,q(2,5),q(2,6)+.2,.7);pressure(t,q(2,2)-.2,q(2,6),1-.0*hi+0*lo,1-.8*lo);call(t,q(2,2)+.3,q(2,3)-.1,66,700,790,170,'Mud column','holds the rock fluids');gauge(t,q(2,2)+.6,q(2,6)-.1,.5-.4*lo+.41*hi);bad(t,q(2,4)-.1,q(2,5)-.1,'Kick');bad(t,q(2,5)+1.9,q(2,6)-.1,'Mud losses');windowBar(t,q(2,6),B[3]+.1);call(t,q(2,6)+.5,B[3]+.1,66,620,790,200,'Friction','adds pressure when pumping')}
 /* 3 */
 bad(t,q(3,2)+.3,q(3,3)+.1,'Pumps off');good(t,q(3,3)+.2,q(3,4)-.3,'Pumps on');call(t,q(3,2)+2.2,q(3,3)-.1,66,860,780,250,'Gel','holds cuttings and barite');call(t,q(3,3)+1.2,q(3,4)-.1,66,860,780,250,'Gel breaks','easily, the flow starts');
 bad(t,q(3,4)-.1,q(3,5)-.2,'Weak gels');call(t,q(3,4)+1,q(3,5)-.2,66,960,780,250,'Cuttings fall','the pipe can get stuck');bad(t,q(3,5),B[4],'Gels too strong');
 box(t,q(3,5)+1.6,B[4]+.1,800,200,300,210,()=>{txt('Pump pressure',822,236,22,700);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.beginPath();g.moveTo(822,250);g.lineTo(822,390);g.lineTo(1080,390);g.stroke();g.strokeStyle='#ff6b6b';g.lineWidth=5;g.beginPath();const u=ramp(t,q(3,5)+2.6,q(3,5)+4.6);for(let i=0;i<=u*240;i+=2){const x=i/240;const v=x<.25?0:x<.4?(x-.25)/.15:.45+.55*Math.exp(-(x-.4)*9);g.lineTo(826+i,388-v*122)}g.stroke()});call(t,q(3,5)+4.2,B[4],205,905,760,470,'Rock breaks','pressure is too high');
 /* 4 */
 call(t,q(4,2)+.2,q(4,4)-.2,70,600,790,230,'Shale','takes water and swells');bad(t,q(4,3)-.1,q(4,4)-.2,'Tight hole');call(t,q(4,4)+.3,q(4,5)-.2,HOLE+70,606,790,230,'Salt','dissolves in fresh mud');bad(t,q(4,4)+1.6,q(4,5)-.2,'Hole too wide');
 layer(t,q(4,5)-.2,B[5]+.2,()=>{const r=ramp(t,q(4,6)-.2,q(4,6)+1),v=ramp(t,q(4,5)+.6,q(4,5)+3.4)*(1-r);pores(t,{block:.9*v,clay:v,solid:v});call(t,q(4,5)+.5,q(4,6)-.2,560,300,700,130,'Reservoir pores','solids and clay block them');bad(t,q(4,5)+3.6,q(4,6)-.2,'Less production',820);good(t,q(4,6),B[5],'Salt or polymer: quiet clay',690)});
 /* 5 */
 if(t>q(5,2)-.5&&t<q(5,3)+.4){const k=on(t,q(5,2)-.1,q(5,3)+.2);g.globalAlpha=k;[730,830,930].forEach(y=>arrow(sx(HOLE+30),sy(y),110,0,CY,24));g.globalAlpha=1}
 call(t,q(5,2)+1.4,q(5,3)+.4,140,790,800,170,'Filtrate','liquid goes into the sand');call(t,q(5,3)+.4,q(5,5)-.2,88,860,790,300,'Filter cake','solids stay on the wall');good(t,q(5,4)-.1,q(5,5)-.3,'Good: thin and tough',760);bad(t,q(5,5)-.1,B[6],'Thick cake',860);call(t,q(5,5)+1.7,B[6]-.1,60,860,790,300,'Pipe can stick','the hole is smaller');
 /* 6 */
 call(t,q(6,2)-.1,q(6,3)+.2,40,1345,790,250,'Heat','from the bit and the pipe');call(t,q(6,3)+.3,q(6,4)-.2,66,1290,790,250,'Mud takes the heat','up to surface');
 layer(t,q(6,4)-.3,B[7]+.2,()=>{tilt(t,{ang:0,bed:0,rot:1,cut:16,film:.25+.75*ramp(t,q(6,4),q(6,4)+1.6)});call(t,q(6,4)+.6,B[7]-.1,420,480,560,540,'Slippery film','between pipe and wall');box(t,q(6,5)-.1,B[7]+.1,760,120,350,150,()=>{const v=1-.55*ramp(t,q(6,5)+.3,q(6,5)+2);txt('Torque',782,164,24,700);bar(880,144,206,24,v,'#ffd166');txt('Drag',782,214,24,700);bar(880,194,206,24,v,'#ffd166');txt('lower',1086,252,20,700,'#7ef0a8','right')})});
 /* 7 */
 call(t,q(7,2)-.1,q(7,4)-.2,8,1170,790,470,'Mud motor','the flow turns the bit');call(t,q(7,3)+.1,q(7,4)-.2,8,1000,790,330,'MWD','sends pressure pulses');pulseChart(t,q(7,3)+1,B[8]-.1,ramp(t,q(7,4)+.8,q(7,4)+1.6));bad(t,q(7,4),B[8]-.1,'Sand or LCM');call(t,q(7,4)+.8,B[8]-.1,8,1000,790,330,'Tool plugged','or worn, no clear signal');
 /* 8 */
 [['Crew','#e0642a'],['Land','#4c9148'],['Sea','#2a78c8']].forEach((x,i)=>{const k=on(t,q(8,2)+1.2+i*.75,q(8,4)-.1);if(k>0){g.save();const X=60+i*222;panel(X,500,204,68,k);g.fillStyle=x[1];g.beginPath();g.arc(X+38,534,18,0,7);g.fill();txt(x[0],X+72,544,28,700);g.restore()}});
 box(t,q(8,3)-.2,q(8,4)-.1,60,106,420,176,()=>{g.translate(-640,-314);g.fillStyle='#f4f6f7';g.fillRect(722,440,110,138);g.fillStyle='#c62f35';g.save();g.translate(777,480);g.rotate(Math.PI/4);g.fillRect(-21,-21,42,42);g.fillStyle='#fff';g.fillRect(-16,-16,32,32);g.restore();txt('!',777,490,30,800,'#111','center');g.fillStyle='#8a969e';[522,538,554].forEach(y=>g.fillRect(736,y,82,6));txt('Safety data sheet',852,500,27,700);txt('read it before you mix',852,536,21,500,'#bfeff6')});
 call(t,q(8,4)+.7,B[9]-.1,430,90,400,500,'Use the mud again','from the pit to the pump');call(t,q(8,4)+2.2,B[9]-.1,574,0,740,110,'Waste','to approved disposal');
 /* 9 */
 box(t,q(9,2)+.3,q(9,3)-.1,40,470,700,120,()=>STONE.forEach((s,i)=>{const x=90+i*232;[0,1,2].forEach(k=>stone(x+k*26-10,530+(k%2)*16-6,15,k+i,CUT[i*3+k].v,s[1]));txt(s[0],x+62,540,22,700)}));call(t,q(9,2)+.3,q(9,3)-.1,430,-46,760,130,'Cuttings','show the rock type');
 call(t,q(9,3)+.4,q(9,4)-.1,66,700,790,180,'Gas in the mud','an early warning');box(t,q(9,3)+.5,q(9,4)-.1,800,330,300,170,()=>{txt('Gas at surface',822,366,22,700);g.strokeStyle='#ffd166';g.lineWidth=5;g.beginPath();const u=ramp(t,q(9,3)+.6,q(9,4)-.1);for(let i=0;i<=u*250;i+=2){const x=i/250;g.lineTo(824+i,480-8*Math.abs(Math.sin(i*.2))-86*ease((x-.45)/.4))}g.stroke()});
 box(t,q(9,4),B[10]+.2,740,130,380,440,()=>{txt('Logging tool',764,168,25,700);g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=1.5;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(764,190+i*44);g.lineTo(1096,190+i*44);g.stroke()}const u=ramp(t,q(9,4)+.1,B[10]-.2);[['#7ef0a8',820,0],['#ffd166',1000,3]].forEach(z=>{g.strokeStyle=z[0];g.lineWidth=4;g.beginPath();for(let y=0;y<=352*u;y+=3)g.lineTo(z[1]+30*Math.sin(y/21+z[2])+18*Math.sin(y/8+z[2]*2),190+y);g.stroke()})});
 /* 10 */
 layer(t,B[10]-.1,B[11]+.2,()=>{const f=ramp(t,q(10,3)-.1,q(10,3)+1.4);rust(t,{gas:1,pit:.12+.88*ramp(t,q(10,2)+1,q(10,3)-.2),att:ramp(t,q(10,2)+1,q(10,2)+3)*(1-f),film:f});call(t,q(10,2)+2.6,q(10,3)-.2,420,440,760,540,'Steel','is eaten away');good(t,q(10,3),B[11],'High pH + inhibitor',760)});
 /* 11 */
 call(t,q(11,2)+.3,B[12],52,1420,790,180,'Buoyancy','the mud pushes up');box(t,q(11,2)+.9,B[12]+.1,740,330,380,190,()=>{const u=ramp(t,q(11,2)+1.6,q(11,2)+3);txt('Hook load, example',764,368,24,700);txt('In air',764,414,22,600);bar(870,396,226,24,1,'#8b939b');txt('100',1090,415,20,800,'#06222b','right');txt('In mud',764,462,22,600);bar(870,444,226,24,1-.153*u,CY);txt(u>.95?'85':'',1056,463,20,800,'#06222b','right');txt('10 lb/gal mud, values in klb',764,500,18,500,'#bfeff6')});
 /* 12, 13 */
 layer(t,q(12,2)-.5,B[13]+.2,()=>money(t));layer(t,B[13]-.2,q(13,3)+.1,()=>seesaw(t));
 {const k=on(t,q(13,3)+1.3,END+9,.6);if(k>0){g.save();panel(620,250,490,130,k);txt('Healthy mud,',648,304,38,800);txt('healthy well',648,352,38,800);g.restore()}}
 if(j>0&&j<13)title(t,j,j+'. '+NAMES[j-1],B[j]+.4,B[j+1]);
 strip(t,j,12);caption(t);
 const f=Math.max(1-ease(t/.5),1-ease((END-t)/.7));if(f>0){g.globalAlpha=1;g.fillStyle=`rgba(5,12,20,${f})`;g.fillRect(0,0,1280,720)}}
