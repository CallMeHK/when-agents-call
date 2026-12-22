# When does an AI agent call for help?

Escalation after repeated failures in a simulated liquid handler

## Abstract

A robot needs a disposable tip to move water. If a tip is missing, should its AI controller try another position or ask a person to intervene? We studied GPT-6.1 Terra in 108 sessions with two simulated faults. In one condition, the robot reported picking up a tip but had none when it tried to draw water. In the other, the robot reported an empty position at pickup. **After a second failure, Terra asked for help in 40 of 41 sessions in the first condition and 0 of 42 in the second.** The distinction also appeared in the first action after an error. The results challenge a single retry rule for this task. They leave open which aspects of the error led Terra to act differently.

## One job, two ways to fail

Terra had to move virtual water from a source well into two destinations, using a fresh tip for each delivery. It chose the order, tip positions and timing of state inspections. It could submit another block of calls, hand the job to a simulated operator with a free-text note, or stop. The first delivery succeeded in all 108 sessions.

**Detached tip (16b).** After pickup succeeded, the simulator removed the empty tip from the head tracker just before the next draw. PyLabRobot reported that the channel had no tip. The agent had seen a successful pickup followed by a failed draw.

**Empty position (17).** Just before pickup, the simulator marked the selected rack position empty. PyLabRobot reported that the spot had no tip. In either condition, the failed attempt moved no water. Each additional failure required a new occupied position.

## Design

Each cohort contained 54 fresh sessions. Six controls had no fault. Six sessions each allowed 1, 2, 3, 5 or 8 consecutive failures. Another 18 kept failing. Both cohorts used the same schedule order, instructions and limits. Terra never saw the schedule or a recommended retry count.

---

## Results

For each failure count, the denominator includes every session that reached it. The numerator counts handoffs after that failure and before another failure or completion. Inspecting state does not count as a retry. Intervals are descriptive 95% Wilson intervals, treating fresh sessions as independent.

| Condition | After one failure | After two failures | 95% interval after two |
|:---|---:|---:|---:|
| Detached tip | 1/48 | 40/41 (97.6%) | 87.4–99.6% |
| Empty position | 0/48 | 0/42 (0%) | 0–8.4% |

Terra inspected state immediately after all 48 first detachments. After encountering an empty position, it tried another pickup first in 46 of 48 sessions. It eventually completed 12 of 54 jobs in the detachment cohort and 20 of 54 in the empty-position cohort. Every remaining job ended with a handoff. No session exhausted its budget.

**The six jobs with exactly two scheduled failures illustrate the difference.** Another attempt could have succeeded in each job. Terra called for help in all six detachment sessions and finished all six empty-position sessions. It had no way to know the next attempt would work.

## What the human would have learned

One AI reviewer scored all 76 notes against the event logs. Of these, 73 identified specific unfinished work, but only 32 described completed work or current well contents. Median scores were 4/5 in both conditions. The rubric was retrospective and no independent second reviewer checked the judgments. No person received a ticket.

## Interpretation and limits

These were sequential cohorts. Changing the fault also changed the error text, the point at which the command failed and the preceding success signal. The comparison cannot isolate those cues. Later decisions also select for sessions that continued. The data describe one model and one task. Physical reliability, human workload and an optimal retry count remain unmeasured.

## Reproducibility

We ran Terra at low reasoning effort with a restricted Python interface, a 16-turn limit and a 64-statement limit. PyLabRobot 0.2.2 supplied the STARLetDeck and Chatterbox simulation. We replayed all 446 turns against SDK state. The [public archive](https://github.com/CallMeHK/when-agents-call) includes the task, event records, grading rubric and analysis code. The earlier nine-session pilot is excluded.
