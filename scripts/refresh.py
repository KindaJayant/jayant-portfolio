"""Stage completed months for review. Never rewrite the published case studies."""
import csv, datetime as dt, json, math, sys, subprocess, hashlib, concurrent.futures
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copytree

ROOT = Path(__file__).resolve().parents[1] / 'projects'
CODES = [120716,119132,120684,118778,118955,118989,119598,119707,119063]
BANKS = 'https://payments.report/data/upi/banks.json'
def check(condition, message):
    if not condition: raise ValueError(message)

def months(first, last):
    cursor = dt.date.fromisoformat(first+'-01')
    while cursor.isoformat()[:7] <= last:
        yield cursor.isoformat()[:7]
        cursor = (cursor+dt.timedelta(days=32)).replace(day=1)

def nav(doc, code, cutoff):
    check(doc['meta']['scheme_code']==code, 'Scheme mismatch')
    rows = sorted((dt.datetime.strptime(x['date'],'%d-%m-%Y').date().isoformat(), x['nav']) for x in doc['data'])
    rows = [(d,v) for d,v in rows if '2013-01'<=d[:7]<=cutoff]
    check(len(set(d for d,v in rows))==len(rows) and all(math.isfinite(float(v)) and float(v)>0 for d,v in rows),'Invalid NAV')
    covered = {d[:7] for d,v in rows if int(d[-2:])>=25}
    check(covered==set(months('2013-01',cutoff)),f'{code}: missing or incomplete month')
    return rows

def bank(doc, cutoff, extras):
    period=doc['latest']
    check('2026-11'<=period<=cutoff and all(doc['months'][s]==period for s in ('remitter','beneficiary')), 'Stale or mixed bank periods')
    rows=[]
    for side in ('remitter','beneficiary'):
        group=doc[side][:50]
        check(len(set(x['name'] for x in group))==50,'Missing or duplicate banks')
        for x in group:
            rates=[x[k] for k in ('appr','bd','td')]
            check(x['vol']>0 and all(0<=v<=100 for v in rates),'Invalid bank percentages')
            check(not any(c in x['name'] for c in ',\r\n') and x['name'][0] not in '=+-@','Unsafe CSV label')
            rows.append([side,x['name'],x['vol'],*rates])
    series=doc['td_trend']
    dates=series['months'][-12:]
    check(len(dates)==12 and dates==list(months(dates[0],period)), 'Invalid trend period')
    trend=[['bank',*dates]]
    names=list(csv.reader((ROOT/'second-attempt/trends.csv').read_text().splitlines()))[1:]
    for extra in extras:
        rem=extra['series']['upi_rem']
        check(rem['cols'][:5]==['ym','vol','appr','bd','td'],'Unexpected remitter columns')
        rates={r[0]:r[4] for r in rem['rows']}
        check(len(rates)==len(rem['rows']) and all(d in rates for d in dates),'Incomplete bank history')
        if not any(x['name']==extra['name'] for x in series['banks']):
            series['banks'].append(dict(name=extra['name'],td=[rates[d] for d in dates]))
    for name,*_ in names:
        item,=[x for x in series['banks'] if x['name']==name]
        values=item['td'][-12:]
        check(len(values)==12 and all(0<=v<=100 for v in values),'Missing decline rates')
        check(any(r[0]=='remitter' and r[1].removesuffix(' Ltd.')==name and abs(r[-1]-values[-1])<.001 for r in rows),'Remitter mismatch')
        trend.append([name,*values])
    return rows,trend

def fetch(url):
    raw=subprocess.check_output(['curl','-fsSL','--proto','=https','--retry','2','--max-time','45',url])
    return json.loads(raw),hashlib.sha256(raw).hexdigest()

def write(path,rows):
    with path.open('w',newline='') as out:
        csv.writer(out,lineterminator='\n').writerows(rows)

def run(out):
    today=dt.datetime.now(dt.timezone.utc).date()
    cutoff=(today.replace(day=1)-dt.timedelta(days=1)).isoformat()[:7]
    urls=[BANKS]+[f'https://api.mfapi.in/mf/{k}' for k in CODES]
    urls += [f'https://payments.report/data/banks/{slug}.json' for slug in ('axis-bank','icici-bank','kotak-mahindra-bank')]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        snapshots=list(pool.map(fetch,urls))
    doc=snapshots[0][0]
    rows,trend=bank(doc,cutoff,[x[0] for x in snapshots[-3:]])
    manifest={'as_of_utc':str(today),'bank_month':doc['latest'],'fund_month':cutoff,
        'non_balancing_rows':[[r[0],r[1],round(sum(r[3:]),2)] for r in rows if abs(sum(r[3:])-100)>.02],
        'source_sha256':dict(zip(urls,[x[1] for x in snapshots])),'fund_rows':{},'historical_changes':{}}
    with TemporaryDirectory() as tmp:
        stage=Path(tmp)
        write(stage/'banks.csv',[['side','bank','attempts','approved_pct','business_pct','technical_pct'],*rows])
        write(stage/'trends.csv',trend)
        for code,(data,_) in zip(CODES,snapshots[1:]):
            values=nav(data,code,cutoff)
            old=dict(list(csv.reader((ROOT/f'sip-calendar/{code}.csv').read_text().splitlines()))[1:])
            new=dict(values)
            manifest['historical_changes'][code]=sum(d not in new or float(new[d])!=float(v) for d,v in old.items())
            manifest['fund_rows'][code]=len(values)
            write(stage/f'{code}.csv',[['date','nav'],*values])
        (stage/'manifest.json').write_text(json.dumps(manifest,indent=2))
        copytree(stage,out)
    print(doc['latest'],cutoff,sum(manifest['fund_rows'].values()),'NAVs',sum(manifest['historical_changes'].values()),'historical changes')

if __name__=='__main__': run(Path(sys.argv[1]))
