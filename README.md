# UK Sports Cars: website and back office demo

A working demo prepared by Seraph Systems for UK Sports Cars, Wingham. Static site, no build step: Preact + htm, with everything kept in the visitor's browser (localStorage). `noindex` everywhere.

- **Website:** same menu and the same addresses as uksportscars.com (`/showroom/`, `/view/<slug>/`, `/servicing/` …), so links and Google keep working. Showroom filters and search, car pages with gallery, enquiry, part-exchange and viewing booking, sold cars kept as **Cars we've sold**, **Cars that came home**, stories and reviews, forms for selling, servicing and overseas shipping.
- **Back office** (`/office/`): dashboard, stock with costs, margins and adverts (paste an eBay link or item number per car; 38 cars carry their real eBay listing links), **Add a car** (reads make, model, year and mileage from the headline), enquiries inbox, **quote builder** (workshop and sale quotes, customer accepts online at `/quote/<id>/`), **workshop scheduler** (bays × days, drag and drop, viewings and courtesy car), customers, stories and settings. "Reset demo" puts it back.

## Data
- Cars, prices, photos and descriptions come from uksportscars.com on 8 December 2026 (`scripts/raw-cars.mjs` → `node scripts/build-cars.mjs` → `assets/js/cars.js`). Photos are loaded from their site.
- Customers, enquiries, quotes, workshop jobs, costs, views and days in stock are made up (`assets/js/seed.js`). Seed dates follow the week the demo is first opened.

## Run and test
```
node tests/serve.cjs 4173          # local server with the same fallback as vercel.json
node tests/smoke.cjs               # every page at desktop and phone size, no console errors
node tests/flows.cjs               # 35 end-to-end checks of the main flows
```
(Playwright is needed: `NODE_PATH=/opt/npm-tools/node_modules` in the Claude workspace.)

## Deploy
Vercel, preset "Other", no build command. `vercel.json` sends every path except `/assets/` to `index.html`.
