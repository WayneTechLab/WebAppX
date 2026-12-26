# WebAppXai in the Help desk

Open **Help** in the lower-left corner of WebAppX to use the FAQ and **Contact
support**. The optional **WebAppXai · Research pilot** runs on your device.
On 32 independent Help desk questions, pilot 004 answered **3/32 (9.4%)**
correctly. The previous pilot answered **1/32** on the same questions. Use the
curated FAQ and project documentation for setup and operational guidance.

## Question completion and answer format

Type a question such as **How do I add a page in .SYSTEMX?** to see up to
three matching FAQ suggestions. Use **↑/↓** to select, **Tab** to complete
the input, **Enter** to send, or **Esc** to dismiss. Tapping a suggestion
also completes the input. Answers can show headings, steps, tables, code
and pinned source links. The FAQ is available without a model download.

## Plan a decision in a thread

Open **Help** and send *Compare two contractor proposals and prepare a
client report*. The local planner asks for the terms it needs. Use
**Reply to answer** on the card you want to continue. An unthreaded
message starts a new question. You can try this as a guest.

1. Reply to **Details needed** with the two lines below. Use **Shift+Enter**
   between lines if typing.

   > Atlas: $12,000, completion 2027-04-15, warranty 2 years.
   >
   > Beacon: $10,500, completion 2027-05-01.

2. Reply *3 years* when the planner asks for Beacon’s warranty. A price
   in that slot leaves the existing price alone.
3. On the comparison, reply *Price matters most*. Beacon costs $1,500
   less and offers another year of coverage.
4. On that same comparison, reply *Earliest completion*. Atlas finishes
   16 days earlier. The first report stays unchanged.
5. On the **price** report, reply *Atlas: $9,950*. The revised report
   recommends Atlas and shows the new $550 saving. The original quote
   still appears on the other branches.

Use two distinct names followed by a colon, positive dollar amounts in
USD, exact dates in YYYY-MM-DD format and whole years or months of warranty.
Use *no warranty* for zero coverage. If several fields are missing, name
the contractor on each line. The planner checks calendar dates, compares
prices in cents and converts warranties to months. It asks which term
matters most when the offers trade advantages. An offer that matches or
beats the other on every term and leads on at least one can win directly.
Identical terms produce a tie. Review scope, fees and exclusions yourself.

### Resume a missing step

| Send | Reply on the question | Expected result |
| --- | --- | --- |
| Write a professional report for my client | Ana owns 12 tickets. Ben will review them on Friday. | A report with both statements and the next step |
| Convert 8 km then convert it to meters | miles | About 4.971 miles, then 8,000 meters |
| Define then give me synonyms | durable | A definition and related words grouped by meaning |
| Summarize this then write a client report | A block of project notes | Both results use the original notes |

Text supplied to a missing step stays literal. Words such as “then observe”
inside your notes cannot add a browser reading. Previously requested
readings and notebook changes still need separate approvals. Reply *cancel*
to stop that continuation. **Clear chat**, closing Help or changing accounts
discards the in-memory conversation and unfinished steps.

### What Checked means

The receipt describes a specific test. Arithmetic runs through an inverse
operation. Unit conversions use separate scales to convert back within
rounding tolerance. The proposal planner reconstructs both quotes from the
differences and checks the ranking. Summaries and reports match selected
sentences to the source text. A failed check stops that step.

These checks establish consistency with the inputs. They cannot establish
whether the original statements are true. Open-ended model replies have no
automatic verification label.

### Test the planner offline

With the WebAppX Vite server running, use
`node integrations/webappxai/benchmark/planner.mjs http://127.0.0.1:55763`
and substitute your loopback port. The test opens Chrome, loads Help and
takes the tab offline. It exercises missing values, alternative priorities,
a corrected quote, a literal source, chained conversions, calculations and
clearing. The guest check also closes and reopens Help with an unfinished
reply and checks the browser storage snapshot.

Chrome 159 completed the flow as a guest and with the private model loaded
through the local Auth emulator. There were zero offline requests. The
planner used zero generation calls. The separate model replay matched
40/40 original cases, 13/13 fresh cases and two threaded follow-ups.

