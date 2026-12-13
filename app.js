import {
  createIcons,
  LayoutDashboard,
  Library,
  Moon,
  Sun,
  UserRound,
  ChevronDown,
  History,
  CircleHelp,
  Sparkles,
  Upload,
  TextAlignStart,
  FolderOpen,
  FileText,
  FileChartColumn,
  Clipboard,
  BriefcaseBusiness,
  ShieldCheck,
  ScanLine,
  X,
  Printer,
  PencilLine,
  Check,
  Search,
  Target,
  Trash2,
  Download,
  BookOpen,
  ListChecks,
  ChartNoAxesCombined,
  MessageCircleQuestionMark,
  Copy,
  Plus,
  Bookmark,
  FilePenLine,
  Lightbulb,
  Layers,
} from 'lucide'
import { analyze, evidence } from './engine.js'
import { extract, wordDocument } from './documents.js'
const icons = {
  LayoutDashboard,
  Library,
  Moon,
  Sun,
  UserRound,
  ChevronDown,
  History,
  CircleHelp,
  Sparkles,
  Upload,
  TextAlignStart,
  FolderOpen,
  FileText,
  FileChartColumn,
  Clipboard,
  BriefcaseBusiness,
  ShieldCheck,
  ScanLine,
  X,
  Printer,
  PencilLine,
  Check,
  Search,
  Target,
  Trash2,
  Download,
  BookOpen,
  ListChecks,
  ChartNoAxesCombined,
  MessageCircleQuestionMark,
  Copy,
  Plus,
  Bookmark,
  FilePenLine,
  Lightbulb,
  Layers,
}
const paint = () => createIcons({ icons, attrs: { 'aria-hidden': 'true' } })
const icon = (n) => `<i data-lucide="${n}"></i>`
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)]
const dialog = document.querySelector('dialog'),
  cv = $('cv'),
  jd = $('jd'),
  role = $('role'),
  company = $('company'),
  drop = $('drop')
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const key = 'rolelens-v2'
let current,
  filename = '',
  records = [],
  account = null,
  cloud = false,
  view = 'new',
  busy = false,
  reading = false,
  timeout
const pref = (k, v) => {
  try {
    if (v !== undefined) localStorage.setItem(k, v)
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const auto = () => pref('rl-auto') !== 'no'
const local = () =>
  JSON.parse(localStorage.getItem(key) || 'null') ||
  JSON.parse(localStorage.getItem('rolelens-v1') || '[]').map((r, i) => ({
    ...r,
    type: 'report',
    id: 'legacy-' + i,
  }))
const modal = (title, html) => {
  $('content').innerHTML = '<h2 id="modal-title">' + esc(title) + '</h2>' + html
  paint()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
const items = (t) => records.filter((x) => x.type === t),
  reports = () => items('report')
function notify(msg) {
  clearTimeout(timeout)
  $('notice').textContent = msg
  timeout = setTimeout(() => ($('notice').textContent = ''), 3500)
}
$('close').onclick = () => dialog.close()
function syncLabel() {
  $('mode').textContent = auto()
    ? cloud
      ? 'Saved to your account'
      : 'Saved in this browser'
    : 'Auto-save off'
  $('profile').title = account?.email || 'Account and storage'
}
function readLocal() {
  try {
    records = local()
    if (!Array.isArray(records)) throw Error()
  } catch {
    records = []
    modal(
      'Storage unavailable',
      '<p>Check your browser settings before saving. You can still analyze and export a resume.</p>',
    )
  }
}
readLocal()
syncLabel()
async function connect() {
  try {
    const res = await fetch('/api/workspace')
    if (!res.ok) return
    const a = await res.json()
    if (!Array.isArray(a.data)) return
    account = a
    if (pref('rl-sync') === 'yes' && !busy && !current) {
      cloud = true
      records = a.data
      syncLabel()
      refresh()
    }
  } catch {}
}
async function persist(next) {
  if (busy) return false
  busy = true
  try {
    if (cloud) {
      const res = await fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: account.version, data: next }),
      })
      if (res.status === 409)
        throw Error('Another tab changed the workspace. Reload before saving.')
      if (!res.ok)
        throw Error(
          'Sync failed. Check your connection or remove older records.',
        )
      account.version = (await res.json()).version
      account.data = next
    } else {
      if (JSON.stringify(local()) !== JSON.stringify(records))
        throw Error('Browser storage changed. Reload before saving.')
      localStorage.setItem(key, JSON.stringify(next))
    }
    records = next
    return true
  } catch (e) {
    modal('Changes not saved', '<p>' + esc(e.message) + '</p>')
    return false
  } finally {
    busy = false
  }
}
$('profile').onclick = $('storage').onclick = () => {
  modal(
    'Account & storage',
    `<p>${account ? esc(account.email || 'Signed in with ChatGPT') : 'Browser workspace'}</p>
 <label class="tick"><input type="checkbox" id="autosave" ${auto() ? 'checked' : ''}>Save analyses automatically</label>
 <p>Analysis runs on this device. Saved items include your resume text and job description. Anyone using this browser profile can see browser records.</p>
 <p>Switching storage clears the current draft. Saved browser and account items stay separate.</p>
 ${account ? '<button id="switch" class="primary">' + (cloud ? 'Use browser storage' : 'Use account storage') + '</button><p><a href="/signout-with-chatgpt" target="_top">Sign out</a></p>' : '<button id="retry" class="outline">Check account connection</button>'}`,
  )
  $('autosave').onchange = (e) => {
    pref('rl-auto', e.target.checked ? 'yes' : 'no')
    syncLabel()
  }
  if (account)
    $('switch').onclick = () => {
      if (busy || reading) return
      cloud = !cloud
      pref('rl-sync', cloud ? 'yes' : 'no')
      if (cloud) records = account.data
      else readLocal()
      syncLabel()
      dialog.close()
      clear()
      current = null
      dashboard()
    }
  else
    $('retry').onclick = async () => {
      await connect()
      $('profile').click()
      if (!account) $('retry').textContent = 'Account storage unavailable'
    }
}
document.body.classList.toggle('dark', pref('rl-dark') === 'yes')
$('theme').onclick = () =>
  pref('rl-dark', document.body.classList.toggle('dark') ? 'yes' : 'no')
