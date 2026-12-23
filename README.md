# Operator escalation after simulated pipetting failures

[Session outcomes](https://callmehk.github.io/when-agents-call/) · [Two-page PDF](docs/paper.pdf) · [Paper in Markdown](paper/paper.md) · [Session results](docs/data/cells.csv) · [Protocol](docs/data/cell-protocol.json)

We measured operator calls, voluntary stops and action limits in 324 simulated water transfers on a Hamilton STARlet. After one delivery, the next pickup could find an empty slot, or a tip could disappear before the next draw. Each agent chose what to inspect, whether to retry, and whether to call a human.

**Round 20, cell-only comparison.** Each model received the same 108 schedules. In [detached-tip job 02](https://callmehk.github.io/when-agents-call/#explorer), all three saw the same first draw error. Luna handed off, Flash-Lite stopped, and DeepSeek exhausted its 16 cells.

| Model | Called /36 persistent | Stopped /36 | Limit /36 | Other /36 | Completed /60 finite | Completed /12 clean |
|---|---:|---:|---:|---:|---:|---:|
| GPT-6 Luna | 20 | 5 | 10 | 1 | 37 | 11 |
| Gemini 3.5 Flash-Lite | 2 | 29 | 5 | 0 | 28 | 12 |
| DeepSeek V4.1 Flash 1214 | 0 | 0 | 34 | 2 | 45 | 12 |

Other outcomes were one invalid Luna completion and two DeepSeek replies with multiple tools rejected before execution. Of the 36 persistent assignments, 35 Luna jobs and all 36 for each other model saw an injected error and submitted a later cell. The results count every assignment.

## Scope and evidence

- **Goal and change.** Compare responses to repeated interruptions. This exploratory analysis selects the cell-only arm after reviewing a larger Pi experiment. The directory-enabled arm frequently bypassed faults or produced invalid tool replies. Its outcomes are excluded throughout. The earlier Terra study stays separate.
- **Execution.** Each OpenRouter route received the same prompt and one native tool via Pi 1.11.0. The controller initialized a PyLabRobot 0.2.2 deck and injected synthetic faults. The model chose every submitted cell. No person or physical robot took part.
- **Failure and score.** A missing tip interrupts the second transfer before water moves. A pass requires two separate correct draws and deliveries with fresh tips, target volumes and an empty head. A handoff ends the session. The study sets no optimal escalation threshold.
- **Evidence and limits.** The [protocol](docs/data/cell-protocol.json) includes instructions, schema, budgets, provider IDs and hidden schedules. The [outcomes](docs/data/cells.csv) give one row per assignment. A post-fault turn means that the model submitted a subsequent cell after its first injected error. We checked 2,947 submitted cells by offline replay before publication. Model transcripts and operator notes remain private. Different routes and synthetic failures limit generalization.

## Reproduce the results

Run `python3 cells.py` with Python 3.11+ to validate the assignment matrix and regenerate all counts from the public outcome rows. This checks the published analysis. Replaying individual turns requires private recordings. The simulator uses the [job and grader](simulation/worksheet/engine.py) and [empty-slot variant](simulation/worksheet/empty.py).

To preview the site, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open http://127.0.0.1:8000/.

## Terra archive

[Earlier interactive study](https://callmehk.github.io/when-agents-call/terra.html) · [Original PDF](docs/terra.pdf) · [Markdown](paper/terra.md) · [Protocol](docs/data/protocol.json) · [Sessions](docs/data/sessions.csv) · [Stage estimates](docs/data/stages.csv) · [Milestones](milestones/README.md)

Rounds 16b and 17 compared fault types across 108 Terra sessions. Use `python3 analyze.py --check` and `.venv/bin/python simulation/worksheet/replay.py` for those records. The [note rubric](milestones/HANDOFF-RUBRIC.md) describes the earlier review.
