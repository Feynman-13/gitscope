# GitScope usage recipes

All commands assume you are inside a clone of `gitscope` and have Node.js 18 or newer.
There is nothing to install: GitScope has zero dependencies and uses the `node` binary directly.
Quote any path that contains spaces (for example `"/Users/me/My Projects/app"`).

## 1. Onboard onto an unfamiliar repo

Map the whole history, then open the self-contained HTML file in your browser:

```bash
git clone https://github.com/Feynman-13/gitscope.git
cd gitscope
node bin/gitscope.js /path/to/team-repo -o onboarding.html --theme dark --open
```

The report shows languages, a file treemap, commit activity, contributors and recent
hotspots — enough to find the code that actually matters before your first review.

## 2. Audit a side project

Limit the view to recent activity, export the raw numbers for further analysis,
and cap the scan on a repo with a very large tree:

```bash
node bin/gitscope.js ~/src/my-side-project -o audit.html --json audit-stats.json --since 180 --max-files 5000
```

`audit-stats.json` contains the same analyzed data used to render the report, so you can
diff it over time or feed it into a spreadsheet.

## 3. Publish a report as a CI artifact

Run GitScope in a job and upload both outputs. Check out with full history so commit
and contributor data is complete:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: node bin/gitscope.js . -o gitscope-report.html --poster gitscope-poster.svg
- uses: actions/upload-artifact@v4
  with:
    name: gitscope-report
    path: |
      gitscope-report.html
      gitscope-poster.svg
```

A ready-to-use version lives in [`.github/workflows/gitscope.yml`](../.github/workflows/gitscope.yml).

## 4. Generate a shareable poster

Write the usual report and a standalone 1200×630 SVG poster in one pass:

```bash
node bin/gitscope.js /path/to/repo -o report.html --poster poster.svg
```

The poster carries the repo's key stats and links back to the repository. Share it in a
README, a slide deck, or a status update — no image host or external font required.

---

For the full option list, run `node bin/gitscope.js --help`.
