/* هدى — adhkar with per-dhikr counters, saved per day */
(function () {
  'use strict';
  const H = window.Huda;
  const SECTIONS = window.HUDA_ADHKAR.sections;
  let current = H.store.get('adhkarSection', SECTIONS[0].id);

  function dayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function counts(sectionId) {
    const all = H.store.get('adhkarCounts', {});
    const day = dayKey();
    if (!all[day]) all[day] = {};
    if (!all[day][sectionId]) all[day][sectionId] = {};
    return { all, day, data: all[day][sectionId] };
  }

  function bump(sectionId, index, delta) {
    const c = counts(sectionId);
    const cur = c.data[index] || 0;
    const max = section().items[index].r;
    const next = Math.max(0, Math.min(max, cur + delta));
    c.data[index] = next;
    H.store.set('adhkarCounts', c.all);
    return next;
  }

  function section() { return SECTIONS.find((s) => s.id === current) || SECTIONS[0]; }

  function renderChips() {
    document.getElementById('chips').innerHTML = SECTIONS.map((s) =>
      '<button class="chip' + (s.id === current ? ' active' : '') + '" data-id="' + s.id + '">' + s.title + '</button>').join('');
    document.querySelectorAll('.chip').forEach((b) => {
      b.addEventListener('click', function () {
        current = this.dataset.id;
        H.store.set('adhkarSection', current);
        render();
      });
    });
  }

  function render() {
    const s = section();
    const c = counts(current);
    document.getElementById('sectionNote').textContent = s.note || '';
    document.getElementById('list').innerHTML = s.items.map((item, i) => {
      const done = (c.data[i] || 0) >= item.r;
      const pct = Math.min(100, ((c.data[i] || 0) / item.r) * 100);
      return '<div class="card dhikr' + (done ? ' done' : '') + '" data-i="' + i + '">' +
        '<p class="dhikr-text">' + item.t + '</p>' +
        '<div class="dhikr-foot">' +
        '<span class="count-chip num" dir="ltr" data-count="' + i + '">' + (c.data[i] || 0) + ' / ' + item.r + '</span>' +
        '<button class="tap-btn" data-tap="' + i + '">' + (done ? 'تم ✓' : 'اضغط للتسبيح') + '</button>' +
        '</div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
        '</div>';
    }).join('');

    document.querySelectorAll('[data-tap]').forEach((b) => {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        const i = Number(this.dataset.tap);
        const n = bump(current, i, 1);
        updateCard(i, n);
        if (navigator.vibrate) navigator.vibrate(8);
      });
    });
    document.querySelectorAll('.dhikr-text').forEach((t) => {
      t.addEventListener('click', function () {
        const i = Number(this.closest('.dhikr').dataset.i);
        const n = bump(current, i, 1);
        updateCard(i, n);
      });
    });
    updateProgress();
  }

  function updateCard(i, n) {
    const s = section();
    const item = s.items[i];
    const card = document.querySelector('.dhikr[data-i="' + i + '"]');
    if (!card) return;
    const done = n >= item.r;
    card.classList.toggle('done', done);
    card.querySelector('[data-count="' + i + '"]').textContent = n + ' / ' + item.r;
    card.querySelector('.progress i').style.width = Math.min(100, (n / item.r) * 100) + '%';
    card.querySelector('[data-tap]').textContent = done ? 'تم ✓' : 'اضغط للتسبيح';
    updateProgress();
  }

  function updateProgress() {
    const s = section();
    const c = counts(current);
    const total = s.items.length;
    const done = s.items.filter((item, i) => (c.data[i] || 0) >= item.r).length;
    document.getElementById('progressSub').textContent = 'أُكمل ' + done + ' من ' + total + ' ذكرًا';
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('adhkar.html');
    H.registerSW();
    if (!SECTIONS.some((s) => s.id === current)) current = SECTIONS[0].id;
    renderChips();
    render();
    document.getElementById('resetBtn').addEventListener('click', function () {
      const c = counts(current);
      c.data = {};
      const all = H.store.get('adhkarCounts', {});
      all[c.day][current] = {};
      H.store.set('adhkarCounts', all);
      render();
      H.toast('أُعيد تعيين القسم');
    });
  });
})();
