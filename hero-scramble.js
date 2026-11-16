(() => {
 const overlay=document.getElementById('ov2');
 const headline=overlay?.querySelector('h2 > span[data-en]');
 if(!headline) return;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
 let words=[],timer=0,wasVisible=false,nextWord=0,queue=[],glitchTimer=0,glitchDone=false;
 let lockedY=null,bypassed=false,lastWheel=-Infinity,touchY=null,touchHandled=false;
 const visible=()=>overlay.classList.contains('visible') && document.getElementById('hero').getBoundingClientRect().bottom>innerHeight;
 const stop=()=>{
  clearInterval(timer); timer=0; queue=[];
  clearTimeout(glitchTimer);glitchTimer=0;delete headline.dataset.glitch;
  words.forEach(word=>{word.root.removeAttribute('data-scrambling');word.visual.textContent='';});
 };
 const reset=()=>{stop();glitchDone=false;nextWord=0;lockedY=null;bypassed=false;lastWheel=-Infinity;words.forEach(word=>{word.root.style.visibility=reduced.matches?'visible':'hidden';});};

 const prepare=()=>{
  reset();
  const lang=document.documentElement.lang||'en';
  const lines=(headline.getAttribute('data-'+lang)||headline.dataset.en).split(/<br\s*\/?\s*>/i);
  headline.replaceChildren();
  words=lines.map((text,index)=>{
   if(index) headline.append(document.createElement('br'));
   const root=document.createElement('span');root.className='scramble-word';root.style.visibility=reduced.matches?'visible':'hidden';
   const original=document.createElement('span');original.className='scramble-original';original.textContent=text;
   const visual=document.createElement('span');visual.className='scramble-visual';visual.setAttribute('aria-hidden','true');
   const ghostA=document.createElement('span');ghostA.className='glitch-ghost glitch-ghost-a';ghostA.textContent=text;ghostA.setAttribute('aria-hidden','true');
   const ghostB=document.createElement('span');ghostB.className='glitch-ghost glitch-ghost-b';ghostB.textContent=text;ghostB.setAttribute('aria-hidden','true');
   root.append(original,visual,ghostA,ghostB);headline.append(root);return {root,visual,text};
  });
 };
 const finishGlitch=()=>{
  if(glitchDone||reduced.matches||!visible()||document.hidden)return;
  glitchDone=true;headline.dataset.glitch='active';
  glitchTimer=setTimeout(()=>{delete headline.dataset.glitch;glitchTimer=0;},1100);
 };
 const play=index=>{
  if(reduced.matches||!visible()||document.hidden)return;
  const word=words[index];if(!word)return;
  word.root.style.visibility='visible';
  const start=performance.now();word.root.dataset.scrambling='true';
  const tick=()=>{
   const progress=Math.min(1,(performance.now()-start)/1600);
   const revealed=Math.floor(progress*word.text.length);
   word.visual.textContent=Array.from(word.text).map((char,i)=>i<revealed||/[\s.]/.test(char)?char:chars[Math.floor(Math.random()*chars.length)]).join('');
   if(progress===1){
    clearInterval(timer);timer=0;word.root.removeAttribute('data-scrambling');word.visual.textContent='';
    if(index===words.length-1)finishGlitch();
    if(queue.length)play(queue.shift());
   }
  };
  tick();timer=setInterval(tick,40);
 };
 const busy=()=>Boolean(timer||glitchTimer);
 const complete=()=>nextWord===words.length&&!busy();
 const locked=()=>!reduced.matches&&!bypassed&&lockedY!==null&&!complete();
 const advance=()=>{
  if(busy()||nextWord>=words.length||reduced.matches||!visible()||document.hidden)return;
  play(nextWord++);
 };
 const update=()=>{
  const nowVisible=visible();
  // A momentum correction may take one scroll event to restore the active slide.
  if(!nowVisible&&wasVisible&&locked())return;
  if(nowVisible&&!wasVisible&&!bypassed){
   lockedY=scrollY;lastWheel=performance.now();advance();
  }
  if(!nowVisible&&wasVisible)reset();
  wasVisible=nowVisible;
 };
 const bounds=()=>{
  const hero=document.getElementById('hero');
  const top=hero.getBoundingClientRect().top+scrollY;
  const range=Math.max(1,hero.offsetHeight-innerHeight);
  return {start:top+range*.30,end:top+range*.80};
 };
 const bypass=()=>{lockedY=null;bypassed=true;};
 const ignore=event=>Boolean(event.target.closest?.('input,textarea,select,[contenteditable="true"],.modal,#primaryLinks,#languageOptions'));
 const down=(distance,newGesture)=>{
  if(reduced.matches||bypassed||document.hidden)return false;
  if(locked()){
   if(newGesture)advance();
   return true;
  }
  if(visible()&&!complete()){
   lockedY=scrollY;
   if(newGesture)advance();
   return true;
  }
  const {start}=bounds();
  if(scrollY<start&&scrollY+distance>=start){
   lockedY=start+2;scrollTo({top:lockedY,behavior:'instant'});
   return true;
  }
  return false;
 };
 new MutationObserver(update).observe(overlay,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{prepare();wasVisible=false;update();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('wheel',event=>{
  if(event.ctrlKey||ignore(event)||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  if(event.deltaY<0){if(locked())bypass();return;}
  if(!event.deltaY)return;
  const now=performance.now(),fresh=now-lastWheel>400;lastWheel=now;
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  if(down(delta,fresh))event.preventDefault();
 },{passive:false});
 window.addEventListener('touchstart',event=>{
  if(ignore(event)||event.touches.length!==1){touchY=null;return;}
  touchY=event.touches[0].clientY;touchHandled=false;
 },{passive:true});
 window.addEventListener('touchmove',event=>{
  if(touchY===null||event.touches.length!==1)return;
  const delta=touchY-event.touches[0].clientY;
  if(delta< -18){if(locked())bypass();return;}
  if(delta<18)return;
  if(down(delta,!touchHandled)){event.preventDefault();touchHandled=true;}
 },{passive:false});
 const endTouch=()=>{touchY=null;touchHandled=false;};
 window.addEventListener('touchend',endTouch,{passive:true});
 window.addEventListener('touchcancel',endTouch,{passive:true});
 window.addEventListener('keydown',event=>{
  if(ignore(event))return;
  if(['Escape','Tab','Home','End','PageUp','ArrowUp'].includes(event.key)||(event.key===' '&&event.shiftKey)){
   if(locked())bypass();
   return;
  }
  if(!['PageDown','ArrowDown',' '].includes(event.key))return;
  const distance=event.key==='ArrowDown'?40:innerHeight*.9;
  if(down(distance,!event.repeat))event.preventDefault();
 });
 document.addEventListener('click',event=>{
  if(event.target.closest?.('a[href^="#"]'))bypass();
 });
 window.addEventListener('scroll',()=>{
  if(locked()&&scrollY>lockedY+1)scrollTo({top:lockedY,behavior:'instant'});
 },{passive:true});
 window.addEventListener('resize',()=>{
  if(!locked())return;
  const {start,end}=bounds();lockedY=Math.max(start+2,Math.min(end-2,scrollY));
  scrollTo({top:lockedY,behavior:'instant'});
 });
 reduced.addEventListener('change',()=>{reset();wasVisible=false;update();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 window.addEventListener('pagehide',reset);
 prepare();update();
})();
