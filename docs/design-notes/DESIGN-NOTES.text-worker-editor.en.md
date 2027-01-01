# Text-worker Editor

Status: design draft

This note describes a future editor surface for serious text work on top of Mycel.

The main design principle is:

- the editor should feel powerful enough for real text workers
- the editor should not turn presentation-layer convenience into protocol truth
- structured history and accepted-state derivation should remain visible
- rich authoring should arrive after reader-first protocol validation, not before it

See also:

- [`DESIGN-NOTES.first-client-scope-v0.1.en.md`](./DESIGN-NOTES.first-client-scope-v0.1.en.md) for why rich editing is deferred from the first client
- [`DESIGN-NOTES.mycel-app-layer.en.md`](./DESIGN-NOTES.mycel-app-layer.en.md) for the client/runtime/effect split
- [`DESIGN-NOTES.canonical-text-profile.en.md`](./DESIGN-NOTES.canonical-text-profile.en.md) for a likely reading-oriented profile family
- [`DESIGN-NOTES.commentary-citation-schema.en.md`](./DESIGN-NOTES.commentary-citation-schema.en.md) for commentary and annotation-related structures
- [`DESIGN-NOTES.forum-app-layer.en.md`](./DESIGN-NOTES.forum-app-layer.en.md) for document-anchored discussion that can promote debate outcomes into text-facing candidates
- [`DESIGN-NOTES.text-worker-editor-implementation.en.md`](./DESIGN-NOTES.text-worker-editor-implementation.en.md) for a concrete implementation sketch

## 0. Goal

Define what a rich editor for text workers should look like once Mycel is ready for an authoring-heavy client layer.

The target user is not a casual note taker.
The target user is a text worker such as:

- an editor of long-lived reference texts
- a scholar or commentator
- a translator
- a legal or policy drafter
- an archivist or textual curator
- a maintainer of governed documentation

The goal is not to clone one existing word processor.
The goal is to identify what those users actually need, and how that should map onto Mycel objects, history, governance, and accepted reading.

This editor note should be read together with the forum app note:

- the editor is the main authoring and review surface for text workers
- the forum app is the discussion surface for document-anchored debate, review, and promotion into candidate text-facing records

### A commentator returns from offline work

A commentator opens an alternative edition, adds a note to a phrase and works offline. On reconnect, the group has adopted a reading that splits the passage in two. The commentator needs three answers before submitting anything:

1. What did I change in the edition I opened?
2. How does my draft differ from the reading the group now uses?
3. Can someone still follow my note to the exact words I read?

