import os,sys,time
import pyarrow as pa, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
theme,typ,cols=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
ca=os.path.expanduser('~/.ccr/ca-bundle.crt')
pr=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
kw=dict(anonymous=True,region='us-west-2',proxy_options=pr) 
try: s3=fs.S3FileSystem(tls_ca_file_path=ca,**kw)
except TypeError:
    fs.finalize_s3; s3=fs.S3FileSystem(**kw)
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
print(typ,d.schema.names,flush=True)
B={'manhattan':(-74.02,40.70,-73.93,40.80),'tokyo':(139.68,35.64,139.79,35.72)}
for c,(a,b,e,f) in B.items():
    t=time.time()
    q=(pc.field('bbox','xmin')<e)&(pc.field('bbox','xmax')>a)&(pc.field('bbox','ymin')<f)&(pc.field('bbox','ymax')>b)
    tb=d.to_table(columns=[x for x in cols if x in d.schema.names],filter=q)
    pq.write_table(tb,f'{c}-{typ}.parquet'); print(c,typ,tb.num_rows,round(time.time()-t),'s',flush=True)
