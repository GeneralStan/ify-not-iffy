"""Figma "Sarge Landing Page" Features (4403:14442) -> playground-sims/sarge/svg/*.svg, ready to animate.
Roles are classes; the motion is playground-sims/sarge/timeline.ts. Run from the repo root."""
import re,json,copy,os
import xml.etree.ElementTree as E
N='http://www.w3.org/2000/svg'; E.register_namespace('',N); E.register_namespace('xlink','http://www.w3.org/1999/xlink')
D='my-portfolio-materials/sarge/figma/'; G=json.load(open(D+'glyphs.json'))
T=lambda t:f'{{{N}}}{t}'
def el(t,**a): return E.Element(T(t),{k.rstrip('_').replace('_','-'):str(v) for k,v in a.items()})
pathof=lambda svg:re.search(r' d="([^"]+)"',svg)[1]
size=lambda svg:tuple(map(float,re.search(r'width="([\d.]+)" height="([\d.]+)"',svg).groups()))
def load(k):
    r=E.fromstring(open(D+k+'.svg').read()); pm={c:p for p in r.iter() for c in p}
    return r,pm,(lambda i:next(e for e in r.iter() if e.get('id')==i))
def cls(e,c): e.set('class',c)
def swap(pm,old,new):
    p=pm[old]; p.insert(list(p).index(old),new); p.remove(old)
def glow(r,pm,find):
    """The card's inner glow becomes a static overlay, so nothing that moves is inside a filter."""
    f=find('Feature '); ref=f.attrib.pop('filter'); fid=ref[5:-1]; flt=find(fid)
    for fe in flt:
        if fe.get('in')=='SourceGraphic': fe.set('in','BackgroundImageFix')
    card=f[0][0]; o=copy.deepcopy(card); o.set('filter',ref); f.append(o); card.set('class','card')
def roll(x,y,col,final,kind,h,pad,fill):
    """A column of digits that rolls up to `final`; at rest the final digit sits exactly as in Figma."""
    g=el('g',class_='roll',data_h=h*final)
    for k in range(final+1):
        s=G[kind]['g'][str(k)]; w,hh=size(s); bottom=0 if str(k) in '124' else pad
        p=el('path',d=pathof(s),fill=fill,transform=f'translate({x+col-w/2+.2:.2f} {y-hh+(k-final)*h+(bottom if kind=="big" else 0):.2f})'); g.append(p)
    return g
def number(r,pm,find,id_,kind,ox,base,cols,h,fill,extra=None):
    old=find(id_); cid='clip-'+re.sub(r'\W','',id_)
    c=el('clipPath',id=cid); c.append(el('rect',x=ox-4,y=base-h+(8 if kind=='big' else 3.5),width=120,height=h-(6 if kind=='big' else 2))); r.append(c)
    wrap=el('g',clip_path=f'url(#{cid})')
    for col,f in cols: wrap.append(roll(ox,base,col,f,kind,h,.64,fill))
    g=el('g',class_='number'); g.append(wrap)
    if extra is not None: g.append(extra)
    swap(pm,old,g)
def arc(cx,cy,r,w,end,a,grad):
    import math
    x,y=cx+r*math.sin(math.radians(end)),cy-r*math.cos(math.radians(end))
    return el('path',d=f'M{cx} {cy+r}A{r} {r} 0 1 1 {x:.2f} {y:.2f}',fill='none',stroke=f'url(#{grad})',stroke_width=w,stroke_linecap='round',pathLength=1,class_=a)
def lin(r,i,x1,y1,x2,y2,stops):
    g=el('linearGradient',id=i,x1=x1,y1=y1,x2=x2,y2=y2,gradientUnits='userSpaceOnUse')
    for o,c,a in stops: g.append(el('stop',offset=o,stop_color=c,stop_opacity=a))
    r.append(g)
