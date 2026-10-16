/* Original, quiet procedural ambience. Starts only from the sound button. */
'use strict';
const HearthsteadAmbience = (() => {
  let context=null, bus=null, enabled=false, timer=0, sources=[], generation=0;
  const status=()=>({enabled,state:context?context.state:'off'});
  const announce=()=>document.dispatchEvent(new Event('hearthstead:sound'));
  function clear(){
    clearTimeout(timer);timer=0;
    for(const n of sources){try{n.stop();}catch(_){}try{n.disconnect();}catch(_){}}
    sources=[];if(bus){bus.disconnect();bus=null;}
  }
  function note(frequency,when,duration,level,fall=1){
    const osc=context.createOscillator(),gain=context.createGain();osc.type='sine';
    osc.frequency.setValueAtTime(frequency,when);osc.frequency.exponentialRampToValueAtTime(frequency*fall,when+duration);
    gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(level,when+.02);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(gain).connect(bus);osc.start(when);osc.stop(when+duration+.02);
    osc.onended=()=>{osc.disconnect();gain.disconnect();sources=sources.filter(s=>s!==osc);};sources.push(osc);
  }
  function accent(){
    if(!enabled||!context||context.state!=='running')return;
    const t=context.currentTime;
    if(HearthsteadRealm.dark()){
      note(112,t,.65,.13,.45);note(310,t+.035,.38,.025,.72);
    }else{
      note(1750,t,.18,.025,1.28);note(2300,t+.23,.16,.018,.83);note(1850,t+.48,.23,.022,1.2);
    }
    timer=setTimeout(accent,6500+Math.random()*6000);
  }
  function build(){
    clear();if(!enabled||!context)return;
    const dark=HearthsteadRealm.dark();bus=context.createGain();bus.gain.value=HearthsteadRealm.current().volume;bus.connect(context.destination);
    const length=context.sampleRate*4,buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);let smooth=0;
    for(let i=0;i<length;i++){smooth=(smooth+(Math.random()*2-1)*.025)/1.025;data[i]=smooth;}
    const noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    noise.buffer=buffer;noise.loop=true;filter.type=dark?'lowpass':'bandpass';filter.frequency.value=dark?240:640;filter.Q.value=.4;gain.gain.value=dark?.8:.3;
    noise.connect(filter).connect(gain).connect(bus);noise.start();sources.push(noise);accent();
  }
  async function toggle(){
    const token=++generation;
    if(enabled){enabled=false;clear();if(context&&context.state==='running')await context.suspend();announce();return false;}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('Ambient sound is unavailable in this browser.');
    if(!context)context=new Audio();await context.resume();if(token!==generation)return enabled;
    enabled=true;build();announce();return true;
  }
  document.addEventListener('hearthstead:realm',e=>{
    if(!enabled)return;
    if(e.detail.reason==='mode'||e.detail.reason==='comparison'){
      if(HearthsteadRealm.active())build();else clear();
    }else if(bus)bus.gain.setTargetAtTime(HearthsteadRealm.current().volume,context.currentTime,.1);
  });
  document.addEventListener('visibilitychange',async()=>{
    if(!enabled||!context)return;
    if(document.hidden){clearTimeout(timer);await context.suspend();}
    else{await context.resume();if(enabled)build();}
  });
  return {toggle,status};
})();
