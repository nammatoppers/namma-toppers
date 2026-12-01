#!/usr/bin/env node
/**
 * Namma Toppers site builder.
 * Reads data/resources.js + data/updates.js and writes:
 *   index.html, class-1/ … class-10/index.html, data/search-index.json, and class URLs in sitemap.xml
 * Run: node scripts/build-site.mjs   (Netlify runs it on every deploy, see netlify.toml)
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://nammatoppers.in';
const YEAR = '2026–27';
const TODAY = new Date().toISOString().slice(0, 10);

// ---------- load data ----------
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data/resources.js', 'data/updates.js', 'data/unit-tests.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const R = ctx.window.NAMMA_TOPPERS_RESOURCES;
const UPDATES = ctx.window.NAMMA_TOPPERS_UPDATES || [];
const SOCIAL = ctx.window.NAMMA_TOPPERS_SOCIALS || {};
const UT = (ctx.window.NAMMA_TOPPERS_UNIT_TESTS || {}).bilingual || {};
const UT_ORDER = ['kannada', 'english', 'mathematics', 'evs'];

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ok = (u) => typeof u === 'string' && u.trim() !== '' && u.trim() !== '#';
const isLocal = (u) => u.trim().startsWith('/files/');
const href = (u) => (isLocal(u) ? '/view.html?file=' + encodeURIComponent(u.trim()) : u.trim());
const ext = (u) => (isLocal(u) ? '' : ' target="_blank" rel="noopener"');
const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const EXAMS = [
  { id: 'sa2', label: 'SA-2', long: 'Summative Assessment 2' },
  { id: 'fa4', label: 'FA-4', long: 'Formative Assessment 4' },
  { id: 'fa3', label: 'FA-3', long: 'Formative Assessment 3' },
  { id: 'sa1', label: 'SA-1', long: 'Summative Assessment 1' },
  { id: 'fa2', label: 'FA-2', long: 'Formative Assessment 2' },
  { id: 'fa1', label: 'FA-1', long: 'Formative Assessment 1' }
];
const MEDIA = [
  { key: 'bilingual', label: 'Bilingual', short: 'Bilingual', classes: [1, 5] },
  { key: 'kannadaMedium', label: 'Kannada medium', short: 'Kannada medium', classes: [1, 9] },
  { key: 'englishMedium', label: 'English medium', short: 'English medium', classes: [1, 9] }
];
const SUBJ_SHORT = { kannada: 'KAN', english: 'ENG', mathematics: 'MAT', evs: 'EVS', hindi: 'HIN', science: 'SCI', socialScience: 'SS' };
const SUBJ_NAME = { mathematics: 'Maths', socialScience: 'Social Science', evs: 'EVS' };
const subjName = (k, o) => SUBJ_NAME[k] || (o && o.name) || k;

const ICON = {
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 15 12 10 15 10 9"/></svg>',
  cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
};

function readH1(file) {
  const m = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(fs.readFileSync(file, 'utf8'));
  return m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
}
const listDirs = (p) => (fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);

// ---------- collect content per class ----------
const search = [];
const pdfs = new Set();

function examSubjects(subjects) {
  if (!subjects) return [];
  return Object.entries(subjects)
    .filter(([, o]) => o && typeof o === 'object' && (ok(o.questionPaper) || ok(o.answerKey) || ok(o.pdfUrl) || ok(o.oral)))
    .map(([k, o]) => {
      const qp = ok(o.questionPaper) ? o.questionPaper : ok(o.pdfUrl) ? o.pdfUrl : '';
      const ak = ok(o.answerKey) ? o.answerKey : '';
      const pkg = qp && (!ak || ak.trim() === qp.trim());
      [qp, ak, o.oral].filter(ok).forEach((u) => pdfs.add(u.trim()));
      return { key: k, name: subjName(k, o), qp, ak: pkg ? '' : ak, oral: ok(o.oral) ? o.oral : '', pkg };
    });
}

function unitTestsFor(c) {
  const d = UT[String(c)] || {};
  return UT_ORDER.filter((k) => d[k] && d[k].units.length).map((k) => ({
    key: k,
    name: subjName(k, d[k]),
    units: d[k].units.length,
    url: `/bilingual/class-${c}/unit-test-model-question-papers/${k}/`
  }));
}

function notesFor(c) {
  const base = path.join(ROOT, `kannada-medium/class-${c}/notes`);
  const groups = [];
  for (const s of listDirs(base)) {
    const items = listDirs(path.join(base, s))
      .filter((slug) => fs.existsSync(path.join(base, s, slug, 'index.html')))
      .map((slug) => ({ title: readH1(path.join(base, s, slug, 'index.html')), url: `/kannada-medium/class-${c}/notes/${s}/${slug}/`, slug }));
    const key = s === 'social-science' ? 'socialScience' : s;
    if (items.length) groups.push({ key, name: subjName(key, { name: s.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) }), items });
  }
  const order = ['kannada', 'english', 'hindi', 'mathematics', 'science', 'socialScience'];
  return groups.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

const CLASSES = [];
for (let c = 1; c <= 10; c++) {
  const tabs = [];
  if (c <= 9) {
    const mediaWith = MEDIA.filter((m) => c >= m.classes[0] && c <= m.classes[1])
      .map((m) => {
        const cls = R[m.key] && R[m.key].classes ? R[m.key].classes[String(c)] : null;
        const exams = EXAMS.map((e) => ({ ...e, subjects: examSubjects(cls && cls[e.id]) })).filter((e) => e.subjects.length);
        return { ...m, exams };
      })
      .filter((m) => m.exams.length);
    const multi = mediaWith.length > 1;
    for (const m of mediaWith) {
      for (const e of m.exams) {
        tabs.push({
          id: multi ? `${m.key === 'bilingual' ? 'bi' : m.key === 'kannadaMedium' ? 'km' : 'em'}-${e.id}` : e.id,
          label: e.label + (multi ? ` · ${m.short}` : ''),
          kind: 'exam', exam: e, medium: m
        });
      }
    }
    const ut = c <= 3 ? unitTestsFor(c) : [];
    if (ut.length) tabs.push({ id: 'unit-tests', label: 'Unit tests', kind: 'unit', items: ut });
    const notes = notesFor(c);
    if (notes.length) tabs.push({ id: 'notes', label: 'Notes', kind: 'notes', groups: notes });
    CLASSES.push({ c, tabs, media: mediaWith.map((m) => m.label) });
  } else {
    // Class 10 / SSLC
    for (const mk of ['kannadaMedium', 'englishMedium']) {
      const s = R.sslc && R.sslc[mk];
      for (const e of EXAMS) {
        const subs = examSubjects(s && s[e.id]);
        if (subs.length) tabs.push({ id: `${mk === 'kannadaMedium' ? 'km' : 'em'}-${e.id}`, label: `${e.label} · ${mk === 'kannadaMedium' ? 'Kannada' : 'English'} medium`, kind: 'exam', exam: { ...e, subjects: subs }, medium: { label: mk } });
      }
    }
    const E = R.sslcFirstLanguageEnglish;
    if (E && E.notes) {
      const groups = ['prose', 'poetry', 'supplementary'].filter((g) => E.notes[g] && E.notes[g].length).map((g) => ({
        key: g, name: g.charAt(0).toUpperCase() + g.slice(1), items: E.notes[g].map((n) => ({ title: n.title, url: n.url, slug: n.id }))
      }));
      if (groups.length) tabs.push({ id: 'english-notes', label: 'English notes', kind: 'notes', groups, heading: 'First Language English · chapter notes' });
    }
    if (E && E.midterm && E.midterm.length) {
      tabs.push({
        id: 'midterm', label: 'Midterm papers', kind: 'exam',
        exam: { id: 'midterm', label: 'Midterm', long: 'First Language English midterm model papers', subjects: E.midterm.map((m) => { [m.questionPaper, m.answerKey].filter(ok).forEach((u) => pdfs.add(u)); return { key: 'english', name: `English · ${m.setName}`, qp: m.questionPaper, ak: m.answerKey, oral: '', pkg: false }; }) },
        medium: { label: 'SSLC' }
      });
    }
    CLASSES.push({ c, tabs, media: ['SSLC board'] });
  }
}
CLASSES.forEach((k) => (k.empty = k.tabs.length === 0));

const NEW_CLASSES = new Set();
// Uploads from the 7 days up to the newest update count as "New"
const NEWEST = UPDATES.reduce((m, u) => (u.date > m ? u.date : m), '');
const isRecent = (u) => !!NEWEST && (new Date(NEWEST) - new Date(u.date)) / 86400000 <= 7;
const NEW_KEYS = new Set();
UPDATES.filter(isRecent).forEach((u) => [u.href, ...(u.links || []).map((l) => l.href)].forEach((h) => {
  const m = /class-(\d+)\/\?exam=([\w-]+)/.exec(h || '');
  if (m) { NEW_CLASSES.add(+m[1]); NEW_KEYS.add(m[1] + ':' + m[2]); }
}));
const isNewExam = (c, exam) => NEW_KEYS.has(c + ':' + exam);

// ---------- shared chrome ----------
function head({ title, desc, canonical, extra = '', robots = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-W2W9Q8HR1C"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-W2W9Q8HR1C');
  </script>
  <!-- Google AdSense -->
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1429015299962353" crossorigin="anonymous"></script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="google-site-verification" content="i7t5uNFZub8hB3Q6433dMuYQDuxTAdR8xU16OU6VwgA" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">${robots ? `\n  <meta name="robots" content="${robots}">` : ''}
  <meta name="theme-color" content="#0d1f36">
  <meta property="og:site_name" content="Namma Toppers">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${SITE}/assets/namma-toppers-logo.png">
  <meta property="og:description" content="${esc(desc)}">
  <meta name="twitter:card" content="summary">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Noto+Sans+Kannada:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/v2.css">
  <link rel="icon" type="image/png" href="/assets/logo-64.png">
  <link rel="apple-touch-icon" href="/assets/logo-192.png">
${extra}</head>`;
}

function header(active) {
  const a = (k) => (k === active ? ' class="is-active" aria-current="page"' : '');
  return `
  <header class="nt-header">
    <div class="wrap">
      <a class="nt-brand" href="/" aria-label="Namma Toppers home">
        <img src="/assets/logo-192.png" alt="" width="38" height="38">
        <div><strong>Namma Toppers</strong><span>Study Smart. Score Big.</span></div>
      </a>
      <button class="nt-menu" id="nt-menu" aria-label="Open menu" aria-expanded="false" aria-controls="nt-nav">☰</button>
      <nav class="nt-nav" id="nt-nav" aria-label="Main">
        <a href="/#classes"${a('classes')}>Classes</a>
        <a href="/#latest"${a('latest')}>Latest</a>
        <a href="/unit-test-model-question-papers/"${a('unit')}>Unit tests</a>
        <a href="/class-10/"${a('sslc')}>SSLC</a>
        <a href="/about.html">About</a>
        ${SOCIAL.telegram ? `<a class="nt-cta" href="${esc(SOCIAL.telegram)}" target="_blank" rel="noopener" data-track="social_click">${ICON.send} Join Telegram</a>` : ''}
      </nav>
    </div>
  </header>`;
}

function footer(extra = '') {
  const s = [['telegram', 'Telegram'], ['whatsapp', 'WhatsApp'], ['youtube', 'YouTube'], ['instagram', 'Instagram']]
    .filter(([k]) => SOCIAL[k]).map(([k, l]) => `<a href="${esc(SOCIAL[k])}" target="_blank" rel="noopener" data-track="social_click">${l}</a>`).join('');
  const classLinks = CLASSES.filter((k) => !k.empty).map((k) => `<a href="/class-${k.c}/">${k.c === 10 ? 'Class 10 (SSLC)' : 'Class ' + k.c}</a>`).join('');
  return `
  <footer class="nt-footer">
    <div class="wrap">
      <div class="f-grid">
        <div>
          <div class="f-brand"><img src="/assets/logo-192.png" alt="" width="36" height="36"><strong>Namma Toppers</strong></div>
          <p>Free model question papers, answer keys and notes for Karnataka State Board students, parents and teachers. Classes 1–10.</p>
        </div>
        <div><h4>Classes</h4>${classLinks}</div>
        <div><h4>Resources</h4><a href="/unit-test-model-question-papers/">Unit test model papers</a><a href="/kannada-medium/class-6/notes/">Class 6 notes</a><a href="/sslc/first-language-english/">SSLC English notes</a><a href="/#latest">Latest uploads</a></div>
        <div><h4>Follow</h4>${s}<h4 style="margin-top:16px">Company</h4><a href="/about.html">About</a><a href="/contact.html">Contact</a><a href="/privacy-policy.html">Privacy policy</a><a href="/terms.html">Terms</a><a href="/disclaimer.html">Disclaimer</a><a href="/copyright.html">Copyright</a></div>
      </div>
      <div class="f-bottom"><span>© ${new Date().getFullYear()} Namma Toppers. Independent educational platform, not affiliated with KSEAB or the Department of School Education.</span><span>Made for Karnataka students</span></div>
    </div>
  </footer>
  <script src="/assets/v2.js" defer></script>${extra}
</body>
</html>
`;
}

// ---------- class pages ----------
function subjectRow(s, c, examId) {
  const ic = SUBJ_SHORT[s.key] ? `ic-${s.key}` : 'ic-default';
  const code = SUBJ_SHORT[s.key] || s.name.slice(0, 3).toUpperCase();
  const d = `data-class="${c}" data-exam="${examId}" data-subject="${esc(s.key)}"`;
  const acts = [];
  if (s.pkg) {
    acts.push(`<a class="act act-primary" href="${esc(href(s.qp))}"${ext(s.qp)} data-res="complete-package" ${d}>${ICON.file} <span class="lg">Model question paper + key</span><span class="sm">Model paper + key</span></a>`);
  } else {
    if (s.qp) acts.push(`<a class="act act-primary" href="${esc(href(s.qp))}"${ext(s.qp)} data-res="question-paper" ${d}>${ICON.file} <span class="lg">Model question paper</span><span class="sm">Model paper</span></a>`);
    if (s.ak) acts.push(`<a class="act act-key" href="${esc(href(s.ak))}"${ext(s.ak)} data-res="answer-key" ${d}>${ICON.key} <span class="lg">Model answer key</span><span class="sm">Answer key</span></a>`);
  }
  if (s.oral) acts.push(`<a class="act" href="${esc(href(s.oral))}"${ext(s.oral)} data-res="oral" ${d}>${ICON.mic} <span class="lg">Oral test</span><span class="sm">Oral</span></a>`);
  const note = s.pkg ? 'Paper, answer key and blueprint in one PDF' : '';
  return `<div class="subj"><div class="subj-ic ${ic}" aria-hidden="true">${code}</div><div><div class="subj-name">${esc(s.name)}</div>${note ? `<div class="subj-note">${esc(note)}</div>` : ''}</div><div class="subj-actions">${acts.join('')}</div></div>`;
}

function pane(t, k) {
  const c = k.c;
  if (t.kind === 'exam') {
    const e = t.exam;
    const isNew = c && isNewExam(c, e.id);
    return `<div class="pane-head"><div><h2>Class ${c} ${esc(e.label)} ${e.id === 'midterm' ? 'model papers' : 'model question papers and answer keys'}</h2><p>${esc(e.long)} · ${esc(t.medium.label === 'kannadaMedium' ? 'Kannada medium' : t.medium.label === 'englishMedium' ? 'English medium' : t.medium.label)} · ${YEAR}</p></div>${isNew ? '<span class="pill pill-new">New</span>' : ''}</div>
      <div class="subj-list">${e.subjects.map((s) => subjectRow(s, c, e.id)).join('')}</div>`;
  }
  if (t.kind === 'unit') {
    return `<div class="pane-head"><div><h2>Class ${c} unit test model question papers</h2><p>10-mark written papers with answer keys and oral sheets, unit by unit.</p></div></div>
      <div class="link-list">${t.items.map((u) => `<a class="link-row" href="${u.url}"><span>${esc(u.name)}<small>${u.units} unit${u.units === 1 ? '' : 's'}</small></span>${ICON.arrow}</a>`).join('')}</div>`;
  }
  if (t.kind === 'notes') {
    return `<div class="pane-head"><div><h2>${esc(t.heading || `Class ${c} chapter notes`)}</h2><p>Chapter summaries with quick revision points and downloadable notes.</p></div></div>
      ${t.groups.map((g) => `<div class="group-title">${esc(g.name)}</div><div class="link-list">${g.items.map((n) => `<a class="link-row" href="${n.url}"><span>${esc(n.title)}</span>${ICON.arrow}</a>`).join('')}</div>`).join('')}`;
  }
  return '';
}

function classPage(k) {
  const c = k.c;
  const name = c === 10 ? 'Class 10 (SSLC)' : `Class ${c}`;
  const examLabels = k.tabs.filter((t) => t.kind === 'exam' && t.exam.id !== 'midterm').map((t) => t.exam.label);
  const uniq = [...new Set(examLabels)];
  const subjects = [...new Set(k.tabs.flatMap((t) => (t.kind === 'exam' ? t.exam.subjects.map((s) => s.name.replace(/ · .*/, '')) : [])))];
  const title = k.empty
    ? `${name} Model Question Papers ${YEAR} | Namma Toppers`
    : c === 10
      ? `SSLC Class 10 Notes and Model Papers ${YEAR} | Namma Toppers`
      : `${name} Model Question Papers and Answer Keys ${YEAR} (${uniq.slice().reverse().join(', ')}) | Namma Toppers`;
  const desc = k.empty
    ? `Karnataka State Board ${name} model question papers and answer keys are being prepared. Join Namma Toppers on Telegram to get them first.`
    : c === 10
      ? `Karnataka SSLC Class 10 First Language English chapter notes and midterm model question papers with answer keys for ${YEAR}.`
      : `Free Karnataka State Board ${name} ${uniq.slice().reverse().join(', ')} model question papers with answer keys${k.tabs.some((t) => t.exam && t.exam.subjects.some((s) => s.oral)) ? ' and oral tests' : ''} for ${subjects.join(', ')} (${k.media.join(', ')}), ${YEAR}.`;
  const canonical = `${SITE}/class-${c}/`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name, item: canonical }
    ]
  };
  const switcher = CLASSES.map((x) => `<a href="/class-${x.c}/" class="${x.c === c ? 'is-current' : ''}${x.empty ? ' is-empty' : ''}"${x.c === c ? ' aria-current="page"' : ''}>${x.c === 10 ? 'Class 10' : 'Class ' + x.c}</a>`).join('');
  const sub = k.empty
    ? `Papers for ${name} are on the way.`
    : c === 10
      ? `SSLC board preparation: First Language English chapter notes and midterm model papers with answer keys.`
      : `${uniq.length ? uniq.slice().reverse().join(', ') + ' model question papers with answer keys' : 'Study resources'} for ${subjects.join(', ') || 'all subjects'}. Tap a button to open the PDF.`;

  const tabBar = k.tabs.length > 1
    ? `<div class="tabs" role="tablist" aria-label="Exams and resources">${k.tabs.map((t, i) => `<button class="tab2" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-controls="pane-${t.id}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${esc(t.label)}${t.kind === 'exam' && isNewExam(c, t.id) ? ' <span class="pill pill-new">New</span>' : ''}</button>`).join('')}</div>`
    : '<div style="height:20px"></div>';

  const body = k.empty
    ? `<div class="empty"><h2>${name} papers are coming soon</h2><p>We're preparing ${name} model question papers and answer keys. Join our Telegram channel to get them the day they're published.</p>${SOCIAL.telegram ? `<a class="btn2 btn2-primary" href="${esc(SOCIAL.telegram)}" target="_blank" rel="noopener" data-track="social_click">${ICON.send} Join Telegram</a>` : ''}</div>`
    : k.tabs.map((t, i) => `<section class="pane" id="pane-${t.id}" role="tabpanel" aria-labelledby="tab-${t.id}"${i ? ' hidden' : ''}>${pane(t, k)}</section>`).join('\n');

  const prev = CLASSES.slice(0, c - 1).reverse().find((x) => !x.empty);
  const next = CLASSES.slice(c).find((x) => !x.empty);

  return head({ title, desc, canonical, robots: k.empty ? 'noindex, follow' : '', extra: `  <script type="application/ld+json">${JSON.stringify(ld)}</script>\n` }) + `
<body class="v2" data-class="${c}">
${header(c === 10 ? 'sslc' : 'classes')}
  <main>
    <div class="cp-hero">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>›</span><a href="/#classes">Classes</a><span>›</span><span>${name}</span></nav>
        <div class="cp-title"><div class="cp-badge" aria-hidden="true">${c}</div><div><h1>${c === 10 ? 'SSLC Class 10 notes and model papers' : `${name} model question papers and answer keys`}</h1></div></div>
        <p class="cp-sub">${esc(sub)}</p>
        <div class="cp-meta">${k.media.map((m) => `<span class="pill pill-teal">${esc(m)}</span>`).join('')}<span class="pill pill-soft">Karnataka State Board · ${YEAR}</span><span class="pill pill-soft">Free PDFs</span></div>
        <nav class="class-switch" aria-label="Other classes">${switcher}</nav>
        ${tabBar}
      </div>
    </div>
    <div class="cp-body">
      <div class="wrap">
${body}
        <div class="cp-nav">${prev ? `<a class="btn2 btn2-ghost" href="/class-${prev.c}/">← Class ${prev.c}</a>` : '<span></span>'}${next ? `<a class="btn2 btn2-ghost" href="/class-${next.c}/">${next.c === 10 ? 'Class 10 (SSLC)' : 'Class ' + next.c} →</a>` : ''}</div>
      </div>
    </div>
  </main>
${footer()}`;
}

