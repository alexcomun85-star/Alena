(()=>{
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduce.matches||!('IntersectionObserver' in window))return;
 const targets=[...document.querySelectorAll('.at-section-art,.at-category-art .at-object,.atelier-weight-object,.atelier-timer-brass,.atelier-macro-art,.atelier-journal-art,.hero-photo>img')];
 if(!targets.length)return;
 // Use a stable parent as coordinate reference. Motion follows scroll position in either direction.
 const bound=new Map(targets.map(el=>[el,el.parentElement||el]));
 const visible=new Set();let id=0;
 const render=()=>{
  id=0;if(reduce.matches)return;
  const H=Math.max(240,innerHeight);
  for(const el of visible){
   const r=bound.get(el).getBoundingClientRect();const p=Math.max(-1,Math.min(1,(r.top+r.height/2-H/2)/(H*.6)));
   const distance=el.matches('.hero-photo>img')?12:el.matches('.at-category-art .at-object')?4:9;
   el.style.setProperty('--at-shift',(p*distance).toFixed(2)+'px');
   el.style.setProperty('--at-rotation',el.matches('.at-section-art,.atelier-weight-object,.at-category-art .at-object')?(p*1.4).toFixed(2)+'deg':'0deg');
  }
 };
 const queue=()=>{if(!id&&!reduce.matches)id=requestAnimationFrame(render)};
 const observe=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}queue()},{rootMargin:'120px 0px 120px 0px',threshold:0});
 targets.forEach(el=>observe.observe(el));
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 reduce.addEventListener('change',()=>{if(reduce.matches){cancelAnimationFrame(id);id=0;targets.forEach(el=>{el.style.removeProperty('--at-shift');el.style.removeProperty('--at-rotation')})}else queue()});
})();
