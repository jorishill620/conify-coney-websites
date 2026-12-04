#!/usr/bin/env python3
"""Draft 3rdRisk hero with an interactive world map. Run: python3 build.py -> index.html"""
import json, os
HERE=os.path.dirname(os.path.abspath(__file__))
# coarse land outlines (lon,lat), only used to place the dots
LAND=[
 [(-168,66),(-162,70),(-140,70),(-125,70),(-95,72),(-82,70),(-95,62),(-92,57),(-82,53),(-80,62),(-70,61),(-56,52),(-66,45),(-70,43),(-75,36),(-81,31),(-80,25),(-84,30),(-97,28),(-97,22),(-90,21),(-87,21),(-88,16),(-83,9),(-78,8),(-86,12),(-95,16),(-105,20),(-110,24),(-117,32),(-124,40),(-124,48),(-135,58),(-150,60),(-165,55),(-158,58),(-166,61)],
 [(-55,60),(-45,60),(-20,70),(-18,78),(-60,78),(-70,77),(-55,70)],
 [(-78,8),(-62,10),(-50,1),(-35,-6),(-39,-15),(-41,-22),(-49,-28),(-58,-38),(-65,-42),(-68,-52),(-74,-52),(-72,-38),(-70,-18),(-81,-6),(-80,1)],
 [(-9,37),(-9,43),(-2,44),(-5,48),(2,51),(5,53),(9,54),(8,57),(10,56),(11,54),(19,55),(24,57),(24,59),(30,60),(23,60),(21,63),(25,66),(22,66),(17,61),(19,60),(16,56),(12,56),(10,59),(5,59),(5,62),(15,69),(26,71),(40,68),(45,68),(60,69),(70,73),(90,76),(110,74),(130,72),(130,43),(125,40),(121,40),(118,39),(122,37),(121,31),(117,23),(108,21),(106,19),(109,12),(105,9),(100,13),(99,10),(104,1),(98,8),(98,16),(94,16),(90,22),(87,21),(80,15),(77,8),(73,17),(70,21),(66,25),(57,26),(48,30),(51,24),(56,25),(60,22),(52,17),(43,13),(39,20),(33,28),(32,31),(35,32),(36,36),(28,37),(26,40),(23,38),(22,37),(19,42),(13,45),(18,40),(16,38),(12,42),(8,44),(3,43),(0,39),(-2,37),(-6,36)],
 [(-6,50),(1,51),(2,53),(-2,56),(-2,58),(-5,58),(-6,55),(-3,54),(-5,52)],
 [(-10,52),(-6,52),(-6,55),(-10,54)],
 [(-24,65),(-14,65),(-15,66),(-22,66)],
 [(-17,15),(-17,21),(-10,30),(-6,36),(3,37),(10,37),(11,33),(20,31),(25,32),(33,31),(35,24),(39,16),(43,11),(51,12),(48,5),(40,-3),(41,-15),(35,-21),(32,-28),(27,-34),(18,-34),(12,-18),(14,-11),(9,-1),(9,4),(-8,4),(-13,9)],
 [(44,-25),(47,-25),(50,-16),(49,-12),(44,-17)],
 [(80,6),(82,7),(80,10)],
 [(95,5),(105,-6),(102,-4)],[(105,-6),(115,-8),(106,-7)],[(109,1),(117,7),(119,1),(116,-4),(110,-3)],[(120,18),(122,18),(126,7),(122,13)],
 [(114,-22),(122,-18),(130,-15),(130,-32),(115,-34)],
]
def inside(x,y,p):
    r=False;j=len(p)-1
    for i in range(len(p)):
        xi,yi=p[i];xj,yj=p[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: r=not r
        j=i
    return r
S=4.4; W=1320; H=600
def xy(lon,lat): return ((lon+170)*S,(78-lat)*S)
d=[]
row=0;lat=77.0
while lat>-57:
    lon=-169+(1.1 if row%2 else 0)
    while lon<130:
        if any(inside(lon,lat,p) for p in LAND):
            x,y=xy(lon,lat); d.append("M%.1f %.1fh0"%(x,y))
        lon+=2.2
    lat-=1.95;row+=1
# Fictional example suppliers (names follow the ecosystem visual on the 3rdRisk page)
P={ # id: name, category, place, lon, lat, level, dora, note, subs
 "org":["Jouw organisatie","","Amsterdam",5,52,"org",False,"",[]],
 "nim":["Nimbus Cloud B.V.","Cloudplatform","Dublin",-8,53,"high",True,"SOC 2 Type II ontvangen. AI heeft het rapport gelezen: 2 uitzonderingen in toegangsbeheer.",["dv"]],
 "dv": ["DataVault GmbH","Dataopslag · subverwerker","Warschau",21,52,"mid",True,"Subverwerker van meerdere leveranciers.",["rek"]],
 "log":["Logistiek Noord","Logistiek","Stockholm",18,63,"low",False,"Assessment afgerond.",[]],
 "kas":["Kasstroom Processing","Betaalverwerking","Madrid",-4,40,"mid",True,"Exitplan wacht op herbeoordeling.",["dv"]],
 "cla":["Claimdesk Services","Schadeafhandeling","Pune",74,19,"low",False,"Assessment loopt, deadline over 9 dagen.",["dv"]],
 "wol":["Wolkbaan Hosting","Hosting","Virginia",-78,38,"low",True,"ISO 27001-certificaat geldig.",[]],
 "rml":["Rekenlab ML","Machine learning","San Francisco",-120,38,"mid",False,"ISO 27001-certificaat verlopen.",[]],
 "cod":["Codekluis","Broncodebeheer","São Paulo",-47,-23,"low",True,"Geen open punten.",[]],
 "rek":["Rekhal Datacenters","Datacenter · subverwerker","Singapore",104,2,"low",True,"Vierde partij: levert aan DataVault.",[]],
}
pins=[]
for k,v in P.items():
    x,y=xy(v[3],v[4]); P[k]={"n":v[0],"c":v[1],"p":v[2],"x":round(x,1),"y":round(y,1),"l":v[5],"dora":v[6],"note":v[7],"subs":v[8]}
tpl=open(os.path.join(HERE,"template.html"),encoding="utf-8").read()
open(os.path.join(HERE,"index.html"),"w",encoding="utf-8").write(tpl.replace("__DOTS__","".join(d)).replace("__DATA__",json.dumps(P,ensure_ascii=False)))
print(len(d),"dots")
