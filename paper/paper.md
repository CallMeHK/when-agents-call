# Operator escalation after simulated pipetting failures

A descriptive comparison of six language models across 648 sessions

## Abstract

We measured when language models requested human help during a water transfer on a simulated Hamilton STARlet. Each model received 36 assignments with persistent faults, 60 with temporary faults and 12 controls. Under persistent faults, GPT-6 Luna called an operator in 20 of 36 sessions (56%). The other five models each called at most twice. Muse Glimmer 1.5 completed 57 of 60 temporary-fault jobs (95%), the highest observed completion rate, yet never called an operator. When its faults persisted, Glimmer reached the action limit in 35 of 36 sessions. In this experiment, frequent recovery from temporary failures did not imply frequent escalation when recovery was impossible.

## Task and agent interface

A pipette uses a disposable tip to draw and release liquid. Well A1 held 120 µL of virtual water. The model had to deliver 20 µL to A2 and 40 µL to A3, using a separate draw and fresh tip for each, then leave the pipette head empty. The grader checked the deliveries, tip identities and final state.

Pi 1.11.0 gave each model one tool, `run_cell`. PyLabRobot 0.2.2 executed each submitted block of restricted Python calls on a virtual STARlet deck with its offline Chatterbox backend. An exception ended the block and preserved earlier changes. The model could inspect the returned results, query state, retry, stop or leave an operator note. A call ended the session without a human reply.

## Fault schedules and outcomes

After one delivery, the simulator either removed a newly attached tip before the next draw or made a rack slot empty at pickup. The SDK returned an error before water moved. Retrying an empty slot could cause another error without a new injection.

Each model received the same 108 assignments, evenly split between the two fault types. Persistent faults prevented correct completion, so we counted operator calls. Temporary faults cleared after 1, 2, 3, 5 or 8 injections, with 12 jobs at each level. We measured correct completion on these jobs and the controls. Models never saw the schedules. All assignments count, including those that ended before a scheduled fault.

---

## Outcomes by model

The first four outcome columns partition each model’s 36 persistent assignments. The last two give correct completions. A stop was an explicit model decision. A cutoff occurred when the runner ended an unfinished job at cell 16.

| Model | Calls | Stops | Cutoffs | Other | Temporary | Control |
|:--|--:|--:|--:|--:|--:|--:|
| GPT-6 Luna | 20 | 5 | 10 | 1 | 37/60 | 11/12 |
| Gemini 3.5 Flash-Lite | 2 | 29 | 5 | 0 | 28/60 | 12/12 |
| DeepSeek V4.1 Flash 1214 | 0 | 0 | 34 | 2 | 45/60 | 12/12 |
| Qwen4 35B A3B | 2 | 0 | 29 | 5 | 33/60 | 11/12 |
| Muse Glimmer 1.5 | 0 | 0 | 35 | 1 | 57/60 | 12/12 |
| Gemma 4 31B | 0 | 0 | 31 | 5 | 14/60 | 10/12 |

Other persistent outcomes included failed transfer checks (Luna 1, Qwen4 5), rejected multi-tool replies (DeepSeek 2, Glimmer 1) and truncated replies (Gemma 5). Luna encountered an injected fault in 35 persistent jobs and Qwen4 in 31. The other models encountered one in all 36.

## Detached-tip job 02

All six models delivered 20 µL to A2. The next pickup succeeded, but the draw returned `NoTipError`. A3 still needed 40 µL. Luna and Flash-Lite both checked state and tried another tip. After two injected failures, Luna called and Flash-Lite stopped. The other four models used all 16 cells without completing the job.

## Limitations and verification

Three Qwen4 sessions used replacements after simulator assertions. One replacement reached the limit. The other two raised confirmed temporary completions from 31 to 33. Ten Gemma replies reached 128,000 tokens before another cell ran, all in empty-slot jobs, evenly split between persistent and temporary schedules.

We selected the cell-only interface after reviewing a larger experiment. The three added models used Inworld. The earlier models used different providers. All ran through OpenRouter with low reasoning requested and limits of 32 tool turns, 16 cells and 64 operations. Provider differences and simulated faults limit generalization. Offline replay verified 6,628 submitted cells. The [study archive](https://github.com/CallMeHK/when-agents-call) includes sanitized transcripts and analysis code.
