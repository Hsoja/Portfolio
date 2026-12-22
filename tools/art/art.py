"""Cleans the baked city art: orderly new floors inside every courtyard and no blurry painted figures."""
import cv2, numpy as np
def P(s,x0,y0,pts): return [(x/s+x0,y/s+y0) for x,y in pts]
ROOMS={
 'op':P(4,370,150,[(292,480),(420,420),(640,372),(870,318),(1085,318),(1300,410),(1475,462),(1392,528),(950,722)]),
 'gl':P(4,1300,180,[(575,572),(586,505),(850,420),(1045,355),(1345,462),(1435,495),(915,690)]),
 'tp':P(3,360,450,[(296,420),(370,366),(620,278),(732,232),(1000,330),(1108,386),(1508,515),(985,704),(468,484)]),
 'pr':P(3,1150,460,[(298,528),(470,462),(640,388),(960,296),(1300,405),(1545,482),(870,757)]),
 'qu':P(4,800,740,[(225,425),(330,392),(520,340),(740,300),(900,248),(1190,248),(1335,300),(1580,350),(1725,418),(1565,482),(1325,430),(800,430),(622,482),(440,522)]),
}
# base floor colour (BGR) and pattern per theme
FLOOR=[{'op':((86,128,180),'wood'),'gl':((92,142,188),'wood'),'tp':((118,92,82),'tile'),'pr':((84,126,112),'tile'),'qu':((132,170,208),'stone')},
       {'op':((138,182,224),'wood'),'gl':((150,196,232),'wood'),'tp':((184,160,146),'tile'),'pr':((132,182,166),'tile'),'qu':((182,214,238),'stone')},
       {'op':((206,198,190),'tile'),'gl':((214,206,198),'tile'),'tp':((196,184,172),'tile'),'pr':((204,204,196),'tile'),'qu':((216,208,200),'tile')}]
# blurry painted figures on open ground: (cx, cy, rx, ry)
def E(s,x0,y0,l): return [((a+c)/2/s+x0,(b+d)/2/s+y0,(c-a)/2/s+1.5,(d-b)/2/s+1.5) for a,b,c,d in l]
PLAZA=E(3,640,300,[(462,438,508,552),(528,440,570,540),(580,403,628,528),(1470,115,1510,222),(1246,892,1302,1020),(1308,808,1358,915)])
# painted figures on walls/doors: (target box centre, radii, offset of a clean stretch of the same wall)
CLONE=[(1436,306,15,22,24,-10),(1530,279,15,21,-26,10),(1598,271,15,21,22,9),(1649,296,15,17,-28,-12),(1672,284,14,19,-50,-21),
       (1387,400,14,27,-27,-11),(1406,411,11,25,-44,-18)]
def patch(im):
    src=im.copy(); h,w=im.shape[:2]
    for cx,cy,rx,ry,dx,dy in CLONE:
        m=np.zeros((h,w),np.float32); cv2.ellipse(m,(cx,cy),(rx,ry),0,0,360,1.0,-1); m=cv2.GaussianBlur(m,(0,0),1.6)[...,None]
        moved=cv2.warpAffine(src,np.float32([[1,0,-dx],[0,1,-dy]]),(w,h))
        im=np.uint8(im*(1-m)+moved*m)
    return im
S=4
def floor_tile(color,kind,w,h,ox,oy,seed):
    """pattern drawn along the two isometric axes of the city"""
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); x=xx/S+ox; y=yy/S+oy
    u=(y-x*-0.40)/0.93; v=(y-x*0.40)/0.93
    rng=np.random.default_rng(seed); tab=rng.uniform(-1,1,4096).astype(np.float32)
    cell=lambda a,b:tab[((a*97+b*57)%4096)]
    if kind=='wood':
        row=np.floor(u/6.5).astype(np.int64); off=(row*23)%41; col=np.floor((v+off)/44).astype(np.int64)
        shade=cell(row,col)*.075; line=(np.mod(u,6.5)<.7)|(np.mod(v+off,44)<.8); shade=shade+np.where(line,-.13,0)
    else:
        step=20.0 if kind=='tile' else 17.0
        a=np.floor(u/step).astype(np.int64); b=np.floor(v/step).astype(np.int64)
        shade=cell(a,b)*(.045 if kind=='tile' else .08); line=(np.mod(u,step)<.9)|(np.mod(v,step)<.9); shade=shade+np.where(line,-.11,0)
    n=cv2.GaussianBlur(rng.uniform(-1,1,(h,w)).astype(np.float32),(0,0),2.0)*.12
    return np.float32(color)[None,None,:]*(1+shade+n)[...,None]
def clean(path,out,theme):
    im=cv2.imread(path)
    mask=np.zeros(im.shape[:2],np.uint8)
    for cx,cy,rx,ry in PLAZA: cv2.ellipse(mask,(int(round(cx)),int(round(cy))),(int(round(rx)),int(round(ry))),0,0,360,255,-1)
    if theme==0: im=cv2.inpaint(im,mask,5,cv2.INPAINT_TELEA)   # those figures only exist in the sunset art
    im=patch(im)
    res=im.astype(np.float32)
    for seed,(name,poly) in enumerate(ROOMS.items()):
        pts=np.array(poly,np.float32); x0,y0=np.floor(pts.min(0)).astype(int)-4; x1,y1=np.ceil(pts.max(0)).astype(int)+4
        w,h=(x1-x0)*S,(y1-y0)*S
        m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[((pts-(x0,y0))*S).astype(np.int32)],255,cv2.LINE_AA)
        color,kind=FLOOR[theme][name]; tex=floor_tile(color,kind,w,h,x0,y0,seed+theme*10)
        dist=cv2.distanceTransform((m>127).astype(np.uint8),cv2.DIST_L2,3)/S
        ao=1-.34*np.exp(-dist/11.0)                                    # soft shadow where floor meets wall
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
        light=np.zeros((h,w),np.float32)
        for fx,fy in ((.3,.45),(.7,.55),(.5,.25)):
            light+=np.exp(-(((xx-w*fx)/(w*.17))**2+((yy-h*fy)/(h*.2))**2))
        warm=np.float32([(.04,.11,.19),(.05,.07,.1),(.1,.07,.03)][theme])
        tex=tex*ao[...,None]*(1+light[...,None]*warm)
        if theme==0: tex*=np.float32([.9,.95,1.0])
        tex=cv2.resize(tex,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
        a=cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)/255
        a=cv2.GaussianBlur(a,(0,0),.6)
        roi=res[y0:y1,x0:x1]
        if theme==1:                                                   # keep cherry blossoms that hang over a room
            hsv=cv2.cvtColor(np.clip(roi,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV)
            pink=(((hsv[...,0]>=150)|(hsv[...,0]<=4))&(hsv[...,1]>45)&(hsv[...,2]>150)).astype(np.uint8)*255
            pink=cv2.morphologyEx(pink,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
            a*=1-cv2.GaussianBlur(cv2.dilate(pink,np.ones((3,3),np.uint8)),(0,0),.8).astype(np.float32)/255
        res[y0:y1,x0:x1]=roi*(1-a[...,None])+tex*a[...,None]
    cv2.imwrite(out,np.clip(res,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
for t,n in enumerate(['bgdata','bgdata1','bgdata2']): clean(f'source/{n}.webp',f'{n}.webp',t)