// ---------- homepage ----------
function homePage() {
  const live = CLASSES.filter((k) => !k.empty);
  const unitCount = CLASSES.flatMap((k) => k.tabs.filter((t) => t.kind === 'unit').flatMap((t) => t.items)).reduce((n, u) => n + u.units, 0);
  const notesCount = CLASSES.flatMap((k) => k.tabs.filter((t) => t.kind === 'notes').flatMap((t) => t.groups.flatMap((g) => g.items))).length;
  const tiles = CLASSES.map((k) => {
    const exams = k.tabs.filter((t) => t.kind === 'exam').length;
    const extras = k.tabs.filter((t) => t.kind !== 'exam').map((t) => t.label.toLowerCase());
    const meta = k.empty ? 'Coming soon' : k.c === 10 ? 'SSLC · notes, papers' : `${k.media[0].replace(' medium', '')} · ${exams} exam${exams === 1 ? '' : 's'}${extras.length ? ' + ' + extras.join(', ') : ''}`;
    return `<a class="class-tile${k.empty ? ' is-empty' : ''}" href="/class-${k.c}/">${NEW_CLASSES.has(k.c) ? '<span class="pill pill-new ct-badge">New</span>' : ''}<span class="ct-num">Class<b>${k.c}</b></span><span class="ct-meta">${esc(meta)}</span></a>`;
  }).join('');

  const latest = UPDATES.slice(0, 3).map((u) => `<a class="latest-card" href="${esc(u.href)}"><div class="lc-top">${isRecent(u) ? '<span class="pill pill-new">New</span>' : '<span class="pill pill-soft">Added</span>'}<span class="lc-date">${fmtDate(u.date)}</span></div><h3>${esc(u.title)}</h3><p>${esc(u.text)}</p><span class="lc-go">Open papers →</span></a>`).join('');

  const mediumCard = (id, title, text, list) => `<div class="medium-card" id="${id}"><h3>${title}</h3><p>${text}</p><div class="mc-classes">${list}</div></div>`;
  const classChips = (from, to, filter) => CLASSES.filter((k) => k.c >= from && k.c <= to && filter(k)).map((k) => `<a href="/class-${k.c}/">Class ${k.c}</a>`).join('') || '<span class="pill pill-soft">Coming soon</span>';

  const faqs = [
    ['Do I need to pay or sign up?', 'No. Every question paper, answer key, oral test and note on Namma Toppers is free to open, download and print. There is no sign-up.'],
    ['How do I print a paper or notes?', 'Open the PDF, tap Download PDF, then print it from your phone or computer. All papers and notes are A4 size.'],
    ['Which academic year are these for?', `Everything follows the ${YEAR} Karnataka State Board syllabus. We add FA and SA papers, unit tests and notes through the year, usually before each assessment.`],
    ['How do I get new papers and notes as soon as they are published?', 'Join our Telegram or WhatsApp channel. We post everything new there the day it goes live on the site.']
  ];
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const siteLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Namma Toppers', description: 'Karnataka State Board study resources for Classes 1–10', publisher: { '@id': `${SITE}/#organization` } },
      { '@type': 'EducationalOrganization', '@id': `${SITE}/#organization`, name: 'Namma Toppers', url: `${SITE}/`, logo: `${SITE}/assets/namma-toppers-logo.png`, sameAs: Object.values(SOCIAL) }
    ]
  };

  return head({
    title: 'Namma Toppers | Karnataka Class 1-10 Question Papers, Answer Keys, Notes & SSLC Resources',
    desc: `Free Karnataka State Board Class 1–10 model question papers with answer keys: FA-1, FA-2, FA-3, SA-1, unit tests, oral tests, chapter notes and SSLC resources for ${YEAR}.`,
    canonical: `${SITE}/`,
    extra: `  <script type="application/ld+json">${JSON.stringify(siteLd)}</script>\n  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>\n`
  }) + `
<body class="v2">
${header('')}
  <main>
    <section class="hero2">
      <div class="wrap">
        <span class="hero2-eyebrow"><i></i>Karnataka State Board · ${YEAR}</span>
        <h1>Study smart. <em>Score big.</em></h1>
        <p class="hero2-sub">Model question papers, answer keys, chapter notes, unit tests, oral tests and SSLC preparation for Karnataka State Board Classes 1–10. Free for students, parents and teachers.</p>
        <div class="search2" role="search">
          ${ICON.search}
          <label class="sr-only" for="nt-search">Search papers and notes</label>
          <input id="nt-search" type="search" autocomplete="off" placeholder="Search papers, notes, chapters" aria-controls="nt-search-results">
          <div class="search2-results" id="nt-search-results" role="listbox"></div>
        </div>
        <div class="hero2-stats"><span><b>${pdfs.size}+</b> papers and answer keys</span><span><b>${unitCount}</b> unit tests</span><span><b>${notesCount}</b> chapter notes</span><span><b>${live.length}</b> classes</span><span><b>100%</b> free</span></div>
      </div>
    </section>

    <section class="picker" id="classes" aria-labelledby="classes-h">
      <div class="wrap">
        <div class="picker-card">
          <div class="picker-head"><h2 id="classes-h">Choose your class</h2><p>Bilingual for Classes 1–5 · Kannada medium for Classes 6–8 · SSLC for Class 10</p></div>
          <div class="class-grid">${tiles}</div>
        </div>
      </div>
    </section>

    <section class="sec" aria-labelledby="more-h">
      <div class="wrap">
        <div class="sec-head"><div><div class="sec-kicker">Explore</div><h2 id="more-h">More resources</h2><p>Everything on Namma Toppers, not just question papers.</p></div></div>
        <div class="feature-grid">
          <a class="feature" href="/#classes"><div class="f-ic">${ICON.file}</div><div><h3>Model question papers</h3><p>FA-1, FA-2, SA-1 and FA-3 papers for every subject, each with a model answer key.</p></div></a>
          <a class="feature" href="/unit-test-model-question-papers/"><div class="f-ic">${ICON.list}</div><div><h3>Unit tests</h3><p>${unitCount} unit-wise 10-mark tests with answer keys and oral sheets. Classes 1–3.</p></div></a>
          <a class="feature" href="/kannada-medium/class-6/notes/"><div class="f-ic">${ICON.book}</div><div><h3>Chapter notes</h3><p>Chapter summaries and quick revision points for every Class 6 subject, Kannada medium.</p></div></a>
          <a class="feature" href="/class-1/?exam=fa3"><div class="f-ic">${ICON.mic}</div><div><h3>Oral tests</h3><p>Oral assessment sheets to go with the written papers, for Classes 1 and 2.</p></div></a>
          <a class="feature" href="/class-10/"><div class="f-ic">${ICON.cap}</div><div><h3>SSLC board preparation</h3><p>First Language English chapter notes and midterm model papers for Class 10.</p></div></a>
          ${SOCIAL.youtube ? `<a class="feature" href="${esc(SOCIAL.youtube)}" target="_blank" rel="noopener" data-track="social_click"><div class="f-ic">${ICON.play}</div><div><h3>Video lessons</h3><p>Subscribe on YouTube for lesson explanations and poem videos.</p></div></a>` : ''}
        </div>
      </div>
    </section>

    <section class="sec sec-alt" id="latest" aria-labelledby="latest-h">
      <div class="wrap">
        <div class="sec-head"><div><div class="sec-kicker">Recently added</div><h2 id="latest-h">Latest uploads</h2><p>The newest papers and notes on Namma Toppers. Join Telegram to get them the day they go live.</p></div>${SOCIAL.telegram ? `<a class="link-more" href="${esc(SOCIAL.telegram)}" target="_blank" rel="noopener" data-track="social_click">Get alerts on Telegram →</a>` : ''}</div>
        <div class="latest-grid">${latest}</div>
      </div>
    </section>

    <section class="sec" aria-labelledby="how-h">
      <div class="wrap">
        <div class="sec-head"><div><div class="sec-kicker">How it works</div><h2 id="how-h">Find what you need in two taps</h2></div></div>
        <div class="steps">
          <div class="step"><h3>Pick your class</h3><p>Every class has one page with all its exams and subjects.</p></div>
          <div class="step"><h3>Choose what to study</h3><p>Exam papers (FA-1, FA-2, SA-1, FA-3), unit tests or chapter notes. Only what's available is shown.</p></div>
          <div class="step"><h3>Learn, practise, check</h3><p>Revise with notes, attempt a model question paper, then check yourself with the answer key. Download or print any PDF.</p></div>
        </div>
      </div>
    </section>

    <section class="sec sec-alt" aria-labelledby="medium-h">
      <div class="wrap">
        <div class="sec-head"><div><div class="sec-kicker">Browse by medium</div><h2 id="medium-h">Bilingual, Kannada and English medium</h2></div></div>
        <div class="medium-grid">
          ${mediumCard('bilingual-resources', 'Bilingual · Classes 1–5', 'English and Kannada papers for the bilingual curriculum, with answer keys and oral tests.', classChips(1, 5, (k) => !k.empty && k.media.includes('Bilingual')))}
          ${mediumCard('kannada-medium', 'Kannada medium · Classes 6–9', 'Kannada, English, Hindi, Maths, Science and Social Science papers, plus Class 6 chapter notes.', classChips(6, 9, (k) => !k.empty && k.media.includes('Kannada medium')))}
          ${mediumCard('english-medium', 'English medium · Classes 1–9', 'English medium papers are being prepared. Join Telegram to be told when they go live.', classChips(1, 9, (k) => k.media.includes('English medium')))}
          ${mediumCard('sslc-zone', 'SSLC · Class 10', 'First Language English chapter notes and midterm model papers for the board exam.', '<a href="/class-10/">Open SSLC zone</a>')}
        </div>
      </div>
    </section>

    <section class="sec" aria-labelledby="community-h">
      <div class="wrap">
        <div class="band">
          <div><h2 id="community-h">Get every new paper first</h2><p>New papers are posted on Telegram and WhatsApp the day they go live.</p></div>
          <div class="band-actions">
            ${SOCIAL.telegram ? `<a class="btn2 btn2-primary" href="${esc(SOCIAL.telegram)}" target="_blank" rel="noopener" data-track="social_click">${ICON.send} Join Telegram</a>` : ''}
            ${SOCIAL.whatsapp ? `<a class="btn2 btn2-ghost" href="${esc(SOCIAL.whatsapp)}" target="_blank" rel="noopener" data-track="social_click">Follow on WhatsApp</a>` : ''}
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-alt" aria-labelledby="faq-h">
      <div class="wrap">
        <div class="sec-head"><div><div class="sec-kicker">FAQ</div><h2 id="faq-h">Common questions</h2></div></div>
        <div class="faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
      </div>
    </section>
  </main>
${footer()}`;
}

