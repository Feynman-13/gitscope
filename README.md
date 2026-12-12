![GitScope banner](assets/banner.svg)

# GitScope

**See your codebase at a glance.** One command turns any git repository into a beautiful, interactive, shareable HTML map — no installs, no network, no account.

[![node: >=18](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![dependencies: zero](https://img.shields.io/badge/dependencies-zero-brightgreen)](https://github.com/Feynman-13/gitscope)
[![works offline](https://img.shields.io/badge/network-none%20required-blueviolet)](https://github.com/Feynman-13/gitscope)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> Every repository has a story hiding in its history. GitScope tells it in one picture — who built it, what it's made of, and where the action is right now.

---

## The problem

You inherit a new repo and face the usual questions:

- What languages and frameworks is this actually built from?
- Who owns which corners of the code?
- Which files are changing fastest — the real hotspots?
- How much history is here, and how active is it today?

Answering that normally means a pile of `git log` incantations, a spreadsheet, or a SaaS dashboard that wants to upload your source code. GitScope answers it locally, in seconds, with a single self-contained file you can open, search, and share.

## Why GitScope

- **Zero setup.** Node 18+ and git are all you need. No `npm install`, no build step, no config file.
- **Actually private.** Everything runs on your machine. GitScope makes no network calls and collects no telemetry. Your code never leaves your disk.
- **One portable file.** The report is a single HTML file with all CSS, JS, and data inlined. Email it, drop it in a wiki, open it from a USB stick — it just works, offline.
- **Beautiful by default.** A dark/light interactive report with animated language bars, a file treemap, an activity timeline, a contributor leaderboard, and more.
- **Shareable by design.** Generate an SVG poster that credits GitScope and links back to the project — a genuine, opt-in backlink loop.

## Quick start

```bash
git clone https://github.com/Feynman-13/gitscope.git
cd gitscope
node bin/gitscope.js /path/to/repo -o report.html
```

Open `report.html` in any browser. That's it.

Want more? Analyze the current directory, export a poster and raw stats, then open the result automatically:

```bash
node bin/gitscope.js . --poster poster.svg --json stats.json --open
```

GitScope also handles the awkward cases: empty repos, directories that aren't git repositories, paths with spaces, and very large histories (`--max-files`).

## CLI flags

| Flag | Argument | Default | What it does |
| --- | --- | --- | --- |
| *(positional)* | `<repo-path>` | `.` | Path to the git repository to analyze |
| `-o`, `--output` | `<file>` | `gitscope-report.html` | Where to write the self-contained HTML report |
| `--poster` | `<file>` | — | Also write a 1200×630 shareable SVG poster |
| `--json` | `<file>` | — | Also export the raw analysis as JSON |
| `--theme` | `dark\|light` | `dark` | Starting theme of the report |
| `--since` | `<days>` | `90` | Look-back window (in days) for hotspots |
| `--max-files` | `<n>` | `5000` | Cap the number of files analyzed in huge repos |
| `--exclude` | `<glob>` | — | Skip paths matching a glob; repeat the flag for several patterns |
| `--open` | — | off | Open the finished report in your default browser |
| `-h`, `--help` | — | — | Print usage and exit |
| `-v`, `--version` | — | — | Print the version and exit |

Exit codes: `0` success, `1` usage error, `2` analysis error — friendly for scripting and CI.

Excluded paths stay out of the file list, the treemap, the hotspots and every count. A pattern without a `/` matches at any depth, so `node_modules` also skips everything inside it, and a pattern with a `/` is matched against the whole path from the repository root. Within a pattern `*` matches inside one path segment, `**` across segments, and `?` a single character.

```bash
node bin/gitscope.js . --exclude node_modules --exclude "dist/**" --exclude "*.lock"
```

## What you get

The report packs the shape of a repository into one scrollable page:

- **Overview cards** — commits, files, lines of code, contributors, and languages at a glance.
- **Language breakdown** — animated bars and a legend showing what the codebase is really made of.
- **File treemap** — rectangles sized by lines of code and colored by language; hover any block for its path, line count, commit count, and churn.
- **Activity timeline** — an SVG chart of commits across the last 12+ months.
- **Contributor leaderboard** — initials avatars ranked by commits.
- **Hotspots** — the files changing most recently, so you can spot churn before it becomes technical debt.
- **Dependency hints** — signals from `package.json`, `requirements.txt`, `Cargo.toml`, `go.mod`, and `pyproject.toml`.
- **Search & filter** — find a file instantly inside the treemap.
- **Dark/light toggle**, responsive layout, and accessible labels throughout.

![GitScope report screenshot](assets/screenshot.png)

*The screenshot above is generated by GitScope itself from a small sample repository — see the [live demo](demo/report.html).*

### The share poster

![Example share poster](assets/poster-preview.png)

`--poster poster.svg` produces a tidy 1200×630 card with the repo name, headline stats, language bars, and a footer that reads **"Made with GitScope · github.com/Feynman-13/gitscope"**. When you share that image in a blog post, slide deck, or README, the credit travels with it. Anyone curious about how you made it has a direct path back to the project — a natural, opt-in backlink rather than a demand. You control whether to include it, every time.

Prefer a tiny badge for your own README? Use:

```markdown
[![repository map by GitScope](https://raw.githubusercontent.com/Feynman-13/gitscope/main/assets/badge.svg)](https://github.com/Feynman-13/gitscope)
```

![Badge preview](assets/badge.svg)

## Use cases

- **Onboarding.** Hand a new teammate a map of the codebase instead of a wall of links. They'll see the languages, the big files, and who to ask, in five minutes.
- **Code review & planning.** Find hotspots before a refactor. The "most-changed recently" list is a quick way to focus attention where churn is highest.
- **Documentation.** Drop a current snapshot into your project docs or wiki so readers can orient themselves without cloning anything.
- **Portfolios & writing.** Show the scale and structure of a project with a clean visual, and share the poster when you publish a write-up.

## Use it as a GitHub Action

The repository ships a composite Action, so your CI can generate a map on every push:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0 # full history makes the timeline and hotspots meaningful
- uses: Feynman-13/gitscope@v1
  with:
    repo-path: .
    output: gitscope-report.html
    poster: gitscope-poster.svg
- uses: actions/upload-artifact@v4
  with:
    name: repository-map
    path: |
      gitscope-report.html
      gitscope-poster.svg
```

The Action writes the report path to its `report` output, so you can publish the file wherever you like.

## Learn more

- [Live landing page](docs/index.html), a [sample report](demo/report.html), the [project mapped by itself](docs/demo/gitscope-self.html), and an [online quick look](docs/online.html) that maps any public GitHub repo in your browser.
- [Contributing guide](CONTRIBUTING.md) — bugs, ideas, and pull requests welcome.
- [Launch & sharing notes](docs/LAUNCH.md) — how we talk about the project honestly.
- [Security policy](SECURITY.md) and [Code of Conduct](CODE_OF_CONDUCT.md).

## FAQ

**Do I need to install anything?**
Just Node.js 18 or newer and git. There is no dependency install and no build step.

**Does GitScope send my code anywhere?**
No. It runs entirely offline with zero dependencies and no telemetry. The generated HTML embeds your data locally and loads nothing from the network.

**Will it work on a repo that isn't checked out, or an empty one?**
It reports a clear error for a path that isn't a git repository, and produces a sensible empty report for a repository with no commits.

**Can I use it in CI?**
Yes. Exit codes are stable (`0` ok, `1` usage error, `2` analysis error), and `--json` gives you machine-readable output. It only needs git history to be present.

**How do I change the starting look?**
Use `--theme light` or `--theme dark`. Either way, the report includes an in-page toggle.

**Can I use it programmatically?**
Yes. The package exports `analyze`, `renderHtml`, `renderPoster`, `collectGitData`, and `run` from `index.js`.

## Contributing

Contributions are welcome — from bug reports to documentation fixes to new visualizations. Please read the [contributing guide](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) before you start. Run `npm test` before opening a pull request.

## License

MIT © 2026 Feynman-13. See [LICENSE](LICENSE).
