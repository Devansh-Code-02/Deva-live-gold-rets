/* ==========================================================================
   VK DK Jewellers — Bullion Market Reference & Product Catalog
   Baseline verified 23 December 2026 (Lucknow & Varanasi Sarrafa benchmarks).
   When reachable, app.js upgrades live spot via https://api.gold-api.com
   ========================================================================== */

export const TROY_OUNCE_GRAMS = 31.1034768;
export const GST_RATE = 0.03; // Standard 3% GST on precious metal jewellery in India
export const HALLMARK_FEE_PER_PIECE = 45; // BIS HUID hallmarking fee ₹45 + 18% GST = ₹53.10

// Verified Dec 23, 2026 baseline rates (ex-GST, per 1 gram, INR)
export const BASELINE_MARKET = {
  dateLabel: '23 Dec 2026',
  usdInr: 92.85,
  // India domestic ex-GST benchmarks per gram
  gold24PerGram: 12626.0, // Groww Lucknow 24K: ₹1,26,260 / 10g
  gold24PrevPerGram: 12604.0, // +₹220 / 10g
  silver999PerGram: 160.0, // Groww / GoodReturns Lucknow: ₹1,60,000 / kg
  silver999PrevPerGram: 158.8, // +₹1,200 / kg
  // Reference global spot approximations corresponding to domestic parity (~1.15 customs/duty + local premium)
  xauUsd: 3678.4,
  xagUsd: 46.62,
  xauUsdPrev: 3671.9,
  xagUsdPrev: 46.27,
  source: 'Verified UP Sarrafa Benchmark · 23 Dec 2026',
};

// Local city differentials relative to Lucknow base (INR per gram, ex-GST)
// Reflects realistic Uttar Pradesh & metro sarrafa transport/association spread
export const CITIES = {
  lucknow: {
    id: 'lucknow',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    hub: 'Hazratganj & Chowk Sarrafa',
    goldOffsetPerGram: 0,
    silverOffsetPerGram: 0,
    featured: true,
    showroom: {
      title: 'VK DK Jewellers — Lucknow Flagship',
      area: 'Hazratganj, Lucknow',
      address: 'Shop 14, Ground Floor, Janpath Market Enclave, Hazratganj, Lucknow, UP 226001',
      hours: '11:00 AM – 8:30 PM (Closed Tuesdays)',
      phone: '+91 522 401 0000 (Desk Sample)',
      desk: 'Bridal Lounge · Bullion Desk · BIS Assay Verification',
      photo: 'assets/showroom-lucknow.jpg',
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=Hazratganj+Lucknow+Uttar+Pradesh',
    },
  },
  varanasi: {
    id: 'varanasi',
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    hub: 'Thatheri Bazar & Chowk',
    goldOffsetPerGram: -6.0, // ₹1,26,200 / 10g vs Lucknow ₹1,26,260 / 10g
    silverOffsetPerGram: 0.1, // Kotak Neo Varanasi: ₹1,60,100 / kg
    featured: true,
    showroom: {
      title: 'VK DK Jewellers — Varanasi Heritage Salon',
      area: 'Thatheri Bazar, Chowk, Varanasi',
      address: 'K-48/12, Near Kashi Sarrafa Lane, Thatheri Bazar, Chowk, Varanasi, UP 221001',
      hours: '11:00 AM – 8:00 PM (Closed Mondays)',
      phone: '+91 542 241 0000 (Desk Sample)',
      desk: 'Heritage Bridal · Temple & Kundan · Fine Silver Pooja',
      photo: 'assets/showroom-varanasi.jpg',
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=Thatheri+Bazar+Chowk+Varanasi+Uttar+Pradesh',
    },
  },
  kanpur: {
    id: 'kanpur',
    name: 'Kanpur',
    state: 'Uttar Pradesh',
    hub: 'Birhana Road',
    goldOffsetPerGram: 4.0,
    silverOffsetPerGram: 0.5,
    featured: false,
  },
  prayagraj: {
    id: 'prayagraj',
    name: 'Prayagraj',
    state: 'Uttar Pradesh',
    hub: 'Chowk Sarrafa',
    goldOffsetPerGram: -4.0,
    silverOffsetPerGram: 0.2,
    featured: false,
  },
  delhi: {
    id: 'delhi',
    name: 'New Delhi',
    state: 'Delhi NCR',
    hub: 'Karol Bagh / Bullion Hub',
    goldOffsetPerGram: 15.0,
    silverOffsetPerGram: 1.0,
    featured: false,
  },
  mumbai: {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    hub: 'Zaveri Bazaar',
    goldOffsetPerGram: -18.0,
    silverOffsetPerGram: -0.8,
    featured: false,
  },
  jaipur: {
    id: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    hub: 'Johari Bazaar',
    goldOffsetPerGram: -10.0,
    silverOffsetPerGram: -0.4,
    featured: false,
  },
  chennai: {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    hub: 'T. Nagar',
    goldOffsetPerGram: 32.0,
    silverOffsetPerGram: 2.5,
    featured: false,
  },
};

