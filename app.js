/* ==========================================================================
   VK DK Jewellers — Application Logic
   Live spot feed (gold-api.com), verified UP Sarrafa fallback, interactive
   Canvas price chart, full bill & exchange calculators, and local alerts.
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
  buildHistoricalSeries,
} from './data.js?v=20261224-4';

const STORAGE_KEYS = {
  theme: 'vkdk_theme',
  alerts: 'vkdk_alerts_v1',
};

const AUTO_REFRESH_SECONDS = 5;

const VIEW_LABELS = {
  home: 'Home',
  rates: 'All Rates',
  cities: 'City Comparison',
  trends: 'Price Trends',
  calculator: 'Bill Calculator',
  exchange: 'Old Exchange',
  alerts: 'Rate Alerts',
  about: 'Standards',
};

const state = {
  activeView: 'home',
  cityView: 'lucknow', // 'lucknow' | 'varanasi' | 'compare'
  metalFilter: 'all', // 'all' | 'gold' | 'silver'
  unitId: '10',
  includeGst: false,
  chartMetal: 'gold22',
  chartRange: '7D',
  market: { ...BASELINE_MARKET },
  isLiveFeed: false,
  isRefreshing: false,
  autoRefreshEnabled: true,
  countdown: AUTO_REFRESH_SECONDS,
  sessionOpenGold: null,
  sessionOpenSilver: null,
  sessionOpenXauUsd: null,
  sessionOpenXagUsd: null,
  lastTickGoldDir: 0, // -1 | 0 | 1
  lastTickSilverDir: 0,
  lastFetchedAt: null,
  hoverIdx: null,
  alerts: loadAlerts(),
  currentSeries: null,
};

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
// Pricing Calculations
// ==========================================================================

function getCityPerGram(typeEntry, cityId, usePrev = false) {
  const city = CITIES[cityId] || CITIES.lucknow;
  const gstMult = state.includeGst ? 1 + GST_RATE : 1;

  if (typeEntry.metal === 'gold') {
    const base = usePrev ? state.market.gold24PrevPerGram : state.market.gold24PerGram;
    const raw = (base + city.goldOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);
    return raw * gstMult;
  } else {
    const base = usePrev ? state.market.silver999PrevPerGram : state.market.silver999PerGram;
    const raw = (base + city.silverOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);
    return raw * gstMult;
  }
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

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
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
  if (autoLabel && state.autoRefreshEnabled) autoLabel.textContent = 'Syncing…';
  if (dot && !state.lastFetchedAt) dot.className = 'status-dot loading';
  if (statusEl && manual) statusEl.textContent = 'Refreshing live rates…';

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

      state.market = {
        ...state.market,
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
      if (dot) dot.className = 'status-dot';
      if (statusEl) statusEl.textContent = 'Live spot feed active · Auto 5s';
      if (manual) showToast('Updated with live gold & silver spot prices');
    } else {
      throw new Error('Incomplete live feed response');
    }
  } catch {
    state.lastTickGoldDir = 0;
    state.lastTickSilverDir = 0;
    // Keep last good live quotes if already connected; only revert to baseline on initial failure
    if (!state.isLiveFeed) {
      state.market = { ...BASELINE_MARKET };
      if (dot) dot.className = 'status-dot fallback';
      if (statusEl) statusEl.textContent = 'Verified UP Sarrafa rates (23 Dec 2026)';
    }
    state.lastFetchedAt = new Date();
    if (manual) showToast('Live API unreachable — showing latest verified rates');
  } finally {
    state.isRefreshing = false;
    state.countdown = AUTO_REFRESH_SECONDS;
    if (btn) btn.classList.remove('spinning');
    updateAutoChip();
    renderAll({ preserveChartHover: !manual });
    // Clear tick flash flags after next render so manual switches don't re-flash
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
  const city = CITIES[cityId];

  titleEl.textContent = isCompare ? 'Lucknow vs Varanasi' : `${city.name} Bullion`;
  hubEl.textContent = isCompare
    ? 'Live Sarrafa spread · Gold 10g · Silver 1 Kg'
    : `${city.hub} · ${state.includeGst ? 'Incl. 3% GST' : 'Ex-GST'} · Gold 10g · Silver 1 Kg`;

  const items = [
    { entry: GOLD_TYPES[0], unit: 10, label: '24K Pure Gold', desc: '999.9 Fineness · per 10g' },
    { entry: GOLD_TYPES[4], unit: 10, label: '22K BIS Hallmark', desc: '916 Jewellery · per 10g' },
    { entry: GOLD_TYPES[6], unit: 10, label: '18K Jewellery Gold', desc: '750 Studded · per 10g' },
    { entry: SILVER_TYPES[1], unit: 1000, label: '999 Fine Silver', desc: 'Pure Chandi · per 1 Kg' },
  ];

  listEl.innerHTML = items
    .map(({ entry, unit, label, desc }) => {
      const dir = entry.metal === 'silver' ? state.lastTickSilverDir : state.lastTickGoldDir;
      const tickCls = dir > 0 ? 'tick-up' : dir < 0 ? 'tick-down' : '';

      if (isCompare) {
        const lko = getCityPerGram(entry, 'lucknow') * unit;
        const vns = getCityPerGram(entry, 'varanasi') * unit;
        const diff = Math.round(lko - vns);
        const diffStr = diff === 0 ? 'Parity' : diff > 0 ? `LKO +${fmtInr.format(Math.abs(diff))}` : `VNS +${fmtInr.format(Math.abs(diff))}`;
        return `
          <div class="hero-rate-row ${tickCls}">
            <div>
              <div class="hr-name">${label}</div>
              <div class="hr-desc">LKO ${formatMoney(lko, unit)} · VNS ${formatMoney(vns, unit)}</div>
            </div>
            <div class="hr-right">
              <div class="hr-price num">${diffStr}</div>
              <div class="hr-delta up">${unit === 1000 ? 'per 1 Kg' : 'per 10g'}</div>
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
        ? `<span class="hr-delta up">Live</span>`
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
    updatedEl.textContent = `${state.market.dateLabel} · Updated ${timeStr}`;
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
    xauEl.textContent = 'Spot';
    xauEl.className = 'ticker-chg up';
  } else {
    xauEl.textContent = `${xauChg >= 0 ? '+' : ''}${xauChg.toFixed(2)}%`;
    xauEl.className = `ticker-chg num ${xauChg >= 0 ? 'up' : 'down'}`;
  }

  const xagEl = document.getElementById('tickerXagChg');
  if (state.isLiveFeed && Math.abs(xagChg) < 0.005) {
    xagEl.textContent = 'Spot';
    xagEl.className = 'ticker-chg up';
  } else {
    xagEl.textContent = `${xagChg >= 0 ? '+' : ''}${xagChg.toFixed(2)}%`;
    xagEl.className = `ticker-chg num ${xagChg >= 0 ? 'up' : 'down'}`;
  }
}

function renderSpotlightCards() {
  const unit = getSelectedUnit();
  const silverUnit = unit.grams < 10 ? 1000 : unit.grams;
  const silverLabel = unit.grams < 10 ? 'per 1 Kg' : unit.fullLabel;

  document.getElementById('spotGoldLko').textContent = formatMoney(getCityPerGram(GOLD_TYPES[0], 'lucknow') * unit.grams, unit.grams);
  document.getElementById('spotGoldVns').textContent = formatMoney(getCityPerGram(GOLD_TYPES[0], 'varanasi') * unit.grams, unit.grams);
  document.getElementById('spotGoldUnitLko').textContent = unit.fullLabel;
  document.getElementById('spotGoldUnitVns').textContent = unit.fullLabel;

  document.getElementById('spotSilverLko').textContent = formatMoney(getCityPerGram(SILVER_TYPES[1], 'lucknow') * silverUnit, silverUnit);
  document.getElementById('spotSilverVns').textContent = formatMoney(getCityPerGram(SILVER_TYPES[1], 'varanasi') * silverUnit, silverUnit);
  document.getElementById('spotSilverUnitLko').textContent = silverLabel;
  document.getElementById('spotSilverUnitVns').textContent = silverLabel;
}

function renderRateTable() {
  const thead = document.getElementById('rateTableHead');
  const tbody = document.getElementById('rateTableBody');
  const basisNote = document.getElementById('boardBasisNote');
  const sourceNote = document.getElementById('boardSourceNote');

  const unit = getSelectedUnit();
  const showCompare = state.cityView === 'compare';
  const activeCity = showCompare ? 'lucknow' : state.cityView;

  if (showCompare) {
    thead.innerHTML = `
      <tr>
        <th>Metal Type &amp; Fineness</th>
        <th class="r">Lucknow (${unit.label})</th>
        <th class="r">Varanasi (${unit.label})</th>
        <th class="r">City Spread</th>
        <th class="r">Day Change</th>
      </tr>`;
  } else {
    thead.innerHTML = `
      <tr>
        <th>Metal Type &amp; Fineness</th>
        <th class="r">${CITIES[activeCity].name} (${unit.label})</th>
        <th class="r">Yesterday</th>
        <th class="r">Day Change</th>
        <th class="r">3% GST Value</th>
      </tr>`;
  }

  const sections = [];
  if (state.metalFilter === 'all' || state.metalFilter === 'gold') {
    sections.push({ heading: 'Gold Purities & Formats — India Standard', items: GOLD_TYPES });
  }
  if (state.metalFilter === 'all' || state.metalFilter === 'silver') {
    sections.push({ heading: 'Silver Purities & Formats — India Standard', items: SILVER_TYPES });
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
      const deltaStr = isFlatLive ? 'Live' : `${isUp ? '+' : '−'}${formatMoney(Math.abs(dayDelta), unit.grams)}`;

      if (showCompare) {
        const diff = Math.round(lkoVal - vnsVal);
        const diffText = diff === 0 ? 'Same' : diff > 0 ? `LKO +${fmtInr.format(Math.abs(diff))}` : `VNS +${fmtInr.format(Math.abs(diff))}`;
        rowsHtml.push(`
          <tr>
            <td>
              <div class="rate-type">
                <span>${item.name}</span>
                <span class="purity-tag ${isSilver ? 'silver' : ''}">${item.badge}</span>
              </div>
              <div class="rate-sub">${item.desc}</div>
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
                <span>${item.name}</span>
                <span class="purity-tag ${isSilver ? 'silver' : ''}">${item.badge}</span>
              </div>
              <div class="rate-sub">${item.desc}</div>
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
  basisNote.textContent = `Basis: ${state.includeGst ? 'Inclusive of 3% GST' : 'Ex-GST Sarrafa Reference'} (${unit.fullLabel}) · Making charges & BIS HUID hallmarking extra on jewellery.`;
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
          ${selectable ? `data-pick-city="${city.id}" title="Switch dashboard to ${city.name}"` : ''}>
          <div class="city-card-head">
            <div>
              <div class="city-name">${city.name}</div>
              <div class="city-hub">${city.hub}</div>
            </div>
            ${city.featured ? '<span class="purity-tag">Primary</span>' : ''}
          </div>
          <div class="city-stats">
            <div class="city-stat-row">
              <span>24K Gold / 10g</span>
              <span class="num">${fmtInr.format(Math.round(g24))}</span>
            </div>
            <div class="city-stat-row">
              <span>22K Gold / 10g</span>
              <span class="num">${fmtInr.format(Math.round(g22))}</span>
            </div>
            <div class="city-stat-row">
              <span>999 Silver / Kg</span>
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
      showToast(`Showing live rates for ${CITIES[target].name}`);
    });
  });
}

// ==========================================================================
// Interactive HTML5 Canvas Trend Chart (iOS Stocks style)
// ==========================================================================

function updateChart({ preserveHover = false } = {}) {
  const lkoGram = getBasePerGramExGst(state.chartMetal, 'lucknow');
  const vnsGram = getBasePerGramExGst(state.chartMetal, 'varanasi');
  const series = buildHistoricalSeries(state.chartMetal, state.chartRange, lkoGram, vnsGram);
  state.currentSeries = series;
  if (!preserveHover || state.hoverIdx === null || state.hoverIdx >= series.labels.length) {
    state.hoverIdx = null;
    updateChartReadout(series.labels.length - 1);
  } else {
    updateChartReadout(state.hoverIdx);
  }
  drawChart();
}

function updateChartReadout(idx) {
  const s = state.currentSeries;
  if (!s) return;
  const safeIdx = Math.max(0, Math.min(idx, s.labels.length - 1));
  const metalNames = {
    gold24: '24K Fine Gold',
    gold22: '22K BIS Hallmark Gold',
    gold18: '18K Jewellery Gold',
    silver999: '999 Fine Silver',
  };

  const activeSeries = state.cityView === 'varanasi' ? s.varanasi : s.lucknow;
  const val = activeSeries[safeIdx];
  const first = activeSeries[0];
  const diff = val - first;
  const pct = (diff / first) * 100;
  const isUp = diff >= 0;

  document.getElementById('chartMetricLabel').textContent = `${metalNames[state.chartMetal]} · ${s.unitLabel}`;
  document.getElementById('chartPriceVal').textContent = fmtInr.format(val);
  const chgEl = document.getElementById('chartChangeVal');
  chgEl.textContent = `${isUp ? '+' : '−'}${fmtInr.format(Math.abs(diff))} (${isUp ? '+' : ''}${pct.toFixed(2)}%)`;
  chgEl.className = `chart-change num ${isUp ? 'up' : 'down'}`;

  document.getElementById('chartHoverMeta').textContent = `${s.labels[safeIdx]} · Lucknow ${fmtInr.format(s.lucknow[safeIdx])} · Varanasi ${fmtInr.format(s.varanasi[safeIdx])}`;

  const allVals = s.lucknow.concat(s.varanasi);
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  document.getElementById('chartRangeSummary').textContent = `${state.chartRange} Range: ${fmtInr.format(minVal)} – ${fmtInr.format(maxVal)}`;
}

function drawChart() {
  const canvas = document.getElementById('priceChart');
  const s = state.currentSeries;
  if (!canvas || !s) return;

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  const pad = { top: 20, right: 16, bottom: 32, left: 80 };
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
  const buffer = Math.max((maxRaw - minRaw) * 0.16, minRaw * 0.002);
  const minY = minRaw - buffer;
  const maxY = maxRaw + buffer;

  const n = s.labels.length;
  const xAt = (i) => pad.left + (i / (n - 1)) * plotW;
  const yAt = (v) => pad.top + (1 - (v - minY) / (maxY - minY)) * plotH;

  ctx.clearRect(0, 0, w, h);

  // Horizontal subtle gridlines + Y labels
  ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const ySteps = 4;
  const useCompact = (maxY - minY) / Math.max(minY, 1) > 0.12 && minY >= 100000;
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
    ctx.fillText(label, pad.left - 10, y);
  }

  // Smooth curve helper
  function traceSmooth(arr) {
    ctx.beginPath();
    for (let i = 0; i < arr.length; i++) {
      const x = xAt(i);
      const y = yAt(arr[i]);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const px = xAt(i - 1);
        const py = yAt(arr[i - 1]);
        const cx = (px + x) / 2;
        ctx.bezierCurveTo(cx, py, cx, y, x, y);
      }
    }
  }

  // Soft gradient fill under Lucknow curve
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
  grad.addColorStop(0, 'rgba(181, 134, 34, 0.22)');
  grad.addColorStop(1, 'rgba(181, 134, 34, 0.0)');
  traceSmooth(s.lucknow);
  ctx.lineTo(xAt(n - 1), pad.top + plotH);
  ctx.lineTo(xAt(0), pad.top + plotH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Varanasi secondary dashed line
  ctx.save();
  ctx.setLineDash([4, 4]);
  traceSmooth(s.varanasi);
  ctx.strokeStyle = silverCol;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Lucknow primary line
  traceSmooth(s.lucknow);
  ctx.strokeStyle = goldCol;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // X-axis labels
  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const step = Math.max(1, Math.ceil(n / 6));
  for (let i = 0; i < n; i += step) {
    ctx.fillText(s.labels[i], xAt(i), pad.top + plotH + 10);
  }
  if ((n - 1) % step !== 0) {
    ctx.fillText(s.labels[n - 1], xAt(n - 1), pad.top + plotH + 10);
  }

  // Active point / hover crosshair
  const focusIdx = state.hoverIdx !== null ? state.hoverIdx : n - 1;
  const fx = xAt(focusIdx);
  const fyLko = yAt(s.lucknow[focusIdx]);
  const fyVns = yAt(s.varanasi[focusIdx]);

  if (state.hoverIdx !== null) {
    ctx.strokeStyle = goldCol;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, pad.top);
    ctx.lineTo(fx, pad.top + plotH);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Dots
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
}

function bindChartPointer() {
  const canvas = document.getElementById('priceChart');
  if (!canvas) return;

  const handleMove = (clientX) => {
    if (!state.currentSeries) return;
    const rect = canvas.getBoundingClientRect();
    const padLeft = 80;
    const padRight = 16;
    const ratio = (clientX - rect.left - padLeft) / (rect.width - padLeft - padRight);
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
// Bill & Old Gold Exchange Calculators
// ==========================================================================

function populateCalcTypes() {
  const sel = document.getElementById('calcType');
  const goldOpts = GOLD_TYPES.filter((g) => g.id !== 'g_old_22')
    .map((g) => `<option value="${g.id}" ${g.id === 'g22_916' ? 'selected' : ''}>${g.name} (${g.badge})</option>`)
    .join('');
  const silverOpts = SILVER_TYPES.filter((s) => s.id !== 's_old_925')
    .map((s) => `<option value="${s.id}">${s.name} (${s.badge})</option>`)
    .join('');

  sel.innerHTML = `<optgroup label="Gold">${goldOpts}</optgroup><optgroup label="Silver">${silverOpts}</optgroup>`;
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

  // Always calculate on ex-GST base, then add exact 3% GST transparently
  const city = CITIES[cityId];
  const basePerGram =
    typeEntry.metal === 'gold'
      ? (state.market.gold24PerGram + city.goldOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0)
      : (state.market.silver999PerGram + city.silverOffsetPerGram) * typeEntry.factor + (typeEntry.fixedPremiumPerGram || 0);

  const metalValue = basePerGram * netGrams;
  let makingCharge = 0;
  let makingDesc = 'Making Charges';
  if (makingMode === 'percent') {
    makingCharge = metalValue * (makingVal / 100);
    makingDesc = `Making Charges (${makingVal}%)`;
  } else if (makingMode === 'perGram') {
    makingCharge = netGrams * makingVal;
    makingDesc = `Making (₹${makingVal}/g)`;
  } else {
    makingCharge = makingVal;
    makingDesc = 'Making Charges (Fixed)';
  }

  const hallmarkFee = addHallmark && typeEntry.metal === 'gold' ? HALLMARK_FEE_PER_PIECE * 1.18 : 0;
  const taxable = metalValue + makingCharge + stoneVal;
  const gst = taxable * GST_RATE;
  const rawNet = taxable + gst + hallmarkFee - exchangeVal;
  const total = Math.max(0, rawNet);

  document.getElementById('slipMeta').textContent = `${city.name} · ${typeEntry.name} · ${netGrams.toFixed(2)}g`;
  const badge = document.getElementById('slipBadge');
  badge.textContent = typeEntry.badge;
  badge.className = `purity-tag ${typeEntry.metal === 'silver' ? 'silver' : ''}`;

  document.getElementById('slipRateLabel').textContent = `Rate (${typeEntry.metal === 'silver' ? 'per g' : 'per 10g'})`;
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
      creditNote.textContent = `Net balance credit in your favour: ${fmtInr.format(Math.round(Math.abs(rawNet)))}`;
    } else {
      creditNote.hidden = true;
    }
  }

  updateBillCalculator._lastQuote = [
    `VK DK Jewellers — Estimate Slip`,
    `Showroom: ${city.name} (${city.hub})`,
    `Item: ${typeEntry.name} (${typeEntry.badge}) | Weight: ${netGrams.toFixed(2)}g`,
    `Metal Value: ${fmtInr.format(Math.round(metalValue))}`,
    `${makingDesc}: ${fmtInr.format(Math.round(makingCharge))}`,
    stoneVal > 0 ? `Stones/Diamonds: ${fmtInr.format(Math.round(stoneVal))}` : null,
    hallmarkFee > 0 ? `BIS HUID Hallmarking: ${fmtInr.format(Math.round(hallmarkFee))}` : null,
    `GST (3%): ${fmtInr.format(Math.round(gst))}`,
    exchangeVal > 0 ? `Less Old Exchange: -${fmtInr.format(Math.round(exchangeVal))}` : null,
    `Estimated Payable: ${fmtInr.format(Math.round(total))}`,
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
    metal === 'gold' ? `${purityPct.toFixed(1)}% (~${karat}K)` : `${purityPct.toFixed(1)}% Fine`;

  const margin = metal === 'gold' ? 0.015 : 0.06; // 1.5% gold melt, 6% silver melt/refining standard
  const pureGrams = weight * (purityPct / 100);
  const base24Or999 =
    metal === 'gold'
      ? state.market.gold24PerGram + city.goldOffsetPerGram
      : state.market.silver999PerGram + city.silverOffsetPerGram;

  const credit = Math.round(pureGrams * base24Or999 * (1 - margin));
  document.getElementById('exCreditVal').textContent = fmtInr.format(credit);
  document.getElementById('exBreakdown').textContent = `Pure weight: ${pureGrams.toFixed(2)}g · ${(margin * 100).toFixed(1)}% assay/melt margin`;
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
  const labels = {
    gold24: '24K Gold / 10g',
    gold22: '22K Gold / 10g',
    gold18: '18K Gold / 10g',
    silver999: 'Silver 999 / Kg',
  };

  let triggeredCount = 0;
  if (!state.alerts.length) {
    list.innerHTML = '<div style="font-size: 13px; color: var(--text-tertiary); padding: 10px 0;">No active alerts yet. Add a target rate above for Lucknow or Varanasi.</div>';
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
              <div style="font-weight: 600;">${CITIES[a.city].name} · ${labels[a.metal]}</div>
              <div style="font-size: 12px; color: var(--text-secondary);">
                Target ≤ ${fmtInr.format(a.target)} · Now ${fmtInr.format(current)}
              </div>
              ${hit ? '<div class="alert-triggered">Target reached</div>' : ''}
            </div>
            <button type="button" class="glass-pill" style="padding: 5px 11px; font-size: 12px;" data-del-alert="${idx}">Remove</button>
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

  const homeMeta = document.getElementById('homeAlertsMeta');
  if (homeMeta) {
    if (!state.alerts.length) {
      homeMeta.textContent = 'Instant target check';
    } else if (triggeredCount > 0) {
      homeMeta.textContent = `${triggeredCount} target${triggeredCount > 1 ? 's' : ''} reached`;
    } else {
      homeMeta.textContent = `${state.alerts.length} active alert${state.alerts.length > 1 ? 's' : ''}`;
    }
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
        renderAll();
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
  const target = VIEW_LABELS[viewId] ? viewId : 'home';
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
  if (viewPill) viewPill.textContent = VIEW_LABELS[target];

  if (pushHash && location.hash !== `#${target}`) {
    history.pushState(null, '', `#${target}`);
  }

  closeDrawer();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Re-measure sliding segmented thumbs & redraw chart after unhiding a view
  requestAnimationFrame(() => {
    document.querySelectorAll('.segmented').forEach(positionThumb);
    if (target === 'trends') {
      updateChart({ preserveHover: false });
    }
    if (target === 'alerts') {
      renderAlerts();
    }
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
    navigateTo(VIEW_LABELS[hash] ? hash : 'home', { pushHash: false });
  });
}

function updateAutoChip() {
  const btn = document.getElementById('autoRefreshBtn');
  const label = document.getElementById('autoRefreshLabel');
  if (!btn || !label) return;
  if (!state.autoRefreshEnabled) {
    btn.classList.add('paused');
    btn.setAttribute('aria-pressed', 'false');
    label.textContent = 'Paused';
    return;
  }
  btn.classList.remove('paused');
  btn.setAttribute('aria-pressed', 'true');
  if (state.isRefreshing) {
    label.textContent = 'Syncing…';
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

function renderAll({ preserveChartHover = false } = {}) {
  renderHeroSheet();
  renderTicker();
  renderSpotlightCards();
  renderRateTable();
  renderCitiesGrid();
  updateChart({ preserveHover: preserveChartHover });
  updateBillCalculator();
  updateExchangeCalculator();
  renderAlerts();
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

  // Theme toggle button
  document.getElementById('themeToggle').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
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
      statusEl.textContent = state.autoRefreshEnabled ? 'Live spot feed active · Auto 5s' : 'Live spot feed active · Paused';
    }
    showToast(state.autoRefreshEnabled ? 'Auto-refresh resumed (every 5 seconds)' : 'Auto-refresh paused');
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
  };
  gstHero.addEventListener('change', (e) => syncGst(e.target.checked));
  gstBoard.addEventListener('change', (e) => syncGst(e.target.checked));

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
    showToast(`Applied ${fmtInr.format(credit)} exchange credit to bill`);
  });

  document.getElementById('copyQuoteBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(updateBillCalculator._lastQuote || '');
      showToast('Estimate slip copied to clipboard');
    } catch {
      showToast('Could not copy automatically — use Print Slip');
    }
  });

  document.getElementById('printQuoteBtn').addEventListener('click', () => window.print());

  // Alerts form inside dedicated #alerts view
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
    showToast(`Alert saved for ${CITIES[city].name}`);
  });

  // Initial render & route based on URL hash (defaults cleanly to home)
  const initialHash = location.hash.replace('#', '');
  renderAll();
  updateAutoChip();
  navigateTo(VIEW_LABELS[initialHash] ? initialHash : 'home', { pushHash: false });

  document.fonts?.ready.then(() => {
    document.querySelectorAll('.segmented').forEach(positionThumb);
    if (state.activeView === 'trends') drawChart();
  });

  refreshLiveRates({ manual: false });
  startAutoRefreshLoop();
}

document.addEventListener('DOMContentLoaded', init);
