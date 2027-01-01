# Update PR branches

[Update PR branches](../.github/workflows/update-pr-branches.yml) waits two minutes after a push to MycelLayer/Mycel main. A newer push cancels the previous run. Updates already submitted to GitHub can still finish. Only the trusted main commit is checked out. The job reads PR metadata and never executes contributor code.

## Operating the workflow

1. Select **Actions → Update PR branches → Run workflow** on main. Leave **Update eligible branches** unchecked for a preview. Manual runs do not wait two minutes.
2. Inspect the job summary. Drafts, conflicting or unknown mergeability, missing sources, current heads and branches without unique commits are skipped. A fork also needs maintainer edits enabled and a verified maintainer token.
3. To apply manually, check the box. The script checks the current main tip and PR again before asking GitHub to merge main into the source branch. The [update endpoint](https://docs.github.com/en/rest/pulls/pulls#update-a-pull-request-branch) receives the expected head SHA. There is no rebase, force push, approval or merge into main.
4. Check the resulting PR. The summary records the observed new head and an initial CI status when available. An accepted request can still be pending. Check required jobs on the new SHA and review the diff before merging. Approval policies can require another review after a branch update.

Each run scans all pages of open PRs targeting main, oldest first. The live comparison uses commit IDs because a PR's cached base SHA can lag behind main. Unknown mergeability gets two retries. If GitHub rejects an update due to permissions, a race or branch protection, the job records the HTTP status and continues with other PRs. Review the current state before retrying. Disable this workflow in Actions to stop automatic updates.

## Permissions

The built-in GitHub Actions token handles same-repository branches. It needs pull request and contents write access plus Actions read access. GitHub can hold the resulting PR workflows for [manual approval](https://docs.github.com/en/actions/concepts/security/github_token). This job never approves them.

For eligible forks, a maintainer can configure an Actions secret named `MYCEL_BRANCH_UPDATE_TOKEN` for Mycel-agent. Use a scoped, expiring user credential with only the required repository permissions. GitHub must permit the account to update the source branch. Maintainer edits alone cannot give the built-in repository token access to another installation. Never put credentials in PRs, logs or tracked files.

When configured, the workflow verifies the account via GitHub and uses it for updates and queries. A wrong identity stops the run. Without it, forks stay untouched and appear in the summary. If fork access is unavailable, use **Update branch** as an authorized maintainer. Contributor actions, conflicts and repository policies can still prevent an update.

## Verification

- Run `python3 -m unittest scripts.tests.test_update_pr_branches` and `actionlint .github/workflows/update-pr-branches.yml`.
- Run `python3 -I scripts/update_pr_branches.py` locally for a read-only preview. An optional `GH_TOKEN` raises the API rate limit.
- On the first live update, compare the new head with the target main SHA and confirm the PR stays open with fresh checks. A summary showing pending or missing CI is not a passing check.
