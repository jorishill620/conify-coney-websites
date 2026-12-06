#!/usr/bin/env python3
"""Draft: the Raycast-style homepage with the Conify icon in 3D above the headline.
Run: python3 ../../_partials/build.py && python3 ../raycast-draft/build.py && python3 build.py"""
import os, re
HERE=os.path.dirname(os.path.abspath(__file__))
s=open(os.path.join(HERE,"..","raycast-draft","index.html"),encoding="utf-8").read()
s=re.sub(r'((?:href|src)=")(rc\.(?:css|js)|index\.html|3rdrisk\.html)',r'\1../raycast-draft/\2',s)
s=re.sub(r'<title>.*?</title>','<title>Voorstel: homepage met 3D-logo</title>',s,count=1)
stamp=lambda f:int(os.path.getmtime(os.path.join(HERE,f)))
s=s.replace("</head>",'<link rel="stylesheet" href="logo3d.css?v=%d">\n</head>'%stamp("logo3d.css"),1)
s=s.replace("</head>",'<link rel="stylesheet" href="blueprint.css?v=%d">\n</head>'%stamp("blueprint.css"),1)
# decorative: the logo is already named in the navigation, so no new text
art=('<div class="l3d" aria-hidden="true"><canvas></canvas>'
     '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38.8" fill="none" stroke="#212c56" stroke-width="22.4"/>'
     '<circle cx="50" cy="50" r="14.4" fill="#fcc00a"/></svg></div>')
s,n=re.subn(r'(<section class="tile tile--hero[^>]*>)',lambda m:m.group(1)+art,s,count=1)
assert n==1,"hero not found"
# the closing "Take control." block: the same object, big and without the outer ring
big=art.replace('class="l3d"','class="l3d l3d--big" data-ring="0"')
s,n=re.subn(r'(<section class="final[^>]*>)',lambda m:m.group(1)+big,s,count=1)
assert n==1,"closing section not found"
s=s.replace("</body>",'<script src="logo3d.js?v=%d"></script>\n</body>'%stamp("logo3d.js"),1)
s=s.replace("</body>",'<script src="blueprint.js?v=%d"></script>\n</body>'%stamp("blueprint.js"),1)
open(os.path.join(HERE,"index.html"),"w",encoding="utf-8").write(s)
print("ok")
