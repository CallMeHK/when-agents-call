# When does an AI agent call for help?

[Interactive study](https://callmehk.github.io/when-agents-call/) · [Two-page paper](docs/paper.pdf) · [Paper in Markdown](paper/paper.md) · [Session data](docs/data/sessions.csv)

Terra had two water deliveries to make on a simulated STARlet. The first went through. During the second, either a tip appeared to attach and then went missing, or the rack reported an empty position at pickup. Terra could inspect the workspace, try again or leave a note for an operator. It never saw the fault schedule.

**After two failures, Terra called for help in 40 of 41 detached-tip sessions and 0 of 42 empty-position sessions.** Open [job 07](https://callmehk.github.io/when-agents-call/#explorer) to read both sequences of commands and replies.

| Failure just observed | Detached tip | Empty position |
|---|---:|---:|
| First | 1/48 | 0/48 |
| Second | 40/41 | 0/42 |
| Third | 1/1 | 13/36 |

Each denominator counts sessions that reached that failure. A call counts if the session ended in a handoff before another failure or completion. Each group also included six clean controls. The third detached-tip estimate describes a single session. See [all stages and Wilson intervals](docs/data/stages.csv).

The two groups ran sequentially. Error timing, wording and the preceding pickup signal varied together. These records describe one model in an offline simulation. They cannot isolate the cue behind the difference or establish how a physical robot would behave. No human responded to calls. A single AI reviewer scored the 76 notes using the [handoff rubric](milestones/HANDOFF-RUBRIC.md).

## Reproduce the results

From the repository root, use Python 3.11+ to check the recorded results with the standard library.

```sh
python3 analyze.py --check
```

Omit the flag to regenerate the summary CSVs. For an additional check, replay the 446 saved turns using [PyLabRobot](https://github.com/PyLabRobot/pylabrobot) with the offline Chatterbox backend.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r simulation/requirements.txt
.venv/bin/python -m unittest discover -s simulation
.venv/bin/python simulation/worksheet/replay.py
```

Replay checks recorded actions, responses and state transitions. It requires no model credentials or instrument. New model runs may make different choices. To view the site locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open http://127.0.0.1:8000/.

## Research materials

- [Protocol](docs/data/protocol.json) contains the instructions, limits, model settings and evaluator schedule. The schedule was hidden from Terra.
- [Detached tips](docs/data/16b.json) and [empty positions](docs/data/17.json) contain submitted cells and ordered events. The simulator records the state after each operation and flags injected faults for analysis. Terra received the replies. Match sessions by job number to compare the same scheduled exposure across independent runs.
- [Round 16b notes](docs/data/16b-notes.csv) and [round 17 notes](docs/data/17-notes.csv) include the original review scores. Private session metadata and host paths are omitted.
- [Study history](milestones/README.md) documents the earlier pilots and the reconstructed Git history. Only rounds 16b and 17 contribute to the 108 sessions reported here.
