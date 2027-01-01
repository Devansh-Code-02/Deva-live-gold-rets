# VK DK Jewellers — Live Gold & Silver Rates

**[Visit Live Website](https://devansh-code-02.github.io/VK-DK-Jewellers/)** — open directly in your web browser, no download required.

A responsive web application for tracking live **gold and silver rates** across Indian purities — tailored for **Lucknow** and **Varanasi** — designed with an **iOS 27 Liquid Glass** interface (Pearl Daylight and Obsidian Vault dark themes) and smooth GPU-composited animations.

## Features
- **Live Spot Rates + 5-Second Auto-Refresh:** Fetches real-time `XAU/INR`, `XAG/INR`, `XAU/USD`, and `XAG/USD` prices from [gold-api.com](https://gold-api.com) (calibrated with standard 15% India import parity) with a live countdown chip (`Auto 5s` / Pause / Resume), tab-visibility pause, and verified 30 Dec 2026 UP Sarrafa baseline fallback.
- **English / हिंदी Switcher:** Full bilingual toggle persisted in your browser across navigation, rates, charts, calculators, Rate Card, alerts, and standards.
- **WhatsApp Status Rate Card Studio:** Generate high-resolution `1080×1920` (9:16 Status) and `1080×1080` (1:1 Post) PNG cards with **8 luxury backgrounds** (Pearl Ivory, Royal Obsidian, Festive Gold, Kashi Crimson, Emerald Heritage, Rose Silk, Ivory Marble, Midnight Sapphire), **4 decorative patterns** (Clean Glass, Heritage Arch, Sunburst Glow, Diamond Lattice), **3 frame styles**, customizable weight basis, selectable purity rows, optional heritage line (`Since 1880`), tagline, and contact footer.
- **Lucknow & Varanasi Comparison:** Toggle between Hazratganj (Lucknow), Thatheri Bazar (Varanasi), or side-by-side **Compare Both**, plus a regional benchmark grid for Kanpur, Prayagraj, New Delhi, Mumbai, Jaipur, and Chennai.
- **24 Indian Gold & Silver Purities:**
  - **Gold (14 types):** 24K (`999.9`, `999`, `995`), 23K (`958`), 22K BIS Hallmark (`916`), 20K (`833`), 18K (`750`, Rose Gold, White Gold), 14K (`585`), 10K (`417`), 9K (`375`), Kundan/Polki 22K base, and Old Gold Exchange.
  - **Silver (10 types):** `999.9`, `999`, `995`, `925` Sterling, `900` Coin, `835` Silverware, `800` Pooja, `700` Payal/Bichhiya, `650` Heavy Chandi, and Old Silver Exchange.
- **Real Price History & Animated Chart (`1D`–`5Y`):** Retina Canvas chart with live session intraday ticks (`1D`) and verified India closing prices from 2021 through 30 Dec 2026 (`7D`, `1M`, `3M`, `1Y`, `5Y`) with animated draw-in and hover/touch crosshair comparison.
- **Jewellery Bill & Exchange Calculators:** Compute metal value, making charges (`%`, `₹/g`, or fixed), BIS HUID hallmarking (auto-hidden for silver), `3% GST`, stone/diamond value, and old gold/silver exchange deduction with **Copy Quote** and **Print Slip**.
- **Target Rate Alerts:** Save target ₹ rates locally in your browser (`localStorage`) for Lucknow or Varanasi.

## Running Locally
Because `index.html` uses ES modules (`type="module"`), serve the folder over HTTP:
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.
