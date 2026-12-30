"""Единое оформление каждой HTML-страницы, в том числе offline и Афита.
Проверка реальных размеров, общего слоя, читаемости карточек, меню и калькулятора.
Не отправляет запросы к внешним сервисам, не сохраняет пользовательские данные.
"""
from pathlib import Path
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from regression import BASE, check, RESULTS

OUT=Path('qa-output')
OUT.mkdir(exist_ok=True)
PAGES=sorted(Path('.').glob('*.html'))
SCREEN={'index','kalorii','servisy','progress','pitanie','nauka','recepty','assistant-tools','offline','zal'}

def test(browser):
    for width,height in ((320,740),(390,844),(700,760),(1024,768),(1366,900),(1920,1080)):
        ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',service_workers='block')
        host=urlsplit(BASE).netloc
        ctx.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).netloc==host else route.abort())
        for path in PAGES:
            p=ctx.new_page()
            p.goto(BASE+path.name,wait_until='domcontentloaded')
            p.evaluate('document.fonts.ready')
            check(f'{width} {path.name}: общий стиль',path.stem,p.locator('html').get_attribute('data-afit-page'))
            check(f'{width} {path.name}: CSS загружен',True,p.evaluate('Array.from(document.styleSheets).some(s=>s.href?.includes("unified-ui.css"))'))
            check(f'{width} {path.name}: без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
            if width in (390,700) and path.stem in SCREEN:
                p.screenshot(path=str(OUT/f'unified-{path.stem}-{width}.png'))
            if path.name=='index.html':
                check(f'{width}: четыре карточки с общей скруглённой геометрией',True,p.locator('.atelier-hub .atelier-piece').evaluate_all('(es)=>es.length===4 && es.every(e=>parseFloat(getComputedStyle(e).borderRadius)>=12)'))
                check(f'{width}: все четыре самостоятельные графики видимы',True,p.locator('.atelier-weight-object,.atelier-timer-brass,.atelier-macro-art,.atelier-journal-art').evaluate_all('(es)=>es.length===4&&es.every(e=>{let r=e.getBoundingClientRect();return r.width>0&&r.height>0})'))
                check(f'{width}: все ссылки каталога',24,p.locator('#tools .cat').count())
                check(f'{width}: заголовки карточек не разорваны',True,p.locator('.atelier-hub .atelier-piece b').evaluate_all('(es)=>es.every(e=>getComputedStyle(e).wordBreak==="normal" && e.scrollWidth<=e.clientWidth+1)'))
                p.locator('.atelier-hub').scroll_into_view_if_needed()
                if width in (390,700):p.screenshot(path=str(OUT/f'unified-cards-{width}.png'))
                p.locator('[data-vr-calc-open]').click()
                dlg=p.locator('#vr-quick-calc')
                dlg.wait_for(state='visible')
                check(f'{width}: светлая схема БЖУ',True,dlg.locator('.vr-ring-box').evaluate('(e)=>getComputedStyle(e).backgroundImage.includes("gradient")'))
                for ident,val in [('p','120'),('f','70'),('c','200')]:dlg.locator('#vr-quick-'+ident).fill(val)
                check(f'{width}: расчёт 1910',1910,int(''.join(dlg.locator('[data-ring-kcal]').inner_text().split())))
                if width in (390,700):p.screenshot(path=str(OUT/f'unified-dialog-{width}.png'))
                p.keyboard.press('Escape')
                dlg.wait_for(state='hidden')
                if width<1024:
                    p.locator('#dockMenu').click()
                    p.locator('.mnav').wait_for(state='visible')
                    if width in (390,700):p.screenshot(path=str(OUT/f'unified-menu-{width}.png'))
                    p.keyboard.press('Escape')
                    p.locator('.mnav').wait_for(state='hidden')
                # Quiz progress and recommendations are tied to the four inputs.
                for n,ident in enumerate(('q1a','q2a','q3a','q4b'),1):
                    p.locator('label[for="'+ident+'"]').click()
                    check(f'{width}: анкета, ответ {n}',str(n),p.locator('.at-quiz-progress').get_attribute('aria-valuenow'))
                check(f'{width}: исходная рекомендация',True,'5 000' in p.locator('#quizResult').inner_text())
                p.locator('label[for="q1b"]').click()
                check(f'{width}: групповая рекомендация',True,'800' in p.locator('#quizResult').inner_text())
                p.locator('label[for="q1c"]').click()
                check(f'{width}: рекомендация пробного занятия',True,'800' in p.locator('#quizResult').inner_text())
                p.locator('.at-quiz-reset').click()
                p.wait_for_function('document.querySelector(".at-quiz-progress").dataset.count==="0"')
                check(f'{width}: сброс скрывает результат',True,p.locator('#quizResult').get_attribute('hidden') is not None)
            p.close()
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('ALENAFIT_CHROMIUM'))
        test(browser)
        browser.close()
    passed=sum(ok for ok,*_ in RESULTS)
    print(f'Единый стиль: {passed} из {len(RESULTS)} проверок пройдены')
    raise SystemExit(0 if passed==len(RESULTS) else 1)
