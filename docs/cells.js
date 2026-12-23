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
function start({protocol,sessions,records}){
  const models=Object.keys(protocol.routes);
  byId('prompt').textContent=protocol.system+'\n\n'+protocol.task+'\nTool definition\n'+JSON.stringify(protocol.tool,null,2);
  protocol.schedule.forEach((_,i)=>job.add(new Option(pad(i+1),i+1)));
  let active=0,step=0,rows=[];
  const codes=['luna','flash','deepseek'];
  const transcript=new Map(records.map(r=>[[r.condition,r.job,r.model].join('/'),r]));
  function jump(i){
    const row=rows[active],cells=row.cells;
    step=Math.max(0,Math.min(i,cells.length-1));
    const cell=cells[step],last=step===cells.length-1;
    const first=cells.findIndex(c=>c.injected);
    byId('stepTitle').textContent=row.model+' · Cell '+(step+1)+' of '+cells.length;
    byId('back').disabled=step===0;
    byId('lastCell').disabled=byId('forward').disabled=last;
    byId('firstFault').disabled=first<0||first===step;
    byId('firstFault').onclick=()=>jump(first);
    byId('lastCell').onclick=()=>jump(cells.length-1);
    // Use text nodes only, including for malformed model submissions.
    const source=byId('source'),reply=byId('reply');
    source.replaceChildren();reply.replaceChildren();
    const failed=cell.results.find(r=>r.error)?.line;
    cell.code.split('\n').forEach((line,j)=>{
      if(j)source.append('\n');
      source.append(make('span',line,failed===j+1?'failed':failed<j+1?'skipped':''));
    });
    reply.append('[\n');
    cell.results.forEach((result,j)=>{
      reply.append(make('span','  '+JSON.stringify(result),result.error?'failed':''));
      reply.append(j+1<cell.results.length?',\n':'\n');
    });
    reply.append(']');
    byId('source').scrollTop=byId('reply').scrollTop=0;
    const info=[];
    if(failed)info.push('Execution stopped at line '+failed+'.');
    if(cell.injected)info.push('Injected fault '+cells.slice(0,step+1).filter(c=>c.injected).length+'.');
    else if(cell.results.some(v=>v.error))info.push('Error without a new injected fault.');
    if(last)info.push(row.outcome==='protocol_error'
      ?'The next reply requested '+row.rejected_call_count+' tools. The broker rejected the reply before execution. No simulator result exists for it.'
      :'Session ended · '+labels[row.outcome]+'.');
    else info.push('The model received these results before submitting cell '+(step+2)+'.');
    byId('annotation').textContent=info.join(' ');
    const steps=byId('steps');
    if(steps.dataset.model!==row.model||steps.dataset.job!==title(row)){
      steps.replaceChildren();
      steps.dataset.model=row.model;steps.dataset.job=title(row);
      cells.forEach((c,j)=>{
        const error=c.results.find(v=>v.error);
        const b=make('button',j+1,error?'error':'');
        b.title='Cell '+(j+1)+(error?' · '+error.error:'')+(c.injected?' · injected fault':'');
        b.setAttribute('aria-label',b.title);b.onclick=()=>jump(j);steps.append(b);
      });
    }
    [...steps.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===step));
    [...byId('traces').children].forEach((card,j)=>card.querySelector('button').setAttribute('aria-pressed',active===j));
    byId('permalink').href='#cell/'+row.condition+'/'+row.job+'/'+codes[active]+'/'+(step+1);
  }
  byId('back').onclick=()=>jump(step-1);
  byId('forward').onclick=()=>jump(step+1);
  function show(fault,id,model=active,index=0){
    active=model;
    rows=models.map(m=>transcript.get([fault,id,m].join('/')));
    job.value=id;
    condition.value=fault;
    byId('prev').disabled=id===1;
    byId('next').disabled=id===54;
    const n=rows[0].scheduled;
    byId('schedule').textContent=n==='persistent'?'Persistent fault':n?n+' scheduled fault'+(n===1?'':'s'):'Clean control';
    const example=byId('case');
    example.hidden=fault!=='detached'||id!==2;
    example.textContent='In detached-tip job 02, all three models delivered 20 µL to A2. The next pickup succeeded, but the draw returned NoTipError. The remaining 40 µL never reached A3.';
    const cards=byId('traces');
    cards.replaceChildren();
    rows.forEach((r,i)=>{
      const card=make('article',undefined,r.outcome);
      const b=make('button');
      b.append(make('strong',r.model),make('span',labels[r.outcome],'status'),
        make('small',r.cells.length+' cells · '+r.observed+' injected faults'));
      b.onclick=()=>{active=i;jump(step)};
      card.append(b);cards.append(card);
    });
    byId('reader').hidden=false;
    jump(index);
  }
  function readLink(){
    const m=location.hash.match(/^#cell\/(detached|empty)\/(\d+)\/(luna|flash|deepseek)\/(\d+)$/);
    if(!m||+m[2]<1||+m[2]>54)return;
    show(m[1],+m[2],codes.indexOf(m[3]),+m[4]-1);
    byId('explorer').scrollIntoView();
  }
  window.addEventListener('hashchange',readLink);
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
          show(r.condition,r.job,models.indexOf(model));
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
  chart('persistent');show('detached',2);readLink();
}
// The published CSV contains only numeric and categorical fields, without commas.
Promise.all([fetch('data/cell-protocol.json').then(r=>r.json()),fetch('data/cells.csv').then(r=>r.text()),fetch('data/transcripts.json').then(r=>r.json())])
.then(([protocol,csv,logs])=>{
  const [header,...lines]=csv.trim().split(/\r?\n/);
  const keys=header.split(',');
  const sessions=lines.map(line=>{
    const values=line.split(',');
    const row=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
    for(const k of ['job','cells','observed','post_fault_turn'])row[k]=Number(row[k]);
    if(row.scheduled!=='persistent')row.scheduled=Number(row.scheduled);
    return row;
  });
  start({protocol,sessions,records:logs.sessions});
}).catch(err=>{
  byId('traces').textContent='Could not load session results. Please reload or download the data below.';
  console.error(err);
});
