/* هدى — qibla compass with a plain fallback when the device has no compass */
(function () {
  'use strict';
  const H = window.Huda;
  const PT = window.PrayerTimes;
  let bearing = null;
  let heading = null;
  let hasCompass = false;

  function drawDial() {
    const dial = document.getElementById('dial');
    const marks = [];
    for (let i = 0; i < 72; i++) {
      const deg = i * 5;
      const major = deg % 90 === 0;
      marks.push('<span class="tick" style="height:' + (major ? 14 : 7) + 'px;transform:rotate(' + deg + 'deg) translateY(-1px)"></span>');
    }
    dial.innerHTML = marks.join('') +
      '<span class="cardinal" style="top:12px">ش</span>' +
      '<span class="cardinal" style="top:auto;bottom:12px">ج</span>' +
      '<span class="cardinal" style="inset-inline-start:14px;top:50%;transform:translateY(-50%)">غ</span>' +
      '<span class="cardinal" style="inset-inline-start:auto;inset-inline-end:14px;top:50%;transform:translateY(-50%)">ق</span>';
  }

  function drawNeedle() {
    const needle = document.getElementById('needle');
    needle.innerHTML =
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle cx="50" cy="50" r="46" fill="none" stroke="var(--line)" stroke-width="1"/>' +
      '<path d="M50 10 L58 46 L50 40 L42 46 Z" fill="var(--brand)"/>' +
      '<circle cx="50" cy="50" r="4" fill="var(--gold)"/>' +
      '<text x="50" y="34" text-anchor="middle" font-size="9" fill="var(--brand)" font-family="Cairo, sans-serif">الكعبة</text>' +
      '</svg>';
  }

  function renderStatus() {
    const card = document.getElementById('statusCard');
    if (hasCompass) {
      card.innerHTML = '<div class="row">' + H.icon('compass') + '<div><div style="font-weight:700">البوصلة تعمل</div>' +
        '<div class="tiny muted">حرّك الهاتف ببطء حتى يشير السهم إلى الأعلى</div></div></div>';
      return;
    }
    card.innerHTML =
      '<div class="row" style="align-items:flex-start">' + H.icon('info') +
      '<div><div style="font-weight:700;margin-bottom:4px">جهازك لا يعطي اتجاه البوصلة</div>' +
      '<div class="tiny muted">وجّه أعلى الهاتف ناحية الشمال، ثم اتجه بجسمك حتى تصبح الزاوية أدناه ' + (bearing !== null ? bearing.toFixed(0) : '—') + '° من الشمال.</div></div></div>' +
      '<div class="row" style="margin-top:10px;gap:8px"><button class="btn" id="retryBtn">' + H.icon('refresh') + ' إعادة المحاولة</button>' +
      '<a class="btn ghost" href="prayer.html">تغيير الموقع</a></div>';
    const rb = document.getElementById('retryBtn');
    if (rb) rb.addEventListener('click', startCompass);
  }

  function update() {
    const deg = document.getElementById('deg');
    if (bearing === null) { deg.textContent = '—'; return; }
    deg.textContent = bearing.toFixed(1) + '°';
    if (hasCompass && heading !== null) {
      // rotate the needle by (qibla - heading)
      document.getElementById('needle').style.transform = 'rotate(' + (bearing - heading) + 'deg)';
      document.getElementById('dial').style.transform = 'rotate(' + (-heading) + 'deg)';
    } else {
      document.getElementById('needle').style.transform = 'rotate(' + bearing + 'deg)';
      document.getElementById('dial').style.transform = 'rotate(0deg)';
    }
  }

  function onOrientation(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
      h = e.webkitCompassHeading;
    } else if (e.absolute && typeof e.alpha === 'number') {
      h = 360 - e.alpha;
    }
    if (h === null || isNaN(h)) return;
    heading = h;
    if (!hasCompass) { hasCompass = true; renderStatus(); }
    update();
  }

  function startCompass() {
    if (!window.DeviceOrientationEvent) { hasCompass = false; renderStatus(); return; }
    const attach = () => window.addEventListener('deviceorientationabsolute', onOrientation, true) ||
      window.addEventListener('deviceorientation', onOrientation, true);
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((res) => {
        if (res === 'granted') attach();
        else { hasCompass = false; renderStatus(); }
      }).catch(() => { hasCompass = false; renderStatus(); });
    } else {
      attach();
    }
    setTimeout(() => { if (!hasCompass) renderStatus(); }, 2500);
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('more.html');
    H.registerSW();
    drawDial();
    drawNeedle();
    document.getElementById('note').innerHTML = H.icon('info') +
      '<div>دقة البوصلة تعتمد على حساس الهاتف. ابتعد عن المعادن والأجهزة المغناطيسية، وحرّك الهاتف على شكل ٨ لمعايرته إن ظهر انحراف.</div>';

    const loc = H.location();
    if (!loc) {
      document.getElementById('statusCard').innerHTML =
        '<div class="row">' + H.icon('location') + '<div><div style="font-weight:700">لم يُحدَّد موقعك</div>' +
        '<div class="tiny muted">القبلة تُحسب من إحداثياتك</div></div></div>' +
        '<a class="btn primary" style="margin-top:10px" href="prayer.html">حدّد موقعك</a>';
      return;
    }
    bearing = PT.qibla(loc.lat, loc.lon);
    document.getElementById('qiblaSub').textContent = 'اتجاه الكعبة من ' + loc.name;
    document.getElementById('dist').textContent = 'المسافة إلى مكة: ' + PT.distanceToKaaba(loc.lat, loc.lon).toLocaleString('ar-EG') + ' كم';
    update();
    renderStatus();
    startCompass();
  });
})();