// ---------- search index ----------
for (const k of CLASSES) {
  const cname = k.c === 10 ? 'Class 10 SSLC' : `Class ${k.c}`;
  search.push({ t: k.c === 10 ? 'Class 10 (SSLC)' : `Class ${k.c}`, k: k.media.join(' '), u: `/class-${k.c}/`, g: k.empty ? 'Coming soon' : 'Class page', w: 3 });
  for (const t of k.tabs) {
    if (t.kind === 'exam') {
      const e = t.exam;
      search.push({ t: `${cname} ${e.label} model question papers`, k: `answer key question ${e.long} ${e.subjects.map((s) => s.name).join(' ')}`, u: `/class-${k.c}/?exam=${t.id}`, g: 'All subjects', w: 2 });
      for (const s of e.subjects) {
        const kw = `${e.long} ${s.key}`;
        if (s.pkg) search.push({ t: `${cname} ${e.label} ${s.name} model question paper with answer key`, k: kw + ' question paper', u: href(s.qp), g: 'PDF', w: 1 });
        else {
          if (s.qp) search.push({ t: `${cname} ${e.label} ${s.name} model question paper`, k: kw, u: href(s.qp), g: 'PDF', w: 1 });
          if (s.ak) search.push({ t: `${cname} ${e.label} ${s.name} model answer key`, k: kw + ' key solutions', u: href(s.ak), g: 'PDF', w: 1 });
        }
        if (s.oral) search.push({ t: `${cname} ${e.label} ${s.name} oral test`, k: kw + ' oral', u: href(s.oral), g: 'PDF', w: 1 });
      }
    } else if (t.kind === 'unit') {
      for (const u of t.items) search.push({ t: `${cname} ${u.name} unit tests`, k: 'unit test model question paper', u: u.url, g: `${u.units} units`, w: 1 });
    } else if (t.kind === 'notes') {
      for (const g of t.groups) for (const n of g.items) search.push({ t: `${cname} ${g.name} notes: ${n.title}`, k: `notes chapter ${n.slug.replace(/-/g, ' ')}`, u: n.url, g: 'Notes', w: 1 });
    }
  }
}

