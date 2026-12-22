# SunGrid Studio

Interactive solar and power load studio for inverter, battery, and PV array sizing.

SunGrid Studio is a static Vite + React + TypeScript app designed for Cloudflare Pages. It models a 24-hour household or commercial load, simulates solar generation and battery state of charge, and produces a printable engineering report in 12 languages.

## Features

- Drag-and-drop and one-click appliance load board
- City, season, and grid/generator availability controls
- Live 24-hour SVG simulation with DoD and inverter alerts
- LiFePO4 vs tubular/gel battery sizing
- Editable USD bill of materials
- Shareable URL state and print/PDF engineering sheet
- Arabic, English, French, Spanish, German, Turkish, Persian, Urdu, Italian, Portuguese, Russian, and Simplified Chinese

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

## Deploy

Upload the contents of `dist/` to Cloudflare Pages. The build output is a static site with `_redirects` and `_headers`.

## Engineering assumptions

- System efficiency: 80%
- Inverter headroom: 25% after coincident peak plus worst startup surge
- LiFePO4 DoD: 85%; tubular/gel DoD: 50%
- DC bus: 12 V / 24 V / 48 V, with 48 V recommended above 3 kVA
