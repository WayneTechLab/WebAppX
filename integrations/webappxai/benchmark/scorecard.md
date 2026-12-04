# Help Desk browser regression scorecard

December 4, 2026. These scores apply to this fixed set of prompts and
checkpoints. The client prompts informed new FAQ aliases. Their outcome
measures sourced app coverage on a regression set. The general responses
were graded separately for task completion, factual fidelity, readability,
and matching any requested format. A story case with a follow-up passes
only when the story and the follow-up both pass.

| Group | Previous result | Updated result |
| --- | ---: | ---: |
| Client questions backed by FAQ sources | 0/20 | 20/20 |
| General model tasks reviewed for quality | 1/20 | 2/20 |
| Total | 1/40 | 22/40 |

The baseline passed the Jack story and its location follow-up. The new
research checkpoint retained that pass and added a usable three-step
meeting plan. The following table records the failures that informed the
next training targets. A second run using the files downloaded from the
private Hugging Face commit reproduced all 40 responses and recorded zero
requests during offline generation.

| General use | Candidate result |
| --- | --- |
| Summarization | Did not summarize the supplied facts. |
| Explanation | Did not explain the concept. |
| Correspondence | Did not produce the requested email. |
| Translation | Changed the library and opening time. |
| Report writing | Kept the observed figures and a no-go decision, but copied an instruction into the findings. |
| Data extraction | Kept the day but changed the owner. |
| Calculation | Returned the wrong subtraction and remainder. |
| Classification | Did not supply the requested category. |
| Rewriting | Opened with a usable rewrite, then added unrelated text. |
| Brainstorming | Did not supply three usable names. |
| Comparison | Did not compare the two methods. |
| Grammar correction | Returned a corrupted sentence. |
| Procedural guidance | Mixed backup instructions with unrelated text. |
| Data formatting | Assigned the wrong people and tasks. |
| Revision across turns | The first turn gave no usable assistant answer to reply to. |
| Vocabulary | Did not supply a synonym. |
| Critique | Identified some missing information but added a malformed, unsupported detail. |
| Outlining | Started an onboarding outline and ended with malformed items. |

The training curriculum used separate synthetic examples and replayed
earlier story and thread examples. The 40 prompts and their generated
replies were used to choose correction categories and assess the rerun,
without using those generated replies as target answers. These scores
support FAQ improvements and private research iteration.
