/* Live progress mirrors the original four radio groups; original scoring stays unchanged. */
(()=>{
 'use strict';const form=document.querySelector('#quizForm'),box=document.querySelector('.at-quiz-progress');if(!form||!box)return;
 const fields=[...form.querySelectorAll('.at-question')],segments=[...box.querySelectorAll('.at-quiz-segments i')];
 const count=box.querySelector('#atQuizCount'),remaining=box.querySelector('#atQuizRemaining'),status=box.querySelector('#atQuizStatus');
 const reset=form.querySelector('.at-quiz-reset'),result=form.querySelector('#quizResult'),reduce=matchMedia('(prefers-reduced-motion: reduce)');let prev=-1,raf=0;
 function update(){
   const flags=fields.map(f=>Boolean(f.querySelector('input:checked')));
   const n=flags.filter(Boolean).length;fields.forEach((f,i)=>f.classList.toggle('is-answered',flags[i]));segments.forEach((el,i)=>el.classList.toggle('is-filled',flags[i]));
   box.setAttribute('aria-valuenow',String(n));box.setAttribute('aria-valuetext',n+' из 4');box.dataset.count=String(n);
   box.style.setProperty('--at-quiz-offset',String(100-n*25));count.textContent=String(n);
   status.textContent=n===4?'Готово!':'Ваш прогресс';remaining.textContent=['Осталось 4 вопроса','Осталось 3 вопроса','Осталось 2 вопроса','Остался 1 вопрос','Подсказка готова'][n];reset.hidden=n===0;
   if(n===4&&prev!==4&&!result.hidden&&!reduce.matches){result.classList.remove('at-quiz-reveal');requestAnimationFrame(()=>result.classList.add('at-quiz-reveal'))}
   else if(n!==4)result.classList.remove('at-quiz-reveal');
   prev=n;
 }
 form.addEventListener('change',update);
 form.addEventListener('reset',()=>requestAnimationFrame(()=>{form.dispatchEvent(new Event('change',{bubbles:true}));update()}));
 addEventListener('pageshow',()=>{form.dispatchEvent(new Event('change',{bubbles:true}));update()});
 function draw(){raf=0;if(reduce.matches)return;const h=Math.max(300,innerHeight);for(const f of fields){const r=f.getBoundingClientRect();const t=Math.max(-1,Math.min(1,(r.top+r.height*.35-h*.5)/(h*.6)));f.style.setProperty('--at-quiz-art-y',(t*5).toFixed(2)+'px');f.style.setProperty('--at-quiz-art-r',(t*2.5).toFixed(2)+'deg')}}
 function queue(){if(!raf&&!reduce.matches)raf=requestAnimationFrame(draw)}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 reduce.addEventListener('change',()=>{if(reduce.matches){cancelAnimationFrame(raf);raf=0;fields.forEach(f=>{f.style.removeProperty('--at-quiz-art-y');f.style.removeProperty('--at-quiz-art-r')})}else queue()});
 update();queue();
})();
