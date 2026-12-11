# Security Policy

GitScope is designed to be safe to run on code you care about: it has zero
runtime dependencies, makes no network requests, and sends no telemetry. That
said, any tool that reads git history and writes HTML should be held to a high
standard, and we take reports seriously.

## Supported versions

We provide security fixes for the latest released version.

| Version | Supported |
| --- | --- |
| 1.0.x | Yes |
| < 1.0 | No |

## Reporting a vulnerability

Please **do not** open a public issue for a security problem. Instead, report it
privately:

1. Use GitHub's **"Report a vulnerability"** button on the repository's
   **Security** tab (private vulnerability reporting), or
2. Contact the maintainer, **Feynman-13**, directly through GitHub.

Include as much as you can: a description of the issue, the affected version,
steps to reproduce, a proof of concept if you have one, and the impact you
believe it has. A minimal repository or commit that triggers the problem is
especially helpful.

You should receive an acknowledgment within a few days. We'll investigate,
agree on a disclosure timeline with you, prepare a fix, and credit you if you'd
like. Please give us a reasonable window to address the issue before public
disclosure.

## What's in scope

- Safe handling of repository paths, filenames, and git metadata (including
  paths with spaces and unusual characters).
- Escaping of repository-controlled content in the generated HTML and JSON so
  it cannot break out into executable markup or script.
- The CLI's argument handling and file operations.
- The self-contained, offline nature of the output — no unexpected network
  loads or external asset requests.

## What's out of scope

- Vulnerabilities in git itself, Node.js, or a user's browser.
- Repositories that a user does not have permission to analyze.
- Social-engineering attacks, or issues that require a user to run untrusted
  code outside GitScope.

Thank you for helping keep GitScope trustworthy.
