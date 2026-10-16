/* Realm decoration shares the existing floor/prop painter order. No new jobs,
   capabilities or collisions are inferred from the appearance of an object. */
'use strict';
const HearthsteadScenery = (() => {
  const active=()=>typeof HearthsteadRealm!=='undefined'&&HearthsteadRealm.active();
  const dark=()=>active()&&HearthsteadRealm.dark();
  const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  const still=()=>!!(media&&media.matches)||(typeof HearthsteadRealm!=='undefined'&&HearthsteadRealm.current().motion==='off');
  const functional=new Set(['desk','desk2','console','consoleL','pixelrig','bench','workbench','bookshelf','crate','rug','desklamp','coffee','bar','couch','hs_hearth','hs_anvil','hs_herbs','bridge_tacticaltable']);
  const floors=new Map();
  function oval(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}
  function shape(g,color,draw,stroke){g.fillStyle=color;g.beginPath();draw(g);g.closePath();g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.7;g.stroke();}}
  function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function glow(g,x,y,r,color){const p=g.createRadialGradient(x,y,.2,x,y,r);p.addColorStop(0,color);p.addColorStop(1,'#d49b4300');g.fillStyle=p;g.fillRect(x-r,y-r,r*2,r*2);}
  function candle(g,x,y,now,scale=1){
    const flicker=still()?1:1+Math.sin(now/430+x)*.05;
    oval(g,x,y+1,2.4*scale,.9*scale,dark()?'#6d563b':'#ab8d4b');
    rect(g,x-.75*scale,y-4*scale,1.5*scale,5*scale,'#e7cc8c');
    glow(g,x,y-5*scale,5*scale,'#e5a44e30');
    oval(g,x,y-5*scale,1*scale,2*scale*flicker,'#efae53');oval(g,x,y-5*scale,.35*scale,1.25*scale,'#ffedaa');
  }
  function drawFunctional(id,g,x,y,w,h,o,now){
    if(!active()||!functional.has(id))return false;
    g.save();g.imageSmoothingEnabled=true;
    try{
      const iron=dark(),wood=iron?'#4d493c':'#a37746',edge=iron?'#242b25':'#62492d',top=iron?'#79715a':'#c8a575';
      if(id==='bar'){
        // The existing four-tile bar keeps its footprint, use anchor and hit
        // target. Only its timber counter, panelled front and mugs are repainted.
        oval(g,x+w/2,y+h,w*.49,2,'#1a211d32');
        rect(g,x+1,y-6,w-2,h+6,edge);rect(g,x+2,y-4,w-4,h+3,wood);
        for(let xx=x+4;xx<x+w-5;xx+=9){rect(g,xx,y-2,7,h-2,iron?'#363f3c':'#947044');rect(g,xx,y-2,7,.7,top);}
        shape(g,top,q=>{q.moveTo(x-2,y-9);q.lineTo(x+w+1,y-9);q.lineTo(x+w+3,y-4);q.lineTo(x-2,y-4);},edge);
        rect(g,x-2,y-4,w+5,1.4,edge);rect(g,x+3,y+h-1,w-6,1.2,iron?'#a49a76':'#c2a367');
        for(const xx of [x+7,x+w*.5,x+w-8]){oval(g,xx,y-7,1.7,.65,'#ddcba0');rect(g,xx-1.4,y-10,2.8,3,iron?'#a9ad9a':'#dfd4b4');oval(g,xx,y-10,1.4,.55,'#8b7250');}
        rect(g,x+w*.67,y-13,2.4,5,iron?'#737f64':'#6d8a5a');oval(g,x+w*.67+1.2,y-13,1.2,.5,'#cad0a5');
      }else if(id==='couch'){
        oval(g,x+w/2,y+h,w*.49,2,'#1d281b2e');rect(g,x+3,y+3,2,h-1,edge);rect(g,x+w-5,y+3,2,h-1,edge);
        rect(g,x+1,y-12,w-2,13,edge);rect(g,x+3,y-10,w-6,10,iron?'#6b6d57':'#7e8e5f');
        for(let xx=x+5;xx<x+w-4;xx+=12){rect(g,xx,y-8,10,7,iron?'#797963':'#8fa16c');rect(g,xx+4.5,y-6,.7,1,iron?'#535d4c':'#667d50');}
        rect(g,x+2,y,w-4,5,iron?'#80816a':'#a2af7c');rect(g,x+1,y+5,w-2,2,edge);
        for(const xx of [x,x+w-4]){rect(g,xx,y-6,4,12,wood);rect(g,xx,y-6,4,1.5,top);}
      }else if(id==='hs_hearth'){
        rect(g,x,y-20,w,h+20,iron?'#353c30':'#9b8a68');rect(g,x+2,y-18,w-4,h+17,iron?'#242d24':'#655b43');
        rect(g,x-2,y-21,w+4,3,iron?'#6b6d52':'#b7a37b');rect(g,x-2,y+h-2,w+4,3,edge);
        for(let i=0;i<7;i++){const xx=x+3+i*(w-6)/7,yy=y+h-5;oval(g,xx,yy-2,1.8,4+i%3,'#c47837');oval(g,xx,yy-2,.8,2+i%2,'#ecc167');}
        glow(g,x+w/2,y+h-5,w*.8,'#df934f32');
      }else if(id==='hs_anvil'){
        rect(g,x+4,y+2,w-8,h-1,wood);oval(g,x+w/2,y+2,w*.4,2,top);
        shape(g,iron?'#889078':'#718077',q=>{q.moveTo(x-2,y-5);q.lineTo(x+w,y-8);q.lineTo(x+w-3,y-3);q.lineTo(x+w*.62,y-2);q.lineTo(x+w*.65,y+4);q.lineTo(x+w*.3,y+4);q.lineTo(x+w*.38,y-2);q.lineTo(x+1,y-2);},'#303d30');
        rect(g,x+w*.65,y-11,1,6,wood);rect(g,x+w*.58,y-12,5,2,'#9d9d7b');
      }else if(id==='hs_herbs'){
        rect(g,x,y-17,w,1.5,wood);
        for(let i=0;i<5;i++){const xx=x+2+i*(w-4)/5;rect(g,xx,y-16,.5,5,'#c4b588');for(let j=0;j<4;j++)oval(g,xx+Math.sin(j+i)*2,y-10+j*1.6,1.4,2,iron?'#68886a':'#71945d');}
        rect(g,x+2,y+h-7,w-4,7,wood);
        for(let i=0;i<3;i++){const xx=x+5+i*(w-10)/3;rect(g,xx,y+h-11,2,4,i%2?'#b0c7a2':'#8f7297');oval(g,xx+1,y+h-11,1.6,.6,top);}
      }else if(id==='bridge_tacticaltable'){
        rect(g,x+4,y+3,3,h-3,edge);rect(g,x+w-7,y+3,3,h-3,edge);
        rect(g,x,y-5,w,h-1,wood);g.strokeStyle=top;g.lineWidth=1.5;g.strokeRect(x+1,y-4,w-2,h-3);
        rect(g,x+8,y-1,w-16,h-10,iron?'#9a9578':'#d1c9a1');
        g.strokeStyle=iron?'#544b38':'#74927c';g.lineWidth=1;g.beginPath();g.moveTo(x+12,y+5);g.bezierCurveTo(x+w*.4,y-5,x+w*.55,y+h*.7,x+w-12,y+h*.45);g.stroke();
        for(let i=0;i<5;i++)oval(g,x+15+i*(w-30)/5,y+4+(i*7)%(h-12),1.7,1.4,iron?'#b26e42':'#8b6d4a');
        candle(g,x+4,y,now,.9);candle(g,x+w-4,y+h-8,now,.9);
      }else if(['desk','desk2','console','consoleL','pixelrig','bench','workbench'].includes(id)){
        rect(g,x+2,y+h-5,w-4,4,'#19251c32');rect(g,x+2,y+1,2,h-1,edge);rect(g,x+w-4,y+1,2,h-1,edge);
        const p=g.createLinearGradient(x,y-5,x,y+3);p.addColorStop(0,top);p.addColorStop(1,wood);
        shape(g,p,q=>{q.moveTo(x,y-5);q.lineTo(x+w-1,y-5);q.lineTo(x+w+1,y+2);q.lineTo(x-1,y+2);},edge);
        rect(g,x,y+2,w,2,edge);rect(g,x+1,y-4,w-2,.6,iron?'#b59b68':'#ead2a0');
        for(let i=0;i<3;i++)rect(g,x+4+i*5,y-3,3,.3,iron?'#3a4135':'#b08045');
        if(id==='workbench'){
          rect(g,x+w*.22,y-7,3.5,4,'#725a31');oval(g,x+w*.3,y-7,3.1,1.2,iron?'#77a277':'#87a788');
          rect(g,x+w*.6,y-9,2,6,'#bdd0bd');oval(g,x+w*.6+1,y-3,2,1,'#6c9a7f');
          candle(g,x+w-4,y-4,now,.8);
        }else{
          shape(g,iron?'#afa78c':'#eadcaa',q=>{q.moveTo(x+w*.3,y-5);q.lineTo(x+w*.68,y-4);q.lineTo(x+w*.64,y);q.lineTo(x+w*.27,y-1);},'#9c8d64');
          rect(g,x+w*.43,y-3,w*.14,.35,'#806c49');rect(g,x+w*.43,y-1.8,w*.13,.3,'#806c49');
          rect(g,x+3,y-7,2,3,iron?'#ab6d48':'#6d855e');candle(g,x+w-4,y-5,now,.7);
        }
        if(iron)for(let i=0;i<3;i++){oval(g,x+2+i*(w-4)/2,y+3,.65,.65,'#b5a075');}
      }else if(id==='bookshelf'){
        const yy=y-16;rect(g,x,yy,w,27,edge);rect(g,x+1,yy+1,w-2,25,iron?'#373d32':'#986e42');
        const colors=iron?['#716750','#7e4e3e','#56674e','#837554']:['#71855a','#a15f4c','#527d79','#c3a35b','#856c8e'];
        for(let row=0;row<2;row++){
          for(let i=0;i<Math.floor((w-4)/3);i++){
            const bh=5+(i*3+row)%4,bx=x+2+i*3,by=yy+10+row*11;
            rect(g,bx,by-bh,2.3,bh,colors[(i+row)%colors.length]);rect(g,bx+.35,by-2,.5,1,'#dbc898');
          }
          rect(g,x+1,yy+11+row*11,w-2,1.8,top);
        }
        rect(g,x,yy,w,.7,top);
      }else if(id==='crate'){
        if(iron){rect(g,x,y-3,w,h+3,'#454c3c');rect(g,x,y-3,w,2,'#74775a');for(const dx of [1,w-2]){rect(g,x+dx,y-2,1,h,'#918669');}rect(g,x+3,y+2,w-6,1,'#2a3228');}
        else{oval(g,x+w/2,y+h-1,w*.47,2,'#4a3d29');rect(g,x+.5,y-3,w-1,h+2,'#9e7848');oval(g,x+w/2,y-3,w*.47,2.3,'#c0a06b');for(const yy of [y,y+h-3])rect(g,x,yy,w,1.7,'#665b40');for(let i=2;i<w;i+=3)rect(g,x+i,y-1,.45,h-2,'#6e552f');}
      }else if(id==='rug'){
        const a=iron?'#80533d':'#987957',b=iron?'#3c4233':'#668078';
        rect(g,x,y,w,h,a);rect(g,x+1.6,y+1.6,w-3.2,h-3.2,b);g.strokeStyle=iron?'#b28d59':'#dbc58f';g.lineWidth=.65;g.strokeRect(x+3,y+3,w-6,h-6);
        shape(g,iron?'#b18a55':'#d0b481',q=>{q.moveTo(x+w/2,y+h*.22);q.lineTo(x+w*.7,y+h/2);q.lineTo(x+w/2,y+h*.78);q.lineTo(x+w*.3,y+h/2);});
        for(let i=1;i<w;i+=2){rect(g,x+i,y-1,.5,1.3,'#c8b58b');rect(g,x+i,y+h-.3,.5,1.3,'#c8b58b');}
      }else if(id==='desklamp')candle(g,x+w/2,y+h-3,now,1.1);
      else if(id==='coffee'){
        oval(g,x+w/2,y+h-1,w*.4,1.6,edge);oval(g,x+w/2,y+h-5,w*.35,4,iron?'#69725b':'#c39b62');
        oval(g,x+w/2,y+h-8,w*.28,1.2,top);rect(g,x+w/2-.8,y+h-11,1.6,3,edge);
        shape(g,top,q=>{q.moveTo(x+w*.75,y+h-6);q.lineTo(x+w+2,y+h-10);q.lineTo(x+w+2,y+h-7);q.lineTo(x+w*.77,y+h-3);});
      }
      return true;
    }finally{g.restore();}
  }
  function drawBuilding(g,id,x,y,w,h,now){
    // Draw in the station's projection and footprint, without importing the
    // icon pack's isometric camera, baked highlights or transparent padding.
    const iron=dark(),wood=iron?'#4d5140':'#9e784b',edge=iron?'#28372b':'#655133',stone=iron?'#626950':'#a69b79';
    g.save();
    try{
      oval(g,x+w/2+1,y+h,w*.49,3,'#17271c38');
      if(id==='market-stand-fruits'){
        for(const dx of [2,w-3]){rect(g,x+dx,y-7,1.4,h+7,edge);}
        rect(g,x+1,y+h-9,w-2,7,wood);rect(g,x,y+h-10,w,2,edge);
        for(let i=0;i<3;i++){
          const bx=x+3+i*(w-5)/3;rect(g,bx,y+h-9,(w-8)/3,6,'#735d38');
          for(let j=0;j<5;j++)oval(g,bx+1.5+j%3*2.2,y+h-7+Math.floor(j/3)*2,1.2,1.1,i===1?'#b77848':i===2?'#c8ae65':'#8b9c62');
        }
        for(let i=0;i<6;i++){
          const bx=x-1+i*(w+2)/6,sw=(w+2)/6;
          shape(g,iron?(i%2?'#76624a':'#3d4937'):(i%2?'#e4d5ab':'#78906a'),q=>{q.moveTo(bx,y-10);q.lineTo(bx+sw,y-10);q.lineTo(bx+sw,y+3);q.quadraticCurveTo(bx+sw/2,y+6,bx,y+3);},edge);
        }
        rect(g,x-1,y-10,w+2,1,iron?'#99916a':'#f0dfb8');return;
      }
      const tower=id==='guard-tower',granary=id==='granary-house',forge=id==='forge-house';
      const wallTop=y-(tower?17:3),front=y+h-8;
      rect(g,x+1,wallTop,w-2,y+h-wallTop,granary?wood:stone);
      for(let yy=wallTop+3;yy<y+h-1;yy+=4){
        rect(g,x+2,yy,w-4,.6,iron?'#33423066':'#665f4848');
        if(!granary)for(let xx=x+((Math.floor(yy/4)%2)*3)+3;xx<x+w-2;xx+=7)rect(g,xx,yy-3,.5,3,iron?'#35432c66':'#6e654448');
      }
      if(id==='timber-frame-house'||granary){
        for(const dx of [2,w/2,w-3])rect(g,x+dx,wallTop,1.3,y+h-wallTop,edge);
        rect(g,x+1,front,w-2,1.5,edge);
      }
      const roofY=wallTop-10,roofH=front-roofY;
      const roof=iron?'#414c39':forge?'#696d61':granary?'#97834d':id==='cottage'?'#718063':'#7f7960';
      shape(g,roof,q=>{q.moveTo(x-1,roofY+2);q.lineTo(x+2,roofY);q.lineTo(x+w-2,roofY);q.lineTo(x+w+1,roofY+2);q.lineTo(x+w+1,front);q.lineTo(x-1,front);},edge);
      for(let yy=roofY+3;yy<front;yy+=3.4){
        rect(g,x,yy,w,.6,iron?'#192c2060':'#3b4b3748');
        for(let xx=x+((Math.floor((yy-roofY)/3.4)%2)*3);xx<x+w;xx+=6)rect(g,xx,yy-2.7,.4,2.3,'#c6c5a92e');
      }
      rect(g,x-1,roofY+roofH*.46,w+2,1.6,iron?'#778063':'#aea485');rect(g,x,front,w,1.5,edge);
      if(!granary){
        const dx=x+w/2-3;rect(g,dx,y+h-6,6,6,iron?'#273d2c':'#526b43');
        oval(g,dx+3,y+h-6,3,2.5,iron?'#273d2c':'#526b43');oval(g,dx+4.7,y+h-3,.45,.45,'#d8bf79');
      }
      for(const fx of [x+5,x+w-8]){
        rect(g,fx,front+2,3,3,iron?'#ac8a50':'#dbc48a');rect(g,fx+1.3,front+2,.4,3,edge);
      }
      if(forge||tower){
        rect(g,x+w-8,roofY-7,5,10,stone);rect(g,x+w-9,roofY-8,7,1.5,edge);
        rect(g,x+w-7,roofY-7,3,1.2,'#303c2d');
      }
      if(forge){
        rect(g,x+2,front+1,6,6,'#4b4b32');oval(g,x+5,front+4,2.4,1.7,'#d0a260');
      }
    }finally{g.restore();}
  }
  function floorTexture(kind){
    const key=(dark()?'dark:':'light:')+kind;if(floors.has(key))return floors.get(key);
    const cv=document.createElement('canvas');cv.width=96;cv.height=96;const g=cv.getContext('2d'),p=HearthsteadRealm.room(kind),iron=dark();
    rect(g,0,0,96,96,iron?p.darkColor:p.color);
    if(['hab','quarters','storage'].includes(kind)&&!iron){
      for(let y=0;y<96;y+=12){rect(g,0,y,96,.8,'#4b3d292c');for(let x=(y%24?24:0);x<96;x+=48){rect(g,x,y,1,12,'#372f2930');for(let j=2;j<10;j+=3)rect(g,x+3,y+j,32-j*2,.35,'#f2d4a018');}}
    }else{
      const step=kind==='bridge'?24:12;
      for(let y=0;y<96;y+=step)for(let x=0;x<96;x+=step){g.strokeStyle=iron?'#101b1759':'#273e2b35';g.lineWidth=.7;g.strokeRect(x+.5,y+.5,step-1,step-1);if(iron){rect(g,x+2,y+2,1,1,'#a898702f');g.strokeStyle='#e0bf6320';g.beginPath();g.moveTo(x+4,y+step-3);g.lineTo(x+step-3,y+4);g.stroke();}}
    }
    if(iron)for(let i=0;i<80;i++)oval(g,(i*47)%96,(i*71)%96,1+i%4,.8+i%3,'#0b171424');
    floors.set(key,cv);return cv;
  }
  function drawFloors(g,geo){
    if(!active()||!geo||!geo.zones)return;
    // Construction now owns an opaque base material inside native floor masks.
    // Do not veil that base, or anything above it, with the earlier overlay.
    if(typeof MiddleworkArchitecture!=='undefined'&&MiddleworkArchitecture.active())return;
    g.save();
    for(const[z,r]of Object.entries(geo.zones)){
      const kind=geo.kindOf(z),p=HearthsteadRealm.room(kind),tex=floorTexture(kind),pattern=g.createPattern(tex,'repeat');
      g.globalAlpha=dark()?.72:.4;g.fillStyle=pattern;
      // Clip to the actual room's rectangles, not its bounding box (L-shaped
      // player rooms and passages must retain their holes and topology).
      g.save();g.beginPath();for(const q of geo.allRects.filter(q=>q.z===z))g.rect(q.x1*12+.6,q.y1*12+.6,(q.x2-q.x1+1)*12-1.2,(q.y2-q.y1+1)*12-1.2);g.clip();
      g.fillRect(r.x1*12,r.y1*12,(r.x2-r.x1+1)*12,(r.y2-r.y1+1)*12);g.restore();
      if(kind!=='corridor'){
        g.globalAlpha=.9;const x=(r.x1+r.x2+1)*6,y=(r.y2+1)*12-6;
        g.font='4.5px Hearthstead,Georgia';g.textAlign='center';g.fillStyle=dark()?'#d3ad75':'#f5e8bf';g.fillText(p.label.toUpperCase(),x,y);
      }
    }
    g.restore();
  }
  function drawGround(g,geo,now){
    if(!active()||!HearthsteadRealm.current().cottages||!geo)return;
    if(!geo.allRects||!geo.allRects.length)return;
    const rects=geo.allRects,minX=Math.min(...rects.map(r=>r.x1))*12,maxX=(Math.max(...rects.map(r=>r.x2))+1)*12;
    const minY=Math.min(...rects.map(r=>r.y1))*12,maxY=(Math.max(...rects.map(r=>r.y2))+1)*12,iron=dark();
    const points=[[minX-16,minY+48],[minX-16,maxY-36],[maxX+16,minY+48],[maxX+16,maxY-36],[minX+56,minY-36],[maxX-56,minY-36],[minX+56,maxY+25],[maxX-56,maxY+25]];
    // Quiet garden edges and lamps belong to the cutaway rooms. Avoid placing
    // tiny roofed houses beside full-size characters on the background map.
    g.save();
    for(let i=0;i<points.length;i++){
      const[x,y]=points[i];oval(g,x+1,y,9,2.8,'#1d2c2030');
      rect(g,x-8,y-3,16,4,iron?'#4a5340':'#8a8864');
      for(let j=0;j<5;j++){
        const xx=x-6+j*3;oval(g,xx,y-3.2,3.3,2.7,iron?'#536046':'#67835a');
        oval(g,xx-.5,y-5,2.4,1.3,iron?'#697450':'#8ba16a');
        if(!iron&&j%2===i%2)oval(g,xx+.4,y-5.3,.7,.6,i%2?'#d8bd77':'#ded5b0');
      }
      if(i<4){
        const lx=x+(i<2?-1:1)*3;rect(g,lx-.6,y-22,1.2,20,iron?'#3c4935':'#736643');
        rect(g,lx-2.6,y-23,5.2,6,iron?'#a68851':'#d9c691');
        g.strokeStyle=iron?'#3d4b36':'#5b6341';g.lineWidth=.7;g.strokeRect(lx-2.6,y-23,5.2,6);
        rect(g,lx-3.2,y-24,6.4,1,iron?'#72754d':'#7d8155');
      }
    }
    g.restore();
  }
  function drawAtmosphere(g,w,h,now){
    if(!active()||!HearthsteadRealm.current().atmosphere||still())return;
    g.save();g.setTransform(1,0,0,1,0,0);
    const iron=dark();
    for(let i=0;i<24;i++){
      const t=now*(iron?.012:.004),x=(i*137.4+t*(.3+i%4*.1))%(w+40)-20,y=iron?h-((i*73.3+t*(1+i%3*.2))%(h+30)):((i*91.7+t*.22)%(h+30));
      g.globalAlpha=(iron?.18:.11)+Math.sin(now/1400+i)*.06;
      oval(g,x+Math.sin(now/2200+i)*7,y,iron?1.1:.9,iron?1.7:.7,iron?'#df8749':'#fbeb9d');
    }
    if(iron){const p=g.createLinearGradient(0,h,0,h*.3);p.addColorStop(0,'#291c1624');p.addColorStop(1,'#10181300');g.globalAlpha=1;g.fillStyle=p;g.fillRect(0,0,w,h);}
    g.restore();
  }
  return {active,dark,drawFunctional,drawBuilding,drawFloors,drawGround,drawAtmosphere,functional};
})();