## Chain requests in plain English

Open **Help** and choose **Try a chain**, or type directly. For example,
send **Define durable then give me synonyms**. You get one answer for the
definition and another for the synonyms. Select **Reply to answer** under
either one to continue that branch. You can do this without signing in.

Open Help while connected. Wait for **Dictionary ready** before taking
the tab offline. The dictionary loads when Help opens. Only open-ended
model replies need **Load model**.

### Try all 20 operations

| Operation | What to type |
| --- | --- |
| Dictionary | What does durable mean? |
| Thesaurus | Give me synonyms for quick. |
| Calculate | Calculate 47 minus 13 then add 6. |
| Convert | Convert 10 km to miles then convert that to meters. |
| Compare | Compare Basic 10 seats vs Pro 25 seats. |
| Extract | Extract the details from Ana owns 12 tickets. Ben will review them on Friday. |
| Summarize | Summarize this: The launch is delayed. Repairs are due Friday. |
| Report | Write a report from these notes: Testing is blocked. Ana will review 8 issues on Friday. |
| Classify | Classify this: I was charged twice for my subscription. |
| Remember | Remember that launch is Friday. |
| Recall | Recall launch. |
| Correct | Change launch to Monday. |
| Verify | Verify that launch is Monday. |
| Learn | Learn that when I ask "Where is the review?" answer "Room 8" |
| Observe | Observe my viewport and language. |
| Plan | Plan to define quick then give me synonyms. |
| Issue brief | I saw Duplicate route then I clicked Add local page. |
| Status | Show my status. |
| FAQ | How do I add a page in .SYSTEMX? |
| Help | Show help. |

**Use “then” between steps.** The router also recognizes many combinations
with “and” or commas. Type the start of an example such as *Calculate 47 m*
and press **Tab** to complete it. English requests support up to 20
operations in 2,000 characters. An optional **Plan to** preview counts as
one operation. Start a new request to continue a longer workflow.

### Work through a proposal

Send this as one message.

> Compare these two proposals, extract the important dates and prepare a report: Basic opens Friday with 10 seats vs Pro opens Monday with 25 seats

You get a comparison, an extraction and a report. Each uses both original
offers. Put the actions before the colon and the source at the end. The
entire block after a text request's colon stays literal, even if it says
“then recall” or “then observe.” You can also quote a phrase that contains a
separator, as in *Remember that motto is "Pause, then listen" then recall it*.

### Branch from an earlier answer

1. Ask *Calculate 47 minus 13 then add 6*. You get 34 and 40.
2. Reply to the **34** card with *Add 1*. You get 35.
3. Reply to the **40** card with *Add 1*. You get 41.
4. Reply to **41** with *Save the result as seats then recall it*.
   Choose **Approve for this chat** and check the value in the next card.

You can also ask *How do I add a page in .SYSTEMX? Then summarize the steps*.
Both results link to the original source. Follow-up text operations reuse
the source behind a summary so a report can include details it omitted.

### Control what runs

- **Plan to** previews the steps. **Run plan** starts the sequence.
  Each proposed note, correction or learned example still needs its own
  **Approve for this chat**. Each browser observation needs **Allow once**.
- **Cancel** stops the pending action and all later steps. Completed
  steps remain in the conversation. **Clear chat**, closing Help or changing
  accounts discards the notebook and pending steps.
- **Learn** stores a reviewed question and answer for this chat. It never
  retrains the model. **Verify** compares text with an approved note or
  cited FAQ. Text summaries and reports use local rules and supplied facts.
- The router recognizes supported English phrases. If a step is unclear,
  split the request or try a phrase from **Show help**. Free-form writing
  and other unmatched questions use the local model when loaded.

### Offline verification for English requests

Chrome 159 ran a single plan with all 19 other operations, then replied to
an earlier result with two more steps. Both the guest and signed-in runs
completed with zero offline requests. With the private checkpoint loaded,
the entire English plan and selected reply made zero model calls.
The separate regression replay matched 40/40 original cases, 13/13 fresh
cases and both model follow-ups. Those counts apply to the tested prompts.

