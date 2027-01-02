# MycelLayer repository transfer record

Mycel moved from a personal account (`<former-owner>/Mycel`) to
[MycelLayer/Mycel](https://github.com/MycelLayer/Mycel). The repository kept
its name. MycelLayer owns the project on GitHub. The protocol is still called
Mycel.

The original transfer plan covered the source account's permissions, the
destination organization's settings, a repository inventory and a pause in
changes during the move. The earlier version of this file remains in Git
history. The transfer is complete, so skip its pre-transfer commands.

## Checking an older clone

Check the remote before changing it. For a clone that still points directly to
the former repository, update `origin` to the organization URL. Keep intentional
fork remotes intact.

```bash
git remote get-url origin
git remote set-url origin https://github.com/MycelLayer/Mycel.git
git fetch origin
```

## Post-transfer verification

Use these checks when diagnosing a stale link, access problem or failed
deployment. They describe what to verify, without assuming that any particular
setting survived the move.

- Confirm the repository owner, default branch and access to issues, pull
  requests, discussions and releases.
- Review team access, review requests, branch rules and issue assignment.
  Follow [the maintainer publishing policy](AGENT-ENVIRONMENT.md#maintainer-github-identity) for agent writes.
- Check workflow permissions, deployment environments, secrets, variables,
  webhooks, installed apps, deploy keys and package ownership.
- Check the latest CI and Pages runs. Verify the
  [public site](https://mycellayer.github.io/Mycel/), language links, badges
  and share cards with the [release checklist](OUTWARD-RELEASE-CHECKLIST.md).
- Use the organization path in documentation, clone instructions and automation.
  Check legacy redirects using an existing old link if needed.

The following commands check the project with an authenticated GitHub CLI.

```bash
gh repo view MycelLayer/Mycel --json nameWithOwner,url,defaultBranchRef,viewerPermission
gh issue list --repo MycelLayer/Mycel --limit 5
gh pr list --repo MycelLayer/Mycel --limit 5
gh run list --repo MycelLayer/Mycel --branch main --limit 5
```

If a redirect fails, record the affected surface, time and mitigation. Update
the broken link at its source. Keep the former repository path unused while
legacy links depend on it.
