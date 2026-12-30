/* Existing ALENAFIT interval timer; shared by the homepage and services. */
(function(){'use strict';
  if(!document.getElementById('iT'))return;
  /* 2. Интервальный таймер */
  var W=document.getElementById('tW'),R=document.getElementById('tR'),N=document.getElementById('tN');
  var box=document.getElementById('iT'),ph=document.getElementById('tPhase'),tm=document.getElementById('tTime'),rd=document.getElementById('tRound'),bar=document.getElementById('tBar'),st=document.getElementById('tStart'),rs=document.getElementById('tReset'),snd=document.getElementById('tSound');
  var timer=null,phase='ready',round=0,left=0,phaseLen=0,ctx=null,lastTick=0,wake=null;
  function n(el,min,max,def){var v=Math.round(+el.value);return isFinite(v)&&v>=min&&v<=max?v:def}
  function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  /* Отдых после последнего раунда не предусмотрен: всего = работа × раунды + отдых × (раунды − 1) */
  var cfg=null;
  function conf(){return cfg||{w:n(W,5,600,40),r:n(R,0,600,20),n:n(N,1,50,10)}}
  function total(c){c=c||conf();return c.w*c.n+c.r*(c.n-1)}
  function remain(){var c=conf();if(phase==='ready')return total(c);if(phase==='done')return 0;
    return phase==='work'?left+(c.n-round)*(c.w+c.r):left+(c.n-round)*c.w+(c.n-round-1)*c.r}
  function beep(f,d){if(!snd.checked)return;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.25,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+d);o.start();o.stop(ctx.currentTime+d)}catch(e){}}
  function show(){box.dataset.phase=phase;ph.textContent=phase==='work'?'Работа':phase==='rest'?'Отдых':phase==='done'?'Готово! Отличная работа':'Готовы?';
    var c=conf();tm.textContent=fmt(phase==='ready'?c.w:left);rd.textContent='Раунд '+round+' из '+c.n+' · всего '+fmt(total(c))+(phase==='work'||phase==='rest'?' · осталось '+fmt(remain()):'');
    bar.style.width=(phase==='work'||phase==='rest')&&phaseLen?((phaseLen-left)/phaseLen*100)+'%':(phase==='done'?'100%':'0')}
  function startPhase(p){var c=conf();phase=p;phaseLen=left=p==='work'?c.w:c.r;if(p==='work'){round++;beep(880,.35)}else beep(440,.35);show();if(p==='rest'&&left===0)next()}
  function next(){if(phase==='work'){if(round>=conf().n){finish();return}startPhase('rest')}else startPhase('work')}
  function finish(){clearInterval(timer);timer=null;phase='done';cfg=null;beep(660,.2);setTimeout(function(){beep(880,.5)},250);st.textContent='Старт';show();release()}
  function tick(){var now=Date.now(),dt=(now-lastTick)/1000;lastTick=now;var prev=Math.ceil(left);left-=dt;if(Math.ceil(left)!==prev&&left>0&&left<=3)beep(600,.12);if(left<=0){var over=-left;next();if(phase==='work'||phase==='rest'){left-=over;show()}}else show()}
  function lock(){try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(function(w){wake=w}).catch(function(){})}catch(e){}}
  function release(){try{wake&&wake.release();wake=null}catch(e){}}
  st.addEventListener('click',function(){
    if(timer){clearInterval(timer);timer=null;st.textContent='Продолжить';release();return}
    if(phase==='ready'||phase==='done'){cfg={w:n(W,5,600,40),r:n(R,0,600,20),n:n(N,1,50,10)};round=0;startPhase('work')}
    lastTick=Date.now();timer=setInterval(tick,200);st.textContent='Пауза';lock();
  });
  rs.addEventListener('click',function(){clearInterval(timer);timer=null;phase='ready';round=0;cfg=null;st.textContent='Старт';show();release()});
  document.querySelectorAll('.preset').forEach(function(b){b.addEventListener('click',function(){W.value=b.dataset.w;R.value=b.dataset.r;N.value=b.dataset.n;rs.click()})});
  [W,R,N].forEach(function(i){i.addEventListener('input',function(){if(!timer&&(phase==='ready'||phase==='done'))show()})});
  show();


})();
