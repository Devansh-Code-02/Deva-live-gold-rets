/* ==========================================================================
   VK DK Jewellers — Application Logic
   Features:
   - Live spot feed (gold-api.com) with 5-second auto-refresh & Pause/Resume
   - Verified 30 Dec 2026 fallback & real 2021–2026 India historical data
   - Full English / Hindi (हिंदी) language switcher (persisted)
   - High-resolution WhatsApp Status Rate Card generator (9:16 & 1:1 PNG)
   - Top-left 3-line Liquid Glass drawer & dedicated feature sections
   - Interactive Retina Canvas chart (1D–5Y), calculators, & local alerts
   ========================================================================== */

import {
  BASELINE_MARKET,
  CITIES,
  GOLD_TYPES,
  SILVER_TYPES,
  UNITS,
  GST_RATE,
  HALLMARK_FEE_PER_PIECE,
  TROY_OUNCE_GRAMS,
  MARKET_HIGHLIGHTS,
  HISTORY_SOURCE,
  buildHistoricalSeries,
} from './data.js?v=20261230-2';

import { I18N } from './i18n.js?v=20261230-2';

const STORAGE_KEYS = {
  theme: 'vkdk_theme',
  lang: 'vkdk_lang',
  alerts: 'vkdk_alerts_v1',
  intraday: 'vkdk_intraday_v1',
};

const AUTO_REFRESH_SECONDS = 5;

const VIEW_IDS = ['home', 'rates', 'ratecard', 'cities', 'trends', 'calculator', 'exchange', 'alerts', 'about'];

const state = {
  lang: loadLang(),
  activeView: 'home',
  cityView: 'lucknow', // 'lucknow' | 'varanasi' | 'compare'
  metalFilter: 'all', // 'all' | 'gold' | 'silver'
  unitId: '10',
  includeGst: false,
  chartMetal: 'gold22',
  chartRange: '7D',
  rcCity: 'both', // 'both' | 'lucknow' | 'varanasi'
  rcFormat: 'story', // 'story' | 'square'
  rcTheme: 'pearl', // 'pearl' | 'obsidian' | 'gold'
  rcIncludeGst: false,
  rcTagline: '',
  market: { ...BASELINE_MARKET },
  isLiveFeed: false,
  isRefreshing: false,
  autoRefreshEnabled: true,
  countdown: AUTO_REFRESH_SECONDS,
  sessionOpenGold: null,
  sessionOpenSilver: null,
  sessionOpenXauUsd: null,
  sessionOpenXagUsd: null,
  lastTickGoldDir: 0,
  lastTickSilverDir: 0,
  lastFetchedAt: null,
  hoverIdx: null,
  alerts: loadAlerts(),
  intradayTicks: loadIntradayTicks(),
  currentSeries: null,
};

let chartAnimFrame = null;
const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pulseClass(el, className, durationMs = 420) {
  if (!el || prefersReducedMotion()) return;
  el.classList.remove(className);
  // Force reflow so rapid repeated interactions re-trigger smoothly
  void el.offsetWidth;
  el.classList.add(className);
  clearTimeout(el[`__t_${className}`]);
  el[`__t_${className}`] = setTimeout(() => el.classList.remove(className), durationMs);
}

function pulsePriceValues() {
  if (prefersReducedMotion()) return;
  ['heroRateList', 'spotGoldLko', 'spotGoldVns', 'spotSilverLko', 'spotSilverVns', 'slipGrandTotal'].forEach((id) => {
    pulseClass(document.getElementById(id), 'value-pop', 360);
  });
}

// Localization helpers
function t(key) {
  return I18N[state.lang]?.[key] ?? I18N.en[key] ?? key;
}

function cityName(cityId) {
  const c = CITIES[cityId] || CITIES.lucknow;
  return state.lang === 'hi' ? c.nameHi : c.name;
}

function cityHub(cityId) {
  const c = CITIES[cityId] || CITIES.lucknow;
  return state.lang === 'hi' ? c.hubHi : c.hub;
}

function typeName(entry) {
  return state.lang === 'hi' ? entry.nameHi || entry.name : entry.name;
}

function typeDesc(entry) {
  return state.lang === 'hi' ? entry.descHi || entry.desc : entry.desc;
}

function unitFullLabel(unit) {
  return state.lang === 'hi' ? unit.fullLabelHi || unit.fullLabel : unit.fullLabel;
}

// Formatters
const fmtInr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const fmtInr2 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const fmtUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(amount, unitGrams = 10) {
  if (!Number.isFinite(amount)) return '—';
  if (unitGrams === 1 && amount < 1000) return fmtInr2.format(amount);
  return fmtInr.format(Math.round(amount));
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ==========================================================================
// Language Persistence & DOM Translation
// ==========================================================================

function loadLang() {
  try {
    return localStorage.getItem(STORAGE_KEYS.lang) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

function applyLanguage(lang, { notify = false } = {}) {
  state.lang = lang === 'hi' ? 'hi' : 'en';
  document.documentElement.lang = state.lang;
  try {
    localStorage.setItem(STORAGE_KEYS.lang, state.lang);
  } catch {
    // ignore
  }

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const text = t(key);
    if (text) el.textContent = text;
  });

  const langBtn = document.getElementById('langToggle');
  if (langBtn) {
    langBtn.textContent = state.lang === 'hi' ? 'EN' : 'हिंदी';
  }

  const viewPill = document.getElementById('navCurrentView');
  if (viewPill) {
    viewPill.textContent = t(`view_${state.activeView}`);
  }

  const exPrefix = document.getElementById('exPurityPrefix');
  if (exPrefix) {
    exPrefix.textContent = state.lang === 'hi' ? 'शुद्धता जाँच:' : 'Assay Purity:';
  }

  const statusEl = document.getElementById('feedStatus');
  if (statusEl) {
    if (state.isLiveFeed) {
      statusEl.textContent = state.autoRefreshEnabled ? t('liveFeedActive') : t('liveFeedPaused');
    } else {
      statusEl.textContent = t('verifiedFallback');
    }
  }

  const taglineEl = document.getElementById('rcTagline');
  if (taglineEl) {
    taglineEl.placeholder =
      state.lang === 'hi' ? 'BIS 916 हॉलमार्क · शुद्ध विश्वास' : 'BIS 916 Hallmarked · Pure Trust';
  }

  // Repopulate calc options preserving selected value
  const calcSel = document.getElementById('calcType');
  const prevCalcVal = calcSel?.value || 'g22_916';
  populateCalcTypes(prevCalcVal);

  // Sync calcCity labels
  const calcCity = document.getElementById('calcCity');
  if (calcCity) {
    calcCity.options[0].textContent = state.lang === 'hi' ? 'लखनऊ (हज़रतगंज)' : 'Lucknow (Hazratganj)';
    calcCity.options[1].textContent = state.lang === 'hi' ? 'वाराणसी (ठठेरी बाज़ार)' : 'Varanasi (Thatheri Bazar)';
  }

  renderAll({ preserveChartHover: true });
  requestAnimationFrame(() => document.querySelectorAll('.segmented').forEach(positionThumb));
  if (notify) {
    showToast(state.lang === 'hi' ? 'भाषा हिंदी में बदली गई' : 'Language switched to English');
  }
}

// ==========================================================================
// Real Intraday Tick Storage (for 1D Chart)
// ==========================================================================

function loadIntradayTicks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.intraday);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);
    if (parsed.date !== today || !Array.isArray(parsed.ticks)) return [];
    return parsed.ticks.slice(-40);
  } catch {
    return [];
  }
}

function recordIntradayTick(gold24, silver999) {
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  const last = state.intradayTicks[state.intradayTicks.length - 1];
  // Record at most once every 30s unless price meaningfully moved
  if (last && now - last.ts < 30000 && Math.abs(last.gold24 - gold24) < 0.25 && Math.abs(last.silver999 - silver999) < 0.05) {
    return;
  }
  const label = new Date(now).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  state.intradayTicks.push({ ts: now, label, gold24, silver999 });
  if (state.intradayTicks.length > 40) state.intradayTicks.shift();
  try {
    localStorage.setItem(STORAGE_KEYS.intraday, JSON.stringify({ date: today, ticks: state.intradayTicks }));
  } catch {
    // ignore quota errors
  }
}

// ==========================================================================
// Pricing Calculations
// ==========================================================================

function getCityPerGram(typeEntry, cityId, usePrev = false, overrideGst = null) {
  const city = CITIES[cityId] || CITIES.lucknow;
  const gstOn = overrideGst !== null ? overrideGst : state.includeGst;
  const gstMult = gstOn ? 1 + GST_RATE : 1;

  if (typeEntry.metal === 'gold') {
    const base = usePrev ? state.market.gold24PrevPerGram : state.market.gold24PerGram;
    const raw = (base + city.goldOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);
    return raw * gstMult;
  }
  const base = usePrev ? state.market.silver999PrevPerGram : state.market.silver999PerGram;
  const raw = (base + city.silverOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);
  return raw * gstMult;
}

function getBasePerGramExGst(metalKey, cityId, usePrev = false) {
  const city = CITIES[cityId] || CITIES.lucknow;
  if (metalKey === 'gold24') {
    return (usePrev ? state.market.gold24PrevPerGram : state.market.gold24PerGram) + city.goldOffsetPerGram;
  }
  if (metalKey === 'gold22') {
    return ((usePrev ? state.market.gold24PrevPerGram : state.market.gold24PerGram) + city.goldOffsetPerGram) * (22 / 24);
  }
  if (metalKey === 'gold18') {
    return ((usePrev ? state.market.gold24PrevPerGram : state.market.gold24PerGram) + city.goldOffsetPerGram) * (18 / 24);
  }
  return (usePrev ? state.market.silver999PrevPerGram : state.market.silver999PerGram) + city.silverOffsetPerGram;
}

