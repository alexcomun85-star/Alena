#!/usr/bin/env python3
"""Только внешний вид HTML Афиты на отдельном сервере. Не читает ключи и не меняет backend.
Запуск на сервере: sudo python3 apply_afita_unified.py
При первом изменении сохраняет точную копию HTML рядом, повторный запуск безопасен.
"""
from pathlib import Path
from datetime import datetime, timezone
import os
import re
import stat
import tempfile
import shutil
import argparse
STYLE_ID = 'afita-unified-ui-20261229'
CSS = """
:root{color-scheme:dark;--af-bg:#122b25;--af-surface:#203b33;--af-text:#f2f7f1;--af-muted:#b0c7bd;--af-line:#416054;--af-amber:#f7bc54;--af-sage:#9ec5a8}
html body{background:radial-gradient(ellipse at 100% 2%,#365d4b 0%,transparent 43%),linear-gradient(150deg,#112a23,#0d211d 85%)!important;color:var(--af-text)!important;font-family:'Golos Text',system-ui,sans-serif}
header h1,header p{color:var(--af-text)!important}
body .message{background:linear-gradient(146deg,rgba(198,237,218,.105),rgba(198,237,218,.035))!important;color:var(--af-text)!important;border:1px solid rgba(191,226,209,.22)!important;border-radius:19px;box-shadow:inset 0 1px 0 rgba(235,251,244,.07)}
body .message.user,body .user{background:#2b4c3d!important;border-color:#527362!important;color:var(--af-text)!important}
body #form{background:#122b25e8!important;border-color:#416054!important}
body #question,body #afit-member-form input{background:#142f27e8!important;color:var(--af-text)!important;border:1px solid #416054!important;border-radius:13px;caret-color:var(--af-amber)}
body #question::placeholder,body #afit-member-form input::placeholder{color:var(--af-muted)!important;opacity:1}
body #send,body #afit-member-form button{background:var(--af-amber)!important;color:#172a20!important;border-color:var(--af-amber)!important;border-radius:13px}
body #status,body #afit-quota,body #afit-member-status,body .afit-thinking{color:var(--af-muted)!important}
body #afit-member-panel{background:linear-gradient(146deg,#294a3e,#18332b)!important;border:1px solid #416054!important;border-radius:19px}
body #afit-member-panel h2{color:var(--af-text)!important}
body a{color:var(--af-amber)}
body :focus-visible{outline:2px solid var(--af-amber)!important;outline-offset:2px}
@media(prefers-reduced-transparency:reduce){html body{background:#122b25!important}body .message{background:#203b33!important}}
"""
def patch(source: str) -> str:
    for target in ('messages','question','form','send'):
        if not re.search(r'\bid=["\']'+target+r'["\']',source):
            raise ValueError(f'Не найден элемент {target}; HTML не изменён')
    closing='</body>' if source.lower().count('</body>')==1 else '</html>'
    if source.lower().count(closing)!=1:
        raise ValueError('Неожиданная структура HTML; файл не изменён')
    marker = re.compile(r'<style\s+id=["\']'+STYLE_ID+r'["\']\s*>.*?</style>\s*',re.S)
    cleaned=marker.sub('',source)
    idx=cleaned.lower().rindex(closing)
    return cleaned[:idx]+f'<style id="{STYLE_ID}">\n{CSS.strip()}\n</style>\n'+cleaned[idx:]
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--file',type=Path,default=Path('/var/www/alenafit-assistant/index.html'))
    parser.add_argument('--check',action='store_true',help='Проверить совместимость без записи')
    args=parser.parse_args()
    path=args.file
    if path.is_symlink() or not path.is_file():raise SystemExit('Ожидаемый HTML-файл не найден или является ссылкой.')
    old=path.read_text(encoding='utf-8')
    new=patch(old)
    if args.check:print('HTML совместим. Изменений нет.');return
    if old==new:print('Тема уже установлена.');return
    stamp=datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S-%f')
    st=path.stat()
    backup=path.with_name(path.name+'.before-unified-'+stamp)
    shutil.copy2(path,backup)
    fd,tmp=tempfile.mkstemp(prefix='.afita-theme-',dir=path.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as f:f.write(new)
        os.chmod(tmp,stat.S_IMODE(st.st_mode))
        if os.geteuid()==0:os.chown(tmp,st.st_uid,st.st_gid)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
    print('Оформление обновлено; серверный код и API-ключ не изменены.')
    print('Резервная копия:',backup)
if __name__=='__main__':main()
