import pickle,numpy as np
C,N=pickle.load(open('clq.pkl','rb')); n=len(N)
a=C['manhattan'][0][100];b=C['tokyo'][0][100]; ca,cb=C['manhattan'][2],C['tokyo'][2]
w=(ca+cb)
G=np.exp((np.log(a+.02)*ca[:,None]+np.log(b+.02)*cb[:,None])/w[:,None]); S=np.sqrt(G*G.T)
off=[(S[i,j],i,j) for i in range(n) for j in range(i+1,n)]
off.sort(reverse=True); print('TOGETHER',', '.join(f"{N[i]}+{N[j]} {s:.1f}" for s,i,j in off[:70]))
off.sort(); print('APART',', '.join(f"{N[i]}-{N[j]} {s:.2f}" for s,i,j in off[:40]))
