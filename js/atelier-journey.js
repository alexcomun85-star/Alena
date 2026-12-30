/* Scroll-linked illustrations, connected stages and the original load graph. Works both ways. */
(()=>{
 'use strict';
 const who=document.querySelector('#who'),how=document.querySelector('#how');
 if(!who||!how)return;
 const scenes=[...who.querySelectorAll('.at-audience-art')],steps=how.querySelector('.steps');
 const nodes=[...steps.querySelectorAll('.step')],chart=how.querySelector('.at-progress-figure');
 const line=chart.querySelector('.pilot-load-line'),dot=chart.querySelector('.at-load-dot');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement;
 let frame=0;const clamp=n=>Math.max(0,Math.min(1,n));
 function clear(){root.classList.remove('at-journey-ready');steps.style.removeProperty('--at-route-progress');chart.style.removeProperty('--at-graph-offset');nodes.forEach(n=>n.classList.remove('at-step-active'));scenes.forEach(n=>['--at-scene-shift','--at-scene-rotate','--at-scene-scale'].forEach(k=>n.style.removeProperty(k)));dot.setAttribute('cx','330');dot.setAttribute('cy','54')}
 function render(){
  frame=0;if(reduced.matches){clear();return;}
  root.classList.add('at-journey-ready');
  const h=Math.max(300,innerHeight);
  for(const el of scenes){
   const r=el.getBoundingClientRect(),center=(r.top+r.height/2);
   const t=Math.max(-1,Math.min(1,(center-h/2)/(h*.5)));
   el.style.setProperty('--at-scene-shift',(t*10).toFixed(2)+'px');
   el.style.setProperty('--at-scene-rotate',(t*2.1).toFixed(2)+'deg');
   el.style.setProperty('--at-scene-scale',(1-.045*Math.abs(t)).toFixed(3));
  }
  const s=steps.getBoundingClientRect(),progress=clamp((h*.70-s.top)/Math.max(1,s.height));
  steps.style.setProperty('--at-route-progress',progress.toFixed(3));
  nodes.forEach(n=>n.classList.toggle('at-step-active',n.getBoundingClientRect().top+n.offsetHeight*.36<h*.70));
  const c=chart.getBoundingClientRect(),p=clamp((h*.92-c.top)/(h*.53));
  chart.style.setProperty('--at-graph-offset',(1-p).toFixed(4));
  if(line.getTotalLength){const point=line.getPointAtLength(line.getTotalLength()*p);dot.setAttribute('cx',point.x.toFixed(2));dot.setAttribute('cy',point.y.toFixed(2))}
 }
 const queue=()=>{if(!frame&&!reduced.matches)frame=requestAnimationFrame(render)};
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});addEventListener('hashchange',queue);addEventListener('pageshow',queue);
 reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(frame);frame=0;clear()}else queue()});
 queue();
})();
