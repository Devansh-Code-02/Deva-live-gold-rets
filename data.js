/* ==========================================================================
   VK DK Jewellers — Bullion Market Reference, Purity Catalog & Real History
   Baseline & historical data verified 30 December 2026 (India market closes:
   GoldRateToday, Groww, Upstox, Kotak Neo).
   When reachable, app.js upgrades live spot via https://api.gold-api.com
   ========================================================================== */

export const TROY_OUNCE_GRAMS = 31.1034768;
export const GST_RATE = 0.03; // Standard 3% GST on precious metal jewellery in India
export const HALLMARK_FEE_PER_PIECE = 45; // BIS HUID hallmarking fee ₹45 + 18% GST = ₹53.10

// Verified 30 Dec 2026 baseline rates (ex-GST, per 1 gram, INR)
export const BASELINE_MARKET = {
  dateLabel: '30 Dec 2026',
  usdInr: 92.85,
  // India domestic ex-GST benchmarks per gram (GoldRateToday / Upstox 30 Dec 2026)
  gold24PerGram: 12529.0, // ₹1,25,290 / 10g (prev day 29 Dec: ₹1,27,150 / 10g)
  gold24PrevPerGram: 12715.0,
  silver999PerGram: 160.0, // Groww / GoldRateToday 30 Dec 2026: ₹1,60,000 / kg
  silver999PrevPerGram: 165.0, // -₹5,000 / kg (-3.03%)
  // Reference global spot corresponding to domestic parity (~1.15 duty + local premium)
  xauUsd: 3650.2,
  xagUsd: 41.17, // Macrotrends 30 Dec 2026
  xauUsdPrev: 3704.4,
  xagUsdPrev: 42.45,
  source: 'Verified India & UP Sarrafa Rates · 30 Dec 2026',
};

// Local city differentials relative to Lucknow base (INR per gram, ex-GST)
export const CITIES = {
  lucknow: {
    id: 'lucknow',
    name: 'Lucknow',
    nameHi: 'लखनऊ',
    state: 'Uttar Pradesh',
    hub: 'Hazratganj & Chowk Sarrafa',
    hubHi: 'हज़रतगंज व चौक सर्राफा',
    goldOffsetPerGram: 0,
    silverOffsetPerGram: 0,
    featured: true,
  },
  varanasi: {
    id: 'varanasi',
    name: 'Varanasi',
    nameHi: 'वाराणसी',
    state: 'Uttar Pradesh',
    hub: 'Thatheri Bazar & Chowk',
    hubHi: 'ठठेरी बाज़ार व चौक',
    goldOffsetPerGram: -6.0,
    silverOffsetPerGram: 0.1,
    featured: true,
  },
  kanpur: {
    id: 'kanpur',
    name: 'Kanpur',
    nameHi: 'कानपुर',
    state: 'Uttar Pradesh',
    hub: 'Birhana Road',
    hubHi: 'बिरहाना रोड',
    goldOffsetPerGram: 4.0,
    silverOffsetPerGram: 0.5,
    featured: false,
  },
  prayagraj: {
    id: 'prayagraj',
    name: 'Prayagraj',
    nameHi: 'प्रयागराज',
    state: 'Uttar Pradesh',
    hub: 'Chowk Sarrafa',
    hubHi: 'चौक सर्राफा',
    goldOffsetPerGram: -4.0,
    silverOffsetPerGram: 0.2,
    featured: false,
  },
  delhi: {
    id: 'delhi',
    name: 'New Delhi',
    nameHi: 'नई दिल्ली',
    state: 'Delhi NCR',
    hub: 'Karol Bagh / Bullion Hub',
    hubHi: 'करोल बाग़ / बुलियन हब',
    goldOffsetPerGram: 15.0,
    silverOffsetPerGram: 1.0,
    featured: false,
  },
  mumbai: {
    id: 'mumbai',
    name: 'Mumbai',
    nameHi: 'मुंबई',
    state: 'Maharashtra',
    hub: 'Zaveri Bazaar',
    hubHi: 'ज़वेरी बाज़ार',
    goldOffsetPerGram: -18.0,
    silverOffsetPerGram: -0.8,
    featured: false,
  },
  jaipur: {
    id: 'jaipur',
    name: 'Jaipur',
    nameHi: 'जयपुर',
    state: 'Rajasthan',
    hub: 'Johari Bazaar',
    hubHi: 'जौहरी बाज़ार',
    goldOffsetPerGram: -10.0,
    silverOffsetPerGram: -0.4,
    featured: false,
  },
  chennai: {
    id: 'chennai',
    name: 'Chennai',
    nameHi: 'चेन्नई',
    state: 'Tamil Nadu',
    hub: 'T. Nagar',
    hubHi: 'टी. नगर',
    goldOffsetPerGram: 32.0,
    silverOffsetPerGram: 2.5,
    featured: false,
  },
};

