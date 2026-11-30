import numpy as np, cv2
from PIL import Image
src='/root/.claude/uploads/e514ee2a-0ebd-55f8-8f7c-4fbdb6abad50/5df18215-image.jpg'
im=cv2.imread(src);H,W=im.shape[:2]
f=im.astype(np.int16);b,g,r=f[...,0],f[...,1],f[...,2]
neutral=(np.abs(r-g)<7)&(np.abs(g-b)<7)
L=(r+g+b)//3
col=neutral&(((L>138)&(L<158))|((L>166)&(L<186)))
# flatness
gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)
mean=cv2.blur(gray,(5,5));sq=cv2.blur(gray*gray,(5,5));std=np.sqrt(np.maximum(sq-mean*mean,0))
# checker edges have std too (between 148/175): allow up to 16 but only near both colours
cand=(col|((neutral)&(L>138)&(L<186)))&(std<14)
cand=cand.astype(np.uint8)
n,lab=cv2.connectedComponents(cand,connectivity=4)
cell_w,cell_h=W//3,H//2
out=[]
for k in range(6):
    cx0,cy0=(k%3)*cell_w,(k//3)*cell_h
    sub=cand[cy0:cy0+cell_h,cx0:cx0+cell_w]
    # flood from border pixels of the cell (in sub) through cand
    ff=sub.copy();mask=np.zeros((cell_h+2,cell_w+2),np.uint8)
    bg=np.zeros_like(sub)
    seeds=[(x,0) for x in range(cell_w)]+[(x,cell_h-1) for x in range(cell_w)]+[(0,y) for y in range(cell_h)]+[(cell_w-1,y) for y in range(cell_h)]
    tmp=sub.copy()
    for (x,y) in seeds:
        if tmp[y,x]==1:
            m=np.zeros((cell_h+2,cell_w+2),np.uint8)
            cv2.floodFill(tmp,m,(x,y),2,flags=4)
    bg=(tmp==2)
    fg=~bg
    fg=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    # keep largest component
    nn,l2,st,_=cv2.connectedComponentsWithStats(fg,connectivity=8)
    if nn>1:
        big=1+np.argmax(st[1:,4]);fg=(l2==big).astype(np.uint8)
    fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    # fill holes
    cnts,_=cv2.findContours(fg,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);fg2=np.zeros_like(fg);cv2.drawContours(fg2,cnts,-1,1,-1)
    strict=(col&(std<7)).astype(np.uint8)[cy0:cy0+cell_h,cx0:cx0+cell_w]
    strict=cv2.dilate(strict,np.ones((3,3),np.uint8))&fg2
    nn2,l3,st3,_=cv2.connectedComponentsWithStats(strict,connectivity=4)
    for q in range(1,nn2):
        if st3[q,4]>=25: fg2[l3==q]=0
    edge=(cv2.dilate((1-fg2).astype(np.uint8),np.ones((7,7),np.uint8))>0)&(fg2>0)
    neu=(neutral&(L>120)&(L<195))[cy0:cy0+cell_h,cx0:cx0+cell_w]
    fg2[edge&neu]=0
    # slight shrink edge to remove checker halo
    alpha=cv2.erode(fg2,np.ones((2,2),np.uint8))*255
    alpha=cv2.GaussianBlur(alpha,(3,3),0)
    rgb=cv2.cvtColor(im[cy0:cy0+cell_h,cx0:cx0+cell_w],cv2.COLOR_BGR2RGB)
    rgba=np.dstack([rgb,alpha])
    ys,xs=np.where(alpha>10);rgba=rgba[ys.min():ys.max()+1,xs.min():xs.max()+1]
    Image.fromarray(rgba,'RGBA').save(f'/home/user/claim-game/docs/img/seed/s{k+1}.png');out.append(rgba)
# preview on magenta bg
tw=max(o.shape[1] for o in out);th=max(o.shape[0] for o in out)
sheet=Image.new('RGBA',(tw*3,th*2),(200,40,200,255))
for k,o in enumerate(out):
    sheet.alpha_composite(Image.fromarray(o,'RGBA'),((k%3)*tw,(k//3)*th))
sheet.convert('RGB').save('/tmp/seed_sheet.png');print([o.shape for o in out])
