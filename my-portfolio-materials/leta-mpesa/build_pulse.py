import cv2, numpy as np
from PIL import Image, ImageSequence
S='/private/tmp/claude-501/-Users-ifeanyi-ify-not-iffy/dd4faf94-d097-4a3c-bfdf-e2e53aecac70/scratchpad'
GIF='/Users/ifeanyi/ify-not-iffy/my-portfolio-materials/leta-mpesa/Searching for drivers (no bg) copy.gif'
base=np.array(Image.open(f'{S}/raw/edge-2-2a.png').convert('RGBA')).astype(np.float32)
base[...,:3]=base[...,:3]*(base[...,3:]/255)+254*(1-base[...,3:]/255); base[...,3]=255
warp=cv2.cvtColor(cv2.imread(f'{S}/warp.png'),cv2.COLOR_BGR2RGB).astype(np.float32)
cx,cy=510.6,595.0
# sheet top: first row below the pulse where column x=600 turns into the sheet (near-white, low variance)
col=base[560:660,600,:3].mean(axis=1); 
sheet=None
for i in range(len(col)-6):
    if all(base[560+i+j,560:640,:3].mean()>246 for j in range(5)): sheet=560+i; break
print('sheet top', sheet)
H,W=base.shape[:2]
yy,xx=np.mgrid[0:H,0:W]
r=np.hypot(xx-cx,yy-cy)
# 1. ring-free map: the aligned still inside r<=58, feathered over 6px, above the sheet
m=np.clip((60-r)/6,0,1)*(yy<sheet)
clean=base.copy(); clean[...,:3]=base[...,:3]*(1-m[...,None])+warp*m[...,None]
# pin mask (blue sender pin ~ (415,593)): keep it above the rings
pin=((np.hypot(xx-415,yy-590)<17)|((abs(xx-415)<7)&(yy>590)&(yy<612)))&(yy<sheet)
# 2. the overlay rect
x0,y0,x1,y1=400,486,622,sheet
fr=[f.convert('RGBA') for f in ImageSequence.Iterator(Image.open(GIF))]
durs=[f.info.get('duration',40) for f in ImageSequence.Iterator(Image.open(GIF))]
s=1/3; gw,gh=fr[0].size; gc=(490.5,348.5)
out=[]
for f in fr:
    g=f.resize((round(gw*s),round(gh*s)),Image.LANCZOS)
    layer=Image.new('RGBA',(W,H),(0,0,0,0))
    layer.alpha_composite(g,(round(cx-gc[0]*s),round(cy-gc[1]*s)))
    L=np.array(layer).astype(np.float32); a=L[...,3:]/255
    a=a*(yy<sheet)[...,None]*(~pin)[...,None]
    comp=clean[...,:3]*(1-a)+L[...,:3]*a
    out.append(Image.fromarray(comp[y0:y1,x0:x1].clip(0,255).astype(np.uint8)))
out[0].save(f'{S}/finding-drivers.webp',save_all=True,append_images=out[1:],duration=durs,loop=0,quality=88,method=6)
out[30].save(f'{S}/finding-drivers-still.webp',quality=90,method=6)
# the base box image with the static rings removed (what shows before the animation loads)
Image.fromarray(clean[...,:3].clip(0,255).astype(np.uint8)).save(f'{S}/edge-2-2a-clean.png')
print('rect 2x',x0,y0,x1,y1,'-> css %', x0/2/1024*100, y0/2/400*100, (x1-x0)/2/1024*100, 'ratio', (x1-x0)/(y1-y0))
sheetimg=Image.new('RGB',((x1-x0)*4,(y1-y0)),'white')
for i,k in enumerate([0,12,24,53]): sheetimg.paste(out[k],(i*(x1-x0),0))
sheetimg.resize((sheetimg.width*2,sheetimg.height*2)).save(f'{S}/pulse-frames.png')