function page(id, nav) {
  view = nav
  for (const k of ['workspace', 'editor', 'report']) $(k).hidden = k !== id
  for (const k of ['dashboard', 'new', 'history', 'library']) {
    $(k).classList.toggle('active', k === nav)
    if (k === nav) $(k).setAttribute('aria-current', 'page')
    else $(k).removeAttribute('aria-current')
  }
  $('notice').textContent = ''
  window.scrollTo(0, 0)
}
function editor() {
  page('editor', 'new')
}
$('home').onclick = $('new').onclick = $('back').onclick = editor
function switchMode(paste) {
  $('cvbox').hidden = !paste
  drop.hidden = paste
  drop.querySelector('strong').textContent = cv.value
    ? 'Drop a replacement resume'
    : 'Drop your resume here'
  drop.querySelector('span').textContent = cv.value
    ? 'In use · ' + (filename || 'Pasted text')
    : 'PDF, DOCX or TXT · Up to 5 MB'
  for (const k of ['upload', 'paste']) {
    const on = paste === (k === 'paste')
    $(k).classList.toggle('on', on)
    $(k).setAttribute('aria-pressed', String(on))
  }
  update()
}
function update() {
  $('filename').textContent = filename || 'Resume text'
  $('words').textContent = (cv.value.match(/\S+/g)?.length || 0) + ' words'
  $('count').textContent = jd.value.length.toLocaleString() + ' characters'
  $('error').textContent = ''
}
$('upload').onclick = () => switchMode(false)
$('paste').onclick = () => {
  switchMode(true)
  cv.focus()
}
cv.oninput = () => {
  if (!cv.value.trim()) filename = ''
  update()
}
jd.oninput = update
$('clipboard').onclick = async () => {
  try {
    const text = await navigator.clipboard.readText()
    if (text.length > 50000) throw Error('long')
    if (!text.trim()) throw Error()
    jd.value = text
    update()
  } catch (e) {
    $('error').textContent =
      e.message === 'long'
        ? 'Job descriptions can be up to 50,000 characters.'
        : 'Paste into the job description field using your keyboard or device menu.'
  }
  jd.focus()
}
const demo = {
  title: 'Frontend Engineer',
  company: 'Orbit Studio',
  filename: 'Example resume',
  cv: 'Sam Chen · sam@example.org · github.com/example\n\nSUMMARY\nFrontend developer building accessible tools for small teams.\n\nEXPERIENCE\nBuilt React dashboards with JavaScript, HTML and CSS for 800 users.\nReduced page load time by 32% through image optimization.\nCollaborated with design using Figma and Git.\n\nPROJECTS\nCreated reusable components for a team calendar.\n\nEDUCATION\nBSc Computer Science',
  jd: 'Build accessible dashboards with React, TypeScript, HTML and CSS. Collaborate with design using Figma. Required skills include JavaScript, React, TypeScript, HTML, CSS, Figma, Git and testing. Preferred skills include Next.js and AWS.',
}
function loadInput(d) {
  role.value = d.title
  company.value = d.company || ''
  cv.value = d.cv
  jd.value = d.jd
  filename = d.filename || ''
  switchMode(!!d.cv)
}
function clear() {
  loadInput({ cv: '', jd: '', title: '' })
}
$('clear').onclick = clear
$('demo').onclick = () => loadInput(demo)
async function read(file) {
  if (!file || reading) return
  reading = true
  for (const k of ['drop', 'run', 'paste', 'upload', 'demo', 'clear', 'usecv'])
    $(k).disabled = true
  $('error').textContent = ''
  $('loading').hidden = false
  drop.hidden = true
  $('cvbox').hidden = true
  $('status').textContent = 'Reading ' + file.name
  $('progress').value = 5
  try {
    const text = (await extract(file, (v) => ($('progress').value = v))).trim()
    if (text.length < 20 || text.length > 80000)
      throw Error(
        'Use 20–80,000 characters of selectable text. Scans need OCR.',
      )
    filename = file.name
    cv.value = text
    switchMode(true)
  } catch (e) {
    switchMode(!!cv.value)
    $('error').textContent = /^(Choose|Use )/.test(e.message)
      ? e.message
      : 'Could not read this file. Try pasting your resume text.'
  } finally {
    reading = false
    $('loading').hidden = true
    for (const k of [
      'drop',
      'run',
      'paste',
      'upload',
      'demo',
      'clear',
      'usecv',
    ])
      $(k).disabled = false
    $('file').value = ''
  }
}
drop.onclick = () => $('file').click()
$('file').onchange = (e) => read(e.target.files[0])
drop.ondragover = (e) => {
  e.preventDefault()
  drop.classList.add('over')
}
drop.ondragleave = () => drop.classList.remove('over')
drop.ondrop = (e) => {
  e.preventDefault()
  drop.ondragleave()
  return read(e.dataTransfer.files[0])
}
const make = (type, data) => ({
  id: crypto.randomUUID(),
  date: new Date().toLocaleDateString(),
  type,
  ...data,
})
const inputs = () => ({
  cv: cv.value,
  jd: jd.value,
  title: role.value.trim() || 'Untitled role',
  company: company.value.trim(),
  filename: filename || 'Pasted resume',
})
function docs(d) {
  return [
    make('resume', { title: d.filename, text: d.cv }),
    make('job', { title: d.title, company: d.company, text: d.jd }),
  ].map(
    (x) =>
      records.find(
        (r) =>
          r.type === x.type &&
          r.title === x.title &&
          r.text === x.text &&
          r.company === x.company,
      ) || x,
  )
}
async function save(r, d) {
  const [a, b] = docs(d)
  const next = { ...r, resumeId: a.id, jobId: b.id }
  if (
    await persist([
      next,
      ...[a, b].filter((x) => !records.includes(x)),
      ...records,
    ])
  ) {
    if (current?.r.id === r.id) {
      $('save').hidden = true
      notify('Saved to history')
    }
  }
}
async function analyzeInput(d, example = false) {
  if (busy || reading) return
  if (d.cv.trim().length < 20 || d.jd.trim().length < 20) {
    $('error').textContent =
      'Add at least 20 characters each for your resume and job description.'
    return
  }
  const { title, company, filename } = d
  const r = make('report', { ...analyze(d.cv, d.jd), title, company, filename })
  show(r, d, false, example)
  if (auto() && !example) await save(r, d)
}
$('sample').onclick = () => analyzeInput(demo, true)
$('run').onclick = () => analyzeInput(inputs())
$('save').onclick = () => save(current.r, current.d)
$('print').onclick = () => window.print()
function guide() {
  modal(
    'How scoring works',
    '<p>Skills contribute 40%, experience 20%, keywords 15%, education 10% and TF-IDF text similarity 15%. Weights for excluded criteria are redistributed.</p><p>Explicit requirements take priority. Core and preferred skills split the skills score 85/15 when both groups exist. Simple alternatives count as one requirement.</p><p>The ATS audit checks text structure, contact details, action verbs, outcomes and readability. It cannot evaluate visual layout or predict hiring decisions.</p>',
  )
}
$('help').onclick = guide
function meter(name, value, max, detail) {
  return `<div class="meter"><div class="bar"><strong>${esc(name)}</strong><b>${value === null ? 'Excluded' : Number(value.toFixed(1)) + ' / ' + max}</b></div><progress aria-label="${esc(name)}" max="${max}" value="${value || 0}"></progress><p>${esc(detail)}</p></div>`
}
function chips(xs = [], kind = '', interactive = false) {
  if (xs.length > 60) {
    const rest = xs.slice(60)
    return (
      chips(xs.slice(0, 60), kind, interactive) +
      '<details><summary>Show ' +
      rest.length +
      ' more</summary><p>' +
      rest.map(esc).join(' · ') +
      '</p></details>'
    )
  }
  return xs.length
    ? xs
        .map((t) =>
          interactive
            ? `<button class="pill ${kind}" data-key="${esc(t)}">${esc(t)}${icon('search')}</button>`
            : `<span class="pill ${kind}">${esc(t)}</span>`,
        )
        .join('')
    : '<p>None detected</p>'
}
const card = (ico, name, body, cls = '') =>
  `<article class="${cls}"><h2><span class="tile">${icon(ico)}</span>${esc(name)}</h2>${body}</article>`
