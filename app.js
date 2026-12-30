const $ = selector => document.querySelector(selector);
const dataset = $('#dataset'), count = $('#count'), method = $('#method');
const seed = $('#seed');
const systems = ['CLUS-Java', 'PCT-scikit', 'Original scikit-learn'];
const unique = items => [...new Set(items)];
const format = value => value.toFixed(5);
const view = $('#view');
let rows, runs;

function element(tag, text, parent, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

function aggregate(group) {
  const scores = systems.map((_, i) =>
    group.reduce((sum, row) => sum + row.scores[i], 0) / group.length);
  const baseline = group[0].baseline === 'DecisionTreeClassifier' ? 'Tree' : 'Forest';
  return {name: group[0].name, scores, baseline, best: format(Math.max(...scores))};
}

function table(results) {
  const grid = element('table','',view);
  grid.setAttribute('aria-label','Mean pooled AUPRC by method and implementation');
  const head = grid.createTHead().insertRow();
  ['CLUS method', ...systems, 'Baseline'].forEach((label,i) => {
    element('th',label,head,i > 0 && i < 4 ? 'system s'+(i-1) : '').scope = 'col';
  });
  const body = grid.createTBody();
  for (const {name, scores, baseline, best} of results) {
    const row = body.insertRow();
    element('th',name,row).scope = 'row';
    scores.forEach(value => element('td',format(value),row,format(value) === best ? 'best' : ''));
    element('td',baseline,row,'baseline');
  }
}

function plots(results) {
  const grid = element('div','',view,'plots');
  for (const {name, scores, baseline, best} of results) {
    const plot = element('figure','',grid);
    const title = element('figcaption',name,plot);
    element('span',baseline+' baseline',title);
    scores.forEach((value,i) => {
      const row = element('div','',plot,'series s'+i);
      element('span',systems[i],row);
      const track = element('div','',row,'track');
      element('div','',track,'fill').style.width = value*100+'%';
      element('span',format(value),row,format(value) === best ? 'best' : '');
    });
    const axis = element('div','',plot,'axis');
    for (const tick of ['0','0.5','1']) element('span',tick,axis);
  }
}

function render() {
  const source = seed.value ? runs : rows;
  const selected = source.filter(row => (!dataset.value || dataset.value === row.dataset)
    && (!count.value || count.value === row.count)
    && (!method.value || method.value === row.name)
    && (!seed.value || seed.value === row.seed));
  const results = unique(selected.map(row => row.name))
    .map(name => aggregate(selected.filter(row => row.name === name)));
  const datasets = unique(selected.map(row => row.dataset)).length;
  const counts = unique(selected.map(row => row.count)).length;
  $('#summary').textContent = [datasets+' dataset'+(datasets===1?'':'s'),
    counts+' label count'+(counts===1?'':'s'),seed.value ? 'seed '+seed.value : '10 seeds'].join(' × ');
  $('#measure').textContent = (seed.value && dataset.value && count.value ? '' : 'Mean ') + 'pooled AUPRC ↑';
  view.replaceChildren();
  if ($('input:checked').value === 'table') table(results);
  else plots(results);
}

async function start() {
  const response = await fetch('results.csv');
  if (!response.ok) throw Error('Missing results');
  rows = (await response.text()).trim().split(/\r?\n/).slice(1).map(line => {
    const [dataset,count,name,baseline,...values] = line.split(',');
    if (values.length !== 3 || values.some(v => !v.trim() || !(+v>=0 && +v<=1)))
      throw Error('Invalid scores');
    return {dataset,count,name,baseline,scores:values.map(Number)};
  });
  const raw = await fetch('CLUS-paired-seeds.csv');
  if (!raw.ok) throw Error('Missing seed records');
  runs = (await raw.text()).trim().split(/\r?\n/).slice(1).map(line => {
    const [dataset,count,seed,name,baseline,java,port,original] = line.split(',');
    return {dataset,count,seed,name,baseline,scores:[java,port,original].map(Number)};
  });
  for (const id of unique(runs.map(row => row.seed))) seed.add(new Option(id,id));
  for (const [select,key] of [[dataset,'dataset'],[count,'count'],[method,'name']]) {
    for (const option of unique(rows.map(row => row[key]))) select.add(new Option(option,option));
  }
  document.querySelectorAll('select,input').forEach(control => control.onchange = render);
  render();
}
start().catch(error => {
  console.error(error);
  $('#summary').textContent = 'Results unavailable. Please reload the page.';
});
