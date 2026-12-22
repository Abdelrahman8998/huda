/* هدى — prayer time calculation (PrayTimes algorithm), qibla bearing, next-prayer helpers.
   No network needed: works offline and on the last known location. */
(function () {
  'use strict';

  const DEG = Math.PI / 180;
  const sin = (d) => Math.sin(d * DEG);
  const cos = (d) => Math.cos(d * DEG);
  const tan = (d) => Math.tan(d * DEG);
  const arcsin = (x) => Math.asin(x) / DEG;
  const arccos = (x) => Math.acos(x) / DEG;
  const arctan = (x) => Math.atan(x) / DEG;
  const arctan2 = (y, x) => Math.atan2(y, x) / DEG;
  const fixAngle = (a) => fix(a, 360);
  const fixHour = (a) => fix(a, 24);
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  const METHODS = [
    { id: 'egypt', name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
    { id: 'mwl', name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    { id: 'umm', name: 'أم القرى (مكة المكرمة)', fajr: 18.5, isha: 90 },
    { id: 'karachi', name: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18 },
    { id: 'isna', name: 'الجمعية الإسلامية لأمريكا الشمالية', fajr: 15, isha: 15 },
    { id: 'dubai', name: 'دبي', fajr: 18.2, isha: 18.2 },
    { id: 'kuwait', name: 'الكويت', fajr: 18, isha: 17.5 },
    { id: 'qatar', name: 'قطر', fajr: 18, isha: 90 },
    { id: 'singapore', name: 'سنغافورة', fajr: 20, isha: 18 },
    { id: 'turkey', name: 'تركيا (ديانت)', fajr: 18, isha: 17 }
  ];

  const PRAYER_NAMES = {
    fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر',
    asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء'
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    const e = 23.439 - 0.00000036 * D;
    const RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
    const eqt = q / 15 - fixHour(RA);
    const decl = arcsin(sin(e) * sin(L));
    return { declination: decl, equation: eqt };
  }

  function midDay(jd, t) { return fixHour(12 - sunPosition(jd + t / 24).equation); }

  function sunAngleTime(jd, lat, angle, t, direction) {
    const decl = sunPosition(jd + t / 24).declination;
    const noon = midDay(jd, t);
    const inner = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
    if (inner > 1 || inner < -1) return NaN;
    const t2 = arccos(inner) / 15;
    return noon + (direction === 'ccw' ? -t2 : t2);
  }

  function arccot(x) { return Math.atan(1 / x) / DEG; }

  function asrTime(jd, lat, factor, t) {
    const decl = sunPosition(jd + t / 24).declination;
    const angle = -arccot(factor + tan(Math.abs(lat - decl)));
    return sunAngleTime(jd, lat, angle, t);
  }

  function timeDiff(a, b) { return fixHour(a - b); }

  function adjustHLTime(time, base, portion, night, direction) {
    const part = portion * night;
    const diff = direction === 'ccw' ? -timeDiff(time, base) : timeDiff(time, base);
    if (isNaN(time) || diff > part) return base + (direction === 'ccw' ? -part : part);
    return time;
  }

  function computeHours(date, lat, lon, opts) {
    const method = opts.method || METHODS[0];
    const asrFactor = opts.asr === 'hanafi' ? 2 : 1;
    const elevation = opts.elevation || 0;
    const tz = -date.getTimezoneOffset() / 60;
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lon / (15 * 24);

    const t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    const riseSetAngle = 0.833 + 0.0347 * Math.sqrt(Math.max(0, elevation));

    t.fajr = sunAngleTime(jd, lat, method.fajr, t.fajr, 'ccw');
    t.sunrise = sunAngleTime(jd, lat, riseSetAngle, t.sunrise, 'ccw');
    t.dhuhr = midDay(jd, t.dhuhr);
    t.asr = asrTime(jd, lat, asrFactor, t.asr);
    t.sunset = sunAngleTime(jd, lat, riseSetAngle, t.sunset);
    if (typeof method.isha === 'number' && method.isha > 60) {
      t.isha = t.sunset + method.isha / 60; // minutes after maghrib
    } else {
      t.isha = sunAngleTime(jd, lat, method.isha, t.isha);
    }
    t.maghrib = t.sunset;

    // high-latitude safety: never let a prayer run past a sane share of the night
    const night = timeDiff(t.sunrise, t.sunset);
    t.fajr = adjustHLTime(t.fajr, t.sunrise, method.fajr / 60, night, 'ccw');
    if (!(typeof method.isha === 'number' && method.isha > 60)) {
      t.isha = adjustHLTime(t.isha, t.sunset, method.isha / 60, night);
    }

    Object.keys(t).forEach((k) => { t[k] = t[k] + tz - lon / 15; });
    t.dhuhr += (opts.dhuhrMinutes || 0) / 60;
    return t;
  }

  function hoursToDate(base, hours) {
    if (isNaN(hours)) return null;
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    return new Date(d.getTime() + Math.round(hours * 3600) * 1000);
  }

  const PrayerTimes = {
    METHODS,
    NAMES: PRAYER_NAMES,
    ORDER: ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'],

    method(id) { return METHODS.find((m) => m.id === id) || METHODS[0]; },

    compute(date, lat, lon, opts) {
      const base = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const h = computeHours(base, lat, lon, opts || {});
      const out = {};
      Object.keys(h).forEach((k) => { out[k] = hoursToDate(base, h[k]); });
      return out;
    },

    /* the five prayers only, in order, skipping sunrise for countdown purposes */
    list(times) {
      return this.ORDER.filter((k) => k !== 'sunrise').map((k) => ({ key: k, name: PRAYER_NAMES[k], time: times[k] }));
    },

    next(times, now) {
      const t = now || new Date();
      const items = this.ORDER.map((k) => ({ key: k, name: PRAYER_NAMES[k], time: times[k] })).filter((x) => x.time);
      for (let i = 0; i < items.length; i++) {
        if (items[i].time > t) {
          const prev = i > 0 ? items[i - 1] : null;
          return { next: items[i], prev, isTomorrow: false };
        }
      }
      return { next: items[0], prev: items[items.length - 1], isTomorrow: true };
    },

    /* times for the upcoming 24h, so the countdown keeps working after isha */
    nextAcrossDays(lat, lon, opts, now) {
      const t = now || new Date();
      const today = this.compute(t, lat, lon, opts);
      const res = this.next(today, t);
      if (res.isTomorrow || !res.next.time || res.next.time <= t) {
        const tomorrow = this.compute(new Date(t.getTime() + 86400000), lat, lon, opts);
        const n = this.next(tomorrow, t);
        return { today, tomorrow, next: n.next, prev: res.prev || today.isha };
      }
      return { today, tomorrow: null, next: res.next, prev: res.prev };
    },

    qibla(lat, lon) {
      const kLat = 21.4225, kLon = 39.8262;
      const dLon = (kLon - lon) * DEG;
      const y = Math.sin(dLon);
      const x = Math.cos(lat * DEG) * Math.tan(kLat * DEG) - Math.sin(lat * DEG) * Math.cos(dLon);
      return fixAngle(Math.atan2(y, x) / DEG, 360);
    },

    distanceToKaaba(lat, lon) {
      const R = 6371;
      const kLat = 21.4225, kLon = 39.8262;
      const dLat = (kLat - lat) * DEG, dLon = (kLon - lon) * DEG;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * DEG) * Math.cos(kLat * DEG) * Math.sin(dLon / 2) ** 2;
      return Math.round(2 * R * Math.asin(Math.sqrt(a)));
    }
  };

  window.PrayerTimes = PrayerTimes;
})();
