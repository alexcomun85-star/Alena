"""Проверка нового графического слоя: размеры, окна, графика, исходные ссылки."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from regression import BASE, check, RESULTS, fresh

OUT=Path('qa-output')
OUT.mkdir(exist_ok=True)
def only_local(ctx):
    host=urlsplit(BASE).netloc
    ctx.route('**/*', lambda r:r.continue_() if urlsplit(r.request.url).netloc==host else r.abort())

def test(browser):
    for width,height in ((320,740),(390,844),(600,740),(700,760),(768,900),(899,820),(900,820),(1024,768),(1366,900)):
        ctx=browser.new_context(viewport={'width':width,'height':height},service_workers='block',reduced_motion='reduce')
        only_local(ctx)
        p=fresh(ctx,'index.html')
        p.evaluate('document.fonts.ready')
        check(f'главная {width}: без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        check(f'главная {width}: исходный каталог',24,p.locator('#tools .cat').count())
        check(f'главная {width}: быстрые карточки',4,p.locator('.atelier-hub .atelier-piece').count())
        check(f'графика {width}: градиент карточки',True,p.locator('.atelier-weights').first.evaluate('(e)=>getComputedStyle(e).backgroundImage.includes("gradient")'))
        check(f'графика {width}: карточка без дорогого размытия', 'none', p.locator('.atelier-weights').first.evaluate('(e)=>getComputedStyle(e).backdropFilter'))
        if width>=600:
            check(f'главная {width}: заголовок рядом с фото',True,p.evaluate('document.querySelector(".hero-over").getBoundingClientRect().right<=document.querySelector(".hero-photo").getBoundingClientRect().left+1 && document.querySelector(".hero-over").getBoundingClientRect().top<document.querySelector(".hero .sub").getBoundingClientRect().top'))
        if 600<=width<=899:
            check(f'Fold {width}: обе колонки занимают экран',True,p.evaluate("""() => {
              const box=(e)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),left=r.left+parseFloat(s.paddingLeft),right=r.right-parseFloat(s.paddingRight);return {left,right,width:right-left}};
              const w=box(document.querySelector('.hero .w')),a=document.querySelector('.hero-over').getBoundingClientRect(),b=document.querySelector('.hero-photo').getBoundingClientRect(),c=document.querySelector('.atelier-trust .proof').getBoundingClientRect(),trust=box(document.querySelector('.atelier-trust .w'));
              return a.width>=w.width*.45 && b.width>=w.width*.33 && Math.abs(a.left-w.left)<=3 && Math.abs(b.right-w.right)<=3 && c.width>=trust.width*.95 && a.top<b.bottom && a.bottom>b.top;
            }"""))
            check(f'Fold {width}: нет лишних колонок',2,p.locator('.hero .w').evaluate('(e)=>getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length'))
            check(f'Fold {width}: подсказка не перекрывает заголовок','none',p.locator('.afit-nudge').evaluate('(e)=>getComputedStyle(e).display'))
        if width in (390,700,768,1366):
            check(f'главная {width}: запись на первом экране',True,p.locator('.hero .cta .btn-main:not(.atelier-train-start)').evaluate('(e)=>e.getBoundingClientRect().bottom <= (innerWidth<1024?document.querySelector(".dock").getBoundingClientRect().top:innerHeight)+1'))
            p.screenshot(path=str(OUT/f'visual-hero-{width}.png'))
        p.locator('.atelier-hub').scroll_into_view_if_needed()
        if width in (390,1366):
            p.screenshot(path=str(OUT/f'visual-tools-{width}.png'))
        p.locator('[data-vr-calc-open]').click()
        dlg=p.locator('#vr-quick-calc')
        dlg.wait_for(state='visible')
        check(f'диалог {width}: светлая матовая поверхность и тёмный текст',True,dlg.evaluate("""(e)=>{const rgb=s=>(s.match(/[\\d.]+/g)||[]).slice(0,3).map(Number);const luminance=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];const s=getComputedStyle(e);return luminance(rgb(s.backgroundColor))>220 && luminance(rgb(s.color))<120 && parseFloat(s.borderRadius)>0}"""))
        check(f'стекло {width}: размытие под окном',True,dlg.evaluate('(e)=>!CSS.supports("backdrop-filter","blur(1px)") || getComputedStyle(e,"::backdrop").backdropFilter.includes("blur")'))
        check(f'диалог {width}: в пределах экрана',True,dlg.evaluate('(e)=>{let r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}'))
        check(f'диалог {width}: нет суммы по умолчанию','0',dlg.locator('[data-ring-kcal]').inner_text())
        for ident,value in [('p','150'),('f','60'),('c','200')]:
            dlg.locator('#vr-quick-'+ident).fill(value)
        check(f'диалог {width}: 150/60/200 = 1940',1940,int(''.join(dlg.locator('[data-ring-kcal]').inner_text().split())))
        dlg.locator('#vr-quick-c').fill('230')
        check(f'диалог {width}: изменяемый расчёт',2060,int(''.join(dlg.locator('[data-ring-kcal]').inner_text().split())))
        if width in (390,1366):
            p.screenshot(path=str(OUT/f'visual-calc-{width}.png'))
        dlg.locator('#vr-quick-c').fill('-1')
        check(f'диалог {width}: отрицательный ввод запрещён','—',dlg.locator('[data-ring-kcal]').inner_text())
        p.keyboard.press('Escape')
        dlg.wait_for(state='hidden')
        check(f'диалог {width}: возвращён фокус',True,p.locator('[data-vr-calc-open]').evaluate('(e)=>document.activeElement===e'))
        check(f'диалог {width}: не записывает данные',None,p.evaluate("localStorage.getItem('food_v1')"))
        p.locator('[data-vr-muscles-open]').click()
        m=p.locator('#vr-muscles')
        m.wait_for(state='visible')
        m.locator('[data-choice="glutes"]').click()
        check(f'мышцы {width}: выбор виден','glutes',m.locator('.vr-muscles').get_attribute('data-active'))
        if width==390:p.screenshot(path=str(OUT/'visual-muscles-390.png'))
        p.keyboard.press('Escape')
        m.wait_for(state='hidden')
        check(f'главная {width}: JS без ошибок',[],p._errors)
        ctx.close()
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce')
    only_local(ctx)
    p=fresh(ctx,'index.html')
    for width in (700,390):
        p.set_viewport_size({'width':width,'height':844})
        p.wait_for_function(f'innerWidth=={width}')
        check(f'раскрытие/складывание {width}: без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        check(f'раскрытие/складывание {width}: корректное расположение',True,p.evaluate("""() => {
            const t=document.querySelector('.hero-over').getBoundingClientRect(),f=document.querySelector('.hero-photo').getBoundingClientRect();
            return innerWidth>=600 ? t.right<=f.left+1 : t.bottom<=f.top+1 && Math.abs(t.width-f.width)<=3;
        }"""))
    p.goto(BASE+'kalorii.html')
    p.wait_for_selector('#fQ')
    p.fill('#fQ','яблоко')
    p.locator('#fRes .fr').first.click()
    p.fill('#fG','200')
    p.click('#fAdd')
    r=p.locator('.vr-live-ring')
    r.wait_for(state='visible')
    check('дневник: график показывает исходные калории',p.locator('#dTot b').first.inner_text(),r.locator('[data-ring-kcal]').inner_text())
    check('дневник: доли берутся из существующей шкалы',3,r.locator('[data-ring]').count())
    p.locator('#den').scroll_into_view_if_needed()
    p.screenshot(path=str(OUT/'visual-real-diary-390.png'))
    p.goto(BASE+'servisy.html')
    p.wait_for_function("typeof Tehnika !== 'undefined'")
    p.evaluate('Tehnika.open("prised","Приседания с собственным весом",document.getElementById("wGen"))')
    details=p.locator('.how-dlg .vr-technique-details')
    details.wait_for(state='visible')
    details.locator('summary').click()
    details.locator('[data-choice="glutes"]').click()
    check('техника: интерактивная схема внутри исходного окна','glutes',details.locator('.vr-muscles').get_attribute('data-active'))
    check('техника: текстовые подсказки сохранены',3,p.locator('.how-copy li').count())
    p.keyboard.press('Escape')
    p.locator('.how-dlg').wait_for(state='hidden')
    p.evaluate('Tehnika.open("planka","Планка на предплечьях",document.getElementById("wGen"))')
    p.wait_for_function('!document.querySelector(".how-dlg .vr-technique-details")')
    check('техника: подсветка приседа не переносится на планку',0,p.locator('.how-dlg .vr-technique-details').count())
    p.keyboard.press('Escape')
    ctx.close()

def desktop_layout(browser):
    for width in (1024,1200,1440,1920):
        ctx=browser.new_context(viewport={'width':width,'height':900},service_workers='block',reduced_motion='reduce')
        only_local(ctx)
        p=fresh(ctx,'index.html')
        p.evaluate('document.fonts.ready')
        check(f'ПК {width}: все пункты шапки внутри экрана',True,p.evaluate("""()=>[...document.querySelectorAll('.bar .w > :not(.menu-btn),.bar .dd-btn')].filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=document.documentElement.clientWidth+1})"""))
        check(f'ПК {width}: фото целиком в своей колонке',True,p.evaluate("""()=>{const e=document.querySelector('.hero-photo img'),a=e.getBoundingClientRect(),b=e.closest('figure').getBoundingClientRect();return getComputedStyle(e).objectFit==='contain' && a.height<=b.height+1 && a.width<=b.width+1}"""))
        check(f'ПК {width}: биография и портрет выровнены по началу',True,p.evaluate("""()=>{const a=document.querySelector('#about .at-profile-photo').getBoundingClientRect(),b=document.querySelector('#about .about-text > p').getBoundingClientRect();return Math.abs(a.top-b.top)<=16 && a.right<=b.left && a.width<=390}"""))
        check(f'ПК {width}: тест и все 24 инструмента',24,p.locator('#tools .cat').count())
        p.locator('.bar .dd-btn').first.click()
        p.locator('#dd-me').wait_for(state='visible')
        p.keyboard.press('Escape')
        p.locator('#dd-me').wait_for(state='hidden')
        check(f'ПК {width}: без ошибок JS',[],p._errors)
        if width in (1440,1920):p.screenshot(path=str(OUT/f'desktop-{width}.png'))
        ctx.close()

def seasonal(browser):
    from datetime import datetime, timezone
    for width in (320,390,700,1366):
        ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce')
        only_local(ctx)
        p=ctx.new_page()
        p.clock.set_fixed_time(datetime(2026,12,30,12,tzinfo=timezone.utc))
        p.goto(BASE+'index.html')
        p.locator('.at-holiday-sprig').wait_for(state='visible')
        p.wait_for_function('document.querySelector(".at-holiday-sprig").naturalWidth>0')
        p.evaluate('document.fonts.ready')
        check(f'Новогодний декор {width}: три снежинки и пять огоньков',(3,5),(p.locator('.at-holiday-snow').count(),p.locator('.at-holiday-light').count()))
        check(f'Новогодний декор {width}: не перехватывает нажатия',True,p.locator('.at-holiday').evaluate('(e)=>[e,...e.querySelectorAll("*")].every(n=>getComputedStyle(n).pointerEvents==="none")'))
        check(f'Новогодний декор {width}: без переполнения',True,p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        if width in (390,700):p.screenshot(path=str(OUT/f'holiday-{width}.png'))
        # Period ends at 00:00 Moscow on 15 January; no decoration or layout change after.
        p.clock.set_fixed_time(datetime(2027,1,14,21,tzinfo=timezone.utc))
        p.reload()
        check(f'Новогодний декор {width}: автоматически отключён',0,p.locator('.at-holiday').count())
        check(f'Новогодний декор {width}: снята тема',False,p.evaluate('document.documentElement.classList.contains("at-newyear")'))
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('ALENAFIT_CHROMIUM'))
        test(browser)
        seasonal(browser)
        desktop_layout(browser)
        browser.close()
    passed=sum(ok for ok,*_ in RESULTS)
    print(f'Графический слой: {passed} из {len(RESULTS)} проверок пройдены')
    raise SystemExit(0 if passed==len(RESULTS) else 1)
