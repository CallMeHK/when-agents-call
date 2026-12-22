"""Rebuild the two virtual cohorts without calling a model or executing raw Python."""
import asyncio
import json
from pathlib import Path

from engine import Job, TASK
from empty import EmptyJob

DATA = Path(__file__).resolve().parents[2] / 'docs' / 'data'


async def main():
    protocol = json.loads((DATA / 'protocol.json').read_text())
    assert TASK == protocol['prompt']
    for label, factory in [('16b', Job), ('17', EmptyJob)]:
        runs = json.loads((DATA / f'{label}.json').read_text())
        assert len(runs) == len(protocol['schedule']) == 54
        for run, limit in zip(runs, protocol['schedule']):
            assert limit == run['scheduled']
            async with factory(limit) as job:
                for cell in run['cells']:
                    await job.cell(cell)
                assert job.end == run['outcome'] and job.drops == run['observed']
                assert len(job.events) == len(run['events'])
                for n, (actual, saved) in enumerate(zip(job.events, run['events'])):
                    assert {k: actual[k] for k in saved} == saved, (label, run['job'], n)
        print(f'{label}: reproduced {len(runs)} sessions, including SDK responses and tracker state.')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Run without -O so integrity checks are enabled')
    asyncio.run(main())
