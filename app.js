const $ = selector => document.querySelector(selector);
const dataset = $('#dataset'), count = $('#count'), method = $('#method');
const seed = $('#seed');
const systems = ['CLUS-Java', 'PCT-scikit', 'Original scikit-learn'];
const unique = items => [...new Set(items)];
const format = value => value.toFixed(5);
const view = $('#view');
const groupBy = $('#group');
const fields = {name:method, dataset, count};
const headings = {name:'CLUS method', dataset:'Dataset', count:'Labeled examples'};
let sort = -1, direction = 1;
let rows, runs;

function drill(parent, name) {
  const button = element('button',name,parent,'drill');
  button.onclick = () => {
    fields[groupBy.value].value = name;
    groupBy.value = groupBy.value === 'name' ? 'dataset' : 'name';
    sort = -1;
    render();
    groupBy.focus();
  };
}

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
  return {name: group[0][groupBy.value], scores, baseline, best: format(Math.max(...scores))};
}

function table(results) {
  const grid = element('table','',view);
  grid.setAttribute('aria-label','Mean pooled AUPRC by method and implementation');
  const head = grid.createTHead().insertRow();
  [headings[groupBy.value], ...systems, 'Baseline'].forEach((label,i) => {
    const th = element('th','',head,i > 0 && i < 4 ? 'system s'+(i-1) : '');
    th.scope = 'col';
    const button = element('button',label,th);
    if (sort === i) th.setAttribute('aria-sort',direction===1?'ascending':'descending');
    element('span',sort===i ? (direction===1?'↑':'↓') : '↕',button,'sort');
    button.onclick = () => {
      direction = sort === i ? -direction : (i>0 && i<4 ? -1 : 1);
      sort = i;
      render();
      view.querySelectorAll('thead button')[i].focus();
    };
  });
  const body = grid.createTBody();
  for (const {name, scores, baseline, best} of results) {
    const row = body.insertRow();
    const label = element('th','',row);
    label.scope = 'row';
    drill(label,name);
    scores.forEach(value => element('td',format(value),row,format(value) === best ? 'best' : ''));
    element('td',baseline,row,'baseline');
  }
}

function plots(results) {
  const grid = element('div','',view,'plots');
  for (const {name, scores, baseline, best} of results) {
    const plot = element('figure','',grid);
    const title = element('figcaption','',plot);
    drill(title,name);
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
  // Keep the baseline consistent when comparing datasets or label counts.
  if (groupBy.value !== 'name' && !method.value) method.value = rows[0].name;
  const source = seed.value ? runs : rows;
  const selected = source.filter(row => (!dataset.value || dataset.value === row.dataset)
    && (!count.value || count.value === row.count)
    && (!method.value || method.value === row.name)
    && (!seed.value || seed.value === row.seed));
  const key = groupBy.value;
  const results = unique(selected.map(row => row[key]))
    .map(name => aggregate(selected.filter(row => row[key] === name)));
  if (sort >= 0) results.sort((a,b) => {
    if (sort > 0 && sort < 4) return direction*(a.scores[sort-1]-b.scores[sort-1]);
    const field = sort===0?'name':'baseline';
    return direction*a[field].localeCompare(b[field], 'en', {numeric:true});
  });
  const datasets = unique(selected.map(row => row.dataset)).length;
  const counts = unique(selected.map(row => row.count)).length;
  $('#summary').textContent = [datasets+' dataset'+(datasets===1?'':'s'),
    counts+' label count'+(counts===1?'':'s'),seed.value ? 'seed '+seed.value : '10 seeds'].join(' × ');
  $('#measure').textContent = (seed.value && dataset.value && count.value ? '' : 'Mean ') + 'pooled AUPRC ↑';
  view.replaceChildren();
  if ($('input:checked').value === 'table') table(results);
  else plots(results);
  const timing = $('#run-time');
  timing.hidden = !seed.value;
  if (seed.value) {
    const times = systems.slice(0,2).map((system,i) =>
      system+' '+(selected.reduce((sum,r) => sum + r.seconds[i],0)/selected.length).toFixed(2)+' s');
    timing.textContent = 'Mean time per selected run · '+times.join(' · ');
  }
}

function start() {
  rows = settings.map(([dataset,count,name,baseline,scores]) =>
    ({dataset,count,name,baseline,scores}));
  runs = settings.flatMap(([dataset,count,name,baseline,means,records]) =>
    Object.entries(records).map(([seed,values]) =>
      ({dataset,count,name,baseline,seed,scores:values.slice(0,3),seconds:values.slice(3)})));
  for (const id of unique(runs.map(row => row.seed))) seed.add(new Option(id,id));
  for (const [select,key] of [[dataset,'dataset'],[count,'count'],[method,'name']]) {
    for (const option of unique(rows.map(row => row[key]))) select.add(new Option(option,option));
  }
  document.querySelectorAll('select,input').forEach(control => control.onchange = render);
  groupBy.onchange = () => {
    sort = -1;
    fields[groupBy.value].value = '';
    render();
  };
  for (const [key,field] of Object.entries(fields)) field.onchange = () => {
    if (key === groupBy.value && key !== 'name') groupBy.value = 'name';
    if (!method.value) groupBy.value = 'name';
    render();
  };
  $('#reset').onclick = () => {
    for (const field of [dataset,count,method,seed]) field.value = '';
    groupBy.value = 'name';
    sort = -1;
    $('input[value="table"]').checked = true;
    render();
  };
  $('#reset').onclick();
}
start();
