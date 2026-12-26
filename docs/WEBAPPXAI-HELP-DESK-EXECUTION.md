# WebAppXai Help Desk execution checkpoint

## Context-aware planning and verification

**Local goal complete.** A user can ask for a decision, supply missing facts
in a reply, and see exactly which checks ran before the result was shown.
This work runs in the WebAppX Help Desk. The private model pin is unchanged.

- [x] Infer the terms to collect for a two-quote decision. Compare USD
  prices, dates and warranty lengths. Ask about tradeoffs and explain
  ties without inventing a preference. Keep corrections branch-local.
- [x] Pause missing text, word or conversion inputs and resume the saved
  steps. Keep supplied text literal and preserve approval boundaries.
- [x] Verify arithmetic by inversion, conversions by reverse scaling, and
  differences and recommendations by reconstructing the inputs and checking
  the ordering. Check extracted wording against the original notes.
- [x] Reject altered calculations, invalid dates, conflicting labels,
  unsupported currencies, wrong-field replies and swapped attributions.
- [x] Test offline with the guest template and a signed-in emulator user.

### Acceptance evidence

The [shared Chrome flow](../integrations/webappxai/benchmark/planner-flow.mjs)
asked for missing warranty information and rejected a price supplied instead.
With that gap filled, the price branch chose Beacon ($1,500 less) and the
completion branch chose Atlas (16 days earlier). Correcting Atlas to $9,950
made it $550 cheaper on a new branch. The initial report stayed unchanged.
The flow also checked a report from notes, 54 − 12 → 42 → 48, a conversion
through miles back to 8,000 meters, and a literal “then observe” in a report.

Chrome 159 completed the guest and signed-in runs with zero offline requests.
The signed-in local planner and English chain triggered zero generation calls.
With the same private checkpoint, the separate replay matched 40/40 original
cases, 13/13 fresh cases and both model follow-ups (35 generation calls).
The disposable emulator account was deleted. These are regression checks
for the specified workflows. They do not measure general model accuracy.

