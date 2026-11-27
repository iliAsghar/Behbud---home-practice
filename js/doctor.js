(function () {
  const HP = window.HP, U = HP.util, q = HP.q, h = HP.h, calc = HP.calc, A = HP.actions, ui = HP.ui, esc = U.esc;
  const t = (k, v) => HP.t(k, v);
  const D = (HP.doctor = {}), V = {};
  D.render = (view, params) => (V[view] || V.dashboard)(params || {});
  const me = () => HP.state.currentUserId;
  const myIds = () => q.pro(me()).patientIds;
  const exOfRx = id => { const r = q.rx(id); return r ? esc(U.loc(q.ex(r.exerciseId).name)) : t('d.removedEx'); };

  /* descriptive review reasons only — no scoring or escalation */
  function reviewOf(pid) {
    const T = U.today(), from = U.addDays(T, -6), recs = calc.records(pid), out = [];
    const d = recs.find(r => r.date >= from && r.discomfort != null && r.discomfort >= 7); if (d) out.push(t('rev.disc', { n: h.num(d.discomfort), date: h.date(d.date) }));
    const u = recs.find(r => r.date >= from && r.status === 'unable'); if (u) out.push(t('rev.unable', { date: h.date(u.date) }));
    const n = recs.find(r => r.date >= from && r.note); if (n) out.push(t('rev.note', { date: h.date(n.date) }));
    if (HP.state.programs.some(p => p.patientId === pid && p.status === 'active')) {
      const last = recs.find(r => r.status === 'completed' || r.status === 'partial');
      const days = last ? Math.round((U.parse(T) - U.parse(last.date)) / 864e5) : 99;
      if (days >= 3) out.push(t('rev.inactive', { n: h.num(days) }));
    }
    return out;
  }
  const activeProgs = pid => HP.state.programs.filter(p => p.patientId === pid && p.status === 'active');

  /* ---------- dashboard ---------- */
  V.dashboard = () => {
    const ids = myIds(), rv = ids.map(id => ({ id, r: reviewOf(id) })).filter(x => x.r.length);
    const recent = HP.state.completionRecords.filter(r => ids.includes(r.patientId)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 8);
    return `<h1>${t('d.dashboard')}</h1>
      <div class="stats"><div class="stat"><strong>${h.num(ids.length)}</strong>${t('d.statPatients')}</div><div class="stat"><strong>${h.num(ids.reduce((n, id) => n + activeProgs(id).length, 0))}</strong>${t('d.statPrograms')}</div><div class="stat"><strong>${h.num(rv.length)}</strong>${t('d.statReview')}</div></div>
      <h2>${t('d.quick')}</h2><div class="toolbar"><button type="button" class="btn btn-primary" data-action="inviteOpen">${t('d.invite')}</button><button type="button" class="btn" data-action="pickOpen">${t('d.createProgram')}</button></div>
      <h2>${t('d.review')}</h2>${rv.length ? `<div class="card"><ul class="list">${rv.map(x => `<li class="row"><span><strong>${esc(q.name(x.id))}</strong><br>${x.r.map(s => `<small class="muted">• ${esc(s)}</small>`).join('<br>')}</span><button type="button" class="btn" data-action="nav" data-view="patient" data-id="${x.id}">${t('d.view')}</button></li>`).join('')}</ul></div>` : h.empty(t('d.noReview'))}
      <h2>${t('d.recent')} <small class="muted">(${t('d.patientReported')})</small></h2>
      <div class="card"><ul class="list">${recent.map(r => `<li class="row"><span><strong>${esc(q.name(r.patientId))}</strong> · ${exOfRx(r.prescriptionId)} <small class="muted">${h.date(r.date)}</small><br>${h.fb(r)}</span>${h.chip(r.status)}</li>`).join('')}</ul></div>`;
  };

  HP.modals.invite = m => ({ title: t('d.inviteTitle'), body: `<p>${t('d.inviteBody')}</p><div class="code" dir="ltr">${m.code}</div>` });
  A.inviteOpen = () => HP.openModal({ kind: 'invite', code: 'HP-' + String(1000 + Math.floor(Math.random() * 9000)) });
  HP.modals.pick = () => ({
    title: t('d.pickTitle'),
    body: `<div class="field"><label for="pick-pt">${t('d.colPatient')}</label><select id="pick-pt">${myIds().map(id => `<option value="${id}">${esc(q.name(id))}</option>`).join('')}</select></div>`,
    actions: `<button type="button" class="btn btn-primary" data-action="pickGo">${t('d.pickGo')}</button>`
  });
  A.pickOpen = () => HP.openModal({ kind: 'pick' });
  A.pickGo = () => { const id = document.getElementById('pick-pt').value; ui.modal = null; openBuilder(id); };

  /* ---------- patient list ---------- */
  V.patients = () => {
    const s = ui.patQ.trim().toLowerCase();
    const rows = myIds().map(id => ({ id, r: reviewOf(id), pr: activeProgs(id), a: calc.adherence(id, 7), last: calc.records(id)[0] }))
      .filter(x => {
        const u = q.user(x.id);
        if (s && !(`${u.name.en} ${u.name.fa} ${u.email}`.toLowerCase().includes(s))) return false;
        return ui.patFilter === 'all' || (ui.patFilter === 'review' && x.r.length) || (ui.patFilter === 'active' && x.pr.length) || (ui.patFilter === 'none' && !x.pr.length);
      });
    return `<h1>${t('nav.patients')}</h1>
      <div class="toolbar"><label class="sr-only" for="pat-q">${t('d.search')}</label><input id="pat-q" type="search" data-input="patSearch" value="${esc(ui.patQ)}" placeholder="${esc(t('d.search'))}">
        <label class="sr-only" for="pat-f">${t('d.colStatus')}</label><select id="pat-f" data-change="patFilter">${['all', 'review', 'active', 'none'].map(f => `<option value="${f}" ${ui.patFilter === f ? 'selected' : ''}>${t('f.' + f)}</option>`).join('')}</select>
        <button type="button" class="btn btn-primary" data-action="inviteOpen">${t('d.invite')}</button></div>
      ${rows.length ? `<table class="table"><thead><tr><th>${t('d.colPatient')}</th><th>${t('d.colProgram')}</th><th>${t('d.colRate')}</th><th>${t('d.colLast')}</th><th>${t('d.colStatus')}</th><th></th></tr></thead><tbody>${rows.map(x => `<tr>
        <td data-label="${t('d.colPatient')}"><strong>${esc(q.name(x.id))}</strong></td>
        <td data-label="${t('d.colProgram')}">${x.pr.length ? x.pr.map(p => esc(U.loc(p.title))).join(', ') : '—'}</td>
        <td data-label="${t('d.colRate')}">${x.a.rate == null ? '—' : h.num(x.a.rate) + '%'}</td>
        <td data-label="${t('d.colLast')}">${x.last ? h.date(x.last.date) : t('d.never')}</td>
        <td data-label="${t('d.colStatus')}">${x.r.length ? `<span class="chip chip-review">${t('d.sReview')}</span>` : x.pr.length ? `<span class="chip chip-ok">${t('d.sActive')}</span>` : `<span class="chip">${t('d.sNone')}</span>`}</td>
        <td><button type="button" class="btn" data-action="nav" data-view="patient" data-id="${x.id}">${t('d.view')}</button></td></tr>`).join('')}</tbody></table>` : h.empty(t('d.noPatients'))}`;
  };
  A.patSearch = el => { ui.patQ = el.value; HP.render(); };
  A.patFilter = el => { ui.patFilter = el.value; HP.render(); };

  /* ---------- patient profile ---------- */
  const rxTable = rxs => `<table class="table"><thead><tr><th>${t('d.colEx')}</th><th>${t('d.colRx')}</th><th>${t('d.colDays')}</th><th>${t('d.colInstr')}</th></tr></thead><tbody>${rxs.map(r => `<tr><td data-label="${t('d.colEx')}">${exOfRx(r.id)}</td><td data-label="${t('d.colRx')}">${h.params(r)}</td><td data-label="${t('d.colDays')}">${h.days(r.daysOfWeek)}</td><td data-label="${t('d.colInstr')}">${esc(U.loc(r.patientInstructions)) || '—'}</td></tr>`).join('')}</tbody></table>`;

  function progCard(p) {
    const mine = p.createdByProfessionalId === me(), rxs = calc.rxOf(p), editable = mine && p.status !== 'completed';
    return `<article class="card"><div class="page-head"><div><h3>${esc(U.loc(p.title))} <span class="chip chip-${p.status === 'active' ? 'ok' : p.status === 'paused' ? 'paused' : ''}">${t('pstatus.' + p.status)}</span></h3>
      <p class="muted">${t('d.by', { name: esc(q.name(p.createdByProfessionalId)) })} · ${t('d.dates', { date: h.date(p.startDate) })}${p.endDate ? ' ' + t('d.until', { date: h.date(p.endDate) }) : ''}</p></div>
      <div class="toolbar">${editable ? `<button type="button" class="btn" data-action="editProgram" data-id="${p.id}">${t('d.edit')}</button>${p.status === 'active' ? `<button type="button" class="btn" data-action="programStatus" data-id="${p.id}" data-status="paused">${t('d.pause')}</button>` : `<button type="button" class="btn" data-action="programStatus" data-id="${p.id}" data-status="active">${t('d.resume')}</button>`}<button type="button" class="btn" data-action="programStatus" data-id="${p.id}" data-status="completed">${t('d.complete')}</button>` : mine ? '' : `<small class="muted">${t('d.managedBy', { name: esc(q.name(p.createdByProfessionalId)) })}</small>`}</div></div>
      <details ${p.status === 'active' ? 'open' : ''}><summary>${t('d.colRx')} (${h.num(rxs.length)})</summary>${rxTable(rxs)}</details></article>`;
  }

  V.patient = params => {
    const pid = params.id;
    if (!myIds().includes(pid)) return h.empty(t('d.noAccess'));
    const pat = q.patient(pid), u = q.user(pid), age = Math.floor((Date.now() - new Date(pat.dateOfBirth)) / 31557600000);
    const tabs = [['overview', 'd.tabOverview'], ['history', 'd.tabHistory'], ['notes', 'd.tabNotes'], ['messages', 'd.tabMessages']];
    let body = '';
    if (ui.profileTab === 'overview') {
      const progs = HP.state.programs.filter(p => p.patientId === pid).sort((a, b) => (a.startDate < b.startDate ? 1 : -1)), a = calc.adherence(pid, ui.period);
      body = `<div class="toolbar"><button type="button" class="btn btn-primary" data-action="newProgram" data-id="${pid}">${t('d.newProgram')}</button></div>
        ${progs.length ? progs.map(progCard).join('') : h.empty(t('d.noPrograms'))}
        <h2>${t('d.adherence')}</h2>${periodSeg()}<section class="card">
        ${a.rate == null ? `<p class="muted">${t('d.noRate')}</p>` : `<p><strong>${t('d.rate')}: ${h.num(a.rate)}%</strong></p><div class="bar" role="img" aria-label="${h.num(a.rate)}%"><span style="width:${a.rate}%"></span></div><p class="muted"><small>${t('d.rateHelp')}</small></p>`}
        <p>${HP.STATUSES.map(s => `${h.chip(s)} <strong>${h.num(a.counts[s])}</strong>`).join(' &nbsp; ')} &nbsp; <span class="chip">${t('d.notRecorded')} <strong>${h.num(a.notRecorded)}</strong></span></p></section>`;
    } else if (ui.profileTab === 'history') {
      const from = U.addDays(U.today(), -(ui.period - 1)), recs = calc.records(pid).filter(r => r.date >= from);
      const groups = {}; recs.forEach(r => { const k = q.rx(r.prescriptionId) ? q.rx(r.prescriptionId).exerciseId : '?'; (groups[k] = groups[k] || { completed: 0, partial: 0, skipped: 0, unable: 0 })[r.status]++; });
      body = `${periodSeg()}<p class="banner">${t('d.patientReported')}</p>
        <h2>${t('d.byEx')}</h2>${Object.keys(groups).length ? `<div class="card"><ul class="list">${Object.keys(groups).map(k => `<li class="row"><strong>${k === '?' ? t('d.removedEx') : esc(U.loc(q.ex(k).name))}</strong><span>${HP.STATUSES.map(s => `${h.chip(s)} ${h.num(groups[k][s])}`).join(' &nbsp; ')}</span></li>`).join('')}</ul></div>` : h.empty(t('d.noRecords'))}
        <h2>${t('d.tabHistory')}</h2>${recs.length ? `<table class="table"><thead><tr><th>${t('d.colDate')}</th><th>${t('d.colEx')}</th><th>${t('d.colStatus')}</th><th>${t('d.colDiff')}</th><th>${t('d.colDisc')}</th><th>${t('d.colNote')}</th></tr></thead><tbody>${recs.slice(0, 60).map(r => `<tr><td data-label="${t('d.colDate')}">${h.date(r.date)}</td><td data-label="${t('d.colEx')}">${exOfRx(r.prescriptionId)}</td><td data-label="${t('d.colStatus')}">${h.chip(r.status)}</td><td data-label="${t('d.colDiff')}">${r.difficulty != null ? h.num(r.difficulty) + '/' + h.num(5) : '—'}</td><td data-label="${t('d.colDisc')}">${r.discomfort != null ? h.num(r.discomfort) + '/' + h.num(10) : '—'}</td><td data-label="${t('d.colNote')}">${esc(U.loc(r.note)) || '—'}</td></tr>`).join('')}</tbody></table>` : h.empty(t('d.noRecords'))}`;
    } else if (ui.profileTab === 'notes') {
      const notes = HP.state.professionalNotes.filter(n => n.patientId === pid && n.professionalId === me()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      body = `<h2>${t('d.notes')}</h2><p class="banner">${t('d.notesDemo')}</p>
        <form class="card" data-submit="addNote" data-patient="${pid}"><label class="sr-only" for="note-body">${t('d.notesAdd')}</label><textarea id="note-body" name="body" rows="3" required placeholder="${esc(t('d.notesPh'))}"></textarea><div class="toolbar"><button class="btn btn-primary" type="submit">${t('d.notesAdd')}</button></div></form>
        ${notes.length ? notes.map(n => `<div class="card"><small class="muted">${h.time(n.createdAt)}</small><p>${esc(U.loc(n.body))}</p></div>`).join('') : h.empty(t('d.notesEmpty'))}`;
    } else {
      body = HP.chat.html(pid, me());
    }
    return `<button type="button" class="btn btn-quiet" data-action="nav" data-view="patients">${t('ex.back')}</button>
      <section class="card"><h1>${esc(q.name(pid))}</h1><p class="muted">${t('d.age', { n: h.num(age) })} · <bdi dir="ltr">${esc(u.email)}</bdi></p>
      <p><strong>${t('d.connected')}:</strong> ${pat.connectedProfessionalIds.map(id => `<span class="chip">${esc(q.name(id))} · ${t('prof.' + q.pro(id).profession)}</span>`).join(' ')}</p></section>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" class="tab" role="tab" data-action="profileTab" data-tab="${k}" aria-selected="${ui.profileTab === k}">${t(l)}</button>`).join('')}</div>${body}`;
  };
  const periodSeg = () => `<div class="seg" role="group" aria-label="${t('d.adherence')}">${[7, 14, 30].map(n => `<button type="button" class="seg-btn" data-action="period" data-n="${n}" aria-pressed="${ui.period === n}">${t('d.period', { n: h.num(n) })}</button>`).join('')}</div>`;
  A.profileTab = el => { ui.profileTab = el.dataset.tab; HP.render(); };
  A.period = el => { ui.period = Number(el.dataset.n); HP.render(); };
  A.addNote = form => {
    const body = new FormData(form).get('body').trim(); if (!body) return;
    HP.state.professionalNotes.push({ id: 'n-' + Date.now(), patientId: form.dataset.patient, professionalId: me(), body, createdAt: new Date().toISOString() });
    HP.render();
  };
  A.programStatus = el => {
    const m = { kind: 'confirm', msg: t('confirm.' + el.dataset.status), run: 'programStatus', id: el.dataset.id, status: el.dataset.status };
    if (m.status === 'active') HP.do.programStatus(m); else HP.openModal(m);
  };
  HP.do.programStatus = m => {
    const p = q.program(m.id); p.status = m.status;
    if (m.status === 'active') delete p.endDate; else p.endDate = U.today();
    HP.render();
  };

  /* ---------- library ---------- */
  V.library = () => HP.exercises.render();

  /* ---------- program builder ---------- */
  function openBuilder(patientId, extra) {
    ui.builder = Object.assign({ patientId, programId: null, title: '', description: '', items: [], q: '', cat: '', preview: false, errors: [] }, extra || {});
    HP.go('builder');
  }
  A.newProgram = el => openBuilder(el.dataset.id);
  A.editProgram = el => {
    const p = q.program(el.dataset.id);
    openBuilder(p.patientId, {
      programId: p.id, title: U.loc(p.title), description: U.loc(p.description),
      items: calc.rxOf(p).map(r => ({ rxId: r.id, exerciseId: r.exerciseId, sets: r.sets ?? '', repetitions: r.repetitions ?? '', holdSeconds: r.holdSeconds ?? '', restSeconds: r.restSeconds ?? '', durationMinutes: r.durationMinutes ?? '', days: r.daysOfWeek.slice(), patientInstructions: U.loc(r.patientInstructions), precautions: U.loc(r.precautions) }))
    });
  };

  const FIELDS = [['sets', 'b.sets'], ['repetitions', 'b.reps'], ['holdSeconds', 'b.hold'], ['restSeconds', 'b.rest'], ['durationMinutes', 'b.duration']];
  const itemHtml = (it, n, last) => {
    const ex = q.ex(it.exerciseId), nm = esc(U.loc(ex.name));
    return `<article class="card item"><header><strong>${nm}</strong><span class="toolbar"><button type="button" class="btn btn-quiet" data-action="bMove" data-i="${n}" data-d="-1" ${n === 0 ? 'disabled' : ''} aria-label="${esc(t('b.up'))}">↑</button><button type="button" class="btn btn-quiet" data-action="bMove" data-i="${n}" data-d="1" ${last ? 'disabled' : ''} aria-label="${esc(t('b.down'))}">↓</button><button type="button" class="btn btn-quiet" data-action="bRemove" data-i="${n}">${t('b.remove')}</button></span></header>
      <div class="fields">${FIELDS.map(([f, l]) => `<div class="field"><label for="i${n}-${f}">${t(l)}</label><input id="i${n}-${f}" inputmode="numeric" data-input="bItem" data-i="${n}" data-f="${f}" value="${esc(it[f])}"></div>`).join('')}</div>
      <fieldset class="field"><legend>${t('b.days')}</legend><div class="toolbar">${h.weekOrder().map(d => `<button type="button" class="day-chip" data-action="bDay" data-i="${n}" data-d="${d}" aria-pressed="${it.days.includes(d)}">${h.day(d)}</button>`).join('')}<button type="button" class="btn btn-quiet" data-action="bDaily" data-i="${n}">${t('b.every')}</button></div></fieldset>
      <div class="field"><label for="i${n}-pi">${t('b.instr')}</label><textarea id="i${n}-pi" rows="2" data-input="bItem" data-i="${n}" data-f="patientInstructions">${esc(it.patientInstructions)}</textarea></div>
      <div class="field"><label for="i${n}-pc">${t('b.prec')}</label><textarea id="i${n}-pc" rows="2" data-input="bItem" data-i="${n}" data-f="precautions">${esc(it.precautions)}</textarea></div></article>`;
  };

  function editHtml(B) {
    const list = HP.exercises.filter(B.q, B.cat, '');
    return `${B.errors.length ? `<div class="errors" role="alert"><strong>${t('b.errors')}</strong><ul>${B.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
      <div class="builder"><section class="card"><h2 style="margin-top:0">${t('b.library')}</h2>
        <div class="toolbar"><label class="sr-only" for="b-q">${t('b.search')}</label><input id="b-q" type="search" data-input="bSearch" value="${esc(B.q)}" placeholder="${esc(t('b.search'))}"><label class="sr-only" for="b-c">${t('lib.all')}</label><select id="b-c" data-change="bCat"><option value="">${t('lib.all')}</option>${HP.CATEGORIES.map(c => `<option value="${c}" ${B.cat === c ? 'selected' : ''}>${t('cat.' + c)}</option>`).join('')}</select></div>
        <ul class="list">${list.map(x => { const added = B.items.some(i => i.exerciseId === x.id); return `<li class="row"><span><strong>${esc(U.loc(x.name))}</strong><br><small class="muted">${t('cat.' + x.category)} · ${t('area.' + x.bodyArea)}</small></span><button type="button" class="btn" data-action="bAdd" data-id="${x.id}" ${added ? 'disabled' : ''}>${added ? t('b.added') : t('b.add')}</button></li>`; }).join('') || `<li>${h.empty(t('lib.none'))}</li>`}</ul></section>
      <section><div class="card"><div class="field"><label for="b-title">${t('b.title')}</label><input id="b-title" data-input="bProg" data-f="title" value="${esc(B.title)}"></div>
        <div class="field"><label for="b-desc">${t('b.desc')}</label><textarea id="b-desc" rows="2" data-input="bProg" data-f="description">${esc(B.description)}</textarea></div><p class="muted"><small>${t('b.note')}</small></p></div>
        <h2>${t('b.items')}</h2>${B.items.length ? B.items.map((it, n) => itemHtml(it, n, n === B.items.length - 1)).join('') : h.empty(t('b.noItems'))}
        <div class="toolbar"><button type="button" class="btn btn-primary" data-action="bPreview">${t('b.preview')}</button></div></section></div>`;
  }

  function previewHtml(B) {
    return `<section class="card"><h2 style="margin-top:0">${esc(B.title)}</h2><p>${esc(B.description)}</p><p class="muted">${t('d.by', { name: esc(q.name(me())) })}</p>
      ${B.items.map(it => `<div class="row"><span><strong>${esc(U.loc(q.ex(it.exerciseId).name))}</strong><br><small class="muted">${h.params({ sets: Number(U.digits(it.sets)) || 0, repetitions: Number(U.digits(it.repetitions)) || 0, holdSeconds: Number(U.digits(it.holdSeconds)) || 0, restSeconds: Number(U.digits(it.restSeconds)) || 0, durationMinutes: Number(U.digits(it.durationMinutes)) || 0 })} · ${h.days(it.days)}</small>${it.patientInstructions ? `<br>${esc(it.patientInstructions)}` : ''}${it.precautions ? `<br>⚠ ${esc(it.precautions)}` : ''}</span></div>`).join('')}</section>
      <div class="toolbar"><button type="button" class="btn" data-action="bBack">${t('b.back')}</button><button type="button" class="btn btn-primary" data-action="bSave">${B.programId ? t('b.save') : t('b.assign')}</button></div>`;
  }

  V.builder = () => {
    const B = ui.builder;
    if (!B) return V.patients();
    const name = esc(q.name(B.patientId));
    return `<div class="page-head"><h1>${t(B.programId ? 'b.edit' : 'b.new', { name })}</h1><button type="button" class="btn btn-quiet" data-action="nav" data-view="patient" data-id="${B.patientId}">${t('b.cancel')}</button></div>${B.preview ? previewHtml(B) : editHtml(B)}`;
  };

  A.bSearch = el => { ui.builder.q = el.value; HP.render(); };
  A.bCat = el => { ui.builder.cat = el.value; HP.render(); };
  A.bProg = el => { ui.builder[el.dataset.f] = el.value; };
  A.bItem = el => { ui.builder.items[+el.dataset.i][el.dataset.f] = el.value; };
  A.bAdd = el => { ui.builder.items.push({ rxId: null, exerciseId: el.dataset.id, sets: '', repetitions: '', holdSeconds: '', restSeconds: '', durationMinutes: '', days: [], patientInstructions: '', precautions: '' }); HP.render(); };
  A.bRemove = el => { ui.builder.items.splice(+el.dataset.i, 1); HP.render(); };
  A.bMove = el => { const a = ui.builder.items, i = +el.dataset.i, j = i + Number(el.dataset.d); [a[i], a[j]] = [a[j], a[i]]; HP.render(); };
  A.bDay = el => { const it = ui.builder.items[+el.dataset.i], d = Number(el.dataset.d), k = it.days.indexOf(d); if (k > -1) it.days.splice(k, 1); else it.days.push(d); HP.render(); };
  A.bDaily = el => { ui.builder.items[+el.dataset.i].days = [0, 1, 2, 3, 4, 5, 6]; HP.render(); };
  A.bBack = () => { ui.builder.preview = false; HP.render(); };
  A.bPreview = () => {
    const B = ui.builder, errs = [];
    if (!B.title.trim()) errs.push(t('err.title'));
    if (!B.items.length) errs.push(t('err.items'));
    B.items.forEach(it => {
      const nm = U.loc(q.ex(it.exerciseId).name), vals = FIELDS.map(([f]) => U.digits(it[f]).trim());
      if (vals.some(v => v !== '' && !/^\d+$/.test(v))) errs.push(t('err.num', { name: nm }));
      else if (vals.every(v => v === '' || Number(v) === 0)) errs.push(t('err.params', { name: nm }));
      if (!it.days.length) errs.push(t('err.days', { name: nm }));
    });
    B.errors = errs; B.preview = !errs.length;
    HP.render(); window.scrollTo(0, 0);
  };
  A.bSave = () => {
    const B = ui.builder, now = Date.now(), num = v => { const s = U.digits(v).trim(); return s === '' || Number(s) === 0 ? null : Number(s); };
    let prog = B.programId ? q.program(B.programId) : null;
    if (!prog) { prog = { id: 'prog-' + now, patientId: B.patientId, createdByProfessionalId: me(), startDate: U.today(), status: 'active', prescriptionIds: [] }; HP.state.programs.push(prog); }
    prog.title = B.title.trim(); prog.description = B.description.trim();
    const keep = [];
    B.items.forEach((it, i) => {
      const data = { exerciseId: it.exerciseId, sets: num(it.sets), repetitions: num(it.repetitions), holdSeconds: num(it.holdSeconds), restSeconds: num(it.restSeconds), durationMinutes: num(it.durationMinutes), daysOfWeek: it.days.slice().sort((a, b) => a - b), patientInstructions: it.patientInstructions.trim(), precautions: it.precautions.trim(), sortOrder: i + 1, removed: false };
      let r = it.rxId && q.rx(it.rxId);
      if (r) Object.assign(r, data); else { r = Object.assign({ id: `rx-${now}-${i}`, programId: prog.id }, data); HP.state.prescriptions.push(r); }
      keep.push(r.id);
    });
    HP.state.prescriptions.forEach(r => { if (r.programId === prog.id && !keep.includes(r.id)) r.removed = true; });
    prog.prescriptionIds = keep;
    prog.scheduleType = B.items.every(i => i.days.length === 7) ? 'daily' : 'selected-days';
    ui.builder = null; ui.profileTab = 'overview';
    HP.go('patient', { id: B.patientId });
    HP.toast(t(B.programId ? 'd.saved' : 'd.assigned'));
  };
})();