export const UNITS = [
  { id: '1', label: '1g', grams: 1, fullLabel: 'per gram', fullLabelHi: 'प्रति ग्राम' },
  { id: '8', label: '8g', grams: 8, fullLabel: 'per 8g (1 Pavan / Sovereign)', fullLabelHi: 'प्रति 8 ग्राम (1 पावन)' },
  { id: '10', label: '10g', grams: 10, fullLabel: 'per 10 grams', fullLabelHi: 'प्रति 10 ग्राम' },
  { id: '11.664', label: '1 Tola', labelHi: '1 तोला', grams: 11.6638, fullLabel: 'per tola (11.664g)', fullLabelHi: 'प्रति तोला (11.664 ग्राम)' },
  { id: '100', label: '100g', grams: 100, fullLabel: 'per 100 grams', fullLabelHi: 'प्रति 100 ग्राम' },
  { id: '1000', label: '1 Kg', labelHi: '1 किग्रा', grams: 1000, fullLabel: 'per kilogram', fullLabelHi: 'प्रति किलोग्राम' },
];

// Every major type of Gold in India (purity factor relative to 24K 999.9 base)
export const GOLD_TYPES = [
  {
    id: 'g24_9999',
    metal: 'gold',
    name: '24K Fine Gold',
    nameHi: '24K शुद्ध सोना',
    badge: '999.9',
    factor: 1.0,
    desc: 'Investment biscuits, minted bars & sovereign bullion',
    descHi: 'निवेश बिस्किट, मिंटेड बार व शुद्ध बुलियन',
    category: 'Investment & Bullion',
  },
  {
    id: 'g24_999',
    metal: 'gold',
    name: '24K Standard Gold',
    nameHi: '24K मानक सोना',
    badge: '999',
    factor: 0.999,
    desc: 'Pure minted coins, Laxmi-Ganesh coins & ginni',
    descHi: 'शुद्ध सिक्के, लक्ष्मी-गणेश सिक्के व गिन्नी',
    category: 'Investment & Bullion',
  },
  {
    id: 'g24_995',
    metal: 'gold',
    name: '24K Refiner Bullion',
    nameHi: '24K रिफाइनर बुलियन',
    badge: '995',
    factor: 0.995,
    desc: 'Standard wholesale bullion trade bar (IBJA benchmark)',
    descHi: 'थोक सर्राफा बुलियन बार (IBJA मानक)',
    category: 'Investment & Bullion',
  },
  {
    id: 'g23_958',
    metal: 'gold',
    name: '23K High-Purity Gold',
    nameHi: '23K उच्च शुद्धता सोना',
    badge: '958',
    factor: 23 / 24,
    desc: 'Traditional North Indian heavy heirloom ornaments',
    descHi: 'पारंपरिक भारी पुश्तैनी आभूषण',
    category: 'Hallmarked Jewellery',
  },
  {
    id: 'g22_916',
    metal: 'gold',
    name: '22K BIS Hallmark',
    nameHi: '22K BIS हॉलमार्क',
    badge: '916',
    factor: 22 / 24,
    desc: 'Bridal haar, bangles, mangalsutra & everyday jewellery',
    descHi: 'दुल्हन हार, कंगन, मंगलसूत्र व दैनिक गहने',
    category: 'Hallmarked Jewellery',
    highlight: true,
  },
  {
    id: 'g20_833',
    metal: 'gold',
    name: '20K Durable Gold',
    nameHi: '20K टिकाऊ सोना',
    badge: '833',
    factor: 20 / 24,
    desc: 'Hard-wearing regional chains & solid kadas',
    descHi: 'मज़बूत चेन व ठोस कड़े',
    category: 'Hallmarked Jewellery',
  },
  {
    id: 'g18_750',
    metal: 'gold',
    name: '18K Jewellery Gold',
    nameHi: '18K ज्वैलरी सोना',
    badge: '750',
    factor: 18 / 24,
    desc: 'Diamond-studded rings, pendants & contemporary wear',
    descHi: 'हीरा जड़ित अंगूठियाँ, पेंडेंट व आधुनिक गहने',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g18_rose',
    metal: 'gold',
    name: '18K Rose Gold',
    nameHi: '18K रोज़ गोल्ड',
    badge: '750 · Cu',
    factor: 18 / 24,
    fixedPremiumPerGram: 35,
    desc: 'Copper-alloyed blush tone for solitaires & bracelets',
    descHi: 'सॉलिटेयर व ब्रेसलेट के लिए गुलाबी मिश्रण',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g18_white',
    metal: 'gold',
    name: '18K White Gold',
    nameHi: '18K व्हाइट गोल्ड',
    badge: '750 · Rh',
    factor: 18 / 24,
    fixedPremiumPerGram: 55,
    desc: 'Rhodium-finished white alloy for diamond settings',
    descHi: 'हीरा सेटिंग के लिए रोडियम-प्लेटेड सफ़ेद सोना',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g14_585',
    metal: 'gold',
    name: '14K Daily Gold',
    nameHi: '14K हल्का सोना',
    badge: '585',
    factor: 14 / 24,
    desc: 'Lightweight office, gifting & modern minimalist pieces',
    descHi: 'दैनिक उपयोग, उपहार व हल्के आधुनिक गहने',
    category: 'Studded & Contemporary',
  },
  {
    id: 'g10_417',
    metal: 'gold',
    name: '10K Fashion Gold',
    nameHi: '10K फैशन सोना',
    badge: '417',
    factor: 10 / 24,
    desc: 'High-strength everyday fashion & western jewellery',
    descHi: 'मज़बूत दैनिक फैशन व वेस्टर्न ज्वैलरी',
    category: 'Economy & Specialty',
  },
  {
    id: 'g9_375',
    metal: 'gold',
    name: '9K Light Gold',
    nameHi: '9K लाइट सोना',
    badge: '375',
    factor: 9 / 24,
    desc: 'Affordable lightweight gifting ornaments & charms',
    descHi: 'किफ़ायती उपहार आभूषण व चार्म्स',
    category: 'Economy & Specialty',
  },
  {
    id: 'g_kundan',
    metal: 'gold',
    name: 'Kundan / Polki (Net 22K)',
    nameHi: 'कुंदन / पोल्की (नेट 22K)',
    badge: '22K Base',
    factor: 22 / 24,
    desc: 'Net gold weight rate (lac, kundan foil & stones separate)',
    descHi: 'केवल शुद्ध सोने का भाव (लाख व नग अलग)',
    category: 'Economy & Specialty',
  },
  {
    id: 'g_old_22',
    metal: 'gold',
    name: 'Old Gold Exchange (22K)',
    nameHi: 'पुराना सोना एक्सचेंज (22K)',
    badge: 'Buyback',
    factor: (22 / 24) * 0.985,
    desc: 'Indicative exchange rate after karatmeter purity test',
    descHi: 'कैरेटमीटर जाँच के बाद संभावित एक्सचेंज भाव',
    category: 'Buyback & Exchange',
  },
];

