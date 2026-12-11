# Demo report

`report.html` in this directory is a **pre-generated sample report** produced by the
GitScope CLI when it is run against a fixture repository. It exists so the landing page
and the README can show a real, fully self-contained report without generating one in
the browser.

The project lead generates it from a fixture repo after the core CLI lands, with a
command like:

```bash
node bin/gitscope.js /path/to/fixture-repo -o demo/report.html --theme dark
```

Please do not hand-write or fabricate `demo/report.html` — it should be genuine CLI
output, with inline CSS/JS/data and no network dependencies. If the file is absent, that
generation step is simply still pending.

The docs landing page embeds the generated file as `../demo/report.html`.