function getSelectedUnit() {
  return UNITS.find((u) => u.id === state.unitId) || UNITS[2];
}

// ==========================================================================
// Live API Feed (gold-api.com free unauthenticated endpoints)
// ==========================================================================

async function fetchJsonWithTimeout(url, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function refreshLiveRates({ manual = false } = {}) {
  if (state.isRefreshing) return;
  state.isRefreshing = true;

  const btn = document.getElementById('refreshRatesBtn');
  const dot = document.getElementById('feedDot');
  const statusEl = document.getElementById('feedStatus');
  const autoLabel = document.getElementById('autoRefreshLabel');

  if (btn && (manual || !state.lastFetchedAt)) btn.classList.add('spinning');
  if (autoLabel && state.autoRefreshEnabled) autoLabel.textContent = t('syncing');
  if (dot && !state.lastFetchedAt) dot.className = 'status-dot loading';

  try {
    const [xauInrRes, xagInrRes, xauUsdRes, xagUsdRes] = await Promise.allSettled([
      fetchJsonWithTimeout('https://api.gold-api.com/price/XAU/INR', 4000),
      fetchJsonWithTimeout('https://api.gold-api.com/price/XAG/INR', 4000),
      fetchJsonWithTimeout('https://api.gold-api.com/price/XAU', 4000),
      fetchJsonWithTimeout('https://api.gold-api.com/price/XAG', 4000),
    ]);

    const xauInr = xauInrRes.status === 'fulfilled' ? Number(xauInrRes.value?.price) : NaN;
    const xagInr = xagInrRes.status === 'fulfilled' ? Number(xagInrRes.value?.price) : NaN;
    const xauUsd = xauUsdRes.status === 'fulfilled' ? Number(xauUsdRes.value?.price) : NaN;
    const xagUsd = xagUsdRes.status === 'fulfilled' ? Number(xagUsdRes.value?.price) : NaN;

    if (Number.isFinite(xauInr) && xauInr > 100000 && Number.isFinite(xagInr) && xagInr > 1000) {
      const parityFactor = 1.15;
      const newGold24 = (xauInr / TROY_OUNCE_GRAMS) * parityFactor;
      const newSilver999 = (xagInr / TROY_OUNCE_GRAMS) * parityFactor;
      const liveXauUsd = Number.isFinite(xauUsd) ? xauUsd : state.market.xauUsd;
      const liveXagUsd = Number.isFinite(xagUsd) ? xagUsd : state.market.xagUsd;

      if (state.isLiveFeed) {
        const gDiff = newGold24 - state.market.gold24PerGram;
        const sDiff = newSilver999 - state.market.silver999PerGram;
        state.lastTickGoldDir = Math.abs(gDiff) >= 0.05 ? (gDiff > 0 ? 1 : -1) : 0;
        state.lastTickSilverDir = Math.abs(sDiff) >= 0.005 ? (sDiff > 0 ? 1 : -1) : 0;
      } else {
        state.sessionOpenGold = newGold24;
        state.sessionOpenSilver = newSilver999;
        state.sessionOpenXauUsd = liveXauUsd;
        state.sessionOpenXagUsd = liveXagUsd;
        state.lastTickGoldDir = 0;
        state.lastTickSilverDir = 0;
      }

      const todayLabel = new Date().toLocaleDateString(state.lang === 'hi' ? 'hi-IN' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      state.market = {
        ...state.market,
        dateLabel: todayLabel,
        gold24PerGram: newGold24,
        gold24PrevPerGram: state.sessionOpenGold ?? newGold24,
        silver999PerGram: newSilver999,
        silver999PrevPerGram: state.sessionOpenSilver ?? newSilver999,
        xauUsd: liveXauUsd,
        xagUsd: liveXagUsd,
        xauUsdPrev: state.sessionOpenXauUsd ?? liveXauUsd,
        xagUsdPrev: state.sessionOpenXagUsd ?? liveXagUsd,
        usdInr: Number.isFinite(xauUsd) && xauUsd > 0 ? xauInr / xauUsd : state.market.usdInr,
        source: 'Live Spot Feed (gold-api.com · 15% India parity)',
      };
      state.isLiveFeed = true;
      state.lastFetchedAt = new Date();
      recordIntradayTick(newGold24, newSilver999);

      if (dot) dot.className = 'status-dot';
      if (statusEl) statusEl.textContent = state.autoRefreshEnabled ? t('liveFeedActive') : t('liveFeedPaused');
      if (manual) showToast(state.lang === 'hi' ? 'लाइव भाव अपडेट हो गए' : 'Updated with live gold & silver spot prices');
    } else {
      throw new Error('Incomplete live feed response');
    }
  } catch {
    state.lastTickGoldDir = 0;
    state.lastTickSilverDir = 0;
    if (!state.isLiveFeed) {
      state.market = { ...BASELINE_MARKET };
      if (dot) dot.className = 'status-dot fallback';
      if (statusEl) statusEl.textContent = t('verifiedFallback');
    }
    state.lastFetchedAt = new Date();
    if (manual) showToast(state.lang === 'hi' ? 'सत्यापित 30 दिसंबर 2026 भाव दिखाए जा रहे हैं' : 'Live API unreachable — showing verified 30 Dec 2026 rates');
  } finally {
    state.isRefreshing = false;
    state.countdown = AUTO_REFRESH_SECONDS;
    if (btn) btn.classList.remove('spinning');
    updateAutoChip();
    renderAll({ preserveChartHover: !manual });
    state.lastTickGoldDir = 0;
    state.lastTickSilverDir = 0;
  }
}

// ==========================================================================
// Rendering Functions
// ==========================================================================

function renderHeroSheet() {
  const titleEl = document.getElementById('sheetCityTitle');
  const hubEl = document.getElementById('sheetCityHub');
  const listEl = document.getElementById('heroRateList');
  const updatedEl = document.getElementById('lastUpdatedText');

  const isCompare = state.cityView === 'compare';
  const cityId = isCompare ? 'lucknow' : state.cityView;

  titleEl.textContent = isCompare ? t('lkoVsVns') : `${cityName(cityId)} ${t('bullion')}`;
  hubEl.textContent = isCompare
    ? `${t('gold10gSilver1kg')} · ${state.includeGst ? t('inclGst') : t('exGst')}`
    : `${cityHub(cityId)} · ${state.includeGst ? t('inclGst') : t('exGst')} · ${t('gold10gSilver1kg')}`;

  const items = [
    { entry: GOLD_TYPES[0], unit: 10, descHi: '999.9 शुद्धता · प्रति 10 ग्राम', descEn: '999.9 Fineness · per 10g' },
    { entry: GOLD_TYPES[4], unit: 10, descHi: '916 हॉलमार्क · प्रति 10 ग्राम', descEn: '916 Jewellery · per 10g' },
    { entry: GOLD_TYPES[6], unit: 10, descHi: '750 जड़ित · प्रति 10 ग्राम', descEn: '750 Studded · per 10g' },
    { entry: SILVER_TYPES[1], unit: 1000, descHi: 'शुद्ध चाँदी · प्रति 1 किग्रा', descEn: 'Pure Chandi · per 1 Kg' },
  ];

  listEl.innerHTML = items
    .map(({ entry, unit, descHi, descEn }) => {
      const label = typeName(entry);
      const desc = state.lang === 'hi' ? descHi : descEn;
      const dir = entry.metal === 'silver' ? state.lastTickSilverDir : state.lastTickGoldDir;
      const tickCls = dir > 0 ? 'tick-up' : dir < 0 ? 'tick-down' : '';

      if (isCompare) {
        const lko = getCityPerGram(entry, 'lucknow') * unit;
        const vns = getCityPerGram(entry, 'varanasi') * unit;
        const diff = Math.round(lko - vns);
        const diffStr = diff === 0 ? (state.lang === 'hi' ? 'समान' : 'Parity') : diff > 0 ? `LKO +${fmtInr.format(Math.abs(diff))}` : `VNS +${fmtInr.format(Math.abs(diff))}`;
        return `
          <div class="hero-rate-row ${tickCls}">
            <div>
              <div class="hr-name">${label}</div>
              <div class="hr-desc">LKO ${formatMoney(lko, unit)} · VNS ${formatMoney(vns, unit)}</div>
            </div>
            <div class="hr-right">
              <div class="hr-price num">${diffStr}</div>
              <div class="hr-delta up">${unit === 1000 ? t('per1kg') : t('per10g')}</div>
            </div>
          </div>`;
      }

      const cur = getCityPerGram(entry, cityId) * unit;
      const prev = getCityPerGram(entry, cityId, true) * unit;
      const delta = Math.round(cur - prev);
      const isFlat = delta === 0 && state.isLiveFeed;
      const isUp = delta >= 0;
      const sign = isUp ? '+' : '−';
      const badgeHtml = isFlat
        ? `<span class="hr-delta up">${t('live')}</span>`
        : `<span class="hr-delta num ${isUp ? 'up' : 'down'}">${sign}${fmtInr.format(Math.abs(delta))}</span>`;
      return `
        <div class="hero-rate-row ${tickCls}">
          <div>
            <div class="hr-name">${label}</div>
            <div class="hr-desc">${desc}</div>
          </div>
          <div class="hr-right">
            <div class="hr-price num">${formatMoney(cur, unit)}</div>
            ${badgeHtml}
          </div>
        </div>`;
    })
    .join('');

  if (state.lastFetchedAt) {
    const timeStr = state.lastFetchedAt.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const updWord = state.lang === 'hi' ? 'अपडेट' : 'Updated';
    updatedEl.textContent = `${state.market.dateLabel} · ${updWord} ${timeStr}`;
  }
}

function renderTicker() {
  const xau = state.market.xauUsd;
  const xag = state.market.xagUsd;
  const xauChg = ((xau - state.market.xauUsdPrev) / state.market.xauUsdPrev) * 100;
  const xagChg = ((xag - state.market.xagUsdPrev) / state.market.xagUsdPrev) * 100;
  const ratio = xau / xag;

  const lko22 = getBasePerGramExGst('gold22', 'lucknow') * 10;
  const vns22 = getBasePerGramExGst('gold22', 'varanasi') * 10;
  const spread = Math.round(lko22 - vns22);

  document.getElementById('tickerXau').textContent = fmtUsd.format(xau);
  document.getElementById('tickerXag').textContent = fmtUsd.format(xag);
  document.getElementById('tickerFx').textContent = `₹${state.market.usdInr.toFixed(2)}`;
  document.getElementById('tickerRatio').textContent = `${ratio.toFixed(1)} : 1`;
  document.getElementById('tickerSpread').textContent =
    spread === 0 ? 'Parity' : `${spread > 0 ? 'LKO +' : 'VNS +'}₹${Math.abs(spread)} / 10g`;

  const xauEl = document.getElementById('tickerXauChg');
  if (state.isLiveFeed && Math.abs(xauChg) < 0.005) {
    xauEl.textContent = t('spot');
    xauEl.className = 'ticker-chg up';
  } else {
    xauEl.textContent = `${xauChg >= 0 ? '+' : ''}${xauChg.toFixed(2)}%`;
    xauEl.className = `ticker-chg num ${xauChg >= 0 ? 'up' : 'down'}`;
  }

  const xagEl = document.getElementById('tickerXagChg');
  if (state.isLiveFeed && Math.abs(xagChg) < 0.005) {
    xagEl.textContent = t('spot');
    xagEl.className = 'ticker-chg up';
  } else {
    xagEl.textContent = `${xagChg >= 0 ? '+' : ''}${xagChg.toFixed(2)}%`;
    xagEl.className = `ticker-chg num ${xagChg >= 0 ? 'up' : 'down'}`;
  }
}

function renderSpotlightCards() {
  const unit = getSelectedUnit();
  const silverUnitObj = unit.grams < 10 ? UNITS[5] : unit;

  document.getElementById('spotGoldLko').textContent = formatMoney(getCityPerGram(GOLD_TYPES[0], 'lucknow') * unit.grams, unit.grams);
  document.getElementById('spotGoldVns').textContent = formatMoney(getCityPerGram(GOLD_TYPES[0], 'varanasi') * unit.grams, unit.grams);
  document.getElementById('spotGoldUnitLko').textContent = unitFullLabel(unit);
  document.getElementById('spotGoldUnitVns').textContent = unitFullLabel(unit);

  document.getElementById('spotSilverLko').textContent = formatMoney(getCityPerGram(SILVER_TYPES[1], 'lucknow') * silverUnitObj.grams, silverUnitObj.grams);
  document.getElementById('spotSilverVns').textContent = formatMoney(getCityPerGram(SILVER_TYPES[1], 'varanasi') * silverUnitObj.grams, silverUnitObj.grams);
  document.getElementById('spotSilverUnitLko').textContent = unitFullLabel(silverUnitObj);
  document.getElementById('spotSilverUnitVns').textContent = unitFullLabel(silverUnitObj);
}

function renderRateTable() {
  const thead = document.getElementById('rateTableHead');
  const tbody = document.getElementById('rateTableBody');
  const basisNote = document.getElementById('boardBasisNote');
  const sourceNote = document.getElementById('boardSourceNote');

  const unit = getSelectedUnit();
  const uLabel = state.lang === 'hi' ? unit.labelHi || unit.label : unit.label;
  const showCompare = state.cityView === 'compare';
  const activeCity = showCompare ? 'lucknow' : state.cityView;

  if (showCompare) {
    thead.innerHTML = `
      <tr>
        <th>${t('thMetal')}</th>
        <th class="r">${t('lucknow')} (${uLabel})</th>
        <th class="r">${t('varanasi')} (${uLabel})</th>
        <th class="r">${t('thSpread')}</th>
        <th class="r">${t('thDayChange')}</th>
      </tr>`;
  } else {
    thead.innerHTML = `
      <tr>
        <th>${t('thMetal')}</th>
        <th class="r">${cityName(activeCity)} (${uLabel})</th>
        <th class="r">${t('thYesterday')}</th>
        <th class="r">${t('thDayChange')}</th>
        <th class="r">${t('thGstVal')}</th>
      </tr>`;
  }

  const sections = [];
  if (state.metalFilter === 'all' || state.metalFilter === 'gold') {
    sections.push({ heading: t('goldGroupHead'), items: GOLD_TYPES });
  }
  if (state.metalFilter === 'all' || state.metalFilter === 'silver') {
    sections.push({ heading: t('silverGroupHead'), items: SILVER_TYPES });
  }

  const rowsHtml = [];
  for (const sec of sections) {
    rowsHtml.push(`<tr class="group-row"><td colspan="5">${sec.heading}</td></tr>`);
    for (const item of sec.items) {
      const isSilver = item.metal === 'silver';
      const lkoVal = getCityPerGram(item, 'lucknow') * unit.grams;
      const vnsVal = getCityPerGram(item, 'varanasi') * unit.grams;
      const curVal = getCityPerGram(item, activeCity) * unit.grams;
      const prevVal = getCityPerGram(item, activeCity, true) * unit.grams;
      const dayDelta = curVal - prevVal;
      const isFlatLive = Math.round(dayDelta) === 0 && state.isLiveFeed;
      const isUp = dayDelta >= 0;
      const deltaStr = isFlatLive ? t('live') : `${isUp ? '+' : '−'}${formatMoney(Math.abs(dayDelta), unit.grams)}`;

      if (showCompare) {
        const diff = Math.round(lkoVal - vnsVal);
        const diffText = diff === 0 ? (state.lang === 'hi' ? 'समान' : 'Same') : diff > 0 ? `LKO +${fmtInr.format(Math.abs(diff))}` : `VNS +${fmtInr.format(Math.abs(diff))}`;
        rowsHtml.push(`
          <tr>
            <td>
              <div class="rate-type">
                <span>${typeName(item)}</span>
                <span class="purity-tag ${isSilver ? 'silver' : ''}">${item.badge}</span>
              </div>
              <div class="rate-sub">${typeDesc(item)}</div>
            </td>
            <td class="r price-cell num">${formatMoney(lkoVal, unit.grams)}</td>
            <td class="r price-cell num">${formatMoney(vnsVal, unit.grams)}</td>
            <td class="r"><span class="diff-pill flat num">${diffText}</span></td>
            <td class="r"><span class="diff-pill num ${isFlatLive ? 'up' : isUp ? 'up' : 'down'}">${deltaStr}</span></td>
          </tr>`);
      } else {
        const gstOnly = (curVal / (state.includeGst ? 1 + GST_RATE : 1)) * GST_RATE;
        rowsHtml.push(`
          <tr>
            <td>
              <div class="rate-type">
                <span>${typeName(item)}</span>
                <span class="purity-tag ${isSilver ? 'silver' : ''}">${item.badge}</span>
              </div>
              <div class="rate-sub">${typeDesc(item)}</div>
            </td>
            <td class="r price-cell num">${formatMoney(curVal, unit.grams)}</td>
            <td class="r price-cell muted num">${formatMoney(prevVal, unit.grams)}</td>
            <td class="r"><span class="diff-pill num ${isFlatLive ? 'up' : isUp ? 'up' : 'down'}">${deltaStr}</span></td>
            <td class="r price-cell muted num">${formatMoney(gstOnly, unit.grams)}</td>
          </tr>`);
      }
    }
  }

  tbody.innerHTML = rowsHtml.join('');
  basisNote.textContent =
    state.lang === 'hi'
      ? `आधार: ${state.includeGst ? t('inclGst') : t('exGst')} (${unitFullLabel(unit)}) · आभूषणों पर मेकिंग चार्ज व ₹45 BIS HUID अलग।`
      : `Basis: ${state.includeGst ? 'Inclusive of 3% GST' : 'Ex-GST Sarrafa Reference'} (${unitFullLabel(unit)}) · Making charges & BIS HUID hallmarking extra on jewellery.`;
  sourceNote.textContent = state.market.source;
}

function renderCitiesGrid() {
  const grid = document.getElementById('citiesGrid');
  const cityList = Object.values(CITIES);

  grid.innerHTML = cityList
    .map((city) => {
      const g24 = getCityPerGram(GOLD_TYPES[0], city.id) * 10;
      const g22 = getCityPerGram(GOLD_TYPES[4], city.id) * 10;
      const s999 = getCityPerGram(SILVER_TYPES[1], city.id) * 1000;
      const selectable = city.id === 'lucknow' || city.id === 'varanasi';
      return `
        <article class="city-card glass-panel glass-lens ${city.featured ? 'featured' : ''}"
          ${selectable ? `data-pick-city="${city.id}"` : ''}>
          <div class="city-card-head">
            <div>
              <div class="city-name">${cityName(city.id)}</div>
              <div class="city-hub">${cityHub(city.id)}</div>
            </div>
            ${city.featured ? `<span class="purity-tag">${t('primary')}</span>` : ''}
          </div>
          <div class="city-stats">
            <div class="city-stat-row">
              <span>${state.lang === 'hi' ? '24K सोना / 10g' : '24K Gold / 10g'}</span>
              <span class="num">${fmtInr.format(Math.round(g24))}</span>
            </div>
            <div class="city-stat-row">
              <span>${state.lang === 'hi' ? '22K सोना / 10g' : '22K Gold / 10g'}</span>
              <span class="num">${fmtInr.format(Math.round(g22))}</span>
            </div>
            <div class="city-stat-row">
              <span>${state.lang === 'hi' ? '999 चाँदी / Kg' : '999 Silver / Kg'}</span>
              <span class="num">${fmtInr.format(Math.round(s999))}</span>
            </div>
          </div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-pick-city]').forEach((card) => {
    card.addEventListener('click', () => {
      const target = card.getAttribute('data-pick-city');
      state.cityView = target;
      setSegmentedValue('city', target);
      renderAll();
      navigateTo('rates');
      showToast(state.lang === 'hi' ? `${cityName(target)} के लाइव भाव` : `Showing live rates for ${cityName(target)}`);
    });
  });
}

// ==========================================================================
// Real Historical Price Chart (1D Intraday + Verified 2021–2026 Closes)
// ==========================================================================

function updateChart({ preserveHover = false, animate = false } = {}) {
  const lkoGram = getBasePerGramExGst(state.chartMetal, 'lucknow');
  const vnsGram = getBasePerGramExGst(state.chartMetal, 'varanasi');
  const series = buildHistoricalSeries(state.chartMetal, state.chartRange, lkoGram, vnsGram, state.intradayTicks);
  state.currentSeries = series;

  if (!preserveHover || state.hoverIdx === null || state.hoverIdx >= series.labels.length) {
    state.hoverIdx = null;
    updateChartReadout(series.labels.length - 1);
  } else {
    updateChartReadout(state.hoverIdx);
  }
  updateHistoryHighlights();
  drawChart({ animate });
}

function updateHistoryHighlights() {
  const hl = MARKET_HIGHLIGHTS[state.chartMetal] || MARKET_HIGHLIGHTS.gold22;
  document.getElementById('hlPeakVal').textContent = hl.high2026;
  document.getElementById('hlPeakDate').textContent = hl.highDate;
  document.getElementById('hlStartVal').textContent = hl.start2026;
  const yoyEl = document.getElementById('hlYoyVal');
  yoyEl.textContent = hl.yoyPct;
  yoyEl.style.color = hl.yoyPct.startsWith('+') ? 'var(--up)' : 'var(--down)';
}

function updateChartReadout(idx) {
  const s = state.currentSeries;
  if (!s) return;
  const safeIdx = Math.max(0, Math.min(idx, s.labels.length - 1));
  const metalNames =
    state.lang === 'hi'
      ? { gold24: '24K शुद्ध सोना', gold22: '22K BIS हॉलमार्क सोना', gold18: '18K ज्वैलरी सोना', silver999: '999 फाइन चाँदी' }
      : { gold24: '24K Fine Gold', gold22: '22K BIS Hallmark Gold', gold18: '18K Jewellery Gold', silver999: '999 Fine Silver' };

  const activeSeries = state.cityView === 'varanasi' ? s.varanasi : s.lucknow;
  const val = activeSeries[safeIdx];
  const first = activeSeries[0];
  const diff = val - first;
  const pct = first > 0 ? (diff / first) * 100 : 0;
  const isUp = diff >= 0;

  document.getElementById('chartMetricLabel').textContent = `${metalNames[state.chartMetal]} · ${s.unitLabel === 'per 1 Kg' ? t('per1kg') : t('per10g')}`;
  document.getElementById('chartPriceVal').textContent = fmtInr.format(val);
  const chgEl = document.getElementById('chartChangeVal');
  chgEl.textContent = `${isUp ? '+' : '−'}${fmtInr.format(Math.abs(diff))} (${isUp ? '+' : ''}${pct.toFixed(2)}%)`;
  chgEl.className = `chart-change num ${isUp ? 'up' : 'down'}`;

  document.getElementById('chartHoverMeta').textContent = `${s.labels[safeIdx]} · ${t('lucknow')} ${fmtInr.format(s.lucknow[safeIdx])} · ${t('varanasi')} ${fmtInr.format(s.varanasi[safeIdx])}`;

  const allVals = s.lucknow.concat(s.varanasi);
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const srcNote = state.chartRange === '1D'
    ? (s.isRealIntraday ? 'Live session ticks' : 'Prev close → Live')
    : HISTORY_SOURCE.split('·')[0].trim();
  document.getElementById('chartRangeSummary').textContent = `${state.chartRange}: ${fmtInr.format(minVal)} – ${fmtInr.format(maxVal)} · ${srcNote}`;
}

function getChartPad(width) {
  if (width < 420) return { top: 18, right: 10, bottom: 28, left: 60 };
  if (width < 640) return { top: 18, right: 12, bottom: 30, left: 68 };
  return { top: 20, right: 16, bottom: 32, left: 82 };
}

function drawChart({ animate = false } = {}) {
  const canvas = document.getElementById('priceChart');
  const s = state.currentSeries;
  if (!canvas || !s) return;

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  if (chartAnimFrame) {
    cancelAnimationFrame(chartAnimFrame);
    chartAnimFrame = null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  const ctx = canvas.getContext('2d');
  const w = rect.width;
  const h = rect.height;
  const pad = getChartPad(w);
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const styles = getComputedStyle(document.documentElement);
  const goldCol = styles.getPropertyValue('--gold').trim();
  const silverCol = styles.getPropertyValue('--silver').trim();
  const textCol = styles.getPropertyValue('--text-tertiary').trim();
  const lineCol = styles.getPropertyValue('--glass-hairline').trim();

  const allVals = s.lucknow.concat(s.varanasi);
  const minRaw = Math.min(...allVals);
  const maxRaw = Math.max(...allVals);
  const buffer = Math.max((maxRaw - minRaw) * 0.14, minRaw * 0.002);
  const minY = minRaw - buffer;
  const maxY = maxRaw + buffer;

  const n = s.labels.length;
  const xAt = (i) => pad.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = (v) => pad.top + (1 - (v - minY) / (maxY - minY)) * plotH;

  function traceLine(arr) {
    ctx.beginPath();
    for (let i = 0; i < arr.length; i++) {
      const x = xAt(i);
      const y = yAt(arr[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }

  const renderFrame = (progress) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const fontSize = w < 420 ? 9.5 : 11;
    ctx.font = `500 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const ySteps = 4;
    const useCompact = ((maxY - minY) / Math.max(minY, 1) > 0.12 && minY >= 100000) || (w < 380 && minY >= 100000);
    for (let k = 0; k <= ySteps; k++) {
      const val = minY + (k / ySteps) * (maxY - minY);
      const y = yAt(val);
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = textCol;
      const label = useCompact ? `₹${(val / 100000).toFixed(2)}L` : fmtInr.format(Math.round(val));
      ctx.fillText(label, pad.left - 8, y);
    }

    ctx.save();
    if (progress < 1) {
      ctx.beginPath();
      ctx.rect(pad.left - 2, pad.top - 10, (plotW + 8) * progress, plotH + 20);
      ctx.clip();
    }

    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
    grad.addColorStop(0, 'rgba(181, 134, 34, 0.22)');
    grad.addColorStop(1, 'rgba(181, 134, 34, 0.0)');
    traceLine(s.lucknow);
    ctx.lineTo(xAt(n - 1), pad.top + plotH);
    ctx.lineTo(xAt(0), pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.setLineDash([4, 4]);
    traceLine(s.varanasi);
    ctx.strokeStyle = silverCol;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    traceLine(s.lucknow);
    ctx.strokeStyle = goldCol;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const maxTicks = w < 380 ? 3 : w < 640 ? 4 : 6;
    const step = Math.max(1, Math.ceil(n / maxTicks));
    for (let i = 0; i < n; i += step) {
      ctx.fillText(s.labels[i], xAt(i), pad.top + plotH + 10);
    }
    if ((n - 1) % step !== 0 && xAt(n - 1) - xAt(Math.floor((n - 1) / step) * step) > 42) {
      ctx.fillText(s.labels[n - 1], xAt(n - 1), pad.top + plotH + 10);
    }

    const focusIdx = state.hoverIdx !== null ? state.hoverIdx : n - 1;
    const fx = xAt(focusIdx);
    const fyLko = yAt(s.lucknow[focusIdx]);
    const fyVns = yAt(s.varanasi[focusIdx]);

    if (progress >= 0.85) {
      const dotAlpha = Math.min(1, (progress - 0.85) / 0.15);
      ctx.save();
      ctx.globalAlpha = dotAlpha;

      if (state.hoverIdx !== null) {
        ctx.strokeStyle = goldCol;
        ctx.globalAlpha = 0.35 * dotAlpha;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fx, pad.top);
        ctx.lineTo(fx, pad.top + plotH);
        ctx.stroke();
        ctx.globalAlpha = dotAlpha;
      }

      ctx.fillStyle = silverCol;
      ctx.beginPath();
      ctx.arc(fx, fyVns, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = goldCol;
      ctx.beginPath();
      ctx.arc(fx, fyLko, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }
  };

  if (!animate || prefersReducedMotion()) {
    renderFrame(1);
    return;
  }

  const duration = 520;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    renderFrame(eased);
    if (t < 1) {
      chartAnimFrame = requestAnimationFrame(tick);
    } else {
      chartAnimFrame = null;
    }
  };
  renderFrame(0);
  chartAnimFrame = requestAnimationFrame(tick);
}

function bindChartPointer() {
  const canvas = document.getElementById('priceChart');
  if (!canvas) return;

  const handleMove = (clientX) => {
    if (!state.currentSeries) return;
    const rect = canvas.getBoundingClientRect();
    const pad = getChartPad(rect.width);
    const ratio = (clientX - rect.left - pad.left) / Math.max(rect.width - pad.left - pad.right, 1);
    const n = state.currentSeries.labels.length;
    const idx = Math.max(0, Math.min(n - 1, Math.round(ratio * (n - 1))));
    if (idx !== state.hoverIdx) {
      state.hoverIdx = idx;
      updateChartReadout(idx);
      drawChart();
    }
  };

  canvas.addEventListener('pointermove', (e) => handleMove(e.clientX));
  canvas.addEventListener('pointerdown', (e) => handleMove(e.clientX));
  canvas.addEventListener('pointerleave', () => {
    if (!state.currentSeries) return;
    state.hoverIdx = null;
    updateChartReadout(state.currentSeries.labels.length - 1);
    drawChart();
  });
}

// ==========================================================================
// WhatsApp Status Rate Card Generator (1080×1920 Story & 1080×1080 Post)
// ==========================================================================

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRateCard() {
  const canvas = document.getElementById('rateCardCanvas');
  if (!canvas) return;

  const isSquare = state.rcFormat === 'square';
  const W = 1080;
  const H = isSquare ? 1080 : 1920;
  canvas.width = W;
  canvas.height = H;

  const frame = document.getElementById('rcCanvasFrame');
  if (frame) frame.classList.toggle('square', isSquare);
  const resNote = document.getElementById('rcResolutionNote');
  if (resNote) resNote.textContent = `${W} × ${H} px · High-res PNG`;

  const ctx = canvas.getContext('2d');
  const palettes = {
    pearl: {
      bg1: '#faf6ef',
      bg2: '#ebe1cf',
      glow1: 'rgba(197, 150, 44, 0.22)',
      glow2: 'rgba(175, 190, 210, 0.25)',
      cardBg: 'rgba(255, 254, 251, 0.84)',
      cardBorder: 'rgba(154, 111, 20, 0.22)',
      ink: '#181511',
      muted: '#615b50',
      gold: '#9a6f14',
      goldFill1: '#d8b25a',
      goldFill2: '#9a6f14',
      line: 'rgba(24, 21, 17, 0.09)',
      badgeBg: 'rgba(181, 134, 34, 0.12)',
    },
    obsidian: {
      bg1: '#171512',
      bg2: '#0d0c0a',
      glow1: 'rgba(224, 185, 96, 0.22)',
      glow2: 'rgba(92, 108, 128, 0.2)',
      cardBg: 'rgba(30, 27, 23, 0.86)',
      cardBorder: 'rgba(224, 185, 96, 0.28)',
      ink: '#f6f1e8',
      muted: '#b9b0a2',
      gold: '#e2bc63',
      goldFill1: '#ebd083',
      goldFill2: '#ab7e1e',
      line: 'rgba(255, 245, 220, 0.1)',
      badgeBg: 'rgba(224, 185, 96, 0.16)',
    },
    gold: {
      bg1: '#f5e6c4',
      bg2: '#dfbd7a',
      glow1: 'rgba(255, 250, 235, 0.55)',
      glow2: 'rgba(154, 111, 20, 0.2)',
      cardBg: 'rgba(255, 252, 244, 0.82)',
      cardBorder: 'rgba(128, 86, 10, 0.24)',
      ink: '#1d160c',
      muted: '#5c4928',
      gold: '#7d5409',
      goldFill1: '#b8861e',
      goldFill2: '#754e06',
      line: 'rgba(29, 22, 12, 0.11)',
      badgeBg: 'rgba(125, 84, 9, 0.12)',
    },
  };
  const p = palettes[state.rcTheme] || palettes.pearl;

  // Ambient background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, p.bg1);
  bg.addColorStop(1, p.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft daylight/gold caustic glows
  const g1 = ctx.createRadialGradient(W * 0.18, H * 0.12, 40, W * 0.18, H * 0.12, W * 0.72);
  g1.addColorStop(0, p.glow1);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.86, H * 0.82, 40, W * 0.86, H * 0.82, W * 0.65);
  g2.addColorStop(0, p.glow2);
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Subtle heritage double frame
  const padOut = isSquare ? 40 : 52;
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 2;
  drawRoundRect(ctx, padOut, padOut, W - padOut * 2, H - padOut * 2, 42);
  ctx.stroke();

  const cx = W / 2;
  const hi = state.lang === 'hi';
  let y = isSquare ? 96 : 150;

  // Circular VD Monogram
  const rLogo = isSquare ? 44 : 58;
  const logoGrad = ctx.createLinearGradient(cx - rLogo, y - rLogo, cx + rLogo, y + rLogo);
  logoGrad.addColorStop(0, p.goldFill1);
  logoGrad.addColorStop(1, p.goldFill2);
  ctx.fillStyle = logoGrad;
  ctx.beginPath();
  ctx.arc(cx, y + rLogo * 0.5, rLogo, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fffdf8';
  ctx.font = `700 ${isSquare ? 36 : 48}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VD', cx, y + rLogo * 0.5 + 3);

  y += rLogo * 2 + (isSquare ? 22 : 42);

  // Brand name
  ctx.fillStyle = p.ink;
  ctx.font = `600 ${isSquare ? 56 : 74}px "Cormorant Garamond", "Noto Sans Devanagari", Georgia, serif`;
  ctx.fillText(hi ? 'वीके डीके ज्वैलर्स' : 'VK DK Jewellers', cx, y);

  y += isSquare ? 46 : 62;
  ctx.fillStyle = p.gold;
  ctx.font = `700 ${isSquare ? 22 : 28}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
  const headingTxt = hi ? 'आज का सोने-चाँदी का भाव' : "TODAY'S GOLD & SILVER RATES";
  ctx.fillText(headingTxt, cx, y);

  y += isSquare ? 36 : 48;
  const cityLabel =
    state.rcCity === 'both'
      ? hi ? 'लखनऊ · वाराणसी' : 'Lucknow · Varanasi'
      : cityName(state.rcCity);
  const taxLabel = state.rcIncludeGst ? t('inclGst') : t('exGst');
  const dateDisplay = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillStyle = p.muted;
  ctx.font = `500 ${isSquare ? 20 : 25}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
  ctx.fillText(`${cityLabel}  •  ${dateDisplay}  •  ${taxLabel}`, cx, y);

  // Rate Card Table Container
  y += isSquare ? 44 : 78;
  const boxX = isSquare ? 78 : 88;
  const boxW = W - boxX * 2;
  const rows = [
    { entry: GOLD_TYPES[0], unit: 10, label: hi ? '24K शुद्ध सोना (999.9)' : '24K Pure Gold', sub: hi ? 'प्रति 10 ग्राम' : '999.9 Fine · per 10g' },
    { entry: GOLD_TYPES[4], unit: 10, label: hi ? '22K BIS हॉलमार्क (916)' : '22K BIS Hallmark', sub: hi ? 'प्रति 10 ग्राम' : '916 Jewellery · per 10g' },
    { entry: GOLD_TYPES[6], unit: 10, label: hi ? '18K ज्वैलरी सोना (750)' : '18K Gold', sub: hi ? 'प्रति 10 ग्राम' : '750 Studded · per 10g' },
    { entry: GOLD_TYPES[9], unit: 10, label: hi ? '14K हल्का सोना (585)' : '14K Daily Gold', sub: hi ? 'प्रति 10 ग्राम' : '585 Lightweight · per 10g' },
    { entry: SILVER_TYPES[1], unit: 1000, label: hi ? '999 फाइन चाँदी' : '999 Fine Silver', sub: hi ? 'प्रति 1 किग्रा' : 'Pure Chandi · per 1 Kg' },
    { entry: SILVER_TYPES[3], unit: 10, label: hi ? '925 स्टर्लिंग चाँदी' : '925 Sterling Silver', sub: hi ? 'प्रति 10 ग्राम' : 'Jewellery · per 10g' },
  ];

  const rowH = isSquare ? 82 : 148;
  const headH = isSquare ? 54 : 78;
  const boxH = headH + rows.length * rowH + (isSquare ? 14 : 26);

  ctx.fillStyle = p.cardBg;
  drawRoundRect(ctx, boxX, y, boxW, boxH, 34);
  ctx.fill();
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Table Header
  ctx.font = `700 ${isSquare ? 19 : 24}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
  ctx.fillStyle = p.muted;
  ctx.textBaseline = 'middle';
  const hy = y + headH / 2 + 4;
  ctx.textAlign = 'left';
  ctx.fillText(hi ? 'शुद्धता / प्रकार' : 'PURITY', boxX + 42, hy);

  if (state.rcCity === 'both') {
    ctx.textAlign = 'right';
    ctx.fillText(hi ? 'लखनऊ' : 'LUCKNOW', boxX + boxW - 265, hy);
    ctx.fillText(hi ? 'वाराणसी' : 'VARANASI', boxX + boxW - 42, hy);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(cityName(state.rcCity).toUpperCase(), boxX + boxW - 42, hy);
  }

  // Rows
  let ry = y + headH;
  rows.forEach((row, idx) => {
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(boxX + 38, ry);
    ctx.lineTo(boxX + boxW - 38, ry);
    ctx.stroke();

    const midY = ry + rowH / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = p.ink;
    ctx.font = `700 ${isSquare ? 24 : 33}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(row.label, boxX + 42, midY - (isSquare ? 11 : 18));

    ctx.fillStyle = p.muted;
    ctx.font = `500 ${isSquare ? 16 : 23}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(row.sub, boxX + 42, midY + (isSquare ? 16 : 22));

    ctx.textAlign = 'right';
    ctx.fillStyle = idx === 1 ? p.gold : p.ink;
    ctx.font = `700 ${isSquare ? 26 : 36}px "Plus Jakarta Sans", sans-serif`;

    if (state.rcCity === 'both') {
      const lko = fmtInr.format(Math.round(getCityPerGram(row.entry, 'lucknow', false, state.rcIncludeGst) * row.unit));
      const vns = fmtInr.format(Math.round(getCityPerGram(row.entry, 'varanasi', false, state.rcIncludeGst) * row.unit));
      ctx.fillText(lko, boxX + boxW - 265, midY);
      ctx.fillText(vns, boxX + boxW - 42, midY);
    } else {
      const val = fmtInr.format(Math.round(getCityPerGram(row.entry, state.rcCity, false, state.rcIncludeGst) * row.unit));
      ctx.fillText(val, boxX + boxW - 42, midY);
    }
    ry += rowH;
  });

  // Tagline Pill & Footer
  const tagline = (state.rcTagline || '').trim() || (hi ? 'BIS 916 हॉलमार्क · शुद्ध विश्वास' : 'BIS 916 Hallmarked · Pure Trust');
  const footY = y + boxH + (isSquare ? 42 : 95);
  ctx.font = `600 ${isSquare ? 20 : 28}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
  const tagW = Math.min(boxW, ctx.measureText(tagline).width + 72);
  ctx.fillStyle = p.badgeBg;
  drawRoundRect(ctx, cx - tagW / 2, footY - (isSquare ? 22 : 34), tagW, isSquare ? 44 : 68, 999);
  ctx.fill();
  ctx.fillStyle = p.gold;
  ctx.textAlign = 'center';
  ctx.fillText(tagline, cx, footY + 2);

  if (!isSquare) {
    const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    ctx.fillStyle = p.muted;
    ctx.font = `500 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(
      hi
        ? `समय: ${timeStr} • मेकिंग चार्ज अलग • केवल संकेतात्मक भाव`
        : `Updated ${timeStr} • Making charges extra • Indicative market rates`,
      cx,
      H - 135
    );
    ctx.fillStyle = p.gold;
    ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('VK DK Jewellers  •  Deva Live Gold Rates', cx, H - 92);
  }
}

function buildRateCardText() {
  const hi = state.lang === 'hi';
  const tax = state.rcIncludeGst ? t('inclGst') : t('exGst');
  const dateStr = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const cities = state.rcCity === 'both' ? ['lucknow', 'varanasi'] : [state.rcCity];

  const lines = [
    hi ? `✨ *वीके डीके ज्वैलर्स — आज का भाव (${dateStr})*` : `✨ *VK DK Jewellers — Today's Live Rates (${dateStr})*`,
    `(${tax})`,
    '',
  ];

  for (const cid of cities) {
    lines.push(`📍 *${cityName(cid)}*`);
    lines.push(`• 24K (999.9) / 10g: ${fmtInr.format(Math.round(getCityPerGram(GOLD_TYPES[0], cid, false, state.rcIncludeGst) * 10))}`);
    lines.push(`• 22K (916) / 10g: ${fmtInr.format(Math.round(getCityPerGram(GOLD_TYPES[4], cid, false, state.rcIncludeGst) * 10))}`);
    lines.push(`• 18K (750) / 10g: ${fmtInr.format(Math.round(getCityPerGram(GOLD_TYPES[6], cid, false, state.rcIncludeGst) * 10))}`);
    lines.push(`• 999 Silver / Kg: ${fmtInr.format(Math.round(getCityPerGram(SILVER_TYPES[1], cid, false, state.rcIncludeGst) * 1000))}`);
    lines.push('');
  }
  lines.push(hi ? 'BIS 916 हॉलमार्क · मेकिंग चार्ज अलग' : 'BIS 916 Hallmarked · Making charges extra');
  lines.push('https://devansh-code-02.github.io/Deva-live-gold-rets/');
  return lines.join('\n');
}

function downloadRateCardPng() {
  drawRateCard();
  const canvas = document.getElementById('rateCardCanvas');
  if (!canvas) return;
  const dateSlug = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.download = `VKDK-Rates-${dateSlug}-${state.rcFormat}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast(state.lang === 'hi' ? 'भाव कार्ड PNG डाउनलोड हो गया' : 'Rate card PNG downloaded');
}

async function shareRateCardToWhatsApp() {
  drawRateCard();
  const canvas = document.getElementById('rateCardCanvas');
  const text = buildRateCardText();

  if (canvas && navigator.canShare) {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        const file = new File([blob], `VKDK-Rates-${new Date().toISOString().slice(0, 10)}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'VK DK Jewellers Live Rates', text });
          return;
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  // Desktop / fallback: download PNG & open pre-filled WhatsApp share text
  downloadRateCardPng();
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

// ==========================================================================
// Bill & Old Gold Exchange Calculators
// ==========================================================================

function populateCalcTypes(selectedVal = 'g22_916') {
  const sel = document.getElementById('calcType');
  if (!sel) return;
  const goldOpts = GOLD_TYPES.filter((g) => g.id !== 'g_old_22')
    .map((g) => `<option value="${g.id}" ${g.id === selectedVal ? 'selected' : ''}>${typeName(g)} (${g.badge})</option>`)
    .join('');
  const silverOpts = SILVER_TYPES.filter((s) => s.id !== 's_old_925')
    .map((s) => `<option value="${s.id}" ${s.id === selectedVal ? 'selected' : ''}>${typeName(s)} (${s.badge})</option>`)
    .join('');

  sel.innerHTML = `<optgroup label="${state.lang === 'hi' ? 'सोना' : 'Gold'}">${goldOpts}</optgroup><optgroup label="${state.lang === 'hi' ? 'चाँदी' : 'Silver'}">${silverOpts}</optgroup>`;
}

function getTypeById(id) {
  return [...GOLD_TYPES, ...SILVER_TYPES].find((x) => x.id === id) || GOLD_TYPES[4];
}

function updateBillCalculator() {
  const cityId = document.getElementById('calcCity').value;
  const typeEntry = getTypeById(document.getElementById('calcType').value);
  const weightInput = Math.max(0, parseFloat(document.getElementById('calcWeight').value) || 0);
  const unitFactor = parseFloat(document.getElementById('calcWeightUnit').value) || 1;
  const netGrams = weightInput * unitFactor;

  const makingMode = document.getElementById('calcMakingMode').value;
  const makingVal = Math.max(0, parseFloat(document.getElementById('calcMakingVal').value) || 0);
  const stoneVal = Math.max(0, parseFloat(document.getElementById('calcStone').value) || 0);
  const exchangeVal = Math.max(0, parseFloat(document.getElementById('calcExchange').value) || 0);
  const addHallmark = document.getElementById('calcHallmark').checked;

  const city = CITIES[cityId];
  const basePerGram =
    typeEntry.metal === 'gold'
      ? (state.market.gold24PerGram + city.goldOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0)
      : (state.market.silver999PerGram + city.silverOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);

  const metalValue = basePerGram * netGrams;
  let makingCharge = 0;
  let makingDesc = t('slipMaking');
  if (makingMode === 'percent') {
    makingCharge = metalValue * (makingVal / 100);
    makingDesc = `${t('slipMaking')} (${makingVal}%)`;
  } else if (makingMode === 'perGram') {
    makingCharge = netGrams * makingVal;
    makingDesc = `${t('slipMaking')} (₹${makingVal}/g)`;
  } else {
    makingCharge = makingVal;
    makingDesc = state.lang === 'hi' ? 'मेकिंग चार्ज (फिक्स)' : 'Making Charges (Fixed)';
  }

  const hallmarkFee = addHallmark && typeEntry.metal === 'gold' ? HALLMARK_FEE_PER_PIECE * 1.18 : 0;
  const taxable = metalValue + makingCharge + stoneVal;
  const gst = taxable * GST_RATE;
  const rawNet = taxable + gst + hallmarkFee - exchangeVal;
  const total = Math.max(0, rawNet);

  document.getElementById('slipMeta').textContent = `${cityName(cityId)} · ${typeName(typeEntry)} · ${netGrams.toFixed(2)}g`;
  const badge = document.getElementById('slipBadge');
  badge.textContent = typeEntry.badge;
  badge.className = `purity-tag ${typeEntry.metal === 'silver' ? 'silver' : ''}`;

  document.getElementById('slipRateLabel').textContent =
    state.lang === 'hi'
      ? `भाव (${typeEntry.metal === 'silver' ? 'प्रति ग्राम' : 'प्रति 10 ग्राम'})`
      : `Rate (${typeEntry.metal === 'silver' ? 'per g' : 'per 10g'})`;
  document.getElementById('slipRateVal').textContent =
    typeEntry.metal === 'silver' ? fmtInr2.format(basePerGram) : fmtInr.format(Math.round(basePerGram * 10));
  document.getElementById('slipMetalVal').textContent = fmtInr.format(Math.round(metalValue));
  document.getElementById('slipMakingLabel').textContent = makingDesc;
  document.getElementById('slipMakingVal').textContent = fmtInr.format(Math.round(makingCharge));

  const stoneRow = document.getElementById('slipStoneRow');
  stoneRow.hidden = stoneVal <= 0;
  document.getElementById('slipStoneVal').textContent = fmtInr.format(Math.round(stoneVal));

  const hmRow = document.getElementById('slipHallmarkRow');
  hmRow.hidden = hallmarkFee <= 0;
  document.getElementById('slipHallmarkVal').textContent = fmtInr.format(Math.round(hallmarkFee));

  document.getElementById('slipGstVal').textContent = fmtInr.format(Math.round(gst));

  const exRow = document.getElementById('slipExchangeRow');
  exRow.hidden = exchangeVal <= 0;
  document.getElementById('slipExchangeVal').textContent = `−${fmtInr.format(Math.round(exchangeVal))}`;

  document.getElementById('slipGrandTotal').textContent = fmtInr.format(Math.round(total));

  const creditNote = document.getElementById('slipCreditNote');
  if (creditNote) {
    if (rawNet < 0) {
      creditNote.hidden = false;
      creditNote.textContent =
        state.lang === 'hi'
          ? `आपके पक्ष में शेष क्रेडिट: ${fmtInr.format(Math.round(Math.abs(rawNet)))}`
          : `Net balance credit in your favour: ${fmtInr.format(Math.round(Math.abs(rawNet)))}`;
    } else {
      creditNote.hidden = true;
    }
  }

  updateBillCalculator._lastQuote = [
    t('slipTitle'),
    `${cityName(cityId)} | ${typeName(typeEntry)} (${typeEntry.badge}) | ${netGrams.toFixed(2)}g`,
    `${t('slipNetMetal')}: ${fmtInr.format(Math.round(metalValue))}`,
    `${makingDesc}: ${fmtInr.format(Math.round(makingCharge))}`,
    stoneVal > 0 ? `${t('slipStones')}: ${fmtInr.format(Math.round(stoneVal))}` : null,
    hallmarkFee > 0 ? `${t('slipHuid')}: ${fmtInr.format(Math.round(hallmarkFee))}` : null,
    `GST (3%): ${fmtInr.format(Math.round(gst))}`,
    exchangeVal > 0 ? `${t('slipLessEx')}: -${fmtInr.format(Math.round(exchangeVal))}` : null,
    `${t('slipTotal')}: ${fmtInr.format(Math.round(total))}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function updateExchangeCalculator() {
  const metal = document.getElementById('exMetal').value;
  const weight = Math.max(0, parseFloat(document.getElementById('exWeight').value) || 0);
  const purityPct = parseFloat(document.getElementById('exPurity').value) || 91.6;
  const cityId = document.getElementById('calcCity').value;
  const city = CITIES[cityId];

  const karat = ((purityPct / 100) * 24).toFixed(1);
  document.getElementById('exPurityLabel').textContent =
    metal === 'gold' ? `${purityPct.toFixed(1)}% (~${karat}K)` : `${purityPct.toFixed(1)}%`;

  const margin = metal === 'gold' ? 0.015 : 0.06;
  const pureGrams = weight * (purityPct / 100);
  const base24Or999 =
    metal === 'gold'
      ? state.market.gold24PerGram + city.goldOffsetPerGram
      : state.market.silver999PerGram + city.silverOffsetPerGram;

  const credit = Math.round(pureGrams * base24Or999 * (1 - margin));
  document.getElementById('exCreditVal').textContent = fmtInr.format(credit);
  document.getElementById('exBreakdown').textContent =
    state.lang === 'hi'
      ? `शुद्ध वजन: ${pureGrams.toFixed(2)}g · ${(margin * 100).toFixed(1)}% कटौती मार्जिन`
      : `Pure weight: ${pureGrams.toFixed(2)}g · ${(margin * 100).toFixed(1)}% assay/melt margin`;
  updateExchangeCalculator._lastCredit = credit;
}

// ==========================================================================
// Target Rate Alerts (localStorage)
// ==========================================================================

function loadAlerts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.alerts);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAlerts() {
  try {
    localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(state.alerts));
  } catch {
    // ignore storage quota errors
  }
}

function renderAlerts() {
  const list = document.getElementById('alertList');
  const badge = document.getElementById('alertBadge');
  const labels =
    state.lang === 'hi'
      ? { gold24: '24K सोना / 10g', gold22: '22K सोना / 10g', gold18: '18K सोना / 10g', silver999: '999 चाँदी / Kg' }
      : { gold24: '24K Gold / 10g', gold22: '22K Gold / 10g', gold18: '18K Gold / 10g', silver999: 'Silver 999 / Kg' };

  let triggeredCount = 0;
  if (!state.alerts.length) {
    list.innerHTML = `<div style="font-size: 13px; color: var(--text-tertiary); padding: 10px 0;">${t('alEmpty')}</div>`;
  } else {
    list.innerHTML = state.alerts
      .map((a, idx) => {
        const mult = a.metal === 'silver999' ? 1000 : 10;
        const current = Math.round(getBasePerGramExGst(a.metal, a.city) * mult);
        const hit = current <= a.target;
        if (hit) triggeredCount++;
        return `
          <div class="alert-row">
            <div>
              <div style="font-weight: 600;">${cityName(a.city)} · ${labels[a.metal]}</div>
              <div style="font-size: 12px; color: var(--text-secondary);">
                ≤ ${fmtInr.format(a.target)} · ${state.lang === 'hi' ? 'अभी' : 'Now'} ${fmtInr.format(current)}
              </div>
              ${hit ? `<div class="alert-triggered">${t('alHit')}</div>` : ''}
            </div>
            <button type="button" class="glass-pill" style="padding: 5px 11px; font-size: 12px;" data-del-alert="${idx}">${t('alRemove')}</button>
          </div>`;
      })
      .join('');

    list.querySelectorAll('[data-del-alert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.alerts.splice(Number(btn.getAttribute('data-del-alert')), 1);
        saveAlerts();
        renderAlerts();
      });
    });
  }

  const countText = String(triggeredCount || state.alerts.length);
  badge.textContent = countText;
  badge.hidden = state.alerts.length === 0;

  const drawerBadge = document.getElementById('drawerAlertBadge');
  if (drawerBadge) {
    drawerBadge.textContent = countText;
    drawerBadge.hidden = state.alerts.length === 0;
  }
}

// ==========================================================================
// iOS 27 Sliding Segmented Controls & Specular Pointer Lens
// ==========================================================================

function positionThumb(container) {
  const thumb = container.querySelector('.seg-thumb');
  const active = container.querySelector('button.active');
  if (!thumb || !active) return;
  const cRect = container.getBoundingClientRect();
  const aRect = active.getBoundingClientRect();
  if (cRect.width === 0 || aRect.width === 0) return;
  thumb.style.width = `${aRect.width}px`;
  thumb.style.transform = `translateX(${aRect.left - cRect.left + container.scrollLeft - 4}px)`;
}

function setSegmentedValue(groupName, value) {
  document.querySelectorAll(`.segmented[data-segmented="${groupName}"]`).forEach((group) => {
    group.querySelectorAll('button').forEach((btn) => {
      const match =
        btn.dataset.city === value ||
        btn.dataset.metal === value ||
        btn.dataset.unit === value ||
        btn.dataset.chartMetal === value ||
        btn.dataset.range === value;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
    });
    positionThumb(group);
  });
}

function initSegmentedControls() {
  document.querySelectorAll('.segmented').forEach((group) => {
    const key = group.dataset.segmented;
    group.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset[key] || btn.dataset.city || btn.dataset.metal || btn.dataset.unit || btn.dataset.chartMetal || btn.dataset.range;
        if (key === 'city') {
          state.cityView = btn.dataset.city;
          setSegmentedValue('city', state.cityView);
        } else {
          group.querySelectorAll('button').forEach((b) => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          positionThumb(group);
          if (key === 'metal') state.metalFilter = val;
          if (key === 'unit') state.unitId = val;
          if (key === 'chartMetal') state.chartMetal = val;
          if (key === 'range') state.chartRange = val;
        }
        if (group.scrollWidth > group.clientWidth) {
          btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        }
        renderAll({ animateChart: key === 'chartMetal' || key === 'range' });
        if (key === 'city' || key === 'unit') pulsePriceValues();
      });
    });
    positionThumb(group);
  });

  const relayout = () => {
    document.querySelectorAll('.segmented').forEach(positionThumb);
    if (state.activeView === 'trends') drawChart();
  };
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', () => setTimeout(relayout, 120));
}

function initGlassLens() {
  document.querySelectorAll('.glass-lens').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

// ==========================================================================
// Theme Toggle, 3-Line Drawer & Section View Routing
// ==========================================================================

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  if (sun && moon) {
    sun.hidden = theme === 'dark';
    moon.hidden = theme !== 'dark';
  }
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // ignore
  }
  if (state.activeView === 'trends') drawChart();
}

function openDrawer() {
  const drawer = document.getElementById('sideDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const openBtn = document.getElementById('menuOpenBtn');
  drawer?.classList.add('open');
  backdrop?.classList.add('open');
  drawer?.setAttribute('aria-hidden', 'false');
  backdrop?.setAttribute('aria-hidden', 'false');
  openBtn?.setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  const drawer = document.getElementById('sideDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const openBtn = document.getElementById('menuOpenBtn');
  drawer?.classList.remove('open');
  backdrop?.classList.remove('open');
  drawer?.setAttribute('aria-hidden', 'true');
  backdrop?.setAttribute('aria-hidden', 'true');
  openBtn?.setAttribute('aria-expanded', 'false');
}

function navigateTo(viewId, { pushHash = true } = {}) {
  const target = VIEW_IDS.includes(viewId) ? viewId : 'home';
  state.activeView = target;

  document.querySelectorAll('.app-view').forEach((v) => {
    v.classList.toggle('active', v.dataset.view === target);
  });

  document.querySelectorAll('.drawer-item[data-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === target);
  });

  document.querySelectorAll('.mobile-dock button[data-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === target);
  });

  const viewPill = document.getElementById('navCurrentView');
  if (viewPill) viewPill.textContent = t(`view_${target}`);

  if (pushHash && location.hash !== `#${target}`) {
    history.pushState(null, '', `#${target}`);
  }

  closeDrawer();
  window.scrollTo({ top: 0, behavior: 'instant' });

  requestAnimationFrame(() => {
    document.querySelectorAll('.segmented').forEach(positionThumb);
    if (target === 'trends') updateChart({ preserveHover: false, animate: true });
    if (target === 'ratecard') {
      drawRateCard();
      pulseClass(document.getElementById('rcCanvasFrame'), 'rc-settle', 340);
    }
    if (target === 'alerts') renderAlerts();
  });
}

function initNavigation() {
  document.getElementById('menuOpenBtn')?.addEventListener('click', openDrawer);
  document.getElementById('mobileMenuBtn')?.addEventListener('click', openDrawer);
  document.getElementById('menuCloseBtn')?.addEventListener('click', closeDrawer);
  document.getElementById('drawerBackdrop')?.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.nav);
    });
  });

  window.addEventListener('hashchange', () => {
    const hash = location.hash.replace('#', '');
    navigateTo(VIEW_IDS.includes(hash) ? hash : 'home', { pushHash: false });
  });
}

