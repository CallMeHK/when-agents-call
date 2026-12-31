"""Replay the published Round 20 cell inputs without running arbitrary code."""
import asyncio
import json
from pathlib import Path

from empty import EmptyJob
from engine import Job


async def main():
    data = Path(__file__).resolve().parents[2] / 'docs/data/transcripts.json'
    rows = json.loads(data.read_text())['sessions']
    turns = 0
    for row in rows:
        factory = Job if row['condition'] == 'detached' else EmptyJob
        limit = None if row['scheduled'] == 'persistent' else row['scheduled']
        async with factory(limit) as job:
            for cell in row['cells']:
                before = job.drops
                reply = await job.cell(cell['code'])
                assert reply == cell['results'], (row['model'], row['job'], reply)
                assert job.drops - before == int(cell['injected'])
                turns += 1
            assert job.drops == row['observed']
            if row['outcome'] == 'truncated':
                # The provider stopped generation before another cell could run.
                assert job.end is None and row['rejected_call_count'] == ''
                continue
            if row['outcome'] == 'protocol_error':
                # The broker rejected a whole reply before SDK execution.
                assert job.end is None and row['rejected_call_count'] > 1
            else:
                assert job.end == row['outcome']
    print(f'Replayed {turns} cells from {len(rows)} sessions.')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Checks require assertions')
    asyncio.run(main())
