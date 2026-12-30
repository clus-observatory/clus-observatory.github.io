# CLUS Observatory

[Visit the observatory](https://clus-observatory.github.io/)

The static site reads results.csv directly. The header alone represents an empty collection.

## Publish results

1. Edit results.csv in PyCharm. Keep the header and add one observation per line using UTF-8. Quote fields containing commas with double quotes. Escape a double quote by doubling it.
2. Fill in the task, dataset, method, labeled example count (integer), metric, numeric score and protocol. Use the protocol field to identify the split, aggregation, run version and source. Keep comparable conditions consistent. Only include information cleared for public release.
3. On the site, choose **Preview CSV** to check your file privately in the browser. The download link always points to the public CSV.
4. Commit results.csv and push to main. GitHub Pages publishes from the repository root. Check the live page once deployment finishes.

## Local development

Run `python3 -m http.server 8000 --bind 127.0.0.1` in the project directory and open http://127.0.0.1:8000/. No build step or external packages are required.
