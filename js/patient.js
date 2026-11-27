(function () {
  const HP = window.HP, U = HP.util, q = HP.q, h = HP.h, calc = HP.calc, A = HP.actions, ui = HP.ui, esc = U.esc;
  const t = (k, v) => HP.t(k, v);
  const P = (HP.patient = {}), V = {};
  P.render = (view, params) => (V[view] || V.dashboard)(params || {});
  const uid = () => HP.state.currentUserId;
  const exName = rx => esc(U.loc(q.ex(rx.exerciseId).name));
  const doneCount = (d, list) => list.filter(i => { const r = calc.record(i.rx.id, d); return r && r.status === 'completed'; }).length;

  const exCard = (i, date) => {
    const rx = i.rx, ex = q.ex(rx.exerciseId), rec = calc.record(rx.id, date);
    return `<button type="button" class="card ex-card" data-action="nav" data-view="exercise" data-id="${rx.id}" data-date="${date}">
      <span class="ex-main"><span class="ex-name">${exName(rx)}</span><span class="muted">${t('cat.' + ex.category)} · ${t('area.' + ex.bodyArea)}</span><span class="muted">${h.params(rx)}</span></span>
      <span class="ex-side">${rec ? h.chip(rec.status) : `<span class="chip">${t('status.none')}</span>`}</span></button>`;
  };

  const weekStrip = sel => `<div class="week">${calc.weekDates().map(d => {
    const l = calc.scheduled(uid(), d, true), n = l.filter(i => { const r = calc.record(i.rx.id, d); return r && (r.status === 'completed' || r.status === 'partial'); }).length;
    return `<button type="button" class="day-pill" data-action="planDay" data-date="${d}" aria-pressed="${d === sel}"><small>${h.day(U.dow(d))}</small><strong>${h.dayNum(d)}</strong><small>${l.length ? `${h.num(n)}/${h.num(l.length)}` : '—'}</small></button>`;
  }).join('')}</div>`;

  V.dashboard = () => {
    const T = U.today(), list = calc.scheduled(uid(), T, true), n = doneCount(T, list), s = calc.streak(uid());
    const first = U.loc(q.me().name).split(' ')[0];
    const msg = !list.length ? '' : n === list.length ? t('p.allDone') : n > 0 ? t('p.goodStart') : t('p.ready');
    const ms = calc.milestones(uid()).filter(m => m.earned).pop();
    const hasProg = HP.state.programs.some(p => p.patientId === uid() && p.status === 'active');
    const pros = q.patient(uid()).connectedProfessionalIds;
    return `<section class="card hero"><div><h1>${t('p.hello', { name: esc(first) })}</h1><p class="muted">${h.date(T, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${msg ? `<p>${msg}</p>` : ''}</div>${list.length ? h.ring(n, list.length, t('p.progressOf', { done: n, total: list.length })) : ''}</section>
      <h2>${t('p.todayRoutine')}</h2>${list.length ? `<div class="stack">${list.map(i => exCard(i, T)).join('')}</div>` : h.empty(hasProg ? t('p.restDay') : t('p.noProgram'))}
      <h2>${t('p.thisWeek')}</h2>${weekStrip(T)}
      <div class="grid2" style="margin-top:1rem">
        <section class="card"><h3>${t('p.streak')}</h3><p>${s.run ? t('p.run', { n: h.num(s.run) }) : t('p.freshStart')}</p>${s.best ? `<p class="muted">${t('p.best', { n: h.num(s.best) })}</p>` : ''}${ms ? `<p><span aria-hidden="true">★</span> <strong>${t('ms.' + ms.id)}</strong></p>` : ''}</section>
        <section class="card"><h3>${t('p.careTeam')}</h3><ul class="list">${pros.map(id => `<li class="row"><span><strong>${esc(q.name(id))}</strong><br><small class="muted">${t('prof.' + q.pro(id).profession)}</small></span><button type="button" class="btn" data-action="nav" data-view="messages" data-id="${id}">${t('p.message')}</button></li>`).join('')}</ul></section>
      </div>`;
  };

  A.planDay = el => { ui.planDate = el.dataset.date; HP.go('plan'); };

  V.plan = () => {
    const T = U.today(), sel = ui.planDate || T, list = calc.scheduled(uid(), sel, true);
    const progs = HP.state.programs.filter(p => p.patientId === uid() && p.status === 'active');
    return `<h1>${t('plan.title')}</h1>
      <h2>${t('plan.programs')}</h2>${progs.length ? progs.map(p => `<div class="card"><h3>${esc(U.loc(p.title))}</h3><p class="muted">${t('p.assignedBy', { name: esc(q.name(p.createdByProfessionalId)) })} · ${t('plan.since', { date: h.date(p.startDate) })}</p></div>`).join('') : h.empty(t('p.noProgram'))}
      <h2>${t('plan.week')}</h2>${weekStrip(sel)}
      <h2>${t('plan.day', { date: h.date(sel, { weekday: 'long', day: 'numeric', month: 'long' }) })}</h2>
      ${list.length ? `<div class="stack">${list.map(i => exCard(i, sel)).join('')}</div>` : h.empty(t('p.restDay'))}`;
  };

  V.exercise = params => {
    const T = U.today(), rx = q.rx(params.id), date = params.date || T;
    const prog = rx && q.program(rx.programId);
    if (!rx || prog.patientId !== uid()) return `<button class="btn btn-quiet" data-action="nav" data-view="dashboard">${t('ex.back')}</button>${h.empty(t('ex.notFound'))}`;
    const ex = q.ex(rx.exerciseId), rec = calc.record(rx.id, date), can = date <= T;
    const diffOpts = ['', 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${rec && rec.difficulty === n ? 'selected' : ''}>${n === '' ? t('ex.skip') : t('d.' + n)}</option>`).join('');
    const discOpts = ['', ...Array.from({ length: 11 }, (_, i) => i)].map(n => `<option value="${n}" ${rec && rec.discomfort === n ? 'selected' : ''}>${n === '' ? t('ex.skip') : n === 0 ? t('disc.0') : n === 10 ? t('disc.10') : h.num(n)}</option>`).join('');
    const instr = U.loc(rx.patientInstructions), prec = [U.loc(ex.precautions), U.loc(rx.precautions)].filter(Boolean);
    return `<button type="button" class="btn btn-quiet" data-action="nav" data-view="dashboard">${t('ex.back')}</button>
      <h1>${exName(rx)}</h1><p class="muted">${t('cat.' + ex.category)} · ${t('area.' + ex.bodyArea)}${date !== T ? ` · ${t('ex.forDate', { date: h.date(date) })}` : ''}</p>
      ${HP.exercises.media(ex)}
      <section class="card"><h3>${t('ex.prescribed')}</h3><p><strong>${h.params(rx)}</strong></p><p class="muted">${h.days(rx.daysOfWeek)} · ${t('p.assignedBy', { name: esc(q.name(prog.createdByProfessionalId)) })} · ${esc(U.loc(prog.title))}</p></section>
      <section class="card"><h3>${t('ex.about')}</h3><p>${esc(U.loc(ex.description))}</p><h3>${t('ex.instructions')}</h3><p>${esc(U.loc(ex.instructions))}</p>${instr ? `<h3>${t('ex.fromPro')}</h3><p>${esc(instr)}</p>` : ''}</section>
      ${prec.length ? `<section class="card"><h3>${t('ex.precautions')}</h3>${prec.map(p => `<p>⚠ ${esc(p)}</p>`).join('')}</section>` : ''}
      <form class="card" data-submit="saveRecord" data-rx="${rx.id}" data-date="${date}"><h2 style="margin-top:0">${t('ex.record')}</h2>
        ${can ? '' : `<p class="banner">${t('ex.future')}</p>`}
        <fieldset class="status-set" ${can ? '' : 'disabled'}><legend>${t('ex.status')}</legend>${HP.STATUSES.map(s => `<label class="radio-card"><input type="radio" name="status" value="${s}" ${rec && rec.status === s ? 'checked' : ''}> ${h.chip(s)}</label>`).join('')}</fieldset>
        <div class="field"><label for="f-diff">${t('ex.difficulty')}</label><select id="f-diff" name="difficulty" ${can ? '' : 'disabled'}>${diffOpts}</select></div>
        <div class="field"><label for="f-disc">${t('ex.discomfort')}</label><select id="f-disc" name="discomfort" ${can ? '' : 'disabled'}>${discOpts}</select></div>
        <div class="field"><label for="f-note">${t('ex.note')}</label><textarea id="f-note" name="note" rows="3" maxlength="500" ${can ? '' : 'disabled'}>${esc(rec ? U.loc(rec.note) : '')}</textarea></div>
        <p class="muted"><small>${t('ex.selfReport')}</small></p>
        <div class="toolbar"><button class="btn btn-primary" type="submit" ${can ? '' : 'disabled'}>${rec ? t('ex.update') : t('ex.save')}</button>${rec ? `<button type="button" class="btn" data-action="clearRecord" data-rx="${rx.id}" data-date="${date}">${t('ex.clear')}</button><span class="chip chip-ok" role="status">${t('ex.savedAt', { time: h.time(rec.updatedAt) })}</span>` : ''}</div>
      </form>`;
  };

  A.saveRecord = form => {
    const fd = new FormData(form), status = fd.get('status'), rx = q.rx(form.dataset.rx), date = form.dataset.date;
    if (!status) { HP.toast(t('err.pickStatus')); return; }
    const num = v => (v === '' || v == null ? null : Number(v));
    const rec = { id: `cr-${rx.id}-${date}`, patientId: uid(), programId: rx.programId, prescriptionId: rx.id, date, status, difficulty: num(fd.get('difficulty')), discomfort: num(fd.get('discomfort')), note: (fd.get('note') || '').trim(), updatedAt: new Date().toISOString() };
    const i = HP.state.completionRecords.findIndex(r => r.id === rec.id);
    if (i > -1) HP.state.completionRecords[i] = rec; else HP.state.completionRecords.push(rec);
    HP.render(); HP.toast(t('saved'));
  };
  A.clearRecord = el => {
    HP.state.completionRecords = HP.state.completionRecords.filter(r => !(r.prescriptionId === el.dataset.rx && r.date === el.dataset.date));
    HP.render(); HP.toast(t('cleared'));
  };

  V.progress = () => {
    const T = U.today(), a14 = calc.adherence(uid(), 14), a30 = calc.adherence(uid(), 30), s = calc.streak(uid());
    let tot = 0, dn = 0;
    calc.weekDates().filter(d => d <= T).forEach(d => { const l = calc.scheduled(uid(), d, true); tot += l.length; dn += doneCount(d, l); });
    const recent = calc.records(uid()).slice(0, 8);
    return `<h1>${t('pr.title')}</h1>
      <section class="card hero"><div><h3>${t('p.thisWeek')}</h3><p>${t('pr.weekText', { done: h.num(dn), total: h.num(tot) })}</p><p class="muted">${s.run ? t('p.run', { n: h.num(s.run) }) : t('p.freshStart')} · ${t('p.best', { n: h.num(s.best) })}</p></div>${h.ring(dn, tot, t('pr.weekText', { done: dn, total: tot }))}</section>
      <div class="grid2"><section class="card"><h3>${t('pr.last14')}</h3><div class="bars">${a14.per.map(p => `<div class="bar-col" role="img" aria-label="${esc(t('pr.bar', { date: h.date(p.date), done: h.num(p.done), total: h.num(p.sched) }))}"><span class="bar-fill" style="height:${p.sched ? Math.round((p.done * 85) / p.sched) : 0}%"></span><small aria-hidden="true">${h.dayNum(p.date)}</small></div>`).join('')}</div></section>
      <section class="card"><h3>${t('pr.counts')}</h3><ul class="list">${HP.STATUSES.map(st => `<li class="row">${h.chip(st)}<strong>${h.num(a30.counts[st])}</strong></li>`).join('')}</ul></section></div>
      <h2>${t('pr.milestones')}</h2><section class="card">${calc.milestones(uid()).map(m => `<div class="ms ${m.earned ? 'on' : ''}"><span class="star" aria-hidden="true">${m.earned ? '★' : '☆'}</span><div><strong>${t('ms.' + m.id)}</strong><br><small class="muted">${t('ms.' + m.id + '.d')} · ${m.earned ? t('ms.earned') : t('ms.progress', { v: h.num(Math.min(m.v, m.n)), n: h.num(m.n) })}</small></div></div>`).join('')}</section>
      <h2>${t('pr.recent')}</h2>${recent.length ? `<section class="card"><ul class="list">${recent.map(r => `<li class="row"><span><strong>${exName(q.rx(r.prescriptionId))}</strong> <small class="muted">${h.date(r.date)}</small><br>${h.fb(r)}</span>${h.chip(r.status)}</li>`).join('')}</ul></section>` : h.empty(t('pr.empty'))}`;
  };

  A.chatPro = el => { ui.chatPro = el.dataset.id; HP.render(); };
  V.messages = params => {
    const pros = q.patient(uid()).connectedProfessionalIds;
    if (params.id) ui.chatPro = params.id;
    const cur = pros.includes(ui.chatPro) ? ui.chatPro : pros[0];
    return `<h1>${t('msg.title')}</h1><div class="seg" role="group" aria-label="${t('p.careTeam')}">${pros.map(id => `<button type="button" class="seg-btn" data-action="chatPro" data-id="${id}" aria-pressed="${id === cur}">${esc(q.name(id))}</button>`).join('')}</div>${HP.chat.html(uid(), cur)}`;
  };
})();