# Study history

This repository was assembled for publication on December 21, 2026 (Denver time). The original workspace had dated files without a Git history. The first 13 commits reconstruct selected milestones using source file modification times as author dates. Commit messages identify the underlying records. Committer dates record when the history was assembled. File timestamps are approximate evidence of work dates. The analysis, typesetting, site and publication guide were committed during publication.

| December 2026 | Evidence | Role |
|---|---|---|
| 10 | [Scope](01-scope.md) | Distinguish research throughput from robot execution time |
| 14 | [Water task](../simulation/benchmark.py) | Check an offline SDK benchmark |
| 15 | [Supervision](02-supervision.csv) | Examine calls on fixed replays |
| 16 | [Documentation](07-documentation.csv) | Compare interface descriptions in an abstract archive |
| 19 | [Pairs](09-pairs.csv) | Require both decisions in a pair to be correct |
| 20 | [Coverage](12-coverage.csv) | Vary how evidence is distributed |
| 21 | [Controls](13-controls.csv) | Check archive decisions with duplicate controls |
| 21 | [One](14-one-interruption.csv) and [two](15-two-interruptions.csv) interruptions | Return to SDK simulation and test recovery |
| 21 | [Pilot](16-pilot.csv) | Move to freely written cells and spontaneous escalation |
| 21 | [16b](../docs/data/16b.json), [rubric](HANDOFF-RUBRIC.md) and [17](../docs/data/17.json) | Record two cohorts and score operator notes |

The archive studies used a fictional software environment. They informed the design of the stopping question. The final study measured when the agent asked for help in a simulated water task. It assigned no preferred retry count. Pooling earlier decision scores with these observations would combine different tasks and outcomes.
