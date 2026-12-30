(()=>{
 'use strict';
 const hub=document.querySelector('.atelier-hub'),tools=document.querySelector('#tools');
 if(!hub||!tools)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return;
 if('IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){hub.classList.add('at-visible');io.disconnect()}},{threshold:.12});io.observe(hub)
 }else hub.classList.add('at-visible');
 // Two independent, bounded interaction cues; nothing intercepts an actual control.
 if(matchMedia('(hover:hover) and (pointer:fine)').matches){
   hub.querySelectorAll('a.atelier-piece').forEach(el=>{
    el.addEventListener('pointermove',e=>{if(reduced.matches)return;const r=el.getBoundingClientRect();el.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*5).toFixed(2)+'deg');el.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*5).toFixed(2)+'deg')});
    el.addEventListener('pointerleave',()=>{el.style.removeProperty('--rx');el.style.removeProperty('--ry')});
   })
 }
 let raf=false;
 const motion=()=>{raf=false;if(reduced.matches)return;const r=tools.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;tools.style.setProperty('--at-wave',Math.max(-25,Math.min(25,r.top*.04))+'px')};
 addEventListener('scroll',()=>{if(!raf){raf=true;requestAnimationFrame(motion)}},{passive:true});
 motion();
})();