Run `npm run webappxai:test` for the local suites. With Vite running, run
`node integrations/webappxai/benchmark/planner.mjs http://127.0.0.1:55763`
using the active loopback port. The guest harness requires Google Chrome
and no weights. See [the walkthrough](../wiki/WebAppXai-Help-Desk.md#plan-a-decision-in-a-thread).

### Scope

The [planner](../src/webappxai/planner.ts) stores unfinished steps on the
selected answer. The [proposal workflow](../src/webappxai/proposals.ts)
accepts two named bids with comparable terms. The
[numeric checks](../src/webappxai/result-checks.ts) and
[text checks](../src/webappxai/text-ops.ts) verify consistency against
local inputs. External accuracy, unstructured model replies, extra decision
criteria and real-world vendor selection remain outside these checks.

## Plain-English routing goal

**Complete.** All 20 operations can run from English requests without
command prefixes. The [parser](../src/webappxai/language.ts) recognizes
supported phrases and [numeric expressions](../src/webappxai/numbers-language.ts).
The [router](../src/webappxai/router.ts) passes the selected step's values
to the existing operations. Only user instructions enter the parser.

- [x] Keep exact FAQ matches first and retain citations on derived summaries.
- [x] Support optional plan previews and up to 20 operations per message.
- [x] Pause before each change or browser reading. Cancel the remaining
  steps on refusal and pause when required input is missing or incompatible.
- [x] Keep pasted source blocks literal. Bind a correction to the selected
  key even when its value contains an equals sign. Ask for a key when
  “recall it” has no selected note.
- [x] Keep completed results individually selectable. Preserve original
  text, amounts and word meanings in replies without mixing sibling prompts.
- [x] Keep explicit commands, their four-line batches and read-only plans.
- [x] Check guest and signed-in offline Chrome behavior. Replay the model
  regression suites with the existing pinned weights.

### Offline evidence

The [shared Chrome check](../integrations/webappxai/benchmark/chain.mjs)
submits one English plan covering the plan operation and 19 actions. It
checks every result, including all four separate approvals after **Run plan**.
It selects the earlier 52 − 17 result and asks *Add 4 then multiply by 2*.
The branch gives 39 and 78. The same check ran as a guest and with the
private checkpoint loaded through the local Firebase Auth emulator.

Chrome 159 recorded zero offline requests. The signed-in trace recorded
zero generation calls on the English chain and its selected reply. The
independent 40 original cases, 13 fresh cases and two follow-ups matched
their reviewed outputs with 35 model generation calls. These checks
establish regression coverage for the tested prompts.

Run `npm run webappxai:test` and, with Vite running, use
`node integrations/webappxai/benchmark/natural.mjs http://127.0.0.1:55763`
with your loopback port. This guest check also exercises Tab completion,
a cited FAQ summary, a shared source for three actions, branch selection,
approval, cancellation, clearing and storage cleanup. The signed-in
regression replay requires separate access to the private checkpoint.

The interpreter uses English patterns. Unsupported first requests can
fall through to the loaded model. Ambiguous chains may need shorter steps.
See the [guide](../wiki/WebAppXai-Help-Desk.md#chain-requests-in-plain-english).

## Original local operation goal

Extend the five local Help Desk commands to **20** while preserving the
10,003 source-backed answers, the private model pin and the public template.
All **15 of 15** additional operations passed the offline interaction check.

- [x] Start with `##define` and `##synonym`. Preserve separate senses and
  carry the selected word through replies.
- [x] Add `##compare`, `##extract`, `##summarize`, `##report` and `##classify`.
  Pass the original input between related text operations.
- [x] Convert 28 supported units across six dimensions with `##convert`.
  Reuse the original amount when changing the destination unit.
- [x] Support `##remember`, `##recall`, `##correct`, `##verify` and `##learn`.
  Preview changes, reject stale approvals and discard the notebook with
  the chat. Compare text against a cited FAQ or approved entry.
- [x] Ask for one-time approval with `##observe`. Preview two to four
  read-only steps with `##plan`. Reject nested plans and side effects.
- [x] Exercise guest commands and selected branches offline in Chrome.
  Replay the signed-in reference replies with the existing private checkpoint.

The [command guide](../wiki/WebAppXai-Help-Desk.md) has examples for every
operation. The local notebook holds at most 50 approved notes and examples.
`##learn` adds an exact question and answer for this chat only. It never
trains or publishes a model. `##verify` compares text, and text analysis
uses local heuristics. Review the source before relying on a result.

### Rebuild the English reference data

The first Help open loads the same-origin dictionary once for the document.
Wait for **Dictionary ready** before going offline. The English data is
independent of the private checkpoint and does not increase the FAQ count.
The [notice](../public/wordnet-notice.txt) accompanies the public build.

Download the [Open English Wordnet 2025 JSON archive](https://en-word.net/downloads/english-wordnet-2025-json.zip)
outside the checkout. Run `python3 integrations/webappxai/build-lexicon.py /path/to/english-wordnet-2025-json.zip`.
The [builder](../integrations/webappxai/build-lexicon.py) checks the archive
digest before indexing 127,311 normalized words and phrases against 107,519
senses. The 4,597,426-byte compressed asset includes source and adaptation
credits. Repeat the tests below after regenerating it.

## Local routing in the Help Desk

Open **Help → Commands** or type `##`. Choose an example with the arrow
keys and Tab, edit it and press Enter. To send a batch, use Shift+Enter
between commands. Each of up to four commands gets its own reply.

| Try this | What the Help Desk does |
| --- | --- |
| `How can I create a new page in .SYSTEMX?` | Returns the reviewed LAN instructions and their source links. |
| `##faq ###lan ###add ###page` | Uses a reviewed short keyword set for the same instructions. |
| `##faq payroll-period-length` or `###length ###payroll ###period` | Uses an exact topic ID or all its words in any order. If two IDs share a set of words, choose the exact ID from the reply. |
| `##status ###page ###network ###model` | Reads the public page or section, browser connectivity indicator and current model state. It does not probe an external service. |
| `##calc 47 - 13` | Returns the complete calculation. Use two integers of up to 18 digits each with `+`, `-` or `*`. |
| `##brief ###vision Duplicate route ###sound Click` | Starts a local brief with the observations you supply. |
| `##help` | Shows the examples and available fields. |

Select **Reply to answer** on the calculation and ask *Explain the result
in a sentence.* Reply to the explanation with *Now add 6* to get 40.
These follow-ups use the selected calculation's operands and result.

Select **Reply to answer** on the brief and send `##brief ###control Add local page`.
Now the action and the message together identify a documented issue. The
reply includes the matching FAQ guidance and source. Reply to the first
brief again to try a different action without changing either prior reply.

Briefs support `###vision`, `###sound`, `###motion`, `###feeling`, `###control`
and `###data`. Each field accepts up to 240 characters. These are manual
observations. No camera, microphone, emotion detection or device control
is enabled. A brief can reuse the selected parent brief's fields and take a
fresh reading of the app status. Clear chat or close Help to discard them.
No conversations are saved for training.

The [router](../src/webappxai/router.ts) checks the [FAQ index](../src/webappxai/faq.ts)
first. It then handles explicit commands, reviewed shortcuts and simple
calculations locally. Unknown commands request clarification. Other prose
continues to the existing on-device model when loaded. A model follow-up
sees at most eight turns from the selected branch, including only the
selected command from a batch. A new story request following a calculation
starts with fresh context unless it refers back to the math. Neither the
model pin nor its weights change.

The catalog contains **10,003 distinct answers** with **10,836 phrasings**.
The router tests in `npm run webappxai:test` check every phrasing, ID and
unordered topic signature. With Vite running locally, run
`node integrations/webappxai/benchmark/router.mjs http://127.0.0.1:55763`
using the actual local port. This Chrome check opens Help, goes offline
without a model, and tests completion, citations, batches, branch edits,
clearing and the fallback prompt. The signed-in research checkpoint has
a separate offline regression suite.

### Local verification

Chrome 159 at 390 × 650 passed the offline command check against both
Vite development mode and the public build preview. It exercised all
15 additions, including dictionary follow-ups, a report made from the
source behind a summary, a corrected note, a canceled note, a one-time
observation and a two-step plan. It requested no model assets, made no
offline network requests and left local storage, session storage and the
IndexedDB database list unchanged. All 639 distinct catalog revision and
path pairs resolved to Git files. When the dictionary request failed,
the FAQ and calculator still worked. Reconnecting loaded the raw gzip data
and the dictionary worked offline again, including after reopening Help.

The local Firebase Auth emulator rejected signed-out access to the private
weights. With checkpoint `068509b57631f9cb3090d10550da8995e782d9c9` loaded
after sign-in, all 20 local commands triggered zero model calls.
The regression replay included 35 model generation calls and matched
40/40 original replies, 13/13 fresh replies and both follow-ups, including
the bakery porch in Jack's story and the updated Heron and Lumen collection
times. Chrome made no offline requests. The temporary test account was
deleted. These are regression results for fixed inputs.

In a separate signed-in check, a batch containing device status,
`##calc 3 + 4` and a brief produced three replies without a generation
request. Asking for an explanation returned “Adding 3 and 4 gives 7.”
Starting a new Jack story from that calculation reproduced the reviewed
story and the answer about the bakery porch.

## Earlier catalog milestone

At 10,000 distinct answers the catalog recognized 10,793 question phrasings including aliases.
The lexical training corpus is outside this Help Desk count. The final batch covers portal persistence, integration defaults, and Firebase runtime configuration.
The catalog test in `npm run webappxai:test` resolved all 10,793 phrasings to
their expected answers and revision-pinned source URLs. Regression assertions
cover combined capitalization, apostrophe, line-break, and trailing punctuation
normalization, plus exact lookup rejection when interior punctuation changes. A separate Git tree
check found all 632 distinct revision-and-path pairs as Git blobs. On December 3, 2026, the final local Chromium run passed 12 checks against the
Firebase Auth emulator. It verified an offline Docs FAQ answer and pinned link
before loading the model, a threaded offline model reply after loading, zero
generation requests, and unchanged conversation storage. Closing Help cleared
the transcript. Signed-in tests verified worker and asset digests, local
generation, cache reuse, cross-tab sign-out, and account isolation. The test
deleted its temporary emulator users.

### Catalog maintenance

1. Expand the [Help Desk catalog](../src/webappxai/helpdesk-faq.json) in batches
   from supported workflows, operator guides, and exercised application
   behavior. Prioritize common user tasks and failures. Link each answer to its
   exact source revision.
2. Count one answer per distinct fact, decision, or user task. Store rewordings
   as aliases. Compare new entries with the existing catalog for semantic
   duplicates, and verify source paths and normalized question uniqueness.
   Update this checkpoint with each verified count.
3. Run the browser check on each release candidate. Verify
   exact FAQ lookup with the model unloaded, a pinned source link, and a
   threaded local model follow-up. Check network requests and saved guest
   conversation records with Chromium offline.
4. Update the WebAppX README and GitHub wiki with the final counts, instructions,
   and observed results. Run the repository release checks, push WebAppX main
   and the wiki, and read back both remote revisions.
