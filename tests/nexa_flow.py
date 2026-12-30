"""NEXA: mode chooser, local preference, deep links, desktop/Fold/mobile and quiz branches."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from regression import BASE, check, RESULTS
import os

def run(browser):
    for width,height in [(320,740),(390,844),(700,760),(1024,768),(1440,900),(1920,1080)]:
        ctx=browser.new_context(viewport={'width':width,'height':height}, service_workers='block',reduced_motion='reduce')
        host=urlsplit(BASE).netloc
        ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc==host else r.abort())
        p=ctx.new_page()
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(BASE);p.wait_for_url('**/mode.html')
        p.evaluate('document.fonts.ready')
        check(f'{width}: выбор при первом входе',2,p.locator('.nx-choice-button').count())
        check(f'{width}: выбор без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        p.locator('.nx-choice-hard .nx-choice-button').click();p.wait_for_url('**/nexa.html?mode=nexa')
        check(f'{width}: NEXA запомнена','nexa',p.evaluate("localStorage.getItem('alenafit_mode_v1')"))
        check(f'{width}: NEXA без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        p.locator('[data-week="3"]').click()
        check(f'{width}: неделя 4','Снижаем нагрузку и сравниваем',p.locator('#week-title').inner_text())
        p.locator('[data-week="3"]').press('Home')
        check(f'{width}: клавиатурная навигация','Фиксируем исходную точку',p.locator('#week-title').inner_text())
        for name,val in [('adult','yes'),('experience','yes'),('frequency','yes'),('safety','no'),('report','yes')]:
            p.locator(f'input[name="{name}"][value="{val}"]').check()
        p.locator('#nx-quiz button[type="submit"]').click()
        check(f'{width}: рекомендация NEXA',True,'может вам подойти' in p.locator('#nx-quiz-result').inner_text())
        p.locator('input[name="safety"][value="yes"]').check();p.locator('#nx-quiz button[type="submit"]').click()
        check(f'{width}: безопасность при ограничениях',True,'Сначала индивидуальная консультация' in p.locator('#nx-quiz-result').inner_text())
        p.locator('input[name="adult"][value="no"]').check();p.locator('#nx-quiz button[type="submit"]').click()
        check(f'{width}: возрастное ограничение',True,'пока не подходит' in p.locator('#nx-quiz-result').inner_text())
        p.locator('#nx-quiz button[type="reset"]').click()
        check(f'{width}: сброс теста',False,p.locator('#nx-quiz-result').is_visible())
        check(f'{width}: четыре материала канала',4,p.locator('#materials article a[href^="https://t.me/alena_gymmom/"]').count())
        check(f'{width}: четыре шага EMOM',4,p.locator('#crossfit .nx-emom-steps li').count())
        p.locator('#tools a[href="kalorii.html"]').click();p.wait_for_url('**/kalorii.html')
        check(f'{width}: из инструмента можно вернуться в NEXA',True,p.locator('.nx-modebar .nx-mode-nexa').is_visible())
        p.goto(BASE);p.wait_for_url('**/nexa.html')
        p.locator('.nx-switch [data-nx-select="alenafit"]').click();p.wait_for_url('**/index.html?mode=alenafit')
        check(f'{width}: базовые инструменты сохранены',24,p.locator('#tools .cat').count())
        p.goto(BASE);p.wait_for_url(BASE)
        check(f'{width}: сохранён базовый режим','index',p.locator('html').get_attribute('data-afit-page'))
        p.goto(BASE+'#tools')
        check(f'{width}: прямая ссылка сохранена',True,p.locator('#tools').count()==1)
        check(f'{width}: ошибки JavaScript',[],errors)
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('ALENAFIT_CHROMIUM'))
        run(b);b.close()
    n=sum(ok for ok,*_ in RESULTS);print(f'NEXA: {n}/{len(RESULTS)}');raise SystemExit(n != len(RESULTS))