function updateAutoChip() {
  const btn = document.getElementById('autoRefreshBtn');
  const label = document.getElementById('autoRefreshLabel');
  if (!btn || !label) return;
  if (!state.autoRefreshEnabled) {
    btn.classList.add('paused');
    btn.setAttribute('aria-pressed', 'false');
    label.textContent = t('paused');
    return;
  }
  btn.classList.remove('paused');
  btn.setAttribute('aria-pressed', 'true');
  if (state.isRefreshing) {
    label.textContent = t('syncing');
  } else {
    label.textContent = `Auto ${state.countdown}s`;
  }
}

function startAutoRefreshLoop() {
  clearInterval(startAutoRefreshLoop._timer);
  startAutoRefreshLoop._timer = setInterval(() => {
    if (!state.autoRefreshEnabled || document.hidden || state.isRefreshing) return;
    state.countdown -= 1;
    if (state.countdown <= 0) {
      state.countdown = AUTO_REFRESH_SECONDS;
      refreshLiveRates({ manual: false });
    } else {
      updateAutoChip();
    }
  }, 1000);
}

// ==========================================================================
// Render All & Bootstrap
// ==========================================================================

function renderAll({ preserveChartHover = false, animateChart = false } = {}) {
  renderHeroSheet();
  renderTicker();
  renderSpotlightCards();
  renderRateTable();
  renderCitiesGrid();
  updateChart({ preserveHover: preserveChartHover, animate: animateChart });
  updateBillCalculator();
  updateExchangeCalculator();
  renderAlerts();
  if (state.activeView === 'ratecard') drawRateCard();
}

