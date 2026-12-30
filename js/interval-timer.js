/* ALENAFIT interval timer — one clock, lightweight render, native progress animation. */
(function(){'use strict';
  var box=document.getElementById('iT');if(!box)return;
  var W=document.getElementById('tW'),R=document.getElementById('tR'),N=document.getElementById('tN');
  var ph=document.getElementById('tPhase'),tm=document.getElementById('tTime'),rd=document.getElementById('tRound'),bar=document.getElementById('tBar'),st=document.getElementById('tStart'),rs=document.getElementById('tReset'),snd=document.getElementById('tSound'),arc=document.getElementById('edTimerArc');
  var timer=null,phase='ready',round=0,left=0,phaseLen=0,ctx=null,lastTick=0,wake=null,cfg=null,visuals=[],visible=true,running=false;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)'),supportsAnimation=typeof bar.animate==='function';
  bar.dataset.timerManaged='true';box.dataset.running='false';if(arc){arc.setAttribute('stroke-dasharray','100 100');arc.style.strokeDashoffset='100';arc.style.opacity='0'}
  function n(el,min,max,def){var v=Math.round(+el.value);return isFinite(v)&&v>=min&&v<=max?v:def}
  function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  function conf(){return cfg||{w:n(W,5,600,40),r:n(R,0,600,20),n:n(N,1,50,10)}}
  function total(c){c=c||conf();return c.w*c.n+c.r*(c.n-1)}
  function remain(){var c=conf();if(phase==='ready')return total(c);if(phase==='done')return 0;
    return phase==='work'?left+(c.n-round)*(c.w+c.r):left+(c.n-round)*c.w+(c.n-round-1)*c.r}
  function beep(f,d){if(!snd.checked||document.hidden)return;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.25,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+d);o.start();o.stop(ctx.currentTime+d)}catch(e){}}
  function put(el,value){if(el.textContent!==value)el.textContent=value}
  function show(){
    if(box.dataset.phase!==phase)box.dataset.phase=phase;
    put(ph,phase==='work'?'Работа':phase==='rest'?'Отдых':phase==='done'?'Готово! Отличная работа':'Готовы?');
    var c=conf();put(tm,fmt(phase==='ready'?c.w:left));put(rd,'Раунд '+round+' из '+c.n+' · всего '+fmt(total(c))+(phase==='work'||phase==='rest'?' · осталось '+fmt(remain()):''));
  }
  function progress(){return phase==='done'?1:phase==='ready'||!phaseLen?0:Math.max(0,Math.min(1,(phaseLen-left)/phaseLen))}
  function stopVisual(){visuals.forEach(function(a){a.cancel()});visuals=[]}
  function paint(p){bar.style.transform='scaleX('+p+')';if(arc){arc.style.strokeDashoffset=String(100*(1-p));arc.style.opacity=p>0||running?'1':'0'}}
  /* One browser animation per phase, no JS frame loop or repeated width/layout writes. */
  function syncVisual(){
    stopVisual();var p=progress();paint(p);
    if(!running||left<=0||reduce.matches||!visible||document.hidden||!supportsAnimation)return;
    var opts={duration:Math.max(1,left*1000),easing:'linear',fill:'forwards'};
    try{visuals.push(bar.animate([{transform:'scaleX('+p+')'},{transform:'scaleX(1)'}],opts));
      if(arc){arc.style.opacity='1';visuals.push(arc.animate([{strokeDashoffset:String(100*(1-p))},{strokeDashoffset:'0'}],opts))}
    }catch(e){stopVisual();supportsAnimation=false;paint(p)}
  }
  function startPhase(p){var c=conf();phase=p;phaseLen=left=p==='work'?c.w:c.r;if(p==='work')round++}
  function finish(){
    clearInterval(timer);timer=null;running=false;box.dataset.running='false';phase='done';left=0;cfg=null;put(st,'Старт');show();syncVisual();release();
    beep(660,.2);setTimeout(function(){if(phase==='done')beep(880,.5)},250)
  }
  /* Elapsed time is authoritative even if Android throttles timers in the background.
     Catch up across any skipped phases, including zero-rest schedules. */
  function tick(){
    if(!running)return;var now=Date.now(),dt=Math.max(0,(now-lastTick)/1000);lastTick=now;
    var prev=Math.ceil(left),changed=false;left-=dt;
    while(left<=0&&running){var over=-left;
      if(phase==='work'&&round>=conf().n){finish();return}
      startPhase(phase==='work'?'rest':'work');left-=over;changed=true;
    }
    if(changed&&left>0)beep(phase==='work'?880:440,.25);
    else if(Math.ceil(left)!==prev&&left>0&&left<=3)beep(600,.12);
    show();
    if(changed)syncVisual();else if(visible&&!document.hidden&&(reduce.matches||!supportsAnimation)&&Math.ceil(left)!==prev)paint(progress());
  }
  function lock(){try{if(navigator.wakeLock&&running&&!document.hidden)navigator.wakeLock.request('screen').then(function(w){if(running&&!document.hidden){if(wake&&wake!==w)wake.release().catch(function(){});wake=w}else w.release().catch(function(){})}).catch(function(){})}catch(e){}}
  function release(){try{if(wake)wake.release().catch(function(){});wake=null}catch(e){}}
  st.addEventListener('click',function(){
    if(running){tick();if(!running)return;clearInterval(timer);timer=null;running=false;box.dataset.running='false';put(st,'Продолжить');syncVisual();release();return}
    if(phase==='ready'||phase==='done'){cfg={w:n(W,5,600,40),r:n(R,0,600,20),n:n(N,1,50,10)};round=0;startPhase('work');beep(880,.35)}
    lastTick=Date.now();running=true;box.dataset.running='true';timer=setInterval(tick,200);put(st,'Пауза');show();syncVisual();lock();
  });
  rs.addEventListener('click',function(){clearInterval(timer);timer=null;running=false;box.dataset.running='false';phase='ready';round=0;left=0;phaseLen=0;cfg=null;put(st,'Старт');show();syncVisual();release()});
  document.querySelectorAll('.preset').forEach(function(b){b.addEventListener('click',function(){W.value=b.dataset.w;R.value=b.dataset.r;N.value=b.dataset.n;rs.click()})});
  [W,R,N].forEach(function(i){i.addEventListener('input',function(){if(!running&&(phase==='ready'||phase==='done')){if(phase==='done'){phase='ready';round=0;left=0;phaseLen=0}show();syncVisual()}})});
  if('IntersectionObserver' in window){new IntersectionObserver(function(es){var next=es[0].isIntersecting;if(next===visible)return;visible=next;if(running)tick();syncVisual()},{rootMargin:'20px',threshold:0}).observe(box)}
  document.addEventListener('visibilitychange',function(){if(running)tick();syncVisual();if(document.hidden)release();else if(running)lock()});
  if(reduce.addEventListener)reduce.addEventListener('change',function(){if(running)tick();syncVisual()});
  /* Only the explicit NEXA EMOM preset can set a timer from a link; never auto-start. */
  if(new URLSearchParams(location.search).get('timer')==='emom12'&&document.getElementById('taymer')){W.value=60;R.value=0;N.value=12}
  show();syncVisual();
})();
