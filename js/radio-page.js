/* هدى — live Quran radio */
(function () {
  'use strict';
  const H = window.Huda;
  const RADIOS = window.HUDA_MEDIA.radios;
  const audio = new Audio();
  audio.preload = 'none';
  let index = -1;

  function render() {
    document.getElementById('radioList').innerHTML = RADIOS.map((r, i) =>
      '<div class="radio-item' + (i === index ? ' playing' : '') + '" data-i="' + i + '">' +
      '<button class="play-btn" data-play="' + i + '" aria-label="تشغيل ' + r.name + '">' +
      H.icon(i === index ? 'pause' : 'play') + '</button>' +
      '<div style="flex:1;min-width:0"><div class="radio-name" style="font-weight:600;font-size:14.5px">' + r.name + '</div>' +
      '<div class="tiny muted">' + (i === index ? 'قيد التشغيل' : 'بث مباشر') + '</div></div></div>').join('');

    document.querySelectorAll('[data-play]').forEach((b) => {
      b.addEventListener('click', () => toggle(Number(b.dataset.play)));
    });
  }

  function toggle(i) {
    if (i === index && !audio.paused) { stop(); return; }
    index = i;
    audio.src = RADIOS[i].url;
    audio.play().then(() => {
      document.getElementById('playerBar').hidden = false;
      document.getElementById('pTitle').textContent = RADIOS[i].name;
      document.getElementById('stopBtn').innerHTML = H.icon('pause');
      render();
    }).catch(() => H.toast('تعذر تشغيل البث — تحقق من الإنترنت'));
  }

  function stop() {
    audio.pause();
    audio.removeAttribute('src');
    index = -1;
    document.getElementById('playerBar').hidden = true;
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('more.html');
    H.registerSW();
    document.getElementById('stopBtn').innerHTML = H.icon('pause');
    document.getElementById('stopBtn').addEventListener('click', stop);
    document.getElementById('note').innerHTML = H.icon('info') +
      '<div>البث المباشر يحتاج إنترنت ولا يعمل دون اتصال. الصوت يتوقف تلقائيًا عند إغلاق الصفحة أو قفل الشاشة على آيفون.</div>';
    render();
  });
})();
