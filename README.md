# CLUS Observatory

[Explore the benchmark](https://clus-observatory.github.io/)

The default table compares six methods across 12 datasets, five labeled sample counts and ten matched seeds. Grouping by dataset or count uses one method at a time to keep the supervised baseline consistent.

Run `python3 prepare.py /path/to/exports` to rebuild benchmark.js from CLUS-comparison.csv, CLUS-paired-seeds.csv and CLUS-time.csv outside the repository. Review the report and protocol before publishing. The browser receives the scores, so anyone can inspect them.

Preview with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/.
