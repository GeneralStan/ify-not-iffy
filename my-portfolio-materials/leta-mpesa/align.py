import cv2, numpy as np, sys
S=sys.argv[1]
box=cv2.imread(f'{S}/raw/edge-2-2a.png', cv2.IMREAD_COLOR)   # 2048x800, 2x of the Figma box
src=cv2.imread('/private/tmp/claude-501/-Users-ifeanyi-ify-not-iffy/dd4faf94-d097-4a3c-bfdf-e2e53aecac70/images/1.webp', cv2.IMREAD_COLOR)
# left phone region in the box export (Figma 150,53 215x422 at 2x)
x0,y0,x1,y1=300,106,730,800
roi=box[y0:y1,x0:x1]
g1=cv2.cvtColor(src,cv2.COLOR_BGR2GRAY); g2=cv2.cvtColor(roi,cv2.COLOR_BGR2GRAY)
sift=cv2.SIFT_create(4000)
k1,d1=sift.detectAndCompute(g1,None); k2,d2=sift.detectAndCompute(g2,None)
m=cv2.BFMatcher().knnMatch(d1,d2,k=2)
good=[a for a,b in m if a.distance<0.7*b.distance]
p1=np.float32([k1[a.queryIdx].pt for a in good]); p2=np.float32([k2[a.trainIdx].pt for a in good])+np.float32([x0,y0])
M,inl=cv2.estimateAffinePartial2D(p1,p2,ransacReprojThreshold=2.0)
print('matches',len(good),'inliers',int(inl.sum()),'scale',np.hypot(M[0,0],M[1,0]),'M',M.tolist())
np.save(f'{S}/M.npy',M)
warp=cv2.warpAffine(src,M,(box.shape[1],box.shape[0]),flags=cv2.INTER_LANCZOS4)
cv2.imwrite(f'{S}/warp.png',warp)
# where the GIF's pulse centre (the faint dot in the still, ~1000,833) lands in the box
c=M@np.array([1000,833,1.0]); print('dot in box 2x', c.tolist())
# diff map around the phone to locate the static rings
diff=cv2.absdiff(cv2.cvtColor(warp,cv2.COLOR_BGR2GRAY),cv2.cvtColor(box,cv2.COLOR_BGR2GRAY))
mask=(diff>40).astype(np.uint8)*255
mask[:, :x0]=0; mask[:, x1:]=0
ys,xs=np.nonzero(mask); print('diff bbox',xs.min(),ys.min(),xs.max(),ys.max(), 'n',len(xs))
cv2.imwrite(f'{S}/diff.png',mask)
side=np.hstack([box[y0:y1,x0:x1],warp[y0:y1,x0:x1]]); cv2.imwrite(f'{S}/side.png',side)
