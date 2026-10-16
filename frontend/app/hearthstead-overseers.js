/* Articulated overseers share the villagers' projection. The simulation owns
   movement; travelled distance plants the feet and staff on the ground. */
'use strict';
const HearthsteadOverseers = (() => {
  const SCALE=.25,CYCLE=22,TAU=Math.PI*2;
  const enabled=()=>typeof HearthsteadRealm!=='undefined'&&HearthsteadRealm.active();
  const named=skin=>/^hs_(gandalf|elrond|sauron)$/.test(String(skin||''));
  const matches=b=>enabled()&&!!b&&(named(b.skin)||b.id==='ULTRON'||HearthsteadRealm.isLead(b));
  const profile=b=>HearthsteadRealm.isLead(b)||b.id==='ULTRON'?HearthsteadRealm.profile():HearthsteadRealm.PROFILES[String(b.skin||'').replace(/^hs_/,'')]||HearthsteadRealm.profile();
  const colors={
    gandalf:{cloth:'#899b9b',shade:'#4b6268',lining:'#d1d3be',trim:'#d2c9aa',skin:'#e5c9a5',hair:'#e2deca',boot:'#63513b'},
    elrond:{cloth:'#3c797b',shade:'#26494e',lining:'#e9dfbc',trim:'#d1ba72',skin:'#dec09e',hair:'#383831',boot:'#514b3a'},
    sauron:{cloth:'#4c5148',shade:'#252f2a',lining:'#72523e',trim:'#ad965f',skin:'#777966',hair:'#333c32',boot:'#3e493e'}
  };
  function oval(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();}
  function shape(g,fill,stroke,fn,width=1){g.beginPath();fn(g);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
  function line(g,color,width,fn){g.beginPath();fn(g);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
  function grad(g,a,b){const p=g.createLinearGradient(-20,-95,20,-8);p.addColorStop(0,a);p.addColorStop(1,b);return p;}
  function footing(p,phase,side){
    if(!p.walking||p.reduced)return {x:side*6,y:0,groundY:0,lift:0,planted:true};
    const t=((phase+(side>0 ? .5 : 0))%1+1)%1,planted=t<.5;
    // In stance, local foot travel exactly cancels body travel. The contact
    // point stays still in world space until toe-off and the swing phase.
    const reach=CYCLE/(4*SCALE),u=(t-.5)*2;
    const along=planted?reach*(1-t*4):-reach*Math.cos(u*Math.PI);
    const lift=planted?0:Math.sin(u*Math.PI)*9,groundY=Math.sin(p.angle)*along;
    return {x:side*6+Math.cos(p.angle)*along,y:groundY-lift,groundY,lift,planted};
  }
  function rigPose(b,now,appearance){
    const p=HearthsteadPeople.pose({...b,odo:(Number(b.odo)||0)*HearthsteadPeople.cycle/CYCLE},now,appearance);
    const phase=(Number(b.odo)||0)/CYCLE+(Number(b.aph??b.phase)||0)/TAU;
    return {...p,left:footing(p,phase,-1),right:footing(p,phase,1)};
  }
  function leg(g,p,c,side){
    const f=side<0?p.left:p.right;
    shape(g,c.shade,'#303b2d',q=>{q.moveTo(side*6-4,-40);q.quadraticCurveTo(side*8+f.x*.2,-21,f.x-3,f.y-4);q.lineTo(f.x+3,f.y-4);q.quadraticCurveTo(side*8+5,-23,side*6+4,-40);});
    oval(g,f.x+Math.cos(p.angle)*2,f.y-2.6,5.5,2.6,c.boot);
    line(g,'#ad9870',.8,q=>{q.moveTo(f.x-3,f.y-4);q.quadraticCurveTo(f.x,f.y-5.6,f.x+3,f.y-4);});
  }
  function staff(g,p,id){
    const f=p.right,x=f.x+19,y=f.y;
    line(g,'#3f382a',5.2,q=>{q.moveTo(x,y-1);q.lineTo(x-2,y-93);q.quadraticCurveTo(x-8,y-105,x+1,y-115);});
    line(g,id==='sauron'?'#9f8750':'#a59164',2,q=>{q.moveTo(x-1,y-2);q.lineTo(x-3,y-92);q.quadraticCurveTo(x-9,y-103,x,y-113);});
    if(id==='sauron'){
      shape(g,'#b98844','#3f3e2d',q=>{q.moveTo(x-8,y-112);q.lineTo(x,y-122);q.lineTo(x+5,y-111);q.lineTo(x,y-105);});
      oval(g,x-1,y-114,2.1,4,'#e3b46d');
    }else{
      line(g,'#b8bca0',2.4,q=>{q.moveTo(x-4,y-103);q.quadraticCurveTo(x+6,y-102,x+5,y-111);q.quadraticCurveTo(x+4,y-117,x-1,y-113);});
      oval(g,x+1,y-109,1.5,2,'#e4dcc3');
    }
  }
  function arm(g,p,c,side,staffArm){
    const f=side<0?p.left:p.right;
    const hx=staffArm?f.x+17:side*21-p.stride*side*4,hy=staffArm?f.y-62:-57-p.stride*side*3;
    shape(g,grad(g,c.cloth,c.shade),'#394437',q=>{q.moveTo(side*15,-90);q.quadraticCurveTo(side*25,-76,hx+5,hy+4);q.lineTo(hx-5,hy+6);q.quadraticCurveTo(side*13,-73,side*10,-87);});
    line(g,c.trim,1.4,q=>{q.moveTo(hx-4,hy+1);q.lineTo(hx+4,hy-1);});oval(g,hx,hy+4,3.8,4.2,c.skin);
  }
  function head(g,p,c,id){
    const side=Math.cos(p.angle),front=Math.sin(p.angle),hx=side*2,face=Math.max(0,Math.min(1,(front+.4)*2));
    oval(g,hx,-108,15,18,c.hair);
    if(id==='elrond')for(const s of [-1,1])shape(g,c.skin,'#a28560',q=>{q.moveTo(hx+s*11,-113);q.lineTo(hx+s*24,-118);q.lineTo(hx+s*14,-103);});
    if(front>-.45){
      oval(g,hx+side*3,-106,11.5,14,c.skin);
      for(const s of [-1,1]){
        const ex=hx+s*4.5+side*4;line(g,id==='gandalf'?'#a4aa9a':c.hair,1.5,q=>{q.moveTo(ex-2.4,-109);q.lineTo(ex+2.2,-110);});
        if(p.blink)line(g,'#3e4332',.9,q=>{q.moveTo(ex-1.3,-106);q.lineTo(ex+1.3,-106);});else oval(g,ex,-106,1.1,1.7,'#354336');
      }
      oval(g,hx+side*5,-101,2,2.4,'#bd9871');
    }
    if(id==='gandalf'){
      if(face>.1){
        shape(g,grad(g,'#e1dec6','#b8bca8'),'#858f7e',q=>{q.moveTo(hx-10,-100);q.quadraticCurveTo(hx,-94,hx+11,-100);q.quadraticCurveTo(hx+15,-80,hx+3,-66);q.quadraticCurveTo(hx-13,-79,hx-10,-100);});
        for(let i=-2;i<3;i++)line(g,'#f0e9cf',.7,q=>{q.moveTo(hx+i*3,-94);q.quadraticCurveTo(hx+i*2,-84,hx+3,-72);});
      }
      shape(g,grad(g,'#99aaaa','#526c73'),'#40565a',q=>{q.moveTo(hx-23,-119);q.quadraticCurveTo(hx-11,-129,hx-7,-149);q.quadraticCurveTo(hx+9,-152,hx+13,-142);q.lineTo(hx+6,-140);q.lineTo(hx+16,-120);});
      oval(g,hx,-119,24,5.6,'#7e9698');line(g,'#ccd0b9',1.1,q=>{q.moveTo(hx-21,-120);q.quadraticCurveTo(hx,-114,hx+21,-120);});
    }else if(id==='elrond'){
      line(g,c.trim,2.6,q=>{q.moveTo(hx-13,-114);q.quadraticCurveTo(hx,-120,hx+13,-114);});
      shape(g,'#ded6a4','#9a965f',q=>{q.moveTo(hx,-121);q.lineTo(hx+3,-116);q.lineTo(hx,-111);q.lineTo(hx-3,-116);});
      if(front<0)oval(g,hx,-107,13,17,c.hair);
    }else{
      shape(g,grad(g,'#70796a','#354337'),'#202d24',q=>{q.moveTo(hx-15,-115);q.lineTo(hx-11,-137);q.lineTo(hx-5,-121);q.lineTo(hx,-145);q.lineTo(hx+5,-121);q.lineTo(hx+12,-137);q.lineTo(hx+15,-115);q.lineTo(hx+11,-94);q.lineTo(hx,-87);q.lineTo(hx-11,-94);});
      if(face>.1)for(const s of [-1,1])line(g,'#e6b46b',1.8,q=>{q.moveTo(hx+s*3,-108);q.lineTo(hx+s*9,-110);});line(g,c.trim,1,q=>{q.moveTo(hx,-120);q.lineTo(hx,-93);});
    }
  }
  function drawArt(g,p,id){
    const c=colors[id],rear=Math.cos(p.angle)>0?-1:1,held=id!=='elrond';g.lineCap='round';g.lineJoin='round';
    if(held)staff(g,p,id);
    shape(g,grad(g,c.cloth,c.shade),'#344133',q=>{q.moveTo(-14,-92);q.quadraticCurveTo(0,-99,14,-92);q.lineTo(23+p.stride*1.2,-9);q.quadraticCurveTo(0,-3,-23+p.stride*1.2,-9);});
    leg(g,p,c,rear);leg(g,p,c,-rear);arm(g,p,c,-1,false);
    shape(g,grad(g,c.lining,c.cloth),'#535e48',q=>{q.moveTo(-9,-92);q.lineTo(9,-92);q.lineTo(13,-24);q.lineTo(3,-17);q.lineTo(-3,-17);q.lineTo(-13,-24);});
    for(const s of [-1,1]){
      shape(g,grad(g,c.cloth,c.shade),'#46503e',q=>{q.moveTo(s*14,-93);q.lineTo(s*5,-82);q.lineTo(s*7,-44);q.lineTo(s*(20+p.stride*s),-10);q.lineTo(s*9,-14);q.lineTo(s*2,-40);q.lineTo(s*2,-87);});
      line(g,c.trim,.9,q=>{q.moveTo(s*5,-83);q.lineTo(s*7,-44);q.lineTo(s*(18+p.stride*s),-12);});line(g,c.lining,.7,q=>{q.moveTo(s*14,-70);q.quadraticCurveTo(s*13,-35,s*20,-17);});
    }
    line(g,id==='sauron'?'#aa8750':'#9a8660',2.4,q=>{q.moveTo(-12,-62);q.quadraticCurveTo(0,-59,12,-62);});oval(g,0,-61,2.4,2,'#ceba7d');
    if(id==='elrond'){
      shape(g,'#355f50','#b4a26e',q=>{q.moveTo(-23,-65);q.lineTo(-10,-67);q.lineTo(-9,-48);q.lineTo(-22,-47);});line(g,'#d8c697',1,q=>{q.moveTo(-20,-62);q.lineTo(-12,-63);q.moveTo(-20,-59);q.lineTo(-13,-60);});
    }
    arm(g,p,c,1,held);
    if(id==='sauron'){
      shape(g,grad(g,'#77806b','#374737'),'#26372a',q=>{q.moveTo(-11,-90);q.lineTo(0,-83);q.lineTo(11,-90);q.lineTo(13,-69);q.lineTo(0,-63);q.lineTo(-13,-69);});
      line(g,c.trim,.9,q=>{q.moveTo(0,-83);q.lineTo(0,-65);q.moveTo(-10,-76);q.lineTo(0,-72);q.lineTo(10,-76);});
      for(const s of [-1,1])shape(g,grad(g,'#707b61','#344733'),'#29392a',q=>{q.moveTo(s*13,-94);q.lineTo(s*20,-104);q.lineTo(s*24,-91);q.lineTo(s*30,-95);q.lineTo(s*26,-79);q.lineTo(s*16,-83);});
    }
    head(g,p,c,id);
  }
  function draw(g,b,now,appearance){
    const id=profile(b).id,p=rigPose(b,now,appearance),lift=p.seated?Math.max(0,Number(b.seatLift)||0):0;b._hearthsteadPose=p;
    const feet=[p.left,p.right];g.save();
    try{
      if(!b.noShadow&&!(appearance&&appearance.skipGroundShadow)){
        const a=g.globalAlpha;g.globalAlpha*=.17;oval(g,b.px,b.py,6.3,1.8,'#273326');
        for(const f of feet)if(f.planted)oval(g,b.px+f.x*SCALE,b.py+f.groundY*SCALE,1.5,.55,'#172619');g.globalAlpha=a;
      }
      // Joints and cloth move. The root never rotates, bobs or stretches away
      // from its ground position, including when the character is standing.
      g.translate(b.px,b.py-lift);g.scale(SCALE,SCALE);drawArt(g,p,id);
    }finally{g.restore();}
    const height=id==='gandalf'?38:id==='sauron'?36.5:32.5,top=b.py-lift-height;
    b._hearthsteadFooting=feet.map(f=>({x:b.px+f.x*SCALE,y:b.py+f.groundY*SCALE,visibleY:b.py-lift+f.y*SCALE,lift:f.lift*SCALE,planted:f.planted}));
    b._renderStandingHeight=height;b._renderGroundGap=lift;b._renderCycleUnits=CYCLE;b._renderFrame=p.walking?Math.floor(((Number(b.odo)||0)/CYCLE%1)*24):0;b._poseFade=null;
    b._poseLast={key:'hearthstead.overseer.'+id+'.'+(p.walking?'walk':p.seated?'sit':'idle'),x:b.px-12,y:top,w:24,h:height+lift+6,px:b.px,py:b.py,at:now};
    return {top,w:24,h:height+lift+6};
  }
  const previews=new Map();
  function preview(b,odo){
    const id=profile(b).id,key=id+':'+(odo==null?'idle':odo);if(previews.has(key))return previews.get(key);
    const cv=document.createElement('canvas');cv.width=136;cv.height=196;const g=cv.getContext('2d');g.translate(68,168);
    const p=rigPose({dir:'south',state:odo==null?'idle':'walk',odo:odo||0},0,{reducedMotion:false});
    // Playback follows the motion preference; retain the full stage pose set.
    if(odo!=null){p.walking=true;p.reduced=false;p.left=footing(p,odo/CYCLE,-1);p.right=footing(p,odo/CYCLE,1);p.stride=Math.sin(odo/CYCLE*TAU);}
    drawArt(g,p,id);const url=cv.toDataURL();previews.set(key,url);return url;
  }
  return {matches,named,profile,draw,preview,pose:rigPose,scale:SCALE,cycle:CYCLE};
})();
