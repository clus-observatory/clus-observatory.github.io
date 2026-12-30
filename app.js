const $ = selector => document.querySelector(selector);
const columns = ['Task','Dataset','Method','Labeled examples','Metric','Score','Protocol'];
const search = $('input[type=search]');
const metric = $('select');
const alertBox = $('[role=alert]');
let published = [], rows = [], sortIndex = -1, direction = 1;

function parseCSV(text) {
  // Support quoted commas and doubled quotes. Each observation occupies one line.
  const lines = text.trim().split(/\r?\n/);
  const records = lines.map((line, i) => {
    const fields = [];
    const token = /(?:"((?:[^"]|"")*)"|([^",]*))(?:,|$)/y;
    do {
      const match = token.exec(line);
      if (!match) throw Error('Invalid CSV quoting on line ' + (i+1));
      fields.push((match[2] ?? match[1].replaceAll('""','"')).trim());
      if (!match[0].endsWith(',')) break;
    } while (true);
    if (fields.length !== columns.length || fields.includes(''))
      throw Error('Expected seven filled fields on line ' + (i+1));
    return fields;
  });
  const header = records.shift();
  if (header.some((value,i) => value !== columns[i]))
    throw Error('Use the column headings and order in results.csv.');
  records.forEach((row,i) => {
    if (!/^\d+$/.test(row[3]) || !Number.isSafeInteger(+row[3]))
      throw Error('Invalid labeled example count on line ' + (i+2));
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(row[5]) || !Number.isFinite(+row[5]))
      throw Error('Invalid score on line ' + (i+2));
  });
  return records;
}

function render() {
  const query = search.value.toLowerCase().trim();
  const matches = rows.filter(row => (!metric.value || row[4] === metric.value)
    && [row[1],row[2]].some(value => value.toLowerCase().includes(query)));
  const i = sortIndex;
  if (i >= 0) matches.sort((a,b) => direction * ([3,5].includes(i)
    ? a[i]-b[i] : a[i].localeCompare(b[i])));
  $('output').textContent = matches.length + ' of ' + rows.length + ' results';
  const head = $('thead');
  head.replaceChildren();
  const header = head.insertRow();
  columns.forEach((label,index) => {
    const th = document.createElement('th');
    const button = document.createElement('button');
    if (index === i) th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
    button.textContent = label + (index !== i ? ' ↕' : direction === 1 ? ' ↑' : ' ↓');
    button.onclick = () => {
      direction = index === sortIndex ? -direction : 1;
      sortIndex = index;
      render();
      $('thead').rows[0].cells[index].firstChild.focus();
    };
    th.append(button);
    header.append(th);
  });
  const body = $('tbody');
  body.replaceChildren();
  for (const row of matches) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
}
function show(data, filename) {
  rows = data;
  search.value = '';
  sortIndex = -1;
  metric.replaceChildren(new Option('All metrics',''));
  for (const name of new Set(rows.map(row => row[4]))) metric.add(new Option(name,name));
  $('#notice').hidden = !filename;
  $('#notice span').textContent = 'Local preview · ' + (filename || '') + ' · Only visible to you';
  $('#empty').hidden = !!rows.length;
  $('#data').hidden = !rows.length;
  render();
}
search.oninput = metric.onchange = render;
$('#preview').onclick = () => $('#file').click();
$('#clear').onclick = () => {
  alertBox.hidden = true;
  show(published);
};
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const data = parseCSV(await file.text());
    if (!data.length) throw Error('Add at least one result below the header to preview.');
    alertBox.hidden = true;
    show(data,file.name);
  } catch (error) {
    alertBox.textContent = error.message;
    alertBox.hidden = false;
  }
};
async function loadResults() {
  $('#preview').disabled = true;
  try {
    const response = await fetch('results.csv',{cache:'no-cache'});
    if (!response.ok) throw Error('Could not load results.csv.');
    published = parseCSV(await response.text());
    if (published.length) $('#download span').textContent = 'Download CSV';
    show(published);
  } catch (error) {
    $('#empty h3').textContent = 'Results unavailable';
    $('#empty p').textContent = location.protocol === 'file:' ? 'Use a local web server to load results.csv.' : error.message;
  } finally {
    $('#preview').disabled = false;
  }
}
loadResults();