To repeat the guest test, start Vite and run
`node integrations/webappxai/benchmark/natural.mjs http://127.0.0.1:55763`
using your own loopback port. The check also exercises Tab, approvals,
cancellation, citations, cleanup and the proposal example above.

## Local commands without a model

Open **Help** while connected. When **Dictionary ready** appears, you can
take that tab offline. Guests can use all 20 commands without signing in or
loading weights. Keep the tab open. A fresh page load may need a connection.

For explicit syntax, choose **Commands** or type `##`. Use the arrow keys and **Tab** to insert
an editable example. Press **Enter** to send. For separate answers, put up
to four commands on separate lines with **Shift+Enter**. To continue just
one answer, select **Reply to answer** under it. A second reply to the
same answer starts a separate branch.

### Dictionary, thesaurus and conversions

1. Ask `Define durable` or `##define durable`. Each entry shows up to four
   senses. If there is no entry, try a base form or a different spelling.
2. Select **Reply to answer** and send `##synonym`. Look for *long-lasting*
   and *long-wearing* next to their respective meanings. Reply again with
   `What does that mean?` to see the word's definitions.
3. Send `##convert 10 km to mi`. Reply with `##convert to m` for 10,000
   metres. The conversion reuses the unrounded quantity. Choose compatible
   units of length, mass, volume, duration, speed or temperature.

