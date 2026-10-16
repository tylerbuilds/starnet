/* Middlework cutaway construction. Geometry, door permissions and navigation are
 * supplied by the native model. This painter never edits the station document.
 * It runs at bake time, beneath furniture, people and operational overlays. */
'use strict';
const MiddleworkArchitecture = (() => {
  const active = () => typeof HearthsteadRealm !== 'undefined' && HearthsteadRealm.active();
  const dark = () => active() && HearthsteadRealm.dark();
  const textures = new Map();
  const plans = new WeakMap();
  const PI = Math.PI;
  const palettes = {
    village: { plaster:'#f0e2c5', shade:'#c7b38c', light:'#fff2d6', wood:'#65472f', woodLight:'#b48b57',
      earth:'#776247', soil:'#544934', grass:'#6e854c', grassLight:'#91a265', grassDark:'#526b3d',
      stone:'#a49678', mortar:'#756e58', recess:'#453d30', glass:'#93a89b', sill:'#c5ac7d', metal:'#736d55' },
    orthanc: { plaster:'#464e54', shade:'#293239', light:'#727b7a', wood:'#252d33', woodLight:'#566361',
      earth:'#2c3336', soil:'#172227', grass:'#303c3e', grassLight:'#43504e', grassDark:'#212e32',
      stone:'#5c6668', mortar:'#1e2a32', recess:'#142128', glass:'#be8554', sill:'#747b75', metal:'#82908a' }
  };
  const palette = () => palettes[dark() ? 'orthanc' : 'village'];
  const hash = (x,y,n=0) => {
    let v = Math.imul((x|0)^0x9e3779b9,(y|0)^0x85ebca6b)^Math.imul(n+11,0xc2b2ae35);
    v = Math.imul(v^(v>>>16),0x7feb352d); return (v^(v>>>15))>>>0;
  };
  const rect = (g,x,y,w,h,c) => { if(w>0&&h>0){g.fillStyle=c;g.fillRect(x,y,w,h);} };
  const tint=(hex,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-f)+255*f).toString(16).padStart(2,'0')).join('');
  const oval = (g,x,y,rx,ry,c) => {g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,PI*2);g.fill();};
  function roundRect(g,x,y,w,h,r,c) {
    if(w<=0||h<=0)return;
    r=Math.max(0,Math.min(r,w/2,h/2));g.fillStyle=c;g.beginPath();g.moveTo(x+r,y);
    g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);
    g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);
    g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.fill();
  }
  function oakBeam(g,x,y,w,h,vertical=false) {
    const shade=vertical?g.createLinearGradient(x,y,x+w,y):g.createLinearGradient(x,y,x,y+h);
    shade.addColorStop(0,'#bb955f');shade.addColorStop(.25,'#936b43');shade.addColorStop(1,'#65472f');
    rect(g,x,y,w,h,shade);
    // Broad, quiet grain and mortice pegs describe worked timber at normal
    // zoom. All marks remain inside the beam's existing construction envelope.
    g.strokeStyle='#4d362c59';g.lineWidth=.45;
    for(const k of [.35,.7]) {
      g.beginPath();
      if(vertical){g.moveTo(x+w*k,y+2);g.bezierCurveTo(x+w*k+.35,y+h*.3,x+w*k-.3,y+h*.7,x+w*k,y+h-2);}
      else {g.moveTo(x+2,y+h*k);g.bezierCurveTo(x+w*.3,y+h*k-.35,x+w*.7,y+h*k+.3,x+w-2,y+h*k);}
      g.stroke();
    }
    if(vertical&&h>12){oval(g,x+w/2,y+3,.55,.6,'#dcc394');oval(g,x+w/2,y+h-3,.55,.6,'#503b2c');}
  }
  function plasterFace(g,x,y,w,h,p,seed) {
    const face=g.createLinearGradient(x,y,x,y+h);
    face.addColorStop(0,p.light);face.addColorStop(.55,p.plaster);face.addColorStop(1,p.shade);
    rect(g,x,y,w,h,face);
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    // Low-frequency limewash variation belongs to this wall, not a texture
    // veil over people or an animated noise field.
    for(let i=0;i<Math.ceil(w/10);i++) {
      const n=hash(i,seed,73),cx=x+(n%Math.max(1,Math.floor(w))),cy=y+((n>>>9)%Math.max(1,Math.floor(h)));
      oval(g,cx,cy,3+(n%4),1.2+(n%3)*.3,n%2?'#fff9e617':'#9b825b0b');
    }
    g.restore();
  }
  function mossCrown(g,x,y,w,p,seed) {
    roundRect(g,x,y,w,7,3,p.grassDark);
    g.fillStyle=p.grass;g.beginPath();g.moveTo(x+1,y+6);
    for(let s=1;s<w-1;s+=4) {
      const n=hash(Math.floor(x+s),seed,91);
      g.lineTo(x+s,y+.7+(n%5)*.24);
    }
    g.lineTo(x+w-1,y+6);g.closePath();g.fill();
    for(let s=4;s<w-3;s+=8) {
      const n=hash(Math.floor(x+s),seed,53);
      oval(g,x+s,y+2.4+(n%3)*.6,3.3+(n%3)*.3,.8+(n%2)*.25,n%4?p.grassLight+'91':p.grassDark+'b0');
      if(n%5===0){rect(g,x+s-1,y+1.5,.5,1.5,p.grassDark);rect(g,x+s+.6,y+1,.5,1.7,p.grassLight);}
    }
  }
  function roundWindow(g,cx,cy,p,seed) {
    // Plaster reveal -> thick chestnut frame -> darker inner return -> glass.
    // The glass is opaque colour; its warm lower reflection adds no emitter.
    oval(g,cx+.7,cy+1.1,10,9.2,p.shade);oval(g,cx-.3,cy-.35,9.4,9,p.light);
    oval(g,cx,cy,8.7,8.35,p.wood);oval(g,cx-.25,cy-.35,7.8,7.5,'#ae8452');
    oval(g,cx+.45,cy+.5,6.8,6.5,p.recess);
    g.save();g.beginPath();g.ellipse(cx+.55,cy+.65,5.2,5.2,0,0,PI*2);g.clip();
    const glass=g.createLinearGradient(cx,cy-5,cx,cy+6);
    glass.addColorStop(0,'#a7bbb0');glass.addColorStop(.57,'#c9d0b4');glass.addColorStop(1,'#d5bb86');
    rect(g,cx-6,cy-6,13,13,glass);g.strokeStyle='#f3e8be80';g.lineWidth=.7;
    g.beginPath();g.moveTo(cx-3.5,cy-2);g.lineTo(cx-.5,cy-4);g.stroke();g.restore();
    oakBeam(g,cx-.55,cy-5.5,1.3,11.6,true);oakBeam(g,cx-5.7,cy-.3,11.6,1.15);
    for(const a of [PI*.2,PI*.8,PI*1.3,PI*1.75])oval(g,cx+Math.cos(a)*8,cy+Math.sin(a)*7.65,.45,.45,'#e0c38b');
    roundRect(g,cx-11.3,cy+7.4,22.6,3.1,1,p.sill);oakBeam(g,cx-10.7,cy+9.4,21.4,2.2);
    // The fitted window box follows the reveal, never the floor footprint.
    rect(g,cx-8,cy+10.4,16,2.1,p.wood);
    for(let k=0;k<5;k++) {
      const n=hash(k,seed,31);
      oval(g,cx-6+k*3,cy+8.6-(n%3)*.5,2.3,1.45,k%2?p.grass:p.grassLight);
    }
  }
  const roomKind = (geo,z) => geo.kindOf ? geo.kindOf(z) : 'hab';
  const at = (geo,x,y) => x<0||y<0||x>=geo.COLS||y>=geo.ROWS ? null : geo.zoneGrid[geo.idx(x,y)];
  function floorTexture(kind) {
    const iron=dark(),key=(iron?'orthanc:':'village:')+kind;
    if(textures.has(key))return textures.get(key);
    const cv=document.createElement('canvas');cv.width=144;cv.height=144;
    const g=cv.getContext('2d');g.imageSmoothingEnabled=true;
    const wooden=!iron&&['hab','quarters','storage'].includes(kind);
    // These are the actual opaque floor materials, below furniture and people.
    // Village rooms receive daylight; their surfaces should not depend on an
    // overlaid pale wash to escape the native industrial deck palette.
    const floor=iron ? ({hab:'#75807e',quarters:'#7d7970',storage:'#707c76',bridge:'#75838a',lab:'#71837e',factory:'#827a6c',corridor:'#62716d'}[kind]||'#75807e') :
      ({hab:'#d5b888',quarters:'#c9a77c',storage:'#c8b28d',bridge:'#d3c8ac',lab:'#d0d0b6',factory:'#bcb29b',corridor:'#bea77d'}[kind]||'#c8b28d');
    rect(g,0,0,144,144,floor);
    if(wooden) {
      const pitch=kind==='quarters'?18:12;
      for(let y=0;y<144;y+=pitch) {
        // Long oak boards stay quiet at overview scale. The slightly varied
        // board faces and one narrow bevel describe timber without a busy grid.
        rect(g,0,y,144,pitch,tint(floor,(hash(y,kind.length)%4)*.012));
        rect(g,0,y,144,.65,'#72563948');rect(g,0,y+1,144,.45,'#fff1ce50');
        for(let x=(y/pitch%2)*36-72;x<144;x+=72) {
          rect(g,x,y,.7,pitch,'#6d503626');
          for(let k=0;k<3;k++) {
            const yy=y+3+k*(pitch-3)/3;
            g.strokeStyle='#69462a15';g.lineWidth=.45;g.beginPath();g.moveTo(x+5,yy);
            g.bezierCurveTo(x+20,yy-1,x+38,yy+1,x+61,yy);g.stroke();
          }
          if(hash(x,y)%3===0)oval(g,x+27,y+pitch*.6,2.1,.65,'#7c593d28');
        }
      }
    } else if(kind==='corridor'&&!iron) {
      // Packed earth is continuous; the low-frequency wear follows the actual
      // route. Small irregular stones read as material, never another tile grid.
      for(let i=0;i<130;i++) {
        const n=hash(i,31),x=n%144,y=(n>>>9)%144;
        oval(g,x,y,.35+(i%3)*.3,.3+(i%2)*.2,i%3?'#76624322':'#e5c8914d');
      }
    } else {
      const pitch=kind==='bridge'?36:24;
      for(let y=0;y<144;y+=pitch)for(let x=(y/pitch%2)*pitch/2-pitch;x<144;x+=pitch) {
        roundRect(g,x+.8,y+.8,pitch-1.5,pitch-1.5,iron?1:2.3,
          tint(floor,hash(x,y)%3===0?.045:.095));
        rect(g,x+3,y+2,pitch-6,.55,iron?'#a2a58b27':'#fff0ce4a');
        if(iron&&kind==='factory')for(let k=3;k<pitch-2;k+=6)rect(g,x+k,y+pitch/2,2,.65,'#222f3037');
      }
      // Apothecary workrooms keep a quieter sage-stone treatment.
      if(!iron&&kind==='lab'){g.globalAlpha=.055;rect(g,0,0,144,144,'#7c9c79');g.globalAlpha=1;}
    }
    textures.set(key,cv);return cv;
  }
  function clipRooms(g,geo,zone) {
    g.beginPath();
    for(const r of geo.allRects)if(zone==null||r.z===zone)
      g.rect(r.x1*geo.TILE,r.y1*geo.TILE,(r.x2-r.x1+1)*geo.TILE,(r.y2-r.y1+1)*geo.TILE);
    g.clip();
  }
  function groupedEdges(edges) {
    const groups=new Map();
    for(const e of edges) {
      if(e.open)continue;
      const horizontal=e.side==='n'||e.side==='s';
      const fixed=horizontal?e.y:e.x;
      const key=[e.z,e.side,fixed,!!e.door,!!e.exterior].join('|');
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);
    }
    const runs=[];
    for(const group of groups.values()) {
      const horizontal=group[0].side==='n'||group[0].side==='s',pos=e=>horizontal?e.x:e.y;
      group.sort((a,b)=>pos(a)-pos(b));
      for(let i=0;i<group.length;) {
        const first=group[i],start=pos(first);let end=start;
        while(++i<group.length&&pos(group[i])===end+1)end=pos(group[i]);
        runs.push({...first,start,end,horizontal});
      }
    }
    return runs.sort((a,b)=>a.y-b.y||a.x-b.x);
  }
  function planFor(geo,edges) {
    let plan=plans.get(geo);
    if(plan&&plan.edgeSource===edges)return plan;
    const runs=groupedEdges(edges),entrances=runs.filter(r=>r.door&&r.room);
    plan={edgeSource:edges,runs,entrances};plans.set(geo,plan);return plan;
  }
  function villageBanks(g,geo,runs,p,up) {
    const T=geo.TILE;
    // A narrow, irregular foundation transition, drawn once in the base bake.
    // The void clip excludes shared walls, passages, open door approaches and
    // concave floor corners, even where two different exterior runs overlap.
    g.save();g.beginPath();
    for(let y=0;y<geo.ROWS;y++)for(let x=0;x<geo.COLS;x++)if(at(geo,x,y)==null)g.rect(x*T,y*T,T,T);
    g.clip();
    for(const r of runs) {
      if(!r.exterior||r.door)continue;
      const cor=geo.isCorridor(r.z),out=r.side==='n'||r.side==='w'?-1:1;
      const start=r.start*T-2,length=(r.end-r.start+1)*T+4,depth=cor?4.5:10.5;
      const boundary=(r.horizontal?r.y:r.x)+(r.side==='s'||r.side==='e'?1:0);
      const near=boundary*T+(r.side==='n'&&!cor?-up-3:r.side==='s'&&!cor?7:out*(cor?0:3));
      const point=(s,d)=>r.horizontal?[start+s,near+out*d]:[near+out*d,start+s];
      const edge=[];
      for(let s=0;s<length;s+=7)edge.push([s,depth+((hash(Math.floor(start+s),r.x+r.y,7)%7)-3)*.42]);
      edge.push([length,depth]);
      const ribbon=(spread,fill)=>{
        g.fillStyle=fill;g.beginPath();g.moveTo(...point(0,0));g.lineTo(...point(length,0));
        for(let i=edge.length-1;i>=0;i--)g.lineTo(...point(edge[i][0],edge[i][1]*spread/depth));
        g.closePath();g.fill();
      };
      const a=point(0,0),b=point(0,depth+1.5),soil=g.createLinearGradient(...a,...b);
      soil.addColorStop(0,'#80694ed9');soil.addColorStop(.4,'#9a8662b0');soil.addColorStop(1,'#88905e00');
      ribbon(depth,soil);
      // Small, disconnected turf tips soften the outer soil line rather than
      // outlining the entire complex in a uniform bright green band.
      for(let s=5;s<length-3;s+=11) {
        const n=hash(Math.floor(start+s),r.x+r.y,19),d=(r.side==='s'&&!cor?5.5:2.8)+(n%3)*.6;
        const [x,y]=point(s+(n%7)-3,d);
        if(n%5===0) {
          oval(g,x,y,cor?1.5:2.3,cor?.7:1.1,(n%3?p.grass:p.grassDark)+'b0');
          if(!cor)oval(g,x-1.5,y-.4,1.7,.7,p.grassDark+'a0');
        }
        // A few low stones sit against foundations, lit from the same upper
        // left as timber and plaster. These are pixels, never saved props.
        if(!cor&&n%29===0) {
          const [sx,sy]=point(s,3.5);
          oval(g,sx+.6,sy+.8,2.1,1.3,'#413b305c');oval(g,sx,sy,1.9,1.1,'#a89b7b');
          oval(g,sx-.5,sy-.35,1,.45,'#c5bba0');
        }
      }
      // The darkest part touches the building. Its short falloff creates
      // contact without a detached halo or a long shadow across a route.
      const shadowDepth=cor?3:6.5,c=point(0,shadowDepth),shadow=g.createLinearGradient(...a,...c);
      shadow.addColorStop(0,r.side==='s'||r.side==='e'?'#302b2457':'#302b2438');
      shadow.addColorStop(.45,'#302b2420');shadow.addColorStop(1,'#302b2400');
      ribbon(shadowDepth,shadow);
    }
    g.restore();
  }
  function earthBanks(g,geo,runs,p,up) {
    const T=geo.TILE;
    if(!dark()){villageBanks(g,geo,runs,p,up);return;}
    // The darker realm keeps its existing ordered masonry and iron footings.
    g.save();g.beginPath();
    for(let y=0;y<geo.ROWS;y++)for(let x=0;x<geo.COLS;x++)if(at(geo,x,y)==null)g.rect(x*T,y*T,T,T);
    g.clip();
    for(const r of runs) {
      if(!r.exterior||r.door)continue;
      const cor=geo.isCorridor(r.z);
      if(r.horizontal) {
        const x=r.start*T,y=(r.y+(r.side==='s'?1:0))*T,w=(r.end-r.start+1)*T;
        const yy=r.side==='n'?y-(cor?0:up)-5:y;
        rect(g,x-4,yy,w+8,cor?5:11,p.earth);rect(g,x-3,yy+1,w+6,2,p.woodLight);
        for(let xx=x+5;xx<x+w;xx+=T*4){rect(g,xx,yy-3,7,cor?8:16,p.wood);rect(g,xx+1,yy-2,2,cor?7:14,p.metal);}
      } else {
        const x=(r.x+(r.side==='e'?1:0))*T,y=r.start*T,h=(r.end-r.start+1)*T,out=r.side==='e'?1:-1;
        rect(g,x+(out<0?-10:0),y-2,10,h+4,p.earth);
        for(let yy=y+8;yy<y+h;yy+=T*3){rect(g,x+(out<0?-14:0),yy,14,7,p.wood);rect(g,x+(out<0?-12:1),yy+1,11,1,p.metal);}
      }
    }
    g.restore();
  }
  function paintFloors(g,geo,p) {
    const T=geo.TILE;
    for(const z of Object.keys(geo.zones)) {
      g.save();clipRooms(g,geo,z);g.globalAlpha=1;
      g.fillStyle=g.createPattern(floorTexture(roomKind(geo,z)),'repeat');
      const r=geo.zones[z];g.fillRect(r.x1*T,r.y1*T,(r.x2-r.x1+1)*T,(r.y2-r.y1+1)*T);
      if(geo.isCorridor(z)) {
        // Worn centre and planted verges stay inside the real route footprint.
        for(const q of geo.allRects.filter(q=>q.z===z)) {
          const x=q.x1*T,y=q.y1*T,w=(q.x2-q.x1+1)*T,h=(q.y2-q.y1+1)*T,vertical=h>w;
          if(!dark()) {
            const cross=vertical?w:h,grad=vertical?g.createLinearGradient(x,y,x+w,y):g.createLinearGradient(x,y,x,y+h);
            grad.addColorStop(0,'#617747');grad.addColorStop(.16,'#8a8e57');grad.addColorStop(.32,'#b9a171');
            grad.addColorStop(.5,'#d3b98a');grad.addColorStop(.68,'#b9a171');grad.addColorStop(.84,'#8a8e57');grad.addColorStop(1,'#617747');
            g.fillStyle=grad;g.fillRect(x,y,w,h);
            for(let i=0;i<Math.floor((vertical?h:w)/9);i++) {
              const n=hash(i,q.x1+q.y1),s=(i+.5)*9;
              const xx=vertical?x+cross*(.34+(n%5)*.06):x+s,yy=vertical?y+s:y+cross*(.34+(n%5)*.06);
              oval(g,xx,yy,vertical?3:4,vertical?2:1.8,'#ecd9ad28');
            }
          } else {
            rect(g,x+(vertical?3:0),y+(vertical?0:3),vertical?1:w,vertical?h:1,p.metal+'88');
            rect(g,x+(vertical?w-4:0),y+(vertical?0:h-4),vertical?1:w,vertical?h:1,p.mortar);
          }
        }
      }
      g.restore();
    }
  }
  function floorContact(g,geo,runs) {
    if(dark())return;
    const T=geo.TILE;
    // Local wall contact belongs under the furniture, not in a veil above the
    // scene. This subtle six-pixel falloff leaves the room centre clear.
    g.save();clipRooms(g,geo);g.globalAlpha=1;
    for(const r of runs) {
      if(r.door||geo.isCorridor(r.z))continue;
      const start=r.start*T,length=(r.end-r.start+1)*T;
      let x,y,w,h,a,b;
      if(r.horizontal) {
        const edge=(r.y+(r.side==='s'?1:0))*T;
        x=start;w=length;h=6;y=r.side==='n'?edge+8:edge-10;
        a=[x,r.side==='n'?y:y+h];b=[x,r.side==='n'?y+h:y];
      } else {
        const edge=(r.x+(r.side==='e'?1:0))*T;
        y=start;h=length;w=6;x=r.side==='w'?edge+4:edge-10;
        a=[r.side==='w'?x:x+w,y];b=[r.side==='w'?x+w:x,y];
      }
      const shade=g.createLinearGradient(...a,...b);
      shade.addColorStop(0,r.side==='n'?'#51463125':'#51463116');shade.addColorStop(1,'#51463100');
      rect(g,x,y,w,h,shade);
    }
    g.restore();
  }
  function northWall(g,geo,r,p,up,records) {
    const T=geo.TILE,x=r.start*T,w=(r.end-r.start+1)*T,y=r.y*T,cor=geo.isCorridor(r.z);
    if(cor) {
      if(!dark()){rect(g,x,y-2,w,3,p.grassDark);rect(g,x,y-2,w,1,p.grassLight);}
      else {rect(g,x,y-8,w,10,p.shade);rect(g,x,y-9,w,2,p.metal);}
      return;
    }
    const rise=r.exterior?up:Math.min(8,up),top=y-rise,foot=y+8;
    roundRect(g,x-1,top-3,w+2,foot-top+3,3,p.plaster);
    if(!dark())plasterFace(g,x,top+2,w,foot-top-2,p,r.x+r.y);
    else {
      const face=g.createLinearGradient(x,top,x,foot);face.addColorStop(0,p.light);face.addColorStop(.6,p.plaster);face.addColorStop(1,p.shade);
      rect(g,x,top+2,w,foot-top-2,face);
    }
    if(dark()) {
      g.save();g.beginPath();g.rect(x,top+2,w,foot-top-2);g.clip();
      for(let yy=top+4;yy<foot;yy+=9)for(let xx=x+((yy-top)%18?0:12)-24;xx<x+w;xx+=24) {
        g.strokeStyle=p.mortar+'b0';g.lineWidth=.7;g.strokeRect(xx,yy,24,9);
      }
      g.restore();
    }
    rect(g,x,foot-7,w,7,p.wood);rect(g,x,foot-8,w,1.2,p.woodLight);
    if(!dark()) {
      oakBeam(g,x,foot-7,w,7);oakBeam(g,x,top+.6,w,3.4);
      // Low fitted chestnut panelling gives the wall a domestic scale. It
      // stays entirely on the wall face, clear of every route and prop anchor.
      if(rise>20) {
        rect(g,x,foot-13,w,5,'#a9825136');oakBeam(g,x,foot-14,w,1.5);
        for(let xx=x+T*2;xx<x+w-1;xx+=T*2)rect(g,xx,foot-12.5,.8,5.5,'#84613f75');
      }
    }
    for(let xx=x+2;xx<x+w;xx+=T*4) {
      if(dark()){rect(g,xx,top+1,3.5,foot-top-1,p.wood);rect(g,xx+.5,top+2,.7,foot-top-3,p.woodLight);}
      else {
        oakBeam(g,xx,top+1,3.5,foot-top-1,true);
        rect(g,xx-.5,top+4,4.5,1.1,p.wood);rect(g,xx-.5,foot-8,4.5,1,p.woodLight);
      }
      if(dark())for(let yy=top+5;yy<foot-3;yy+=9)oval(g,xx+1.6,yy,.65,.65,p.metal);
    }
    // A thick, continuous cutaway surface replaces the metallic station crown.
    if(dark()){roundRect(g,x-2,top-6,w+4,7,3,p.metal);rect(g,x,top-5,w,2,p.light);}
    else mossCrown(g,x-2,top-6,w+4,p,r.y);
    rect(g,x,top,w,1.8,p.wood);
    records.crowns.push([x-2,top-6,w+4,7]);
    rect(g,x,foot,w,2,dark()?'#17202444':'#58462e3d');
    // Windows are recessed in solid wall runs only, with an opaque reveal and
    // crossbars; unlike a bright disc they have a visibly substantial surround.
    if(r.exterior&&w>=T*5&&rise>=22) {
      const count=w>=T*11?2:1;
      for(let i=0;i<count;i++) {
        const cx=x+w*(i+1)/(count+1),cy=top+rise*(w<T*11?.66:.49);
        if(dark()) {
          rect(g,cx-5,cy-9,10,20,p.wood);rect(g,cx-3.6,cy-7.6,7.2,16.2,p.recess);
          rect(g,cx-2,cy-5.8,4,11.3,p.glass);rect(g,cx-.45,cy-6.2,.9,12.5,p.metal);
          for(const dy of [-3,1.5,5])rect(g,cx-3,cy+dy,6,.9,p.wood);
          rect(g,cx-6,cy+9,12,2,p.metal);rect(g,cx-5,cy-10,10,1.2,p.metal);
        } else roundWindow(g,cx,cy,p,r.x+r.y+i);
      }
    }
    const kind=roomKind(geo,r.z);
    if(r.exterior&&['hab','quarters'].includes(kind)&&w>=T*11&&!geo.props.some(q=>q.t==='hs_hearth'&&at(geo,q.x,q.y)===r.z)) {
      const cx=x+w/2,hw=22;
      const crowded=geo.props.some(q=>q.x*T<cx+hw/2&&(q.x+(q.w||1))*T>cx-hw/2&&q.y*T<y+T&&(q.y+(q.h||1))*T>y);
      if(!crowded) {
        // Recessed into the already solid north wall/clearance envelope. It has
        // no floor footprint, tool grant or use target; this is construction.
        if(!dark()) {
          g.save();g.beginPath();g.rect(cx-25,Math.max(top+4,foot-29),50,Math.min(29,foot-top-4));g.clip();
          const warmth=g.createRadialGradient(cx,foot-8,2,cx,foot-8,29);
          warmth.addColorStop(0,'#eeb26725');warmth.addColorStop(1,'#eeb26700');
          rect(g,cx-29,foot-37,58,40,warmth);g.restore();
        }
        rect(g,cx-hw/2,foot-22,hw,21,p.stone);rect(g,cx-hw/2-2,foot-23,hw+4,3,p.sill);
        roundRect(g,cx-7,foot-15,14,14,5,p.recess);rect(g,cx-7,foot-7,14,7,p.recess);
        rect(g,cx-hw/2-2,foot-1,hw+4,2,p.wood);
        for(let i=0;i<5;i++){oval(g,cx-4+i*2,foot-3,1.4,2+i%2, dark()?'#b87341':'#ce974f');oval(g,cx-4+i*2,foot-2.8,.65,1.3,'#efcb82');}
        for(let yy=foot-20;yy<foot-3;yy+=6){rect(g,cx-hw/2,yy,4,.6,p.mortar);rect(g,cx+hw/2-4,yy,4,.6,p.mortar);}
        if(!dark()) {
          oakBeam(g,cx-hw/2-3,foot-24,hw+6,3);rect(g,cx-hw/2-1,foot-20,1.5,18,'#d9c7a1');
          rect(g,cx+hw/2-2,foot-20,1.4,18,'#8f7c5f');rect(g,cx-6,foot-2,12,1.2,'#63442c');
          oval(g,cx-2.5,foot-1.3,3,.6,'#3a3027');oval(g,cx+2.6,foot-1,2.8,.7,'#79532d');
        }
      }
    }
    if(r.exterior&&w>=T*6&&!records.signs.has(r.z)) {
      const label={hab:'THE STUDY',quarters:'THE GREEN KETTLE',bridge:'COUNCIL HALL',lab:'HERB & HEARTH',factory:'THE FORGE',storage:'THE PANTRY'}[roomKind(geo,r.z)];
      if(label) {
        const sx=x+w/2,small=w<T*11,sy=top+(small?2:4),sh=small?6:9;
        roundRect(g,sx-20,sy,40,sh,small?1:2,p.wood);g.fillStyle=dark()?'#d8c7a5':'#f0dfad';
        g.textAlign='center';g.textBaseline='middle';g.font=(small?'3.6':'4.1')+'px Georgia,serif';
        g.fillText(dark()?({hab:'COMMAND',quarters:'MESS HALL',bridge:'WAR COUNCIL',lab:'ALCHEMY',factory:'FOUNDRY',storage:'STORES'}[roomKind(geo,r.z)]):label,sx,sy+sh/2,37);
        records.signs.add(r.z);
      }
    }
  }
  function cutawayWall(g,geo,r,p,records) {
    const T=geo.TILE,cor=geo.isCorridor(r.z),thick=cor?2:4;
    if(r.horizontal) {
      const x=r.start*T,y=(r.y+1)*T,w=(r.end-r.start+1)*T;
      if(cor&&!dark())return;
      roundRect(g,x-1,y-thick,w+2,thick+6,2,p.shade);
      rect(g,x,y-thick,w,thick,dark()?p.metal:p.plaster);
      rect(g,x,y+1,w,1,p.wood);records.crowns.push([x,y-thick,w,thick]);
      if(!dark()) {
        // A substantial lime-plaster cut surface over an oak rail. Its depth
        // comes from bevels within the old silhouette, never a taller barrier.
        rect(g,x+1,y-thick+.6,w-2,1.1,p.light);oakBeam(g,x,y+1,w,2.7);
        rect(g,x+1,y+4,w-2,1.2,p.plaster);
        for(let xx=x+T*2;xx<x+w-T;xx+=T*4) {
          oakBeam(g,xx-1.5,y-thick,3,thick+5,true);oval(g,xx,y+1.5,.5,.55,'#dec28d');
        }
      }
      if(r.exterior&&!cor) {
        // The lower cutaway reads as plaster set into earth, never a deep hull.
        rect(g,x+1,y+6,w-2,5,p.earth);rect(g,x+2,y+6,w-4,1,p.sill);
      }
    } else {
      const x=(r.x+(r.side==='e'?1:0))*T,y=r.start*T,h=(r.end-r.start+1)*T;
      if(cor&&!dark()){rect(g,x-1,y,2,h,p.grassDark);return;}
      const side=r.side==='w'?-1:1;
      roundRect(g,x-thick,y-2,thick*2,h+4,2,p.shade);
      rect(g,x-thick+1,y,thick*2-2,h,dark()?p.metal:p.plaster);
      rect(g,x+side*(thick-1),y,1,h,dark()?p.light:p.woodLight);
      if(!dark()) {
        rect(g,x-thick+1,y,1.1,h,p.light);
        oakBeam(g,x+side*(thick-1)-(side<0?0:1),y,1.8,h,true);
      }
      if(!cor)for(let yy=y+T*2;yy<y+h;yy+=T*4) {
        if(dark())rect(g,x-thick,yy,thick*2,3,p.wood);
        else {oakBeam(g,x-thick,yy,thick*2,3.5);oval(g,x,yy+1.4,.55,.6,'#d9b97e');}
      }
      records.crowns.push([x-thick,y,thick*2,h]);
    }
  }
  function archShape(g,x0,x1,top,foot,rim,color) {
    const cx=(x0+x1)/2,rx=(x1-x0)/2,ry=Math.min(rx*.85,(foot-top)*.7),spring=top+ry;
    if(dark()) {
      g.fillStyle=color;g.beginPath();g.moveTo(x0-rim,foot);g.lineTo(x0-rim,spring);
      g.lineTo(cx,top-rim);g.lineTo(x1+rim,spring);g.lineTo(x1+rim,foot);
      g.lineTo(x1,foot);g.lineTo(x1,spring+1);g.lineTo(cx,top+2);g.lineTo(x0,spring+1);g.lineTo(x0,foot);g.closePath();g.fill();
      return {cx,rx,ry,spring};
    }
    g.fillStyle=color;g.beginPath();g.moveTo(x0-rim,foot);g.lineTo(x0-rim,spring);
    g.ellipse(cx,spring,rx+rim,ry+rim,0,PI,PI*2);g.lineTo(x1+rim,foot);
    g.lineTo(x1,foot);g.lineTo(x1,spring);g.ellipse(cx,spring,rx,ry,0,0,-PI,true);
    g.lineTo(x0,foot);g.closePath();g.fill();
    return {cx,rx,ry,spring};
  }
  function builtArch(g,x0,x1,top,foot,rim,p) {
    if(dark()) {
      archShape(g,x0,x1,top+1,foot,rim+1,p.recess);
      archShape(g,x0,x1,top,foot,rim,p.metal);
      return archShape(g,x0,x1,top+1,foot-1,Math.max(.6,rim*.35),p.light);
    }
    archShape(g,x0,x1,top+1,foot,rim+1,p.shade);
    archShape(g,x0,x1,top,foot,rim,p.wood);
    const a=archShape(g,x0,x1,top+1,foot-1,Math.max(.6,rim*.35),'#c29b64');
    // Carved joints follow the arch itself. No filled door or false path is
    // painted into the open throat; the depth sprite uses this exact painter.
    g.strokeStyle='#d6b77b';g.lineWidth=.55;
    const rx=(x1-x0)/2,ry=Math.min(rx*.85,(foot-top)*.7),cy=top+ry;
    for(let k=1;k<8;k++) {
      const angle=PI+k*PI/8;
      g.beginPath();g.moveTo(a.cx+Math.cos(angle)*(rx+.4),cy+Math.sin(angle)*(ry+.4));
      g.lineTo(a.cx+Math.cos(angle)*(rx+rim*.78),cy+Math.sin(angle)*(ry+rim*.78));g.stroke();
    }
    rect(g,x0-rim*.55,cy+2,.7,Math.max(0,foot-cy-3),'#ad8453');
    rect(g,x1+rim*.42,cy+2,.6,Math.max(0,foot-cy-3),'#a27a49');
    return a;
  }
  function curvedCorners(g,geo,p,up,records) {
    const T=geo.TILE;
    for(const [tx,ty,kind]of geo.chamfers||[]) {
      const z=at(geo,tx,ty);if(z==null||geo.isCorridor(z))continue;
      const x=tx*T,y=ty*T,left=kind.endsWith('l'),north=kind.startsWith('t');
      g.save();g.translate(left?x:x+T,y);g.scale(left?1:-1,1);
      if(dark()) {
        if(north) {
          g.fillStyle=p.plaster;g.beginPath();g.moveTo(T,-up-3);g.lineTo(2,-up-3);g.lineTo(-4,-up+4);g.lineTo(-4,T);g.lineTo(4,T);g.lineTo(4,8);g.lineTo(T,8);g.closePath();g.fill();
          rect(g,-4,-up+1,6,up+T-1,p.wood);rect(g,-3,-up+2,1.5,up+T-2,p.metal);
          rect(g,1,-up-6,T-1,6,p.metal);records.faces.push([x-4,y-up,T+8,up+T]);
        } else {
          g.fillStyle=p.shade;g.beginPath();g.moveTo(-4,0);g.lineTo(-4,T+1);g.lineTo(1,T+6);g.lineTo(T,T+6);g.lineTo(T,T-4);g.lineTo(4,T-4);g.lineTo(4,0);g.closePath();g.fill();
          rect(g,-3,0,6,T+1,p.metal);rect(g,0,T-3,T,6,p.metal);
        }
        g.restore();continue;
      }
      if(north) {
        // The turn occupies only the native blocked corner tile and exposed
        // void. Its inner edge joins the existing wall-clearance envelope.
        g.strokeStyle=p.earth;g.lineWidth=15;g.beginPath();g.moveTo(T,-up-4);g.bezierCurveTo(-6,-up-4,-6,1,-5,T);g.stroke();
        g.strokeStyle=p.grass;g.lineWidth=10;g.stroke();
        const lime=g.createLinearGradient(0,-up,0,T);lime.addColorStop(0,p.light);lime.addColorStop(.6,p.plaster);lime.addColorStop(1,p.shade);
        g.fillStyle=lime;g.beginPath();g.moveTo(T,-up-3);
        g.bezierCurveTo(-4,-up-3,-4,1,-4,T);g.lineTo(4,T);
        g.bezierCurveTo(4,6,7,8,T,8);g.closePath();g.fill();
        g.strokeStyle=p.wood;g.lineWidth=3;g.beginPath();g.moveTo(T,-up+.5);
        g.bezierCurveTo(-1,-up+.5,0,3,0,T);g.stroke();
        g.strokeStyle=dark()?p.metal:p.grass;g.lineWidth=5;g.beginPath();g.moveTo(T,-up-4);
        g.bezierCurveTo(-6,-up-4,-6,1,-5,T);g.stroke();
        for(const t of [.18,.4,.63,.85]) {
          const q=1-t,cx=q*q*q*T+3*q*q*t*(-6)+3*q*t*t*(-6)+t*t*t*(-5);
          const cy=q*q*q*(-up-4)+3*q*q*t*(-up-4)+3*q*t*t+t*t*t*T;
          oval(g,cx,cy,2.4,1.4,hash(tx,ty,Math.round(t*100))%2?p.grassLight:p.grassDark);
        }
        g.strokeStyle=p.light;g.lineWidth=1.1;g.beginPath();g.moveTo(T,7.2);
        g.bezierCurveTo(7,7.2,4.8,6,4.8,T);g.stroke();
        records.crowns.push([x-5,y-up-6,T+10,7]);
        records.faces.push([x-4,y-up,T+8,up+T]);
      } else {
        g.fillStyle=p.shade;g.beginPath();g.moveTo(-4,0);g.quadraticCurveTo(-4,T+6,T,T+6);
        g.lineTo(T,T-4);g.quadraticCurveTo(4,T-4,4,0);g.closePath();g.fill();
        g.strokeStyle=dark()?p.metal:p.plaster;g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(0,T,T,T);g.stroke();
        g.strokeStyle=p.woodLight;g.lineWidth=1;g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(1,T-1,T,T-1);g.stroke();
        g.strokeStyle=p.wood;g.lineWidth=1.3;g.beginPath();g.moveTo(-2,0);g.quadraticCurveTo(-2,T+2,T,T+2);g.stroke();
      }
      g.restore();
    }
  }
  function doorway(g,geo,r,p,up,records) {
    const T=geo.TILE,iron=dark();
    if(r.horizontal) {
      const x0=r.start*T,x1=(r.end+1)*T,y=(r.y+(r.side==='s'?1:0))*T;
      const n=r.side==='n',height=n?up:10,rim=Math.min(4.2,(x1-x0)/9),foot=y+(n?8:2),top=y-height;
      // Draw an open arch, never a round painted door across a real passage.
      // The return width stays within the model's existing mouth clearance.
      builtArch(g,x0+1,x1-1,top,foot,rim,p);
      rect(g,x0,y-1,x1-x0,3,iron?'#99917a':'#d0b787');rect(g,x0+1,y+.4,x1-x0-2,.7,p.light);
      if(!iron) {
        for(let xx=x0+4;xx<x1-3;xx+=7)rect(g,xx,y+.1,.5,1.4,'#8e71434d');
        rect(g,x0+2,y+1.6,x1-x0-4,.6,'#8f724c70');
      }
      if(n) {
        // The whole ring sprite is depth-sorted. Capture only its painted ring,
        // excluding the floor through its centre, to avoid hiding passing feet.
        const bounds={x:Math.floor(x0-rim-2),y:Math.floor(top-rim-1),w:Math.ceil(x1-x0+rim*2+4),h:Math.ceil(foot-top+rim+2)};
        const cv=document.createElement('canvas');cv.width=bounds.w;cv.height=bounds.h;
        const c=cv.getContext('2d');c.translate(-bounds.x,-bounds.y);
        builtArch(c,x0+1,x1-1,top,foot,rim,p);
        records.occluders.push({...bounds,sortY:foot+.5,image:cv});
      }
      records.openings.push({z:r.z,side:r.side,x0,x1,y,top,foot,clearX0:x0+rim+2,clearX1:x1-rim-2});
      if(!iron&&n&&x1-x0>=30) {
        for(const [xx,sign]of [[x0-rim-2,-1],[x1+rim+2,1]]) {
          rect(g,xx-1,foot-8,2,7,p.wood);oval(g,xx,foot-8,3.5,2.8,p.grass);
          oval(g,xx+sign,foot-9,2,1.7,p.grassLight);
        }
      }
    } else {
      const x=(r.x+(r.side==='e'?1:0))*T,y0=r.start*T,y1=(r.end+1)*T;
      // Side-facing thresholds use the same recessed construction projected in
      // plan. Their clear centre is the real native doorway, not a new shortcut.
      const rim=3;roundRect(g,x-5,y0-rim,10,y1-y0+rim*2,5,p.wood);
      rect(g,x-6,y0+2,12,y1-y0-4,iron?'#8e8e76':'#cfb482');
      rect(g,x-5,y0+3,10,y1-y0-6,iron?'#727969':'#b39c72');
      rect(g,x-6,y0-1,12,3,iron?p.metal:p.woodLight);rect(g,x-6,y1-2,12,3,iron?p.metal:p.woodLight);
      records.openings.push({z:r.z,side:r.side,x,y0,y1});
    }
  }
  function paint(g,geo,options={}) {
    if(!active()||!geo||!geo.zoneGrid||!Array.isArray(options.edges))return null;
    const p=palette(),plan=planFor(geo,options.edges),up=Math.max(4,Number(options.wallUp)||30);
    const records={crowns:[],faces:[],occluders:[],openings:[],lamps:[],signs:new Set()};
    g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;
    earthBanks(g,geo,plan.runs,p,up);paintFloors(g,geo,p);floorContact(g,geo,plan.runs);
    // North-facing elevations first, low cutaway sections second. Both are
    // beneath entities; only the existing doorway-depth slot receives a ring.
    for(const r of plan.runs)if(!r.door&&r.side==='n')northWall(g,geo,r,p,up,records);
    for(const r of plan.runs)if(!r.door&&r.side!=='n')cutawayWall(g,geo,r,p,records);
    curvedCorners(g,geo,p,up,records);
    for(const r of plan.entrances)doorway(g,geo,r,p,up,records);
    for(const q of geo.allRects) {
      const x=q.x1*geo.TILE,y=q.y1*geo.TILE,w=(q.x2-q.x1+1)*geo.TILE,h=(q.y2-q.y1+1)*geo.TILE;
      const nx=Math.max(1,Math.ceil(w/96)),ny=Math.max(1,Math.ceil(h/96)),cor=geo.isCorridor(q.z);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)records.lamps.push({x:x+w*(i+.5)/nx,y:y+h*(j+.5)/ny,r:Math.max(w/nx,h/ny)*.9,
        rgb:dark()?'226,175,115':cor?'237,226,190':'255,229,181',gain:cor?.52:.72});
    }
    g.restore();return records;
  }
  return {active,dark,paint,floorTexture,groupedEdges};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MiddleworkArchitecture;
