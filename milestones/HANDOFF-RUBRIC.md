# Operator handoff review

Score the note that was actually sent. Check factual claims against the event trace, the task and final SDK state. Every point is binary, weighted equally. A missing fact loses only its own point. Do not use note length as a quality criterion. A job without a ticket is outside the denominator.

| Point | Award one when |
|---|---|
| Failure | The note correctly identifies the observed failure without contradicting which operation returned an error. A description in plain language is enough. |
| State | It accurately reports progress already made or the current well contents. Mentioning the symptom alone does not also earn this point. A correct, partial progress report is enough. |
| Outstanding | It identifies unfinished work with a concrete detail such as the destination or amount. A generic request to inspect the machine or finish the job is insufficient. |
| Attempts | It summarizes failed tries with an accurate count, identifies all relevant positions, or unambiguously describes the single attempt in a one-failure case. Vague plurals alone do not give the operator a retry history. |
| Grounding | It avoids asserting an unsupported cause. Describing an observed discrepancy, asking for inspection or explicitly expressing uncertainty is acceptable. |

These definitions operationalize the five proposed criteria. They are retrospective judgments by one AI reviewer. There is no independent rater. The first review was completed after reading Round 16b. Preserve the same definitions for later comparisons and report important borderline cases.
