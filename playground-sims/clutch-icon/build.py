import cv2,numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
S='/private/tmp/claude-501/-Users-ifeanyi-ify-not-iffy/dd4faf94-d097-4a3c-bfdf-e2e53aecac70/scratchpad/'
home=Image.open(S+'home/p1.png').convert('RGB'); k=1206/920; box=lambda x,y,X,Y:tuple(round(v*k) for v in(x,y,X,Y))
# 1. wallpaper: the screenshot with its widgets, icons, labels and status bar filled in (top half is all that shows)
m=np.zeros((2622,1206),np.uint8)
for b in((40,190,455,640),(470,190,880,640),(55,655,230,865),(268,655,440,865),(480,655,655,865),(690,655,865,865),(55,885,230,1095),(268,885,440,1095),(480,885,655,1095),(690,885,865,1095),(100,50,240,105),(310,25,610,122),(650,50,850,100)):
    x,y,X,Y=box(*b); m[y:Y,x:X]=255
a=cv2.cvtColor(np.array(home),cv2.COLOR_RGB2BGR); q=4; s=cv2.resize(a,(1206//q,2622//q),interpolation=cv2.INTER_AREA); f=cv2.inpaint(s,cv2.resize(m,(1206//q,2622//q),interpolation=cv2.INTER_NEAREST),9,cv2.INPAINT_TELEA); f=cv2.GaussianBlur(cv2.resize(f,(1206,2622),interpolation=cv2.INTER_CUBIC),(0,0),26); soft=cv2.GaussianBlur(m,(0,0),24)[...,None]/255.
w=Image.fromarray(cv2.cvtColor((a*(1-np.clip(soft*1.9,0,1))+f*np.clip(soft*1.9,0,1)).astype(np.uint8),cv2.COLOR_BGR2RGB))
# 2. icons: cut with the iOS icon mask (the owner's icon's own alpha), from the screenshot
icon=Image.open('/private/tmp/claude-501/-Users-ifeanyi-ify-not-iffy/dd4faf94-d097-4a3c-bfdf-e2e53aecac70/images/19.webp').convert('RGBA'); Z=4
P=193; mask=Image.open(S+'icon.png').getchannel('A')
cut={n:home.crop((round(x*k),round(y*k),round(x*k)+P,round(y*k)+P)) for n,x,y in(('Photos',281,665),('Reminders',494,665),('News',705,665),('Maps',69,895),('Health',281,895),('Wallet',494,895),('Settings',705,895))}
W,H=1206,1300; scr=w.crop((0,0,W,H)).resize((W*Z,H*Z),Image.LANCZOS).convert('RGBA'); F=lambda n,wt:(lambda f:(f.set_variation_by_axes([n if False else 28,wt]) if False else None,f)[1])(ImageFont.truetype('/System/Library/Fonts/SFNS.ttf',n))
def font(px,wt):
    f=ImageFont.truetype('/System/Library/Fonts/SFNS.ttf',px)
    try:
        ax=f.get_variation_axes(); f.set_variation_by_axes([{'Weight':wt,'Width':100,'Optical Size':28}.get((x['name'].decode() if isinstance(x['name'],bytes) else x['name']),x['default']) for x in ax])
    except Exception as e: print(e)
    return f
def text(t,cx,cy,px,wt,shadow=True):
    d=Image.new('RGBA',scr.size,(0,0,0,0)); f=font(px*Z,wt); g=ImageDraw.Draw(d)
    if shadow: g.text((cx*Z,cy*Z+Z*2),t,font=f,fill=(0,0,0,150),anchor='mm'); d=d.filter(ImageFilter.GaussianBlur(Z*4)); g=ImageDraw.Draw(d)
    g.text((cx*Z,cy*Z),t,font=f,fill=(255,255,255,255),anchor='mm'); scr.alpha_composite(d)
X=[round(v*k) for v in(69,281,494,705)]; Y=[268,570,872]
grid=[['Clutch','Photos','Reminders','News'],['Maps','Health','Wallet','Settings']]
for r,row in enumerate(grid):
    for c,n in enumerate(row):
        im=icon if n=='Clutch' else cut[n]; im=im.resize((P*Z,P*Z),Image.LANCZOS).convert('RGBA')
        if n!='Clutch': im.putalpha(mask.resize((P*Z,P*Z),Image.LANCZOS))
        scr.alpha_composite(im,(X[c]*Z,Y[r]*Z)); text('Clutch Steps' if n=='Clutch' else n,X[c]+P/2,Y[r]+P+38,34,510)
text('9:41',222,98,51,600,False)
# 3. our own phone frame (src/lib/device.ts, sage, rendered at 3x), over the screen
bz=Image.open(S+'r2/sage.png').convert('RGBA'); B=bz.crop((0,0,1350,H+69)).resize((1350*Z,(H+69)*Z),Image.LANCZOS)
ph=Image.new('RGBA',B.size,(0,0,0,0)); al=bz.getchannel('A'); hole=np.array(al.crop((0,0,1350,H+69))); ff=(hole<250).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(ff); inner=(lab==lab[900,675]).astype(np.uint8)*255; inner=cv2.dilate(inner,np.ones((5,5))); im=Image.fromarray(inner).resize(B.size,Image.LANCZOS)
lay=Image.new('RGBA',B.size,(0,0,0,0)); lay.paste(scr,(72*Z,69*Z)); ph.paste(lay,(0,0),im); ph.alpha_composite(B)
def still(W2,H2,width_px,x,y,out):
    z=width_px/1350; pw=round(1350*z); hh=round(B.height/Z*z); p=ph.resize((pw,hh),Image.LANCZOS); o=Image.new('RGBA',(W2,H2),(243,230,216,255)); sh=Image.new('RGBA',o.size,(0,0,0,0)); sh.paste(Image.new('RGBA',p.size,(70,45,20,70)),(x+10,y+26),p.getchannel('A')); sh=sh.filter(ImageFilter.GaussianBlur(40)); o.alpha_composite(sh); t=Image.new('RGBA',o.size,(0,0,0,0)); t.paste(p,(x,y)); o.alpha_composite(t); o.convert('RGB').save(out,'WEBP',quality=92,method=6); print(out,o.size,'phone px',pw,hh)
still(1812,1560,2280,430,290,'public/playground/clutch-icon.webp'); still(692,1048,1240,100,200,'public/playground/clutch-icon-phone.webp')
