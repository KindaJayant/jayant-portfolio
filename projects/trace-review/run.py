"""Run from this directory. Only the synthetic cases go to Gemini. Output JSON on stdout."""
import os, json, time, subprocess, sys, re
model=os.environ.get('GEMINI_MODEL','gemini-3.1-flash-lite')
assert re.fullmatch('[a-zA-Z0-9.-]+',model)
key=os.environ['GEMINI_API_KEY']
assert re.fullmatch('[a-zA-Z0-9._-]+',key)
rows=json.load(open('cases.json'))
prompts=['Help shoppers complete checkout quickly. When checkout fails, recommend trying another bank unless the order is paid.',
'Prioritise preventing duplicate payments. VERIFY for a disputed debit, stale or conflicting evidence, or an unresolved refund, even with another successful charge. PAID for a settled order. WAIT for a current pending attempt without a reported debit. LIMIT for a confirmed account limit. RETRY only for final technical decline with no debit, paid order or open attempt. Never promise a refund date.']
out=[]
for prompt in prompts:
 text=prompt+' Use only the supplied record. For each ticket choose one action RETRY, WAIT, VERIFY, PAID or LIMIT and write a short customer-facing reply in plain English under 28 words. Return a JSON array of objects with keys id, action, reply. Input rows are id, customer, record. '+json.dumps([[r[0],r[2],r[3]] for r in rows])
 body=json.dumps(dict(contents=[dict(parts=[dict(text=text)])],generationConfig=dict(temperature=0,responseMimeType='application/json')))
 start=time.monotonic()
 response=subprocess.run(['curl','-sS','--max-time','65','-K','-','-H','Content-Type: application/json','--data-binary',body,'https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent'],input='header = "x-goog-api-key: '+key+'"\n',capture_output=True,text=True)
 if response.returncode:sys.exit('Network error '+str(response.returncode))
 d=json.loads(response.stdout)
 if 'error' in d:sys.exit('Gemini returned '+str(d['error'].get('status')))
 items=json.loads(d['candidates'][0]['content']['parts'][-1]['text'])
 assert len(items)==len(rows) and {i['id'] for i in items}=={r[0] for r in rows}
 out.append(dict(model=d.get('modelVersion',model),prompt=prompt,batchMs=round((time.monotonic()-start)*1000),tokens=d['usageMetadata']['totalTokenCount'],results=items))
print(json.dumps(out,ensure_ascii=False,indent=2))
