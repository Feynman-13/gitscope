# Launch & sharing notes

This guide is for people who genuinely want more developers to discover
GitScope. It contains ready-to-adapt posts, a launch checklist, and a realistic
30-day plan.

Read the ground rules first — they are not decoration.

## Ground rules: how we grow

GitScope grows when people find it useful and tell someone else. That's it.
Everything below assumes you're willing to earn attention rather than fake it.

We do **not** do any of the following, and we ask you not to either:

- **No fake stars.** No buying stars, no star-exchange schemes, no asking a bot
  or a friend-with-50-accounts to inflate the count. This violates GitHub's
  terms and destroys trust the moment anyone notices.
- **No bought engagement.** No paid upvotes, paid retweets, comment farms, or
  "trending" services.
- **No spam.** No posting the same link across dozens of unrelated subreddits,
  no unsolicited DMs, no stuffing links into other people's threads, no
  comment-bombing.
- **No star-begging.** Don't put "please star 🙏" in posts, issues, or the
  README. Don't gate help on a star. A compelling tool earns stars on its own.
- **No misleading claims.** Don't imply affiliation, invent benchmarks, or
  claim the tool does something it doesn't.

Be honest about what GitScope is: a small, focused, offline tool that turns a
local git repo into a self-contained HTML map. That story is interesting enough
without embellishment.

