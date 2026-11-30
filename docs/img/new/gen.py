from PIL import Image, ImageDraw
W,H=64,80
def bust(skin,shade,hair,hs,cloth,cloth2,expr,acc=None,seed=0):
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
    O=(32,24,24,255)
    # shoulders / body
    d.polygon([(4,80),(6,62),(16,55),(48,55),(58,62),(60,80)],fill=cloth,outline=O)
    d.polygon([(4,80),(6,66),(14,62),(14,80)],fill=cloth2)
    d.polygon([(60,80),(58,66),(50,62),(50,80)],fill=cloth2)
    # neck
    d.rectangle([26,46,38,58],fill=shade,outline=O)
    d.polygon([(24,55),(32,66),(40,55)],fill=(240,240,235,255),outline=O)
    # collar color
    d.polygon([(24,55),(32,66),(28,58)],fill=cloth2);d.polygon([(40,55),(32,66),(36,58)],fill=cloth2)
    # hair back
    if hs in('bob','bun','long'): d.rounded_rectangle([11,10,53,52 if hs!='bun' else 40],radius=14,fill=hair,outline=O)
    # head
    d.rounded_rectangle([16,14,48,50],radius=12,fill=skin,outline=O)
    d.rectangle([14,30,16,38],fill=skin,outline=O);d.rectangle([48,30,50,38],fill=skin,outline=O)
    # hair front
    if hs=='bob': d.polygon([(14,34),(14,16),(32,8),(50,16),(50,34),(46,24),(32,19),(20,24)],fill=hair,outline=O)
    if hs=='short': d.polygon([(15,28),(15,18),(32,9),(49,18),(49,28),(44,21),(32,17),(20,21)],fill=hair,outline=O)
    if hs=='bun':
        d.ellipse([24,2,40,14],fill=hair,outline=O);d.polygon([(15,30),(15,18),(32,10),(49,18),(49,30),(44,22),(32,18),(20,22)],fill=hair,outline=O)
    if hs=='cap':
        d.pieslice([14,6,50,38],180,360,fill=hair,outline=O);d.rectangle([13,21,51,25],fill=hair,outline=O);d.polygon([(30,22),(56,22),(55,27),(30,27)],fill=(200,130,20,255),outline=O)
    # face
    e=expr
    ey=33
    for cx in(25,39):
        if e.get('eyes')=='happy':  # ^ ^
            d.arc([cx-4,ey-3,cx+4,ey+4],200,340,fill=O,width=2)
        elif e.get('eyes')=='wide':
            d.rectangle([cx-3,ey-3,cx+3,ey+3],fill=(255,255,255,255),outline=O);d.rectangle([cx-1,ey-1,cx+1,ey+1],fill=O)
        else:
            d.rectangle([cx-3,ey-2,cx+3,ey+2],fill=(255,255,255,255),outline=O);d.rectangle([cx-1,ey-1,cx+1,ey+1],fill=O)
    by=ey-7
    if e.get('brow')=='up': 
        d.line([(21,by-1),(29,by-2)],fill=O,width=2);d.line([(35,by-2),(43,by-1)],fill=O,width=2)
    elif e.get('brow')=='mad':
        d.line([(21,by-3),(29,by+1)],fill=O,width=2);d.line([(35,by+1),(43,by-3)],fill=O,width=2)
    else:
        d.line([(21,by),(29,by)],fill=O,width=2);d.line([(35,by),(43,by)],fill=O,width=2)
    d.line([(32,36),(31,41),(33,41)],fill=shade)   # nose
    m=e.get('mouth')
    if m=='smile': d.arc([26,38,38,45],15,165,fill=O,width=2)
    elif m=='grin': d.chord([26,41,38,48],0,180,fill=(255,255,255,255),outline=O)
    elif m=='open': d.ellipse([28,42,36,49],fill=(120,40,40,255),outline=O)
    elif m=='smirk': d.line([(26,44),(36,44),(40,42)],fill=O,width=2)
    else: d.line([(27,44),(37,44)],fill=O,width=2)
    if e.get('blush'):
        d.ellipse([18,38,23,42],fill=(240,120,110,200));d.ellipse([41,38,46,42],fill=(240,120,110,200))
    if acc=='mustache': d.polygon([(24,40),(32,38),(40,40),(38,43),(32,41),(26,43)],fill=(30,30,36,255))
    if acc=='glasses':
        for cx in(25,39): d.rectangle([cx-5,ey-4,cx+5,ey+4],outline=O)
        d.line([(30,ey),(34,ey)],fill=O)
    if acc=='scarf': d.rectangle([20,53,44,59],fill=(220,90,60,255),outline=O)
    return im
specs=[
 dict(skin=(244,206,170,255),shade=(214,170,134,255),hair=(70,40,30,255),hs='bob',cloth=(60,130,150,255),cloth2=(40,95,115,255),expr=dict(eyes='happy',brow='up',mouth='smile',blush=1),acc='scarf'),
 dict(skin=(226,170,126,255),shade=(190,134,96,255),hair=(96,70,52,255),hs='short',cloth=(150,70,60,255),cloth2=(110,48,42,255),expr=dict(eyes='wide',brow='up',mouth='grin'),acc='mustache'),
 dict(skin=(246,214,184,255),shade=(216,178,146,255),hair=(200,200,205,255),hs='bun',cloth=(110,150,90,255),cloth2=(80,115,66,255),expr=dict(eyes='happy',brow='n',mouth='smile',blush=1),acc='glasses'),
 dict(skin=(236,190,150,255),shade=(200,150,112,255),hair=(230,170,40,255),hs='cap',cloth=(70,90,160,255),cloth2=(48,64,120,255),expr=dict(eyes='wide',brow='mad',mouth='smirk'),acc=None),
]
names=['밝은 아가씨','수염 아저씨','안경 할머니','모자 청년']
sheet=Image.new('RGBA',(W*6*4+50,H*6+20),(58,44,38,255))
for i,s in enumerate(specs):
    im=bust(**s);im.resize((W*6,H*6),Image.NEAREST).save(f'/home/user/claim-game/docs/img/new/n{i+1}.png')
    sheet.alpha_composite(im.resize((W*6,H*6),Image.NEAREST),(10+i*(W*6+10),10))
sheet.save('/home/user/claim-game/docs/img/new/sheet.png')