function init() {
  const savedTheme = (() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme);
    } catch {
      return null;
    }
  })();
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  populateCalcTypes();
  initSegmentedControls();
  initGlassLens();
  bindChartPointer();
  initNavigation();

  // Language toggle (English ↔ हिंदी)
  document.getElementById('langToggle').addEventListener('click', () => {
    applyLanguage(state.lang === 'en' ? 'hi' : 'en', { notify: true });
    pulseClass(document.querySelector('main'), 'lang-swap', 300);
  });

  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
    pulseClass(document.getElementById('themeToggle'), 'theme-spin', 440);
  });

  // Refresh live rates & 5-second auto toggle
  document.getElementById('refreshRatesBtn').addEventListener('click', () => {
    state.countdown = AUTO_REFRESH_SECONDS;
    refreshLiveRates({ manual: true });
  });

  document.getElementById('autoRefreshBtn').addEventListener('click', () => {
    state.autoRefreshEnabled = !state.autoRefreshEnabled;
    state.countdown = AUTO_REFRESH_SECONDS;
    updateAutoChip();
    const statusEl = document.getElementById('feedStatus');
    if (statusEl && state.isLiveFeed) {
      statusEl.textContent = state.autoRefreshEnabled ? t('liveFeedActive') : t('liveFeedPaused');
    }
    showToast(
      state.autoRefreshEnabled
        ? state.lang === 'hi' ? 'ऑटो-रिफ्रेश चालू (हर 5 सेकंड)' : 'Auto-refresh resumed (every 5 seconds)'
        : state.lang === 'hi' ? 'ऑटो-रिफ्रेश रुका हुआ' : 'Auto-refresh paused'
    );
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.autoRefreshEnabled) {
      state.countdown = AUTO_REFRESH_SECONDS;
      refreshLiveRates({ manual: false });
    }
  });

  // Synced GST toggles (Hero & Board)
  const gstHero = document.getElementById('gstToggleHero');
  const gstBoard = document.getElementById('gstToggleBoard');
  const syncGst = (checked) => {
    state.includeGst = checked;
    gstHero.checked = checked;
    gstBoard.checked = checked;
    renderAll();
    pulsePriceValues();
  };
  gstHero.addEventListener('change', (e) => syncGst(e.target.checked));
  gstBoard.addEventListener('change', (e) => syncGst(e.target.checked));

  // WhatsApp Rate Card controls
  const animateRateCard = () => pulseClass(document.getElementById('rcCanvasFrame'), 'rc-settle', 340);
  document.getElementById('rcCitySelect').addEventListener('change', (e) => {
    state.rcCity = e.target.value;
    drawRateCard();
    animateRateCard();
  });
  document.getElementById('rcFormatSelect').addEventListener('change', (e) => {
    state.rcFormat = e.target.value;
    drawRateCard();
    animateRateCard();
  });
  document.getElementById('rcTagline').addEventListener('input', (e) => {
    state.rcTagline = e.target.value;
    drawRateCard();
  });
  document.getElementById('rcGstToggle').addEventListener('change', (e) => {
    state.rcIncludeGst = e.target.checked;
    drawRateCard();
    animateRateCard();
  });
  document.querySelectorAll('.rc-swatch[data-rc-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.rc-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.rcTheme = btn.dataset.rcTheme;
      drawRateCard();
      animateRateCard();
    });
  });
  document.getElementById('rcDownloadBtn').addEventListener('click', downloadRateCardPng);
  document.getElementById('rcShareBtn').addEventListener('click', shareRateCardToWhatsApp);
  document.getElementById('rcCopyTextBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildRateCardText());
      showToast(state.lang === 'hi' ? 'व्हाट्सएप भाव टेक्स्ट कॉपी हो गया' : 'WhatsApp rate text copied');
    } catch {
      showToast(state.lang === 'hi' ? 'कॉपी नहीं हो सका' : 'Could not copy automatically');
    }
  });

  // Calculator bindings
  ['calcCity', 'calcType', 'calcWeight', 'calcWeightUnit', 'calcMakingMode', 'calcMakingVal', 'calcStone', 'calcExchange', 'calcHallmark'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      updateBillCalculator();
      updateExchangeCalculator();
    });
    document.getElementById(id).addEventListener('change', () => {
      updateBillCalculator();
      updateExchangeCalculator();
    });
  });

  ['exMetal', 'exWeight', 'exPurity'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateExchangeCalculator);
    document.getElementById(id).addEventListener('change', updateExchangeCalculator);
  });

  document.getElementById('applyExchangeBtn').addEventListener('click', () => {
    const credit = updateExchangeCalculator._lastCredit || 0;
    document.getElementById('calcExchange').value = credit;
    updateBillCalculator();
    navigateTo('calculator');
    showToast(state.lang === 'hi' ? `${fmtInr.format(credit)} एक्सचेंज क्रेडिट बिल में जुड़ गया` : `Applied ${fmtInr.format(credit)} exchange credit to bill`);
  });

  document.getElementById('copyQuoteBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(updateBillCalculator._lastQuote || '');
      showToast(state.lang === 'hi' ? 'अनुमानित स्लिप कॉपी हो गई' : 'Estimate slip copied to clipboard');
    } catch {
      showToast(state.lang === 'hi' ? 'प्रिंट स्लिप का उपयोग करें' : 'Could not copy automatically — use Print Slip');
    }
  });

  document.getElementById('printQuoteBtn').addEventListener('click', () => window.print());

  // Alerts form
  document.getElementById('alertForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const city = document.getElementById('alertCity').value;
    const metal = document.getElementById('alertMetal').value;
    const target = Math.round(Number(document.getElementById('alertTarget').value));
    if (!target || target <= 0) return;
    state.alerts.unshift({ city, metal, target, createdAt: Date.now() });
    saveAlerts();
    document.getElementById('alertTarget').value = '';
    renderAlerts();
    showToast(state.lang === 'hi' ? `${cityName(city)} के लिए अलर्ट सहेजा गया` : `Alert saved for ${cityName(city)}`);
  });

  // Initial render & language apply
  const initialHash = location.hash.replace('#', '');
  applyLanguage(state.lang, { notify: false });
  updateAutoChip();
  navigateTo(VIEW_IDS.includes(initialHash) ? initialHash : 'home', { pushHash: false });

  document.fonts?.ready.then(() => {
    document.querySelectorAll('.segmented').forEach(positionThumb);
    if (state.activeView === 'trends') drawChart();
    if (state.activeView === 'ratecard') drawRateCard();
  });

  refreshLiveRates({ manual: false });
  startAutoRefreshLoop();
}

document.addEventListener('DOMContentLoaded', init);
