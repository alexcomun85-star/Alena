/* Local preference only. Deep links remain accessible; no data or tracking sent. */
(()=>{
  'use strict';
  const KEY='alenafit_mode_v1', page=document.documentElement.dataset.afitPage;
  const allowed=v=>v==='alenafit'||v==='nexa';
  function read(){try{const v=localStorage.getItem(KEY);return allowed(v)?v:null}catch{return null}}
  function write(v){if(allowed(v))try{localStorage.setItem(KEY,v)}catch{}}
  const q=new URLSearchParams(location.search), explicit=q.get('mode');
  if(allowed(explicit))write(explicit);
  // Direct URLs to sections and explicit index.html links always keep their intended destination.
  // Only the bare site entry (including PWA start) honors the last selected mode.
  if(page==='index'&&!allowed(explicit)&&!location.hash&&location.pathname.endsWith('/')&&[...q.keys()].every(k=>k==='source')){
    const mode=read();
    if(mode==='nexa'){location.replace('nexa.html');return}
    if(mode===null){location.replace('mode.html');return}
  }
  if(page==='nexa')write('nexa');
  document.addEventListener('click',e=>{const a=e.target.closest('[data-nx-select]');if(a)write(a.dataset.nxSelect)});
  // All original pages keep their original navigation, augmented by this compact mode switch.
  if(page!=='nexa'&&page!=='mode'){
    const bar=document.querySelector('.bar');
    if(bar&&!bar.querySelector('.nx-modebar')){
      const nav=document.createElement('nav'); nav.className='nx-modebar';nav.setAttribute('aria-label','Режим сайта');
      nav.innerHTML='<a href="index.html?mode=alenafit" data-nx-select="alenafit" aria-current="page">ALENAFIT</a><a class="nx-mode-nexa" href="nexa.html?mode=nexa" data-nx-select="nexa"><svg viewBox="0 0 30 15" aria-hidden="true"><path d="M15 7.5C10 1 3 1 2 7s7 8 13 .5C20 1 27 1 28 7s-7 8-13 .5Z" stroke-width="2"/></svg>NEXA</a><a href="mode.html" class="nx-mode-reset">Выбрать режим</a>';
      bar.append(nav);
    }
  }
})();
