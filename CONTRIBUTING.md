# Contributing to OSP

Thank you for your interest in contributing to the Open Storefront Protocol. OSP is an open protocol, and contributions of all kinds are welcome.

## Reporting Issues

Use [GitHub Issues](https://github.com/cresva/osp/issues) to report bugs or problems with the specification. When filing an issue, include:

- A clear, descriptive title
- Steps to reproduce (for implementation bugs)
- Expected vs. actual behavior
- The OSP version and endpoint involved
- Any relevant request/response payloads (redact credentials)

## Proposing Protocol Changes (RFC Process)

Significant changes to the OSP specification follow an RFC (Request for Comments) process:

1. **Open a Discussion** - Start a thread in [GitHub Discussions](https://github.com/cresva/osp/discussions) under the "Protocol Proposals" category. Describe the problem, your proposed solution, and any alternatives you considered.

2. **Community Feedback** - Allow at least 14 days for community discussion. Engage with feedback and refine the proposal.

3. **Draft Specification** - Once the proposal has rough consensus, open a pull request with the specification changes. Reference the discussion thread.

4. **Review** - Maintainers and community members review the specification changes. Address feedback and iterate.

5. **Merge** - Once approved by at least two maintainers, the specification change is merged and included in the next protocol version.

### What Requires an RFC

- New endpoints or capabilities
- Changes to existing endpoint behavior
- Modifications to the trust computation model
- Changes to the negotiation or transaction state machines
- New required fields in existing schemas

### What Does Not Require an RFC

- Typo fixes and clarifications
- Adding examples
- Documentation improvements
- Bug fixes to example code

## Pull Request Process

1. **Fork the repository** and create a branch from `main`.

2. **Make your changes.** Follow the existing style and conventions:
   - Use RFC 2119 language (MUST, SHOULD, MAY) in specification documents
   - Include request/response examples for new endpoints
   - Validate all JSON examples
   - Keep line lengths reasonable (under 120 characters)

3. **Write a clear PR description** that explains what changed and why. Reference any related issues or discussions.

4. **Submit the PR.** Maintainers will review within 5 business days. Be prepared to address feedback.

### PR Checklist

- [ ] Changes are consistent with the OSP specification style
- [ ] All JSON examples are valid
- [ ] curl examples are runnable (against a hypothetical endpoint)
- [ ] RFC 2119 language is used correctly in spec documents
- [ ] Related issue or discussion is referenced

## Specification Change Process

Changes to the protocol specification follow a lifecycle:

```
Proposal -> Discussion -> Draft PR -> Review -> Merge -> Release
```

- **Minor changes** (clarifications, examples) can be merged directly into the current version.
- **Non-breaking additions** (new optional fields, new optional endpoints) are included in the next minor version.
- **Breaking changes** (removed fields, changed behavior) require a new major version and an extended review period of at least 30 days.

## Development Setup

To work with the specification locally:

```bash
git clone https://github.com/cresva/osp.git
cd acp
```

The specification is written in Markdown. No build tools are required.

## Code of Conduct

All participants in the OSP community are expected to be respectful and constructive. Harassment, discrimination, and disruptive behavior are not tolerated.

## Questions?

- [GitHub Discussions](https://github.com/cresva/osp/discussions) for protocol questions
- [GitHub Issues](https://github.com/cresva/osp/issues) for bugs
- [developers.cresva.ai](https://developers.cresva.ai) for implementation documentation
