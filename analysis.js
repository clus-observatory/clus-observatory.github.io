(() => {
  'use strict';
  const mean = x => x.reduce((a,b) => a+b,0)/x.length;
  const sd = x => Math.sqrt(x.reduce((s,v) => s+(v-mean(x))**2,0)/(x.length-1));
  const signed = n => (n>0 ? '+' : '') + format(n);
  const datasets = unique(rows.map(r => r.dataset));
  const counts = unique(rows.map(r => r.count));
  const methods = unique(rows.map(r => r.name));
  const ssl = methods.filter(m => m.startsWith('SSL'));
  const parent = m => m.includes('PCT') ? 'SL-PCT' : 'SL-RF';
  const baseline = m => m.includes('PCT') ? 'supervised tree' : 'supervised forest';
  const lookup = new Map(settings.map(([d,n,m,,scores,seeds]) =>
    [[d,n,m].join('|'),{scores,seeds:Object.values(seeds)}]));
  const get = (d,n,m) => lookup.get([d,n,m].join('|'));
  const comparisons = [
    ['PCT-scikit − CLUS-Java',1,0],
    ['CLUS-Java − original scikit-learn',0,2],
    ['PCT-scikit − original scikit-learn',1,2],
    ['SSL − SL in CLUS-Java',0,0],
    ['SSL − SL in PCT-scikit',1,1]
  ];

  // Exact two-sided signed-rank test. Double the midranks to keep integer sums.
  function wilcoxon(deltas) {
    const x = deltas.map(v => Math.round(v*1e10)).filter(Boolean)
      .sort((a,b) => Math.abs(a)-Math.abs(b));
    const ways = [1];
    let positive=0, total=0;
    for(let i=0;i<x.length;) {
      let end=i+1;
      while(end<x.length && Math.abs(x[end])===Math.abs(x[i])) end++;
      const rank=i+1+end;
      for(;i<end;i++) {
        if(x[i]>0) positive+=rank;
        for(let j=total;j>=0;j--) ways[j+rank]=(ways[j+rank]||0)+(ways[j]||0);
        total+=rank;
      }
    }
    const w=Math.min(positive,total-positive);
    const p=Math.min(1,2*ways.slice(0,w+1).reduce((a,b)=>a+b,0)/2**x.length);
    return {p,w:w/2,n:x.length,effect:total ? (2*positive-total)/total : 0};
  }

  function tests(pair,m) {
    const [,a,b]=comparisons[pair];
    const family=counts.map(count => {
      const differences=datasets.map(d =>
        get(d,count,m).scores[a]-get(d,count,a===b ? parent(m) : m).scores[b]);
      return {count,differences,...wilcoxon(differences)};
    });
    let last=0;
    [...family].sort((a,b)=>a.p-b.p).forEach((test,i)=>{
      last=Math.min(1,Math.max(last,(family.length-i)*test.p));
      test.adjusted=last;
    });
    return family;
  }

  const output=$('#analysis-output');
  const box=(label,host=output)=>{
    const panel=element('div','',host,'panel');
    const header=element('div','',panel,'headline');
    element('h3',label,header);
    return {panel,header};
  };
  const note=text=>element('p',text,output,'note');
  function metrics(items) {
    const strip=element('div','',output,'metrics');
    for(const [label,value] of items) element('strong',value,element('div',label,strip));
  }
  function matrix(title,labels,data,host=output) {
    const {panel}=box(title,host);
    const grid=element('table','',element('div','',panel,'matrix'));
    grid.setAttribute('aria-label',title);
    const head=grid.createTHead().insertRow();
    for(const label of labels) element('th',label,head).scope='col';
    const body=grid.createTBody();
    for(const values of data) {
      const row=body.insertRow();
      element('th',values[0],row).scope='row';
      for(const v of values.slice(1)) {
        const cell=row.insertCell();
        if(typeof v==='function') v(cell);
        else cell.textContent=v;
      }
    }
    return panel;
  }

  const colors=['#078477','#355ed2','#b75a0a'];
  // Each point has numeric x and y values plus a keyboard-accessible readout.
  function chart(title,series,{axis,scatter=false,zero=false}) {
    const {panel,header}=box(title);
    const legend=element('div','',header,'legend');
    const area=element('div','',panel,'chart-area');
    const readout=element('div','',panel,'readout');
    const visible=new Set(series);
    const points=series.flatMap(s=>s.points);
    const minX=Math.min(...points.map(p=>p.x)), maxX=Math.max(...points.map(p=>p.x));
    const ys=points.map(p=>p.y);
    if(zero) ys.push(0);
    const low=Math.min(...ys), high=Math.max(...ys);
    const pad=Math.max((high-low)*0.1,0.0001);
    const minY=zero ? low-pad : Math.max(0,low-pad);
    const maxY=zero ? high+pad : Math.min(1,high+pad);
    const x=v=>minX===maxX?480:96+770*(v-minX)/(maxX-minX);
    const y=v=>274-246*(v-minY)/(maxY-minY);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 930 345');
    svg.setAttribute('aria-label',title);
    area.append(svg);
    function draw(tag,attrs,text=''){
      const el=document.createElementNS(svg.namespaceURI,tag);
      for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
      el.textContent=text;
      svg.append(el);
      return el;
    }
    function plot() {
      svg.replaceChildren();
      for(let i=0;i<=4;i++) {
        const val=minY+i*(maxY-minY)/4;
        draw('line',{x1:80,x2:882,y1:y(val),y2:y(val),stroke:'#dbe5ed'});
        draw('text',{x:71,y:y(val)+5,'text-anchor':'end'},val.toFixed(maxY-minY<0.01?5:3));
      }
      if(zero) draw('line',{x1:80,x2:882,y1:y(0),y2:y(0),stroke:'#64788d','stroke-dasharray':'5 4'});
      const ticks=scatter ? (maxX===minX?[minX]:[0,1,2,3,4].map(i=>minX+i*(maxX-minX)/4)) : counts.map(Number);
      for(const t of ticks) draw('text',{x:x(t),y:300,'text-anchor':'middle'},scatter?t.toFixed(3):t);
      draw('text',{x:480,y:332,'text-anchor':'middle'},axis);
      for(const s of visible) {
        const color=colors[s.index];
        if(!scatter) draw('polyline',{points:s.points.map(p=>x(p.x)+','+y(p.y)).join(' '),
          fill:'none',stroke:color,'stroke-width':3,'stroke-dasharray':['','8 4','3 4'][s.index]});
        for(const p of s.points) {
          const dot=draw('circle',{cx:x(p.x),cy:y(p.y),r:5.8,fill:color,tabindex:0,'aria-label':p.tip});
          dot.onfocus=dot.onmouseenter=dot.onclick=()=>readout.textContent=p.tip;
        }
      }
      readout.textContent=scatter ? 'Select a point to inspect the paired scores.' : 'Select a point for exact scores. Use the legend to hide or show a line.';
    }
    for(const s of series) {
      const label=element(series.length>1?'button':'span',s.label,legend,'system s'+s.index);
      if(series.length===1) continue;
      label.setAttribute('aria-pressed','true');
      label.onclick=()=>{
        if(visible.has(s) && visible.size===1) return;
        if(visible.has(s)) visible.delete(s); else visible.add(s);
        label.setAttribute('aria-pressed',String(visible.has(s)));
        plot();
      };
    }
    plot();
  }

  const all='All datasets';
  const subset=d=>d===all?datasets:[d];
  function curves(d,m,mode) {
    const stability=mode==='stability';
    const names=systems;
    const values=counts.map(n=>names.map((_,i)=>mean(subset(d).map(data=>{
      const record=get(data,n,m);
      if(stability) return sd(record.seeds.map(r=>r[i]));
      return record.scores[i];
    }))));
    const fmt=format;
    const title=stability ? 'Sample standard deviation of pooled AUPRC' : 'Mean pooled AUPRC';
    const labels=names.map((name,i)=>i===2?'Original scikit-learn · '+baseline(m):name);
    const tips=counts.map((n,j)=>n+' labeled examples · '+names.map((name,i)=>name+' '+fmt(values[j][i])).join('  ·  '));
    chart(title,labels.map((label,i)=>({label,index:i,points:counts.map((n,j)=>({
      x:+n,y:values[j][i],tip:tips[j]
    }))})),{axis:'Labeled training examples'});
    note((stability ? 'Lower values indicate more consistent scores across the ten matched seeds. Each standard deviation is calculated within a dataset and training size before averaging across selected datasets.' :
        'Higher values indicate better predictive performance. Each point averages ten seeds per dataset and weights selected datasets equally.')+' Original scikit-learn uses a '+baseline(m)+'.');
    matrix(stability?'Variation across seeds':'Scores by training size',
      ['Labeled examples',...names],counts.map((n,j)=>[n,...values[j].map(fmt)]));
    if(stability) {
      const bySeed=element('details','',output);
      element('summary','Inspect individual seed scores',bySeed);
      matrix('Pooled AUPRC by seed',['Examples','Seed',...names],counts.flatMap(n=>
        Array.from({length:10},(_,k)=>[n,k+1,...names.map((_,i)=>format(mean(subset(d).map(data=>get(data,n,m).seeds[k][i]))))])),bySeed);
    }
  }

  function agreement(d,m,n) {
    const pairs=subset(d).flatMap(data=>(n==='All sizes'?counts:[n]).map(size=>{
      const [java,port]=get(data,size,m).scores;
      return {data,size,java,port,x:(java+port)/2,y:port-java,
        tip:data+' · '+size+' examples · Java '+format(java)+' · PCT-scikit '+format(port)+' · Gap '+signed(port-java)};
    })).sort((a,b)=>Math.abs(b.y)-Math.abs(a.y));
    const gaps=pairs.map(p=>p.y);
    metrics([['Paired means',pairs.length],['Mean gap',signed(mean(gaps))],
      ['Mean absolute gap',format(mean(gaps.map(Math.abs)))],
      ['Root mean square gap',format(Math.sqrt(mean(gaps.map(v=>v*v))))]]);
    chart('PCT-scikit − CLUS-Java · AUPRC difference',[{label:m,index:1,points:pairs}],
      {axis:'Average AUPRC of the two implementations',zero:true,scatter:true});
    note('Each point represents one dataset and training size averaged over ten seeds. Points near zero indicate similar scores. Score agreement alone cannot establish that the models make identical predictions.');
    matrix('Largest absolute differences first',['Dataset','Examples','CLUS-Java','PCT-scikit','Gap'],
      pairs.map(p=>[p.data,p.size,format(p.java),format(p.port),signed(p.y)]));
  }

  function significance(pair,mode) {
    const [,a,b]=comparisons[pair];
    const adjusted=mode==='Holm-adjusted';
    const family=(a===b ? ssl : methods).map(m=>[m,tests(pair,m)]);
    const val=t=>adjusted?t.adjusted:t.p;
    note('Select a p-value to see the paired results. Green marks a significant positive mean difference and orange a significant negative one at α = 0.05. The sign follows the comparison above.');
    let first;
    const panel=matrix('Two-sided Wilcoxon signed-rank tests',['Method',...counts.map(n=>n+' examples')],
      family.map(([m,tests])=>[m,...tests.map(t=>cell=>{
        if(val(t)<=0.05) cell.className=mean(t.differences)>=0?'positive':'negative';
        const button=element('button',val(t).toFixed(5),cell);
        button.setAttribute('aria-label',m+', '+t.count+' examples, p '+val(t).toFixed(5));
        button.onclick=()=>{
          panel.querySelector('.chosen')?.classList.remove('chosen');
          cell.classList.add('chosen');
          const ref=a===b ? parent(m) : b===2 ? baseline(m) : m;
          detail.textContent=m+' vs '+ref+' · '+t.count+' examples · Mean gap '+signed(mean(t.differences))+
            ' · W = '+t.w+' · Nonzero pairs '+t.n+'/12 · Rank-biserial correlation '+t.effect.toFixed(3);
          breakdown.replaceChildren();
          matrix('Paired dataset means',['Dataset',systems[a]+' · '+m,systems[b]+' · '+ref,'Gap'],
            datasets.map((d,i)=>[d,format(get(d,t.count,m).scores[a]),format(get(d,t.count,a===b?ref:m).scores[b]),signed(t.differences[i])]),breakdown);
        };
        if(!first || (m==='SSL-PCT' && t.count==='50')) first=button;
      })]));
    const detail=element('div','',panel,'readout');
    note('Each test pairs 12 dataset means over ten seeds. Exact sign permutations use average ranks for tied magnitudes and omit zero differences at ten decimal places. An all-zero comparison displays p = 1. Holm adjustment covers the five training sizes separately for each method and comparison. Comparisons across methods remain exploratory.');
    const breakdown=element('div','',output);
    first.click();
  }

  const tabs=['Overview','Learning curves','Statistical tests','Agreement','Stability'];
  const questions=['','How does performance change with more labeled examples?',
    'Which paired differences are statistically significant?',
    'How closely does PCT-scikit match CLUS-Java?',
    'How much do scores vary across random seeds?'];
  const state={data:all,model:'SSL-PCT',size:'All sizes',pair:comparisons[1][0],adjust:'Holm-adjusted'};
  const choices=$('#choices');
  let active=0;
  function refresh() {
    output.replaceChildren();
    const {data,model,size,pair,adjust}=state;
    if(active===2) significance(comparisons.findIndex(c=>c[0]===pair),adjust);
    else if(active===3) agreement(data,model,size);
    else curves(data,model,active===4?'stability':'curve');
  }
  function choose(label,key,options) {
    const wrapper=element('label',label,choices);
    const select=element('select','',wrapper);
    for(const option of options) select.add(new Option(option,option));
    if(!options.includes(state[key])) state[key]=options[0];
    select.value=state[key];
    select.onchange=()=>{state[key]=select.value;refresh();};
  }
  function activate(i) {
    active=i;
    const target=i?'analysis':'overview';
    buttons.forEach((button,j)=>{
      button.setAttribute('aria-selected',String(i===j));
      button.tabIndex=i===j?0:-1;
    });
    $('#overview').hidden=i!==0;
    $('#analysis').hidden=i===0;
    $('#'+target).setAttribute('aria-labelledby',buttons[i].id);
    if(!i) return;
    $('#question').textContent=questions[i];
    choices.replaceChildren();
    if(i===2) {
      choose('Comparison','pair',comparisons.map(c=>c[0]));
      choose('P-values','adjust',['Holm-adjusted','Unadjusted']);
    } else {
      choose('Dataset','data',[all,...datasets]);
      choose('Method','model',methods);
      if(i===3) choose('Labeled examples','size',['All sizes',...counts]);
    }
    refresh();
  }
  const buttons=tabs.map((name,i)=>{
    const button=element('button',name,$('#tabs'));
    button.id='analysis-tab-'+i;
    button.setAttribute('role','tab');
    button.setAttribute('aria-controls',i?'analysis':'overview');
    button.onclick=()=>activate(i);
    button.onkeydown=e=>{
      const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(next===undefined) return;
      e.preventDefault();
      buttons[next].focus();
      activate(next);
    };
    return button;
  });
  activate(0);
})();
