/* هدى — home dashboard */
(function () {
  'use strict';
  const H = window.Huda;
  const PT = window.PrayerTimes;

  const AYAT = [
    [2, 286], [3, 139], [13, 28], [65, 3], [94, 5], [2, 152], [8, 46], [39, 53],
    [40, 60], [7, 199], [31, 17], [29, 69], [16, 97], [93, 5], [55, 13], [2, 45],
    [3, 200], [41, 30], [49, 13], [17, 80], [20, 114], [6, 162], [1, 6], [112, 1]
  ];

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'طاب سهرك';
    if (h < 12) return 'صباح الخير';
    if (h < 17) return 'نهارك سعيد';
    if (h < 20) return 'مساء الخير';
    return 'مساء الخير';
  }

  function renderPrayerCard() {
    const box = document.getElementById('prayerCard');
    const loc = H.location();

    if (!loc) {
      box.innerHTML =
        '<div class="card">' +
        '<p class="card-title">مواقيت الصلاة</p>' +
        '<p style="margin:0 0 12px;font-size:15px">حدّد موقعك مرة واحدة، وتبقى المواقيت محفوظة وتعمل بدون إنترنت.</p>' +
        '<div class="row"><button class="btn primary" id="useGeo">' + H.icon('location') + ' استخدم موقعي</button>' +
        '<a class="btn ghost" href="prayer.html">اختيار مدينة</a></div></div>';
      box.querySelector('#useGeo').addEventListener('click', async function () {
        this.disabled = true;
        this.textContent = 'جارٍ التحديد…';
        try {
          const p = await H.geo();
          H.setLocation({ lat: p.lat, lon: p.lon, name: 'موقعي الحالي', source: 'gps' });
          renderPrayerCard();
        } catch (e) {
          H.toast(e.message);
          this.disabled = false;
          this.innerHTML = H.icon('location') + ' استخدم موقعي';
        }
      });
      return;
    }

    const method = PT.method(H.store.get('method', 'egypt'));
    const opts = { method, asr: H.store.get('asr', 'shafi') };
    const now = new Date();
    const r = PT.nextAcrossDays(loc.lat, loc.lon, opts, now);
    const nextTime = r.next.time;
    const startTime = r.prev && r.prev.time ? r.prev.time : null;
    const total = startTime ? nextTime - startTime : 0;

    box.innerHTML =
      '<div class="next-prayer">' +
      '<div class="label">الصلاة القادمة · ' + loc.name + '</div>' +
      '<div class="name">' + r.next.name + '</div>' +
      '<div class="countdown" id="cd">--:--</div>' +
      '<div class="at">' + H.fmtTime(nextTime) + '</div>' +
      '<div class="bar"><i id="bar" style="width:0%"></i></div>' +
      '<div class="bar-labels"><span>' + (startTime ? H.fmtTime(startTime) : '') + '</span><span>' + H.fmtTime(nextTime) + '</span></div>' +
      '</div>';

    const cd = box.querySelector('#cd');
    const bar = box.querySelector('#bar');
    function tick() {
      const left = nextTime - new Date();
      cd.textContent = left > 0 ? H.fmtDuration(left) : 'الآن';
      if (total > 0) {
        const done = Math.min(1, Math.max(0, (new Date() - startTime) / total));
        bar.style.width = (done * 100).toFixed(1) + '%';
      }
      if (left <= 0) { renderPrayerCard(); }
    }
    tick();
    clearInterval(window._homeTick);
    window._homeTick = setInterval(tick, 1000);
  }

  function renderResume() {
    const last = H.store.get('lastRead', null);
    const box = document.getElementById('resumeCard');
    if (!last || !window.HUDA_QURAN) { box.innerHTML = ''; return; }
    const s = window.HUDA_QURAN.surahs[last.s - 1];
    if (!s) { box.innerHTML = ''; return; }
    box.innerHTML =
      '<a class="card resume" href="quran.html?s=' + last.s + '&a=' + last.a + '">' +
      '<span class="badge">' + last.s + '</span>' +
      '<span class="row" style="flex:1"><span><span style="font-weight:700;display:block">متابعة القراءة</span>' +
      '<span class="tiny muted">' + s.name + ' · الآية ' + last.a + '</span></span></span>' +
      H.icon('back') + '</a>';
  }

  function renderAyah() {
    if (!window.HUDA_QURAN) return;
    const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    const pick = AYAT[day % AYAT.length];
    const surah = window.HUDA_QURAN.surahs[pick[0] - 1];
    const text = window.HUDA_QURAN.text[pick[0] - 1][pick[1] - 1];
    if (!surah || !text) return;
    document.getElementById('ayahCard').innerHTML =
      '<div class="card ayah-card"><p class="card-title">آية اليوم</p>' +
      '<p class="ayah-text">' + text + '</p>' +
      '<p class="ayah-ref">سورة ' + surah.name + ' · الآية ' + pick[1] + '</p>' +
      '<a class="btn ghost tiny" style="margin-top:10px" href="quran.html?s=' + pick[0] + '&a=' + pick[1] + '">اقرأ في المصحف</a></div>';
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('index.html');
    H.registerSW();
    document.getElementById('greet').textContent = greeting() + '، عبد الرحمن';
    document.getElementById('hijri').textContent = H.hijri() + ' · ' + H.gregorian();
    ['book', 'prayer', 'beads', 'compass', 'radio', 'counter'].forEach(function (k) {
      const el = document.getElementById('i-' + k);
      if (el) el.innerHTML = H.icon(k);
    });
    renderPrayerCard();
    renderResume();
    renderAyah();
  });
})();
