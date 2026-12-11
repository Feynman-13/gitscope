# Contributing to GitScope

Thanks for wanting to make GitScope better. Whether you're fixing a typo,
chasing a gnarly parsing bug, or imagining a new visualization, you're in the
right place. This guide covers everything you need to get a change merged.

By participating you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).
Please read it first.

## Ground rules

A few principles keep GitScope useful and easy to trust:

- **No runtime dependencies.** The tool must run with plain Node 18+ and git.
  Please don't introduce npm packages; if you think one is essential, open an
  issue to discuss it first.
- **Stay offline.** GitScope must never make network calls or collect telemetry.
- **Keep generated output self-contained.** Reports and posters must work with
  no external assets, CDN, or network access.
- **Keep it original.** Contributions should be your own work and compatible
  with the MIT license.
- **Clarity over cleverness.** Write for a broad developer audience.

## Getting set up

You need **Node.js 18 or newer** and **git**. There's nothing to install.

```bash
git clone https://github.com/Feynman-13/gitscope.git
cd gitscope
node bin/gitscope.js . -o report.html --open
```

Run the test suite:

```bash
npm test
# or, equivalently:
node --test tests/
```

## Project layout

- `bin/gitscope.js` — command-line entry point and flag handling.
- `lib/git.js` — safe git commands and data collection.
- `lib/analyze.js` — turns raw git data into the report model.
- `lib/render.js` — builds the self-contained HTML string.
- `lib/poster.js` — builds the SVG share poster.
- `index.js` — the programmatic API.
- `tests/` — Node's built-in `node:test` suite.
- `docs/`, `assets/`, `demo/`, `examples/` — documentation and sample output.

Tests create a real temporary git repository (initialize it, set a local user,
make commits) rather than checking in nested `.git` fixtures. Follow that
pattern for new tests.

## Making a change

1. **Find or open an issue.** For anything beyond a small fix, open an issue
   first so we can agree on the approach and avoid duplicated work.
2. **Fork and branch.** Create a focused branch off `main`, e.g.
   `fix/hotspot-window` or `docs/clearer-quickstart`.
3. **Make the change.** Keep commits small and purposeful. Use plain ASCII in
   code identifiers.
4. **Add or update tests.** Bug fixes should come with a regression test; new
   behavior should be covered.
5. **Run the suite.** `npm test` must pass on your machine.
6. **Open a pull request.** Describe what changed, why, and how you verified it.
   Link the relevant issue.

### Commit messages

Write a short imperative subject line and, when helpful, a body that explains
the motivation:

```
Fix treemap colors for unknown file extensions

Group unrecognized extensions under a neutral color so the legend stays
accurate. Adds a regression test with a fixture repo.
```

## Reporting bugs

A good bug report saves everyone time. Please include:

- What you expected and what actually happened.
- The exact command you ran (with paths sanitized if needed).
- Your OS, Node.js version (`node -v`), and git version (`git --version`).
- Repository characteristics that might matter: empty repo, large history,
  unusual filenames, paths with spaces.
- Any error output, including the exit code.

## Proposing features

We love ideas, but the fit matters. When proposing a feature, explain the user
problem it solves, sketch the rough design, and note whether it can be done
without new dependencies or network access. Simplicity and portability win.

## Documentation

README, guides, and the landing page are part of the product. Clear docs,
honest wording, and working links are all valuable contributions. Avoid
star-begging or inflated claims — the project grows by being genuinely useful.

## Code of Conduct

Everyone is expected to follow the [Contributor Covenant
2.1](CODE_OF_CONDUCT.md). Unacceptable behavior can be reported privately as
described there.

## License

By contributing, you agree that your contributions are licensed under the
project's [MIT License](LICENSE).
