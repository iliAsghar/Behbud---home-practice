(function () {
  const HP = window.HP, U = HP.util, esc = U.esc;
  const t = (k, v) => HP.t(k, v);
  const ui = (HP.ui = { view: 'dashboard', params: {}, modal: null, modalFresh: false, profileTab: 'overview', period: 14, planDate: null, libQ: '', libCat: '', libArea: '', patQ: '', patFilter: 'all', chatPro: null, builder: null });
  const A = (HP.actions = {});
  HP.do = {}; HP.modals = {};
  const by = (arr, k, v) => arr.find(x => x[k] === v);

  const q = (HP.q = {
    user: id => by(HP.state.users, 'id', id),
    name: id => { const u = q.user(id); return u ? U.loc(u.name) : ''; },
    patient: id => by(HP.state.patients, 'userId', id),
    pro: id => by(HP.state.professionals, 'userId', id),
    ex: id => by(HP.state.exerciseLibrary, 'id', id),
    rx: id => by(HP.state.prescriptions, 'id', id),
    program: id => by(HP.state.programs, 'id', id),
    me: () => q.user(HP.state.currentUserId)
  });

  /* ---------- display helpers ---------- */
  const loc = () => (HP.state.language === 'fa' ? 'fa-IR' : 'en-GB');
  const ICON = { completed: '✓', partial: '◐', skipped: '↷', unable: '✕' };
  const h = (HP.h = {
    num: n => new Intl.NumberFormat(loc()).format(n),
    date: (iso, o) => new Intl.DateTimeFormat(loc(), o || { day: 'numeric', month: 'short' }).format(U.parse(iso)),
    dayNum: iso => new Intl.DateTimeFormat(loc(), { day: 'numeric' }).format(U.parse(iso)),
    time: iso => new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(iso)),
    day: (d, long) => new Intl.DateTimeFormat(loc(), { weekday: long ? 'long' : 'short' }).format(new Date(2024, 0, 7 + d)),
    weekOrder: () => (HP.state.language === 'fa' ? [6, 0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 0]),
    chip: s => `<span class="chip chip-${s}"><span aria-hidden="true">${ICON[s]}</span> ${t('status.' + s)}</span>`,
    empty: m => `<div class="empty">${esc(m)}</div>`,
    params(rx) {
      const p = [];
      if (rx.sets) p.push(t('rx.sets', { n: h.num(rx.sets) }));
      if (rx.repetitions) p.push(t('rx.reps', { n: h.num(rx.repetitions) }));
      if (rx.holdSeconds) p.push(t('rx.hold', { n: h.num(rx.holdSeconds) }));
      if (rx.restSeconds) p.push(t('rx.rest', { n: h.num(rx.restSeconds) }));
      if (rx.durationMinutes) p.push(t('rx.duration', { n: h.num(rx.durationMinutes) }));
      return `<bdi>${esc(p.join(' · '))}</bdi>`;
    },
    days: arr => (arr.length === 7 ? t('daily') : h.weekOrder().filter(d => arr.includes(d)).map(d => h.day(d)).join(' · ')),
    fb: r => [
      r.difficulty != null ? `<span class="fb">${t('fb.diff', { n: h.num(r.difficulty) })}</span>` : '',
      r.discomfort != null ? `<span class="fb">${t('fb.disc', { n: h.num(r.discomfort) })}</span>` : '',
      r.note ? `<span class="fb-note">“${esc(U.loc(r.note))}”</span>` : ''
    ].join(' '),
    ring(done, total, label) {
      const r = 34, c = 2 * Math.PI * r, p = total ? done / total : 0;
      return `<div class="ring" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 80 80" width="96" height="96" aria-hidden="true"><circle cx="40" cy="40" r="${r}" class="ring-bg"/><circle cx="40" cy="40" r="${r}" class="ring-fg" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/></svg><span class="ring-text">${h.num(done)}/${h.num(total)}</span></div>`;
    }
  });

  /* ---------- calculations ---------- */
  const calc = (HP.calc = {
    rxOf: p => HP.state.prescriptions.filter(r => r.programId === p.id && !r.removed).sort((a, b) => a.sortOrder - b.sortOrder),
    // activeOnly: what the patient sees (active programs). Otherwise history (respects start/end dates).
    scheduled(pid, date, activeOnly) {
      const out = [];
      HP.state.programs.forEach(p => {
        if (p.patientId !== pid || date < p.startDate) return;
        if (activeOnly ? p.status !== 'active' : p.endDate && date > p.endDate) return;
        calc.rxOf(p).forEach(r => { if (r.daysOfWeek.includes(U.dow(date))) out.push({ rx: r, prog: p }); });
      });
      return out;
    },
    record: (rxId, date) => HP.state.completionRecords.find(r => r.prescriptionId === rxId && r.date === date) || null,
    records: pid => HP.state.completionRecords.filter(r => r.patientId === pid).sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.updatedAt < b.updatedAt ? 1 : -1)),
    weekDates() {
      let d = U.today();
      while (U.dow(d) !== h.weekOrder()[0]) d = U.addDays(d, -1);
      return [0, 1, 2, 3, 4, 5, 6].map(i => U.addDays(d, i));
    },
    adherence(pid, days) {
      const T = U.today(), from = U.addDays(T, -(days - 1)), counts = { completed: 0, partial: 0, skipped: 0, unable: 0 }, per = [];
      let sch = 0, rec = 0;
      for (let i = 0; i < days; i++) {
        const d = U.addDays(from, i), list = calc.scheduled(pid, d, false);
        let dn = 0;
        list.forEach(it => { const r = calc.record(it.rx.id, d); if (r) { rec++; if (r.status === 'completed' || r.status === 'partial') dn++; } });
        sch += list.length; per.push({ date: d, sched: list.length, done: dn });
      }
      calc.records(pid).forEach(r => { if (r.date >= from && r.date <= T) counts[r.status]++; });
      return { counts, scheduled: sch, notRecorded: Math.max(0, sch - rec), rate: sch ? Math.min(100, Math.round((counts.completed * 100) / sch)) : null, per };
    },
    streak(pid) {
      const T = U.today(), recs = calc.records(pid);
      if (!recs.length) return { run: 0, best: 0 };
      const active = {};
      recs.forEach(r => { if (r.status === 'completed' || r.status === 'partial') active[r.date] = 1; });
      let cur = 0, best = 0;
      for (let d = recs[recs.length - 1].date; d <= T; d = U.addDays(d, 1)) {
        if (active[d]) { cur++; best = Math.max(best, cur); }
        else if (d !== T && calc.scheduled(pid, d, false).length) cur = 0;
      }
      return { run: cur, best };
    },
    milestones(pid) {
      const recs = calc.records(pid), c = recs.filter(r => r.status === 'completed').length, s = calc.streak(pid);
      return [{ id: 'first', v: recs.length, n: 1 }, { id: 'ten', v: c, n: 10 }, { id: 'run3', v: s.best, n: 3 }, { id: 'twentyfive', v: c, n: 25 }, { id: 'run7', v: s.best, n: 7 }].map(m => ({ ...m, earned: m.v >= m.n }));
    }
  });

  /* ---------- messaging (demo) ---------- */
  HP.chat = {
    html(pid, proId) {
      const cid = `${pid}|${proId}`, me = HP.state.currentUserId;
      const msgs = HP.state.messages.filter(m => m.conversationId === cid).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
      return `<p class="banner">${t('chat.demo')}</p>
        <div class="thread" aria-live="polite">${msgs.length ? msgs.map(m => `<div class="bubble ${m.senderId === me ? 'mine' : ''}"><span class="bubble-meta">${esc(q.name(m.senderId))} · ${h.time(m.createdAt)}</span><p>${esc(U.loc(m.body))}</p></div>`).join('') : h.empty(t('chat.empty'))}</div>
        <form class="compose" data-submit="sendMessage" data-patient="${pid}" data-pro="${proId}"><label class="sr-only" for="msg-body">${t('chat.label')}</label><textarea id="msg-body" name="body" rows="2" maxlength="1000" required placeholder="${esc(t('chat.placeholder'))}"></textarea><button class="btn btn-primary" type="submit">${t('chat.send')}</button></form>`;
    }
  };
  A.sendMessage = form => {
    const body = new FormData(form).get('body').trim();
    if (!body) return;
    const me = HP.state.currentUserId, pid = form.dataset.patient, proId = form.dataset.pro;
    HP.state.messages.push({ id: 'm-' + Date.now(), conversationId: `${pid}|${proId}`, senderId: me, recipientId: me === pid ? proId : pid, body, createdAt: new Date().toISOString(), read: false });
    HP.render();
  };

  /* ---------- toast / navigation ---------- */
  let tt;
  HP.toast = m => {
    const el = document.getElementById('toast');
    el.textContent = m; el.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2800);
  };
  HP.go = (view, params) => { ui.view = view; ui.params = params || {}; ui.modal = null; HP.render(); window.scrollTo(0, 0); };
  HP.openModal = m => { ui.modal = m; ui.modalFresh = true; HP.render(); };
  HP.switchUser = id => {
    HP.state.currentUserId = id; ui.builder = null; ui.chatPro = null; ui.profileTab = 'overview'; ui.planDate = null;
    HP.go('dashboard');
  };

  /* ---------- shell ---------- */
  const NAV = {
    patient: [['dashboard', '🏠', 'nav.home'], ['plan', '📅', 'nav.plan'], ['progress', '📈', 'nav.progress'], ['messages', '💬', 'nav.messages']],
    professional: [['dashboard', '🏠', 'nav.home'], ['patients', '👥', 'nav.patients'], ['library', '📚', 'nav.library']]
  };
  const ALIAS = { exercise: 'dashboard', patient: 'patients', builder: 'patients' };

  HP.modals.confirm = m => ({
    title: t('confirm.title'),
    body: `<p>${esc(m.msg)}</p>`,
    actions: `<button type="button" class="btn ${m.danger ? 'btn-danger' : 'btn-primary'}" data-action="confirmYes">${t('confirm.yes')}</button>`
  });

  function modalHtml() {
    if (!ui.modal) return '';
    const s = HP.modals[ui.modal.kind](ui.modal);
    return `<div class="overlay" data-action="overlayClose"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(s.title)}</h2><div>${s.body}</div><div class="modal-actions">${s.actions || ''}<button type="button" class="btn" data-action="closeModal">${t(s.actions ? 'cancel' : 'close')}</button></div></div></div>`;
  }

  HP.render = () => {
    const st = HP.state, me = q.me(), role = me.role, isPat = role === 'patient';
    const de = document.documentElement;
    de.lang = st.language; de.dir = st.language === 'fa' ? 'rtl' : 'ltr'; de.setAttribute('data-theme', st.theme);
    document.body.className = isPat ? 'role-patient' : 'role-pro';
    const a = document.activeElement, aid = a && a.id, ss = a && a.selectionStart, se = a && a.selectionEnd, sy = window.scrollY;

    const content = (isPat ? HP.patient : HP.doctor).render(ui.view, ui.params);
    const navKey = ALIAS[ui.view] || ui.view;
    const accts = st.users.filter(u => u.role === role);
    const other = st.language === 'fa' ? { l: 'en', n: 'English' } : { l: 'fa', n: 'فارسی' };

    document.getElementById('app').innerHTML = `
      <a class="skip" href="#main">${t('skip')}</a>
      <header class="topbar"><span class="brand">${t('brand')}</span>
        <div class="demobar">
          <div class="seg" role="group" aria-label="${t('acct.label')}">${['patient', 'professional'].map(r => `<button type="button" class="seg-btn" data-action="setRole" data-role="${r}" aria-pressed="${r === role}">${t('role.' + r)}</button>`).join('')}</div>
          <label class="sr-only" for="acct">${t('acct.label')}</label>
          <select id="acct" data-change="setAccount">${accts.map(u => `<option value="${u.id}" ${u.id === st.currentUserId ? 'selected' : ''}>${esc(U.loc(u.name))}</option>`).join('')}</select>
          <button type="button" class="btn" data-action="toggleLang" lang="${other.l}">${other.n}</button>
          <button type="button" class="btn" data-action="toggleTheme">${st.theme === 'light' ? t('theme.dark') : t('theme.light')}</button>
          <button type="button" class="btn btn-quiet" data-action="resetAsk">${t('reset')}</button>
        </div></header>
      <div class="layout">
        <nav class="nav" aria-label="${t('nav.label')}">${NAV[role].map(([v, ic, k]) => `<button type="button" class="nav-btn" data-action="nav" data-view="${v}" ${v === navKey ? 'aria-current="page"' : ''}><span aria-hidden="true">${ic}</span><span>${t(k)}</span></button>`).join('')}</nav>
        <main id="main" tabindex="-1">${HP.storage.ok ? '' : `<p class="banner">${t('storage.warn')}</p>`}${content}<p class="notice">${t('notice')}</p></main>
      </div>${modalHtml()}`;

    if (aid) {
      const n = document.getElementById(aid);
      if (n) { n.focus({ preventScroll: true }); try { if (ss != null) n.setSelectionRange(ss, se); } catch (e) { /* not a text field */ } }
    }
    window.scrollTo(0, sy);
    if (ui.modal && ui.modalFresh) { ui.modalFresh = false; const f = document.querySelector('.modal select, .modal input, .modal .btn'); if (f) f.focus(); }
    HP.storage.save();
  };

  /* ---------- core actions ---------- */
  A.nav = el => { const p = Object.assign({}, el.dataset), v = p.view; delete p.action; delete p.view; HP.go(v, p); };
  A.setRole = el => { const role = el.dataset.role; if (q.me().role !== role) HP.switchUser(HP.state.users.find(u => u.role === role).id); };
  A.setAccount = el => HP.switchUser(el.value);
  A.toggleLang = () => { HP.state.language = HP.state.language === 'en' ? 'fa' : 'en'; HP.render(); };
  A.toggleTheme = () => { HP.state.theme = HP.state.theme === 'light' ? 'dark' : 'light'; HP.render(); };
  A.resetAsk = () => HP.openModal({ kind: 'confirm', msg: t('reset.confirm'), run: 'resetDemo', danger: true });
  A.closeModal = () => { ui.modal = null; HP.render(); };
  A.overlayClose = (el, e) => { if (e.target === el) A.closeModal(); };
  A.confirmYes = () => { const m = ui.modal; ui.modal = null; HP.do[m.run](m); };
  HP.do.resetDemo = () => {
    const { language, theme } = HP.state;
    HP.state = HP.seed(); HP.state.language = language; HP.state.theme = theme;
    HP.switchUser('demo-patient-1'); HP.toast(t('reset.done'));
  };

  document.addEventListener('click', e => { const el = e.target.closest('[data-action]'); if (el && A[el.dataset.action]) A[el.dataset.action](el, e); });
  document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el && A[el.dataset.input]) A[el.dataset.input](el, e); });
  document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && A[el.dataset.change]) A[el.dataset.change](el, e); });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-submit]'); if (f) { e.preventDefault(); A[f.dataset.submit](f, e); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.modal) A.closeModal(); });

  document.addEventListener('DOMContentLoaded', () => { HP.state = HP.storage.load() || HP.seed(); HP.render(); });
})();