// Every major type of Silver in India (purity factor relative to 999 fine base)
export const SILVER_TYPES = [
  {
    id: 's9999',
    metal: 'silver',
    name: '999.9 Fine Silver',
    nameHi: '999.9 शुद्ध चाँदी',
    badge: '999.9',
    factor: 1.001,
    desc: 'Pure investment bullion bricks (chandi ki eent)',
    descHi: 'शुद्ध निवेश चाँदी की ईंट व बार',
    category: 'Investment & Bullion',
  },
  {
    id: 's999',
    metal: 'silver',
    name: '999 Fine Silver',
    nameHi: '999 फाइन चाँदी',
    badge: '999',
    factor: 1.0,
    desc: 'Minted silver coins, gift bars & Shagun rounds',
    descHi: 'मिंटेड चाँदी के सिक्के व शगुन बार',
    category: 'Investment & Bullion',
    highlight: true,
  },
  {
    id: 's995',
    metal: 'silver',
    name: '995 Commercial Silver',
    nameHi: '995 व्यापारिक चाँदी',
    badge: '995',
    factor: 0.995,
    desc: 'Standard UP sarrafa wholesale silver delivery bar',
    descHi: 'थोक यूपी सर्राफा चाँदी सिल्ली',
    category: 'Investment & Bullion',
  },
  {
    id: 's925',
    metal: 'silver',
    name: '925 Sterling Silver',
    nameHi: '925 स्टर्लिंग चाँदी',
    badge: '925',
    factor: 0.925,
    desc: 'Hallmarked rings, bracelets, pendants & contemporary sets',
    descHi: 'हॉलमार्क अंगूठी, ब्रेसलेट व पेंडेंट सेट',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's900',
    metal: 'silver',
    name: '900 Coin Silver',
    nameHi: '900 सिक्का चाँदी',
    badge: '900',
    factor: 0.9,
    desc: 'Traditional sikka benchmark & heritage gifting coins',
    descHi: 'पारंपरिक सिक्का मानक व उपहार सिक्के',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's835',
    metal: 'silver',
    name: '835 Silverware & Utensils',
    nameHi: '835 चाँदी के बर्तन',
    badge: '835',
    factor: 0.835,
    desc: 'Pooja thali, diya, kalash, bowls & ceremonial sets',
    descHi: 'पूजा थाली, दीपक, कलश व बर्तन सेट',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's800',
    metal: 'silver',
    name: '800 Standard Pooja Silver',
    nameHi: '800 पूजा चाँदी',
    badge: '800',
    factor: 0.8,
    desc: 'Durable idols, agarbatti stands & household articles',
    descHi: 'मूर्तियाँ, अगरबत्ती स्टैंड व घरेलू वस्तुएँ',
    category: 'Silver Jewellery & Articles',
  },
  {
    id: 's700',
    metal: 'silver',
    name: '700 Payal & Bichhiya Alloy',
    nameHi: '700 पायल व बिछिया',
    badge: '700',
    factor: 0.7,
    desc: 'Traditional everyday anklets & toe rings crafted in UP',
    descHi: 'दैनिक उपयोग की पारंपरिक पायल व बिछिया',
    category: 'Regional Silver Craft',
  },
  {
    id: 's650',
    metal: 'silver',
    name: '650 Heavy Chandi Craft',
    nameHi: '650 भारी चाँदी शिल्प',
    badge: '650',
    factor: 0.65,
    desc: 'Heavy bridal payal, kardhani & soldered folk jewellery',
    descHi: 'भारी दुल्हन पायल, करधनी व पारंपरिक गहने',
    category: 'Regional Silver Craft',
  },
  {
    id: 's_old_925',
    metal: 'silver',
    name: 'Old Silver Exchange (925)',
    nameHi: 'पुरानी चाँदी एक्सचेंज (925)',
    badge: 'Buyback',
    factor: 0.925 * 0.94,
    desc: 'Indicative showroom melt value before testing charges',
    descHi: 'जाँच शुल्क से पहले संभावित एक्सचेंज मूल्य',
    category: 'Buyback & Exchange',
  },
];

