"""Laser points of 2017 to three pictures of the island from above, 0.5 m a cell, in the game's own frame: top, ground, and how leafy."""
import json,os,sys,urllib.request,multiprocessing as mp,time
import numpy as np, laspy
U='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/'
A=np.radians(61.67); O=(585628.0,4511322.0)  # avenues run along -z
up=np.array([np.cos(A),np.sin(A)]); ea=np.array([np.sin(A),-np.cos(A)])
X0,Z0,W,H,C=-4200,-16400,12800,48400,0.5
def frame(x,y): dx,dy=x-O[0],y-O[1]; return dx*ea[0]+dy*ea[1], -(dx*up[0]+dy*up[1])
L=mp.Lock()
def one(a):
    f=f'lidar/{os.getpid()}.laz'
    for t in range(4):
        try: urllib.request.urlretrieve(U+a,f); l=laspy.read(f); break
        except Exception as e: time.sleep(2**t)
    else: return a,'failed'
    x,z=frame(np.array(l.x),np.array(l.y)); h=np.clip((np.array(l.z)+20)*100,1,65535).astype(np.uint16)
    c=np.array(l.classification); nr=np.array(l.number_of_returns); rn=np.array(l.return_number); 
    i=((x-X0)/C).astype(np.int64); j=((z-Z0)/C).astype(np.int64)
    ok=(i>=0)&(j>=0)&(i<W)&(j<H)&((c==1)|(c==2)); i,j,h,c,nr,rn=i[ok],j[ok],h[ok],c[ok],nr[ok],rn[ok]
    if not len(i): return a,0
    i0,j0,w,d=i.min(),j.min(),int(np.ptp(i))+1,int(np.ptp(j))+1; k=(j-j0)*w+(i-i0)
    top=np.zeros(w*d,np.uint16); o=np.argsort(h); top[k[o]]=h[o]
    g=c==2; gr=np.full(w*d,65535,np.uint16); o=np.argsort(h[g])[::-1]; gr[k[g][o]]=h[g][o]; gr[gr==65535]=0
    leaf=np.minimum(255,np.bincount(k[nr>1],minlength=w*d)).astype(np.uint8)
    with L:
        for n,v,ty,fn in(('top',top,np.uint16,np.maximum),('ground',gr,np.uint16,np.maximum),('leaf',leaf,np.uint8,np.maximum)):
            m=np.memmap(f'{n}.raw',ty,'r+',shape=(H,W)); s=m[j0:j0+d,i0:i0+w]; s[:]=fn(s,v.reshape(d,w)); del m
    os.remove(f); return a,len(i)
if __name__=='__main__':

    done=set(open('done.txt').read().split()); p=[a for a,_ in json.load(open('lidar.json')) if a not in done]; t=time.time()
    with mp.Pool(4) as q:
        for n,r in enumerate(q.imap_unordered(one,p)): print(n,r,round(time.time()-t),flush=True)
