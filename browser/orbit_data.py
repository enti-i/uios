"""Orbit URL handling and per-user history. No GTK dependencies."""
from pathlib import Path
from urllib.parse import urlsplit, quote_plus
import re
import sqlite3

def web_url(url):
    if not url or any(ord(c)<32 or c.isspace() or c=='\\' for c in url):
        return False
    try:
        p = urlsplit(url)
        return bool(p.scheme in ('http','https') and p.hostname and p.username is None
                    and '%' not in p.netloc and (p.port is None or p.port > 0))
    except ValueError:
        return False

def address(raw):
    s = raw.strip()
    if not s:
        return ''
    if web_url(s):
        return s
    if not any(c.isspace() for c in s):
        host = s.split('/')[0].split('?')[0].split('#')[0]
        if '.' in host or host.startswith(('localhost','[')):
            url = 'https://' + s
            if web_url(url):
                return url
        if re.match(r'^[A-Za-z][A-Za-z0-9+.-]*:',s) or '@' in host:
            raise ValueError('Enter an HTTP or HTTPS address without embedded credentials.')
    return 'https://duckduckgo.com/?q=' + quote_plus(s)

def download_path(folder, name):
    name = re.sub(r'[\x00-\x1f\x7f/\\\u202a-\u202e\u2066-\u2069]', '_', name or '').strip(' .')
    name = name.encode()[:190].decode(errors='ignore') or 'Download'
    dest = folder / name
    for i in range(1000):
        p = dest if i == 0 else dest.with_name(f'{dest.stem} ({i}){dest.suffix}')
        if not p.exists() and not p.is_symlink():
            return p
    raise FileExistsError('Too many files with the same name')

class Library:
    def __init__(self, path):
        self.db = sqlite3.connect(str(path))
        self.db.execute('CREATE TABLE IF NOT EXISTS pages (url TEXT PRIMARY KEY,title TEXT,star INTEGER,seen INTEGER)')
    def visit(self, url, title):
        if not web_url(url):
            return
        with self.db:
            self.db.execute('INSERT INTO pages VALUES (?,?,0,unixepoch()) ON CONFLICT(url) DO UPDATE SET title=excluded.title,seen=excluded.seen',(url,title or url))
            self.db.execute('DELETE FROM pages WHERE star=0 AND rowid IN (SELECT rowid FROM pages ORDER BY seen DESC,rowid DESC LIMIT -1 OFFSET 1000)')
    def starred(self,url):
        return bool(self.db.execute('SELECT 1 FROM pages WHERE url=? AND star=1',(url,)).fetchone())
    def toggle(self,url,title):
        if not web_url(url):
            return
        with self.db:
            self.db.execute('INSERT INTO pages VALUES (?,?,1,NULL) ON CONFLICT(url) DO UPDATE SET star=1-star',(url,title or url))
    def items(self,stars):
        where = 'star=1' if stars else 'seen IS NOT NULL'
        return self.db.execute('SELECT url,title FROM pages WHERE '+where+' ORDER BY seen DESC,rowid DESC').fetchall()
    def clear(self):
        with self.db:
            self.db.execute('DELETE FROM pages WHERE star=0')
            self.db.execute('UPDATE pages SET seen=NULL')