// ==========================================================================
// REAL VERIFIED HISTORICAL DATA (India Daily, Monthly & Annual Closes)
// Source: GoldRateToday.net.in / Groww / Upstox (Updated 30 Dec 2026)
// All values stored per 1 gram (INR, ex-GST)
// ==========================================================================

export const HISTORY_SOURCE = 'GoldRateToday & Groww India · Verified through 30 Dec 2026';

// Exact 30-day daily 24K, 22K, 18K gold rates (1 Dec 2026 → 30 Dec 2026, per gram)
export const REAL_GOLD_DAILY_30D = [
  { d: '1 Dec', g24: 12600, g22: 11550, g18: 9450 },
  { d: '2 Dec', g24: 12671, g22: 11615, g18: 9503 },
  { d: '3 Dec', g24: 12993, g22: 11910, g18: 9745 },
  { d: '4 Dec', g24: 12715, g22: 11655, g18: 9536 },
  { d: '5 Dec', g24: 13200, g22: 12100, g18: 9900 },
  { d: '6 Dec', g24: 13200, g22: 12100, g18: 9900 },
  { d: '7 Dec', g24: 13086, g22: 11995, g18: 9814 },
  { d: '8 Dec', g24: 13102, g22: 12010, g18: 9827 },
  { d: '9 Dec', g24: 13102, g22: 12010, g18: 9827 },
  { d: '10 Dec', g24: 13118, g22: 12025, g18: 9839 },
  { d: '11 Dec', g24: 12851, g22: 11780, g18: 9638 },
  { d: '12 Dec', g24: 12938, g22: 11860, g18: 9704 },
  { d: '13 Dec', g24: 12938, g22: 11860, g18: 9704 },
  { d: '14 Dec', g24: 12846, g22: 11775, g18: 9634 },
  { d: '15 Dec', g24: 12791, g22: 11725, g18: 9593 },
  { d: '16 Dec', g24: 12775, g22: 11710, g18: 9581 },
  { d: '17 Dec', g24: 12764, g22: 11700, g18: 9573 },
  { d: '18 Dec', g24: 12737, g22: 11675, g18: 9553 },
  { d: '19 Dec', g24: 12748, g22: 11685, g18: 9561 },
  { d: '20 Dec', g24: 12748, g22: 11685, g18: 9561 },
  { d: '21 Dec', g24: 12704, g22: 11645, g18: 9528 },
  { d: '22 Dec', g24: 12589, g22: 11540, g18: 9442 },
  { d: '23 Dec', g24: 12611, g22: 11560, g18: 9458 },
  { d: '24 Dec', g24: 12698, g22: 11640, g18: 9524 },
  { d: '25 Dec', g24: 12726, g22: 11665, g18: 9544 },
  { d: '26 Dec', g24: 12726, g22: 11665, g18: 9544 },
  { d: '27 Dec', g24: 12726, g22: 11665, g18: 9544 },
  { d: '28 Dec', g24: 12595, g22: 11545, g18: 9446 },
  { d: '29 Dec', g24: 12715, g22: 11655, g18: 9536 },
  { d: '30 Dec', g24: 12529, g22: 11485, g18: 9397 },
];