Before you post anywhere, make sure you have actually used the tool on a real
repo. The best posts come from a real observation ("I ran it on our 400-file
service and found…"), not from marketing copy.

---

## Sharing templates

Adapt these in your own voice. Replace bracketed placeholders with real
details. Keep the honest tone; drop anything that feels like an ad.

### Hacker News — Show HN

Post to **Show HN** with a title that states what it is, not how exciting it is.

**Title**

```
Show HN: GitScope – one command turns a git repo into an offline HTML map
```

**Body**

```
Hi HN,

I built GitScope because I was tired of answering "what's in this repo?"
with a chain of git log commands. It reads a local repository's history and
writes a single self-contained HTML file: language breakdown, a file treemap
sized by lines of code, a commit timeline, a contributor leaderboard, recent
hotspots, and dependency hints.

Two constraints shaped it:

- Zero dependencies and no network calls. It runs on Node 18+ and git alone,
  and nothing about your code leaves your machine.
- The output is one HTML file with everything inlined, so it works offline
  and can be emailed, dropboxed into a wiki, or opened from a thumb drive.

There's also an optional SVG poster with a footer crediting the project — a
small, opt-in way for the tool to be discovered when someone shares their map.

Try it:

  git clone https://github.com/Feynman-13/gitscope.git
  cd gitscope
  node bin/gitscope.js /path/to/repo -o report.html --open

Repo: https://github.com/Feynman-13/gitscope
A sample report is in demo/report.html if you'd rather look before running.

This is v1.0.0 and it's my first release of it, so I'd especially value
feedback on the analysis and on awkward repos (empty, huge, weird filenames).
Happy to answer questions.
```

Post once. Stay in the thread to answer questions — that's where the real
value is on HN. Don't ask for upvotes.

### Reddit

Pick **one** relevant community and read its self-promotion rules first. Good
fits are usually r/programming, r/git, r/opensource, or a language-specific
subreddit if your example repo is in that language. Many subs have a dedicated
"Show and tell" or weekly thread — use it when one exists.

**Title**

```
I built an offline, zero-dependency tool that turns a git repo into a single interactive HTML map
```

**Body**

```
I wanted a quick way to see the shape of an unfamiliar repo, so I made GitScope.

You run one command against a local git repo. It writes one HTML file — no
server, no install, no account — with:

- language breakdown and a file treemap sized by lines of code
- a commit activity timeline and a contributor leaderboard
- recent hotspots (the files changing most) and dependency hints
- search, dark/light theme, and hover details

Everything is inlined in that one file, so it opens offline and is easy to
share. It makes zero network calls and has zero runtime dependencies.

Command:

    node bin/gitscope.js /path/to/repo -o report.html --open

Repo: https://github.com/Feynman-13/gitscope
Sample report: https://github.com/Feynman-13/gitscope/blob/main/demo/report.html

It's MIT licensed and brand new. I'd love to hear what it gets wrong on real
repositories — that's the fastest way I can improve it.
```

Follow each subreddit's rules exactly. If self-posts need moderator approval,
ask first. Never repost the same text to multiple communities on the same day.

### X / Twitter

Keep it concrete. A short thread works better than a single hype line.

**Post 1**

```
I made a tool that turns any local git repo into one self-contained HTML file.

Zero dependencies. Zero network calls. One command.

Here's what it looks like 👇
```

**Post 2**

```
It shows:
• a file treemap sized by lines of code
• language breakdown
• commit timeline
• contributor leaderboard
• recent hotspots and dependency hints

Everything is inlined, so the report works offline and is easy to share.
```

**Post 3**

```
  git clone https://github.com/Feynman-13/gitscope.git
  cd gitscope
  node bin/gitscope.js /path/to/repo -o report.html --open

MIT licensed. Built it because I was tired of guessing what's inside a new repo.
Repo: https://github.com/Feynman-13/gitscope
```

Attach the generated poster or a screenshot of the report — a real image of a
real result outperforms adjectives. Reply to people who try it.

### Other legitimate channels

- **Your own blog or notes.** Write about a real problem the tool solved for
  you. Link naturally in the body.
- **Newsletters and communities you're already part of.** Share because it's
  relevant to that audience, with context, not as a drive-by link.
- **Talks and demos.** A two-minute live run is persuasive and honest.
- **Documentation and READMEs.** If GitScope genuinely helped you understand a
  project, saying so in your own project's docs is fair and useful.

---

## Pre-launch checklist

Work through this before the first public post.

- [ ] `node bin/gitscope.js <repo> -o report.html --open` works cleanly on a
      fresh clone with no `node_modules`.
- [ ] `npm test` passes.
- [ ] Tested on Node 18, plus a newer LTS if available.
- [ ] Tested on at least two operating systems if you can (Windows and Linux
      or macOS).
- [ ] Verified an empty repo, a non-git directory, a path with spaces, and a
      large repo with `--max-files`.
- [ ] Opened the generated report offline (network disabled) to confirm it
      loads nothing external.
- [ ] `demo/report.html` exists and looks good.
- [ ] `docs/index.html` iframe loads the demo correctly on GitHub Pages.
- [ ] README links resolve: banner, screenshot, demo, docs, license, policies.
- [ ] The share poster renders and its footer credit is accurate.
- [ ] CLI `--help` and `--version` output is correct.
- [ ] LICENSE, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, and CHANGELOG are
      present and linked from the README.
- [ ] Repository description and topics are set on GitHub.
- [ ] A short, real demo image or poster is ready to attach to posts.
- [ ] You've decided where you'll answer questions and can be present for the
      first day or two.

## Launch day

1. Publish the repository publicly with the checklist complete.
2. Post to **one** primary channel first (Show HN is a reasonable default), and
   stay in the thread. Don't fire everything at once.
3. A day or two later, share to one relevant community with a post adapted to
   that audience and its rules.
4. Follow up with X and your own network using the real image.
5. Reply to every genuine question and bug report. Fix what people find, and
   say thank you.
6. Don't watch the star count. Watch whether people are actually using it and
   what they're confused by.

---

## A realistic 30-day growth plan

There is no guaranteed path to popularity, and nothing here promises a number.
The goal is to compound real usefulness and genuine conversations. Adjust to
the time you actually have.

### Week 1 — Make it easy to say yes

- Finish the checklist and do a clean-machine run.
- Write one short article or thread explaining the problem and showing a real
  report on a real repository.
- Publish to a single primary channel and be present for discussion.
- Record every question, confusion, and request in an issue or a notes file.

**Success looks like:** a few people try it, at least one person asks a
specific question, and you learn something that improves the tool.

### Week 2 — Fix the sharp edges

- Turn the week's feedback into small, well-tested releases. Update
  [CHANGELOG.md](../CHANGELOG.md) when you do.
- Improve onboarding where people hesitated: a clearer README line, a better
  example, a friendlier error message.
- Share one tailored post in a single relevant community, following its rules.
- If someone writes about their experience, respond helpfully and link to it
  naturally, without asking for anything.

**Success looks like:** faster time-to-first-report for a new user and one
contribution or detailed piece of feedback from the community.

### Week 3 — Go where the problem already exists

- Find threads and issues where people are asking "how do I understand this
  codebase?" or "how do I visualize a git repo?" Answer the question usefully
  first; mention GitScope only when it's a genuine fit.
- Publish a "what I learned analyzing N real repos" post with concrete,
  non-inflated observations.
- Polish the landing page and sample report based on what confused people.
- Invite contributions explicitly in the README and CONTRIBUTING guide, with
  good first issues labeled for newcomers.

**Success looks like:** a few high-quality conversations, not link drops, and
at least one outside contribution or issue report.

### Week 4 — Consolidate and hand it forward

- Ship a small release from the month's best feedback and note it in the
  changelog.
- Write a retrospective: what people actually used, what they ignored, and
  what you'll change. Sharing this honestly is itself good content.
- Thank contributors by name where appropriate and credit anyone who gave
  useful feedback.
- Decide the next single focus — a requested feature, better docs, or deeper
  tests — and record it as issues.

**Success looks like:** a healthier project and a clear next step, whether or
not the star count moved much.

### What to measure

Pay attention to signals that reflect real value:

- People running the command on their own repos and reporting results.
- Issues and pull requests from people you didn't invite.
- Specific questions ("can it do X?"), which reveal unmet needs.
- Write-ups or talks where someone chose to mention it.

Treat stars as a weak, lagging signal. Optimizing for them directly distorts
every better signal.

### If growth is slow

That's normal for most open-source projects, especially version 1.0. Slow
growth is not a failure, and it is never a reason to buy engagement. Keep
shipping small improvements, keep helping people in threads, and let reputation
accumulate. A tool that quietly solves a real problem is worth more than a
trend that disappears in a week.
