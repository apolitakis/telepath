import json, numpy as np, pyarrow.parquet as pq
from scipy.spatial import cKDTree
from kinds import KIND,NAMES
AREAS={'manhattan':{'FiDi':(-74.0105,40.7075,450),'Tribeca':(-74.0085,40.7185,450),'SoHo':(-74.0005,40.7235,400),'Chinatown':(-73.9975,40.7155,350),'East Village':(-73.984,40.7275,500),'Chelsea':(-74.001,40.7465,500),'Garment District':(-73.9905,40.7535,400),'Diamond District':(-73.9805,40.7570,200),'Midtown East':(-73.974,40.7555,450),'Times Square':(-73.9865,40.7585,350),'Koreatown':(-73.9862,40.7478,200),'Upper East Side':(-73.957,40.7735,500)},
'tokyo':{'Ginza':(139.765,35.6715,400),'Marunouchi':(139.764,35.6815,350),'Shibuya':(139.6995,35.6600,400),'Kabukicho':(139.7030,35.6950,300),'Shinjuku West':(139.6935,35.6905,400),'Akihabara':(139.7715,35.7005,350),'Jimbocho':(139.7600,35.6960,300),'Ueno Ameyoko':(139.7745,35.7095,300),'Harajuku':(139.7060,35.6690,400),'Shin-Okubo':(139.7005,35.7010,300),'Roppongi':(139.7320,35.6635,400),'Kappabashi':(139.7885,35.7145,250),'Yanaka':(139.7665,35.7195,250)}}
out={}; N=len(NAMES); ix={k:i for i,k in enumerate(NAMES)}
C={}
for c in AREAS:
    d=pq.read_table(f'{c}-place.parquet',columns=['bbox','taxonomy','confidence']).to_pydict()
    lat0=40.75 if c=='manhattan' else 35.68; kx=111320*np.cos(np.radians(lat0)); ky=110950
    P=[];T=[];seen=set()
    for b,t,f in zip(d['bbox'],d['taxonomy'],d['confidence']):
        if not t or not f or f<.6 or t['primary'] not in KIND: continue
        k=ix[KIND[t['primary']]]; x=b['xmin']*kx; y=b['ymin']*ky
        key=(round(x/2),round(y/2),k)
        if key in seen: continue
        seen.add(key); P.append((x,y)); T.append(k)
    P=np.array(P);T=np.array(T); share=np.bincount(T,minlength=N)/len(T)
    tree=cKDTree(P); res={}
    for r in (40,100,300):
        M=np.zeros((N,N)); cnt=np.zeros(N)
        for s in range(0,len(P),4000):
            nb=tree.query_ball_point(P[s:s+4000],r)
            for a,l in enumerate(nb):
                i=s+a; l=[j for j in l if j!=i]
                if len(l)<3: continue
                M[T[i]]+=np.bincount(T[l],minlength=N)/len(l); cnt[T[i]]+=1
        res[r]=(M/np.maximum(cnt,1)[:,None])/np.maximum(share,1e-9)
    C[c]=(res,share,np.bincount(T,minlength=N))
    print('\n==',c,len(P),'self-clustering at 40 / 100 / 300 m')
    o=np.argsort(-res[100].diagonal()); print(', '.join(f"{NAMES[i]} {res[40][i,i]:.1f}/{res[100][i,i]:.1f}/{res[300][i,i]:.1f}" for i in o if C[c][2][i]>=40))
    # buildings
    b=pq.read_table(f'{c}-building.parquet').to_pydict(); q=b['bbox']
    bx=np.array([(z['xmin']+z['xmax'])/2 for z in q])*kx; by=np.array([(z['ymin']+z['ymax'])/2 for z in q])*ky
    w=np.array([(z['xmax']-z['xmin']) for z in q])*kx; h=np.array([(z['ymax']-z['ymin']) for z in q])*ky
    H=np.array([z if z else (f*3.6 if f else np.nan) for z,f in zip(b['height'],b['num_floors'])],float)
    for n,(lo,la,r) in AREAS[c].items():
        X,Y=lo*kx,la*ky; m=np.hypot(bx-X,by-Y)<r; area=np.pi*r*r/1e6; hh=H[m&~np.isnan(H)]
        t=T[tree.query_ball_point((X,Y),r)]; s=np.bincount(t,minlength=N); lq=(s/max(1,len(t)))/share
        top=np.argsort(-s)[:9]; sp=[i for i in np.argsort(-lq) if s[i]>=max(4,len(t)*.004)][:9]
        pc=np.nanpercentile(hh,[25,50,75,95,100]).round() if len(hh) else []
        print(f"{n}: {m.sum()/area:.0f} buildings/km2, h {list(map(int,pc))} ({len(hh)}/{m.sum()}), footprint {np.median(np.minimum(w,h)[m]):.0f}x{np.median(np.maximum(w,h)[m]):.0f} m, {len(t)/area:.0f} places/km2 | most: {' '.join(NAMES[i] for i in top)} | special: {' '.join(f'{NAMES[i]}x{lq[i]:.1f}' for i in sp)}")
import pickle; pickle.dump((C,NAMES),open('clq.pkl','wb'))
