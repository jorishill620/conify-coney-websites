#!/usr/bin/env python3
"""Drafts: built pages restyled after raycast.com. Takes the BUILT pages (so every word stays as it is)
and layers rc.css / rc.js on top. Run: python3 ../../_partials/build.py && python3 build.py"""
import os, re
HERE=os.path.dirname(os.path.abspath(__file__)); SITE=os.path.join(HERE,"..","..")
PAGES={"index.html":"Voorstel: homepage in Raycast-stijl","3rdrisk.html":"Voorstel: 3rdRisk in Raycast-stijl"}
for page,title in PAGES.items():
    s=open(os.path.join(SITE,page),encoding="utf-8").read()
    def fix(m):  # drafted pages link to each other, everything else points back at the site
        attr,url=m.group(1),m.group(2)
        return attr+(url if url.split("#")[0].split("?")[0] in PAGES else "../../"+url)
    s=re.sub(r'((?:src|href|poster|data-[\w-]+)=")((?:(?:assets|css|js)/|[a-z0-9-]+\.html)[^"]*)',fix,s)
    s=s.replace("url(assets/","url(../../assets/")
    s=s.replace("logos/conify-logo.png","logos/conify-logo-white.png")
    s=re.sub(r'<title>.*?</title>','<meta name="robots" content="noindex"><title>%s</title>'%title,s,count=1)
    s=s.replace("</head>",'<link rel="stylesheet" href="rc.css?v=%d">\n</head>'%os.path.getmtime(os.path.join(HERE,"rc.css")),1)
    s=re.sub(r'<body class="',r'<body class="rc ',s,count=1)
    s=s.replace("</body>",'<script src="rc.js?v=%d"></script>\n</body>'%os.path.getmtime(os.path.join(HERE,"rc.js")),1)
    open(os.path.join(HERE,page),"w",encoding="utf-8").write(s)
    print("ok",page)