export const UNITS = [
  { id: '1', label: '1g', grams: 1, fullLabel: 'per gram' },
  { id: '8', label: '8g', grams: 8, fullLabel: 'per 8g (1 Pavan / Sovereign)' },
  { id: '10', label: '10g', grams: 10, fullLabel: 'per 10 grams' },
  { id: '11.664', label: '1 Tola', grams: 11.6638, fullLabel: 'per tola (11.664g)' },
  { id: '100', label: '100g', grams: 100, fullLabel: 'per 100 grams' },
  { id: '1000', label: '1 Kg', grams: 1000, fullLabel: 'per kilogram' },
];

// Every major type of Gold in India (purity factor relative to 24K 999.9 base)
export const GOLD_TYPES = [
  {
    id: 'g24_9999',
    metal: 'gold',
    name: '24K Fine Gold',
    badge: '999.9',
    factor: 1.0,
    desc: 'Investment biscuits, minted bars & sovereign bullion',
    category: 'Investment & Bullion',
  },
  {
    id: 'g24_999',
    metal: 'gold',
    name: '24K Standard Gold',
    badge: '999',
    factor: 0.999,
    desc: 'Pure minted coins, Laxmi-Ganesh coins & ginni',
    category: 'Investment & Bullion',
  },
  {
    id: 'g24_995',
    metal: 'gold',
    name: '24K Refiner Bullion',
    badge: '995',
    factor: 0.995,
    desc: 'Standard wholesale bullion trade bar (IBJA benchmark)',
    category: 'Investment & Bullion',
  },
  {
    id: 'g23_958',
    metal: 'gold',
    name: '23K High-Purity Gold',
    badge: '958',
    factor: 23 / 24,
    desc: 'Traditional North Indian heavy heirloom ornaments',
    category: 'Hallmarked Jewellery',
  },
  {
    id: 'g22_916',
    metal: 'gold',
    name: '22K BIS Hallmark',
    badge: '916',
    factor: 22 / 24,
    desc: 'Bridal haar, bangles, mangalsutra & everyday jewellery',
    category: 'Hallmarked Jewellery',
    highlight: true,
  },
  {
    id: 'g20_833',
    metal: 'gold',
    name: '20K Durable Gold',
    badge: '833',
    factor: 20 / 24,
    desc: 'Hard-wearing regional chains & solid kadas',
    category: 'Hallmarked Jewellery',
  },
  {
    id: 'g18_750',
    metal: 'gold',
    name: '18K Jewellery Gold',
    badge: '750',
    factor: 18 / 24,
    desc: 'Diamond-studded rings, pendants & contemporary wear',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g18_rose',
    metal: 'gold',
    name: '18K Rose Gold',
    badge: '750 · Cu',
    factor: 18 / 24,
    fixedPremiumPerGram: 35,
    desc: 'Copper-alloyed blush tone for solitaires & bracelets',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g18_white',
    metal: 'gold',
    name: '18K White Gold',
    badge: '750 · Rh',
    factor: 18 / 24,
    fixedPremiumPerGram: 55,
    desc: 'Rhodium-finished white alloy for diamond settings',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g14_585',
    metal: 'gold',
    name: '14K Daily Gold',
    badge: '585',
    factor: 14 / 24,
    desc: 'Lightweight office, gifting & modern minimalist pieces',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g10_417',
    metal: 'gold',
    name: '10K Fashion Gold',
    badge: '417',
    factor: 10 / 24,
    desc: 'High-strength everyday fashion & western jewellery',
    category: 'Economy & Specialty',
  },
  {
    id: 'g9_375',
    metal: 'gold',
    name: '9K Light Gold',
    badge: '375',
    factor: 9 / 24,
    desc: 'Affordable lightweight gifting ornaments & charms',
    category: 'Economy & Specialty',
  },
  {
    id: 'g_kundan',
    metal: 'gold',
    name: 'Kundan / Polki (Net 22K)',
    badge: '22K Base',
    factor: 22 / 24,
    desc: 'Net gold weight rate (lac, kundan foil & stones separate)',
    category: 'Economy & Specialty',
  },
  {
    id: 'g_old_22',
    metal: 'gold',
    name: 'Old Gold Exchange (22K)',
    badge: 'Buyback',
    factor: (22 / 24) * 0.985,
    desc: 'Indicative exchange rate after karatmeter purity test',
    category: 'Buyback & Exchange',
  },
];