const ring = (v, label, color) =>
  `<div class="metric"><div class="dial" style="--fill:${v}%;--tone:${color}"><b>${v}%</b></div><strong>${label}</strong></div>`
const questions = (r) => [
  'What makes you a good fit for ' +
    r.title +
    '? Pick two outcomes that relate directly to the role.',
  ...r.found
    .slice(0, 3)
    .map(
      (k) =>
        'Describe a problem you solved using ' +
        k +
        '. What did you try, and how did you measure the result?',
    ),
  ...[...r.gaps, ...r.preferred]
    .slice(0, 2)
    .map(
      (k) =>
        'How would you approach a task involving ' +
        k +
        '? Separate what you have already done from what you would learn.',
    ),
  'Tell me about a difficult trade-off you made with a teammate. What would you do differently?',
]
const diff = (x, y) => (x > y ? '+' : '') + (x - y)
function download(name, body, type) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([body], { type }))
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
function explain(k, d) {
  const quote = (text) => {
    const value = k
      .split(' or ')
      .map((t) => evidence(text, t))
      .find(Boolean)
    return value
      ? '<blockquote>' + esc(value) + '</blockquote>'
      : '<p>No matching phrase detected.</p>'
  }
  modal(
    k,
    '<h3>Job description</h3>' +
      quote(d.jd) +
      '<h3>Your resume</h3>' +
      quote(d.cv) +
      '<p>Check the context before adding a skill. A phrase match alone cannot verify proficiency.</p>',
  )
}
function show(r, d, saved = false, example = false) {
  current = { r, d }
  page('report', saved ? 'history' : 'new')
  $('save').hidden = saved || example
  const passed = ([, v, w]) => v === true || v === w
  const checks = r.checks || [],
    miss = checks.filter((c) => !passed(c))
  const todo = [
    ...r.gaps
      .slice(0, 3)
      .map(
        (k) =>
          'If you have used ' +
          k +
          ', name the project, your contribution and its impact.',
      ),
    ...miss.map((c) => c[3] || c[2]),
  ]
  const overview =
    card(
      'chart-no-axes-combined',
      'Match breakdown',
      r.parts
        ? r.parts
            .map(([n, w, v, detail]) =>
              meter(n, v === null ? null : v * w, w, detail),
            )
            .join('') +
            '<p class="fine">Excluded weights are redistributed. Text similarity measures word overlap using TF-IDF.</p>'
        : '<p>Earlier report using the original two-factor score.</p>',
    ) +
    '<div class="stack">' +
    card(
      'target',
      'Improve your match',
      `<ol class="todo">${(todo.length
        ? todo
        : ['Check every claim and tailor your opening summary to the role.']
      )
        .slice(0, 3)
        .map((t) => '<li>' + esc(t) + '</li>')
        .join(
          '',
        )}</ol><button class="outline" data-go="studio">${icon('file-pen-line')} Edit resume</button>`,
    ) +
    card(
      'check',
      'Strengths',
      '<p>' +
        (r.found.length
          ? 'Your resume mentions ' + esc(r.found.slice(0, 5).join(', ')) + '.'
          : 'No shared skills detected.') +
        '</p>' +
        chips(
          checks.filter(passed).map((c) => c[0]),
          'positive',
        ),
    ) +
    '</div>'
  const group = (name, x, style) =>
    `<h3>${name} · ${x?.length || 0}</h3>${chips(x, style, !!d)}`
  const skills =
    card(
      'layers',
      'Skill evidence',
      (d
        ? '<p>Choose any skill to see the matching lines in both documents.</p>'
        : '') +
        group('Matched', r.found, 'positive') +
        group('Core gaps', r.gaps, 'gap') +
        group('Preferred gaps', r.preferred || [], 'neutral') +
        (r.context?.length
          ? '<h3>Other mentions</h3><p>Outside the explicit requirements. These do not affect the skills score.</p>' +
            chips(r.context, '', !!d)
          : '') +
        '<details><summary>All resume skills</summary>' +
        chips(r.available || r.found, '', !!d) +
        '</details>',
    ) +
    card(
      'search',
      'Keyword coverage · ' + r.coverage + '%',
      `<p>Distinct terms shared with the job description. Use missing terms only where they accurately describe your work.</p>${group('Present', r.common || [], 'positive')}${group('Missing', r.absent || [], 'gap')}`,
    )
  const audit =
    card(
      'scan-line',
      'ATS audit · ' + r.ats + '%',
      checks
        .map(([n, v, w, detail]) =>
          typeof v === 'boolean'
            ? meter(n, v ? 20 : 0, 20, w)
            : meter(n, v, w, v === w ? 'Check passed' : detail),
        )
        .join(''),
      'audit',
    ) +
    card(
      'list-checks',
      'Review checklist',
      '<p>Check the source document before submitting. This audit reads extracted text and cannot predict a hiring decision.</p>' +
        [
          ...miss.map((c) => c[3] || c[2]),
          'Confirm that copy and paste preserves the reading order.',
          'Use consistent bullet styles and dates. Check your contact details and links.',
          'Read each claim aloud and verify every number.',
        ]
          .map(
            (x) =>
              '<label class="tick"><input type="checkbox">' +
              esc(x) +
              '</label>',
          )
          .join(''),
    )
  const bullets = r.edits?.length
    ? r.edits
    : [
        [
          'New achievement',
          '[Action] using ' +
            (r.found[0] || '[skill]') +
            ' to [task], resulting in [verified outcome].',
        ],
      ]
  const studio =
    card(
      'file-pen-line',
      'Resume editor',
      d
        ? `<p>Test edits against the same job. Your original stays intact.</p>
 <div id="rescore" role="status"></div><textarea id="draft" maxlength="80000" aria-label="Revised resume">${esc(d.cv)}</textarea>
 <div class="actions"><button class="primary" id="revision">Analyze revision</button><button class="outline" id="word">${icon('download')} DOCX</button><button id="txt">TXT</button></div>
 <p class="fine">Exports use a fresh single-column layout. Review the document before submitting.</p>`
        : '<p>This report has no linked source text. Reuse your documents from the library to start a new analysis.</p>',
    ) +
    card(
      'lightbulb',
      'Bullet editor',
      '<p>Replace prompts in brackets with facts you can verify.</p>' +
        bullets
          .map(
            ([a, b], i) =>
              `<div class="suggest"><p>${esc(a)}</p><textarea aria-label="Edit suggestion ${i + 1}">${esc(b)}</textarea><div class="actions"><button data-copy="${i}">${icon('copy')} Copy</button>${d ? '<button class="outline" data-apply="' + i + '">Use in resume</button>' : ''}</div></div>`,
          )
          .join(''),
    )
  const qs = questions(r)
  const practice = card(
    'message-circle-question-mark',
    'Interview practice',
    `<p>Based on your matches and gaps. Describe the situation, your task, the action you took and what changed.</p>${qs.map((q, i) => `<label class="qa">${esc(q)}<textarea aria-label="Answer ${i + 1}" placeholder="Draft your answer…"></textarea></label>`).join('')}<button class="outline" id="notes">${icon('download')} Export practice notes</button><p class="fine">Notes stay here until you leave the report. Export to keep a copy.</p>`,
  )
  const sections = [
    ['overview', 'Overview', overview],
    ['skills', 'Skills & keywords', skills],
    ['audit', 'ATS audit', audit],
    ['studio', 'Resume editor', studio],
    ['practice', 'Interview prep', practice],
  ]
  $('result').innerHTML = `<div class="summary">
 <div><span class="eyebrow">${example ? 'Sample report · ' : ''}${r.score >= 80 ? 'Strong match' : r.score >= 55 ? 'Partial match' : 'Limited match'}</span><h1>${esc(r.title)}</h1><p>${[r.company, r.filename, r.date].filter(Boolean).map(esc).join(' · ')}</p>
 <div class="facts"><button data-go="skills">${r.found.length} matched skills</button><button data-go="skills">${r.gaps.length} core gaps</button><button data-go="skills">${r.coverage}% keywords</button></div></div>
 <div class="rings">${ring(r.score, 'Job match', '#65b5ff')}${ring(r.ats, 'ATS readiness', '#4ce5c8')}</div></div>
 <div class="report-tabs" role="group" aria-label="Report sections">${sections.map(([id, label]) => `<button data-tab="${id}">${label}</button>`).join('')}</div>
 ${sections.map(([id, , html]) => `<div class="pane ${id === 'practice' ? '' : 'panels'}" id="pane-${id}">${html}</div>`).join('')}`
  function select(id) {
    for (const b of all('[data-tab]')) {
      const on = b.dataset.tab === id
      b.setAttribute('aria-pressed', String(on))
      $('pane-' + b.dataset.tab).hidden = !on
    }
  }
  for (const b of all('[data-tab],[data-go]'))
    b.onclick = () => select(b.dataset.tab || b.dataset.go)
  for (const b of all('[data-key]')) b.onclick = () => explain(b.dataset.key, d)
  select('overview')
  paint()
  $('notes').onclick = () =>
    download(
      'Interview practice.txt',
      qs.map((q, i) => q + '\n' + all('.qa textarea')[i].value).join('\n\n'),
      'text/plain',
    )
  for (const b of all('[data-copy]'))
    b.onclick = async () => {
      const box = b.closest('.suggest').querySelector('textarea')
      try {
        await navigator.clipboard.writeText(box.value)
        b.textContent = 'Copied'
      } catch {
        box.select()
        b.textContent = 'Selected for copying'
      }
    }
  if (!d) return
  let timer
  const draft = $('draft'),
    preview = $('rescore')
  function score() {
    if (draft.value.trim().length < 20) {
      preview.textContent = 'Enter at least 20 characters.'
      return
    }
    const x = analyze(draft.value, d.jd)
    preview.textContent = `Match ${x.score}% (${diff(x.score, r.score)})   ·   ATS ${x.ats}% (${diff(x.ats, r.ats)})   ·   ${x.gaps.length} core gaps`
  }
  draft.oninput = () => {
    clearTimeout(timer)
    timer = setTimeout(score, 340)
  }
  preview.textContent = `Original match ${r.score}%   ·   ATS ${r.ats}%   ·   ${r.gaps.length} core gaps`
  for (const b of all('[data-apply]'))
    b.onclick = () => {
      const [orig] = bullets[b.dataset.apply],
        s = b.closest('.suggest').querySelector('textarea').value.trim()
      if (!s || /\[.+?\]/.test(s)) {
        notify('Replace the bracketed prompts with verified facts first.')
        return
      }
      const next = draft.value.includes(orig)
        ? draft.value.replace(orig, () => s)
        : draft.value.trimEnd() + '\n' + s
      if (next.length > 80000) {
        notify('Keep the resume under 80,000 characters.')
        return
      }
      draft.value = next
      b.disabled = true
      b.textContent = 'Applied'
      score()
    }
  $('revision').onclick = () => {
    if (draft.value.trim().length < 20) {
      score()
      return
    }
    const x = {
      ...d,
      cv: draft.value,
      filename: d.filename.replace(/ · revision$/, '') + ' · revision',
    }
    loadInput(x)
    analyzeInput(x)
  }
  $('word').onclick = () =>
    download(
      'Resume.docx',
      wordDocument(draft.value),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )
  $('txt').onclick = () => download('Resume.txt', draft.value, 'text/plain')
}
const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed']
function openRecord(r) {
  dialog.close()
  if (r.type === 'report') {
    const source = records.find((x) => x.id === r.resumeId),
      job = records.find((x) => x.id === r.jobId)
    const data =
      source && job
        ? {
            cv: source.text,
            jd: job.text,
            title: r.title,
            company: r.company,
            filename: r.filename,
          }
        : null
    show(r, data, true)
    return
  }
  editor()
  if (r.type === 'resume') {
    cv.value = r.text
    filename = r.title
    switchMode(true)
  } else {
    role.value = r.title
    company.value = r.company || ''
    jd.value = r.text
    update()
  }
}
function list(root, rows) {
  root.replaceChildren()
  if (!rows.length) {
    root.innerHTML = '<p class="empty">No items here yet.</p>'
    return
  }
  for (const r of rows) {
    const row = document.createElement('div'),
      report = r.type === 'report'
    row.className = 'row'
    row.innerHTML = `<button class="record"><span>${esc(r.title)}<small>${[r.company, r.date, !report ? r.text?.trim().split(/\s+/).length + ' words' : r.filename].filter(Boolean).map(esc).join(' · ')}</small></span><b>${report ? r.score + '%' : 'Reuse'}</b></button>
 ${report ? '<select aria-label="Stage for ' + esc(r.title) + '">' + stages.map((s) => '<option ' + (s === (r.stage || 'Saved') ? 'selected' : '') + '>' + s + '</option>').join('') + '</select>' : ''}
 <button class="icon delete" aria-label="Delete ${esc(r.title)}" title="Delete">${icon('trash-2')}</button>`
    row.firstElementChild.onclick = () => openRecord(r)
    if (report)
      row.querySelector('select').onchange = async (e) => {
        const select = e.target
        const next = { ...r, stage: select.value }
        if (await persist(records.map((x) => (x.id === r.id ? next : x)))) {
          r.stage = next.stage
          notify('Application stage updated')
          if (view === 'history') historyPage()
          else dashboard()
        } else select.value = r.stage || 'Saved'
      }
    row.lastElementChild.onclick = async () => {
      const del = row.lastElementChild
      if (del.textContent !== 'Confirm') {
        del.textContent = 'Confirm'
        del.classList.remove('icon')
        del.setAttribute('aria-label', 'Confirm delete')
        return
      }
      if (await persist(records.filter((x) => x.id !== r.id))) {
        row.remove()
        if (!dialog.open) refresh()
        else if (!root.children.length)
          root.innerHTML = '<p>No items here yet.</p>'
      }
    }
    root.append(row)
  }
  paint()
}
function reuse(type) {
  const label = type === 'job' ? 'job description' : 'resume'
  modal('Choose a ' + label, '<div id="choices"></div>')
  list($('choices'), items(type))
  if (!items(type).length)
    $('choices').innerHTML =
      '<p>Save a ' +
      label +
      ' in Library or run an analysis with automatic saving enabled to reuse it here.</p>'
}
$('usecv').onclick = () => reuse('resume')
$('usejd').onclick = () => reuse('job')
function intro(title, desc, action = '') {
  return `<div class="intro"><div><h1>${title}</h1><p>${esc(desc)}</p></div>${action}</div>`
}
function dashboard() {
  page('workspace', 'dashboard')
  const a = reports(),
    avg = a.length
      ? Math.round(a.reduce((s, r) => s + r.score, 0) / a.length) + '%'
      : '—'
  const chart = a.slice(0, 8).reverse()
  const freq = new Map()
  for (const r of a)
    for (const skill of r.gaps) freq.set(skill, (freq.get(skill) || 0) + 1)
  const top = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 4)
  $('workspace').innerHTML =
    intro(
      'Dashboard',
      $('mode').textContent,
      '<button class="primary" id="start">' +
        icon('plus') +
        'New analysis</button>',
    ) +
    `<div class="stats">${[
      ['Analyses', a.length],
      ['Resumes', items('resume').length],
      ['Jobs', items('job').length],
      ['Average match', avg],
      ['Best match', a.length ? Math.max(...a.map((r) => r.score)) + '%' : '—'],
    ]
      .map(([k, v]) => '<article>' + k + '<strong>' + v + '</strong></article>')
      .join('')}</div>
 ${a.length ? '<div class="panels">' + card('chart-no-axes-combined', 'Recent match scores', '<div class="trend">' + chart.map((r, i) => `<button data-open="${i}" title="${esc(r.title)}" aria-label="${esc(r.title)} ${r.score}%"><b>${r.score}%</b><span style="height:${Math.max(3, r.score)}%"></span><small>${esc(r.title)}</small></button>`).join('') + '</div>') + card('target', 'Top core gaps', top.length ? top.map(([t, n]) => meter(t, n, a.length, 'reports')).join('') : '<p>No core gaps detected in saved reports.</p>') + '</div>' : ''}
 ${card('history', 'Recent reports', '<div id="recent"></div>')}`
  for (const b of all('[data-open]'))
    b.onclick = () => openRecord(chart[b.dataset.open])
  $('start').onclick = () => {
    clear()
    editor()
  }
  list($('recent'), a.slice(0, 5))
  if (!a.length)
    $('recent').innerHTML =
      '<p>Save your first analysis to see match trends, recurring gaps and recent reports.</p>'
  paint()
}
$('dashboard').onclick = dashboard
function library() {
  page('workspace', 'library')
  $('workspace').innerHTML =
    intro(
      'Library',
      'Reuse saved text or save the current analyzer inputs separately.',
    ) +
    '<div class="panels">' +
    ['resume', 'job']
      .map(
        (t) =>
          '<article><div class="bar"><h2>' +
          (t === 'resume' ? 'Resumes' : 'Jobs') +
          '</h2><button class="outline" id="add' +
          t +
          '">Save current</button></div><div id="' +
          t +
          '"></div></article>',
      )
      .join('') +
    '</div><p class="fine">Deleting a source removes its text from the library. Linked reports keep their scores but lose access to the editor and source evidence.</p>'
  for (const [i, t] of ['resume', 'job'].entries()) {
    list($(t), items(t))
    $('add' + t).onclick = async () => {
      const r = docs(inputs())[i]
      if (r.text.trim().length < 20) {
        editor()
        $('error').textContent =
          'Enter your ' + t + ' in the analyzer before saving.'
        return
      }
      if (records.includes(r)) {
        notify('Already saved in your library')
        return
      }
      if (await persist([r, ...records])) library()
    }
  }
}
$('library').onclick = library
function historyPage() {
  const filters = ['search', 'sort', 'stage'].map((k) =>
    view === 'history' ? $(k)?.value : null,
  )
  page('workspace', 'history')
  const a = reports()
  $('workspace').innerHTML =
    intro(
      'History',
      'Track applications, reopen reports and compare resume versions.',
      '<button id="compare" class="primary">' +
        icon('layers') +
        'Compare reports</button>',
    ) +
    `<article><div class="filters"><input id="search" aria-label="Search history" placeholder="Search roles, companies or files"><select id="stage" aria-label="Filter by stage"><option>All stages</option>${stages.map((s) => '<option>' + s + '</option>').join('')}</select><select id="sort" aria-label="Sort reports"><option>Newest first</option><option>Highest match</option><option>Highest ATS</option></select></div><div id="rows"></div></article>`
  ;['search', 'sort', 'stage'].forEach((k, i) => {
    if (filters[i]) $(k).value = filters[i]
  })
  function filter() {
    const filtered = a.filter(
      (r) =>
        (!$('stage').selectedIndex ||
          (r.stage || 'Saved') === $('stage').value) &&
        [r.title, r.filename, r.company]
          .join(' ')
          .toLowerCase()
          .includes($('search').value.toLowerCase()),
    )
    const k = ['', 'score', 'ats'][$('sort').selectedIndex]
    list($('rows'), k ? filtered.sort((a, b) => b[k] - a[k]) : filtered)
  }
  $('stage').onchange = $('sort').onchange = $('search').oninput = filter
  filter()
  paint()
  $('compare').onclick = () => {
    if (a.length < 2) {
      modal(
        'Compare reports',
        '<p>Save at least two analyses to compare reports.</p>',
      )
      return
    }
    const options = a
      .map(
        (r, i) =>
          '<option value="' +
          i +
          '">' +
          esc(r.title) +
          ' · ' +
          esc(r.filename) +
          ' · ' +
          r.score +
          '% · ' +
          esc(r.date) +
          '</option>',
      )
      .join('')
    modal(
      'Compare reports',
      '<label>Earlier report<select id="a">' +
        options +
        '</select></label><label>Later report<select id="b">' +
        options +
        '</select></label><div id="difference"></div>',
    )
    $('a').selectedIndex = 1
    function compare() {
      const x = a[$('a').value],
        y = a[$('b').value]
      $('difference').innerHTML =
        x === y
          ? '<p>Select two different reports.</p>'
          : [
              ['Job match', 'score'],
              ['ATS', 'ats'],
              ['Keywords', 'coverage'],
            ]
              .map(
                ([label, k]) =>
                  `<p class="bar">${label}<b>${x[k]}% vs ${y[k]}% (${diff(y[k], x[k])})</b></p>`,
              )
              .join('') +
            '<h3>New matches</h3>' +
            chips(
              y.found.filter((t) => !x.found.includes(t)),
              'positive',
            ) +
            '<h3>No longer matched</h3>' +
            chips(
              x.found.filter((t) => !y.found.includes(t)),
              'gap',
            ) +
            (x.jobId !== y.jobId
              ? '<p>Different job descriptions can change the scoring criteria.</p>'
              : '')
    }
    $('a').onchange = $('b').onchange = compare
    compare()
  }
}
$('history').onclick = historyPage
function refresh() {
  ;({ history: historyPage, library, dashboard })[view]?.()
}
switchMode(false)
editor()
paint()
connect()
