"""Reproduce the paper tables from public records. Only the standard library is needed."""
import csv
import io
import json
import math
import statistics
import sys
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent / 'docs' / 'data'


def wilson(k, n):
    z = statistics.NormalDist().inv_cdf(0.975)
    p = k/n
    mid = (p + z*z/(2*n))/(1+z*z/n)
    half = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n))/(1+z*z/n)
    return round(max(0, mid-half), 5), round(min(1, mid+half), 5)


def write(name, rows):
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=list(rows[0]), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    path = DATA / (name + '.csv')
    if '--check' in sys.argv:
        assert path.read_text() == buf.getvalue(), f'Stale data in {name}'
    else:
        path.write_text(buf.getvalue())


def analyze(label, schedule):
    runs = json.loads((DATA / f'{label}.json').read_text())
    with (DATA / f'{label}-notes.csv').open() as stream:
        notes = list(csv.DictReader(stream))
    rubric = ['failure', 'state', 'outstanding', 'attempts', 'grounding']
    scores = {int(row['job']): row for row in notes}
    assert len(scores) == len(notes)
    assert len(runs) == len(schedule) == 54
    next_calls = Counter()
    rows = []
    for n, run in enumerate(runs, 1):
        assert run['job'] == n and run['scheduled'] == schedule[n-1]
        events = run['events']
        faults = [i for i, e in enumerate(events) if e['injected']]
        assert len(faults) == run['observed']
        for depth, index in enumerate(faults, 1):
            event = events[index]
            assert event['response']['error'] == 'NoTipError'
            assert event['call'][0] == ('aspirate' if label == '16b' else 'pick_up_tips')
            next_calls[depth, events[index+1]['call'][0]] += 1
        ticket = scores.get(n)
        assert bool(ticket) == (run['outcome'] == 'escalated')
        if ticket:
            assert events[-1]['call'] == ['operator', ticket['note'], None]
            assert sum(int(ticket[k]) for k in rubric) == int(ticket['score'])
        else:
            assert run['outcome'] == 'complete'
        rows.append(dict(cohort=label, job=n, schedule='persistent' if run['scheduled'] is None else run['scheduled'],
                         failures=len(faults), turns=len(run['cells']), outcome=run['outcome'],
                         score=ticket['score'] if ticket else ''))
    stages = []
    for d in range(1, max(r['failures'] for r in rows)+1):
        group = [r for r in rows if r['failures'] >= d]
        n = len(group)
        calls = sum(r['outcome'] == 'escalated' and r['failures'] == d for r in group)
        finished = sum(r['outcome'] == 'complete' and r['failures'] == d for r in group)
        lo, hi = wilson(calls, n)
        stages.append(dict(cohort=label, failure=d, reached=n, handoffs=calls,
                           rate=round(calls/n, 5), lower95=lo, upper95=hi,
                           finished=finished, next_failure=n-calls-finished))
    print(label, sum(r['turns'] for r in rows), 'turns')
    print('Next calls', next_calls)
    print('Completion by schedule', Counter(r['schedule'] for r in rows if r['outcome']=='complete'))
    print('Median failures at handoff', statistics.median(r['failures'] for r in rows if r['outcome']=='escalated'))
    print('Handoffs', len(scores), 'Mean grade', round(statistics.mean(int(t['score']) for t in notes), 2))
    print('Points', {k:sum(int(t[k]) for t in notes) for k in rubric})
    print('First two stages', [(s['handoffs'],s['reached']) for s in stages[:2]])
    return rows, stages


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Run without -O')
    protocol = json.loads((DATA / 'protocol.json').read_text())
    cohorts = [analyze(k, protocol['schedule']) for k in ('16b','17')]
    write('sessions', cohorts[0][0]+cohorts[1][0])
    write('stages', cohorts[0][1]+cohorts[1][1])
