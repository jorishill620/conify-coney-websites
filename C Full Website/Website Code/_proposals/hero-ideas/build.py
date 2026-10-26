import re,os
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.normpath(os.path.join(here,'..','..'))
t=open(os.path.join(here,'template.html'),encoding='utf8').read()
def part(n):
    s=open(os.path.join(root,'_partials','renders',n+'.html'),encoding='utf8').read()
    s=re.sub(r'<!--.*?-->','',s,count=1,flags=re.S)           # header comment
    s=re.sub(r'([\("\'])assets/',r'\1../../assets/',s)
    return s.strip()
for k,n in [('@@DILIGENT@@','diligent'),('@@3RDRISK@@','3rdrisk'),('@@POLICY@@','policy')]:
    assert k in t; t=t.replace(k,part(n))
desk=open(os.path.join(root,'_partials','viz','desk-3rdrisk.html'),encoding='utf8').read()
desk=re.sub(r'<!--#include viz/desk-room.html-->',lambda m:open(os.path.join(root,'_partials','viz','desk-room.html'),encoding='utf8').read(),desk)
desk=re.sub(r'<!--(?!#).*?-->','',desk,flags=re.S)
assert '<!--#' not in desk,'unexpanded include'
t=t.replace('@@DESK@@',desk)
open(os.path.join(here,'hero-ideas.html'),'w',encoding='utf8').write(t)
print(len(t))
