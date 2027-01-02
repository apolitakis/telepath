"""New York's own open data, Manhattan only, as CSV or GeoJSON with pages."""
import sys,urllib.request,urllib.parse,json,time,concurrent.futures as f
B='https://data.cityofnewyork.us/resource/'
box='40.69,-74.03,40.885,-73.90'  # south, west, north, east
def geo(c): return f"within_box({c},40.885,-74.03,40.69,-73.90)"
def get(u):
    for t in range(5):
        try: return urllib.request.urlopen(u,timeout=100).read()
        except Exception as e: err=e; time.sleep(2**t)
    raise err
J={ # name: id, where, format
 'pluto':('64uk-42ks',"borough='MN'",'json'),
 'building':('5zhs-2jue','bin>=1000000 and bin<2000000','geojson'),
 'lpc':('gpmc-yuvp',"borough='MN'",'json'),
 'trees':('uvpi-gqnh',"borocode='1'",'json'),
 'sidewalk':('52n9-sdep',geo('the_geom'),'geojson'),
 'roadbed':('i36f-5ih7',geo('the_geom'),'geojson'),
 'curb':('5xvt-8cbk',geo('the_geom'),'geojson'),
 'elev':('9uxf-ng6q',geo('the_geom'),'geojson'),
 'hydro':('pjs3-c3z5',geo('the_geom'),'geojson'),
 'parks':('y6ja-fw4f',geo('the_geom'),'geojson'),
 'retain':('s2pi-ccum',geo('the_geom'),'geojson'),
 'centerline':('inkn-q76z',geo('the_geom'),'geojson'),
 'tanks':('gjm4-k24g',"borough='MANHATTAN'",'json'),
 'stores':('92iy-9c3n',"borough='MANHATTAN'",'json'),
 'links':('s4kf-3yrf',"boro='Manhattan'",'json'),
 'shelters':('t4f2-8md7',"boro_code='1'",'json'),
 # Neighborhoods as the Department of City Planning draws them, and the blocks of the census that they consist of.
 'nta':('9nt8-h7nd',"boroname='Manhattan'",'geojson'),
 'blocks':('wmsu-5muw',"borocode='1'",'geojson'),
 'meters':('693u-uax6',"borough='Manhattan'",'json'),
}
def one(n):
    i,w,k=J[n]; out=[]; L=8000; o=0; t=time.time()
    try:
        while True:
            q=urllib.parse.urlencode({'$where':w,'$limit':L,'$offset':o,'$order':':id'}); d=json.loads(get(f'{B}{i}.{k}?{q}')); r=d['features'] if k=='geojson' else d
            out+=r; o+=L
            if len(r)<L: break
        json.dump(out,open(f'nyc/{n}.json','w')); print(n,len(out),round(time.time()-t),'s',sorted((out[0].get('properties') or out[0]).keys())[:60] if out else '',flush=True)
    except Exception as e: print(n,'FAILED',repr(e)[:200],getattr(e,'read',lambda:b'')()[:300],flush=True)
with f.ThreadPoolExecutor(6) as x: list(x.map(one,sys.argv[1:] or J))