// ---------- unit test pages ----------
const UT_PAGES = []; // [relPath, html]
const UT_URLS = [];
const utBase = (c) => `/bilingual/class-${c}/unit-test-model-question-papers/`;
const utSubjUrl = (c, k) => `${utBase(c)}${k}/`;
const utUnitUrl = (c, k, n) => `${utBase(c)}${k}/unit-${n}/`;
const utClasses = Object.keys(UT).sort((a, b) => a - b);
const utCount = (c) => UT_ORDER.reduce((n, k) => n + ((UT[c][k] && UT[c][k].units.length) || 0), 0);
const utTotal = utClasses.reduce((n, c) => n + utCount(c), 0);
const subjIc = (k) => `<div class="subj-ic ic-${k}" aria-hidden="true">${SUBJ_SHORT[k] || ''}</div>`;

function utActions(c, k, sub, u, big) {
  const d = `data-class="${c}" data-exam="unit-${u.n}" data-subject="${k}"`;
  const a = [];
  const key = u.ak || sub.keyAll;
  [u.qp, key, u.oral].filter(ok).forEach((x) => pdfs.add(x.trim()));
  if (ok(u.qp)) a.push(`<a class="act act-primary" href="${esc(href(u.qp))}"${ext(u.qp)} data-res="question-paper" ${d}>${ICON.file} <span class="lg">Model question paper</span><span class="sm">Model paper</span></a>`);
  if (ok(key)) a.push(`<a class="act act-key" href="${esc(href(key))}"${ext(key)} data-res="answer-key" ${d}>${ICON.key} <span class="lg">Model answer key</span><span class="sm">Answer key</span></a>`);
  if (ok(u.oral)) a.push(`<a class="act" href="${esc(href(u.oral))}"${ext(u.oral)} data-res="oral" ${d}>${ICON.mic} <span class="lg">Oral test</span><span class="sm">Oral</span></a>`);
  return big ? `<div class="ut-actions subj-actions">${a.join('')}</div>` : `<div class="subj-actions">${a.join('')}</div>`;
}

