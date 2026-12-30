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
STYLE_ID = 'afita-light-ui-20261230'
CSS = """
:root{color-scheme:only light!important;--af-bg:#faf7f1;--af-surface:#fffdf8;--af-text:#263e32;--af-muted:#596b5f;--af-line:#ded8ca;--af-amber:#f0b64f;--af-accent:#3c644b}
html,body{color-scheme:only light!important;background:var(--af-bg)!important;color:var(--af-text)!important;font-family:'Golos Text',system-ui,sans-serif}
header{background:transparent!important;color:var(--af-text)!important}header h1{color:var(--af-text)!important}header p,header small{color:var(--af-muted)!important}
#messages{scrollbar-color:#b0bcae var(--af-bg)}
body .message{background:var(--af-surface)!important;color:var(--af-text)!important;border:1px solid var(--af-line)!important;border-radius:16px;box-shadow:0 5px 15px #8270490d}
body .message.user,body .user{background:#e9eee4!important;color:var(--af-text)!important;border-color:#c7d3c3!important}
body .message a,body a{color:#315f46!important;text-decoration-color:#879e84}
body .message code,body .message pre{background:#f1ece2!important;color:#233a2f!important}
body #form{background:var(--af-bg)!important;border-color:var(--af-line)!important}
body #question,body #afit-member-form input{background:var(--af-surface)!important;color:var(--af-text)!important;border:1px solid #c6cfc0!important;border-radius:13px;caret-color:var(--af-accent)}
body #question::placeholder,body #afit-member-form input::placeholder{color:var(--af-muted)!important;opacity:1}
body #question:focus,body #afit-member-form input:focus{border-color:#a08044!important;outline:2px solid #b58a4340;outline-offset:2px}
body #send,body #afit-member-form button{background:var(--af-amber)!important;color:#263a2d!important;border:1px solid #d4a34f!important;font-weight:650}
body #send{width:44px!important;height:44px!important;min-width:44px;min-height:44px;padding:0!important;border-radius:50%!important;box-shadow:0 4px 10px #96622125}
body #send:disabled,body #afit-member-form button:disabled{opacity:.5}
body #status,body #afit-quota,body #afit-member-status,body .afit-thinking{color:var(--af-muted)!important}
body #afit-member-panel{background:#f5f1e7!important;border:1px solid var(--af-line)!important;border-radius:14px;padding:14px}
body #afit-member-panel h2{color:var(--af-text)!important}body #afit-member-panel p,body #afit-member-form label{color:var(--af-muted)!important}
body :focus-visible{outline:2px solid #a08044!important;outline-offset:2px}
@media(hover:hover){body #send:not(:disabled):hover,body #afit-member-form button:not(:disabled):hover{background:#f6c36b!important}}
@media(prefers-reduced-motion:no-preference){
 body .message{animation:afitaMessageIn 320ms cubic-bezier(.2,.65,.25,1) backwards}
 body #send,body #question,body #afit-member-form input{transition:background-color 180ms,border-color 180ms,box-shadow 180ms}
 @keyframes afitaMessageIn{from{opacity:.72;transform:translateY(6px)}to{opacity:1;transform:none}}
}
@media(prefers-reduced-motion:reduce){body .message,body #send,body #question,body #afit-member-form input{animation:none!important;transition:none!important}}
@media print{html,body,.message,.message.user{background:white!important;color:#233a2f!important}}
"""
def patch(source: str) -> str:
    for target in ('messages','question','form','send'):
        if not re.search(r'\bid=["\']'+target+r'["\']',source):
            raise ValueError(f'Не найден элемент {target}; HTML не изменён')
    closing='</body>' if source.lower().count('</body>')==1 else '</html>'
    if source.lower().count(closing)!=1:
        raise ValueError('Неожиданная структура HTML; файл не изменён')
    ids = '|'.join(map(re.escape,(STYLE_ID,'afita-site-theme-v1','afita-unified-ui-20261229')))
    marker = re.compile(r'<style\s+id=["\'](?:'+ids+r')["\']\s*>.*?</style>\s*',re.S)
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