// Exact 30-day daily 999 silver rates (1 Dec 2026 → 30 Dec 2026, per gram)
export const REAL_SILVER_DAILY_30D = [
  { d: '1 Dec', s999: 175 },
  { d: '2 Dec', s999: 170 },
  { d: '3 Dec', s999: 175 },
  { d: '4 Dec', s999: 175 },
  { d: '5 Dec', s999: 175 },
  { d: '6 Dec', s999: 175 },
  { d: '7 Dec', s999: 175 },
  { d: '8 Dec', s999: 175 },
  { d: '9 Dec', s999: 170 },
  { d: '10 Dec', s999: 175 },
  { d: '11 Dec', s999: 175 },
  { d: '12 Dec', s999: 170 },
  { d: '13 Dec', s999: 170 },
  { d: '14 Dec', s999: 170 },
  { d: '15 Dec', s999: 165 },
  { d: '16 Dec', s999: 165 },
  { d: '17 Dec', s999: 165 },
  { d: '18 Dec', s999: 165 },
  { d: '19 Dec', s999: 165 },
  { d: '20 Dec', s999: 165 },
  { d: '21 Dec', s999: 165 },
  { d: '22 Dec', s999: 160 },
  { d: '23 Dec', s999: 160 },
  { d: '24 Dec', s999: 160 },
  { d: '25 Dec', s999: 165 },
  { d: '26 Dec', s999: 165 },
  { d: '27 Dec', s999: 165 },
  { d: '28 Dec', s999: 160 },
  { d: '29 Dec', s999: 165 },
  { d: '30 Dec', s999: 160 },
];

// Real 3M checkpoints (30 Sep 2026 → 30 Dec 2026, per gram)
export const REAL_GOLD_3M = [
  { d: '30 Sep', g24: 14957, g22: 13710, g18: 11218 },
  { d: '10 Oct', g24: 15142, g22: 13880, g18: 11357 },
  { d: '20 Oct', g24: 14697, g22: 13472, g18: 11023 },
  { d: '31 Oct', g24: 13888, g22: 12730, g18: 10416 },
  { d: '5 Nov', g24: 14602, g22: 13385, g18: 10952 },
  { d: '15 Nov', g24: 13484, g22: 12360, g18: 10113 },
  { d: '25 Nov', g24: 12328, g22: 11300, g18: 9246 },
  { d: '30 Nov', g24: 12704, g22: 11645, g18: 9528 },
  { d: '5 Dec', g24: 13200, g22: 12100, g18: 9900 },
  { d: '15 Dec', g24: 12791, g22: 11725, g18: 9593 },
  { d: '23 Dec', g24: 12611, g22: 11560, g18: 9458 },
  { d: '30 Dec', g24: 12529, g22: 11485, g18: 9397 },
];

