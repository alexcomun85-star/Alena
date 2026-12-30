(()=>{'use strict';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
 const groups=document.querySelectorAll('#tools .tool-group');
 if(!groups.length)return;
 const observer=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('at-object-seen');observer.unobserve(e.target)}},{threshold:.12});
 groups.forEach(g=>observer.observe(g));
})();
