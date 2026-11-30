import numpy as np
from PIL import Image
W,H=84,76
def sm(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
yy,xx=np.mgrid[0:H,0:W].astype(float)
def gauss(cx,cy,sx,sy,a): return a*np.exp(-(((xx-cx)/sx)**2+((yy-cy)/sy)**2))
def blur(a):
    p=np.pad(a,1,mode='edge');return sum(p[i:i+a.shape[0],j:j+a.shape[1]] for i in range(3) for j in range(3))/9
def shade(hf,L=(-.5,-.55,.7),th=(.12,.4,.64)):
    hf=blur(hf);gy,gx=np.gradient(hf);n=np.stack([-gx*2.2,-gy*2.2,np.ones_like(hf)]);n/=np.linalg.norm(n,axis=0)
    l=np.array(L)/np.linalg.norm(L);s=(n*l[:,None,None]).sum(0)
    return (s>th[0]).astype(int)+(s>th[1])+(s>th[2])   # 0..3
def paint(img,mask,lv,ramp):
    for k in range(4):
        m=mask&(lv==k);img[m]=ramp[k]
def make(P):
    img=np.zeros((H,W,4),np.uint8)
    cx=42
    # ---- body
    by=np.clip((yy-52)/20,0,1)
    body=(yy>=55)&(np.abs(xx-cx)<(24+(yy-54)*1.6))
    hfb=np.sqrt(np.clip(1-((xx-cx)/48)**2,0,1))*10-np.abs(xx-cx)*0.05
    
    lvb=shade(hfb,th=(.35,.55,.8))
    paint(img,body,lvb,P['cloth'])
    if P.get('scarf'):
        sc=(yy>=48)&(yy<66)&(np.abs(xx-cx)<20-(66-yy)*0.0+ (yy-48)*.35)
        hs=np.sqrt(np.clip(1-((xx-cx)/24)**2,0,1))*8+gauss(cx,56,3,6,1.5)*np.sin(xx*.9)
        paint(img,sc,shade(hs),P['scarf'])
    # ---- neck
    neck=(yy>=44)&(yy<60)&(np.abs(xx-cx)<8.5)
    hn=np.sqrt(np.clip(1-((xx-cx)/9)**2,0,1))*5
    ln=shade(hn,th=(.3,.5,.9));ln=np.minimum(ln,2)
    ln=np.where(yy<51,np.minimum(ln,1),ln)   # chin shadow
    paint(img,neck&~body|neck&(yy<55),ln,P['skin'])
    # ---- head height field
    rx,ry=P.get('rx',19),P.get('ry',23);cy=P.get('cy',29)
    dy=(yy-cy)/ry
    jaw=1-P.get('jaw',.28)*sm(.1,1,dy)
    nxn=(xx-cx)/(rx*jaw);d2=nxn**2+dy**2
    head=d2<1
    z=np.sqrt(np.clip(1-d2,0,1))
    hf=z*12
    ey=cy-1+P.get('eyeoff',0)
    hf+=gauss(cx,ey+7,2.3,5,2.2)          # nose
    hf+=gauss(cx-6,ey+9,4,3,.8)+gauss(cx+6,ey+9,4,3,.8) # cheeks
    hf+=gauss(cx,ey-5,10,2.2,1.4)         # brow ridge
    hf-=gauss(cx-6,ey,3.6,2,1.4)+gauss(cx+6,ey,3.6,2,1.4) # sockets
    hf+=gauss(cx,ey+17,5,2.2,1.5)         # chin
    hf+=gauss(cx,ey+13,6,1.4,1.2)         # lip
    lv=shade(hf)
    paint(img,head,lv,P['skin'])
    # ears
    for sx in(-1,1):
        ex=cx+sx*(rx*jaw.max()+0.5)
        em=((xx-ex)/2.6)**2+((yy-(ey+3))/4.2)**2<1
        paint(img,em&~head,np.where(sx<0,2,1)*np.ones_like(lv),P['skin'])
    # ---- hair
    hs=P.get('hair')
    if hs:
        kind=P['hs']
        hr=((xx-cx)/(rx+2.5))**2+((yy-(cy-3))/(ry+1))**2<1
        if kind=='short': hm=hr&(yy<ey-6-np.abs(xx-cx)*.08)&~((np.abs(xx-cx)<rx*.9)&(yy>ey-12+np.abs(xx-cx)*.35)) | (hr&(yy<ey+3)&(np.abs(xx-cx)>rx-1.5))
        elif kind=='bald': hm=hr&(yy<ey-6)&(np.abs(xx-cx)>rx*.88)&(yy>ey-8)
        elif kind=='bob': hm=(((xx-cx)/(rx+4.5))**2+((yy-(cy-1))/(ry+3))**2<1)&~((np.abs(xx-cx)<rx*.78)&(yy>ey-7+np.abs(xx-cx)*.28))&(yy<ey+22)
        elif kind=='bun': hm=hr&(yy<ey-7-np.abs(xx-cx)*.15)|(((xx-cx)/6)**2+((yy-(cy-ry-3))/5)**2<1)
        elif kind=='cap': hm=(hr&(yy<ey-8))|((yy>=ey-11)&(yy<ey-7)&(np.abs(xx-cx)<rx+5))
        elif kind=='slick': hm=hr&(yy<ey-8+np.abs(xx-cx)*.2)
        hh=np.sqrt(np.clip(1-(((xx-cx)/(rx+4))**2+((yy-(cy-3))/(ry+3))**2),0,1))*10+gauss(cx-5,cy-ry,6,2,1.5)
        lh=shade(hh)
        paint(img,hm&~(head&(yy>ey-5)&(np.abs(xx-cx)<rx*.8)),lh,hs)
        if kind=='cap':
            brim=(yy>=ey-9)&(yy<ey-6)&(xx>cx-rx-2)&(xx<cx+rx+8)
            paint(img,brim,np.ones_like(lh)*(1),P['cap2'])
    D=P['dark'];Lt=P['light'];sk=P['skin']
    def px(x,y,c):
        x=int(round(x));y=int(round(y))
        if 0<=x<W and 0<=y<H: img[y,x]=c
    def line(x0,y0,x1,y1,c,t=1):
        n=int(max(abs(x1-x0),abs(y1-y0)))+1
        for i in range(n+1):
            u=i/max(n,1);x=x0+(x1-x0)*u;y=y0+(y1-y0)*u
            for k in range(t): px(x,y+k,c)
    # eye sockets shading
    for sx in(-1,1):
        ex=cx+sx*7
        m=(((xx-ex)/5)**2+((yy-ey)/3)**2<1)&head
        img[m&(lv>=2)]=sk[1]
    e=P['expr']
    for sx in(-1,1):
        ex=cx+sx*7
        st=e.get('eyes','open')
        if st=='open':
            line(ex-3,ey,ex+3,ey,Lt);line(ex-3,ey+1,ex+3,ey+1,Lt)
            px(ex-1+(sx*0),ey,D);px(ex+(1 if sx<0 else 0),ey,D);px(ex-1,ey+1,D);px(ex,ey+1,D)
            line(ex-3,ey-1,ex+3,ey-1,D);line(ex-3,ey+2,ex+3,ey+2,sk[1])
        elif st=='sleepy':
            line(ex-3,ey,ex+3,ey,D,2)
        elif st=='happy':
            for k in range(-3,4): px(ex+k,ey+1-(1 if abs(k)<2 else 0),D)
            px(ex-3,ey+2,D) if False else None
        elif st=='wide':
            line(ex-3,ey-1,ex+3,ey-1,Lt);line(ex-3,ey,ex+3,ey,Lt);line(ex-3,ey+1,ex+3,ey+1,Lt)
            px(ex-1,ey,D);px(ex,ey,D);px(ex-1,ey-1,D);px(ex,ey-1,D)
            line(ex-3,ey-2,ex+3,ey-2,D)
    # brows
    br=e.get('brow','n')
    for sx in(-1,1):
        ex=cx+sx*7;ty=ey-4
        if br=='n': line(ex-4,ty,ex+4,ty,D)
        elif br=='mad': line(ex-4*sx*-1,ty-1 if sx<0 else ty+1,ex+4*sx*-1,ty+1 if sx<0 else ty-1,D) if False else line(ex-4,ty-1*(1 if sx>0 else -1)*-1*0+ (-1 if sx<0 else 1),ex+4,ty+(1 if sx<0 else -1),D,2)
        elif br=='up': line(ex-4,ty+(1 if sx<0 else 0),ex+4,ty+(0 if sx<0 else 1),D)
        elif br=='worry': line(ex-4,ty+(0 if sx<0 else 1),ex+4,ty+(1 if sx<0 else 0),D,2)
    # nose shadow
    px(cx-1,ey+9,sk[0]);px(cx+1,ey+9,sk[0]);px(cx,ey+10,sk[0])
    line(cx+2,ey+4,cx+2,ey+8,sk[1])
    # mouth
    my=ey+14;mo=e.get('mouth','flat');mw=P.get('mw',4)
    if mo=='flat': line(cx-mw,my,cx+mw,my,D)
    elif mo=='smile':
        line(cx-mw,my,cx+mw,my,D);px(cx-mw-1,my-1,D);px(cx+mw+1,my-1,D);line(cx-mw+1,my+1,cx+mw-1,my+1,sk[1])
    elif mo=='grin':
        line(cx-mw-1,my,cx+mw+1,my,D);line(cx-mw,my+1,cx+mw,my+1,Lt);line(cx-mw,my+2,cx+mw,my+2,D);px(cx-mw-2,my-1,D);px(cx+mw+2,my-1,D)
    elif mo=='frown':
        line(cx-mw,my,cx+mw,my,D);px(cx-mw-1,my+1,D);px(cx+mw+1,my+1,D)
    elif mo=='smirk':
        line(cx-mw,my+1,cx+mw-2,my+1,D);line(cx+mw-2,my,cx+mw+1,my-1,D)
    if e.get('blush'):
        for sx in(-1,1):
            m=(((xx-(cx+sx*9))/3)**2+((yy-(ey+9))/2)**2<1)&head
            img[m]=P['blush']
    acc=P.get('acc')
    if acc=='mustache':
        mm=(((xx-cx)/7)**2+((yy-(ey+11))/2.3)**2<1)|(((xx-cx)/4)**2+((yy-(ey+12))/2)**2<1)
        paint(img,mm,np.where(xx<cx,1,0)*np.ones_like(lv),P['hair'])
        line(cx-7,ey+12,cx-9,ey+13,P['hair'][0]);line(cx+7,ey+12,cx+9,ey+13,P['hair'][0])
    if acc=='beard':
        bm=head&(yy>ey+13)&(np.abs(xx-cx)<rx*.8)
        paint(img,bm,np.minimum(lv,2),P['hair'])
        line(cx-mw,my,cx+mw,my,D)
    if acc=='glasses':
        for sx in(-1,1):
            ex=cx+sx*7
            for k in range(-5,6): px(ex+k,ey-3,D);px(ex+k,ey+3,D)
            for k in range(-3,4): px(ex-5,ey+k,D);px(ex+5,ey+k,D)
        line(cx-2,ey-1,cx+2,ey-1,D)
    if acc=='wrinkle':
        for sx in(-1,1): line(cx+sx*9,ey+6,cx+sx*8,ey+11,sk[0])
        line(cx-6,ey-8,cx+6,ey-8,sk[1])
    return img
def ramp(*c): return [tuple(c_)+(255,) for c_ in c]
chars=[
 # 1 걱정 많은 중년 아주머니 (분홍 숄)
 dict(skin=ramp((92,52,46),(150,96,78),(204,148,116),(240,196,158)),hair=ramp((24,18,22),(48,34,38),(78,56,60),(104,78,82)),hs='bob',cloth=ramp((24,50,64),(40,84,104),(62,118,140),(92,150,168)),dark=(34,22,24,255),light=(238,232,214,255),expr=dict(eyes='open',brow='worry',mouth='frown'),blush=None,jaw=.32),
 # 2 수염 아저씨, 웃음
 dict(skin=ramp((70,52,34),(122,88,58),(176,132,92),(222,178,132)),hair=ramp((20,18,20),(40,34,34),(64,52,50),(90,76,70)),hs='short',cloth=ramp((70,24,24),(112,40,38),(156,64,56),(194,98,84)),dark=(30,20,18,255),light=(240,234,216,255),expr=dict(eyes='happy',brow='up',mouth='grin'),acc='mustache',rx=20,jaw=.2),
 # 3 안경 할머니
 dict(skin=ramp((84,68,64),(140,114,104),(190,162,146),(228,204,184)),hair=ramp((88,88,98),(138,138,148),(188,188,196),(226,226,232)),hs='bun',cloth=ramp((38,60,40),(62,96,62),(92,132,86),(128,166,114)),dark=(40,30,32,255),light=(246,242,230,255),expr=dict(eyes='happy',brow='n',mouth='smile'),acc='wrinkle',rx=18,jaw=.3,mw=4),
 # 4 모자 청년, 졸린 눈
 dict(skin=ramp((60,56,48),(110,100,80),(160,148,116),(204,192,152)),hair=ramp((92,56,12),(142,92,24),(190,132,38),(228,176,64)),hs='cap',cap2=ramp((110,66,12),(110,66,12),(150,92,18),(150,92,18)),cloth=ramp((26,34,70),(44,60,118),(66,88,160),(98,122,196)),dark=(30,26,24,255),light=(236,230,210,255),expr=dict(eyes='sleepy',brow='n',mouth='smirk'),rx=18,jaw=.26),
]
import sys
sheet=Image.new('RGBA',(W*4*4+50,H*4+20),(46,32,30,255))
for i,P in enumerate(chars):
    im=Image.fromarray(make(P),'RGBA');im.resize((W*4,H*4),Image.NEAREST).save(f'/home/user/claim-game/docs/img/new/pp{i+1}.png')
    sheet.alpha_composite(im.resize((W*4,H*4),Image.NEAREST),(10+i*(W*4+10),10))
sheet.save('/home/user/claim-game/docs/img/new/sheet2.png')
