# Weekly CI usage

Open **Actions → Weekly CI usage → report** for the job summary. The [workflow](../.github/workflows/ci-usage.yml) runs Monday at 03:23 UTC or on manual dispatch. It reads Actions metadata and writes only its job summary. To preview locally with an authenticated GitHub CLI, run `GITHUB_REPOSITORY=MycelLayer/Mycel python3 scripts/ci_usage.py`.

The window includes runs created in the previous complete Monday–Sunday UTC week. Jobs from every attempt of those runs count, even when retried later. Compare workflow paths across weeks. Managed Code Quality has its own row. Job seconds sum recorded execution intervals across parallel jobs. They exclude skipped jobs and do not measure queue delay, elapsed PR time or charges.

Failure rate divides latest failures, timeouts and startup failures by those outcomes plus successes. Cancellations, skips and other outcomes appear separately. Rerunning can change prior results. Missing durations and inaccessible data produce a partial summary and a failed report. Retry after the API limit resets or unfinished runs complete. Daily queries paginate up to the GitHub search limit. The report stops on an API error.

Run `python3 -m unittest scripts.tests.test_ci_usage` for offline checks.