export const REAL_SILVER_3M = [
  { d: '30 Sep', s999: 240 },
  { d: '10 Oct', s999: 235 },
  { d: '20 Oct', s999: 229 },
  { d: '31 Oct', s999: 210 },
  { d: '5 Nov', s999: 198 },
  { d: '15 Nov', s999: 189 },
  { d: '25 Nov', s999: 178 },
  { d: '30 Nov', s999: 175 },
  { d: '5 Dec', s999: 175 },
  { d: '15 Dec', s999: 165 },
  { d: '23 Dec', s999: 160 },
  { d: '30 Dec', s999: 160 },
];

// Real 13-month averages (Dec 2025 → Dec 2026, per gram)
export const REAL_GOLD_MONTHLY_1Y = [
  { d: 'Dec 25', g24: 13431, g22: 12312, g18: 10074 },
  { d: 'Jan 26', g24: 14851, g22: 13614, g18: 11139 },
  { d: 'Feb 26', g24: 15814, g22: 14496, g18: 11861 },
  { d: 'Mar 26', g24: 15605, g22: 14305, g18: 11704 },
  { d: 'Apr 26', g24: 15304, g22: 14028, g18: 11478 },
  { d: 'May 26', g24: 15587, g22: 14288, g18: 11690 },
  { d: 'Jun 26', g24: 14884, g22: 13644, g18: 11162 },
  { d: 'Jul 26', g24: 14441, g22: 13237, g18: 10831 },
  { d: 'Aug 26', g24: 15501, g22: 14209, g18: 11626 },
  { d: 'Sep 26', g24: 15373, g22: 14091, g18: 11530 },
  { d: 'Oct 26', g24: 14697, g22: 13472, g18: 11023 },
  { d: 'Nov 26', g24: 13484, g22: 12360, g18: 10113 },
  { d: 'Dec 26', g24: 12818, g22: 11750, g18: 9614 },
];

export const REAL_SILVER_MONTHLY_1Y = [
  { d: 'Dec 25', s999: 239.0 },
  { d: 'Jan 26', s999: 287.89 },
  { d: 'Feb 26', s999: 283.77 },
  { d: 'Mar 26', s999: 267.9 },
  { d: 'Apr 26', s999: 259.5 },
  { d: 'May 26', s999: 279.19 },
  { d: 'Jun 26', s999: 256.67 },
  { d: 'Jul 26', s999: 238.39 },
  { d: 'Aug 26', s999: 250.16 },
  { d: 'Sep 26', s999: 247.5 },
  { d: 'Oct 26', s999: 228.55 },
  { d: 'Nov 26', s999: 188.5 },
  { d: 'Dec 26', s999: 168.0 },
];

// Real 5Y+ annual year-end closes (2021 → 2026, per gram)
export const REAL_GOLD_ANNUAL = [
  { d: '2021', g24: 4901, g22: 4493, g18: 3676 },
  { d: '2022', g24: 5520, g22: 5060, g18: 4140 },
  { d: '2023', g24: 6387, g22: 5855, g18: 4790 },
  { d: '2024', g24: 7756, g22: 7110, g18: 5818 },
  { d: '2025', g24: 13489, g22: 12365, g18: 10117 },
  { d: '2026', g24: 12529, g22: 11485, g18: 9397 },
];

export const REAL_SILVER_ANNUAL = [
  { d: '2021', s999: 61.6 },
  { d: '2022', s999: 66.5 },
  { d: '2023', s999: 78.6 },
  { d: '2024', s999: 90.5 },
  { d: '2025', s999: 239.0 },
  { d: '2026', s999: 160.0 },
];

// Verified 2026 key record highlights (displayed under chart)
export const MARKET_HIGHLIGHTS = {
  gold24: {
    high2026: '₹1,78,850',
    highDate: '29 Jan 2026',
    start2026: '₹1,35,060',
    yoyPct: '−7.2%',
  },
  gold22: {
    high2026: '₹1,63,950',
    highDate: '29 Jan 2026',
    start2026: '₹1,23,800',
    yoyPct: '−7.2%',
  },
  gold18: {
    high2026: '₹1,34,140',
    highDate: '29 Jan 2026',
    start2026: '₹1,01,290',
    yoyPct: '−7.2%',
  },
  silver999: {
    high2026: '₹3,70,000',
    highDate: '27 Jan 2026',
    start2026: '₹2,38,000',
    yoyPct: '−32.8%',
  },
};

