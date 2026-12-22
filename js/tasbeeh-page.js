/* هدى — tasbeeh counter */
(function () {
  'use strict';
  const H = window.Huda;
  const DHIKR = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ'];
  const TARGETS = [33, 100, 1000];

  let s = H.store.get('tasbeeh', { count: 0, target: 33, dhikr: 0, total: 0 });

  function save() { H.store.set('tasbeeh', s); }

  function render() {
    document.getElementById('count').textContent = s.count;
    document.getElementById('targetHint').textContent = 'الهدف: ' + s.target + ' · ' + DHIKR[s.dhikr];
    document.getElementById('sessionInfo').textContent = 'إجمالي تسبيحاتك اليوم على هذا الجهاز: ' + s.total;
    document.getElementById('dhikrChips').innerHTML = DHIKR.map((d, i) =>
      '<button class="chip' + (i === s.dhikr ? ' active' : '') + '" data-i="' + i + '">' + d + '</button>').join('');
    document.querySelectorAll('.chip').forEach((b) => {
      b.addEventListener('click', function () {
        s.dhikr = Number(this.dataset.i);
        save(); render();
      });
    });
  }

  function tap() {
    s.count += 1;
    s.total += 1;
    if (navigator.vibrate) navigator.vibrate(10);
    if (s.count === s.target) {
      H.toast('بلغت ' + s.target + ' — تقبّل الله');
      if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
    }
    save();
    document.getElementById('count').textContent = s.count;
    document.getElementById('sessionInfo').textContent = 'إجمالي تسبيحاتك اليوم على هذا الجهاز: ' + s.total;
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('more.html');
    H.registerSW();
    render();
    document.getElementById('tapCircle').addEventListener('click', tap);
    document.getElementById('resetBtn').addEventListener('click', function () {
      s.count = 0; save(); render(); H.toast('تم التصفير');
    });
    document.getElementById('minusBtn').addEventListener('click', function () {
      s.count = Math.max(0, s.count - 1); save(); render();
    });
    document.getElementById('targetBtn').addEventListener('click', function () {
      const i = TARGETS.indexOf(s.target);
      s.target = TARGETS[(i + 1) % TARGETS.length];
      save(); render();
    });
  });
})();