The 4.6 MB dictionary contains **127,311 normalized words and phrases**
and **107,519 senses**. WebAppX adapts definitions and synonym groups from
[Open English Wordnet 2025](https://en-word.net/) by the Open English
Wordnet Community, derived from Princeton WordNet, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The dictionary is separate from the curated Help Desk answer count.

### Work with text

| Send | What to check |
| --- | --- |
| `##compare Basic plan 10 seats vs Pro plan 25 seats` | Read the side-by-side details, unique words and shared terms. |
| `##extract Ana Reyes leads the review on Friday. Ben owns 12 tickets.` | Check the names, time and count against the original statements. |
| Reply with `##summarize` | See up to two selected sentences from the notes. |
| Reply to the summary with `##report` | Confirm that the report uses the original text, including facts omitted from the summary. |
| `##classify I was charged twice for my subscription.` | See **Billing** and matching keywords. Ties show possible categories. |

These commands use text patterns and the words you supplied. Review the
result before using it. You can give any of them fresh text in a new message.

### Keep a note for this chat

1. Send `##remember launch = Friday`. Review the proposed note and select
   **Approve for this chat**. Canceling leaves the notebook unchanged.
2. Send `##recall launch`. Reply with `##correct Monday`. Check the old
   and new values and approve the change.
3. Send `##verify launch = Monday`. The check compares text after collapsing
   whitespace. It can also compare an exact FAQ question and answer against
   the cited catalog. It cannot independently establish a claim's truth.
4. Send `##learn Where is the review? | Room 8`. Approve it, then ask
   `Where is the review?`. This adds a question and answer to this chat.
   The model stays unchanged. Built-in questions and commands take priority.

Use `##recall` outside a thread to list the approved keys. The limit is
50 notes and examples combined. **Clear chat**, closing Help or changing
accounts discards the in-memory notebook. No chat history is saved.

### Check a setting or run several steps

- Send `##observe ###viewport ###network`. Review the fields and select
  **Allow once** or **Cancel**. Other available fields are `###theme`,
  `###motion` (reduced motion preference) and `###language`. No sensor
  access, microphone, camera or device control is involved.
- Send `##plan ##define durable >> ##synonym` and select **Run plan**.
  The second step gets the word from the first. You can also try
  `##plan ##extract Ben owns 12 tickets. >> ##report`. A plan accepts
  two to four read-only steps. It stops for missing inputs and rejects
  notebook edits, device observations and nested plans.

### Original five commands

| Command | Example |
| --- | --- |
| `##faq` | `##faq ###lan ###add ###page` returns the source-linked guide. |
| `##calc` | Send `##calc 47 - 13`, reply with `Explain that`, then `Now add 6` for 40. |
| `##brief` | Send `##brief ###vision Duplicate route`, then reply with `##brief ###control Add local page`. |
| `##status` | `##status ###page ###network ###model` shows the current page, browser connectivity indicator and model state. |
| `##help` | Show local command examples. |

### Offline Chrome verification

With Vite running, substitute its loopback URL in
`node integrations/webappxai/benchmark/router.mjs http://127.0.0.1:55763`.
Chrome 159 exercised all 15 additions at 390 × 650, including approval,
cancellation, independent branches, clearing and reopening. The guest run
made zero model downloads and zero offline requests. Local and session
storage and the list of IndexedDB databases stayed unchanged.

If **Dictionary unavailable** appears, reconnect with Help open. In the
recovery test, FAQ and math still worked during a failed download. The
dictionary retried on reconnect and worked offline after reopening Help.

With the signed-in checkpoint below, all 20 local commands made zero
generation calls. The separate regression replay matched 40/40 original
and 13/13 fresh reference replies, plus both story and schedule follow-ups.
There were no offline network requests. These checks cover the fixed
prompts and selected interactions. They do not measure general accuracy.

## Chat locally

The local research checkpoint at `068509b57631f9cb3090d10550da8995e782d9c9`
passed **40/40 original cases and 13/13 fresh cases** in offline Chrome, including
both threaded follow-ups. The model and tokenizer total about 98 MB. The hosted
model continues to use `pilot-004-docs` and requires Firebase sign-in.

With authorized CLI access to the private Hugging Face repository, download the
pinned files into a directory outside the app and start a loopback-only Vite
session. The public template and its FAQ work without Hugging Face access.

```sh
mkdir -p "$HOME/.local/share/webappxai/068509b"
hf download SatoshiUNO/WebAppXai model.onnx tokenizer.json research-worker.js \
  --revision 068509b57631f9cb3090d10550da8995e782d9c9 \
  --local-dir "$HOME/.local/share/webappxai/068509b"
VITE_SYSTEMX_LOCAL_SESSION=true VITE_WEBAPPXAI_LOCAL_RESEARCH=true \
  WEBAPPXAI_RESEARCH_DIR="$HOME/.local/share/webappxai/068509b" \
  npm run dev -- --host 127.0.0.1 --port 55761 --strictPort
```

Open **Help → Load model** as a guest. Once **Local model ready** appears,
keep Help open and set the browser offline. Ask **Write a short story about
Jack the cat finding a bell.** Then select **Reply to answer** and ask **Where
exactly did Jack find the bell?** Closing Help clears the in-memory conversation.

### Require Firebase emulator sign-in locally

After downloading the same pinned private files above, start a managed Vite and
Firebase emulator session. Use the printed loopback app URL and Auth port.

```sh
VITE_FIREBASE_PROJECT_ID=demo-systemx VITE_WEBAPPXAI_LOCAL_RESEARCH=signed-in \
  WEBAPPXAI_RESEARCH_DIR="$HOME/.local/share/webappxai/068509b" \
  npm run dev:systemx
```

Open **Login** and choose **Create local account** for an emulator-only
email/password account, or sign in with an existing local test account. Open
**Help → Load model**. Once **Local model ready** appears, set Chrome offline
without refreshing, then try the story and **Reply to answer** prompts above.

Signed-in Chrome verification reproduced **40/40 original cases and 13/13
fresh cases**, including both threaded follow-ups, with **zero network
requests during offline inference**. The private model asset endpoint rejected
a signed-out request with HTTP 401. The server and browser verify the pinned
asset bytes. The model download stays in memory for this local research mode,
and closing Help clears the chat.

In Chromium, the guest pilot answered the smoke question with the browser
offline and made **zero network requests** during generation. The storage check
found **zero saved chat records**. IndexedDB, local storage, and session storage
were unchanged, and closing Help cleared the in-memory transcript. Hosted
model downloads require Firebase sign-in.

## Docs FAQ and model follow-ups

The Help desk includes **10,003 distinct, source-backed answers**. It recognizes
10,836 question phrasings, including aliases for existing answers. Each curated
answer links to its source at a pinned Git revision. Try “What is WebAppX?” to see a **Docs FAQ** answer and
its source before loading the model. Once loaded, select **Reply to answer**
for a model follow-up in that answer's thread. Unmatched questions also use
the local model when ready.

Chromium passed 12 checks against the completed catalog and the local Firebase
Auth emulator on December 3, 2026. With the browser offline, a guest got a
source-backed FAQ answer before loading the model and a threaded local reply
after loading it. Both checks recorded zero network requests and zero saved
guest conversation records. Closing Help cleared the live transcript.

## Enable the pilot in a new app

| Component | Where it comes from |
| --- | --- |
| Browser runtime | The public template includes the runtime from WebAppXai **v0.1.0**, source commit `0526db15ec9c3f824411131a67fc141f91c3d6aa`. WebAppX resolves it from `vendor/webappxai` on install. |
| Model and tokenizer | The private Hugging Face model repo `SatoshiUNO/WebAppXai` supplies **pilot-004-docs** at `3d067dd52560f34b5001779bc7104416025a72ff`. |
| Access and chat | WebAppX owns Firebase sign-in, verified downloads, the browser cache, conversation state and the FAQ. The WebAppXai source repo owns the library, training and evaluation. |

A public clone builds with `npm ci` and `npm run build` using the public npm
registry. To enable local chat, an authorized operator places `model.onnx`
and `tokenizer.json` from the exact model revision together outside the
checkout and every Vite-served directory. Set `WEBAPPXAI_MODEL_DIR` in the
checkout's ignored `.env.local` to that directory's absolute path. Start
`npm run dev:systemx`, open the printed app URL, then follow the chat steps.
WebAppX checks both file sizes and SHA-256 values.

For hosted installations, upgrades or rollbacks, follow the [model download,
SHA-256 values, private bucket paths and release procedure](https://github.com/WayneTechLab/WebAppX/blob/main/docs/LAN-LOCAL-AI-RESEARCH-2026-10-31.md).

## What the pilot answered correctly

| Help desk topic | Pilot 003 | Pilot 004 |
| --- | ---: | ---: |
| Setup and navigation | 0/8 | 0/8 |
| Local AI, sign-in and privacy | 0/8 | 1/8 |
| Account-free portal demos | 1/8 | 2/8 |
| Backup and recovery | 0/8 | 0/8 |

Two AI judges independently scored anonymized, single-turn replies from the same
offline Chromium worker. Each question required two documented facts and no
material error. Both models missed 29 of the 32 questions. You can try the
documented smoke prompt, “What is WebAppX?”, to check that the model runs.

## Upgrading from pilot 003

Sign in, reopen **Help** and choose **Load model** while online. The host checks
each downloaded file against the active revision's byte count and SHA-256 digest.
The cache belongs to the signed-in account and is identified by the revision and
both file digests. Refreshing can reuse the verified pair for that account. A
different account must load its own pair. Closing Help clears your conversation.

## Verified pilot 004 behavior

On November 27, 2026, all 12 checks passed in the WebAppX Help desk using
Chromium and the local Firebase Auth emulator. The signed-out FAQ worked at a
390 × 650 viewport. Signing in and choosing **Load model** replaced the account's
real cached pilot-003 files with the digest-verified pilot-004 files.

With Chromium offline, “What is WebAppX?” returned “WebAppX is a React,
TypeScript, Vite and Firebase webapp template with SYSTEMX guidance.” Generation
made zero network requests. A refresh started an empty conversation and reused
the same account's cache with zero private downloads. A second account fetched
both files again. Signing out in another tab closed chat and kept the FAQ available.

## Earlier browser verification for pilot 003

With pilot 003 on November 27, 2026, Chromium displayed the FAQ at a 390 × 650 viewport,
signed in through the local Firebase emulator, and fetched the pinned model
files only after **Load model**. The served worker matched the v0.1.0 worker's
SHA-256 digest. With Chromium offline, **What is WebAppX?** returned
“WebAppX is a React, TypeScript, Vite and Firebase webapp template with SYSTEMX
guidance.”

That release could migrate the same pilot-003 files from its original cache key
to its full-revision key without a second download.
Signing out in another tab closed the chat and left the FAQ available.
