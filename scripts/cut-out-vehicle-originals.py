"""vehicle-originals/<id>.png 의 흰 배경을 지워 public/cars/<id>/studio.png 로 저장한다.

위쪽 절반은 흰 배경과의 밝기 차이로, 그림자가 있는 아래쪽은 분할 모델과 GrabCut 으로 자른다.
바닥 그림자는 원본의 어두운 정도를 반투명으로 옮긴다.

준비: pip install numpy opencv-python-headless onnxruntime
      rembg 의 silueta.onnx 분할 모델 파일
실행: python scripts/cut-out-vehicle-originals.py <silueta.onnx> [차량 id ...]
이후: src/data 의 vehicle-photos.ts(GENERATED_STUDIO_IDS), vehicle-photo-paint.ts,
      vehicle-photo-wheels.json 에 등록한다.
"""
import os
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent.parent
MODEL = sys.argv[1] if len(sys.argv) > 1 else ''
W,H=1280,701
def run(f):
    cv2.setNumThreads(1);so=ort.SessionOptions();so.intra_op_num_threads=1
    s=ort.InferenceSession(MODEL,so)
    im=cv2.imread(f);h,w=im.shape[:2];rgb=im[...,::-1]
    def seg(I):
        a=cv2.resize(I,(320,320),interpolation=cv2.INTER_AREA).astype(np.float32);a/=a.max();a=((a-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
        y=s.run(None,{s.get_inputs()[0].name:a})[0][0,0];y=(y-y.min())/(y.max()-y.min());return cv2.resize(y,(I.shape[1],I.shape[0]),interpolation=cv2.INTER_CUBIC)
    p=seg(rgb);ys,xs=np.where(p>.5);q=(max(0,xs.min()-30),max(0,ys.min()-30),min(w,xs.max()+30),min(h,ys.max()+30))
    P=np.zeros((h,w),np.float32);P[q[1]:q[3],q[0]:q[2]]=seg(rgb[q[1]:q[3],q[0]:q[2]])
    k=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
    core=cv2.erode((P>.8).astype('uint8'),k(17));near=cv2.dilate((P>.3).astype('uint8'),k(25))
    # 배경은 테두리에서 이어지는 매끈한 밝은 면
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);lum=cv2.GaussianBlur(g,(3,3),0)
    grad=cv2.morphologyEx(lum,cv2.MORPH_GRADIENT,k(3))
    sat=im.max(2).astype(int)-im.min(2)
    smooth=((grad<9)&(lum>150)&(sat<14)&(core==0)).astype('uint8')
    n,lab=cv2.connectedComponents(smooth,connectivity=4);bgid=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);bg=np.isin(lab,bgid[bgid>0])
    m=np.full((h,w),cv2.GC_PR_BGD,np.uint8);m[P>.5]=cv2.GC_PR_FGD;m[core>0]=cv2.GC_FGD;m[near==0]=cv2.GC_BGD
    m[bg]=cv2.GC_BGD
    cv2.grabCut(im,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    fg=((m==1)|(m==3)).astype('uint8')
    fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,k(3))
    # 그림자가 없는 위쪽은 흰 배경과의 밝기 차이가 곧 경계다
    wl=np.median(g[:60]);wm=((g>wl-9)&(sat<12)&(core==0)).astype('uint8')
    n,lab=cv2.connectedComponents(wm,connectivity=4);bi=np.unique(np.r_[lab[0],lab[:h//2,0],lab[:h//2,-1]]);out_=np.isin(lab,bi[bi>0])
    fy=np.where(fg)[0];ysp=int(fy.min()+.5*(fy.max()-fy.min()))
    top=((~out_)&(near>0)).astype('uint8');top=cv2.morphologyEx(top,cv2.MORPH_OPEN,k(5));fg[:ysp]=top[:ysp]
    n,lab,st,_=cv2.connectedComponentsWithStats(fg);fg=(lab==1+st[1:,4].argmax()).astype('uint8')
    inv=1-fg;n,lab,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
    for i in range(1,n):
        x,y,ww,hh,ar=st[i]
        fy=np.where(fg)[0];low=y+hh>fy.min()+.72*(fy.max()-fy.min())
        if x>0 and y>0 and x+ww<w and y+hh<h and (not low or ar<300): fg[lab==i]=1
    # 가장자리: 살짝 안쪽으로 들이고 부드럽게, 색은 안쪽 색으로 채움
    a=cv2.GaussianBlur(fg.astype(np.float32),(0,0),1.3);a=np.clip((a-.5)/.45,0,1)
    inner=cv2.erode(fg,k(5));_,lb=cv2.distanceTransformWithLabels(1-inner,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    iy,ix=np.where(inner>0);lut=np.zeros((lb.max()+1,3),np.float32);lut[lb[iy,ix]]=im[iy,ix];col=np.where(inner[...,None]>0,im,lut[lb]).astype(np.float32)
    # 바닥 그림자: 원본의 어두운 정도를 반투명으로 옮김
    ys,xs=np.where(fg);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    white=np.percentile(g[:40],50);sh=np.clip((white-6-cv2.GaussianBlur(g.astype(np.float32),(0,0),2))/white,0,1)
    L=np.where(fg>0,np.nan,sh);sh=np.where(fg>0,cv2.GaussianBlur(np.nan_to_num(L),(0,0),6),sh)
    # 차 아래쪽만
    colb=np.full(w,-1.);yy=np.arange(h)[:,None]
    any_=fg.any(0);last=h-1-fg[::-1].argmax(0);colb=np.where(any_,last,np.interp(np.arange(w),np.where(any_)[0],last[any_]))
    fade=np.clip((yy-(y1-(y1-y0)*.30))/((y1-y0)*.1),0,1)
    sh=np.minimum(sh*.75,.40)*fade*(yy>colb[None]-40)
    A=a+(1-a)*sh;C=np.where(A[...,None]>0,(col*a[...,None]+np.array([38,21,14])*((1-a)*sh)[...,None])/np.maximum(A,1e-6)[...,None],0)
    k2=.83*W/(x1-x0);
    if (y1-y0)*k2>.74*H: k2=.74*H/(y1-y0)
    M=np.float32([[k2,0,W/2-(x0+x1)/2*k2],[0,k2,.876*H-y1*k2]])
    pm=np.dstack([C*A[...,None],A*255]).astype(np.float32)
    o=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_AREA if k2<1 else cv2.INTER_LANCZOS4)
    aa=np.clip(o[...,3:]/255,0,1);rgbo=np.where(aa>0,o[...,:3]/np.maximum(aa,1e-6),0)
    out=np.dstack([np.clip(rgbo,0,255),aa*255]).round().astype('uint8');out[out[...,3]<3]=0
    target=ROOT/'public/cars'/Path(f).stem/'studio.png'
    target.parent.mkdir(parents=True,exist_ok=True)
    cv2.imwrite(str(target),out,[cv2.IMWRITE_PNG_COMPRESSION,9])
    return target.relative_to(ROOT)


if __name__=='__main__':
    if not MODEL:
        sys.exit(__doc__)
    originals=ROOT/'vehicle-originals'
    files=[str(originals/f'{i}.png') for i in sys.argv[2:]] or sorted(map(str,originals.glob('*.png')))
    with Pool(min(4,os.cpu_count() or 1)) as pool:
        for path in pool.imap(run,files): print(path)
