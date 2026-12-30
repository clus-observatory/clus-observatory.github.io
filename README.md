# CLUS Observatory

[Live results](https://clus-observatory.github.io/)

This read-only site publishes pooled AUPRC from multi-label classification runs. The 30 December 2026 export covers 12 datasets, five labeled sample counts and six CLUS variants. Each score is the mean of ten matched seeds. The supervised scikit-learn tree or forest baseline is reused for every corresponding variant.

## Updating the benchmark

Refresh CLUS-paired-seeds.csv, CLUS-comparison.csv, CLUS-time.csv and report.html together. Replace results.csv with a complete grid in the same column order. Use plain fields without commas, one row per dataset, label count and method. The baseline column accepts DecisionTreeClassifier or RandomForestClassifier. Scores must be numbers from 0 to 1. Check the three means against the paired seeds, update the protocol and source date in index.html, then commit and push to main. GitHub Pages serves the root directory.

For a local preview run `python3 -m http.server 8000 --bind 127.0.0.1` from the project directory.
