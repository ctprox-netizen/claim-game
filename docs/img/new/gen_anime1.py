from PIL import Image, ImageDraw
W,H=72,88
def c(r,g,b,a=255): return (r,g,b,a)
O=c(58,40,36)
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
def P(pts,f,o=None): d.polygon(pts,fill=f,outline=o)
skin,skin2=c(246,214,186),c(228,184,154)
hair,hair2,hairh=c(44,36,46),c(30,24,34),c(88,76,96)
cardi,cardi2=c(226,206,166),c(196,170,126)
shirt,shirt2=c(70,96,124),c(52,74,98)
# body (waist-length)
P([(14,88),(14,64),(22,56),(50,56),(58,64),(58,88)],cardi,O)
P([(14,88),(14,64),(22,56),(24,60),(22,88)],cardi2)
P([(58,88),(58,64),(50,56),(48,60),(50,88)],cardi2)
# arms
P([(8,88),(9,66),(15,62),(16,88)],cardi,O);P([(64,88),(63,66),(57,62),(56,88)],cardi,O)
# inner shirt
P([(28,56),(44,56),(41,72),(31,72)],shirt,O);P([(28,56),(33,56),(36,66),(31,72)],shirt2)
# buttons
for y in(74,80): d.rectangle([35,y,36,y+1],fill=O)
# neck
d.rectangle([32,52,40,60],fill=skin2,outline=O)
P([(29,56),(36,64),(43,56),(40,56),(36,60),(32,56)],skin2)
# hair back
d.rounded_rectangle([10,8,62,52],radius=16,fill=hair,outline=O)
# ears hidden; head
d.rounded_rectangle([16,16,56,58],radius=18,fill=skin,outline=O)
# chin shading
d.pieslice([19,44,53,62],30,150,fill=skin2)
d.rounded_rectangle([18,16,54,54],radius=16,fill=skin)
# bangs
P([(13,38),(12,18),(22,8),(36,6),(50,8),(60,18),(59,38),(54,26),(46,22),(40,28),(36,20),(30,28),(24,22),(18,26)],hair,O)
d.line([(24,12),(32,10)],fill=hairh,width=2);d.line([(40,10),(46,12)],fill=hairh,width=1)
# side locks
P([(11,40),(13,30),(17,34),(16,50),(12,52)],hair);P([(61,40),(59,30),(55,34),(56,50),(60,52)],hair)
# eyes (anime, simple)
for cx in(27,45):
    d.ellipse([cx-4,35,cx+4,46],fill=c(40,28,32))
    d.ellipse([cx-3,36,cx+3,45],fill=c(70,48,46))
    d.rectangle([cx-3,36,cx-1,38],fill=c(255,255,255));d.rectangle([cx+1,42,cx+2,43],fill=c(255,240,230))
    d.line([(cx-5,35),(cx+5,35)],fill=O,width=2)
# brows
d.line([(22,29),(31,28)],fill=hair2,width=2);d.line([(41,28),(50,29)],fill=hair2,width=2)
# nose + mouth
d.point((36,49),fill=skin2)
d.line([(33,53),(39,53)],fill=O,width=1);d.point((32,52),fill=O);d.point((40,52),fill=O)
# blush
d.ellipse([19,46,26,50],fill=c(240,160,150,170));d.ellipse([46,46,53,50],fill=c(240,160,150,170))
S=8
big=im.resize((W*S,H*S),Image.NEAREST)
big.save('/home/user/claim-game/docs/img/new/anime1.png')
bg=Image.new('RGBA',(W*S+40,H*S+40),(58,44,38,255));bg.alpha_composite(big,(20,20));bg.convert('RGB').save('/tmp/anime1_prev.png')
