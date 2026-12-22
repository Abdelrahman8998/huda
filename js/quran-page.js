/* هدى — Quran reader: list, search, recitation, bookmarks, resume */
(function () {
  'use strict';
  const H = window.Huda;
  const Q = window.HUDA_QURAN;
  const MEDIA = window.HUDA_MEDIA;
  const audio = new Audio();
  audio.preload = 'none';

  let state = {
    surah: 1,
    playing: false,
    mode: 'surah',      // 'surah' | 'ayah'
    ayah: 1,
    reciter: H.store.get('reciter', 0)
  };

  const el = (id) => document.getElementById(id);

  /* ---------- list ---------- */
  function renderList(filter) {
    const q = (filter || '').trim();
    const list = Q.surahs.filter((s) => !q || s.name.includes(q) || String(s.n) === q || s.en.toLowerCase().includes(q.toLowerCase()));
    el('surahList').innerHTML = list.length ? list.map((s) =>
      '<li><a class="surah-item" href="?s=' + s.n + '">' +
      '<span class="surah-no">' + s.n + '</span>' +
      '<span style="flex:1"><span class="surah-name">' + s.name + '</span>' +
      '<span class="surah-meta" style="display:block">' + s.type + ' · ' + s.count + ' آية</span></span>' +
      '</a></li>').join('') : '<li><div class="empty">لا توجد سورة بهذا الاسم</div></li>';
  }

  /* ---------- reader ---------- */
  function openSurah(n, ayah) {
    const s = Q.surahs[n - 1];
    if (!s) return;
    state.surah = n;
    state.ayah = ayah || 1;
    el('listView').hidden = true;
    el('readerView').hidden = false;
    el('rTitle').textContent = 'سورة ' + s.name;
    el('rSub').textContent = s.type + ' · ' + s.count + ' آية';
    // the source text already opens ayah 1 with the basmala, so only show the header when it does not
    const text = Q.text[n - 1];
    el('bismillah').style.display = (n === 1 || n === 9 || text[0].startsWith('\u0628\u0650\u0633\u0652\u0645')) ? 'none' : 'block';

    el('ayahs').innerHTML = text.map((t, i) =>
      '<div class="ayah" id="a' + (i + 1) + '" data-a="' + (i + 1) + '">' +
      '<p class="ayah-text">' + t + ' <span class="ayah-no">' + (i + 1) + '</span></p>' +
      '<div class="ayah-actions">' +
      '<button class="mini-btn" data-play="' + (i + 1) + '">' + H.icon('play') + ' تشغيل</button>' +
      '<button class="mini-btn" data-bm="' + (i + 1) + '">' + H.icon('bookmark') + ' علامة</button>' +
      '</div></div>').join('');

    el('ayahs').querySelectorAll('[data-play]').forEach((b) => {
      b.addEventListener('click', () => playAyah(Number(b.dataset.play)));
    });
    el('ayahs').querySelectorAll('[data-bm]').forEach((b) => {
      b.addEventListener('click', () => toggleBookmark(n, Number(b.dataset.bm)));
    });

    H.store.set('lastRead', { s: n, a: state.ayah, at: Date.now() });
    document.title = 'سورة ' + s.name + ' — هدى';
    window.scrollTo({ top: 0 });
    history.replaceState(null, '', '?s=' + n + '&a=' + state.ayah);
    updateBookmarkBtn();
  }

  function showList() {
    el('readerView').hidden = true;
    el('listView').hidden = false;
    document.title = 'القرآن — هدى';
    history.replaceState(null, '', 'quran.html');
  }

  /* ---------- bookmarks ---------- */
  function bookmarks() { return H.store.get('bookmarks', []); }

  function toggleBookmark(s, a) {
    const list = bookmarks();
    const i = list.findIndex((x) => x.s === s && x.a === a);
    if (i >= 0) { list.splice(i, 1); H.toast('أُزيلت العلامة'); }
    else { list.push({ s, a }); H.toast('حُفظت العلامة'); }
    H.store.set('bookmarks', list);
    updateBookmarkBtn();
  }

  function updateBookmarkBtn() {
    const has = bookmarks().some((x) => x.s === state.surah && x.a === state.ayah);
    el('bmBtn').style.color = has ? 'var(--gold)' : '';
  }

  /* ---------- audio ---------- */
  function reciter() { return MEDIA.reciters[state.reciter] || MEDIA.reciters[0]; }

  function pad3(n) { return String(n).padStart(3, '0'); }

  function setPlayerUI() {
    el('playerBar').hidden = false;
    el('pTitle').textContent = 'سورة ' + Q.surahs[state.surah - 1].name;
    el('pSub').textContent = reciter().name + (state.mode === 'ayah' ? ' · آية ' + state.ayah : '');
    el('playBtn').innerHTML = H.icon(state.playing ? 'pause' : 'play');
  }

  function playSurah() {
    state.mode = 'surah';
    audio.src = reciter().surahBase + pad3(state.surah) + '.mp3';
    audio.play().then(() => { state.playing = true; setPlayerUI(); }).catch(() => H.toast('تعذر تشغيل التلاوة — تحقق من الإنترنت'));
  }

  function playAyah(a) {
    state.mode = 'ayah';
    state.ayah = a;
    audio.src = reciter().ayahBase + pad3(state.surah) + pad3(a) + '.mp3';
    audio.play().then(() => { state.playing = true; setPlayerUI(); markPlaying(a); }).catch(() => H.toast('تعذر تشغيل الآية'));
  }

  function markPlaying(a) {
    el('ayahs').querySelectorAll('.ayah').forEach((n) => n.classList.remove('playing'));
    const node = el('a' + a);
    if (node) { node.classList.add('playing'); node.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    H.store.set('lastRead', { s: state.surah, a: a, at: Date.now() });
    setPlayerUI();
  }

  function togglePlay() {
    if (state.playing) { audio.pause(); state.playing = false; setPlayerUI(); return; }
    if (!audio.src) { playSurah(); return; }
    audio.play().then(() => { state.playing = true; setPlayerUI(); }).catch(() => {});
  }

  audio.addEventListener('ended', function () {
    if (state.mode === 'ayah' && state.ayah < Q.surahs[state.surah - 1].count) {
      playAyah(state.ayah + 1);
    } else {
      state.playing = false;
      setPlayerUI();
    }
  });
  audio.addEventListener('error', function () {
    if (state.playing) H.toast('انقطع الصوت — قد تكون التلاوة تحتاج إنترنت');
    state.playing = false;
    setPlayerUI();
  });

  /* ---------- font size ---------- */
  function setFont(px) {
    document.documentElement.style.setProperty('--quran-size', px + 'px');
    H.store.set('quranFont', px);
  }

  /* ---------- wiring ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    H.chrome('quran.html');
    H.registerSW();
    el('i-search').innerHTML = H.icon('search');
    el('backBtn').innerHTML = H.icon('back');
    el('bmBtn').innerHTML = H.icon('bookmark');
    el('reciterBtn').innerHTML = H.icon('beads');

    setFont(H.store.get('quranFont', 27));
    renderList('');

    el('surahSearch').addEventListener('input', function () { renderList(this.value); });
    el('backBtn').addEventListener('click', showList);
    el('playBtn').addEventListener('click', togglePlay);
    el('bmBtn').addEventListener('click', () => toggleBookmark(state.surah, state.ayah));
    el('prevSurah').addEventListener('click', () => openSurah(Math.max(1, state.surah - 1)));
    el('nextSurah').addEventListener('click', () => openSurah(Math.min(114, state.surah + 1)));

    el('fontBtn').addEventListener('click', function () {
      const cur = H.store.get('quranFont', 27);
      const next = cur >= 36 ? 22 : cur + 3;
      setFont(next);
      H.toast('حجم الخط: ' + next);
    });

    el('reciterBtn').addEventListener('click', function () {
      state.reciter = (state.reciter + 1) % MEDIA.reciters.length;
      H.store.set('reciter', state.reciter);
      H.toast(reciter().name);
      if (state.playing) { state.playing = false; togglePlay(); }
    });

    const s = Number(H.qs('s'));
    if (s && Q.surahs[s - 1]) openSurah(s, Number(H.qs('a')) || 1);
  });
})();
