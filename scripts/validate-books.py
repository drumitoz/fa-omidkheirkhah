"""Validate the static online book, attribution, citations and local dependencies."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import re,json,subprocess
ROOT=Path(__file__).resolve().parents[1]
BOOK=ROOT/'books/ai-from-understanding-to-building/index.html'
class Parser(HTMLParser):
 def __init__(self,text):
  super().__init__();self.tags=[];self.ids=set();self.stack=[];self.feed(text);assert not self.stack,self.stack
 def handle_starttag(self,t,attrs):
  a=dict(attrs);self.tags.append((t,a))
  if 'id' in a:assert a['id'] not in self.ids;self.ids.add(a['id'])
  if t not in {'meta','link','img','input','br','hr','source','wbr'}:self.stack.append(t)
 def handle_startendtag(self,t,attrs):self.handle_starttag(t,attrs)
 def handle_endtag(self,t):assert self.stack.pop()==t,t
text=BOOK.read_text();p=Parser(text)
assert len([t for t,a in p.tags if t=='h1'])==1
assert {f'chapter-{n}' for n in range(1,27)} <= p.ids
assert {f'ref-{n}' for n in range(1,22)} <= p.ids
assert {'intro','glossary','answers','study-plan','worksheets','workshops','sources'} <= p.ids
for t,a in p.tags:
 assert 'download' not in a
 for attr in ['src','href']:
  if attr not in a:continue
  u=urlsplit(a[attr]);assert u.scheme not in ['javascript','data']
  if u.scheme or u.netloc:continue
  if u.path:
   target=(ROOT/u.path.lstrip('/')) if u.path.startswith('/') else (BOOK.parent/u.path)
   assert target.exists(),a[attr]
   assert target.suffix not in ['.pdf','.zip','.md'],a[attr]
  elif u.fragment:assert u.fragment in p.ids,u.fragment
assert len([1 for t,a in p.tags if t=='img' and a.get('src','').endswith('.svg')])==4
assert len([1 for t,a in p.tags if t=='details' and a.get('class')=='code-example'])==9
assert 'نویسنده: دکتر امید خیرخواه' in text
schema=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',text,re.S)[1]);assert schema['@type']=='Book' and schema['inLanguage']=='fa'
assert not re.search(r'\[م[۰-۹]+\]\(',text)
assert not list((ROOT/'books').rglob('*.pdf')) and not list((ROOT/'books').rglob('*.zip'))
subprocess.run(['node','--check',str(ROOT/'assets/books/reader.js')],check=True)
print('PASS: 26 chapters, 6 appendices, 21 references, 4 figures, 9 code/data examples, valid HTML/links/schema; no book PDF, ZIP or download control.')
