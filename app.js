// ─── GLOBALS ───────────────────────────────────────────────
let currentTMStep = 0;
let tmSteps = [];
let currentPDAStep = 0;
let pdaSteps = [];

// ─── PRESETS ───────────────────────────────────────────────
function loadPreset(p) {
  const presets = {
    regex_abb: { regex: '(a|b)*abb', str: 'aabb', type: 'regular' },
    regex_ab:  { regex: 'a*b*',      str: 'aaabbb', type: 'regular' },
    cfg_anbn:  { regex: 'aⁿbⁿ',      str: 'aaabbb', type: 'cfg' },
    turing_palindrome: { regex: 'palindrome', str: 'abba', type: 'turing' }
  };
  const d = presets[p];
  document.getElementById('regexInput').value = d.regex;
  document.getElementById('stringInput').value = d.str;
  document.getElementById('langType').value = d.type;
  analyze();
}

// ─── MAIN ANALYZE ──────────────────────────────────────────
function analyze() {
  const regex = document.getElementById('regexInput').value.trim();
  const str   = document.getElementById('stringInput').value.trim();
  const type  = document.getElementById('langType').value;

  if (type === 'regular') {
    switchTab('regular');
    renderRegular(regex, str);
  } else if (type === 'cfg') {
    switchTab('cfg');
    renderCFG(regex, str);
  } else {
    switchTab('turing');
    renderTuring(regex, str);
  }
}

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tab));
}

// ─── REGULAR LANGUAGE (NFA/DFA) ────────────────────────────
function renderRegular(regex, str) {
  const accepted = simulateRegex(regex, str);
  const nfaStates = buildNFAStates(regex);
  const dfaTable  = buildDFATable(regex);
  const simTrace  = traceDFA(regex, str);

  const badge = `<span class="result-badge ${accepted ? 'accept' : 'reject'}">${accepted ? '✓ Accepted' : '✗ Rejected'}</span>`;

  document.getElementById('regular-content').innerHTML = `
    <div class="status-bar">
      ${badge}
      <div class="info-chip">Regex: <span>${escHtml(regex)}</span></div>
      <div class="info-chip">Input: <span>"${escHtml(str)}"</span></div>
    </div>

    <div class="grid2">
      <div class="card">
        <div class="card-title">NFA States</div>
        ${renderNFADiagram(nfaStates, regex)}
      </div>
      <div class="card">
        <div class="card-title">DFA Transition Table</div>
        ${renderDFATable(dfaTable)}
      </div>
    </div>

    <div class="card">
      <div class="card-title">Step-by-step DFA simulation</div>
      ${renderSimTrace(simTrace, str)}
    </div>
  `;
}

function simulateRegex(regex, str) {
  try {
    const r = regexToJS(regex);
    return new RegExp('^' + r + '$').test(str);
  } catch(e) { return false; }
}

function regexToJS(r) {
  return r
    .replace(/ε/g, '')
    .replace(/\u207F/g, 'n')
    .replace(/\u00B2/g, '2')
    .replace(/\u00B3/g, '3');
}

function buildNFAStates(regex) {
  const states = [];
  const tokens = tokenizeRegex(regex);
  states.push({ id: 'q0', label: 'q0', start: true, accept: false });
  tokens.forEach((t, i) => {
    const qid = 'q' + (i + 1);
    states.push({ id: qid, label: qid, start: false, accept: i === tokens.length - 1 });
  });
  if (states.length < 2) states.push({ id: 'q1', label: 'q1', start: false, accept: true });
  states[states.length - 1].accept = true;
  return states;
}

function tokenizeRegex(r) {
  const tokens = [];
  for (let i = 0; i < r.length; i++) {
    const c = r[i];
    if (c !== '(' && c !== ')' && c !== '*' && c !== '+' && c !== '?' && c !== '|') {
      tokens.push(c);
    }
  }
  return [...new Set(tokens)].slice(0, 6);
}

