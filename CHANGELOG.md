# Changelog

All notable changes to GitScope are documented here. This project follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions adhere to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The format is based on the date each release was cut. Entries under `Unreleased`
are work in progress and may change before release.

## [Unreleased]

### Added

- An online quick look at `docs/online.html`: map any public GitHub repository
  in the browser with no backend, including language bars, a 52-week commit
  chart, top contributors, and a byte-sized file treemap. Shared links use
  `?repo=owner/name`.
- A composable GitHub Action (`action.yml`) so any repository can generate its
  own map in CI with `uses: Feynman-13/gitscope@v1`.
- A small embeddable badge (`assets/badge.svg`) for READMEs.
- A published sample report of GitScope mapping its own repository.
- Repeatable `--exclude <glob>` flag to keep vendor, generated and lockfile
  paths out of the report.

## [1.0.1] - 2026-12-12

### Added

- Composite GitHub Action with configurable paths and report/poster/JSON outputs.

### Fixed

- Corrected the documented default of `--max-files` to `5000`.

## [1.0.0] - 2026-12-12

First public release.

### Added

- One-command analysis of any local git repository with Node 18+ and no
  dependencies or network access.
- Self-contained HTML report with inlined CSS, JavaScript, and data — opens
  offline from anywhere.
- Overview cards for commits, files, lines of code, contributors, and languages.
- Animated language breakdown with bars and legend.
- Interactive file treemap sized by lines of code and colored by language,
  with hover details and a file search/filter box.
- Commit activity timeline covering the last 12+ months.
- Contributor leaderboard with initials avatars and commit counts.
- Recent hotspots list, configurable with `--since`.
- Dependency hints from `package.json`, `requirements.txt`, `Cargo.toml`,
  `go.mod`, and `pyproject.toml`.
- Dark/light themes with an in-page toggle and responsive, accessible layout.
- Optional 1200×630 SVG share poster that credits GitScope and links back to
  the repository.
- Optional JSON export of the raw analysis via `--json`.
- Programmatic API exported from `index.js`:
  `analyze`, `renderHtml`, `renderPoster`, `collectGitData`, and `run`.
- CLI flags: `-o/--output`, `--poster`, `--json`, `--theme`, `--since`,
  `--max-files`, `--open`, `-h/--help`, and `-v/--version`.
- Stable exit codes (`0` ok, `1` usage error, `2` analysis error) for scripting.
- Graceful handling of empty repositories, non-git directories, paths with
  spaces, and large histories.
- Documentation: README, landing page, contributing guide, code of conduct,
  security policy, and honest launch/sharing notes.

[Unreleased]: https://github.com/Feynman-13/gitscope/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/Feynman-13/gitscope/releases/tag/v1.0.1
[1.0.0]: https://github.com/Feynman-13/gitscope/releases/tag/v1.0.0
