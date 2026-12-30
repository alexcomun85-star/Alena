(()=>{'use strict';
 const cards=document.querySelectorAll('#tools .vr-card');const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(cards.length&&'IntersectionObserver'in window&&!reduced.matches){
  const o=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){e.target.classList.add('ed-inview');o.unobserve(e.target)}}},{threshold:.15});cards.forEach(c=>o.observe(c))
 }
 // The design uses the existing timer's actual phase progress. No timing or calculations are duplicated.
 const bar=document.getElementById('tBar'),arc=document.getElementById('edTimerArc');
 if(bar&&arc&&!bar.dataset.timerManaged){const sync=()=>{const p=Math.max(0,Math.min(100,parseFloat(bar.style.width)||0));arc.setAttribute('stroke-dasharray',p+' '+(100-p));arc.style.opacity=p>0?'1':'0'};new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['style']});sync()}
})();
