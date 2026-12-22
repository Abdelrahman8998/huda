/* هدى — prayer times page: location, method, countdown, adhan */
(function () {
  'use strict';
  const H = window.Huda;
  const PT = window.PrayerTimes;
  const audio = new Audio('assets/audio/adhan.mp3');

  function opts() {
    return { method: PT.method(H.store.get('method', 'egypt')), asr: H.store.get('asr', 'shafi') };
  }

  /* ---------- location ---------- */
  function renderLocation() {
    const box = document.getElementById('locCard');
    const loc = H.location();
    box.innerHTML =
      '<p class="card-title">الموقع</p>' +
      '<div class="row" style="margin-bottom:10px">' + H.icon('location') +
      '<div><div style="font-weight:700">' + (loc ? loc.name : 'لم يُحدَّد بعد') + '</div>' +
      '<div class="tiny muted">' + (loc ? (loc.lat.toFixed(3) + '° ، ' + loc.lon.toFixed(3) + '°') : 'اختر مدينتك أو استخدم موقعك') + '</div></div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<button class="btn" id="geoBtn">' + H.icon('location') + ' موقعي الحالي</button>' +
      '<button class="btn ghost" id="searchBtn">' + H.icon('search') + ' بحث عن مدينة</button></div>' +
      '<div id="searchBox" hidden style="margin-top:12px">' +
      '<input class="input" id="cityInput" placeholder="اكتب اسم المدينة…" autocomplete="off">' +
      '<ul class="result-list" id="cityResults"></ul></div>';

    box.querySelector('#geoBtn').addEventListener('click', async function () {
      this.disabled = true;
      const old = this.innerHTML;
      this.textContent = 'جارٍ التحديد…';
      try {
        const p = await H.geo();
        H.setLocation({ lat: p.lat, lon: p.lon, name: 'موقعي الحالي', source: 'gps' });
        renderAll();
        H.toast('تم تحديد موقعك');
      } catch (e) {
        H.toast(e.message);
      }
      this.disabled = false;
      this.innerHTML = old;
    });

    box.querySelector('#searchBtn').addEventListener('click', function () {
      const s = box.querySelector('#searchBox');
      s.hidden = !s.hidden;
      if (!s.hidden) box.querySelector('#cityInput').focus();
    });

    const input = box.querySelector('#cityInput');
    const results = box.querySelector('#cityResults');
    let t = null;
    input.addEventListener('input', function () {
      clearTimeout(t);
      const q = input.value.trim();
      if (q.length < 2) { results.innerHTML = ''; return; }
      t = setTimeout(async function () {
        results.innerHTML = '<li><div class="r-meta" style="padding:10px 4px">جارٍ البحث…</div></li>';
        try {
          const list = await H.cities.search(q);
          if (!list.length) {
            results.innerHTML = '<li><div class="r-meta" style="padding:10px 4px">لا نتائج</div></li>';
            return;
          }
          results.innerHTML = list.map((c, i) =>
            '<li><button data-i="' + i + '"><span class="r-name">' + c.name + '</span>' +
            '<span class="r-meta"> ' + [c.admin, c.country].filter(Boolean).join(' · ') + '</span></button></li>').join('');
          results.querySelectorAll('button').forEach((b) => {
            b.addEventListener('click', function () {
              const c = list[Number(this.dataset.i)];
              H.setLocation({ lat: c.lat, lon: c.lon, name: c.name, source: 'search' });
              H.cities.addRecent({ lat: c.lat, lon: c.lon, name: c.name, country: c.country });
              renderAll();
              H.toast('تم اختيار ' + c.name);
            });
          });
        } catch (e) {
          results.innerHTML = '<li><div class="r-meta" style="padding:10px 4px">' + e.message + '</div></li>';
        }
      }, 350);
    });
  }

  /* ---------- times ---------- */
  function renderTimes() {
    const box = document.getElementById('timesCard');
    const loc = H.location();
    if (!loc) {
      box.innerHTML = '<p class="empty">حدّد موقعك أولًا لعرض المواقيت</p>';
      return;
    }
    const times = PT.compute(new Date(), loc.lat, loc.lon, opts());
    const now = new Date();
    const list = PT.ORDER.map((k) => ({ key: k, name: PT.NAMES[k], time: times[k] }));
    const future = list.find((x) => x.time > now);
    const nextKey = future ? future.key : null;
    const currentKey = (function () {
      let cur = null;
      list.forEach((x) => { if (x.time <= now) cur = x.key; });
      return cur;
    })();

    box.innerHTML = '<p class="card-title">مواقيت اليوم · ' + H.gregorian() + '</p><div class="prayer-list">' +
      list.map((x) => {
        const cls = x.key === nextKey ? 'next' : (x.key === currentKey ? 'current' : (x.time < now ? 'passed' : ''));
        return '<div class="prayer-row ' + cls + '"><span class="pname">' + x.name + '</span>' +
          '<span class="spacer"></span><span class="ptime num">' + H.fmtTime(x.time) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="tiny muted" style="margin-top:10px">طريقة الحساب: ' + opts().method.name +
      ' · العصر: ' + (H.store.get('asr', 'shafi') === 'hanafi' ? 'حنفي' : 'جمهور') + '</div>';
  }

  /* ---------- adhan ---------- */
  function adhanEnabled() { return H.store.get('adhan', false); }

  function renderAdhan() {
    const box = document.getElementById('adhanCard');
    const enabled = adhanEnabled();
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    box.innerHTML =
      '<p class="card-title">الأذان</p>' +
      '<div class="field"><div><label>تشغيل الأذان عند دخول الوقت</label>' +
      '<div class="tiny muted">' + (perm === 'granted' ? 'الإشعارات مسموحة' : perm === 'denied' ? 'الإشعارات مرفوضة من إعدادات المتصفح' : perm === 'unsupported' ? 'المتصفح لا يدعم الإشعارات' : 'سيُطلب إذن الإشعارات') + '</div></div>' +
      '<span class="spacer"></span><button class="switch" id="adhanSwitch" role="switch" aria-checked="' + enabled + '" aria-label="تشغيل الأذان"></button></div>' +
      '<div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost" id="testAdhan">تجربة الصوت</button></div>';

    box.querySelector('#adhanSwitch').addEventListener('click', async function () {
      const on = !adhanEnabled();
      H.store.set('adhan', on);
      this.setAttribute('aria-checked', String(on));
      if (on && 'Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (e) {}
      }
      if (on) {
        try { await audio.play(); audio.pause(); audio.currentTime = 0; } catch (e) {}
        H.toast('سيعمل الأذان والتطبيق مفتوح');
      }
      renderAdhan();
    });

    box.querySelector('#testAdhan').addEventListener('click', function () {
      audio.currentTime = 0;
      audio.play().catch(() => H.toast('اضغط مرة أخرى لتشغيل الصوت'));
    });
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function checkAdhan() {
    const loc = H.location();
    if (!loc || !adhanEnabled()) return;
    const times = PT.compute(new Date(), loc.lat, loc.lon, opts());
    const now = new Date();
    const fired = H.store.get('adhanFired', {});
    const day = todayKey();
    PT.ORDER.forEach((k) => {
      if (k === 'sunrise') return;
      const t = times[k];
      if (!t) return;
      const diff = now - t;
      const id = day + ':' + k;
      if (diff >= 0 && diff < 60000 && !fired[id]) {
        fired[id] = true;
        H.store.set('adhanFired', fired);
        audio.currentTime = 0;
        audio.play().catch(() => {});
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('حان وقت ' + PT.NAMES[k], {
              body: H.fmtTime(t) + ' · ' + loc.name,
              icon: 'icons/icon-192.png',
              tag: id
            });
          } catch (e) {}
        }
        H.toast('حان وقت ' + PT.NAMES[k]);
      }
    });
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    const box = document.getElementById('settingsCard');
    box.innerHTML =
      '<p class="card-title">الإعدادات</p>' +
      '<div class="field"><label for="methodSel">طريقة الحساب</label><span class="spacer"></span>' +
      '<select id="methodSel">' + PT.METHODS.map((m) =>
        '<option value="' + m.id + '"' + (H.store.get('method', 'egypt') === m.id ? ' selected' : '') + '>' + m.name + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label for="asrSel">مذهب العصر</label><span class="spacer"></span>' +
      '<select id="asrSel"><option value="shafi"' + (H.store.get('asr', 'shafi') === 'shafi' ? ' selected' : '') + '>الجمهور (شافعي ومالكي وحنبلي)</option>' +
      '<option value="hanafi"' + (H.store.get('asr', 'shafi') === 'hanafi' ? ' selected' : '') + '>الحنفي</option></select></div>' +
      '<div class="tiny muted" style="margin-top:10px">المواقيت تُحسب على الجهاز، فلا تحتاج إنترنت. الافتراضي في مصر: هيئة المساحة المصرية.</div>';

    box.querySelector('#methodSel').addEventListener('change', function () {
      H.store.set('method', this.value);
      renderAll();
    });
    box.querySelector('#asrSel').addEventListener('change', function () {
      H.store.set('asr', this.value);
      renderAll();
    });
  }

  function renderNote() {
    document.getElementById('note').innerHTML = H.icon('info') +
      '<div>الأذان والإشعارات تعمل والتطبيق مفتوح (أو في الخلفية لدقائق على أندرويد). ' +
      'آيفون لا يسمح لصفحات الويب بتشغيل صوت في الخلفية — للتنبيه الدائم استخدم تطبيق الأذان على النظام.</div>';
  }

  function renderAll() {
    renderLocation();
    renderTimes();
    renderAdhan();
    renderSettings();
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('prayer.html');
    H.registerSW();
    renderAll();
    renderNote();
    checkAdhan();
    setInterval(checkAdhan, 20000);
    setInterval(renderTimes, 60000);
  });
})();
