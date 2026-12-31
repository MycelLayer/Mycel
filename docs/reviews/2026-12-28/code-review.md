# Mycel code review · 27 December 2026

Reviewed [`762d8c5`](https://github.com/MycelLayer/Mycel/tree/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f). Archived on 28 December with the [Markdown review](./markdown-review.md).

[Interactive report and four signed test bundles in Traditional Chinese](./Mycel-Bridge-Review.html)

The bridge example asks what two readers can reproduce about a disputed passage. The local readers agreed when given the same inputs. Three findings affect how much a reader can infer from a simulator pass, a verification count or the explanation of a choice.

## Findings in priority order

### 1. The simulator can report an unobserved outcome as matched

In an isolated copy, add `governance-view-received` to `expected_outcomes` in both the [three-peer case](../../../sim/tests/three-peer-consistency.example.json) and its [topology](../../../sim/topologies/three-peer-consistency.example.json). Append this object to the case's `assertions` array and keep the original `minimal-valid` fixture.

```json
{
  "assertion_id": "governance-view-received",
  "description": "The readers received a published View.",
  "severity": "error"
}
```

Run `cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json` in that copy. Open the report named by `report_path`. The run passed with no failures. Every peer listed a single verified revision, yet the summary included `governance-view-received` among its matches.

[`matched_expected_outcomes`](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-sim/src/run.rs#L1503) copies the first nonempty expectations from the case or topology, falling back to the fixture. The simulator performs separate object and replay checks. Its [accepted-head comparison](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-sim/src/run.rs#L794) compares [sets of leaf revisions](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-sim/src/run.rs#L3299). Two readers can share the same leaves while a late View changes the default reading.

**Regression test.** Count an outcome as matched only after its check succeeds. Report unsupported or unexecuted assertions explicitly. An unverified required assertion should prevent a pass. For acceptance tests, fix the object set, complete profile and selection time, then compare the selected revision, rendered state hash and decision trace across readers.

### 2. A successful inspection can precede a failed replay

```sh
cargo run -p mycel-cli -- head inspect doc:sample --input minimal-head-selection --json
cargo run -p mycel-cli -- head render doc:sample --input minimal-head-selection --json
```

Inspection returned `status = ok` and `verified_revision_count = 3`. Rendering correctly rejected the selected revision because its placeholder `hash:state-b` disagreed with the recomputed state. This built-in example is designed for inspection.

[Candidate collection](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-core/src/head.rs#L1552) checks individual revision objects. [Rendering](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-core/src/head.rs#L2531) verifies the selection against the object index and replays it. [Protocol §10.1.2](../../protocol/PROTOCOL.en.md#1012-eligible-heads) requires state verification for eligibility.

**Regression test.** Distinguish an object that passed structural and signature checks from a revision whose state has been replayed. Exercise missing dependencies, a mismatched state and a fully replayable bundle. Only the last should be presented as fully verified.

### 3. The explanation gives score credit for a positive tie

In the first and third cases below, both revisions score 1. The newer revision wins as [§10.1.4](../../protocol/PROTOCOL.en.md#1014-selector-score) specifies. The trace says `higher_selector_score` because [the caller](https://github.com/MycelLayer/Mycel/blob/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f/crates/mycel-core/src/head.rs#L947) tests whether the winning score is positive. That check also succeeds for a tie.

**Regression test.** Derive the reason from the first field that distinguishes the winner from the runner-up after eligibility and viewer checks. Test a 2–1 lead, a 1–1 tie, a 0–0 tie, equal timestamps resolved by revision ID, and a candidate excluded by viewer gating. Assert both the revision ID and the reported reason.

## Reproduce the bridge cases

Download the HTML report, open it locally and save each case's JSON in the repository root. The page displays recorded outputs. Run the CLI to verify them independently.

```sh
for bundle in bridge-one-missing.json bridge-baseline.json bridge-early.json bridge-period.json
do
  cargo run -p mycel-cli -- head inspect doc:bridge --input "$bundle" --json
  cargo run -p mycel-cli -- head render doc:bridge --input "$bundle" --json
done
```

| Bundle | Effective time (s) | Epoch length (s) | Views supplied | 月橋 score | 月牙橋 score | Reading |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `bridge-one-missing.json` | 1,200 | 3,600 | 2 | 1 | 1 | 月牙橋 |
| `bridge-baseline.json` | 1,200 | 3,600 | 3 | 2 | 1 | 月橋 |
| `bridge-early.json` | 1,115 | 3,600 | 3 | 1 | 1 | 月牙橋 |
| `bridge-period.json` | 1,200 | 600 | 3 | 0 | 0 | 月牙橋 |

月橋 has revision timestamp 1,011 and 月牙橋 has 1,021. The third View is timestamped 1,120. It arrives too late for the early query. In the shorter epoch all three Views fall outside the current window. All four bundles share a `policy_hash`. To explain a historical choice, retain the available object IDs and full profile parameters alongside the time, selected revision and trace.

## Local sync and verification scope

The first sync wrote three revisions, two patches and two Views. The next wrote one additional View, and repeating it wrote zero objects. Two independent local stores received all eight objects through peer-store sync and a stream piped to pull. Both agreed on the selected revision, text, state hash and trace before and after index rebuild.

The archive check reran inspection and rendering for the four bundles above and the two [epoch-boundary cases](./markdown-review.md). The resulting JSON matched the saved captures after normalizing input paths. The workspace suite (`cargo test --workspace --locked --offline`) passed 1,257 tests with no failures or ignored tests. The review covered these local paths and examples. It did not exercise public network deployments.