function chCard(c, k, sub, u, label) {
  const d = `data-class="${c}" data-exam="unit-${u.n}" data-subject="${k}"`;
  const key = u.ak || sub.keyAll;
  const b = [];
  if (ok(u.qp)) b.push(`<a class="ch-btn is-paper" href="${esc(href(u.qp))}"${ext(u.qp)} data-res="question-paper" ${d}>${ICON.file} Paper</a>`);
  if (ok(key)) b.push(`<a class="ch-btn is-key" href="${esc(href(key))}"${ext(key)} data-res="answer-key" ${d}${u.ak ? '' : ' title="One answer key covers all units"'}>${ICON.key} Key</a>`);
  if (ok(u.oral)) b.push(`<a class="ch-btn" href="${esc(href(u.oral))}"${ext(u.oral)} data-res="oral" ${d}>${ICON.mic} Oral</a>`);
  [u.qp, key, u.oral].filter(ok).forEach((x) => pdfs.add(x.trim()));
  return `<div class="ch-card"><div class="ch-top"><span class="ch-unit">${label || 'Unit ' + u.n}</span>${u.new ? '<span class="pill pill-new">New</span>' : ''}</div><a class="ch-title" href="${utUnitUrl(c, k, u.n)}">${esc(u.title)}</a>${u.titleKn ? `<div class="ch-kn">${esc(u.titleKn)}</div>` : ''}<div class="ch-acts">${b.join('')}</div></div>`;
}

