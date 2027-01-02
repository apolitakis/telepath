import os,sys,time
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
theme,typ=sys.argv[1:3]
kw=dict(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'))
s3=fs.S3FileSystem(tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt'),**kw)
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
a,b,e,f=(-74.05,40.675,-73.90,40.885)
q=(pc.field('bbox','xmin')<e)&(pc.field('bbox','xmax')>a)&(pc.field('bbox','ymin')<f)&(pc.field('bbox','ymax')>b)
t=time.time(); tb=d.to_table(filter=q); pq.write_table(tb,f'raw/{typ}.parquet')
print(typ,tb.num_rows,round(time.time()-t),'s',tb.schema.names,flush=True)
