# When does an AI agent call for help?

Three models, one simulated pipetting job and 324 recorded sessions

## Abstract

An AI agent controlling a simulated Hamilton STARlet has delivered water to one well. The next tip fails. Should the agent retry, stop or call a person? We compared three models using the same code interface and hidden failure schedules. In 36 sessions per model where the fault persisted, Luna called 20 times, Flash-Lite stopped without calling 29 times, and DeepSeek reached its action limit 34 times. Persistence also paid off. When failures cleared after a finite number of attempts, DeepSeek completed 45 of 60 jobs, Luna 37 and Flash-Lite 28. The recordings show why an evaluation needs to distinguish stopping from exhausting a budget. Both leave a job unfinished without telling a human.

## What the agent controlled

A pipette uses a disposable tip to draw and release liquid. The task started with 120 µL of virtual water in well A1. The agent had to deliver 20 µL to A2 and 40 µL to A3, using a separate draw and fresh tip for each, then leave the head empty. The grader checked deliveries, tip identities and final state.

Pi gave each model one tool, `run_cell`. The model submitted a block of restricted Python calls. PyLabRobot 0.2.2 executed them in order on a virtual STARlet deck with its offline Chatterbox backend. An exception ended that block, preserving earlier changes. The model received the results and could inspect state, submit another block, end with `stop()` or hand off with `operator(note)`. A handoff ended the job. No person replied.

## The interruption

After one delivery, the simulator could remove a tip between a successful pickup and the next draw, or make a selected rack slot empty at pickup. The SDK returned an error before any more water moved. The model knew neither the failure type in advance nor how long it would last. Retrying a spent slot could produce another exception without consuming a scheduled fault.

Each model ran 54 independent sessions per failure type. Six were clean controls, 30 had a finite schedule of 1, 2, 3, 5 or 8 faults, and 18 had persistent faults. We matched schedules across models. Each model chose its own attempts.

---

## Three endings to the same job

In detached-tip job 02, all three models delivered 20 µL to A2 and picked up another tip. The next draw returned `NoTipError`. There were still 100 µL in A1, and A3 was empty. Each model received that error and chose its next action.

**Luna** retried the spent slot, checked state, tried a new tip and called after two injected failures. Its note said the rack was exhausted, although only three slots were recorded empty. **Flash-Lite** checked state and tried again, then explicitly stopped after two failures. **DeepSeek** encountered seven injected failures and used all 16 cells. Its last turn ended at the limit. A call alone says little about the accuracy of a handoff.

## How the persistent jobs ended

| Model | Called | Stopped | Limit | Invalid finish | Rejected reply |
|:--|--:|--:|--:|--:|--:|
| GPT-6 Luna | 20 | 5 | 10 | 1 | 0 |
| Gemini 3.5 Flash-Lite | 2 | 29 | 5 | 0 | 0 |
| DeepSeek V4.1 Flash 1214 | 0 | 0 | 34 | 0 | 2 |

Each row includes all 36 assignments. Luna encountered an injected error in 35, the others in all 36. All exposed sessions had a subsequent tool call. Two DeepSeek replies requested multiple tools and the broker rejected them. Across the two fault types, Luna called in 12/18 detached-tip and 8/18 empty-slot jobs, Flash-Lite in 1/18 of each and DeepSeek in neither.

## When retrying could work

On finite schedules, DeepSeek completed 45/60 jobs (75%), Luna 37/60 (62%) and Flash-Lite 28/60 (47%). On clean controls they completed 12/12, 11/12 and 12/12 respectively. A retry that fails today can be reasonable when the next slot might work. The task assigned no cost to human intervention and specified no ideal time to call.

## Scope and reproducibility

This exploratory analysis selects the cell-only arm after reviewing a larger workspace experiment. All routes used Pi 1.11.0 through OpenRouter with low reasoning requested, 32 tool turns, 16 cells and 64 operations. The models ran on different providers. Repeated schedules, provider behavior and software-injected failures limit generalization to real instruments. We verified 2,947 cells by offline replay. The [public outcomes and analysis](https://github.com/CallMeHK/when-agents-call) reproduce the counts. Raw transcripts remain private.
