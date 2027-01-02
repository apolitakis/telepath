"""Writes src/content/mile/affinity.ts from what measure.py found: python tools/geo/affinity.py <clq.pkl>"""
import pickle,re,sys,numpy as np
C,N=pickle.load(open(sys.argv[1],'rb'))
src=open('src/content/mile/trades.ts').read(); ids=re.findall(r'^  (\w+): card\(',src,re.M)
ix=[N.index(i) for i in ids]
a,b=C['manhattan'],C['tokyo']; w=np.array(a[2]+b[2],float)[ix]
def blend(r):
    A=np.log(a[0][r][np.ix_(ix,ix)]+.03); B=np.log(b[0][r][np.ix_(ix,ix)]+.03); ca=np.array(a[2])[ix][:,None]; cb=np.array(b[2])[ix][:,None]
    G=np.exp((A*ca+B*cb)/(ca+cb)); return np.sqrt(G*G.T)
M=blend(40)
# A step is a sixth of a doubling, from 1/8 to 32, written as one letter.
step=np.clip(np.round(np.log2(M)*6)+18,0,48).astype(int)
L='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
sh=(a[1][ix]/a[1][ix].sum()+b[1][ix]/b[1][ix].sum())/2
out='''import type { Trade } from './trades.ts';

/** Written by tools/geo/affinity.py. How common each kind of shop is, in a thousand, the middle of Manhattan and Tokyo. */
export const COMMON: Record<Trade, number> = { %s };

/** How much more often than by chance two kinds stand within 40 meters, in the order of COMMON. A letter is a sixth of a doubling, and I is chance. */
const ROWS = [
%s
];
const ORDER = Object.keys(COMMON) as Trade[];
const TABLE = ROWS.map((row) => Float32Array.from(row, (c) => 2 ** ((parseInt(c, 36) + (c >= 'a' ? 26 : 0) - 18) / 6)));
/** For a shop with this neighbor: how much likelier each kind becomes. */
export const beside = (neighbor: Trade): Float32Array => TABLE[ORDER.indexOf(neighbor)];
'''%(', '.join(f'{k}: {v*1000:.1f}' for k,v in zip(ids,sh)),'\n'.join("  '"+''.join(L[v] for v in r)+"'," for r in step))
open('src/content/mile/affinity.ts','w').write(out); print(len(ids),step.diagonal())
