/* ==========================================================================
   ESNAV — app.js
   - 14-language UI switcher (ko·en·zh·de·fr·ja·es·it·pt·ar·id·th·vi·ru) with RTL
   - Korea directory explorer (data/shops.json, 225 records)
   - Public density charts
   Vanilla JS, no dependencies, static-site safe (works from any static host).
   ========================================================================== */
(function () {
  'use strict';

  var html = document.documentElement;
  html.classList.add('js');

  var LANG_KEY = 'esnav-lang';
  var PAGE_SIZE = 12;
  var SUPPORTED = ['ko', 'en', 'zh', 'de', 'fr', 'ja', 'es', 'it', 'pt', 'ar', 'id', 'th', 'vi', 'ru'];

  var REGION_KEY = {
    '경기': 'gyeonggi', '서울': 'seoul', '전남광주': 'jeonnam_gwangju', '부산': 'busan',
    '경남': 'gyeongnam', '인천': 'incheon', '대전': 'daejeon', '대구': 'daegu',
    '충북': 'chungbuk', '경북': 'gyeongbuk', '울산': 'ulsan', '강원': 'gangwon',
    '세종': 'sejong', '충남': 'chungnam', '제주': 'jeju'
  };

  var AREA_KEY = {
    '서울 명동': 'myungdong',
    '서울 강남·청담·신사': 'gangnam',
    '서울 홍대·성수': 'hongdae',
    '부산': 'busan'
  };

  var TAG_ORDER = ['head', 'facial', 'contour', 'herbal', 'body', 'scalp', 'luxury', 'foot', 'vegan'];

  /* Public density data — transcribed from the cited public sources (2027-01-01/02). */
  var PROVINCES = [
    ['province.gyeonggi', 11381, '25.2%', true],
    ['province.seoul', 8256, '18.3%', true],
    ['province.busan', 3200, '7.1%', false],
    ['province.gyeongnam', 3136, '6.9%', false],
    ['province.jeonnam_gwangju', 3114, '6.9%', false],
    ['province.incheon', 2310, '5.1%', true],
    ['province.daegu', 2269, '5.0%', false],
    ['province.gyeongbuk', 1803, '4.0%', false],
    ['province.chungnam', 1641, '3.6%', false],
    ['province.jeonbuk', 1630, '3.6%', false],
    ['province.daejeon', 1491, '3.3%', false],
    ['province.chungbuk', 1357, '3.0%', false],
    ['province.gangwon', 1339, '3.0%', false],
    ['province.ulsan', 1036, '2.3%', false],
    ['province.jeju', 936, '2.1%', false],
    ['province.sejong', 259, '0.6%', false]
  ];
  var PROVINCE_MAX = 11381;

  var CITIES = [
    ['city.suwon', 1007], ['city.changwon', 998], ['city.gangnam', 954], ['city.goyang', 804],
    ['city.bucheon', 762], ['city.cheongju', 747], ['city.jeonju', 737], ['city.seongnam', 710],
    ['city.cheonan', 691], ['city.hwaseong', 677], ['city.daejeon_seo', 648], ['city.jeju', 592]
  ];
  var CITY_MAX = 1007;

  var DISTRICTS = [
    ['district.d01', 1151], ['district.d02', 727], ['district.d03', 700], ['district.d04', 682],
    ['district.d05', 650], ['district.d06', 648], ['district.d07', 648], ['district.d08', 620],
    ['district.d09', 567], ['district.d10', 564], ['district.d11', 560], ['district.d12', 555],
    ['district.d13', 545], ['district.d14', 540], ['district.d15', 539], ['district.d16', 538],
    ['district.d17', 526], ['district.d18', 524], ['district.d19', 512], ['district.d20', 483]
  ];

  var state = {
    lang: 'ko',
    i18n: null,
    dict: {},
    ko: {},
    shops: [],
    shopsLoaded: false,
    popSpas: [],
    popLoaded: false,
    popArea: 'all',
    popTag: 'all',
    popQ: '',
    q: '',
    cat: 'all',
    region: 'all',
    sort: 'default',
    shown: PAGE_SIZE
  };

  var staticNodes = [];
  var el = {};

  /* ---------- helpers ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtInt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function t(key, vars) {
    var s = state.dict[key];
    if (s === undefined) s = state.ko[key];
    if (s === undefined) s = key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, name) {
        return vars[name] !== undefined ? String(vars[name]) : m;
      });
    }
    return s;
  }

  /* ---------- search helpers (Korean · English · 14-language labels) ---------- */

  // Revised Romanization (simple, no assimilation) so "gangnam", "myeongdong" or "jeju"
  // also match Korean names, districts and addresses.
  var RR_INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  var RR_MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  var RR_FINAL = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

  function rrRomanize(str) {
    str = String(str == null ? '' : str);
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) {
        var idx = c - 0xAC00;
        out += RR_INITIAL[Math.floor(idx / 588)] + RR_MEDIAL[Math.floor((idx % 588) / 28)] + RR_FINAL[idx % 28];
      } else {
        out += str.charAt(i);
      }
    }
    return out;
  }

  // Lowercase, compatibility-normalize, then strip Latin accents (Séoul -> seoul) for forgiving matching.
  function normText(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFKC'); } catch (e) { /* noop */ }
    s = s.toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* noop */ }
    return s;
  }

  function compactText(s) {
    return s.replace(/[\s\-_.,·•\/\\()'"“”‘’\[\]{}<>:;!?|]+/g, '');
  }

  function buildHay(parts) {
    var q = normText(parts.filter(function (x) { return x !== null && x !== undefined && x !== ''; }).join(' '));
    return { _q: q, _qc: compactText(q) };
  }

  function tokensOf(q) {
    var n = normText(q).trim();
    return n ? n.split(/\s+/) : [];
  }

  function matchTokens(item, tokens) {
    for (var i = 0; i < tokens.length; i++) {
      var ck = compactText(tokens[i]);
      if (!ck) continue;
      if (item._qc.indexOf(ck) !== -1) continue;
      if (item._digits) {
        var dg = tokens[i].replace(/[^0-9]/g, '');
        if (dg.length >= 3 && item._digits.indexOf(dg) !== -1) continue;
      }
      return false;
    }
    return true;
  }

  // One label key (tag.head, region.seoul, pop.area.gangnam, badge.large ...) across all 14 languages.
  function eachLangLabel(key) {
    var out = [];
    if (!state.i18n || !state.i18n.strings) return out;
    for (var i = 0; i < SUPPORTED.length; i++) {
      var dict = state.i18n.strings[SUPPORTED[i]];
      if (dict && dict[key]) out.push(dict[key]);
    }
    return out;
  }

  // Alternate English spellings for popular-spa areas that romanization alone does not produce.
  var POP_ALIASES = {
    '서울 명동': ['myungdong'],
    '서울 강남·청담·신사': ['kangnam'],
    '부산': ['pusan']
  };

  function shopHaystack(s) {
    var parts = [s.name, s.owner || '', s.region, s.province, s.district || '', s.address, s.phone, s.certNo || '', s.certType || '', s.note || ''];
    var rk = REGION_KEY[s.region];
    if (rk) parts = parts.concat(eachLangLabel('region.' + rk));
    parts = parts.concat(eachLangLabel(s.category === 'large' ? 'badge.large' : 'badge.ksca'));
    if (s.certType) parts = parts.concat(eachLangLabel(s.certType.indexOf('우수') !== -1 ? 'badge.cert.excellent' : 'badge.cert.member'));
    parts.push(s.category || '', 'esthetic', 'aesthetic', '에스테틱', 'spa', '스파');
    parts.push(rrRomanize(s.name), rrRomanize(s.owner || ''), rrRomanize(s.province), rrRomanize(s.district || ''), rrRomanize(s.address), rrRomanize(s.region));
    return buildHay(parts);
  }

  function popHaystack(p) {
    var parts = [p.nameKo, p.nameEn, p.area, p.location, p.categoryKo, p.signature, p.note || '', p.creatrip || '', (p.tags || []).join(' ')];
    var ak = AREA_KEY[p.area];
    if (ak) parts = parts.concat(eachLangLabel('pop.area.' + ak));
    (p.tags || []).forEach(function (tg) { parts = parts.concat(eachLangLabel('tag.' + tg)); });
    parts.push(rrRomanize(p.nameKo || ''), rrRomanize(p.location || ''), rrRomanize(p.note || ''), rrRomanize(p.area || ''), rrRomanize(p.categoryKo || ''));
    if (POP_ALIASES[p.area]) parts = parts.concat(POP_ALIASES[p.area]);
    return buildHay(parts);
  }

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
      return res.json();
    });
  }

  function langMeta(code) {
    if (!state.i18n) return { code: code, htmlLang: code, dir: 'ltr' };
    var list = state.i18n.languages || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return list[0] || { code: 'ko', htmlLang: 'ko', dir: 'ltr' };
  }

  function detectLang() {
    var fromUrl = null;
    try { fromUrl = new URLSearchParams(location.search).get('lang'); } catch (e) { /* noop */ }
    if (fromUrl) {
      fromUrl = fromUrl.toLowerCase();
      if (SUPPORTED.indexOf(fromUrl) !== -1) return fromUrl;
    }
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;
    } catch (e) { /* storage may be unavailable */ }
    var nav = (navigator.language || 'ko').toLowerCase().split('-')[0];
    if (SUPPORTED.indexOf(nav) !== -1) return nav;
    return 'ko';
  }

  function syncUrl(code) {
    try {
      var url = new URL(location.href);
      if (code === 'ko') url.searchParams.delete('lang');
      else url.searchParams.set('lang', code);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* noop */ }
  }

  /* ---------- static i18n ---------- */

  function captureStatic() {
    $all('[data-i18n]').forEach(function (node) {
      staticNodes.push({ el: node, type: 'text', key: node.getAttribute('data-i18n'), orig: node.textContent });
    });
    $all('[data-i18n-html]').forEach(function (node) {
      staticNodes.push({ el: node, type: 'html', key: node.getAttribute('data-i18n-html'), orig: node.innerHTML });
    });
    $all('[data-i18n-attr]').forEach(function (node) {
      node.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var idx = pair.indexOf(':');
        if (idx < 0) return;
        var attr = pair.slice(0, idx).trim();
        var key = pair.slice(idx + 1).trim();
        staticNodes.push({ el: node, type: 'attr', attr: attr, key: key, orig: node.getAttribute(attr) });
      });
    });
  }

  function applyStatic() {
    var isKo = state.lang === 'ko';
    staticNodes.forEach(function (rec) {
      var val = isKo ? rec.orig : state.dict[rec.key];
      if (val === undefined || val === null) val = state.ko[rec.key];
      if (val === undefined || val === null) return;
      if (rec.type === 'text') {
        if (rec.el.textContent !== val) rec.el.textContent = val;
      } else if (rec.type === 'html') {
        if (rec.el.innerHTML !== val) rec.el.innerHTML = val;
      } else {
        if (rec.el.getAttribute(rec.attr) !== val) rec.el.setAttribute(rec.attr, val);
      }
    });
  }

  /* ---------- charts ---------- */

  function renderCharts() {
    var pEl = $('#provinceBars');
    if (pEl) {
      pEl.innerHTML = PROVINCES.map(function (row) {
        var pct = (row[1] / PROVINCE_MAX * 100).toFixed(2);
        var label = t(row[0]);
        return '<li class="bar-row">' +
          '<span class="bar-label">' + esc(label) + '</span>' +
          '<span class="bar-track"><span class="bar-fill' + (row[3] ? ' is-gold' : '') + '" style="--v:' + pct + '"></span></span>' +
          '<span class="bar-value">' + fmtInt(row[1]) + '<small>' + esc(row[2]) + '</small></span>' +
          '</li>';
      }).join('');
    }
    var cEl = $('#cityBars');
    if (cEl) {
      cEl.innerHTML = CITIES.map(function (row) {
        var pct = (row[1] / CITY_MAX * 100).toFixed(2);
        return '<li class="bar-row">' +
          '<span class="bar-label">' + esc(t(row[0])) + '</span>' +
          '<span class="bar-track"><span class="bar-fill" style="--v:' + pct + '"></span></span>' +
          '<span class="bar-value">' + fmtInt(row[1]) + '</span>' +
          '</li>';
      }).join('');
    }
    var dEl = $('[data-chart="districts"]');
    if (dEl) {
      dEl.innerHTML = DISTRICTS.map(function (row) {
        return '<li><span class="rank-name">' + esc(t(row[0])) + '</span><span class="rank-count">' + fmtInt(row[1]) + '</span></li>';
      }).join('');
    }
  }

  /* ---------- directory ---------- */

  function telHref(phone) {
    var digits = String(phone || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.charAt(0) === '0') digits = digits.slice(1);
    return 'tel:+82' + digits;
  }

  function regionLabel(region) {
    var key = REGION_KEY[region];
    return key ? t('region.' + key) : region;
  }

  function certLabel(type) {
    if (!type) return '';
    if (type.indexOf('우수') !== -1) return t('badge.cert.excellent');
    return t('badge.cert.member');
  }

  function dateLabel(ym) {
    // "2023-01" -> "2023.01"
    return String(ym || '').replace('-', '.');
  }

  function numLabel(n) {
    return (Math.round(n * 10) / 10).toString();
  }

  function cardHtml(s) {
    var isLarge = s.category === 'large';
    var loc = regionLabel(s.region) + (s.district ? ' · ' + s.district : '');
    var facts = [];
    if (s.beds) facts.push('<span class="fact fact-strong">' + esc(t('fact.beds', { n: s.beds })) + '</span>');
    if (s.opened) facts.push('<span class="fact">' + esc(t('fact.opened', { date: dateLabel(s.opened) })) + '</span>');
    if (s.areaSqm) facts.push('<span class="fact">' + esc(t('fact.area', { sqm: numLabel(s.areaSqm), pyeong: s.areaPyeong })) + '</span>');
    if (s.certNo || s.certType) {
      facts.push('<span class="fact fact-strong">' + esc([s.certNo, certLabel(s.certType)].filter(Boolean).join(' · ')) + '</span>');
    }

    var rows = [];
    rows.push(['detail.source', s.source === 'oppapost' ? t('src.oppapost') : t('src.ksca')]);
    if (s.owner) rows.push(['detail.owner', s.owner]);
    rows.push(['detail.address', s.address]);
    rows.push(['detail.phone', s.phone]);
    if (s.beds) rows.push(['detail.beds', t('fact.beds', { n: s.beds })]);
    if (s.opened) rows.push(['detail.opened', dateLabel(s.opened)]);
    if (s.areaSqm) rows.push(['detail.area', t('fact.area', { sqm: numLabel(s.areaSqm), pyeong: s.areaPyeong })]);
    if (s.certType) rows.push(['detail.cert', certLabel(s.certType)]);
    if (s.certNo) rows.push(['detail.certNo', s.certNo]);
    if (s.specialty) rows.push(['detail.specialty', s.specialty]);
    if (s.intro) rows.push(['detail.intro', s.intro]);
    if (s.note) rows.push(['detail.note', s.note]);

    var detailHtml = rows.map(function (r) {
      return '<div class="detail-row"><dt>' + esc(t(r[0])) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('');

    var badgeClass = isLarge ? 'badge-large' : 'badge-ksca';
    var badgeText = isLarge ? t('badge.large') : t('badge.ksca');

    return '<article class="shop-card" data-id="' + esc(s.id) + '">' +
      '<div class="shop-badges">' +
        '<span class="badge ' + badgeClass + '">' + esc(badgeText) + '</span>' +
        '<span class="badge badge-region"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>' + esc(loc) + '</span>' +
      '</div>' +
      '<h3 class="shop-name">' + esc(s.name) + '</h3>' +
      '<p class="shop-address"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg><span>' + esc(s.address) + '</span></p>' +
      (facts.length ? '<div class="shop-facts">' + facts.join('') + '</div>' : '') +
      '<div class="shop-contact">' +
        '<a class="tel-link" href="' + esc(telHref(s.phone)) + '" aria-label="' + esc(t('dir.card.tel', { name: s.name }) + ' ' + s.phone) + '">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-phone"></use></svg><span>' + esc(s.phone) + '</span>' +
        '</a>' +
        '<a class="source-link" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>' + esc(t('dir.card.source')) + '</span><svg class="icon" aria-hidden="true"><use href="#i-ext"></use></svg>' +
        '</a>' +
      '</div>' +
      '<details class="shop-more">' +
        '<summary><span>' + esc(t('dir.card.details')) + '</span><svg class="icon chev" aria-hidden="true"><use href="#i-chev"></use></svg></summary>' +
        '<dl class="detail-list">' + detailHtml + '</dl>' +
      '</details>' +
    '</article>';
  }

  function filteredShops() {
    var tokens = tokensOf(state.q);
    var list = state.shops.filter(function (s) {
      if (state.cat !== 'all' && s.category !== state.cat) return false;
      if (state.region !== 'all' && s.region !== state.region) return false;
      return matchTokens(s, tokens);
    });
    if (state.sort === 'beds') {
      list = list.slice().sort(function (a, b) { return (b.beds || -1) - (a.beds || -1) || a.id - b.id; });
    } else if (state.sort === 'name') {
      list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko') || a.id - b.id; });
    }
    return list;
  }

  function renderDirectory(resetShown) {
    if (!el.grid) return;
    if (resetShown) state.shown = PAGE_SIZE;
    var list = filteredShops();
    var total = list.length;
    var slice = list.slice(0, state.shown);

    el.grid.innerHTML = slice.map(cardHtml).join('');
    el.grid.setAttribute('aria-busy', 'false');

    if (el.count) {
      el.count.textContent = total === 0 ? t('dir.count.zero') : t('dir.count.tpl', { found: total, start: 1, end: slice.length });
    }
    if (el.empty) el.empty.hidden = total !== 0;
    if (el.loading) el.loading.hidden = true;

    var remaining = total - slice.length;
    if (el.moreWrap) el.moreWrap.hidden = remaining <= 0;
    if (el.moreRemaining) el.moreRemaining.textContent = remaining > 0 ? '(' + t('dir.more.remaining', { n: remaining }) + ')' : '';
    if (el.allShown) {
      var allDone = total > PAGE_SIZE && remaining <= 0;
      el.allShown.hidden = !allDone;
      el.allShown.textContent = allDone ? t('dir.alldone', { found: total }) : '';
    }
  }

  function renderTabs() {
    if (!state.shops.length) return;
    var counts = { all: state.shops.length, large: 0, ksca: 0 };
    state.shops.forEach(function (s) { counts[s.category] = (counts[s.category] || 0) + 1; });
    $all('.tab', el.tabs || document).forEach(function (btn) {
      var cat = btn.getAttribute('data-cat');
      btn.setAttribute('aria-pressed', cat === state.cat ? 'true' : 'false');
      var c = $('.tab-count', btn);
      if (c && counts[cat] !== undefined) c.textContent = String(counts[cat]);
    });
  }

  function renderRegionOptions() {
    if (!el.region) return;
    var counts = {};
    state.shops.forEach(function (s) { counts[s.region] = (counts[s.region] || 0) + 1; });
    var entries = Object.keys(counts).map(function (k) { return [k, counts[k]]; });
    entries.sort(function (a, b) { return b[1] - a[1] || regionLabel(a[0]).localeCompare(regionLabel(b[0])); });
    var htmlOpts = '<option value="all">' + esc(t('dir.region.all')) + ' (' + state.shops.length + ')</option>';
    htmlOpts += entries.map(function (e) {
      return '<option value="' + esc(e[0]) + '">' + esc(regionLabel(e[0])) + ' (' + e[1] + ')</option>';
    }).join('');
    el.region.innerHTML = htmlOpts;
    el.region.value = counts[state.region] ? state.region : 'all';
    if (el.region.value !== state.region) state.region = 'all';
  }

  function setCategory(cat) {
    state.cat = cat;
    renderTabs();
    renderDirectory(true);
  }

  function resetFilters() {
    state.q = '';
    state.cat = 'all';
    state.region = 'all';
    state.sort = 'default';
    if (el.search) el.search.value = '';
    if (el.searchBox) el.searchBox.classList.remove('has-value');
    if (el.region) el.region.value = 'all';
    if (el.sort) el.sort.value = 'default';
    renderTabs();
    renderDirectory(true);
  }

  function loadShops() {
    if (!el.grid) return;
    if (el.loading) el.loading.hidden = false;
    if (el.error) el.error.hidden = true;
    if (el.empty) el.empty.hidden = true;
    if (el.moreWrap) el.moreWrap.hidden = true;
    if (el.allShown) el.allShown.hidden = true;
    fetchJSON('data/shops.json').then(function (data) {
      state.shops = (Array.isArray(data) ? data : []).map(function (s) {
        s._digits = String(s.phone || '').replace(/[^0-9]/g, '');
        var h = shopHaystack(s);
        s._q = h._q;
        s._qc = h._qc;
        return s;
      });
      state.shopsLoaded = true;
      if (el.loading) el.loading.hidden = true;
      renderTabs();
      renderRegionOptions();
      renderDirectory(true);
    }).catch(function (err) {
      if (el.loading) el.loading.hidden = true;
      if (el.error) el.error.hidden = false;
      if (el.grid) el.grid.setAttribute('aria-busy', 'false');
      if (window.console && console.warn) console.warn('[ESNAV] shops load failed:', err);
    });
  }

  /* ---------- popular Korean spas (Creatrip affiliate) ---------- */

  function areaLabel(area) {
    var key = AREA_KEY[area];
    return key ? t('pop.area.' + key) : area;
  }

  function spaCardHtml(p) {
    var tags = (p.tags || []).map(function (tag) {
      return '<span class="fact">' + esc(t('tag.' + tag)) + '</span>';
    }).join('');
    var rating = '';
    if (p.rating !== null && p.rating !== undefined) {
      var reviews = (p.reviews !== null && p.reviews !== undefined) ? fmtInt(p.reviews) : '';
      rating = '<span class="spa-rating" aria-label="' + esc(t('pop.rating') + ' ' + p.rating + (reviews ? ', ' + t('pop.reviews', { n: reviews }) : '')) + '">' +
        '<span class="star" aria-hidden="true">★</span>' + Number(p.rating).toFixed(1) +
        '<small>' + esc((p.ratingSource || 'Creatrip') + (reviews ? ' · ' + t('pop.reviews', { n: reviews }) : '')) + '</small></span>';
    }
    var action;
    if (p.affiliateUrl) {
      action = '<a class="btn btn-gold btn-sm spa-book" href="' + esc(p.affiliateUrl) + '" target="_blank" rel="sponsored noopener noreferrer">' +
        '<span>' + esc(t('pop.book')) + '</span><svg class="icon" aria-hidden="true"><use href="#i-ext"></use></svg></a>' +
        '<p class="spa-aff-note">' + esc(t('pop.book.note')) + '</p>';
    } else {
      action = '<span class="btn btn-outline btn-sm is-disabled" role="button" aria-disabled="true">' + esc(t('pop.unavailable')) + '</span>' +
        '<p class="spa-aff-note">' + esc(t('pop.unavailable.desc')) + '</p>';
    }
    var rows = [];
    rows.push(['pop.location', p.location || areaLabel(p.area)]);
    rows.push([p.affiliateUrl ? 'pop.rating' : 'detail.source', p.affiliateUrl ? (p.ratingSource || 'Creatrip') : (p.creatripListed || '')]);
    if (p.note) rows.push(['detail.note', p.note]);
    if (p.verifiedAt) rows.push(['detail.opened', p.verifiedAt]);
    var detailRows = rows.map(function (r) {
      return '<div class="detail-row"><dt>' + esc(t(r[0])) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('');
    var srcHref = p.sourceUrl || '#';
    var srcLabel = p.affiliateUrl ? t('pop.source') : t('pop.source.official');
    return '<article class="spa-card" data-spa-id="' + esc(p.id) + '">' +
      '<div class="spa-top">' +
        '<span class="badge badge-region"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>' + esc(areaLabel(p.area)) + '</span>' +
        rating +
      '</div>' +
      '<h3 class="spa-name"><span class="spa-name-en">' + esc(p.nameEn) + '</span><span class="spa-name-ko">' + esc(p.nameKo) + '</span></h3>' +
      (p.signature ? '<p class="spa-sig">' + esc(p.signature) + '</p>' : '') +
      (tags ? '<div class="shop-facts">' + tags + '</div>' : '') +
      '<div class="spa-actions">' + action + '</div>' +
      '<details class="shop-more">' +
        '<summary><span>' + esc(t('dir.card.details')) + '</span><svg class="icon chev" aria-hidden="true"><use href="#i-chev"></use></svg></summary>' +
        '<dl class="detail-list">' + detailRows + '</dl>' +
        '<p class="spa-detail-links"><a href="' + esc(srcHref) + '" target="_blank" rel="noopener noreferrer">' + esc(srcLabel) + '<svg class="icon" aria-hidden="true"><use href="#i-ext"></use></svg></a></p>' +
      '</details>' +
    '</article>';
  }

  function popularInArea(p) {
    return state.popArea === 'all' || p.area === state.popArea;
  }

  function popularHasTag(p, tag) {
    return tag === 'all' || (p.tags || []).indexOf(tag) !== -1;
  }

  function renderPopular() {
    if (!el.popGrid) return;
    var tokens = tokensOf(state.popQ);
    var list = state.popSpas.filter(function (p) {
      return popularInArea(p) && popularHasTag(p, state.popTag) && matchTokens(p, tokens);
    });
    el.popGrid.innerHTML = list.map(spaCardHtml).join('');
    el.popGrid.setAttribute('aria-busy', 'false');
    if (el.popCount) el.popCount.textContent = list.length === 0 ? t('pop.count.zero') : t('pop.count.tpl', { found: list.length });
    if (el.popLoading) el.popLoading.hidden = true;
    if (el.popEmpty) el.popEmpty.hidden = list.length !== 0;
  }

  function renderPopTabs() {
    if (!el.popTabs) return;
    var tokens = tokensOf(state.popQ);
    $all('.tab', el.popTabs).forEach(function (btn) {
      var area = btn.getAttribute('data-area');
      var on = area === state.popArea;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var c = $('.tab-count', btn);
      if (c && state.popLoaded) {
        c.textContent = String(state.popSpas.filter(function (p) {
          return (area === 'all' || p.area === area) && popularHasTag(p, state.popTag) && matchTokens(p, tokens);
        }).length);
      }
    });
  }

  function renderPopTags() {
    if (!el.popTags) return;
    var tokens = tokensOf(state.popQ);
    var inArea = state.popSpas.filter(function (p) { return popularInArea(p) && matchTokens(p, tokens); });
    var html = '<button class="tag-chip" type="button" data-tag="all" aria-pressed="' + (state.popTag === 'all' ? 'true' : 'false') + '">' +
      '<span>' + esc(t('pop.tag.all')) + '</span><span class="tab-count">' + inArea.length + '</span></button>';
    html += TAG_ORDER.map(function (tag) {
      var n = inArea.filter(function (p) { return popularHasTag(p, tag); }).length;
      return '<button class="tag-chip" type="button" data-tag="' + tag + '" aria-pressed="' + (state.popTag === tag ? 'true' : 'false') + '">' +
        '<span>' + esc(t('tag.' + tag)) + '</span><span class="tab-count">' + n + '</span></button>';
    }).join('');
    el.popTags.innerHTML = html;
  }

  function setPopArea(area) {
    state.popArea = area || 'all';
    renderPopTabs();
    renderPopTags();
    renderPopular();
  }

  function setPopTag(tag) {
    if (tag !== 'all' && TAG_ORDER.indexOf(tag) === -1) tag = 'all';
    state.popTag = tag;
    renderPopTabs();
    renderPopTags();
    renderPopular();
  }

  function setPopQuery(q) {
    state.popQ = q || '';
    if (el.popSearch && el.popSearch.value !== state.popQ) el.popSearch.value = state.popQ;
    if (el.popSearchBox) el.popSearchBox.classList.toggle('has-value', state.popQ.length > 0);
    renderPopTabs();
    renderPopTags();
    renderPopular();
  }

  function resetPopFilters() {
    state.popArea = 'all';
    state.popTag = 'all';
    state.popQ = '';
    if (el.popSearch) el.popSearch.value = '';
    if (el.popSearchBox) el.popSearchBox.classList.remove('has-value');
    renderPopTabs();
    renderPopTags();
    renderPopular();
  }

  function loadPopularSpas() {
    if (!el.popGrid) return;
    if (el.popLoading) el.popLoading.hidden = false;
    if (el.spaError) el.spaError.hidden = true;
    fetchJSON('data/popular-spas.json').then(function (data) {
      state.popSpas = (Array.isArray(data) ? data : []).map(function (p) {
        var h = popHaystack(p);
        p._q = h._q;
        p._qc = h._qc;
        return p;
      });
      state.popLoaded = true;
      if (el.popLoading) el.popLoading.hidden = true;
      renderPopTabs();
      renderPopTags();
      renderPopular();
    }).catch(function (err) {
      if (el.popLoading) el.popLoading.hidden = true;
      if (el.spaError) el.spaError.hidden = false;
      if (el.popGrid) el.popGrid.setAttribute('aria-busy', 'false');
      if (window.console && console.warn) console.warn('[ESNAV] popular spas load failed:', err);
    });
  }

  /* ---------- language ---------- */

  function applyLang(code, opts) {
    opts = opts || {};
    if (SUPPORTED.indexOf(code) === -1) code = 'ko';
    if (!state.i18n || !state.i18n.strings || !state.i18n.strings[code]) return;
    var meta = langMeta(code);
    state.lang = code;
    state.dict = state.i18n.strings[code];
    state.ko = state.i18n.strings.ko || {};

    html.setAttribute('lang', meta.htmlLang || code);
    html.setAttribute('dir', meta.dir === 'rtl' ? 'rtl' : 'ltr');
    html.classList.toggle('is-rtl', meta.dir === 'rtl');

    if (el.langSelect && el.langSelect.value !== code) el.langSelect.value = code;

    applyStatic();
    renderCharts();

    if (state.shopsLoaded) {
      renderTabs();
      renderRegionOptions();
      renderDirectory(false);
    }
    if (state.popLoaded) {
      renderPopTabs();
      renderPopTags();
      renderPopular();
    }

    if (!opts.skipPersist) {
      try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* noop */ }
    }
    if (!opts.skipUrl) syncUrl(code);
  }

  /* ---------- UI chrome ---------- */

  function initChrome() {
    var header = $('.site-header');
    var navToggle = $('#navToggle');
    var nav = $('#mainNav');

    if (navToggle && header && nav) {
      navToggle.addEventListener('click', function () {
        var open = header.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('a')) {
          header.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && header.classList.contains('is-open')) {
          header.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.focus();
        }
      });
    }

    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var revealEls = $all('.reveal');
    if (revealEls.length) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              io.unobserve(entry.target);
            }
          });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
        revealEls.forEach(function (node) { io.observe(node); });
      } else {
        revealEls.forEach(function (node) { node.classList.add('is-in'); });
      }
    }
  }

  function initDirectoryEvents() {
    if (!el.grid) return;
    var searchTimer = null;
    if (el.search) {
      el.search.addEventListener('input', function () {
        if (el.searchBox) el.searchBox.classList.toggle('has-value', el.search.value.length > 0);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.q = el.search.value || '';
          renderDirectory(true);
        }, 120);
      });
      el.search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && el.search.value) {
          e.preventDefault();
          el.search.value = '';
          state.q = '';
          if (el.searchBox) el.searchBox.classList.remove('has-value');
          renderDirectory(true);
        }
      });
    }
    if (el.searchClear && el.search) {
      el.searchClear.addEventListener('click', function () {
        el.search.value = '';
        state.q = '';
        if (el.searchBox) el.searchBox.classList.remove('has-value');
        renderDirectory(true);
        el.search.focus();
      });
    }
    if (el.reset) el.reset.addEventListener('click', resetFilters);
    if (el.emptyReset) el.emptyReset.addEventListener('click', resetFilters);
    if (el.retry) el.retry.addEventListener('click', loadShops);
    if (el.tabs) {
      $all('.tab', el.tabs).forEach(function (btn) {
        btn.addEventListener('click', function () { setCategory(btn.getAttribute('data-cat') || 'all'); });
      });
    }
    if (el.region) {
      el.region.addEventListener('change', function () {
        state.region = el.region.value || 'all';
        renderDirectory(true);
      });
    }
    if (el.sort) {
      el.sort.addEventListener('change', function () {
        state.sort = el.sort.value || 'default';
        renderDirectory(true);
      });
    }
    if (el.more) {
      el.more.addEventListener('click', function () {
        state.shown += PAGE_SIZE;
        renderDirectory(false);
      });
    }
    if (el.popTabs) {
      $all('.tab', el.popTabs).forEach(function (btn) {
        btn.addEventListener('click', function () { setPopArea(btn.getAttribute('data-area')); });
      });
    }
    if (el.popTags) {
      el.popTags.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-tag]') : null;
        if (btn) setPopTag(btn.getAttribute('data-tag'));
      });
    }
    if (el.popEmptyReset) el.popEmptyReset.addEventListener('click', resetPopFilters);
    if (el.popReset) el.popReset.addEventListener('click', resetPopFilters);
    if (el.spaRetry) el.spaRetry.addEventListener('click', loadPopularSpas);

    var popTimer = null;
    if (el.popSearch) {
      el.popSearch.addEventListener('input', function () {
        if (el.popSearchBox) el.popSearchBox.classList.toggle('has-value', el.popSearch.value.length > 0);
        clearTimeout(popTimer);
        popTimer = setTimeout(function () { setPopQuery(el.popSearch.value || ''); }, 120);
      });
      el.popSearch.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && el.popSearch.value) {
          e.preventDefault();
          setPopQuery('');
        }
      });
    }
    if (el.popSearchClear && el.popSearch) {
      el.popSearchClear.addEventListener('click', function () {
        setPopQuery('');
        el.popSearch.focus();
      });
    }
  }

  function cacheElements() {
    el.header = $('.site-header');
    el.langSelect = $('#langSelect');
    el.searchBox = $('#searchBox');
    el.search = $('#shopSearch');
    el.searchClear = $('#searchClear');
    el.reset = $('#dirReset');
    el.tabs = $('#directory .tabs');
    el.popTabs = $('#popTabs');
    el.popTags = $('#popTags');
    el.popSearchBox = $('#popSearchBox');
    el.popSearch = $('#popSearch');
    el.popSearchClear = $('#popSearchClear');
    el.popReset = $('#popReset');
    el.popGrid = $('#spaGrid');
    el.popCount = $('#popCount');
    el.popLoading = $('#spaLoading');
    el.popEmpty = $('#popEmpty');
    el.popEmptyReset = $('#popEmptyReset');
    el.spaError = $('#spaError');
    el.spaRetry = $('#spaRetry');
    el.region = $('#regionSelect');
    el.sort = $('#sortSelect');
    el.count = $('#dirCount');
    el.grid = $('#shopGrid');
    el.loading = $('#dirLoading');
    el.empty = $('#dirEmpty');
    el.emptyReset = $('#dirEmptyReset');
    el.error = $('#dirError');
    el.retry = $('#dirRetry');
    el.moreWrap = $('#dirMoreWrap');
    el.more = $('#dirMore');
    el.moreRemaining = $('#dirMoreRemaining');
    el.allShown = $('#dirAllShown');
  }

  function bindLangSelect() {
    if (!el.langSelect) return;
    el.langSelect.addEventListener('change', function () {
      applyLang(el.langSelect.value);
    });
  }

  /* ---------- boot ---------- */

  function init() {
    cacheElements();
    captureStatic();
    initChrome();
    initDirectoryEvents();
    bindLangSelect();

    // Reflect the initial language choice in the select as early as possible.
    var initial = detectLang();

    fetchJSON('data/i18n.json').then(function (data) {
      state.i18n = data;
      if (!state.i18n.strings.ko) throw new Error('i18n ko strings missing');
      applyLang(initial, { skipPersist: false, skipUrl: false });
      if (el.grid) loadShops();
      if (el.popGrid) loadPopularSpas();
    }).catch(function (err) {
      if (window.console && console.warn) console.warn('[ESNAV] i18n load failed:', err);
      if (el.grid) {
        if (el.loading) el.loading.hidden = true;
        if (el.error) el.error.hidden = false;
      }
    });

    window.addEventListener('popstate', function () {
      if (!state.i18n) return;
      applyLang(detectLang(), { skipPersist: true, skipUrl: true });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
