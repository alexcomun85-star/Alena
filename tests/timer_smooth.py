"""Timer uses one native animation per phase, accurate clock survives background jumps."""
from playwright.sync_api import sync_playwright
from regression import BASE,check,RESULTS
import os

def run(browser):
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
    p=ctx.new_page()
    errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    p.clock.install()
    p.goto(BASE+'servisy.html?timer=emom12#taymer')
    p.wait_for_load_state('domcontentloaded')
    check('EMOM: задано 12 минут без автозапуска',('60','0','12','ready'),(p.locator('#tW').input_value(),p.locator('#tR').input_value(),p.locator('#tN').input_value(),p.locator('#iT').get_attribute('data-phase')))
    check('EMOM: всего 12:00',True,'всего 12:00' in p.locator('#tRound').inner_text())
    p.locator('#tSound').uncheck()
    p.fill('#tW','5');p.fill('#tR','2');p.fill('#tN','3');p.click('#tReset');p.click('#tStart')
    check('Таймер: нативная анимация вместо width',True,p.locator('#tBar').evaluate("(e)=>e.dataset.timerManaged==='true'&&getComputedStyle(e).transitionProperty==='none'&&e.getAnimations().length===1"))
    # A long suspended callback must traverse both work and rest phases in one tick.
    p.clock.fast_forward(10500)
    check('Таймер: догоняет пропущенный интервал',True,'Раунд 2 из 3' in p.locator('#tRound').inner_text())
    check('Таймер: корректная фаза после скачка','work',p.locator('#iT').get_attribute('data-phase'))
    p.click('#tStart');before=p.locator('#tTime').inner_text()
    check('Таймер: анимации отменены на паузе',0,p.locator('#tBar').evaluate('(e)=>e.getAnimations().length'))
    p.clock.fast_forward(5000);check('Таймер: пауза сохраняет время',before,p.locator('#tTime').inner_text())
    p.click('#tStart');p.clock.fast_forward(10000)
    check('Таймер: завершение после остатка','done',p.locator('#iT').get_attribute('data-phase'))
    p.click('#tReset');check('Таймер: сброс','ready',p.locator('#iT').get_attribute('data-phase'))
    p.goto(BASE+'index.html?mode=alenafit#tools');p.locator('#iT').scroll_into_view_if_needed()
    check('Домашний таймер: нет вращения от скролла','none',p.locator('.atelier-timer-brass').evaluate('(e)=>getComputedStyle(e).rotate'))
    check('Домашний таймер: нет 3D transform от скролла','none',p.locator('.atelier-timer-brass').evaluate('(e)=>getComputedStyle(e).translate'))
    check('Ошибки JavaScript',[],errs)
    ctx.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('ALENAFIT_CHROMIUM'));run(b);b.close()
    passed=sum(ok for ok,*_ in RESULTS);print(f'Плавный таймер: {passed}/{len(RESULTS)}');raise SystemExit(passed!=len(RESULTS))