// Every major type of Silver in India (purity factor relative to 999 fine base)
export const SILVER_TYPES = [
  {
    id: 's9999',
    metal: 'silver',
    name: '999.9 Fine Silver',
    badge: '999.9',
    factor: 1.001,
    desc: 'Pure investment bullion bricks (chandi ki eent)',
    category: 'Investment & Bullion',
  },
  {
    id: 's999',
    metal: 'silver',
    name: '999 Fine Silver',
    badge: '999',
    factor: 1.0,
    desc: 'Minted silver coins, gift bars & Shagun rounds',
    category: 'Investment & Bullion',
    highlight: true,
  },
  {
    id: 's995',
    metal: 'silver',
    name: '995 Commercial Silver',
    badge: '995',
    factor: 0.995,
    desc: 'Standard UP sarrafa wholesale silver delivery bar',
    category: 'Investment & Bullion',
  },
  {
    id: 's925',
    metal: 'silver',
    name: '925 Sterling Silver',
    badge: '925',
    factor: 0.925,
    desc: 'Hallmarked rings, bracelets, pendants & contemporary sets',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's900',
    metal: 'silver',
    name: '900 Coin Silver',
    badge: '900',
    factor: 0.9,
    desc: 'Traditional sikka benchmark & heritage gifting coins',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's835',
    metal: 'silver',
    name: '835 Silverware & Utensils',
    badge: '835',
    factor: 0.835,
    desc: 'Pooja thali, diya, kalash, bowls & ceremonial sets',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's800',
    metal: 'silver',
    name: '800 Standard Pooja Silver',
    badge: '800',
    factor: 0.8,
    desc: 'Durable idols, agarbatti stands & household articles',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's700',
    metal: 'silver',
    name: '700 Payal & Bichhiya Alloy',
    badge: '700',
    factor: 0.7,
    desc: 'Traditional everyday anklets & toe rings crafted in UP',
    category: 'Regional Silver Craft',
  },
  {
    id: 's650',
    metal: 'silver',
    name: '650 Heavy Chandi Craft',
    badge: '650',
    factor: 0.65,
    desc: 'Heavy bridal payal, kardhani & soldered folk jewellery',
    category: 'Regional Silver Craft',
  },
  {
    id: 's_old_925',
    metal: 'silver',
    name: 'Old Silver Exchange (925)',
    badge: 'Buyback',
    factor: 0.925 * 0.94,
    desc: 'Indicative showroom melt value before testing charges',
    category: 'Buyback & Exchange',
  },
];

// Deterministic realistic historical trend generator anchored tightly to live rates
// Returns { labels: string[], lucknow: number[], varanasi: number[] }
export function buildHistoricalSeries(metalKey, rangeKey, liveLkoPerGram, liveVnsPerGram) {
  const specs = {
    '1D': { points: 16, spread: 0.0045, labels: ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', 'Live'] },
    '7D': { points: 7, spread: 0.014, labels: ['17 Dec', '18 Dec', '19 Dec', '20 Dec', '21 Dec', '22 Dec', '23 Dec'] },
    '1M': { points: 12, spread: 0.032, labels: ['24 Nov', '27 Nov', '30 Nov', '03 Dec', '06 Dec', '09 Dec', '12 Dec', '15 Dec', '17 Dec', '19 Dec', '21 Dec', '23 Dec'] },
    '3M': { points: 12, spread: 0.068, labels: ['24 Sep', '02 Oct', '10 Oct', '18 Oct', '26 Oct', '03 Nov', '11 Nov', '19 Nov', '27 Nov', '05 Dec', '14 Dec', '23 Dec'] },
    '1Y': { points: 13, spread: 0.19, labels: ['Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'] },
  };

  const spec = specs[rangeKey] || specs['7D'];
  const multiplier = metalKey === 'silver999' ? 1000 : 10; // Display per 10g for gold, per 1kg for silver
  const targetLko = liveLkoPerGram * multiplier;
  const targetVns = liveVnsPerGram * multiplier;

  // Deterministic wave shape resembling real precious metal climb into Dec 2026
  const seed = metalKey === 'silver999' ? 2.1 : metalKey === 'gold18' ? 1.4 : metalKey === 'gold22' ? 0.9 : 0.4;
  const n = spec.points;
  const lucknow = [];
  const varanasi = [];

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const drift = (1 - t) * -spec.spread * (rangeKey === '1D' ? 0.35 : 0.72);
    const wave =
      Math.sin(t * Math.PI * 2.7 + seed) * spec.spread * 0.24 +
      Math.cos(t * Math.PI * 5.2 + seed * 1.7) * spec.spread * 0.1;
    const damp = i === n - 1 ? 0 : 1; // End EXACTLY on current live rate
    const pct = (drift + wave) * damp;
    const lkoVal = Math.round(targetLko * (1 + pct));
    // Slight realistic daily micro-variance between Lucknow and Varanasi
    const cityDelta = targetVns - targetLko;
    const vnsJitter = i === n - 1 ? 0 : Math.round(Math.sin(i * 1.9 + seed) * (metalKey === 'silver999' ? 60 : 25));
    const vnsVal = Math.round(lkoVal + cityDelta + vnsJitter);
    lucknow.push(lkoVal);
    varanasi.push(vnsVal);
  }

  return {
    labels: spec.labels,
    lucknow,
    varanasi,
    unitLabel: metalKey === 'silver999' ? 'per 1 Kg' : 'per 10g',
  };
}
