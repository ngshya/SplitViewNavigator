# Releasing

Every merge into `main` publishes a release. Nothing else does.

1. On `develop`, raise the version in `package.json` with `npm version 0.2.0 --no-git-tag-version`.
2. In `CHANGELOG.md`, write the notes under `## 0.2.0`.
3. Push, and wait for the green check.
4. Try the build in Brave and in Chrome, with the list in [BEHAVIOUR.md](BEHAVIOUR.md).
5. Open a pull request from `develop` to `main`. The `verify` check also makes sure that the version is new and has notes.
6. Merge it. After the checks run once more, the release appears with its zip and the tag `v0.2.0`.

`HoverFocus.zip`, the macOS app of `extras/hover-focus`, is added to the release a few
minutes later. If GitHub has no free Mac, the release stays without it: run the failed
jobs of the workflow again.

If the release fails after the merge, nothing is published: run the workflow
again, or repair it on `develop` with a new pull request.

The Chrome Web Store is updated by hand: see [store/PUBLISHING.md](store/PUBLISHING.md).

## Settings on GitHub

A ruleset on `main`, active and without bypass:

- restrict deletions, block force pushes;
- require a pull request, with 0 approvals and only merge commits;
- require the status check `verify`, from GitHub Actions. Leave "Require branches to be up to date" off: after each merge `main` has a merge commit that `develop` lacks, and the rule would ask to bring it back every time;
- require the results of code scanning, from CodeQL.

A ruleset on `develop`: restrict deletions, block force pushes. Direct pushes stay possible.

Merge commits keep the history of the two branches together. With squash,
`develop` and `main` would drift apart and conflict.