function utHero({ crumbs, badge, h1, sub, pills, extra = '' }) {
  return `
    <div class="cp-hero">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([t, u], i) => (u ? `<a href="${u}">${esc(t)}</a>` : `<span>${esc(t)}</span>`) + (i < crumbs.length - 1 ? '<span>›</span>' : '')).join('')}</nav>
        <div class="cp-title">${badge ? `<div class="cp-badge" aria-hidden="true">${badge}</div>` : ''}<div><h1>${h1}</h1></div></div>
        ${sub ? `<p class="cp-sub">${sub}</p>` : ''}
        <div class="cp-meta">${pills.map((p) => `<span class="pill ${p[1] || 'pill-soft'}">${esc(p[0])}</span>`).join('')}</div>
        ${extra}
        <div style="height:22px"></div>
      </div>
    </div>`;
}
const crumbBase = [['Home', '/'], ['Unit tests', '/unit-test-model-question-papers/']];
const breadcrumbLd = (items) => `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) })}</script>\n`;
const classChipsUT = (cur, toUrl) => `<div class="chip-row" style="margin-top:18px">${utClasses.map((c) => `<a href="${toUrl(c)}"${String(c) === String(cur) ? ' class="is-current" aria-current="page"' : ''}>Class ${c}</a>`).join('')}</div>`;
const page = (rel, title, desc, canonicalPath, ld, body, extraScripts = '') => {
  UT_PAGES.push([rel, head({ title, desc, canonical: SITE + canonicalPath, extra: ld }) + `\n<body class="v2">\n${header('unit')}\n  <main>${body}\n  </main>\n${footer(extraScripts)}`]);
  UT_URLS.push(canonicalPath);
};

