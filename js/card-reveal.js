/* Shared reversible scrolling for all screens. Never hide content, never animate inputs on focus. */
(()=>{
 'use strict';
 const main=document.querySelector('main');
 if(!main||!('IntersectionObserver' in window))return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const selector=[
  'h1','h2','h3','article','figure','form','fieldset','details','.test','.tool','.step','.cat',
  '.demo-card','.stats','.limits','.creds','.toc','.cta','.inv','.study','.quiz','.task-nav>a',
  '.hub-card','.hand','.myth','.eat-teaser','.portrait','.row-btns','.plan','.slot','.acc',
  '.sci-link','.atelier-piece','.gym-card','.recipe-card','.rc','.task-card','.starter',
  '.nutrition-context','.request-preview','.result','.invite-copy','.notice','.report',
  '[data-motion="on"]','#work>.eyebrow','#work>p','#work>section','#work>.card'
 ].join(',');
 const exclude='.hero,.page-hero,.mnav,.dock,.vr-modal,.how-dlg,.afit-window,.at-section-art,.at-category-art,.at-object,canvas,svg,[aria-hidden="true"],[data-motion="off"],[hidden]';
 const all=new Set(),near=new Set();let frame=0,ready=false;
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.isIntersecting)near.add(e.target);else near.delete(e.target);
  }
  schedule();
 },{rootMargin:'130px 0px 130px 0px',threshold:0});
 function collect(){
  for(const el of main.querySelectorAll(selector)){
   if(all.has(el)||el.closest(exclude))continue;
   // One moving group per card, but large article wrappers should not suppress smaller independent cards.
   const parent=el.parentElement?.closest(selector);
   if(parent&&main.contains(parent)&&!parent.closest(exclude)&&parent.matches('article,figure,form,fieldset,details,.test,.tool,.cat,.creds,.eat-teaser,.atelier-piece,.task-card,.gym-card,.recipe-card,.rc,.invite-copy,.plan,.hub-card,.study,.inv,.acc,.result'))continue;
   if(el.matches('article,form,.test')&&el.querySelector(':scope > .tool,:scope > article,:scope > fieldset,:scope > .task-card')&&el.getBoundingClientRect().height>innerHeight*1.25)continue;
   all.add(el);el.classList.add('at-motion-item');observer.observe(el);
  }
  for(const el of all){if(!el.isConnected){near.delete(el);all.delete(el);observer.unobserve(el)}}
 }
 function render(){
  frame=0;if(reduce.matches)return;
  const h=Math.max(240,innerHeight),band=Math.min(125,h*.20);
  const clamp=x=>Math.min(1,Math.max(0,x));
  for(const el of near){
   const rect=el.getBoundingClientRect();
   const previous=parseFloat(el.style.getPropertyValue('--at-card-y'))||0;
   const top=rect.top-previous,bottom=rect.bottom-previous;
   const entering=clamp((top-(h-band))/band),leaving=clamp((band-bottom)/band);
   // Opposite signed movement on either edge makes the same path work in both scroll directions.
   const amount=Math.max(entering,leaving);
   const y=(entering-leaving)*12;
   el.style.setProperty('--at-card-y',y.toFixed(2)+'px');
   el.style.setProperty('--at-card-opacity',(1-.13*amount).toFixed(3));
   el.dataset.atMotion=amount>.02?'edge':'settled';
  }
 }
 function schedule(){if(!frame&&!reduce.matches)frame=requestAnimationFrame(render)}
 function clear(){if(frame)cancelAnimationFrame(frame);frame=0;for(const el of all){el.style.removeProperty('--at-card-y');el.style.removeProperty('--at-card-opacity');delete el.dataset.atMotion}}
 function setup(){if(ready||reduce.matches)return;ready=true;document.documentElement.classList.add('at-scroll-ready');collect();schedule()}
 const mutation=new MutationObserver(()=>{if(!reduce.matches){collect();schedule()}});
 setup();mutation.observe(main,{childList:true,subtree:true});
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',()=>{collect();schedule()},{passive:true});
 addEventListener('pageshow',schedule);addEventListener('hashchange',schedule);addEventListener('beforeprint',clear);
 reduce.addEventListener('change',()=>{if(reduce.matches){clear();document.documentElement.classList.remove('at-scroll-ready')}else{document.documentElement.classList.add('at-scroll-ready');setup();collect();schedule()}});
})();
