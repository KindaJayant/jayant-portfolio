"""python3 build.py [directory containing nav<code> files], or download from MFapi."""
import datetime as dt,sys,json,urllib.request,csv
from pathlib import Path
for code in [120716,119132,120684,118778,118955,118989,119598,119707,119063]:
    raw=(Path(sys.argv[1])/f'nav{code}').read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(f'https://api.mfapi.in/mf/{code}',timeout=30).read()
    doc=json.loads(raw)
    assert doc['meta']['scheme_code']==code
    rows=sorted((dt.datetime.strptime(x['date'],'%d-%m-%Y').date().isoformat(),x['nav']) for x in doc['data'])
    rows=[r for r in rows if '2013-01'<=r[0]<'2026-12']
    assert len(set(d for d,n in rows))==len(rows) and all(float(n)>0 for d,n in rows)
    print(code,doc['meta']['scheme_name'],rows[0],len(rows),len(set(d[:7] for d,n in rows)))
    with open(str(code)+'.csv','w') as f:
        csv.writer(f,lineterminator='\n').writerows([('date','nav'),*rows])