[The editor state model](#101-editor-state-model) keeps the two comparisons distinct. [The annotation lifecycle](#121-annotation-lifecycle) preserves the original evidence. These are future authoring requirements. The [Reader MVP](../reader/READER-ROADMAP.en.md) stays read-only.

## 1. Why This May Become the First Major App-layer Demand

The text-worker editor is likely to become the first major app-layer demand on top of Mycel.

That does not mean it should be the first fully delivered app.
It means this is the first place where Mycel's protocol value turns into an obvious product need.

This demand is strong because serious text work often requires all of the following at once:

- long-lived revision history
- heavy annotation and commentary
- multiple candidate readings or branches
- explicit citation and provenance
- a visible distinction between draft state and accepted state

Those needs appear directly in legal drafting, scriptural and commentary work, historical scholarship, governed reference texts, and archival curation.

In those domains, ordinary word processors are familiar but insufficient, and protocol-inspection tooling is precise but insufficient.
Mycel therefore needs an authoring client that can bridge the two.

This is why the editor should be treated as a likely first major app-layer demand, even if reader-first protocol validation still comes earlier in the build order.

## 2. Current Tooling and Its Pain Points

Text workers who produce or maintain heavily annotated texts do not use one perfect editor today.
They usually assemble a tool stack.

### 2.1 Word Processors

Common tools:

- Microsoft Word
- LibreOffice Writer

Common users:

- legal drafters
- policy writers
- historians writing long-form prose with notes
- many religious-studies and commentary authors during drafting

Strengths:

- mature footnotes and endnotes
- comments and tracked changes
- familiar rich-text editing
- print-oriented output

Pain points:

- long documents with dense notes become hard to manage
- version branches are awkward and often collapse into file duplication
- commentary, body text, and source logic are mixed together
- revision history is visible but not strongly verifiable

### 2.2 Scholarly Typesetting Systems

Common tools:

- LaTeX
- Overleaf

Common users:

- historians
- textual scholars
- religious and classical studies authors
- citation-heavy academic writers

Strengths:

- strong footnotes, references, and cross-references
- good control over long-form structure
- strong export and publication output

Pain points:

- authoring is not comfortable for many non-technical text workers
- collaboration and commentary often feel bolted on
- the system is strong at typesetting but weak at representing competing accepted readings
- branch meaning is still mostly external to the text model

### 2.3 Structured Text and Encoding Editors

Common tools:

- TEI XML workflows
- oXygen XML Editor

Common users:

- scripture editors
- critical edition teams
- digital-humanities projects
- archivists and textual curators

Strengths:

- excellent structural precision
- explicit markup for variants, references, and semantic units
- good fit for preservation-oriented text engineering

Pain points:

- editing feels far from ordinary writing tools
- training cost is high
- reading and editing surfaces are often separate
- structure is explicit, but accepted-state and governance reasoning are still not naturally presented to end users

### 2.4 PDF, Annotation, and Research Stacks

Common tools:

- Adobe Acrobat
- Zotero
- Hypothes.is
- Obsidian

Common users:

- legal researchers
- historians
- religion and scripture researchers
- commentary-heavy scholars

Strengths:

- convenient highlighting, side notes, and research collection
- useful for source reading and excerpt gathering
- good for personal workflows

Pain points:

- annotations often remain trapped in the reading tool
- reading notes and accepted text history are split across systems
- export may preserve content but not the reasoning chain behind accepted results
- these tools help collect evidence, but they do not provide a governed text surface

### 2.5 Annotation-first and Review-oriented Systems

Some current tools do treat annotations as more explicit objects.
They are important reference points even when they are not complete text-worker editors.

Representative examples:

- Microsoft Word comments
- Google Docs comments
- PDF annotation systems
- Hypothesis
- CATMA
- INCEpTION

Useful comparison:

- Word and Google Docs have convenient annotation editors, but the annotation layer remains largely subordinate to a platform-owned document model
- PDF annotation systems have strong annotation objects, but they are attached to fixed reading artifacts rather than living authoring documents
- Hypothesis is strongly annotation-first and object-oriented, but it is primarily a reading and discussion system rather than a rich text authoring environment
- CATMA and INCEpTION treat annotations as first-class structures, but they are oriented toward research annotation workflows more than familiar word-processor-style writing

This produces a recurring split in current tooling:

- mainstream editors are easier to write in
- annotation-first systems are better at making annotations explicit and durable

Mycel should not copy either side blindly.
It should aim to combine:

- the ease of Word- or Docs-like editorial interaction
- the explicit annotation object model found in annotation-first systems

### 2.6 Shared Cross-domain Pain Points

Across law, scriptural work, and historical scholarship, the repeated problem is not lack of editing tools.
The repeated problem is that the important layers are fragmented.

What is usually split apart today:

- main text
- annotations and commentary
- source references
- branch alternatives
- review and acceptance logic
- durable, replayable history

This fragmentation produces the same recurring failures:

- users can see revisions but cannot easily verify how a final state was formed
- multiple valid alternatives exist, but the default reading is hard to explain
- exported artifacts preserve text better than they preserve decision logic
- the platform or file format often becomes the hidden authority

Mycel's opportunity is not to build another generic rich-text editor.
It is to build a text-worker editor where text, annotation, branching, accepted reading, and governance remain part of one explicit and inspectable system.

## 3. Why This Needs Its Own Note

Mycel can succeed as a protocol before it succeeds as a rich editor.
That does not mean the editor question is secondary in the long run.

If Mycel is meant for serious text systems, a strong text-worker editor is eventually necessary because:

- serious users will not stay inside CLI or inspector-only tooling
- plain textarea authoring is too weak for long and structured texts
- governance without practical authoring becomes curator-only rather than worker-usable
- preservation-quality text work often includes structure, commentary, revision comparison, and controlled formatting

The editor therefore deserves explicit design boundaries rather than being treated as a generic future UI task.

## 4. Core Design Rule

The editor should behave like a capable word-processor-style client at the surface layer while preserving Mycel's protocol discipline underneath.

That means:

- users may see polished authoring affordances
- the protocol still stores canonical objects rather than opaque editor snapshots
- visual convenience must not erase branch history, object history, or governance context
- layout choices should not silently redefine accepted textual state

In short:

- rich surface
- explicit structure
- replay-safe history
- profile-governed reading

## 5. What Must Feel Familiar

The editor should feel familiar to text workers in at least these ways:

- direct text editing without visible object mechanics during ordinary writing
- block-level structure that can be moved, revised, split, merged, and annotated
- headings, lists, quotations, inline emphasis, citations, notes, and references
- robust undo and redo
- visible change tracking or revision comparison
- export or print-friendly reading views
- keyboard-centric workflows for heavy users
- copy/paste that does not destroy structure

Users should feel that the tool is capable of real editorial work, not merely protocol inspection.

## 6. What Must Not Be Copied Blindly

A Word-like experience is useful as a usability reference, but not as a storage model.

The editor should not assume:

- one mutable document blob as the canonical truth
- invisible silent overwrite of prior state
- formatting-only edits as if they were detached from structured history
- private local state as the authoritative reading state
- ad hoc local merge rules that bypass profile-governed results

The editor must not make Mycel look simpler by hiding the very properties that make Mycel valuable.

## 7. Recommended Model Split

The text-worker editor should be treated as three coordinated surfaces:

1. authoring surface
2. reading surface
3. history and governance surface

These surfaces may live in one client, but they should remain conceptually separate.

### 7.1 Authoring Surface

Used for writing, restructuring, and preparing candidate revisions.

It should optimize for:

- fast editing
- structural clarity
- annotation workflows
- revision production

### 7.2 Reading Surface

Used for reading accepted text or an explicitly chosen alternative branch.

It should optimize for:

- stable presentation
- profile-aware reading
- citation and note visibility
- minimal noise

### 7.3 History and Governance Surface

Used for understanding why one reading is accepted and what alternatives exist.

It should optimize for:

- branch inspection
- revision comparison
- provenance inspection
- accepted-head explanation
- profile and view visibility

The editor should not collapse these three concerns into one undifferentiated screen.

## 8. Recommended Text Model

The editor should be block-aware and structure-aware.

At minimum, it should assume:

- text is not one giant mutable field
- blocks are real operational units
- inline markup exists inside block content
- metadata can attach to documents, blocks, or commentary objects
- annotations may be represented by separate linked structures rather than inline-only hacks

The editor may render a smooth continuous page.
It should still preserve block identity and block history underneath.

Recommended visible units:

- title
- section heading
- paragraph
- quote
- list item
- code or literal block when relevant
- footnote or note reference
- citation anchor

## 9. Formatting Philosophy

Formatting should support meaning rather than dominate meaning.

The editor should prioritize:

- semantic structure first
- stable text reconstruction second
- rich visual presentation third

The protocol-facing authoring model should favor:

- heading levels rather than arbitrary font-size mutation
- quotation blocks rather than arbitrary indentation-only styling
- explicit citation and note structures rather than purely visual superscripts
- reusable inline marks with bounded semantics

The editor may allow presentation-oriented controls, but those should map to constrained structures where possible.

## 10. Revision and Change Tracking

A serious text-worker editor must make revision history usable.

Required behaviors:

- show draft changes before publication
- compare one candidate revision to another
- compare accepted text to a branch candidate
- show block-level additions, removals, moves, and replacements
- expose authorship and signing context where policy allows

Recommended behaviors:

- a side-by-side diff mode
- a reading-focused "clean accepted text" mode
- a "what changed and why" summary mode

The editor should not pretend that all edits are equivalent.
Structural edits, textual edits, and governance effects should remain distinguishable.

### 10.1 Editor state model

Keep the author's work separate from the group's decision. A change in the active profile can change the reading while leaving every draft byte intact.

| User action | What the editor keeps | What the author sees |
| --- | --- | --- |
| Start from revision A | Document, exact base A, opening profile and decision context if available | The edition being edited, even when A is an alternative |
| Save or reopen offline | Local edits, draft anchors and undo history against A | A recoverable draft and the age of any cached reading |
| Compare after reconnect | A unchanged, plus a separate comparison target B | A → draft shows the author's edits. B → draft includes differences already present in A. |
| Prepare a candidate | Explicit parents, validated operations and the reviewed result | What will be signed, including any new parent or changed target |
| Submit | Candidate identity, submission outcome and any receipt | Delivery status alongside the independent reading decision |

Undo and redo operate on local work. Changing a prepared edit invalidates its review and any signature for the changed payload. To reverse a published change, prepare a compensating candidate against an explicit base and review intervening edits. Keep the original revision and decision history accessible.

## 11. Branches, Alternatives, and Acceptance

Use the [Reader decision labels and evidence rules](../reader/ACCEPTANCE.en.md#r010-reading-the-labels) in every view and export. Let the reader open an alternative without changing the governing profile or moving a draft.

| Evidence | Display |
| --- | --- |
| Graph ends at a revision | Structural tip, qualified by available history. Eligibility requires verification under the applicable rules. |
| A selector returned a revision | Selected revision. Show support and any evidenced tie-break separately. |
| A reproducible decision binds the document to a fixed profile | Accepted head for that profile, dataset and effective time. Offer the policy, scores and decision trace. Zero support is possible. |
| An explicit review record or rule identifies work awaiting a decision | Pending proposal for that group and time. Distinguish unassessed from assessed with none pending. |

When no head qualifies, show `no_eligible_head`. When activation is frozen or delayed for all remaining candidates, show `blocked`. Use `no_consensus` only under an explicit agreement rule. Explain missing evidence or failed verification separately. Never fill a missing decision with the newest edit. Keep fixed revisions available for inspection when their content is available.

## 12. Commentary and Annotation

Text work often includes more than linear prose authoring.

The editor should support:

- commentary attached to ranges or blocks
- citation anchors
- source references
- editor notes
- optional interpretation layers
- bounded dispute markers when profiles support them

Recommended rule:

- commentary should be representable as explicit objects or linked structures, not merely as visual margin text

This keeps annotation durable, addressable, and auditable.

### 12.1 Annotation lifecycle

A fixed note answers “what did the author annotate?” A mapping to another edition answers “where might that passage appear here?” Keep both answers available. Follow the [citation schema](./DESIGN-NOTES.commentary-citation-schema.en.md) for source references and any stricter profile requirements.

Suppose a note quotes **非常道** in block P of revision A, **道可道，非常道。** The following are alternative edits to A.

| Target edition | Result for the note |
| --- | --- |
| P moves with the same text | Offer the matching passage in its new position. The fixed link still opens A/P. |
| P splits after the comma into P and Q | Offer Q if the mapping is unique. A note spanning the split needs both fragments in order. |
| A merge leaves two indistinguishable occurrences | Mark the mapping ambiguous and show both choices. |
| The phrase is deleted or replaced by 非恆道也 | Mark the original quotation unmatched. A commentator may record a related passage with an explanation. |
| The target edition cannot be loaded | Show unavailable and allow retry. Absence of evidence cannot establish deletion. |

A suggested match stays provisional. Confirmation adds a link with its target revision, reviewer and rationale while preserving the original citation. Rejection leaves the original alone. If a client cannot represent a multi-block range, show it for manual review without truncating it. See [implementation details](./DESIGN-NOTES.text-worker-editor-implementation.en.md#101-resolving-a-note-in-another-edition).

## 13. Macro-style Actions vs Add-in Extensions

The editor should distinguish between two different extension models:

- macro-style actions
- add-in extensions

These are not interchangeable.
They serve different trust models, distribution models, and implementation phases.

### 13.1 Macro-style Actions

Macro-style actions are the narrower and earlier model.

They are appropriate when a user:

- selects a range or block
- invokes a known command
- expects a bounded transformation, annotation, or editorial helper

Examples:

- normalize a citation form
- convert a selected span into a quote or note anchor
- attach commentary to the current selection
- generate a draft summary or label for the selection

Recommended characteristics:

- local or built-in by default
- explicit invocation by the user
- bounded input and bounded output
- no direct authority over protocol persistence
- results surfaced as draft edits, commentary objects, or candidate revisions

Macro-style actions are useful because they let the editor support real text-work automation before a full extension platform exists.

### 13.2 Add-in Extensions

Add-in extensions are the broader and later model.

They are appropriate when a third-party capability needs structured integration with the editor, for example:

- legal or scriptural source databases
- citation providers
- import and export adapters
- AI-assisted review or suggestion systems
- domain-specific textual analysis tools

Recommended characteristics:

- explicit capability boundaries
- permissioned access to selection, document projection, commentary, and publish intents
- versioned interfaces
- isolatable failure behavior
- stronger distribution and trust controls than local macro hooks

An add-in system should be treated as platform architecture, not just editor convenience.

### 13.3 Why Macro-style Actions Should Come First

Macro-style actions should arrive earlier because they solve immediate authoring needs with lower architectural risk.

They allow the project to validate:

- selection-driven editorial actions
- action-to-draft mapping
- action-to-commentary mapping
- how transformed output should remain inspectable

without committing too early to a full ecosystem API.

### 13.4 Non-negotiable Rule for Both Models

Neither macros nor add-ins should be allowed to silently redefine canonical state.

The system should avoid:

- direct opaque writes to protocol storage
- hidden mutation of accepted text
- extension-specific merge rules that bypass profile-governed derivation
- uninspectable transformations that cannot be reviewed as edits, commentary, or revision candidates

In Mycel, an extension mechanism is acceptable only if its output stays visible inside the history, branch, and governance model.

## 14. Offline and Local-first Behavior

The editor should assume intermittent connectivity and delayed publication.

Recommended behavior:

- local drafting without immediate sync
- local persistence of drafts and branch context
- explicit publish or submit steps
- visible reconciliation after reconnect

The editor should avoid:

- pretending that unpublished local state is already globally accepted
- silently rewriting local authoring history after sync
- hiding failed publication or signature checks

### 14.1 Reconnect with a changed reading

Restore the draft against A before refreshing the decision. If B is now accepted, offer three explicit choices:

- Continue on A as a separate candidate where policy permits.
- Reapply the edits to B in a new draft, keeping the A checkpoint.
- Resolve differences manually and review the intended parents under the applicable merge rules.

Recheck annotations and show the resulting diff before signing. If B is unavailable, preserve local work and explain which comparisons or checks must wait. A profile switch alone never changes parentage.

## 15. Import and Export

A serious editor should not trap users in a purely internal format.

Minimum import and export goals:

- import bounded rich-text structures from common editorial sources
- export accepted text into stable reading formats
- export branch comparisons when needed for review
- preserve citations and notes where feasible

The preferred direction is:

- import convenience
- protocol normalization inside Mycel
- explicit export views out of Mycel

Mycel should not treat arbitrary external word-processor markup as canonical truth.

For a clean export, identify the edition and disclose omitted notes. For editorial review, include both comparison endpoints, citations and unresolved mappings. For independent verification, package the fixed source references and replay evidence. Include the governing profile, data boundary, time and decision evidence for any acceptance claim. Mark missing evidence explicitly and limit claims to what the recipient can check.

## 16. Explicit Non-goals

The first version of a text-worker editor should not attempt all of the following at once:

- perfect layout parity with desktop publishing tools
- full spreadsheet-like tables and page-layout engines
- unconstrained embedded objects
- real-time arbitrary multiplayer editing as the first requirement
- secret or proprietary cloud-only collaboration assumptions
- plugin ecosystems before the text core is stable

The first serious editor should be text-first, structure-first, and history-first.

## 17. Recommended Build Sequence

The text-worker editor should be built only after the reader-first core is stable.

Recommended phases:

1. accepted-text reader with branch and history inspection
2. narrow structured draft editor
3. candidate revision workflow with diff and publish
4. commentary and citation tooling
5. richer word-processor-style surface polish

This sequence matters.
If the project starts with surface polish before accepted-state clarity, the editor will look powerful while hiding the protocol's real model.

## 18. Minimal Success Criteria

A first serious text-worker editor is successful if an editor can:

1. open one document family
2. read the accepted text cleanly or understand why no accepted reading is available
3. inspect alternative heads
4. draft a structured revision without seeing raw protocol mechanics
5. compare the draft to its base and independently to the current accepted text when available
6. publish a candidate revision with explicit authorship and verification checks
7. review commentary, citations, and branch context without leaving the client

Also test the opening scenario. Reopen the offline draft, switch profiles, split the quoted block and interrupt submission. Verify that the original link still opens A/P, the base stays A, both diffs are labeled, and an uncertain submission survives restart without a duplicate. Repeat with no eligible head and check that the editor offers no invented accepted text.

## 19. Open Questions

- Should comments and annotations be separate commentary objects by default, or may some profiles allow inline note objects inside the main text flow?
- How much presentation freedom should the editor allow before it begins to undermine canonical-text stability?
- Should publication of candidate revisions be restricted to editor-maintainers in some profiles, or should ordinary authors draft freely while governance decides visibility later?
- What is the smallest interoperable import target that makes migration from existing editorial tools practical?
- When should collaborative presence or live cursors appear, if at all, relative to accepted-state and branch clarity?
