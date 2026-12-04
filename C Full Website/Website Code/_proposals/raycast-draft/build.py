#!/usr/bin/env python3
"""Draft: homepage restyled after raycast.com. Takes the BUILT homepage (so every word stays
as it is) and layers rc.css / rc.js on top. Run: python3 ../../_partials/build.py && python3 build.py"""
import os, re
HERE=os.path.dirname(os.path.abspath(__file__)); SITE=os.path.join(HERE,"..","..")
s=open(os.path.join(SITE,"index.html"),encoding="utf-8").read()
s=re.sub(r'((?:src|href|poster|data-[\w-]+)=")(?=(?:assets|css|js)/|[a-z0-9-]+\.html)',r'\1../../',s)
s=s.replace("url(assets/","url(../../assets/")
s=s.replace("logos/conify-logo.png","logos/conify-logo-white.png")
s=re.sub(r'<title>.*?</title>','<meta name="robots" content="noindex"><title>Voorstel: homepage in Raycast-stijl</title>',s,1)
s=s.replace("</head>",'<link rel="stylesheet" href="rc.css">\n</head>',1)
s=re.sub(r'<body class="',r'<body class="rc ',s,1)
s=s.replace("</body>",'<script src="rc.js"></script>\n</body>',1)
open(os.path.join(HERE,"index.html"),"w",encoding="utf-8").write(s)
print("ok", s.count('class="tile '))