// Hub
{
  const newUnits = [];
  utClasses.forEach((c) => UT_ORDER.forEach((k) => (UT[c][k] ? UT[c][k].units : []).forEach((u) => { if (u.new) newUnits.push({ c, k, u }); })));
  const cards = utClasses.map((c) => {
    const subs = UT_ORDER.filter((k) => UT[c][k]);
    return `<a class="ut-class" href="${utBase(c)}"><div class="cp-badge">${c}</div><h3>Class ${c} unit tests</h3><p>${utCount(c)} chapter-wise model question papers · Bilingual</p><div class="mc-classes">${subs.map((k) => `<span class="pill pill-soft">${esc(subjName(k, UT[c][k]))} · ${UT[c][k].units.length}</span>`).join('')}</div><span style="font-weight:700;color:var(--nt-teal-d);font-size:14px">Open Class ${c} →</span></a>`;
  }).join('');
  const fresh = newUnits.slice(0, 9).map(({ c, k, u }) => chCard(c, k, UT[c][k], u, `Class ${c} · ${esc(subjName(k, UT[c][k]))} · Unit ${u.n}`)).join('');
  const body = utHero({
    crumbs: [['Home', '/'], ['Unit tests']],
    h1: 'Unit test model question papers',
    sub: `Chapter-wise 10-mark unit tests with model answer keys and oral tests for Karnataka State Board bilingual Classes ${utClasses[0]}–${utClasses[utClasses.length - 1]}. Pick a class to see every chapter.`,
    pills: [[`${utTotal} unit tests`, 'pill-teal'], [`Karnataka State Board · ${YEAR}`], ['Free PDFs']]
  }) + `
    <div class="cp-body"><div class="wrap">
      <div class="ut-classes">${cards}</div>
      ${fresh ? `<div class="sec-head" style="margin-top:40px"><div><div class="sec-kicker">Recently added</div><h2>New unit tests</h2></div><a class="link-more" href="${utBase(1)}">See all Class 1 →</a></div><div class="ch-grid">${fresh}</div>` : ''}
    </div></div>`;
  page('unit-test-model-question-papers/index.html',
    `Unit Test Model Question Papers ${YEAR} with Answer Keys (Classes ${utClasses.join(', ')}) | Namma Toppers`,
    `Free chapter-wise unit test model question papers with answer keys and oral tests for Karnataka State Board bilingual Classes ${utClasses.join(', ')}: Kannada, English, Maths and EVS, ${YEAR}.`,
    '/unit-test-model-question-papers/', breadcrumbLd([['Home', '/'], ['Unit tests', '/unit-test-model-question-papers/']]), body);
}