def save(r,k):
    used=set(re.findall(r'url\(#([^)]+)\)',E.tostring(r,encoding='unicode')))
    for e in r.iter():
        if e.get('id') and e.get('id') not in used: del e.attrib['id']
        for a in [a for a in e.attrib if a.startswith('data-figma') or a=='shape-rendering']: del e.attrib[a]
    s=E.tostring(r,encoding='unicode'); s=re.sub(r'(id="|url\(#)',lambda m:m[1]+f'sg-{k}-',s); s=re.sub(r'>\s+<','><',s)
    s=re.sub(r'\d+\.\d{3,}',lambda m:f'{float(m[0]):.2f}'.rstrip('0').rstrip('.'),s) if k!='x' else s
    open(f'playground-sims/sarge/svg/{k}.svg','w').write(s); print(k,len(s)//1024,'KB')

# ---- Expense Tracking
r,pm,f=load('expense'); glow(r,pm,f)
for grp in ('Total Expenses Bento','Frame 1000004017'): g=f(grp); ref=g.attrib.pop('filter'); g[0].set('filter',ref)
cls(f('Frame 1000004017'),'chart'); cls(f('y axis'),'axis'); cls(f('Frame 1000004056'),'row'); cls(f('Old Date Button'),'row'); 
for i,n in enumerate(('Frame 1000004055','Frame 1000004054','Frame 1000004053','Frame 1000004052')): cls(f(n),'tile')
for n in ('','_2','_3','_4'): cls(f('Frame 1000004022'+n),'icon')
for b in f('Histogram'): cls(b,'bar')
for c,(g,v,l,t,kind,alt) in {'blue':('Group 37261','Vector 137','Group 37260','$ 5,000_2','lab','$ 3,800'),'pink':('Group 37262','Vector 137_2','Group 37260_2','$ 2,700','lab2','$ 1,600')}.items():
    cls(f(g),'cursor '+c); cls(f(l),'label'); cls(f(t),'was'); m=re.match(r'M([\d.]+) ([\d.]+)',f(t).get('d')); s=G[kind]['g'][alt]; m2=re.search(r'd="M([\d.-]+) ([\d.-]+)',s)
    f(l).append(el('path',d=pathof(s),fill='white',class_='now',opacity=0,transform=f'translate({float(m[1])-float(m2[1]):.2f} {float(m[2])-float(m2[2]):.2f})'))
cls(f('Text Section'),'copy'); save(r,'expense')

# ---- Smart Invoice Management: the two bitmap screens redrawn as shapes (measured from the bitmaps)
r,pm,f=load('invoice'); glow(r,pm,f)
def screen(w,h,color,label):
    g=el('g'); g.append(el('rect',x=.75,y=.75,width=w-1.5,height=h-1.5,rx=w*.084,fill='#1B153D',stroke='#05040F',stroke_width=1.2))
    for x,y,ww,hh in ((.0754,.0632,.3855,.0796),(.5391,.0632,.3855,.0796),(.0754,.2084,.8492,.0867),(.0754,.3583,.8492,.0867),(.0754,.5105,.8492,.2155)): g.append(el('rect',class_='line',x=f'{x*w:.2f}',y=f'{y*h:.2f}',width=f'{ww*w:.2f}',height=f'{hh*h:.2f}',rx=f'{.037*w:.2f}',fill='#5A537E'))
    b=el('g',class_='button'); b.append(el('rect',x=f'{.0726*w:.2f}',y=f'{.8009*h:.2f}',width=f'{.8575*w:.2f}',height=f'{.1405*h:.2f}',rx=f'{.042*w:.2f}',fill=color))
    s=G['btn'][label]; sw,sh=size(s); z=.385*w/sw; b.append(el('path',d=pathof(s),fill='#fff',transform=f'translate({w/2-sw*z/2:.2f} {.8711*h-sh*z/2:.2f}) scale({z:.4f})')); g.append(b); return g
for id_,c,label,k in (('Schedule Invoice','#D88339','Schedule Time','back'),('Resolve invoice','#5E42E9','Resolve Invoice','front')):
    o=f(id_); w,h=float(o.get('width')),float(o.get('height')); pos=el('g',transform=f"{o.get('transform','')} translate({o.get('x')} {o.get('y')})"); s=screen(w,h,c,label); cls(s,k); pos.append(s); swap(pm,o,pos)
for e in list(r.iter()):
    for c in list(e):
        if c.tag in (T('pattern'),T('image')): e.remove(c)
[f('Vector 137').set(k,v) for k,v in (('stroke','#E5E4E4'),('stroke-width','1'),('stroke-linejoin','round'))]; cls(f('Group 37261'),'cursor purple'); cls(f('Group 37260'),'label'); cls(f('Group 37262'),'cursor orange'); cls(f('Group 37260_2'),'label'); cls(f('Text Section'),'copy'); save(r,'invoice')

# ---- 360 Financial Intelligence
r,pm,f=load('view360'); glow(r,pm,f)
for i,n in enumerate(('Mask group','Mask group_2','Mask group_3','Mask group_4')):
    for c in f(n).iter(T('circle')):
        if c.get('stroke'): cls(c,f'arc a{3-i}'); c.set('pathLength','1'); c.set('transform',f"rotate(180 {c.get('cx')} {c.get('cy')})")
for i,n in enumerate(('Cloud','Rent','Invoices','Cash','Group_2')):
    cls(f(n),f'node n{i}'); suf={'Rent':'','Invoices':'_2','Cash':'_3','Group_2':'_4','Cloud':'_5'}[n]; cls(f('Halo 1'+suf),'halo'); cls(f('Halo 2'+suf),'halo')
for i,n in enumerate(('Frame 1000004082_2','Frame 1000004083_2','Frame 1000004084','Frame 1000004085','Frame 1000004082')): cls(f(n),f'tag t{i}')
o=f('Ellipse 143'); lin(r,'donut',425,90,425,60,((0,'#A72A7B',0),(1,'#A72A7B',1))); swap(pm,o,arc(425.5,74,13.04,3.84,25,'donut','donut'))
l=el('circle',class_='light',cx=296.5,cy=79,r=2.6,fill='#fff',opacity=0); g=f('Group 37264'); g.insert(list(g).index(f('Mask group_4'))+1,l)
cls(f('Text Section'),'copy'); save(r,'view360')

# ---- Predictive Cash Flow
r,pm,f=load('cash'); glow(r,pm,f); g=f('Predictive Cashflow'); g[0].set('filter',g.attrib.pop('filter'))
f('Text Section').attrib.pop('filter',None)
for n in ('Frame 1000004056','Frame 1000004046','Frame 1000004046_3'): cls(f(n),'panel')
for n in ('Frame 1000004072','Frame 1000004074_2','Frame 1000004073'): cls(f(n),'seg')
for n in ('','_2','_3'): cls(f('Frame 1000003036'+n),'icon')
for i in (1,2,3,4): cls(f(f'Halo {i}'),'halo')
o=f('Ellipse 143'); lin(r,'ring',430,220,430,112,((0,'#007AFF',.12),(1,'#007AFF',1))); swap(pm,o,arc(430,160,57.2,6.6,21,'ring','ring'))
cls(f('Frame 1000004082'),'ai'); cls(f('Vector_6'),'stars')
full=pathof(G['big']['g']['57%']); pc='M'+'M'.join(full.split('M')[3:]); number(r,pm,f,'57%','big',394.22,154+28,((9.34,5),(30.66,7)),44,'#E5E4E4',el('path',d=pc,fill='#E5E4E4',transform='translate(394.22 154)'))
for id_,oy,cols in (('15',185,((1.8,1),(8.12,5))),('10',243.1,((1.8,1),(8.58,0))),('5',301.2,((2.92,5),))): number(r,pm,f,id_,'small',73.98,oy,cols,15,'white')
cls(f('Text Section'),'copy'); save(r,'cash')
