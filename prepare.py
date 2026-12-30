"""Generate browser data from a local benchmark export."""
import csv
import json
import sys
from pathlib import Path

def records(name):
    with (Path(sys.argv[1]) / name).open(encoding="utf-8-sig") as source:
        rows = csv.reader(source)
        next(rows)
        yield from rows

scores = {}
for d,n,s,m,b,*values in records("CLUS-paired-seeds.csv"):
    key = d,n,m,b
    runs = scores.setdefault(key,{})
    if s in runs:
        raise ValueError(f"Duplicate seed {s} for {key}")
    runs[s] = list(map(float, values))

settings = []
for d,n,m,b,_,*values in records("CLUS-comparison.csv"):
    runs = scores.pop((d,n,m,b))
    means = list(map(float,values[:3]))
    if set(runs) != set(map(str,range(1,11))):
        raise ValueError("Expected seeds 1 through 10")
    for i,mean in enumerate(means):
        if abs(sum(r[i] for r in runs.values()) / 10 - mean) > 1e-9:
            raise ValueError("Mean differs from the seed records")
    settings.append([d,n,m,b,means,runs])
if scores or not settings:
    raise ValueError("Mismatched benchmark exports")
times = list(records("CLUS-time.csv"))
with Path("benchmark.js").open("w") as out:
    for name,data in [("settings",settings),("timings",times)]:
        out.write(f"const {name} = [\n")
        for row in data:
            out.write(json.dumps(row,separators=(',',':'),allow_nan=False)+",\n")
        out.write("];\n")
