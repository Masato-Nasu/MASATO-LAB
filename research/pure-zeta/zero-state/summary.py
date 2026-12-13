import csv
rows=list(csv.DictReader(open('scan.csv')))
assert len(rows)==386
assert len(set(r['sha256'] for r in rows))==386
assert rows[0]['sha256'] in open('exact.log').read()
assert all(r['zero_count']=='0' for r in rows)
print('verified states',524328*len(rows))
for tag in ['zero','ones','one-','complement-','control-']:
 s=[r for r in rows if r['case'].startswith(tag)]
 rates=[int(r['ones'])/524288*100 for r in s]
 print(tag,len(s),min(rates),max(rates),max(int(r['longest_run']) for r in s))
