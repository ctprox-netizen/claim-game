from PIL import Image, ImageDraw
W,H=64,56
def c(*a): return tuple(a)+(255,)
def R(d,x0,y0,x1,y1,col): d.rectangle([x0,y0,x1-1,y1-1],fill=col)
def P(d,pts,col): d.polygon(pts,fill=col)
def A():
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
    sk,sh,hi=c(150,176,120),c(110,136,92),c(190,208,150)
    hair=c(40,48,44);red,red2=c(150,52,54),c(108,36,40);K=c(36,28,28)
    P(d,[(4,56),(8,44),(20,40),(44,40),(56,44),(60,56)],red2)
    P(d,[(14,56),(18,44),(24,40),(40,40),(46,44),(50,56)],red)
    R(d,25,34,39,44,sh)                                   # neck
    R(d,18,10,46,36,sk);R(d,20,8,44,10,sk);R(d,20,36,44,38,sk)   # head block
    R(d,38,12,46,36,sh);R(d,38,36,44,38,sh)               # shadow side
    R(d,20,12,25,18,hi)                                   # light patch
    R(d,15,18,18,28,sk);R(d,46,18,49,28,sh)               # ears
    P(d,[(17,18),(18,8),(24,4),(40,4),(46,8),(47,18),(44,13),(32,10),(20,13)],hair)   # hair
    R(d,22,19,28,21,K);R(d,36,19,42,21,K)                 # brows
    R(d,24,23,27,26,K);R(d,37,23,40,26,K)                 # eyes
    R(d,31,25,34,29,sh)                                   # nose
    R(d,25,30,39,32,hair);R(d,23,31,25,33,hair);R(d,39,31,41,33,hair) # mustache
    R(d,28,33,36,35,c(236,230,214));R(d,28,35,36,36,K)    # smile w/ teeth
    return im
def B():
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
    sk,sh,hi=c(140,168,192),c(100,128,156),c(182,204,220)
    hair=c(44,58,84);jk,jk2=c(40,112,104),c(26,78,72);K=c(30,34,48)
    P(d,[(4,56),(8,44),(20,40),(44,40),(56,44),(60,56)],jk2)
    P(d,[(16,56),(20,44),(26,40),(38,40),(44,44),(48,56)],jk)
    R(d,31,40,33,56,c(14,48,46))
    R(d,26,34,38,44,sh)
    R(d,19,10,45,36,sk);R(d,21,8,43,10,sk);R(d,21,36,43,38,sk)
    R(d,38,12,45,36,sh);R(d,38,36,43,38,sh)
    R(d,21,12,26,17,hi)
    R(d,16,18,19,28,sk);R(d,45,18,48,28,sh)
    P(d,[(18,18),(19,8),(26,4),(40,4),(46,9),(46,18),(43,13),(34,10),(22,14)],hair)
    R(d,22,19,28,20,K);R(d,36,19,42,20,K)
    R(d,23,22,28,25,K);R(d,36,22,41,25,K)                 # sleepy eyes
    R(d,23,22,28,23,hi);R(d,36,22,41,23,hi)               # lids
    R(d,31,25,34,29,sh)
    R(d,27,32,37,33,K);R(d,37,31,39,32,K)                 # smirk
    return im
S=9
sheet=Image.new('RGBA',(W*S*2+30,H*S+20),(46,32,30,255))
for i,im in enumerate([A(),B()]):
    big=im.resize((W*S,H*S),Image.NEAREST);sheet.alpha_composite(big,(10+i*(W*S+10),10));big.save(f'/home/user/claim-game/docs/img/new/sm{i+1}.png')
sheet.save('/home/user/claim-game/docs/img/new/sheet4.png')
