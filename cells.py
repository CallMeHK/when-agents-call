"""Verify published assignment counts and summarize the cell-only experiment."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

data = Path(__file__).resolve().parent / 'docs/data'
protocol = json.loads((data / 'cell-protocol.json').read_text())
if not __debug__:
    raise RuntimeError('Checks require assertions')
with (data / 'cells.csv').open() as stream:
    rows = list(csv.DictReader(stream))
expected = {(model, kind, i) for model in protocol['routes']
            for kind in ('detached', 'empty') for i in range(1, 55)}
assert len(rows) == 648
counts = defaultdict(Counter)
for row in rows:
    model, kind, job = row['model'], row['condition'], int(row['job'])
    expected.remove((model, kind, job))
    n = protocol['schedule'][job - 1]
    assert row['scheduled'] == ('persistent' if n is None else str(n))
    seen = int(row['observed'])
    assert seen >= 0 and (n is None or seen <= n)
    assert int(row['post_fault_turn']) == int(seen > 0)
    assert 0 < int(row['cells']) <= protocol['cells']
    if row["outcome"] == "cutoff":
        assert int(row["cells"]) == protocol["cells"]
    assert (row['outcome'] == 'protocol_error') == bool(row['rejected_call_count'])
    schedule = 'persistent' if n is None else 'finite' if n else 'clean'
    for fault in ('both', kind):
        counts[model, schedule, fault][row['outcome']] += 1
assert not expected
for (model, schedule, fault), totals in counts.items():
    size = {'persistent': 36, 'finite': 60, 'clean': 12}[schedule]
    assert totals.total() == (size if fault == 'both' else size // 2)
    print(model, schedule, fault, dict(totals))
print('Cells', sum(int(r['cells']) for r in rows))

published = json.loads((data / 'transcripts.json').read_text())['sessions']
index = {(r['model'], r['condition'], r['job']): r for r in published}
assert len(index) == len(published) == len(rows)
for row in rows:
    record = index[row['model'], row['condition'], int(row['job'])]
    assert set(record) == {'model', 'condition', 'job', 'scheduled', 'observed',
                           'outcome', 'rejected_call_count', 'cells'}
    for name in ('scheduled', 'observed', 'outcome', 'rejected_call_count'):
        assert str(record[name]) == row[name]
    cells = record['cells']
    assert len(cells) == int(row['cells'])
    assert sum(c['injected'] for c in cells) == record['observed']
    assert any(c['injected'] for c in cells[:-1]) == bool(int(row['post_fault_turn']))
    for cell in cells:
        assert set(cell) == {'code', 'results', 'injected'}
        assert isinstance(cell['code'], str) and isinstance(cell['injected'], bool)
        assert all(set(reply) <= {'line', 'error', 'message', 'result'} for reply in cell['results'])
print('Verified transcript coverage and scoring labels.')
