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
    for width,height in ((320,740),(390,844),(700,760),(1024,768),(1366,900)):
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
                check(f'{width}: единый цвет четырёх карточек',1,p.locator('.vr-hub .vr-card').evaluate_all('(es)=>new Set(es.map(e=>getComputedStyle(e).backgroundImage)).size'))
                check(f'{width}: графика одинаковой высоты',1,p.locator('.vr-hub .vr-graphic').evaluate_all('(es)=>new Set(es.map(e=>Math.round(e.getBoundingClientRect().height))).size'))
                check(f'{width}: все ссылки каталога',12,p.locator('#tools .cat').count())
                check(f'{width}: заголовки карточек не разорваны',True,p.locator('.vr-hub .vr-card b').evaluate_all('(es)=>es.every(e=>getComputedStyle(e).wordBreak==="normal" && e.scrollWidth<=e.clientWidth+1)'))
                p.locator('.vr-hub').scroll_into_view_if_needed()
                if width in (390,700):p.screenshot(path=str(OUT/f'unified-cards-{width}.png'))
                p.locator('[data-vr-calc-open]').click()
                dlg=p.locator('#vr-quick-calc')
                dlg.wait_for(state='visible')
                check(f'{width}: тёмная схема БЖУ',True,dlg.locator('.vr-ring-box').evaluate('(e)=>getComputedStyle(e).backgroundImage.includes("gradient")'))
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