function buildDFATable(regex) {
  const pattern = regex.replace(/[^a-z0-9|*+?()]/gi, '');
  const alphabetSet = new Set();
  for (const c of pattern) {
    if (/[a-z0-9]/.test(c)) alphabetSet.add(c);
  }
  const alphabet = [...alphabetSet].slice(0, 4);
  if (alphabet.length === 0) alphabet.push('a', 'b');

  if (regex.includes('abb') || regex.includes('(a|b)*abb')) {
    return {
      alphabet: ['a', 'b'],
      states: ['q0', 'q1', 'q2', 'q3'],
      start: 'q0',
      accept: ['q3'],
      transitions: {
        q0: { a: 'q1', b: 'q0' },
        q1: { a: 'q1', b: 'q2' },
        q2: { a: 'q1', b: 'q3' },
        q3: { a: 'q1', b: 'q0' }
      }
    };
  }
  if (regex.includes('a*b*')) {
    return {
      alphabet: ['a', 'b'],
      states: ['q0', 'q1', 'q2'],
      start: 'q0',
      accept: ['q0', 'q1', 'q2'],
      transitions: {
        q0: { a: 'q0', b: 'q1' },
        q1: { a: 'q2', b: 'q1' },
        q2: { a: 'q2', b: 'q2' }
      }
    };
  }
  return {
    alphabet,
    states: ['q0', 'q1', 'q2'],
    start: 'q0',
    accept: ['q2'],
    transitions: {
      q0: Object.fromEntries(alphabet.map((c, i) => [c, i === 0 ? 'q1' : 'q0'])),
      q1: Object.fromEntries(alphabet.map((c, i) => [c, i === 1 ? 'q2' : 'q1'])),
      q2: Object.fromEntries(alphabet.map((c) => [c, 'q2']))
    }
  };
}

function traceDFA(regex, str) {
  const dfa = buildDFATable(regex);
  const trace = [];
  let state = dfa.start;
  trace.push({ step: 0, state, read: '—', stack: 'start' });
  for (let i = 0; i < str.length; i++) {
    const sym = str[i];
    const next = dfa.transitions[state]?.[sym] ?? 'dead';
    trace.push({ step: i + 1, state: next, read: sym, prev: state });
    state = next;
    if (state === 'dead') break;
  }
  return { trace, final: state, dfa };
}

