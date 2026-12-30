/* Approved holiday ornament: Moscow time, Dec 30–Jan 14 inclusive. */
(function(){
 'use strict';
 const start=Date.parse('2026-12-30T00:00:00+03:00');
 const end=Date.parse('2027-01-15T00:00:00+03:00');
 const active=now=>now>=start&&now<end;
 if(typeof module!=='undefined'&&module.exports){module.exports={active,start,end};return}
 const hero=document.querySelector('.hero'),photo=hero?.querySelector('.hero-photo');
 if(!hero||!photo)return;
 let layer=null,observer=null,timer=0,frame=0;
 function measure(){
  frame=0;if(!layer)return;const h=hero.getBoundingClientRect(),p=photo.getBoundingClientRect(),sprig=layer.querySelector('.at-holiday-sprig');
  layer.style.setProperty('--ny-photo-top',p.top-h.top+'px');
  layer.style.setProperty('--ny-photo-height',p.height+'px');
  layer.style.setProperty('--ny-photo-left',p.left-h.left+'px');
  layer.style.setProperty('--ny-photo-right',h.right-p.right+'px');
  // On a narrow Fold screen, move the corner sprig below the title whenever it would cross copy.
  layer.style.setProperty('--ny-sprig-top','0px');
  const b=sprig.getBoundingClientRect(),over=hero.querySelector('.hero-over');
  const textRects=[...over.querySelectorAll('h1,p,span')].flatMap(el=>{const r=document.createRange();r.selectNodeContents(el);return [...r.getClientRects()]});
  if(textRects.some(r=>b.left<r.right+3&&b.right>r.left&&b.top<r.bottom+3&&b.bottom>r.top)) {
    const bottom=Math.max(...textRects.map(r=>r.bottom));
    layer.style.setProperty('--ny-sprig-top',Math.max(0,bottom-h.top+5)+'px');
  }
 }
 function queue(){if(layer&&!frame)frame=requestAnimationFrame(measure)}
 function sync(){
  clearTimeout(timer);const now=Date.now(),on=active(now);
  document.documentElement.classList.toggle('at-newyear',on);
  if(on&&!layer){
   layer=document.createElement('div');layer.className='at-holiday';layer.setAttribute('aria-hidden','true');
   const img=document.createElement('img');img.className='at-holiday-sprig';img.src='img/holiday/sprig.webp';img.alt='';img.width=512;img.height=512;img.decoding='async';img.addEventListener('load',queue);layer.append(img);
   for(let n=1;n<=3;n++){const e=document.createElement('i');e.className='at-holiday-snow s'+n;layer.append(e)}
   for(let n=1;n<=5;n++){const e=document.createElement('i');e.className='at-holiday-light l'+n;layer.append(e)}
   hero.prepend(layer);
   if('ResizeObserver'in window){observer=new ResizeObserver(queue);observer.observe(hero);observer.observe(photo)}
   queue();
  }else if(!on&&layer){observer?.disconnect();observer=null;cancelAnimationFrame(frame);frame=0;layer.remove();layer=null}
  const next=now<start?start:now<end?end:null;
  if(next!==null)timer=setTimeout(sync,Math.min(2147483647,Math.max(1,next-now)));
 }
 addEventListener('resize',queue,{passive:true});
 addEventListener('pageshow',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 sync();
})();
