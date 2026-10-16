/* Painted overseer tokens. World navigation remains the existing simulation. */
'use strict';
const HearthsteadOverseers = (() => {
  const enabled = () => typeof HearthsteadRealm !== 'undefined' && HearthsteadRealm.active();
  const named = skin => /^hs_(gandalf|elrond|sauron)$/.test(String(skin || ''));
  const matches = b => enabled() && !!b && (named(b.skin) || b.id === 'ULTRON');
  const profile = b => HearthsteadRealm.PROFILES[String(b.skin || '').replace(/^hs_/, '')] || HearthsteadRealm.profile();
  const bounds = new WeakMap();
  function crop(im) {
    if (bounds.has(im)) return bounds.get(im);
    let out = { x:0, y:0, w:im.naturalWidth, h:im.naturalHeight };
    try {
      const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
      const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
      const d=g.getImageData(0,0,cv.width,cv.height).data;
      let x1=cv.width,y1=cv.height,x2=0,y2=0;
      for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++)if(d[(y*cv.width+x)*4+3]>80){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}
      if(x2>x1&&y2>y1)out={x:x1,y:y1,w:x2-x1+1,h:y2-y1+1};
    }catch(_){}
    bounds.set(im,out);return out;
  }
  function draw(g,b,now,appearance){
    const p=profile(b),im=HearthsteadRealm.image(p.image),pose=HearthsteadPeople.pose(b,now,appearance);
    b._hearthsteadPose=pose;
    const height=(p.id==='sauron'?46:43)*(pose.seated ? .78 : 1),lift=pose.seated?Math.max(0,Number(b.seatLift)||0):0;
    const sway=pose.reduced?0:pose.walking?pose.stride*.018:Math.sin(now/1800+(b.aph||0))*.004;
    let width=height*.60;
    g.save();
    try{
      if(!b.noShadow&&!(appearance&&appearance.skipGroundShadow)){
        g.fillStyle='#11171155';g.beginPath();g.ellipse(b.px,b.py,7,2.1,0,0,Math.PI*2);g.fill();
      }
      g.translate(b.px,b.py-lift);g.rotate(sway);
      if(im){
        const c=crop(im);width=height*c.w/c.h;
        g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
        if(Math.cos(pose.angle)<-.3)g.scale(-1,1);
        // A soft cloak deformation, anchored at the feet. This is a painted
        // map token, not a claim of additional authored directional frames.
        const breath=pose.reduced?0:pose.breath*.003;
        g.scale(1+breath,1-breath*.5);
        g.drawImage(im,c.x,c.y,c.w,c.h,-width/2,-height,width,height);
      }else{
        g.fillStyle=p.id==='sauron'?'#373b3b':p.id==='elrond'?'#42736c':'#8c928a';
        g.beginPath();g.moveTo(-7,-31);g.lineTo(8,-31);g.lineTo(11,0);g.lineTo(-11,0);g.closePath();g.fill();
        g.fillStyle=p.id==='sauron'?'#d49a51':'#ddc2a0';g.beginPath();g.ellipse(0,-35,5,6,0,0,Math.PI*2);g.fill();
      }
    }finally{g.restore();}
    b._renderStandingHeight=height;b._renderCycleUnits=HearthsteadPeople.cycle;b._renderFrame=0;b._poseFade=null;
    b._poseLast={key:'hearthstead.overseer.'+p.id+'.token',x:b.px-width/2,y:b.py-lift-height,w:width,h:height,px:b.px,py:b.py,at:now};
    return {top:b.py-lift-height,w:width,h:height};
  }
  return {matches,named,profile,draw,scale:.25};
})();
