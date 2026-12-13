(() => {
  const data = window.REPORT_DATA || {};
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const number = value => Number(value || 0).toLocaleString();
  const percent = (value, total) => total ? `${(value / total * 100).toFixed(1)}%` : '0.0%';
  const duration = value => value >= 60000 ? `${(value / 60000).toFixed(1)} min` : value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value || 0)} ms`;
  const color = { passed: '#20d99a', failed: '#ff5268', broken: '#ffb321', skipped: '#39c5d9', unknown: '#8896ae' };
  const statusMarkup = (status, label = status) => `<span class="k6-status ${esc(status)}"><i class="status-dot" style="--tone:${color[status] || color.unknown}"></i>${esc(label)}</span>`;
  const total = data.total || 0;
  const passed = data.statuses?.passed || 0;
  const categories = data.categories || [];
  let selectedCategory = '';
  let activitySuite = '';
  let activityComponent = '';
  let behaviorRows = data.behaviors || [];
  let activityLimit = 1000;

  $('#build').textContent = data.build || 'Local run';
  $('#generated').textContent = data.generatedAt ? `Generated ${new Date(data.generatedAt).toLocaleString()}` : '';
  $('#metrics').innerHTML = [
    ['Total tests', data.total, 'All tracked results', '#448cff', '▣'],
    ['Passed', data.statuses?.passed, 'Successful checks', '#20d99a', '✓'],
    ['Failed', data.statuses?.failed, 'Assertion failures', '#ff5268', '×'],
    ['Skipped', data.statuses?.skipped, 'Pending or skipped', '#ffb321', '!'],
    ['Broken / unknown', (data.statuses?.broken || 0) + (data.statuses?.unknown || 0), 'Automation or environment errors', '#9868ff', '◷'],
  ].map(([label, value, note, tone, icon]) => `<article class="metric" style="--tone:${tone}"><div class="metric-label"><span class="metric-icon">${icon}</span>${label}</div><div class="metric-value">${number(value)}</div><div class="metric-note">${note}</div></article>`).join('');

  const regression = data.regression || {};
  $('#regression-baseline').textContent = regression.hasBaseline ? `Compared with ${regression.previousBuild || 'previous saved run'}` : 'Local baseline';
  const passDelta = regression.passRateDelta;
  const p95Before = regression.previousPerformanceP95Ms;
  const p95Now = regression.performanceP95Ms;
  const p95Delta = p95Before > 0 && p95Now > 0 ? (p95Now - p95Before) / p95Before * 100 : null;
  const regressions = regression.performanceChanges || [];
  const findings = [
    ...(regression.newFailures || []).map(item => ({ tone: 'red', label: `New ${item.status}`, title: item.name, note: 'Previously passed' })),
    ...regressions.map(item => ({ tone: item.overBudget ? 'red' : 'amber', label: `p95 +${item.deltaPercent.toFixed(0)}%`, title: item.name, note: `${duration(item.beforeMs)} → ${duration(item.afterMs)}${item.overBudget ? ' · over budget' : ''}` })),
  ];
  const regressionStatus = !regression.hasBaseline ? 'baseline' : findings.some(item => item.tone === 'red') ? 'attention' : findings.length || (passDelta !== null && passDelta <= -2) ? 'watch' : 'healthy';
  $('#regression-health').className = `regression-health ${regressionStatus}`;
  $('#regression-health').textContent = !regression.hasBaseline ? 'Baseline starts now' : regressionStatus === 'attention' ? 'Regression detected' : regressionStatus === 'watch' ? 'Review changes' : 'No regressions detected';
  const metricCard = (title, value, note, tone = '') => `<article class="regression-metric ${tone}"><small>${title}</small><b>${value}</b><span>${note}</span></article>`;
  const passValue = passDelta === null || passDelta === undefined ? '—' : `${passDelta > 0 ? '+' : ''}${passDelta.toFixed(1)} pp`;
  const p95Value = p95Delta === null ? (p95Now ? duration(p95Now) : '—') : `${p95Delta > 0 ? '+' : ''}${p95Delta.toFixed(0)}%`;
  const cards = `${metricCard('New failing tests', number(regression.newFailures?.length || 0), regression.hasBaseline ? 'Passed in the previous run' : 'Awaiting the next comparison', regression.newFailures?.length ? 'risk' : '')}${metricCard('Recovered tests', number(regression.recovered?.length || 0), 'Failed cases now passing', 'good')}${metricCard('Pass-rate change', passValue, passDelta === null || passDelta === undefined ? 'Current run pass rate' : `${percent(passed, total)} current`, passDelta < -2 ? 'risk' : 'good')}${metricCard('Overall k6 p95', p95Value, p95Delta === null ? 'No previous k6 baseline' : `${duration(p95Before)} previous · ${duration(p95Now)} current`, p95Delta >= 20 ? 'risk' : 'good')}`;
  const findingList = findings.length ? `<div class="regression-findings"><h3>Actionable changes</h3>${findings.slice(0, 8).map(item => `<div class="regression-finding ${item.tone}"><i></i><span><b>${esc(item.label)}</b><strong>${esc(item.title)}</strong><small>${esc(item.note)}</small></span></div>`).join('')}</div>` : `<div class="regression-empty">${regression.hasBaseline ? 'No new failures or material p95 slowdowns versus the saved baseline.' : 'This is the first saved run. A local baseline is being recorded; the next run will show new failures, recoveries and meaningful k6 slowdowns here.'}</div>`;
  $('#regression-content').innerHTML = `<div class="regression-metrics">${cards}</div>${findingList}<p class="regression-footnote">Performance flags require at least a 20% and 50 ms p95 increase to reduce local-run noise. Results stay in an ignored, local history file.</p>`;

  const passRate = percent(passed, total);
  $('#pass-rate').textContent = `${passRate} passed`;
  $('#distribution').innerHTML = `<div class="donut" style="--passed:${total ? passed / total * 100 : 0}%"><div class="donut-center"><b>${passRate}</b><small>Passed</small></div></div><div class="legend">${['passed', 'failed', 'broken', 'skipped', 'unknown'].map(status => `<div class="legend-row"><i class="status-dot" style="--tone:${color[status]}"></i><span>${status[0].toUpperCase() + status.slice(1)}</span><b>${number(data.statuses?.[status])} <em>${percent(data.statuses?.[status] || 0, total)}</em></b></div>`).join('')}</div>`;

  const suites = data.suites || [];
  $('#suite-count').textContent = `${suites.length} suites · ${number(total)} tests`;
  $('#suite-list').innerHTML = suites.map((item, index) => `<button class="suite-row" data-suite="${esc(item.name)}"><span class="suite-icon">${['▰', '▧', '▦', '▣'][index % 4]}</span><span class="suite-name">${esc(item.name)}</span><b class="count-badge">${number(item.total)}</b><span class="suite-status">${statusMarkup('passed', `${number(item.passed)} passed`)}${statusMarkup('failed', `${number(item.failed + item.broken)} failed`)}</span></button>`).join('') || '<div class="empty">No test results in this run.</div>';
  $('#suite-list').querySelectorAll('[data-suite]').forEach(button => button.addEventListener('click', () => {
    activitySuite = activitySuite === button.dataset.suite ? '' : button.dataset.suite;
    activityComponent = '';
    renderActivity();
    $('#timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));

  $('#category-count').textContent = `${categories.length} root causes`;
  $('#category-summary').innerHTML = categories.map(item => `<a class="category" href="#categories" data-root-cause="${esc(item.id)}" title="${esc(item.note)}"><span class="category-icon" style="background:${esc(item.color)}">${esc(item.icon)}</span><span class="category-name">${esc(item.name)}<small>${esc(item.note)}</small></span><b class="category-count">${number(item.count)}</b></a>`).join('');
  const triageCases = data.triageCases || [];
  const triageTotal = triageCases.length;
  $('#category-total').innerHTML = `<b>${number(triageTotal)}</b> failed, broken or skipped cases across the existing ${categories.length} root-cause categories.`;
  $('#triage-count').textContent = `${number(triageTotal)} cases · ${categories.length} categories`;
  $('#category-filter').innerHTML = '<option value="">All categories</option>' + categories.map(item => `<option value="${esc(item.id)}">${esc(item.name)} · ${number(item.count)}</option>`).join('');
  $('#triage-categories').innerHTML = `<button class="triage-chip" data-category="" style="--tone:#93a7c2" aria-pressed="true">All categories <b>${number(triageTotal)}</b></button>` + categories.map(item => `<button class="triage-chip" data-category="${esc(item.id)}" style="--tone:${esc(item.color)}" aria-pressed="false"><span>${esc(item.icon)}</span>${esc(item.name)} <b>${number(item.count)}</b></button>`).join('');

  function triageMatches() {
    const query = ($('#search').value || '').trim().toLowerCase();
    return triageCases.filter(item => (!selectedCategory || item.category === selectedCategory)
      && (!query || `${item.name} ${item.suite} ${item.message} ${categories.find(cat => cat.id === item.category)?.name || ''}`.toLowerCase().includes(query)));
  }
  function renderTriage() {
    const rows = triageMatches();
    $('#triage-count').textContent = `${number(rows.length)} shown · ${number(triageTotal)} cases · ${categories.length} categories`;
    $('#category-filter').value = selectedCategory;
    $('#triage-categories').querySelectorAll('[data-category]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory)));
    $('#triage-rows').innerHTML = rows.map(item => `<tr data-triage-id="${esc(item.id)}"><td>${statusMarkup(item.status, item.statusText || item.status)}</td><td><button class="k6-open triage-open">${esc(item.name)}</button></td><td>${esc(item.suite)}</td><td>${esc(categories.find(cat => cat.id === item.category)?.name || 'Unclassified')}</td></tr>`).join('');
    $('#triage-empty').classList.toggle('hidden', rows.length > 0);
    $('#triage-rows').closest('.table-scroll').classList.toggle('hidden', rows.length === 0);
    $('#triage-rows').querySelectorAll('[data-triage-id]').forEach(row => row.addEventListener('click', () => showTriageCase(rows.find(item => item.id === row.dataset.triageId))));
  }
  function showTriageCase(item) {
    if (!item) return;
    const rootCause = categories.find(cat => cat.id === item.category)?.name || 'Unclassified';
    const flatten = (steps, depth = 0) => (steps || []).flatMap(step => [`<div class="triage-step" style="margin-left:${Math.min(depth * 14, 42)}px">${esc(step.name)} <small>${esc(step.status || '')}</small></div>`, ...flatten(step.steps, depth + 1)]).join('');
    const attachments = (item.attachments || []).map(file => `<a class="triage-attachment" href="/reports/allure/data/attachments/${encodeURIComponent(file.source)}" target="_blank" rel="noreferrer">${esc(file.name)}</a>`).join('');
    $('#triage-detail-title').textContent = item.name;
    $('#triage-detail-content').innerHTML = `<p>${statusMarkup(item.status, item.statusText || item.status)} · ${esc(item.suite)} · ${esc(rootCause)}</p>${item.steps?.length ? `<h3>Recorded steps</h3>${flatten(item.steps)}` : ''}${item.message ? `<h3>Error details</h3><pre>${esc(item.message)}</pre>` : '<p>No error details were recorded for this case.</p>'}${attachments ? `<h3>Attachments</h3>${attachments}` : ''}`;
    $('#triage-detail').classList.remove('hidden');
    $('#triage-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('#category-filter').addEventListener('change', event => { selectedCategory = event.target.value; renderTriage(); });
  $('#triage-categories').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (button) { selectedCategory = button.dataset.category; renderTriage(); }
  });
  $('#category-summary').addEventListener('click', event => {
    const link = event.target.closest('[data-root-cause]');
    if (link) { selectedCategory = link.dataset.rootCause; renderTriage(); }
  });
  $('#close-triage-detail').addEventListener('click', () => $('#triage-detail').classList.add('hidden'));
  renderTriage();

  const maxComponent = Math.max(1, ...(data.components || []).map(item => item.total));
  $('#components').innerHTML = (data.components || []).slice(0, 14).map(item => `<button type="button" class="module component-button" data-component="${esc(item.name)}" title="Filter activity by ${esc(item.name)}"><span class="module-name">${esc(item.name)}</span><span class="bar"><i style="width:${item.total / maxComponent * 100}%"></i></span><b class="module-count">${number(item.total)}</b></button>`).join('') || '<div class="empty">Component labels appear after the Allure run is generated.</div>';
  $('#components').querySelectorAll('[data-component]').forEach(button => button.addEventListener('click', () => {
    activityComponent = activityComponent === button.dataset.component ? '' : button.dataset.component;
    activitySuite = '';
    renderActivity();
    $('#timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));

  const history = (data.history || []).slice(-12);
  $('#trend-caption').textContent = history.length ? `${history.length} saved builds` : 'History starts after the next saved run';
  if (history.length > 1) {
    const width = 600, height = 110, pad = 18, max = Math.max(1, ...history.map(item => item.total || 0));
    const x = index => pad + index * (width - pad * 2) / (history.length - 1);
    const y = value => height - pad - value / max * (height - pad * 2);
    const path = key => history.map((item, index) => `${index ? 'L' : 'M'}${x(index)},${y(item[key] || 0)}`).join(' ');
    $('#trend').innerHTML = `<svg class="trend" viewBox="0 0 ${width} ${height}" role="img" aria-label="Pass and failure trend across ${history.length} builds"><line class="gridline" x1="${pad}" x2="${width - pad}" y1="${height - pad}" y2="${height - pad}"/><line class="gridline" x1="${pad}" x2="${width - pad}" y1="${pad}" y2="${pad}"/><path class="passline" d="${path('passed')}"/><path class="failline" d="${path('failed')}"/>${history.map((item, index) => `<circle cx="${x(index)}" cy="${y(item.passed || 0)}" r="3"><title>${esc(item.buildOrder)} · ${number(item.passed)} passed</title></circle>`).join('')}<text x="${pad}" y="${height - 2}">Earlier builds</text><text x="${width - pad}" y="${height - 2}" text-anchor="end">Current</text></svg>`;
  } else $('#trend').innerHTML = '<div class="trend-empty">Run another report to build a pass-rate trend.</div>';

  const performance = data.performance;
  const slowest = (performance?.cases || []).filter(item => item.p95Ms > 0).sort((a, b) => b.p95Ms - a.p95Ms).slice(0, 6);
  const maxBudgetRatio = Math.max(1, ...slowest.map(item => item.p95Ms / Math.max(1, item.latencyBudgetMs || item.p95Ms)));
  const budgetBars = slowest.length ? `<div class="budget-chart"><div class="budget-title">Slowest workloads · p95 vs latency budget</div>${slowest.map(item => { const budget = item.latencyBudgetMs || item.p95Ms; const ratio = item.p95Ms / Math.max(1, budget); return `<div class="budget-row" title="${esc(item.name)} · p95 ${duration(item.p95Ms)} / budget ${duration(budget)}"><span>${esc(item.name)}</span><i><b class="${ratio > 1 ? 'over' : ''}" style="width:${Math.min(100, ratio / maxBudgetRatio * 100)}%"></b></i><strong>${duration(item.p95Ms)}</strong></div>`; }).join('')}<div class="budget-legend"><i></i>Within budget <i class="over"></i>Over budget</div></div>` : '';
  $('#performance-body').innerHTML = performance ? `<div class="perf-stats"><div class="perf-stat"><small>Workloads</small><b>${number(performance.total)}</b></div><div class="perf-stat"><small>Passed</small><b style="color:var(--green)">${number(performance.passed)}</b></div><div class="perf-stat"><small>p95 response</small><b>${duration(performance.p95Ms)}</b></div><div class="perf-stat"><small>Requests / sec</small><b>${Number(performance.requestsPerSecond || 0).toFixed(1)}</b></div><div class="perf-stat"><small>Average</small><b>${duration(performance.avgMs)}</b></div><div class="perf-stat"><small>Requests</small><b>${number(performance.requests)}</b></div></div><div class="stack">${performance.passed ? `<i style="width:${performance.passed / Math.max(1, performance.total) * 100}%;background:var(--green)"></i>` : ''}${performance.failed ? `<i style="width:${performance.failed / Math.max(1, performance.total) * 100}%;background:var(--red)"></i>` : ''}</div>${budgetBars}<div class="perf-run-note">${performance.generatedAt ? `Latest local run · ${new Date(performance.generatedAt).toLocaleString()}` : 'Latest local k6 run'}</div>` : '<div class="perf-empty">No k6 run is attached yet. Run <code>npm run test:k6</code> after functional Allure generation.</div>';
  $('#perf-run-date').textContent = performance?.generatedAt ? new Date(performance.generatedAt).toLocaleString() : 'No k6 run';
  const perfCases = performance?.cases || [];
  function renderPerformance() {
    const query = ($('#perf-search').value || '').trim().toLowerCase();
    const status = $('#perf-status').value;
    const rows = perfCases.filter(item => (!status || item.status === status) && (!query || `${item.id} ${item.name} ${item.suite} ${item.path}`.toLowerCase().includes(query)));
    $('#perf-result-count').textContent = `${number(rows.length)} of ${number(perfCases.length)} workloads`;
    $('#perf-rows').innerHTML = rows.map(item => `<tr data-k6-id="${esc(item.id)}"><td><button type="button" class="k6-open">${esc(item.id)} · ${esc(item.name)}</button></td><td>${esc(item.suite)}</td><td><code>${esc(item.path)}${esc(item.query || '')}</code></td><td>${statusMarkup(item.status, item.status)}</td><td class="mono">${duration(item.avgMs)}</td><td class="mono">${duration(item.p95Ms)}</td><td class="mono">${number(item.samples)}/${number(item.repetitions)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No performance workloads match this search.</td></tr>';
    $('#perf-rows').querySelectorAll('[data-k6-id]').forEach(row => row.addEventListener('click', () => showPerformanceCase(rows.find(item => item.id === row.dataset.k6Id))));
  }
  function showPerformanceCase(item) {
    if (!item) return;
    const failures = item.failedChecks || [];
    $('#perf-detail-title').textContent = `${item.id} · ${item.name}`;
    $('#perf-detail-content').innerHTML = `<p>${statusMarkup(item.status)} · ${esc(item.suite)} · ${esc(item.path)}${esc(item.query || '')}</p><p>${esc(item.description)}</p><div class="perf-stats"><div class="perf-stat"><small>Average</small><b>${duration(item.avgMs)}</b></div><div class="perf-stat"><small>P95</small><b>${duration(item.p95Ms)}</b></div><div class="perf-stat"><small>Min / max</small><b>${duration(item.minMs)} / ${duration(item.maxMs)}</b></div><div class="perf-stat"><small>Latency budget</small><b>${duration(item.latencyBudgetMs)}</b></div></div><h3>Assertions</h3>${['expected HTTP 200', 'expected response content type', 'response under case latency budget', 'response body present'].map(name => `<div class="triage-step">${failures.some(check => check.name === name) ? '✕' : '✓'} ${esc(name)}</div>`).join('')}${failures.length ? `<h3>Failed checks</h3><pre>${esc(failures.map(check => check.name).join('\n'))}</pre>` : ''}`;
    $('#perf-detail').classList.remove('hidden');
    $('#perf-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('#perf-search').addEventListener('input', renderPerformance);
  $('#perf-status').addEventListener('change', renderPerformance);
  $('#close-perf-detail').addEventListener('click', () => $('#perf-detail').classList.add('hidden'));
  renderPerformance();

  let behaviorMode = 'features';
  const renderBehaviors = () => {
    const rows = behaviorRows.slice(0, 14);
    const max = Math.max(1, ...rows.map(item => item.total));
    $('#behavior-list').innerHTML = rows.map(item => `<button type="button" class="module component-button" data-component="${esc(item.name)}"><span class="module-name">${esc(item.name)}</span><span class="bar"><i style="width:${item.total / max * 100}%"></i></span><b class="module-count">${number(item.total)}</b></button>`).join('') || '<div class="empty">No behavior labels available.</div>';
    $('#behavior-list').querySelectorAll('[data-component]').forEach(button => button.addEventListener('click', () => {
      activityComponent = button.dataset.component; activitySuite = ''; renderActivity(); $('#timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  };
  $('#behavior-tabs').querySelectorAll('[data-mode]').forEach(tab => tab.addEventListener('click', () => {
    behaviorMode = tab.dataset.mode;
    behaviorRows = behaviorMode === 'features' ? (data.behaviors || []) : (data.components || []);
    $('#behavior-tabs').querySelectorAll('[data-mode]').forEach(item => item.classList.toggle('active', item === tab));
    renderBehaviors();
  }));
  renderBehaviors();

  const packages = data.packages || [];
  $('#package-list').innerHTML = packages.map(item => `<tr><td title="${esc(item.name)}">${esc(item.name)}</td><td class="mono">${number(item.total)}</td><td>${percent(item.passed, item.total)}</td></tr>`).join('') || '<tr><td colspan="3">No package labels</td></tr>';
  const timeline = data.timeline || [];
  function renderActivity() {
    const query = ($('#activity-search').value || '').trim().toLowerCase();
    const status = $('#activity-status').value;
    const rows = timeline.filter(item => (!activitySuite || item.suite === activitySuite)
      && (!activityComponent || item.component === activityComponent)
      && (!status || item.status === status)
      && (!query || `${item.name} ${item.suite} ${item.component} ${item.message}`.toLowerCase().includes(query)));
    $('#activity-heading').textContent = activitySuite || activityComponent ? `Test activity · ${activitySuite || activityComponent}` : 'Latest test activity';
    $('#activity-count').textContent = `${number(rows.length)} tests`;
    $('#clear-timeline').disabled = !activitySuite && !activityComponent && !query && !status;
    $('#timeline-list').innerHTML = rows.slice(0, activityLimit).map(item => `<tr><td>${statusMarkup(item.status)}</td><td title="${esc(item.name)}">${esc(item.name)}</td><td>${esc(item.component)}</td><td class="mono">${duration(item.duration)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No test activity matches these filters.</td></tr>';
  }
  $('#activity-search').addEventListener('input', renderActivity);
  $('#activity-status').addEventListener('change', renderActivity);
  $('#clear-timeline').addEventListener('click', () => { activitySuite = ''; activityComponent = ''; $('#activity-status').value = ''; $('#activity-search').value = ''; renderActivity(); });
  renderActivity();

  const retryCount = data.retries || 0;
  const unstable = (data.statuses?.failed || 0) + (data.statuses?.broken || 0);
  $('#retry-body').innerHTML = `<div class="perf-stats"><div class="perf-stat"><small>Retry signals</small><b>${number(retryCount)}</b></div><div class="perf-stat"><small>Failed / broken</small><b style="color:${unstable ? 'var(--red)' : 'var(--green)'}">${number(unstable)}</b></div><div class="perf-stat"><small>Skipped</small><b style="color:var(--amber)">${number(data.statuses?.skipped)}</b></div><div class="perf-stat"><small>Pass rate</small><b>${passRate}</b></div></div><p class="metric-note">Case attempts and attachments are also available in <a class="card-link" href="/reports/allure/index.html">native Allure test details</a>.</p>`;
  const images = (data.attachments || []).filter(item => item.type?.includes('image') || /\.(png|jpe?g|webp)$/i.test(item.source)).slice(0, 8);
  $('#evidence-list').innerHTML = images.length ? images.map(item => `<a class="evidence" href="/reports/allure/data/attachments/${encodeURIComponent(item.source)}" target="_blank" rel="noreferrer"><img src="/reports/allure/data/attachments/${encodeURIComponent(item.source)}" alt="${esc(item.name)} for ${esc(item.test)}" loading="lazy"><em class="${esc(item.status)}">${esc(item.status)}</em><span title="${esc(item.test)}">${esc(item.test)}</span></a>`).join('') : '<div class="empty">This run has no screenshot attachments yet.</div>';

  $('#search').addEventListener('input', () => {
    const query = $('#search').value.trim().toLowerCase();
    document.querySelectorAll('.suite-row, #components .module, #behavior-list .module, #package-list tr, #category-summary .category, #evidence-list .evidence').forEach(item => item.classList.toggle('hidden', Boolean(query) && !item.textContent.toLowerCase().includes(query)));
    renderTriage();
    renderActivity();
    renderPerformance();
  });
  const download = (name, type, content) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('#download-json').addEventListener('click', () => download('productflow-allure-overview.json', 'application/json', JSON.stringify(data, null, 2)));
  $('#download-csv').addEventListener('click', () => {
    const fields = ['Suite', 'Total', 'Passed', 'Failed', 'Broken', 'Skipped', 'Unknown'];
    const rows = [fields, ...suites.map(item => [item.name, item.total, item.passed, item.failed, item.broken, item.skipped, item.unknown])];
    download('productflow-allure-suites.csv', 'text/csv', rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n'));
  });

  const sectionName = new Map([...document.querySelectorAll('.nav [data-section]')].map(link => [link.dataset.section, link.textContent.trim()]));
  const updateSection = () => {
    const section = location.hash.slice(1) || 'top';
    document.querySelectorAll('.nav [data-section]').forEach(link => link.classList.toggle('active', link.dataset.section === section));
    $('#crumb-label').textContent = sectionName.get(section) || (section === 'top' ? 'Overview' : 'Report details');
  };
  window.addEventListener('hashchange', updateSection);
  document.querySelectorAll('.nav [data-section]').forEach(link => link.addEventListener('click', () => {
    document.querySelectorAll('.nav [data-section]').forEach(item => item.classList.toggle('active', item === link));
    $('#crumb-label').textContent = sectionName.get(link.dataset.section) || 'Overview';
  }));
  updateSection();
})();
