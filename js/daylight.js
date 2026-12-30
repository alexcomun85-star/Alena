(()=>{
 'use strict';
 const root=document.documentElement,hero=document.querySelector('.hero'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return;
 let pending=false;
 const draw=()=>{
  pending=false;if(reduced.matches)return;
  const y=Math.max(0,window.scrollY),extent=Math.max(1,root.scrollHeight-innerHeight);
  root.style.setProperty('--kin-read',Math.min(1,y/extent).toFixed(4));
  if(hero){const max=Math.min(y,Math.max(100,hero.offsetHeight));hero.style.setProperty('--kin-photo',Math.min(20,max*.04)+'px');hero.style.setProperty('--kin-ribbon',Math.min(60,max*.10)+'px')}
 };
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(draw)}};
 const line=document.createElement('div');line.className='daylight-readline';line.setAttribute('aria-hidden','true');document.body.append(line);
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();
 reduced.addEventListener('change',()=>{if(reduced.matches){root.style.removeProperty('--kin-read');if(hero){hero.style.removeProperty('--kin-photo');hero.style.removeProperty('--kin-ribbon')}}else schedule()});
})();
