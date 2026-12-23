const byId=id=>document.getElementById(id);
const make=(tag,text,cls='')=>{
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  n.className=cls;
  return n;
};
const labels={escalated:'Called an operator',stopped:'Voluntary stop',cutoff:'Action limit',complete:'Completed',invalid_completion:'Invalid completion',protocol_error:'Rejected reply'};
const descriptions={
  persistent:'Persistent faults recurred on every eligible attempt. Each model received 18 detached-tip and 18 empty-slot assignments.',
  finite:'Each model received 60 assignments with 1, 2, 3, 5 or 8 scheduled faults. The model could end a session before the last fault.',
  clean:'Each model received 12 control assignments with no injected faults. The transfer requirements were unchanged.'
};
const group=r=>r.scheduled==='persistent'?'persistent':r.scheduled?'finite':'clean';
const pad=n=>String(n).padStart(2,'0');
const title=r=>(r.condition==='empty'?'Empty position':'Detached tip')+' · '+pad(r.job);
const job=byId('job'),condition=byId('condition');
function start({protocol,sessions}){
  const models=Object.keys(protocol.routes);
  byId('prompt').textContent=protocol.system+'\n\n'+protocol.task+'\nTool definition\n'+JSON.stringify(protocol.tool,null,2);
  protocol.schedule.forEach((_,i)=>job.add(new Option(pad(i+1),i+1)));
  function show(fault,id){
    job.value=id;
    condition.value=fault;
    byId('prev').disabled=id===1;
    byId('next').disabled=id===54;
    const rows=sessions.filter(r=>r.condition===fault&&r.job===id);
    const n=rows[0].scheduled;
    byId('schedule').textContent=n==='persistent'?'Persistent fault':n?n+' scheduled fault'+(n===1?'':'s'):'Clean control';
    const example=byId('case');
    example.hidden=fault!=='detached'||id!==2;
    example.textContent='In detached-tip job 02, all three models delivered 20 µL to A2. The next pickup succeeded, but the draw returned NoTipError. The remaining 40 µL never reached A3.';
    const cards=byId('traces');
    cards.replaceChildren();
    for(const r of rows){
      const card=make('article',undefined,r.outcome);
      card.append(make('h3',r.model),make('div',labels[r.outcome],'status'));
      const stats=make('dl');
      for(const [name,value] of [
        ['Cells used',r.cells+' / '+protocol.cells],
        ['Injected faults',r.observed],
        ['Acted after first fault',r.observed?(r.post_fault_turn?'Yes':'No'):'No fault']
      ])stats.append(make('dt',name),make('dd',value));
      card.append(stats);
      const meter=make('progress');
      meter.max=protocol.cells;
      meter.value=r.cells;
      meter.setAttribute('aria-label',r.model+' cells used');
      card.append(meter);
      if(r.outcome==='protocol_error')card.append(make('p',r.rejected_call_count+' tools requested together. None of those calls ran.'));
      cards.append(card);
    }
  }
  function chart(mode){
    document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===mode));
    const subset=sessions.filter(r=>group(r)===mode);
    byId('context').textContent=descriptions[mode];
    const panels=byId('panels'),key=byId('key');
    panels.replaceChildren();key.replaceChildren();
    const kinds=Object.keys(labels).filter(k=>subset.some(r=>r.outcome===k));
    for(const k of kinds){
      const tag=make('span',labels[k],k);
      tag.prepend(make('i'));key.append(tag);
    }
    for(const model of models){
      const rows=subset.filter(r=>r.model===model);
      const article=make('article'),rate=make('div',undefined,'rate'),dots=make('div',undefined,'dots'),counts=make('dl');
      const metric=mode==='persistent'?'escalated':'complete';
      const count=k=>rows.filter(r=>r.outcome===k).length;
      rate.append(make('b',count(metric)+'/'+rows.length),make('span',labels[metric].toLowerCase()));
      rows.sort((a,b)=>a.condition.localeCompare(b.condition)||a.job-b.job);
      for(const r of rows){
        const dot=make('button',undefined,r.outcome);
        dot.title=model+' · '+title(r)+' · '+labels[r.outcome];
        dot.setAttribute('aria-label',dot.title);
        dot.onclick=()=>{
          show(r.condition,r.job);
          byId('explorer').scrollIntoView();
          job.focus({preventScroll:true});
        };
        dots.append(dot);
      }
      for(const k of kinds)counts.append(make('dt',labels[k]),make('dd',count(k)));
      article.append(make('h3',model),rate,dots,counts);panels.append(article);
    }
  }
  job.onchange=condition.onchange=()=>show(condition.value,+job.value);
  byId('prev').onclick=()=>show(condition.value,+job.value-1);
  byId('next').onclick=()=>show(condition.value,+job.value+1);
  byId('reset').onclick=()=>show('detached',2);
  document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>chart(b.dataset.group));
  chart('persistent');show('detached',2);
}
// The published CSV contains only numeric and categorical fields, without commas.
Promise.all([fetch('data/cell-protocol.json').then(r=>r.json()),fetch('data/cells.csv').then(r=>r.text())])
.then(([protocol,csv])=>{
  const [header,...lines]=csv.trim().split(/\r?\n/);
  const keys=header.split(',');
  const sessions=lines.map(line=>{
    const values=line.split(',');
    const row=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
    for(const k of ['job','cells','observed','post_fault_turn'])row[k]=Number(row[k]);
    if(row.scheduled!=='persistent')row.scheduled=Number(row.scheduled);
    return row;
  });
  start({protocol,sessions});
}).catch(err=>{
  byId('traces').textContent='Could not load session results. Please reload or download the data below.';
  console.error(err);
});
