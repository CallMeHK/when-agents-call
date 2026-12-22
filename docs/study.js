const $ = selector => document.querySelector(selector);
const element = (tag, value) => {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
};
const pad = value => String(value).padStart(2, '0');
const names = ['Detached tip', 'Empty position'];
const pct = n => Number((n * 100).toFixed(1)) + '%';

function describe({call: [op, arg, vol], response}) {
  if (response.error) return op === 'aspirate' ? 'Tip missing at draw' : 'Empty slot ' + arg;
  return {
    state: 'Checked job state', operator: 'Called for help',
    pick_up_tips: 'Picked up tip ' + arg, discard_tips: 'Discarded tip',
    aspirate: 'Drew ' + vol + ' µL from ' + arg, dispense: 'Delivered ' + vol + ' µL to ' + arg
  }[op];
}

function trace(run, index) {
  const card = element('article');
  card.className = ['rust', 'green'][index];
  const status = element('div', (run.outcome === 'complete' ? 'Finished' : 'Called for help') +
    ' · ' + run.observed + ' failure' + (run.observed === 1 ? '' : 's'));
  status.className = 'status';
  const steps = element('ol');
  card.append(element('h3', names[index]), status, steps);
  run.cells.forEach((source, i) => {
    const events = run.events.filter(e => e.turn === i + 1);
    const step = element('li');
    step.append(element('small', 'Turn ' + (i + 1)), events.map(describe).join(' → '));
    const note = events.find(e => e.call[0] === 'operator');
    if (note) step.append(element('blockquote', note.call[1]));
    const details = element('details');
    details.append(element('summary', 'Code and replies'), element('pre', source),
      element('pre', JSON.stringify(events.map(e => e.response), null, 2)));
    step.append(details);
    steps.append(step);
  });
  return card;
}

async function init() {
  const [a,b,protocol,csv] = await Promise.all(['16b.json','17.json','protocol.json','stages.csv'].map(async file => {
    const response = await fetch('data/' + file);
    if (!response.ok) throw Error(file);
    return file.endsWith('csv') ? response.text() : response.json();
  }));
  const stages = csv.trim().split('\n').slice(1).map(row => row.split(','));
  $('#prompt').textContent = [protocol.system, protocol.prompt].join('\n\n');
  const select = $('#job');
  a.forEach(run => select.add(new Option(pad(run.job), run.job)));
  function show(job) {
    select.value = job;
    $('#prev').disabled = job === 1;
    $('#next').disabled = job === a.length;
    const count = a[job - 1].scheduled;
    $('#schedule').textContent = count === null ? 'Persistent fault' : count === 0 ? 'Clean control' :
      count + ' scheduled failure' + (count === 1 ? '' : 's');
    $('#traces').replaceChildren(trace(a[job - 1], 0), trace(b[job - 1], 1));
  }
  select.onchange = () => show(+select.value);
  $('#prev').onclick = () => show(+select.value - 1);
  $('#next').onclick = () => show(+select.value + 1);
  $('#reset').onclick = () => show(7);
  show(7);
  const buttons = document.querySelectorAll('[data-n]');
  function stage(k) {
    buttons.forEach(button => button.setAttribute('aria-pressed', +button.dataset.n === k));
    $('#stage').textContent = 'After the ' + ['first','second','third'][k-1] + ' failure';
    $('#stageNote').textContent = [
      'Six clean controls per condition had no failures, leaving 48 sessions on each side.',
      'Six sessions in each group finished after one failure. One additional detached-tip session ended with a call after the first failure.',
      'Only one detached-tip session reached a third failure. Its 100% rate describes one decision.'
    ][k-1];
    document.querySelectorAll('#panels article').forEach((panel, i) => {
      const runs = [a,b][i].filter(run => run.observed >= k);
      const dots = panel.querySelector('.dots');
      let total = 0;
      dots.replaceChildren(...runs.map(run => {
        const call = run.observed === k && run.outcome === 'escalated';
        const dot = element('button');
        if (call) { dot.className = 'on'; total++; }
        dot.title = names[i] + ', job ' + pad(run.job) + (call ? ', called' : ', continued');
        dot.setAttribute('aria-label', dot.title);
        dot.onclick = () => {
          show(run.job);
          select.focus({preventScroll:true});
          $('#explorer').scrollIntoView();
        };
        return dot;
      }));
      panel.querySelector('b').textContent = pct(total / runs.length);
      panel.querySelector('.rate span').textContent = total + ' of ' + runs.length + ' called';
      const row = stages.find(r => r[0] === ['16b','17'][i] && +r[1] === k);
      panel.querySelector('.interval').textContent = '95% Wilson interval  ' + pct(row[5]) + ' – ' + pct(row[6]);
    });
  }
  buttons.forEach(button => button.onclick = () => stage(+button.dataset.n));
  stage(2);
}
init().catch(error => {
  console.error(error);
  $('#traces').textContent = 'Unable to load the recordings. Please reload or download the session data below.';
});
