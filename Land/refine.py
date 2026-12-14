from pathlib import Path
p=Path('film.py')
s=p.read_text().replace('1+.36*exp(-22*b)','1+(.048 if V else .075)*exp(-22*b)').replace('+.034*u','+.022*u').replace('8.48,9.22','8.54,9.04').replace('dz=Y*.56','dz=Y*.88').replace('u,2.05,2.36','u,1.92,2.27').replace('Y*.68*ease','Y*1.07*ease').replace('Y*.62*ease','Y*1.03*ease').replace('if u<2.33:','if u<2.27:').replace('if u>1.93:','if u>1.93:').replace('C+525,167','C+493,184').replace('C-123,163','C-112,163').replace('ax=C;ay=468;bx=C;by=1266;pw=808;ph=944','ax=C;ay=563;bx=C;by=1325;pw=787;ph=914').replace("1.91,103,773","1.91,212,773").replace("1,148,820","1,186,820").replace("w=830 if V","w=780 if V")
s=s.replace("a.text(s,C,y,h,'a',A if V and j==3 else K,w,scale=z,tracking=-.012)","""a.text(s,C,y,h,'a',A if V and j==3 else K,w,scale=z,tracking=-.012)
   if b<.09:
    strip=a.im[round(max(0,y-h*.49)*S):round((y+h*.49)*S)]
    cv.blur(strip,(1+int(18*S*exp(-36*b)),1),dst=strip)""")
p.write_text(s)