function renderNFADiagram(states, regex) {
  const n = Math.min(states.length, 5);
  const W = 420, H = 120;
  const cx = (i) => 50 + i * (W - 80) / Math.max(n - 1, 1);
  const cy = H / 2;
  const R = 22;

  let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-height:130px">`;
  svg += `<defs><marker id="arr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0,8 3,0 6" fill="#7c6af7"/></marker></defs>`;

  for (let i = 0; i < n - 1; i++) {
    const x1 = cx(i) + R, y1 = cy, x2 = cx(i + 1) - R, y2 = cy;
    svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c6af7" stroke-width="1.5" marker-end="url(#arr)" opacity="0.7"/>`;
  }

  svg += `<line x1="${cx(0) - 36}" y1="${cy}" x2="${cx(0) - R - 1}" y2="${cy}" stroke="#4fd1c5" stroke-width="1.5" marker-end="url(#arr)" opacity="0.7"/>`;

  for (let i = 0; i < n; i++) {
    const s = states[i];
    const x = cx(i);
    const isAccept = s.accept;
    svg += `<circle cx="${x}" cy="${cy}" r="${R}" fill="${isAccept ? 'rgba(62,207,142,0.15)' : 'rgba(30,30,38,0.9)'}" stroke="${isAccept ? '#3ecf8e' : '#7c6af7'}" stroke-width="${isAccept ? 2 : 1.5}"/>`;
    if (isAccept) {
      svg += `<circle cx="${x}" cy="${cy}" r="${R - 4}" fill="none" stroke="#3ecf8e" stroke-width="1" opacity="0.5"/>`;
    }
    svg += `<text x="${x}" y="${cy + 5}" text-anchor="middle" fill="${isAccept ? '#3ecf8e' : '#e8e8f0'}" font-size="11" font-family="JetBrains Mono,monospace" font-weight="500">${s.label}</text>`;
  }

  svg += `</svg>`;
  return svg;
}

function renderDFATable(dfa) {
  let html = `<div style="overflow-x:auto"><table>`;
  html += `<tr><th>State</th>${dfa.alphabet.map(c => `<th>${c}</th>`).join('')}</tr>`;
  for (const s of dfa.states) {
    const isAccept = dfa.accept.includes(s);
    const isStart  = s === dfa.start;
    html += `<tr class="${isAccept ? 'accept-state' : ''}">`;
    html += `<td>${isStart ? '→' : ''}${isAccept ? '*' : ''}${s}</td>`;
    for (const c of dfa.alphabet) {
      html += `<td>${dfa.transitions[s]?.[c] ?? '—'}</td>`;
    }
    html += `</tr>`;
  }
  html += `</table></div>`;
  return html;
}

function renderSimTrace(sim, str) {
  let html = `<div class="step-list">`;
  html += `<div class="step-item done">Initial: state = <strong>${sim.dfa.start}</strong></div>`;
  for (let i = 0; i < sim.trace.length; i++) {
    const t = sim.trace[i];
    if (i === 0) continue;
    const cls = i === sim.trace.length - 1 ? (sim.dfa.accept.includes(sim.final) ? 'done' : 'fail') : 'active';
    html += `<div class="step-item ${cls}">Read '${t.read}': ${t.prev} → ${t.state}</div>`;
  }
  const accepted = sim.dfa.accept.includes(sim.final) && sim.final !== 'dead';
  html += `<div class="step-item ${accepted ? 'done' : 'fail'}">Final state: ${sim.final} → ${accepted ? 'ACCEPT' : 'REJECT'}</div>`;
  html += `</div>`;
  return html;
}

// ─── CONTEXT-FREE / PDA ───────────────────────────────────
function renderCFG(regex, str) {
  const isAnBn = regex.toLowerCase().includes('ⁿ') || regex.toLowerCase().includes('anbn') || /^a+b+$/.test(str);
  const cfg = isAnBn ? buildAnBnCFG(str) : buildGenericCFG(regex, str);
  pdaSteps = cfg.steps;
  currentPDAStep = 0;

  document.getElementById('cfg-content').innerHTML = `
    <div class="status-bar">
      <span class="result-badge ${cfg.accepted ? 'accept' : 'reject'}">${cfg.accepted ? '✓ Accepted' : '✗ Rejected'}</span>
      <div class="info-chip">Grammar: <span>${cfg.grammar}</span></div>
      <div class="info-chip">String: <span>"${escHtml(str)}"</span></div>
    </div>

    <div class="grid2">
      <div class="card">
        <div class="card-title">CFG Production Rules</div>
        <div class="deriv-tree">${cfg.rules.map(r => `<div><span class="deriv-nonterminal">${r.lhs}</span> <span class="deriv-arrow">→</span> ${renderRHS(r.rhs)}</div>`).join('')}</div>
        <div style="margin-top:1rem">
          <div class="card-title">Derivation</div>
          <div class="deriv-tree">${cfg.derivation.map((d, i) => `<div class="${i === 0 ? '' : 'deriv-step'}">${i > 0 ? '<span class="deriv-arrow">⟹</span> ' : ''}${renderDerivStep(d)}</div>`).join('')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">PDA Stack Simulation</div>
        <div style="display:flex;align-items:flex-start;gap:1rem">
          <div>
            <div style="font-size:0.72rem;color:var(--text2);font-family:var(--mono);margin-bottom:6px;text-align:center">STACK</div>
            <div class="stack-container" id="pda-stack">
              ${renderStack(cfg.steps[0]?.stack ?? ['Z₀'])}
            </div>
          </div>
          <div style="flex:1">
            <div class="tm-controls">
              <button class="btn-sm" onclick="pdaPrev()">◀ Prev</button>
              <button class="btn-sm" onclick="pdaNext()">Next ▶</button>
              <button class="btn-sm" onclick="pdaReset()">Reset</button>
            </div>
            <div class="step-list" id="pda-steps">
              ${renderPDASteps(cfg.steps, currentPDAStep)}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderRHS(rhs) {
  return rhs.split('').map(c => {
    if (/[A-Z]/.test(c)) return `<span class="deriv-nonterminal">${c}</span>`;
    if (c === 'ε') return `<span style="color:var(--text2)">ε</span>`;
    return `<span class="deriv-terminal">${c}</span>`;
  }).join('');
}

function renderDerivStep(d) {
  return d.split('').map(c => {
    if (/[A-Z]/.test(c)) return `<span class="deriv-nonterminal">${c}</span>`;
    return `<span class="deriv-terminal">${c}</span>`;
  }).join('');
}

function buildAnBnCFG(str) {
  const n = Math.floor(str.length / 2);
  const as = 'a'.repeat(n), bs = 'b'.repeat(n);
  const accepted = str === as + bs;

  const steps = [];
  const stack = ['Z₀'];
  steps.push({ label: 'Start', stack: [...stack], read: '', action: 'Init stack with Z₀' });

  for (let i = 0; i < n; i++) {
    stack.push('A');
    steps.push({ label: `Read 'a'`, stack: [...stack], read: 'a', action: `Push A (count a's)` });
  }
  for (let i = 0; i < n; i++) {
    stack.pop();
    steps.push({ label: `Read 'b'`, stack: [...stack], read: 'b', action: `Pop A (match b)` });
  }
  stack.pop();
  steps.push({ label: accepted ? 'Accept' : 'Reject', stack: [], read: '', action: accepted ? 'Stack empty → ACCEPT' : 'Mismatch → REJECT' });

  return {
    accepted,
    grammar: 'S → aSb | ε',
    rules: [
      { lhs: 'S', rhs: 'aSb' },
      { lhs: 'S', rhs: 'ε' }
    ],
    derivation: buildAnBnDerivation(n),
    steps
  };
}

function buildAnBnDerivation(n) {
  const steps = ['S'];
  for (let i = 0; i < n; i++) {
    const prev = steps[steps.length - 1];
    const next = prev.replace('S', i < n - 1 ? 'aSb' : 'ε');
    steps.push(next.replace('ε', ''));
  }
  return steps;
}

function buildGenericCFG(regex, str) {
  const accepted = simulateRegex(regex, str);
  const steps = [
    { label: 'Start', stack: ['Z₀', 'S'], read: '', action: 'Push start symbol S' },
    { label: 'Expand S', stack: ['Z₀', ...str.split('').reverse()], read: '', action: 'Expand S → ' + str },
    ...str.split('').map((c, i) => ({
      label: `Read '${c}'`,
      stack: ['Z₀', ...str.slice(i + 1).split('').reverse()],
      read: c,
      action: `Match terminal '${c}'`
    })),
    { label: accepted ? 'Accept' : 'Reject', stack: [], read: '', action: accepted ? 'Stack empty → ACCEPT' : 'Mismatch → REJECT' }
  ];

  return {
    accepted,
    grammar: 'S → ' + str,
    rules: [{ lhs: 'S', rhs: str }],
    derivation: ['S', str],
    steps
  };
}

function renderStack(stack) {
  if (!stack || stack.length === 0) {
    return `<div class="stack-item bottom" style="width:80px">empty</div>`;
  }
  return [...stack].reverse().map((item, i) => `<div class="stack-item ${i === 0 ? 'new' : ''}">${item}</div>`).join('');
}

function renderPDASteps(steps, current) {
  return steps.map((s, i) => {
    const cls = i < current ? 'done' : i === current ? 'active' : '';
    return `<div class="step-item ${cls}">${s.label}: ${s.action}</div>`;
  }).join('');
}

function pdaNext() {
  if (currentPDAStep < pdaSteps.length - 1) {
    currentPDAStep++;
    updatePDA();
  }
}

function pdaPrev() {
  if (currentPDAStep > 0) {
    currentPDAStep--;
    updatePDA();
  }
}

function pdaReset() {
  currentPDAStep = 0;
  updatePDA();
}

function updatePDA() {
  document.getElementById('pda-stack').innerHTML = renderStack(pdaSteps[currentPDAStep]?.stack ?? []);
  document.getElementById('pda-steps').innerHTML = renderPDASteps(pdaSteps, currentPDAStep);
}

// ─── TURING MACHINE ────────────────────────────────────────
function renderTuring(pattern, str) {
  const tm = buildTM(pattern, str);
  tmSteps = tm.steps;
  currentTMStep = 0;

  document.getElementById('turing-content').innerHTML = `
    <div class="status-bar">
      <span class="result-badge ${tm.accepted ? 'accept' : 'reject'}">${tm.accepted ? '✓ Accepted' : '✗ Rejected'}</span>
      <div class="info-chip">Pattern: <span>${escHtml(pattern)}</span></div>
      <div class="info-chip">Steps: <span>${tm.steps.length}</span></div>
    </div>

    <div class="card">
      <div class="card-title">Tape</div>
      <div class="tape-wrapper" id="tm-tape-wrapper">
        ${renderTape(tm.steps[0])}
      </div>
      <div class="head-arrow" id="tm-head-label">▲ head at position ${tm.steps[0]?.head ?? 0}</div>
    </div>

    <div class="card">
      <div class="card-title">Execution</div>
      <div class="tm-controls">
        <button class="btn-sm" onclick="tmPrev()">◀ Prev</button>
        <button class="btn-sm" onclick="tmNext()">Next ▶</button>
        <button class="btn-sm" onclick="tmReset()">Reset</button>
        <button class="btn-sm" onclick="tmPlay()">▶ Play</button>
      </div>
      <div style="max-height:240px;overflow-y:auto" id="tm-steps">
        ${renderTMSteps(tm.steps, 0)}
      </div>
    </div>

    <div class="card">
      <div class="card-title">TM Transition Function (δ)</div>
      ${renderTMTable(tm.delta)}
    </div>
  `;
}

function buildTM(pattern, str) {
  const isPalindrome = pattern.toLowerCase().includes('palindrome') ||
                       (str === str.split('').reverse().join(''));
  if (isPalindrome) return buildPalindromeTM(str);
  return buildGenericTM(pattern, str);
}

function buildPalindromeTM(str) {
  const tape0 = ['⊢', ...str.split(''), '⊣'];
  const steps = [];
  let tape = [...tape0];
  let head = 1;

  steps.push({ tape: [...tape], head, state: 'q0', action: 'Start: scan right end' });

  let left = 1, right = str.length;
  let accepted = true;

  while (left <= right) {
    const lc = tape[left], rc = tape[right];
    steps.push({ tape: [...tape], head: left, state: 'q_cmp', action: `Compare tape[${left}]='${lc}' and tape[${right}]='${rc}'` });
    if (lc !== rc) { accepted = false; break; }
    tape[left] = 'X'; tape[right] = 'X';
    steps.push({ tape: [...tape], head: right, state: 'q_mark', action: `Mark both as X` });
    left++; right--;
  }
  const state = accepted ? 'q_accept' : 'q_reject';
  steps.push({ tape: [...tape], head: left, state, action: accepted ? 'All matched → ACCEPT' : 'Mismatch → REJECT' });

  return {
    accepted,
    steps,
    delta: [
      { state: 'q0', read: 'a/b', write: 'X', move: 'R', next: 'q_scan' },
      { state: 'q_scan', read: 'a/b', write: '-', move: 'R', next: 'q_scan' },
      { state: 'q_scan', read: 'X/⊣', write: '-', move: 'L', next: 'q_cmp' },
      { state: 'q_cmp', read: 'match', write: 'X', move: 'L', next: 'q0' },
      { state: 'q_cmp', read: 'no-match', write: '-', move: '-', next: 'q_reject' },
      { state: 'q0', read: 'X/⊣', write: '-', move: '-', next: 'q_accept' }
    ]
  };
}

function buildGenericTM(pattern, str) {
  const tape0 = ['⊢', ...str.split(''), '⊣'];
  const steps = [];
  let tape = [...tape0];
  let accepted = simulateRegex(pattern, str);

  steps.push({ tape: [...tape], head: 1, state: 'q0', action: 'Initialize tape' });
  for (let i = 0; i < str.length; i++) {
    steps.push({ tape: [...tape], head: i + 1, state: 'q' + i, action: `Read '${str[i]}', move right` });
  }
  const finalState = accepted ? 'q_accept' : 'q_reject';
  steps.push({ tape: [...tape], head: str.length + 1, state: finalState, action: accepted ? 'Input exhausted → ACCEPT' : 'Pattern mismatch → REJECT' });

  return {
    accepted,
    steps,
    delta: [
      { state: 'q0', read: str[0] || 'a', write: str[0] || 'a', move: 'R', next: 'q1' },
      { state: 'q1', read: str[1] || 'b', write: str[1] || 'b', move: 'R', next: 'q2' },
      { state: 'q2', read: '⊣', write: '⊣', move: '-', next: accepted ? 'q_accept' : 'q_reject' }
    ]
  };
}

function renderTape(step) {
  if (!step) return '';
  const { tape, head } = step;
  let html = `<div class="tape">`;
  tape.forEach((cell, i) => {
    let cls = '';
    if (i === head) cls = 'head';
    else if (cell === 'X') cls = 'written';
    html += `<div class="tape-cell ${cls}">${cell === '' ? '□' : cell}</div>`;
  });
  html += `</div>`;
  return html;
}

function renderTMSteps(steps, current) {
  return steps.map((s, i) => `
    <div class="tm-step ${i === current ? 'active' : ''}">
      <span class="step-num">${i}</span>
      <span style="color:var(--accent3)">${s.state}</span>
      <span style="flex:1">${s.action}</span>
    </div>
  `).join('');
}

function renderTMTable(delta) {
  return `<div style="overflow-x:auto"><table>
    <tr><th>State</th><th>Read</th><th>Write</th><th>Move</th><th>Next State</th></tr>
    ${delta.map(r => `<tr>
      <td>${r.state}</td>
      <td style="color:var(--accent2)">${r.read}</td>
      <td style="color:var(--accent3)">${r.write}</td>
      <td>${r.move}</td>
      <td style="color:var(--accent)">${r.next}</td>
    </tr>`).join('')}
  </table></div>`;
}

function tmNext() {
  if (currentTMStep < tmSteps.length - 1) {
    currentTMStep++;
    updateTM();
  }
}

function tmPrev() {
  if (currentTMStep > 0) {
    currentTMStep--;
    updateTM();
  }
}

function tmReset() {
  currentTMStep = 0;
  updateTM();
}

let tmTimer = null;
function tmPlay() {
  if (tmTimer) { clearInterval(tmTimer); tmTimer = null; return; }
  tmTimer = setInterval(() => {
    if (currentTMStep >= tmSteps.length - 1) { clearInterval(tmTimer); tmTimer = null; return; }
    currentTMStep++;
    updateTM();
  }, 700);
}

function updateTM() {
  const s = tmSteps[currentTMStep];
  document.getElementById('tm-tape-wrapper').innerHTML = renderTape(s);
  document.getElementById('tm-head-label').textContent = `▲ head at position ${s.head}`;
  document.getElementById('tm-steps').innerHTML = renderTMSteps(tmSteps, currentTMStep);
  const el = document.querySelector('#tm-steps .tm-step.active');
  if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// Auto-run on load
analyze();