// Returns REAL verified historical series (ending on live quote when active)
export function buildHistoricalSeries(metalKey, rangeKey, liveLkoPerGram, liveVnsPerGram, intradayTicks = [], options = {}) {
  const isSilver = metalKey === 'silver999';
  const mult = isSilver ? 1000 : 10; // Gold per 10g, Silver per 1 Kg
  const field = isSilver ? 's999' : metalKey === 'gold18' ? 'g18' : metalKey === 'gold22' ? 'g22' : 'g24';
  const vnsOffsetPerGram = isSilver ? CITIES.varanasi.silverOffsetPerGram : CITIES.varanasi.goldOffsetPerGram * (metalKey === 'gold18' ? 18 / 24 : metalKey === 'gold22' ? 22 / 24 : 1);

  const lkoLiveVal = Math.round(liveLkoPerGram * mult);
  const vnsLiveVal = Math.round(liveVnsPerGram * mult);

  // 1D: real session intraday ticks stored in localStorage (+ session open or verified baseline close)
  if (rangeKey === '1D') {
    const prevBase = Number.isFinite(options.prevBasePerGram)
      ? options.prevBasePerGram
      : isSilver
        ? BASELINE_MARKET.silver999PrevPerGram
        : BASELINE_MARKET.gold24PrevPerGram * (metalKey === 'gold18' ? 18 / 24 : metalKey === 'gold22' ? 22 / 24 : 1);
    const prevLabel = options.prevLabel || 'Prev Close';
    const liveLabel = options.liveLabel || 'Live';
    const points = [{ label: prevLabel, lko: Math.round(prevBase * mult), vns: Math.round((prevBase + vnsOffsetPerGram) * mult) }];

    const validTicks = intradayTicks.filter((t) => Number.isFinite(t.gold24) && Number.isFinite(t.silver999));
    for (const t of validTicks) {
      const g = isSilver
        ? t.silver999
        : t.gold24 * (metalKey === 'gold18' ? 18 / 24 : metalKey === 'gold22' ? 22 / 24 : 1);
      points.push({
        label: t.label,
        lko: Math.round(g * mult),
        vns: Math.round((g + vnsOffsetPerGram) * mult),
      });
    }
    if (points.length < 2) {
      points.push({ label: liveLabel, lko: lkoLiveVal, vns: vnsLiveVal });
    }
    return {
      labels: points.map((p) => p.label),
      lucknow: points.map((p) => p.lko),
      varanasi: points.map((p) => p.vns),
      unitLabel: isSilver ? 'per 1 Kg' : 'per 10g',
      isRealIntraday: validTicks.length >= 2,
    };
  }

  let rows;
  if (rangeKey === '7D') {
    rows = (isSilver ? REAL_SILVER_DAILY_30D : REAL_GOLD_DAILY_30D).slice(-7);
  } else if (rangeKey === '1M') {
    rows = isSilver ? REAL_SILVER_DAILY_30D : REAL_GOLD_DAILY_30D;
  } else if (rangeKey === '3M') {
    rows = isSilver ? REAL_SILVER_3M : REAL_GOLD_3M;
  } else if (rangeKey === '5Y') {
    rows = isSilver ? REAL_SILVER_ANNUAL : REAL_GOLD_ANNUAL;
  } else {
    rows = isSilver ? REAL_SILVER_MONTHLY_1Y : REAL_GOLD_MONTHLY_1Y;
  }

  const labels = rows.map((r) => r.d);
  const lucknow = rows.map((r) => Math.round(r[field] * mult));
  const varanasi = rows.map((r) => Math.round((r[field] + vnsOffsetPerGram) * mult));

  // Anchor final data point cleanly to the current live/latest rate across all timeframes
  if (labels.length > 0) {
    lucknow[lucknow.length - 1] = lkoLiveVal;
    varanasi[varanasi.length - 1] = vnsLiveVal;
  }

  return {
    labels,
    lucknow,
    varanasi,
    unitLabel: isSilver ? 'per 1 Kg' : 'per 10g',
    isRealIntraday: false,
  };
}
