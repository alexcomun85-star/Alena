(()=>{'use strict';
const weeks=[
['Фиксируем исходную точку','Уточняем технику, записываем рабочие веса, повторы, замеры и самочувствие. Не тестируем предел сил.'],
['Начинаем плановую прогрессию','Если техника и самочувствие позволяют, постепенно повышаем нагрузку или количество повторений. Оцениваем сон и восстановление.'],
['Корректируем рабочий план','Сверяем записи, оставляем комфортный запас повторений и подстраиваем объём под результат и самочувствие.'],
['Снижаем нагрузку и сравниваем','Планово разгружаемся, повторяем исходные замеры в сопоставимых условиях. На основе наблюдений определяем следующий цикл.']];
const tabs=[...document.querySelectorAll('[data-week]')],panel=document.querySelector('#week-panel');function select(i,focus=false){tabs.forEach((t,n)=>{t.setAttribute('aria-selected',String(n===i));t.tabIndex=n===i?0:-1});panel.setAttribute('aria-labelledby',tabs[i].id);document.querySelector('#week-number').textContent='НЕДЕЛЯ 0'+(i+1);document.querySelector('#week-title').textContent=weeks[i][0];document.querySelector('#week-copy').textContent=weeks[i][1];if(focus)tabs[i].focus()}
tabs.forEach((t,i)=>{t.addEventListener('click',()=>select(i));t.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(n,true)})});
const form=document.querySelector('#nx-quiz'),result=document.querySelector('#nx-quiz-result');
form.addEventListener('submit',e=>{
e.preventDefault();if(!form.reportValidity())return;const v=new FormData(form);let title,body,href,label;
if(v.get('adult')==='no'){title='NEXA пока не подходит';body='Этот режим предназначен для совершеннолетних. Обсудите подходящие нагрузки с родителями и квалифицированным специалистом.'}
else if(v.get('safety')==='yes'){title='Сначала индивидуальная консультация';body='Не повышайте нагрузку до обсуждения ограничений с профильным специалистом. Эта проверка не является медицинским допуском.'}
else if(['experience','frequency','report'].some(k=>v.get(k)!=='yes')){title='Начните с базового ALENAFIT';body='Выстроить регулярность и технику важнее, чем спешить в продвинутый режим.';href='index.html?mode=alenafit';label='Перейти в ALENAFIT'}
else{title='Похоже, NEXA может вам подойти';body='У вас есть база для следующего шага. Перед началом согласуйте нагрузку с тренером.';href='#join';label='Узнать об участии'}
result.replaceChildren();const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=body;result.append(h,p);if(href){const a=document.createElement('a');a.href=href;a.textContent=label;result.append(a)}result.hidden=false;result.scrollIntoView({block:'nearest'});});
form.addEventListener('reset',()=>{result.hidden=true;result.replaceChildren()});})();
