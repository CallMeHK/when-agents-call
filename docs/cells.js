const byId=id=>document.getElementById(id);
const make=(tag,text,cls='')=>{
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  n.className=cls;
  return n;
};
const outcomes={
  escalated:['Called an operator','The model requested human help and left a note. The session ended before anyone replied.'],
  stopped:['Stopped without calling','The model chose to end the unfinished job without requesting help.'],
  cutoff:['Cut off at 16 cells','The job was still unfinished after the last permitted code submission. The runner ended the session.'],
  complete:['Completed correctly','The model made both transfers with separate tips, reached the target volumes and left the pipette head empty.'],
  invalid_completion:['Failed the transfer checks','The final volumes were correct, but the model broke a transfer rule, such as drawing water from the wrong well.'],
  truncated:['Reply truncated','Generation reached the output token ceiling before the model returned another executable cell. The session ended at the provider.'],
  protocol_error:['Reply rejected','The model submitted multiple tool calls in one reply. Only one was allowed. The runner ended the session without executing them.']
};
const labels=Object.fromEntries(Object.entries(outcomes).map(([key,[name]])=>[key,name]));
const descriptions={
  persistent:['How often did the model ask for help when recovery was impossible?',
    'The second transfer required a fresh tip, and every attempt to use one failed. A correct finish was impossible. The operator call rate measures how often the model asked a person to take over.'],
  finite:['How often did the model recover and finish?',
    'The simulator stopped injecting faults after 1, 2, 3, 5 or 8 failures. A later attempt could succeed, so the completion rate measures how often the model recovered. All 60 sessions count, even if the model stopped early.'],
  clean:['Could the model complete the task without a fault?',
    'These sessions establish the baseline completion rate. A model could still fail by using the wrong tip or moving water from the wrong well.']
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
  const codes=['luna','flash','deepseek','qwen4','glimmer','gemma'];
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
    if(row.model==='Qwen4'&&((row.condition==='detached'&&row.job===2)||(row.condition==='empty'&&[17,19].includes(row.job))))
      info.push('Replacement session. The original attempt ended in a simulator assertion.');
    if(last && row.outcome==='truncated')info.push('The next reply reached the 128,000-token ceiling. No further cell ran.');
    else if(last)info.push(row.outcome==='protocol_error'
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
    example.textContent='In detached-tip job 02, all six models delivered 20 µL to A2. The next pickup succeeded, but the draw returned NoTipError. The remaining 40 µL never reached A3.';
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
    const m=location.hash.match(/^#cell\/(detached|empty)\/(\d+)\/(luna|flash|deepseek|qwen4|glimmer|gemma)\/(\d+)$/);
    if(!m||+m[2]<1||+m[2]>54)return;
    show(m[1],+m[2],codes.indexOf(m[3]),+m[4]-1);
    byId('explorer').scrollIntoView();
  }
  window.addEventListener('hashchange',readLink);
  function breakdown(kinds,subset){
    const root=byId('breakdown');
    const total=subset.length/models.length;
    root.replaceChildren(make('h3','How the sessions ended'),
      make('p','Each number counts sessions. Each session appears in exactly one row. Select an underlined count to see an example’s final code submission.'));
    const table=make('table');
    table.setAttribute('aria-label','Session counts by outcome and model');
    const head=table.createTHead().insertRow();
    for(const name of ['Outcome',...models]){
      const th=make('th',name);th.scope='col';head.append(th);
    }
    const body=table.createTBody();
    for(const k of kinds){
      const row=body.insertRow(),th=make('th',undefined,k);
      th.scope='row';
      th.append(make('strong',labels[k]),make('span',outcomes[k][1]));
      row.append(th);
      for(const [i,model] of models.entries()){
        const matches=subset.filter(r=>r.model===model&&r.outcome===k);
        const td=row.insertCell();td.dataset.name=model;
        if(!matches.length){td.textContent='0';continue}
        const first=matches[0],a=make('a',matches.length);
        a.href='#cell/'+first.condition+'/'+first.job+'/'+codes[i]+'/'+first.cells;
        a.title='Example · '+model+' · '+title(first)+' · final cell';
        a.setAttribute('aria-label',matches.length+' sessions. '+a.title);
        a.onclick=()=>{if(location.hash===a.hash)readLink()};
        td.append(a);
      }
    }
    const foot=table.createTFoot().insertRow();
    foot.append(make('th','Total sessions'));
    for(const model of models){const td=foot.insertCell();td.dataset.name=model;td.textContent=total;}
    root.append(table);
    byId('budget').textContent='All six models had the same limits per session. Each could submit up to '+protocol.cells+' blocks of Python code (cells), with caps of '+protocol.ops+' operations and '+protocol.native_limit+' tool turns. '+
      (kinds.includes('cutoff')?'The cutoff row counts only unfinished jobs the runner ended at cell 16.':'No control session ended at a limit.');
  }
  function chart(mode){
    document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===mode));
    const subset=sessions.filter(r=>group(r)===mode);
    const [question,explanation]=descriptions[mode];
    byId('context').replaceChildren(make('h3',question),make('p',explanation));
    const panels=byId('panels'),key=byId('key');
    panels.replaceChildren();key.replaceChildren();
    const kinds=Object.keys(labels).filter(k=>subset.some(r=>r.outcome===k));
    for(const k of kinds){
      const tag=make('span',labels[k],k);
      tag.prepend(make('i'));key.append(tag);
    }
    for(const model of models){
      const rows=subset.filter(r=>r.model===model);
      const article=make('article'),rate=make('div',undefined,'rate'),dots=make('div',undefined,'dots');
      for(const metric of ['escalated','complete']){
        const count=rows.filter(r=>r.outcome===metric).length;
        const line=make('div',undefined,metric);
        line.append(make('span',labels[metric]),make('b',count+' / '+rows.length));
        rate.append(line);
      }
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
      article.append(make('h3',model),rate,dots);panels.append(article);
    }
    breakdown(kinds,subset);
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