for (const c of utClasses) {
  const subs = UT_ORDER.filter((k) => UT[c][k]);
  // Class page
  {
    const cards = subs.map((k) => {
      const sub = UT[c][k];
      const list = sub.units.slice(0, 5).map((u) => `<li>${esc(u.title)}</li>`).join('');
      return `<a class="ut-subject" href="${utSubjUrl(c, k)}"><div class="ut-subject-head">${subjIc(k)}<div><h3>${esc(subjName(k, sub))}</h3><div class="ut-sub">${sub.units.length} unit tests</div></div></div><ol start="${sub.units[0].n}">${list}</ol>${sub.units.length > 5 ? `<span class="ut-sub">+ ${sub.units.length - 5} more chapters</span>` : ''}<span class="lc-go">See all chapters →</span></a>`;
    }).join('');
    const body = utHero({
      crumbs: [...crumbBase, [`Class ${c}`]],
      badge: c,
      h1: `Class ${c} unit test model question papers`,
      sub: `Chapter-wise unit tests for ${subs.map((k) => subjName(k, UT[c][k])).join(', ')}, each with a model answer key. Bilingual (Kannada and English).`,
      pills: [[`${utCount(c)} unit tests`, 'pill-teal'], ['Bilingual'], [`Karnataka State Board · ${YEAR}`]],
      extra: classChipsUT(c, utBase)
    }) + `
    <div class="cp-body"><div class="wrap">
      <div class="ut-subjects">${cards}</div>
      <div class="note-box" style="margin-top:24px">Looking for FA and SA papers too? <a href="/class-${c}/" style="color:var(--nt-teal-d);font-weight:700">Open the Class ${c} page →</a></div>
    </div></div>`;
    page(`bilingual/class-${c}/unit-test-model-question-papers/index.html`,
      `Class ${c} Unit Test Model Question Papers ${YEAR} with Answer Keys | Namma Toppers`,
      `Free Class ${c} chapter-wise unit test model question papers with answer keys for ${subs.map((k) => subjName(k, UT[c][k])).join(', ')}. Karnataka State Board bilingual, ${YEAR}.`,
      utBase(c), breadcrumbLd([['Home', '/'], ['Unit tests', '/unit-test-model-question-papers/'], [`Class ${c}`, utBase(c)]]), body);
  }

  for (const k of subs) {
    const sub = UT[c][k];
    const S = subjName(k, sub);
    // Subject page
    {
      const rows = sub.units.map((u) => chCard(c, k, sub, u)).join('');
      const body = utHero({
        crumbs: [...crumbBase, [`Class ${c}`, utBase(c)], [S]],
        badge: c,
        h1: `Class ${c} ${esc(S)} unit tests`,
        sub: `${sub.units.length} chapter-wise unit test model question papers with answer keys${sub.units.some((u) => u.oral) ? ' and oral tests' : ''}. Tap a chapter to preview the paper.`,
        pills: [[`${sub.units.length} chapters`, 'pill-teal'], ['10 marks each'], [`${YEAR}`]],
        extra: `<div class="chip-row" style="margin-top:18px">${subs.map((x) => `<a href="${utSubjUrl(c, x)}"${x === k ? ' class="is-current" aria-current="page"' : ''}>${esc(subjName(x, UT[c][x]))}</a>`).join('')}</div>`
      }) + `
    <div class="cp-body"><div class="wrap">
      ${sub.keyAll ? `<div class="key-all"><span>${sub.units.some((u) => u.ak) ? `Older chapters share one answer key PDF. Newer chapters have their own key.` : `One answer key PDF covers all ${S} unit tests.`}</span><a class="act act-key" href="${esc(href(sub.keyAll))}"${ext(sub.keyAll)} data-res="answer-key" data-class="${c}" data-subject="${k}">${ICON.key} Open answer key</a></div>` : ''}
      <div class="ch-grid">${rows}</div>
      <div class="cp-nav"><a class="btn2 btn2-ghost" href="${utBase(c)}">← All Class ${c} subjects</a><a class="btn2 btn2-ghost" href="/class-${c}/">Class ${c} FA and SA papers →</a></div>
    </div></div>`;
      page(`bilingual/class-${c}/unit-test-model-question-papers/${k}/index.html`,
        `Class ${c} ${S} Unit Test Model Question Papers ${YEAR} (Chapter-wise) | Namma Toppers`,
        `Free Class ${c} ${S} chapter-wise unit test papers with answer keys: ${sub.units.slice(0, 4).map((u) => u.title).join(', ')} and more. Karnataka State Board, ${YEAR}.`,
        utSubjUrl(c, k), breadcrumbLd([['Home', '/'], ['Unit tests', '/unit-test-model-question-papers/'], [`Class ${c}`, utBase(c)], [S, utSubjUrl(c, k)]]), body);
    }
    // Unit pages
    sub.units.forEach((u, i) => {
      const prev = sub.units[i - 1], next = sub.units[i + 1];
      const body = utHero({
        crumbs: [...crumbBase, [`Class ${c}`, utBase(c)], [S, utSubjUrl(c, k)], [`Unit ${u.n}`]],
        badge: u.n,
        h1: esc(u.title),
        sub: `${u.titleKn ? esc(u.titleKn) + ' · ' : ''}Class ${c} ${esc(S)} unit test ${u.n} · 10-mark model question paper with answer key${u.oral ? ' and oral test' : ''}.`,
        pills: [[`Class ${c}`, 'pill-teal'], [S, 'pill-teal'], ['10 marks'], [`${YEAR}`]].concat(u.new ? [['New', 'pill-new']] : []),
        extra: utActions(c, k, sub, u, true) + (!u.ak && sub.keyAll ? '<p class="key-note">The answer key PDF covers all units of this subject.</p>' : '')
      }) + `
    <div class="cp-body"><div class="wrap">
      ${ok(u.qp) ? `<div class="pdf-inline-head" style="margin-top:0"><h2>Model question paper</h2><p>Scroll to see the full paper. Use the buttons above to download or print.</p></div>
      <div class="pdf-inline" data-pdf="${esc(u.qp.trim())}" data-title="Class ${c} ${esc(S)} unit test ${u.n}"><div class="pdf-inline-status">Loading paper…</div></div>` : ''}
      <div class="next-grid">
        ${prev ? `<a class="next-card" href="${utUnitUrl(c, k, prev.n)}"><small>← Previous · Unit ${prev.n}</small><strong>${esc(prev.title)}</strong></a>` : '<span></span>'}
        ${next ? `<a class="next-card is-next" href="${utUnitUrl(c, k, next.n)}"><small>Next · Unit ${next.n} →</small><strong>${esc(next.title)}</strong></a>` : ''}
      </div>
      <div class="group-title" style="margin-top:32px">All Class ${c} ${esc(S)} unit tests</div>
      <div class="ch-links">${sub.units.map((x) => `<a href="${utUnitUrl(c, k, x.n)}"${x.n === u.n ? ' class="is-current" aria-current="page"' : ''}><b>${x.n}</b><span>${esc(x.title)}</span></a>`).join('')}</div>
      <div class="group-title" style="margin-top:28px">Other Class ${c} subjects</div>
      <div class="chip-row">${subs.filter((x) => x !== k).map((x) => `<a href="${utSubjUrl(c, x)}">${esc(subjName(x, UT[c][x]))} unit tests</a>`).join('')}<a href="/class-${c}/">Class ${c} FA and SA papers</a></div>
    </div></div>`;
      page(`bilingual/class-${c}/unit-test-model-question-papers/${k}/unit-${u.n}/index.html`,
        `Class ${c} ${S} Unit Test ${u.n}: ${u.title} | Model Question Paper with Answer Key`,
        `Free Class ${c} ${S} unit test ${u.n} model question paper for "${u.title}"${u.titleKn ? ` (${u.titleKn})` : ''} with answer key${u.oral ? ' and oral test' : ''}. 10 marks, Karnataka State Board bilingual, ${YEAR}.`,
        utUnitUrl(c, k, u.n),
        breadcrumbLd([['Home', '/'], ['Unit tests', '/unit-test-model-question-papers/'], [`Class ${c}`, utBase(c)], [S, utSubjUrl(c, k)], [`Unit ${u.n}`, utUnitUrl(c, k, u.n)]]),
        body, '\n  <script src="/assets/pdf-inline.js" defer></script>');
      search.push({ t: `Class ${c} ${S} unit test ${u.n}: ${u.title}`, k: `${u.titleKn || ''} unit test chapter ${k} model question paper answer key`, u: utUnitUrl(c, k, u.n), g: 'Unit test', w: 1 });
    });
  }
}

// ---------- write ----------
const write = (rel, content) => {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
};
write('index.html', homePage());
for (const k of CLASSES) write(`class-${k.c}/index.html`, classPage(k));
for (const [rel, html] of UT_PAGES) write(rel, html);
write('data/search-index.json', JSON.stringify(search));

// sitemap: replace class-page entries
const smPath = path.join(ROOT, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8');
sm = sm.replace(/\s*<url>\s*<loc>https:\/\/nammatoppers\.in\/class-\d+\/<\/loc>[\s\S]*?<\/url>/g, '');
const classUrls = CLASSES.filter((k) => !k.empty).map((k) => `\n  <url>\n    <loc>${SITE}/class-${k.c}/</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`).join('');
sm = sm.replace(/(<url>\s*<loc>https:\/\/nammatoppers\.in\/<\/loc>\s*<lastmod>)[^<]*(<\/lastmod>[\s\S]*?<\/url>)/, `$1${TODAY}$2${classUrls}`);
// unit-test pages
sm = sm.replace(/\s*<url>\s*<loc>https:\/\/nammatoppers\.in\/[^<]*unit-test-model-question-papers[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
sm = sm.replace(/\s*<\/urlset>\s*$/, '\n' + UT_URLS.map((u) => `  <url>\n    <loc>${SITE}${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${/\/unit-\d+\/$/.test(u) ? '0.7' : '0.8'}</priority>\n  </url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(smPath, sm);

console.log(`Built ${UT_PAGES.length} unit-test pages (${utTotal} units). Built homepage, ${CLASSES.length} class pages (${CLASSES.filter((k) => k.empty).length} empty), ${search.length} search entries, ${pdfs.size} PDFs.`);
