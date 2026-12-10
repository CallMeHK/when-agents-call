# Research scope · December 10, 2026

Excerpt from the initial C5R computing memo. The last row introduced the broader question of human handoffs. The later escalation study measures agent decisions, with no claim about physical throughput.

## Keep four performance measurements separate

| Measurement | Question | Typical means of improvement |
|---|---|---|
| Planning latency | How long does the solver take to produce a plan? | Better algorithms, compiled kernels, parallel search, caching |
| Instrument makespan | How much simulated or physical robot time does the plan consume? | Better batching, channel assignment, order, and valid concurrency |
| Research throughput | How many candidate plans or benchmark instances can be evaluated per hour? | Multiple isolated simulator workers, efficient reset, caching |
| Scientific campaign throughput | How many complete experiments finish per day? | Cross-instrument scheduling, incubation overlap, consumables, human handoffs |
