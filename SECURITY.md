# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report them privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**, or go directly to [github.com/Ontheia/ontheia/security/advisories/new](https://github.com/Ontheia/ontheia/security/advisories/new). The report stays visible only to you and the maintainer until a fix is published.

Helpful details:

- the affected version (`ONTHEIA_VERSION` in `.env`, or the release tag)
- steps to reproduce, or a proof of concept
- what an attacker gains, and which role they need (anonymous, user, admin)

## Supported versions

Only the latest release receives security fixes. `bash scripts/update.sh` updates an existing installation to it.

## What to expect

Ontheia has one maintainer, so there are no guaranteed response times. Every report is read, and we coordinate the fix and its publication with you. If you like, you are credited in the advisory and the release notes.

## Out of scope

These are known properties of the design, not vulnerabilities:

- **Admins can run code.** Admins can register MCP servers with any command the allowlists permit. That is intended: an admin account is equivalent to control over the host.
- **Prompt injection against a model.** A model that follows instructions hidden in a web page, a document or webhook data is a known limitation of agents with tools. Tool approvals are the safeguard. A way to **bypass an approval**, or to make a tool call that should have waited for one, *is* a vulnerability — please report it.
- **Limitations already documented** under [Known limitations](https://docs.ontheia.ai/en/security/01_security_concept/#11-known-limitations) in the security concept.
