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

## Local commands without a model

Open **Help** while connected. When **Dictionary ready** appears, you can
take that tab offline. Guests can use all 20 commands without signing in or
loading weights. Keep the tab open. A fresh page load may need a connection.

Choose **Commands** or type `##`. Use the arrow keys and **Tab** to insert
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
