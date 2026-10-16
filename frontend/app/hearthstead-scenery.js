/* Realm decoration shares the existing floor/prop painter order. No new jobs,
   capabilities or collisions are inferred from the appearance of an object. */
'use strict';
const HearthsteadScenery = (() => {
  const active=()=>typeof HearthsteadRealm!=='undefined'&&HearthsteadRealm.active();
  const dark=()=>active()&&HearthsteadRealm.dark();
  const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  const still=()=>!!(media&&media.matches)||(typeof HearthsteadRealm!=='undefined'&&HearthsteadRealm.current().motion==='off');
  const seats=new Set(['chair','seatchair','stool','dinerchair']);
  const cupboards=new Set(['rack','rackV','shelf','war_intelcab','industrial_locker','industrial_drawerbank','industrial_servicecab','quarters_lockerbank','bridge_equipmentbay']);
  const chests=new Set(['crate','goldcrate','boxes','safe','vault']);
  const functional=new Set(['desk','desk2','console','consoleL','pixelrig','bench','workbench','bookshelf',...seats,...cupboards,...chests,'rug','desklamp','coffee','bar','couch','hs_hearth','hs_anvil','hs_herbs','bridge_tacticaltable']);
  const floors=new Map();
  // The complete native 50-prop village uses 18 variants / 295,056 pixels.
  // Retain that working set with headroom (4 MiB RGBA), while oversized custom
  // palettes use direct vector paint instead of evicting/rebuilding every frame.
  const dressings=new Map(),DRESSING_PIXELS=1048576,DRESSING_ENTRIES=48,DRESSING_SCALE=3;
  let dressingPixels=0,dressingBuilds=0;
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
  function book(g,x,y,w=4,color='#6a805c'){
    rect(g,x,y,w,2.1,'#614831');rect(g,x+.4,y+.3,w-.6,1.1,'#e6d5a7');rect(g,x-.3,y-.5,w+.6,.8,color);
    rect(g,x+.3,y-.3,.6,2.2,color);
  }
  function bottle(g,x,y,color='#79957f',size=1){
    rect(g,x-.65*size,y-5.2*size,1.3*size,2*size,'#c6c4a2');
    shape(g,color,q=>{q.moveTo(x-.65*size,y-3.8*size);q.lineTo(x-1.5*size,y-2.5*size);q.lineTo(x-1.3*size,y);q.quadraticCurveTo(x,y+.6*size,x+1.3*size,y);q.lineTo(x+1.5*size,y-2.5*size);q.lineTo(x+.65*size,y-3.8*size);},'#5a6850');
    rect(g,x-.95*size,y-2.7*size,.4*size,2.1*size,'#d9dfbf85');rect(g,x-.75*size,y-5.6*size,1.5*size,.8*size,'#a58b5e');
  }
  function crock(g,x,y,w=4,color='#bd9c72'){
    shape(g,color,q=>{q.moveTo(x-w*.4,y-4);q.quadraticCurveTo(x-w*.62,y-1,x-w*.35,y+.2);q.quadraticCurveTo(x,y+1,x+w*.35,y+.2);q.quadraticCurveTo(x+w*.62,y-1,x+w*.4,y-4);},'#78634a');
    oval(g,x,y-4,w*.43,.7,'#e1c7a0');oval(g,x,y-4.1,w*.29,.34,'#7e7154');
  }
  function basket(g,x,y,w=7){
    shape(g,'#b69a60',q=>{q.moveTo(x-w/2,y-3.4);q.lineTo(x-w*.38,y+.3);q.quadraticCurveTo(x,y+1.2,x+w*.38,y+.3);q.lineTo(x+w/2,y-3.4);},'#7d653f');
    for(let row=0;row<2;row++)rect(g,x-w*.37,y-2.3+row*1.25,w*.74,.35,'#8f7448');
    for(const dx of [-w*.2,0,w*.2])rect(g,x+dx,y-2.9,.35,3,'#d9bd7e');
    oval(g,x,y-3.5,w*.5,.9,'#d0b47a');oval(g,x,y-3.6,w*.4,.5,'#806642');
  }
  function herbs(g,x,y,size=1){
    g.strokeStyle='#7d7753';g.lineWidth=.55;g.beginPath();g.moveTo(x,y-5*size);g.lineTo(x,y);g.stroke();
    for(let i=0;i<3;i++)for(const s of [-1,1])oval(g,x+s*(.65+i*.3)*size,y-(3-i)*size,1.15*size,.65*size,i%2?'#819568':'#667d55');
    rect(g,x-.9*size,y-4.7*size,1.8*size,.5*size,'#c3aa75');
  }
  function plates(g,x,y,w=6){
    for(let i=0;i<3;i++)oval(g,x,y-i*.8,w/2,1.1,i%2?'#b8c2ac':'#e3ddbf');
    g.strokeStyle='#82927b';g.lineWidth=.4;g.beginPath();g.ellipse(x,y-1.6,w*.34,.6,0,0,Math.PI*2);g.stroke();
  }
  function map(g,x,y,w,h){
    g.strokeStyle='#7c8f72';g.lineWidth=.55;g.beginPath();g.moveTo(x+1,y+h*.65);g.bezierCurveTo(x+w*.35,y+h*.15,x+w*.5,y+h*.9,x+w-1,y+h*.3);g.stroke();
    for(const [dx,dy]of [[.22,.35],[.65,.58]]){g.strokeStyle='#8e7451';g.beginPath();g.moveTo(x+w*dx-.7,y+h*dy+.6);g.lineTo(x+w*dx,y+h*dy-.7);g.lineTo(x+w*dx+.7,y+h*dy+.6);g.stroke();}
  }
  function paintDomestic(g,id,w,h,kind,facing){
    const deep=(facing==='e'||facing==='w')&&h>w;
    if(['desk','desk2','console','consoleL','bench'].includes(id)&&!deep&&w>=20){
      if(kind==='hab'){
        book(g,w-6,-5.2,4.1,'#805546');book(g,w-6.5,-7.1,4.5,'#6a805c');
        // A rolled map and tied manuscript belong beside the writing area.
        rect(g,7,-4.1,3.1,1.5,'#d5bd88');oval(g,7,-3.35,.6,.8,'#f0dfb8');rect(g,8.3,-4.1,.5,1.5,'#957749');
      }else if(kind==='bridge'){
        map(g,w*.28,-3.3,w*.38,3.3);book(g,w-6,-5,4.4,'#6c7962');
      }else if(kind==='lab'){
        bottle(g,w-5,-2.5,'#88a188',.7);bottle(g,w-9,-2.4,'#bba67b',.65);herbs(g,6,-3.6,.65);
      }else if(kind==='factory'){
        rect(g,w-11,-3.5,1.1,4,'#715033');rect(g,w-13,-4.4,5,1.7,'#8b9587');
        book(g,3,-4.8,4,'#8a6a46');
      }else if(kind==='quarters'){
        plates(g,w-6,-2.5,4.8);crock(g,5,-2.2,2.5,'#d5c6a6');
      }else if(kind==='storage'){
        basket(g,w-6,-2.2,6);rect(g,4,-4.4,3.2,2,'#e9d8ac');rect(g,5.2,-3.8,1,.35,'#8d7754');
      }
    }else if(id==='workbench'&&w>=20&&!deep){
      if(kind==='lab'){
        bottle(g,5,-2.7,'#819e83',.9);bottle(g,w-6,-2.4,'#b5ae85',.85);herbs(g,w*.4,-1.6,.65);
      }else if(kind==='factory'){
        // This existing workbench stays a workbench, with stone working inlay
        // and tools instead of an invented furnace or capability object.
        rect(g,3,-3.7,w*.35,3.3,'#b4b19c');rect(g,3,-3.7,w*.35,.5,'#ded7b8');
        rect(g,7,-3.2,1.1,3.7,'#6c5139');rect(g,5,-3.9,5,1.5,'#68756c');
        g.strokeStyle='#8a927f';g.lineWidth=.7;g.beginPath();g.moveTo(w-7,-3.5);g.lineTo(w-10,.7);g.moveTo(w-9,-3.5);g.lineTo(w-6,.7);g.stroke();
      }
    }else if(id==='bookshelf'){
      if(!['lab','factory','quarters','storage'].includes(kind))return;
      // Refit only the contents of the same built-in shelf bays. Outer oak,
      // feet, footprint and inspection identity stay exactly where they were.
      for(let row=0;row<2;row++){
        const base=-6+row*11;
        rect(g,1.5,base-8,w-3,8,'#795d3e');
        if(kind==='lab'){
          for(let i=0;i<Math.max(2,Math.floor((w-4)/5));i++)bottle(g,4+i*5,base-.3,i%2?'#ad9c72':'#839b80',.85);
          if(row===0&&w>=20)herbs(g,w-5,base-1,.9);
        }else if(kind==='factory'){
          book(g,3,base-2.5,5,'#7a7254');
          for(let i=0;i<Math.max(1,Math.floor((w-12)/5));i++){
            const x=11+i*5;rect(g,x,base-6,1,5.5,'#9b7748');rect(g,x-1.5,base-7,4,1.4,'#909887');
          }
        }else if(kind==='quarters'){
          plates(g,6,base-1,6);crock(g,14,base-1.7,4,'#b58a62');if(w>=25)plates(g,w-6,base-1,5);
        }else{
          basket(g,6,base-1.8,7);crock(g,15,base-2.2,4,row?'#c6b998':'#bb8e63');
          if(w>=25)crock(g,w-6,base-2.2,4,'#d5c6a5');
        }
      }
    }else if(id==='rug'){
      if(!['hab','quarters'].includes(kind))return;
      const color=kind==='quarters'?'#c4a76e':'#b9ae83';
      // Quiet woven bands reinforce an existing rug rather than adding floor
      // decals that would imply a new layout or hide native route markings.
      for(let y=4;y<h-3;y+=4)rect(g,4,y,w-8,.35,color+'60');
      for(let x=5;x<w-4;x+=5)rect(g,x,4,.3,h-8,'#d9c49845');
    }else if(id==='bar'&&kind==='quarters'){
      plates(g,w*.35,-7,5.5);crock(g,w*.8,-7.6,3.8,'#bb986b');
      shape(g,'#b99155',q=>{q.moveTo(w*.48,-8);q.quadraticCurveTo(w*.52,-11,w*.59,-8);q.lineTo(w*.59,-6.8);q.lineTo(w*.48,-6.8);},'#8e6c43');
      for(let i=0;i<2;i++)rect(g,w*.5+i*1.6,-8.7,.35,1.2,'#e4c58c');
    }else if(id==='couch'&&kind==='quarters'){
      // Folded wool stays on one end of the settle, outside the centre seat
      // plane used by native seated bodies and its foreground occlusion.
      const x=Math.max(4,w-13);rect(g,x,-9,7,8,'#b49a73');
      for(let y=-8;y<0;y+=2.2)rect(g,x,y,7,.65,y<-4?'#d6c59b':'#7b7959');
      for(let i=0;i<4;i++)rect(g,x+i*1.8,-.8,.5,1.6,'#cfbd8f');
    }else if(id==='bridge_tacticaltable'&&kind==='bridge'){
      map(g,9,1,w-18,Math.max(5,h-11));
      const cx=w-12,cy=3;g.strokeStyle='#9a8357';g.lineWidth=.6;g.beginPath();g.moveTo(cx-2,cy);g.lineTo(cx+2,cy);g.moveTo(cx,cy-2);g.lineTo(cx,cy+2);g.stroke();
      oval(g,cx,cy,.7,.7,'#b49b65');
    }
  }
  function domestic(g,id,x,y,w,h,kind,facing){
    if(!kind||dark()||!['hab','bridge','lab','factory','quarters','storage'].includes(kind))return;
    if(!['desk','desk2','console','consoleL','bench','workbench','bookshelf','rug','bar','couch','bridge_tacticaltable'].includes(id))return;
    const key=[id,w,h,kind,facing].join('|');let entry=dressings.get(key);
    if(entry&&entry.g.isContextLost?.()){dressings.delete(key);dressingPixels-=entry.pixels;entry=null;}
    if(!entry&&typeof document!=='undefined'&&w>0&&h>0&&w<=120&&h<=96){
      const pixels=(w+8)*(h+24)*DRESSING_SCALE*DRESSING_SCALE;
      if(pixels<=DRESSING_PIXELS&&dressings.size<DRESSING_ENTRIES&&dressingPixels+pixels<=DRESSING_PIXELS){
        const cv=document.createElement('canvas');cv.width=(w+8)*DRESSING_SCALE;cv.height=(h+24)*DRESSING_SCALE;
        const dg=cv.getContext('2d');
        if(dg){
          dg.scale(DRESSING_SCALE,DRESSING_SCALE);dg.translate(4,20);paintDomestic(dg,id,w,h,kind,facing);
          entry={cv,g:dg,pixels};dressings.set(key,entry);dressingPixels+=pixels;dressingBuilds++;
          if(cv.addEventListener)cv.addEventListener('contextlost',()=>{if(dressings.get(key)===entry){dressings.delete(key);dressingPixels-=pixels;}},{once:true});
        }
      }
    }
    if(entry){
      g.drawImage(entry.cv,x-4,y-20,w+8,h+24);
    }else{g.save();try{g.translate(x,y);paintDomestic(g,id,w,h,kind,facing);}finally{g.restore();}}
  }
  function clearCache(){dressings.clear();dressingPixels=0;}
  function decorateFunctional(id,g,x,y,w,h,o){
    if(!active()||dark()||id!=='missionboard'||o?.roomKind!=='bridge')return false;
    // The real quest pins, labels and warnings remain native and unobscured.
    // Only the thin outside frame becomes the council's oak noticeboard.
    g.save();try{
      rect(g,x,y-10,w,1.2,'#b09261');rect(g,x,y-9,1.1,18,'#80633f');rect(g,x+w-1.2,y-9,1.2,18,'#664f36');rect(g,x,y+9,w,1.1,'#795c3e');
    }finally{g.restore();}return true;
  }
  function chair(g,id,x,y,w,h,facing,iron){
    // The native seat plane and foot line are load-bearing: stool rim y+3,
    // chair rim y+6..8 and feet y+11. Timber replaces the swivel mechanism
    // inside those same rows; no seat, approach or picking coordinate moves.
    const edge=iron?'#292b27':'#513c2b',wood=iron?'#555549':'#9f754a',light=iron?'#8c8267':'#ceab70';
    const cushion=iron?'#78694d':'#6c805b',seatY=id==='stool'?y+1:y+4;
    oval(g,x+w/2,y+11.7,w*.43,1,'#17211729');
    if(id==='stool'){
      for(const dx of [3,w-4]){rect(g,x+dx,y+4,1.5,7,edge);rect(g,x+dx,y+5,.6,5,wood);}
      rect(g,x+3,y+8,w-6,.9,wood);
      oval(g,x+w/2,seatY+1.6,w*.42,2.8,edge);oval(g,x+w/2,seatY+.9,w*.37,2.1,light);
      rect(g,x+3,y+3,w-6,1.1,wood);return;
    }
    for(const dx of [2,w-3.5]){rect(g,x+dx,y+6,1.5,5,edge);rect(g,x+dx,y+7,.55,3.8,wood);}
    rect(g,x+3,y+9,w-6,.7,wood);
    if(facing==='e'||facing==='w'){
      // An authored profile, never a spun elevation. West is still mirrored
      // by the canonical prop pipeline exactly as it is in Original view.
      shape(g,wood,q=>{q.moveTo(x+2,y-3);q.lineTo(x+4,y-3);q.lineTo(x+5,y+6);q.lineTo(x+3,y+6);},edge);
      rect(g,x+2,y-2,2,1,light);rect(g,x+3,y+1,1.5,3,cushion);
      shape(g,light,q=>{q.moveTo(x+3,seatY);q.lineTo(x+w-2,seatY+1);q.lineTo(x+w-2,y+7);q.lineTo(x+3,y+6);},edge);
      rect(g,x+4,y+5,w-6,1.2,cushion);rect(g,x+4,y+7,w-6,1,wood);
    }else{
      for(const dx of [2,w-3.3]){rect(g,x+dx,y-3,1.3,9,edge);rect(g,x+dx,y-2,.55,7,wood);}
      rect(g,x+2,y-3,w-4,1.8,wood);rect(g,x+2,y-3,w-4,.6,light);
      // Open spindles leave the sitter's silhouette clear instead of a slab
      // that would hide their shoulders or look like another office back.
      for(const dx of [4.5,w-5.3])rect(g,x+dx,y-.8,.8,4,wood);
      shape(g,light,q=>{q.moveTo(x+2,seatY-.8);q.lineTo(x+w-2,seatY-.8);q.lineTo(x+w-1,y+6);q.lineTo(x+1,y+6);},edge);
      if(facing!=='n')rect(g,x+2.7,seatY,w-5.4,1.8,cushion);
      rect(g,x+2,y+6,w-4,1.5,wood);rect(g,x+3,y+7.5,w-6,.5,edge);
      if(facing==='n'){rect(g,x+2,y+.5,w-4,1.2,wood);rect(g,x+2,y+.5,w-4,.4,light);}
    }
    if(iron)for(const dx of [2.7,w-2.7])oval(g,x+dx,y-2,.35,.35,'#c1ac74');
  }
  function cupboard(g,id,x,y,w,h,iron){
    const edge=iron?'#262e2a':'#59412e',wood=iron?'#4f5549':'#a67d50',light=iron?'#817f65':'#cfad75';
    const yy=y-14,bottom=y+h-1,bodyH=bottom-yy;
    rect(g,x+1,yy+2,w-2,bodyH-1,edge);rect(g,x+2,yy+3,w-4,bodyH-3,wood);
    rect(g,x,yy,w,2,light);rect(g,x+1,yy+2,w-2,.7,edge);
    const drawers=id==='industrial_drawerbank';
    const open=id==='shelf'||id==='rackV'||id==='bridge_equipmentbay';
    const columns=Math.max(1,Math.floor((w-3)/13));
    for(let col=0;col<columns;col++){
      const bx=x+3+col*(w-6)/columns,bw=(w-6)/columns-1;
      if(open){
        rect(g,bx,yy+4,bw,bodyH-7,iron?'#303b32':'#71583e');
        for(let row=0;row<2;row++){
          const sy=yy+10+row*(bodyH-13)/2;
          rect(g,bx+.7,sy-4,bw*.43,4,iron?'#7b7356':'#b5a17a');
          rect(g,bx+bw*.57,sy-5,bw*.28,5,iron?'#6c6d56':'#7f916b');
          rect(g,bx,sy+1,bw,1.2,light);
        }
      }else if(drawers){
        for(let row=0;row<3;row++){
          const dy=yy+4+row*(bodyH-7)/3,dh=(bodyH-7)/3-1;
          rect(g,bx,dy,bw,dh,iron?'#424a40':'#977047');rect(g,bx,dy,bw,.6,light);
          rect(g,bx+bw/2-1.3,dy+dh*.47,2.6,.7,iron?'#b6a271':'#d4b777');
        }
      }else{
        rect(g,bx,yy+4,bw,bodyH-7,iron?'#424a40':'#977047');
        g.strokeStyle=iron?'#686b53':'#bd9968';g.lineWidth=.55;g.strokeRect(bx+1,yy+6,Math.max(1,bw-2),bodyH-11);
        for(let dy=yy+8;dy<bottom-4;dy+=7)rect(g,bx+2,dy,Math.max(1,bw-4),.3,iron?'#363f34':'#825e3f');
        oval(g,bx+bw-1.5,yy+bodyH*.55,.7,.8,iron?'#b6a271':'#e0bf78');
      }
    }
    rect(g,x+1,bottom-1,w-2,1.6,edge);rect(g,x+2,bottom,w-4,.6,wood);
    for(const dx of [2,w-4])rect(g,x+dx,bottom+1,2,1,edge);
    // Capability cupboards keep a small explicit document plate; inspection
    // still uses the original ID, tier, ownership and accurate native label.
    if(['rack','shelf','war_intelcab'].includes(id)){rect(g,x+3,yy+2,4.2,3,iron?'#c2b48c':'#ead9ae');rect(g,x+3.8,yy+3,2.4,.4,edge);}
  }
  function chest(g,id,x,y,w,h,iron){
    const edge=iron?'#292e29':'#59412b',wood=iron?'#4a5146':'#ab8252',light=iron?'#7c7d63':'#d0ac71';
    const yy=y-3,bottom=y+h-1,locked=id==='safe'||id==='vault',broad=id==='vault';
    rect(g,x+1,yy,w-2,bottom-yy,edge);rect(g,x+2,yy+2,w-4,bottom-yy-3,wood);
    shape(g,light,q=>{q.moveTo(x+1,yy);q.lineTo(x+w-2,yy);q.lineTo(x+w,yy+3);q.lineTo(x,yy+3);},edge);
    for(let xx=x+5;xx<x+w-3;xx+=6)rect(g,xx,yy+4,.6,bottom-yy-6,iron?'#384238':'#87623e');
    for(const xx of [x+3,x+w-5]){rect(g,xx,yy+2,1.8,bottom-yy-2,iron?'#8b8668':'#71634a');rect(g,xx,yy+3,.5,bottom-yy-4,iron?'#aca078':'#a39669');}
    rect(g,x+1,bottom-1,w-2,1.5,edge);
    if(locked){
      rect(g,x+w/2-1.7,yy+5,3.4,broad?5:4,iron?'#aa996b':'#d3b06a');
      oval(g,x+w/2,yy+6.8,.55,.7,edge);rect(g,x+w/2-.4,yy+7.1,.8,1.2,edge);
    }else{rect(g,x+w/2-1,yy+3.4,2,3,iron?'#a19267':'#b9a071');}
    if(id==='goldcrate'){rect(g,x+4,yy+.2,w-8,.8,'#d9bf75');}
    if(id==='boxes'){rect(g,x+3,yy-4,w*.4,4,wood);rect(g,x+3,yy-4,w*.4,.8,light);rect(g,x+3+w*.2,yy-3.5,.7,3.4,edge);}
  }
  function drawFunctional(id,g,x,y,w,h,o,now,facing='s'){
    if(!active()||!functional.has(id))return false;
    g.save();g.imageSmoothingEnabled=true;
    try{
      const iron=dark(),wood=iron?'#4d493c':'#a37746',edge=iron?'#242b25':'#62492d',top=iron?'#79715a':'#c8a575';
      if(seats.has(id))chair(g,id,x,y,w,h,facing,iron);
      else if(cupboards.has(id))cupboard(g,id,x,y,w,h,iron);
      else if(chests.has(id))chest(g,id,x,y,w,h,iron);
      else if(id==='bar'){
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
        const deep=(facing==='e'||facing==='w')&&h>w,near=deep?y+h-9:y+2,far=y-5,planeH=near-far;
        for(const dx of [2,w-4]){rect(g,x+dx,near+1,2,y+h-near-1,edge);rect(g,x+dx,near+2,.6,y+h-near-3,wood);}
        const p=g.createLinearGradient(x,far,x,near+1);p.addColorStop(0,top);p.addColorStop(1,wood);
        shape(g,p,q=>{q.moveTo(x,far);q.lineTo(x+w-1,far);q.lineTo(x+w+1,near);q.lineTo(x-1,near);},edge);
        rect(g,x,near,w,2,edge);rect(g,x+1,far+1,w-2,.65,iron?'#b59b68':'#ead2a0');
        for(let i=0;i<3;i++)rect(g,x+3,far+2+i*Math.max(1,planeH/4),Math.max(2,w-6),.3,iron?'#3a4135':'#946a3c60');
        // A fitted drawer and keyed brass pull read as furniture at working
        // zoom; the native work/status overlays remain on their usual layer.
        if(w>=20){rect(g,x+w-9,near+2,6,3.6,wood);rect(g,x+w-7,near+3.2,2,.6,iron?'#ac9d70':'#e0c17c');}
        if(id==='workbench'){
          // Shell/verification capability: a recognisable tool bench rather
          // than generic bottles that could be mistaken for apothecary decor.
          rect(g,x+w*.2,far-.2,7,3,iron?'#777663':'#8b977f');rect(g,x+w*.2,far-.2,7,.7,iron?'#b0a783':'#d0c7a0');
          rect(g,x+w*.48,far+2,1.2,4,edge);rect(g,x+w*.48-2,far+1.5,5,1.6,iron?'#a6a18b':'#a1aaa0');
          rect(g,x+w*.72,far+1,2,4,iron?'#a8b0a0':'#6c8261');rect(g,x+w*.72-.8,far+.3,3.6,1,top);
        }else if(id==='pixelrig'){
          const bx=x+w*.23,bw=w*.48;
          shape(g,edge,q=>{q.moveTo(bx,far-3);q.lineTo(bx+bw,far-3);q.lineTo(bx+bw+.8,near-.5);q.lineTo(bx-1,near-.5);});
          shape(g,iron?'#c6bea0':'#ecdfb9',q=>{q.moveTo(bx+.8,far-2);q.lineTo(bx+bw-1,far-2);q.lineTo(bx+bw-.2,near-1.5);q.lineTo(bx,near-1.5);});
          g.strokeStyle=iron?'#6b715c':'#688078';g.lineWidth=.6;g.beginPath();g.moveTo(bx+2,near-2.3);g.lineTo(bx+bw*.45,far+.3);g.lineTo(bx+bw-2,near-2.3);g.stroke();
          rect(g,x+2,far-1,2,3,iron?'#926f52':'#ad6e4c');
        }else{
          const pages=id==='desk2'||id==='consoleL'?2:1;
          for(let i=0;i<pages;i++){
            const bx=x+w*(pages===1?.28:.18+i*.32),bw=w*(pages===1?.39:.26),by=far+Math.min(planeH-3,1.2);
            shape(g,iron?'#afa78c':'#eadcaa',q=>{q.moveTo(bx,by);q.lineTo(bx+bw,by+.5);q.lineTo(bx+bw-.7,near-1);q.lineTo(bx-1,near-1.5);},iron?'#766f54':'#a09267');
            rect(g,bx+1.2,by+1.4,Math.max(1,bw-2.5),.35,'#85714d');
            if(planeH>5)rect(g,bx+1.2,by+2.5,Math.max(1,bw-3),.3,'#85714d');
          }
          rect(g,x+3,far-1.2,2,2.5,iron?'#ab6d48':'#506f61');
          // One quill and a bound book belong beside this writing surface.
          g.strokeStyle=iron?'#d5c7a0':'#f0e1b7';g.lineWidth=.65;g.beginPath();g.moveTo(x+4,far-.4);g.lineTo(x+6,far-4);g.stroke();
          if(w>=20){rect(g,x+w-6,far-.5,4,2.5,iron?'#5d6650':'#6a7c55');rect(g,x+w-6,far-.5,4,.6,top);}
        }
        if(iron)for(let i=0;i<3;i++){oval(g,x+2+i*(w-4)/2,near+1,.65,.65,'#b5a075');}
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
      domestic(g,id,x,y,w,h,o&&o.roomKind,facing);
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
  return {active,dark,drawFunctional,decorateFunctional,drawBuilding,drawFloors,drawGround,drawAtmosphere,functional,clearCache,
    dressingStats:()=>({entries:dressings.size,pixels:dressingPixels,builds:dressingBuilds,maxPixels:DRESSING_PIXELS,maxEntries:DRESSING_ENTRIES})};
})();
