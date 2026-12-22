/* هدى — shared core: theme, chrome, storage, helpers */
(function () {
  'use strict';

  const ICONS = {
    home: '<path d="M3.5 10.7 12 3.6l8.5 7.1V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z"/>',
    book: '<path d="M4.5 4.6A2.6 2.6 0 0 1 7.1 2H20v17.4H7.1a2.6 2.6 0 0 0-2.6 2.6z"/><path d="M4.5 4.6v17.4"/>',
    prayer: '<path d="M4 21v-9.4a8 8 0 0 1 16 0V21"/><path d="M2.5 21h19"/><path d="M12 5.6V3"/>',
    beads: '<circle cx="12" cy="5" r="2"/><circle cx="18.5" cy="9" r="2"/><circle cx="18.5" cy="16" r="2"/><circle cx="12" cy="19.5" r="2"/><circle cx="5.5" cy="16" r="2"/><circle cx="5.5" cy="9" r="2"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z"/>',
    radio: '<circle cx="12" cy="13" r="2.4"/><path d="M7.8 8.8a6 6 0 0 0 0 8.4M16.2 17.2a6 6 0 0 0 0-8.4M5 6a10 10 0 0 0 0 14M19 20a10 10 0 0 0 0-14"/>',
    counter: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/>',
    moon: '<path d="M20 14.3A8.3 8.3 0 0 1 9.7 4a8.4 8.4 0 1 0 10.3 10.3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.2 16.2 21 21"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5.5h3.2v13H8zM12.8 5.5H16v13h-3.2z" fill="currentColor" stroke="none"/>',
    bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21L12 17.2 5.5 21V4.5a1 1 0 0 1 1-1z"/>',
    location: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 4 1.4 5.4 1.4 5.4H4.6S6 13 6 9z"/><path d="M10 18a2 2 0 0 0 4 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
    back: '<path d="M14.5 5 8 12l6.5 7"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
    share: '<path d="M12 3.5v11"/><path d="M8.5 7 12 3.5 15.5 7"/><path d="M5 13.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V10h-5.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    mosque: '<path d="M4 21v-8.5a8 8 0 0 1 16 0V21"/><path d="M8 21v-5a4 4 0 0 1 8 0v5"/>'
  };

  const Huda = {
    icon(name, cls) {
      const p = ICONS[name] || '';
      return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    },

    store: {
      get(k, d) {
        try {
          const v = localStorage.getItem('huda:' + k);
          return v === null ? d : JSON.parse(v);
        } catch (e) { return d; }
      },
      set(k, v) {
        try { localStorage.setItem('huda:' + k, JSON.stringify(v)); } catch (e) {}
        return v;
      },
      del(k) { try { localStorage.removeItem('huda:' + k); } catch (e) {} }
    },

    theme: {
      init() {
        const saved = Huda.store.get('theme', null);
        const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', dark ? '#0a1411' : '#0f5c46');
        return dark ? 'dark' : 'light';
      },
      toggle() {
        const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = now === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        Huda.store.set('theme', next);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', next === 'dark' ? '#0a1411' : '#0f5c46');
        return next;
      }
    },

    hijri(date) {
      try {
        const d = date || new Date();
        return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', {
          day: 'numeric', month: 'long', year: 'numeric'
        }).format(d) + ' هـ';
      } catch (e) { return ''; }
    },

    gregorian(date) {
      try {
        return new Intl.DateTimeFormat('ar-EG', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        }).format(date || new Date());
      } catch (e) { return ''; }
    },

    /* time as 5:11 ص */
    fmtTime(d) {
      if (!(d instanceof Date) || isNaN(d)) return '--:--';
      let h = d.getHours();
      const m = d.getMinutes();
      const suffix = h < 12 ? 'ص' : 'م';
      h = h % 12; if (h === 0) h = 12;
      return h + ':' + String(m).padStart(2, '0') + ' ' + suffix;
    },

    fmtDuration(ms) {
      const total = Math.max(0, Math.round(ms / 1000));
      const h = Math.floor(total / 3600);
      const m = Math.floor((total % 3600) / 60);
      const s = total % 60;
      const pad = (n) => String(n).padStart(2, '0');
      return (h > 0 ? h + ':' : '') + pad(m) + ':' + pad(s);
    },

    toast(msg) {
      let el = document.querySelector('.toast');
      if (!el) {
        el = document.createElement('div');
        el.className = 'toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      requestAnimationFrame(() => el.classList.add('show'));
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.remove('show'), 2400);
    },

    chrome(active) {
      const tabs = [
        ['index.html', 'home', 'الرئيسية'],
        ['quran.html', 'book', 'القرآن'],
        ['prayer.html', 'prayer', 'الصلاة'],
        ['adhkar.html', 'beads', 'الأذكار'],
        ['more.html', 'grid', 'المزيد']
      ];
      const bar = document.createElement('nav');
      bar.className = 'tabbar';
      bar.innerHTML = tabs.map(([href, ic, label]) =>
        '<a href="' + href + '" class="' + (href === active ? 'active' : '') + '">' +
        Huda.icon(ic) + '<span>' + label + '</span></a>').join('');
      document.body.appendChild(bar);

      const top = document.createElement('header');
      top.className = 'topbar';
      top.innerHTML =
        '<a class="brand" href="index.html">هدى</a>' +
        '<div class="spacer"></div>' +
        '<button class="icon-btn" id="themeBtn" aria-label="تبديل الوضع الليلي">' +
        Huda.icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon') + '</button>';
      document.body.insertBefore(top, document.body.firstChild);
      top.querySelector('#themeBtn').addEventListener('click', function () {
        const t = Huda.theme.toggle();
        this.innerHTML = Huda.icon(t === 'dark' ? 'sun' : 'moon');
      });
      const onScroll = () => top.classList.toggle('scrolled', window.scrollY > 4);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    },

    geo(timeout) {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('المتصفح لا يدعم تحديد الموقع'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy }),
          (err) => {
            const map = {
              1: 'تم رفض إذن الموقع. اختر مدينتك يدويًا.',
              2: 'الموقع غير متاح الآن. جرّب اختيار المدينة يدويًا.',
              3: 'استغرق تحديد الموقع وقتًا طويلًا.'
            };
            reject(new Error(map[err.code] || 'تعذر تحديد الموقع'));
          },
          { enableHighAccuracy: true, timeout: timeout || 12000, maximumAge: 600000 }
        );
      });
    },

    cities: {
      async search(q) {
        const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) +
          '&count=8&language=ar&format=json';
        const res = await fetch(url);
        if (!res.ok) throw new Error('تعذر البحث عن المدينة');
        const data = await res.json();
        return (data.results || []).map((r) => ({
          name: r.name,
          admin: r.admin1 || '',
          country: r.country || '',
          lat: r.latitude,
          lon: r.longitude
        }));
      },
      recents() { return Huda.store.get('recentCities', []); },
      addRecent(c) {
        const list = Huda.cities.recents().filter((x) => Math.abs(x.lat - c.lat) > 0.01 || Math.abs(x.lon - c.lon) > 0.01);
        list.unshift(c);
        Huda.store.set('recentCities', list.slice(0, 6));
      }
    },

    location() {
      return Huda.store.get('loc', null);
    },

    setLocation(loc) {
      Huda.store.set('loc', loc);
      Huda.store.set('locAt', Date.now());
      return loc;
    },

    registerSW() {
      if (!('serviceWorker' in navigator)) return;
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    },

    qs(name) { return new URLSearchParams(location.search).get(name); }
  };

  Huda.theme.init();
  window.Huda = Huda;
})();
