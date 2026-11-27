(function () {
  const HP = window.HP, U = HP.util, h = HP.h, A = HP.actions, ui = HP.ui, q = HP.q, esc = U.esc;
  const t = (k, v) => HP.t(k, v);
  const E = (HP.exercises = {});

  E.filter = (text, cat, area) => {
    const s = (text || '').trim().toLowerCase();
    return HP.state.exerciseLibrary.filter(x => (!cat || x.category === cat) && (!area || x.bodyArea === area) &&
      (!s || [x.name.en, x.name.fa, x.description.en, x.description.fa, x.tags.join(' ')].join(' ').toLowerCase().includes(s)));
  };

  E.media = ex => `<div class="media" role="img" aria-label="${esc(t('ex.media'))}: ${esc(U.loc(ex.name))}"><span class="media-play" aria-hidden="true">▶</span><span>${t('ex.media')}</span><small>${esc(U.loc(ex.name))}</small></div>`;

  E.render = () => {
    const list = E.filter(ui.libQ, ui.libCat, ui.libArea);
    const groups = HP.CATEGORIES.map(c => ({ c, items: list.filter(x => x.category === c) })).filter(g => g.items.length);
    return `<h1>${t('lib.title')}</h1><p class="muted">${t('lib.note')}</p>
      <div class="toolbar"><label class="sr-only" for="lib-q">${t('lib.search')}</label><input id="lib-q" type="search" data-input="libSearch" value="${esc(ui.libQ)}" placeholder="${esc(t('lib.search'))}">
        <label class="sr-only" for="lib-a">${t('lib.area')}</label><select id="lib-a" data-change="libArea"><option value="">${t('lib.areaAll')}</option>${HP.AREAS.map(a => `<option value="${a}" ${ui.libArea === a ? 'selected' : ''}>${t('area.' + a)}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="${t('lib.all')}">${['', ...HP.CATEGORIES].map(c => `<button type="button" class="seg-btn" data-action="libCat" data-cat="${c}" aria-pressed="${ui.libCat === c}">${c ? t('cat.' + c) : t('lib.all')}</button>`).join('')}</div></div>
      ${groups.length ? groups.map(g => `<h2>${t('cat.' + g.c)}</h2><div class="grid2">${g.items.map(x => `<article class="card"><h3>${esc(U.loc(x.name))}</h3><p class="muted">${t('area.' + x.bodyArea)}</p><p>${esc(U.loc(x.description))}</p><button type="button" class="btn" data-action="exDetail" data-id="${x.id}">${t('lib.details')}</button></article>`).join('')}</div>`).join('') : h.empty(t('lib.none'))}`;
  };

  HP.modals.exercise = m => {
    const x = q.ex(m.id);
    return {
      title: U.loc(x.name),
      body: `${E.media(x)}<p class="muted">${t('cat.' + x.category)} · ${t('area.' + x.bodyArea)}</p><p>${esc(U.loc(x.description))}</p><h3>${t('ex.instructions')}</h3><p>${esc(U.loc(x.instructions))}</h3></p><h3>${t('ex.precautions')}</h3><p>${esc(U.loc(x.precautions))}</p><p class="banner">${t('lib.note')}</p>`
    };
  };

  A.libSearch = el => { ui.libQ = el.value; HP.render(); };
  A.libCat = el => { ui.libCat = el.dataset.cat; HP.render(); };
  A.libArea = el => { ui.libArea = el.value; HP.render(); };
  A.exDetail = el => HP.openModal({ kind: 'exercise', id: el.dataset.id });
})();