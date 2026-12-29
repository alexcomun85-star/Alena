/* ALENAFIT: лёгкие графические дополнения. Никаких запросов/трекеров/записи в хранилище. */
(function () {
  'use strict';
  const canDialog = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
  const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const ringTemplate = `<div class="vr-ring-vis" aria-hidden="true">
    <svg viewBox="0 0 100 100" focusable="false"><circle class="vr-ring-track" cx="50" cy="50" r="39"/>
      <circle class="vr-ring-p" data-ring="p" cx="50" cy="50" r="39" pathLength="100" stroke-dasharray="0 100" stroke-dashoffset="0"/>
      <circle class="vr-ring-f" data-ring="f" cx="50" cy="50" r="39" pathLength="100" stroke-dasharray="0 100" stroke-dashoffset="0"/>
      <circle class="vr-ring-c" data-ring="c" cx="50" cy="50" r="39" pathLength="100" stroke-dasharray="0 100" stroke-dashoffset="0"/>
    </svg><div class="vr-ring-number"><b data-ring-kcal>0</b><small>ккал</small></div></div>`;
  function updateRing(box, shares, kcal) {
    let offset = 0;
    for (let i=0;i<shares.length;i++) {
      const part = Number.isFinite(shares[i]) ? Math.max(0,Math.min(100-offset,shares[i])) : 0;
      const seg = box.querySelector('[data-ring="'+['p','f','c'][i]+'"]');
      // Very small segments are still visible, without overlap. For a single segment draw a full ring.
      const gap = Math.min(1.6,part*.12);
      seg.setAttribute('stroke-dasharray', Math.max(0,part-gap)+' '+(100-Math.max(0,part-gap)));
      seg.setAttribute('stroke-dashoffset', String(-offset));
      offset += part;
    }
    box.querySelector('[data-ring-kcal]').textContent = kcal;
  }
  function dialog(id,title,label) {
    const dlg = document.createElement('dialog');
    dlg.id=id;
    dlg.className='vr-modal';
    dlg.setAttribute('aria-labelledby',id+'-title');
    // title and label are fixed strings maintained locally, not user input.
    dlg.innerHTML=`<div class="vr-sheet"><div class="vr-sheet-handle" aria-hidden="true"></div><header class="vr-modal-head"><div><span class="vr-eyebrow">${label}</span><h2 id="${id}-title">${title}</h2></div><button type="button" class="vr-close" aria-label="Закрыть">×</button></header><div data-vr-body></div></div>`;
    document.body.appendChild(dlg);
    const close=()=>{
      if(!dlg.open||dlg.classList.contains('vr-closing'))return;
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){dlg.close();return;}
      dlg.classList.add('vr-closing');
      // Keep the native dialog modal until the short closing animation completes.
      setTimeout(()=>{if(dlg.open)dlg.close();dlg.classList.remove('vr-closing')},170);
    };
    dlg.addEventListener('cancel',event=>{event.preventDefault();close()});
    dlg.querySelector('.vr-close').addEventListener('click',close);
    dlg.addEventListener('click',event=>{
      if(event.target===dlg){
        const r=dlg.getBoundingClientRect();
        if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
      }
    });
    let opener=null;
    function open(from){
      if(dlg.open)return;
      opener=from;
      dlg.showModal();
      document.documentElement.classList.add('vr-dialog-open');
      dlg.querySelector('.vr-close').focus({preventScroll:true});
    }
    dlg.addEventListener('close',()=>{
      if(!document.querySelector('.vr-modal[open]'))document.documentElement.classList.remove('vr-dialog-open');
      if(opener&&opener.isConnected)opener.focus({preventScroll:true});
      opener=null;
    });
    // Mobile swipe is restricted to the visible handle, never text fields or scrolling content.
    const handle=dlg.querySelector('.vr-sheet-handle');
    let start=null;
    handle.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;
      start={id:e.pointerId,y:e.clientY};handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointerup',e=>{
      if(start&&e.pointerId===start.id&&e.clientY-start.y>48)close();
      start=null;
    });
    handle.addEventListener('pointercancel',()=>{start=null});
    return {dlg,open,body:dlg.querySelector('[data-vr-body]')};
  }
  function setupQuickCalc(){
    const trigger=document.querySelector('[data-vr-calc-open]');
    if(!trigger||!canDialog)return;
    const d=dialog('vr-quick-calc','Калории и БЖУ','Быстрый расчёт');
    d.body.innerHTML=`<p class="small">Введите количество белков, жиров и углеводов в граммах. Считаем энергию по правилу 4/9/4 — не дневную норму. Значения не сохраняются.</p>
      <div class="vr-calc-layout"><div class="vr-macros">
      <div class="vr-macro"><label for="vr-quick-p"><i class="vr-dot vr-dot-p" aria-hidden="true"></i>Белки, г<span class="vr-macro-note" data-macro-k="p">0 ккал</span></label><input id="vr-quick-p" type="number" inputmode="decimal" min="0" max="3000" step="any" placeholder="0"></div>
      <div class="vr-macro"><label for="vr-quick-f"><i class="vr-dot vr-dot-f" aria-hidden="true"></i>Жиры, г<span class="vr-macro-note" data-macro-k="f">0 ккал</span></label><input id="vr-quick-f" type="number" inputmode="decimal" min="0" max="3000" step="any" placeholder="0"></div>
      <div class="vr-macro"><label for="vr-quick-c"><i class="vr-dot vr-dot-c" aria-hidden="true"></i>Углеводы, г<span class="vr-macro-note" data-macro-k="c">0 ккал</span></label><input id="vr-quick-c" type="number" inputmode="decimal" min="0" max="3000" step="any" placeholder="0"></div></div>
      <div class="vr-ring-box">${ringTemplate}<small>Энергия из БЖУ</small></div></div>
      <p class="vr-quick-error small" aria-live="polite" data-vr-error hidden></p>
      <p class="small" aria-live="polite" data-vr-results>Итого: 0 ккал.</p>
      <div class="vr-modal-actions"><a class="btn btn-main" href="kalorii.html">Открыть калькулятор продуктов и дневник →</a></div>`;
    const fields=['p','f','c'].map(k=>d.body.querySelector('#vr-quick-'+k));
    const ring=d.body.querySelector('.vr-ring-box');
    const result=d.body.querySelector('[data-vr-results]');
    const err=d.body.querySelector('[data-vr-error]');
    function calc(){
      const invalid=fields.some(el=>el.validity.badInput||!el.validity.valid||(el.value!==''&&!Number.isFinite(el.valueAsNumber)));
      if(invalid){
        err.hidden=false;err.textContent='Введите для каждого показателя число от 0 до 3 000 г.';
        result.textContent='Расчёт недоступен, пока значения не исправлены.';
        updateRing(ring,[0,0,0],'—');
        d.body.querySelectorAll('[data-macro-k]').forEach(el=>{el.textContent='—'});
        return;
      }
      err.hidden=true;err.textContent='';
      const energies=fields.map((el,i)=>(el.value===''?0:el.valueAsNumber)*[4,9,4][i]);
      const total=energies.reduce((sum,n)=>sum+n,0);
      energies.forEach((n,i)=>{d.body.querySelector('[data-macro-k="'+['p','f','c'][i]+'"]').textContent=fmt.format(n)+' ккал'});
      const shares=energies.map(n=>total?n/total*100:0);
      updateRing(ring,shares,fmt.format(total));
      result.textContent='Итого: '+fmt.format(total)+' ккал.'+(total?' Доли энергии: белки '+whole.format(shares[0])+'%, жиры '+whole.format(shares[1])+'%, углеводы '+whole.format(shares[2])+'%.':'');
    }
    fields.forEach(el=>el.addEventListener('input',calc));
    trigger.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();d.open(trigger);calc();
    });
  }
  function setupLiveRing(){
    const bar=document.querySelector('#dBar');
    const totals=document.querySelector('#dTot');
    if(!bar||!totals)return;
    const box=document.createElement('div');
    box.className='vr-ring-box vr-live-ring';
    box.hidden=true;
    box.innerHTML=ringTemplate+'<small>Доли энергии из БЖУ за выбранный день</small>';
    bar.before(box);
    function sync(){
      const parts=[...bar.querySelectorAll('.mbar i')];
      if(parts.length!==3){box.hidden=true;return;}
      const shares=parts.map(el=>parseFloat(el.style.width));
      if(!shares.every(Number.isFinite)){box.hidden=true;return;}
      const energy=totals.querySelector('b');
      if(!energy){box.hidden=true;return;}
      // This is exactly the existing diary's energy and percentage output, not a second calculation.
      box.hidden=false;
      updateRing(box,shares,energy.textContent.trim());
    }
    new MutationObserver(sync).observe(bar,{childList:true,subtree:true});
    sync();
  }
  function personSvg(back,x){
    // Schematic body outline; zones indicate only the two named muscle groups.
    const zones=back
      ? '<ellipse class="vr-muscle-zone" data-zone="glutes" cx="47" cy="106" rx="10" ry="14"/><ellipse class="vr-muscle-zone" data-zone="glutes" cx="69" cy="106" rx="10" ry="14"/>'
      : '<rect class="vr-muscle-zone" data-zone="quads" x="39" y="119" width="17" height="39" rx="8"/><rect class="vr-muscle-zone" data-zone="quads" x="60" y="119" width="17" height="39" rx="8"/>';
    return `<g transform="translate(${x} 1)"><circle class="vr-muscle-surface" cx="58" cy="18" r="15"/><path class="vr-muscle-surface" d="M50 32h16v10l16 5 10 19-12 25-7 24-30 0-7-24-12-25 10-19 16-5Z"/><path class="vr-muscle-surface" d="M25 56 13 68 5 106 16 111 27 79 35 65Z"/><path class="vr-muscle-surface" d="M91 56 103 68 111 106 100 111 89 79 81 65Z"/><path class="vr-muscle-surface" d="M40 104 57 112 55 156 47 193 36 206 24 206 33 183 35 139Z"/><path class="vr-muscle-surface" d="M76 104 59 112 61 156 69 193 80 206 92 206 83 183 81 139Z"/>${zones}${back?'<path d="M58 49v42" fill="none" stroke="#adbfad" stroke-width="1.5"/>':''}<text x="58" y="222" fill="#b8cdbb" text-anchor="middle" font-size="9">${back?'Вид сзади':'Вид спереди'}</text></g>`;
  }
  function addMuscles(container){
    const el=document.createElement('div');
    el.className='vr-muscles';
    el.dataset.active='quads';
    el.innerHTML=`<p class="small">Выберите группу мышц, чтобы выделить её на условной схеме.</p>
      <div class="vr-muscles-layout"><figure class="vr-muscle-figure"><svg viewBox="0 0 260 230" aria-hidden="true" focusable="false">${personSvg(false,4)}${personSvg(true,140)}</svg><figcaption>Условная схема, не медицинская визуализация.</figcaption></figure>
      <div class="vr-muscle-buttons" role="group" aria-label="Группы мышц"><button type="button" data-choice="quads" aria-pressed="true">Передняя поверхность бедра (квадрицепсы)</button><button type="button" data-choice="glutes" aria-pressed="false">Ягодичные мышцы</button><p class="small">Схема показывает две основные группы, не все работающие мышцы.</p></div></div>`;
    el.querySelectorAll('[data-choice]').forEach(btn=>btn.addEventListener('click',()=>{
      el.dataset.active=btn.dataset.choice;
      el.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    }));
    container.appendChild(el);
  }
  function setupMuscles(){
    const trigger=document.querySelector('[data-vr-muscles-open]');
    if(trigger&&canDialog){
      const d=dialog('vr-muscles','Приседания','Карта упражнений');
      addMuscles(d.body);trigger.hidden=false;trigger.addEventListener('click',()=>d.open(trigger));
    }
    if(!window.Tehnika||!window.MutationObserver)return;
    // Existing technique dialogue and text remain exactly as before; supplement only squat variants.
    let dialogEl=null,observer=null;
    function refresh(){
      if(!dialogEl)return;
      const img=dialogEl.querySelector('img');
      const copy=dialogEl.querySelector('.how-copy');
      if(!img||!copy)return;
      const supported=/\/tehnika\/(prised|goblet)\.webp(?:\?|$)/.test(img.getAttribute('src')||'');
      const old=dialogEl.querySelector('.vr-technique-details');
      if(!supported){if(old)old.remove();return;}
      if(old)return;
      const details=document.createElement('details');details.className='vr-technique-details';
      details.innerHTML='<summary>Какие мышцы работают в приседе</summary>';
      addMuscles(details);copy.after(details);
    }
    const discover=new MutationObserver(()=>{
      const existing=document.querySelector('.how-dlg');
      if(!existing||existing===dialogEl)return;
      if(observer)observer.disconnect();
      dialogEl=existing;
      observer=new MutationObserver(refresh);
      observer.observe(dialogEl,{attributes:true,attributeFilter:['src'],subtree:true,childList:true});
      refresh();
    });
    discover.observe(document.body,{childList:true});
  }
  setupQuickCalc();
  setupLiveRing();
  setupMuscles();
})();
