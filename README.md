# 🌴 AIBR Resort — Dynamic Web Application

A full-stack **Node.js / Express** web application for the AIBR Resort, featuring a dynamic gallery modal, hotel date range picker with live price calculation, live-fetched nearby property cards, Google Maps integration with hover sync, and localStorage-persisted favourites.

---

## 📁 Folder Structure

```
/aibr-resort-project
│
├── /data
│   ├── most_popular.json         ← Sorted by popularity
│   ├── highest_price.json        ← Sorted by highest nightly rate
│   └── lowest_price.json         ← Sorted by lowest nightly rate
│
├── /public                       ← All static assets served by Express
│   ├── /assets                   ← Site images & logos (gallery1.jpeg, logo.png …)
│   ├── /images                   ← Gallery images served by GET /images
│   ├── /css
│   │   ├── styles.css            ← Main site CSS
│   │   ├── datepicker.css        ← Hotel datepicker + booking card styles
│   │   ├── gallery-modal.css     ← Modal, spinner, dynamic UI styles
│   │   └── nearby-map.css        ← Nearby properties & map styles
│   ├── /js
│   │   ├── main.js               ← All frontend JS (6 modules)
│   │   ├── hotel-datepicker.js   ← Hotel datepicker library
│   │   ├── hotel-datepicker.min.js
│   │   └── fecha.min.js          ← Date formatting utility
│   └── index.html                ← Main page
│
├── .env                          ← Your local environment variables (never commit)
├── .env.example                  ← Template — copy to .env
├── .gitignore                    ← node_modules, .env excluded
├── package.json
├── server.js                     ← Express server & API endpoints
└── README.md
```

---

## ⚙️ Installation & Running the Project

### Prerequisites

Make sure you have the following installed before starting:

- **Node.js ≥ 18** — [Download here](https://nodejs.org/)
- **npm ≥ 9** (comes with Node.js)

To verify your versions, run:
```bash
node -v
npm -v
```

---

### Step-by-Step Setup

#### Step 1 — Download / Clone the project

If you received a ZIP file, extract it. Then open a terminal and navigate into the project folder:

```bash
cd aibr-resort-project
```

#### Step 2 — Install dependencies

```bash
npm install
```

This installs **Express** and **dotenv** listed in `package.json`. You will see a `node_modules/` folder created automatically.

#### Step 3 — Set up environment variables

```bash
cp .env.example .env
```

Then open the `.env` file in any text editor and fill in your Google Maps API key:

```
PORT=3000
GOOGLE_MAPS_API_KEY=YOUR_API_KEY_HERE
```

> **Note:** If you do not have a Google Maps API key, the map will automatically fall back to a static `<iframe>` embed. All other features will work normally.

#### Step 4 — Add gallery images *(optional)*

Place any `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, or `.svg` files into:

```
/public/images/
```

They will automatically appear when a visitor clicks **"View all images"**. The app works without any images (returns an empty gallery gracefully).

#### Step 5 — Add site assets *(if not already present)*

Make sure the following assets exist in `/public/assets/`:

```
logo.png
travelAiLogo.png
footerbg.jpeg
gallery1.jpeg
home1.jpeg … home5.jpeg
```

#### Step 6 — Start the server

**For development** (auto-restarts when you save a file):
```bash
npm run dev
```

**For production / normal run:**
```bash
npm start
```

You should see:
```
✅ Server running at http://localhost:3000
```

#### Step 7 — Open in browser

Open your browser and go to:

```
http://localhost:3000
```

The full application will load with all features active.

---

## 🛑 Stopping the Server

Press **`Ctrl + C`** in the terminal to stop the server.

---

## 🔑 Google Maps API Key — Security

1. **Never commit your key.** It is stored in `.env`, which is listed in `.gitignore`.
2. Restrict the key in [Google Cloud Console](https://console.cloud.google.com/) to:
   - **HTTP referrers** — your domain only
   - **APIs** — Maps JavaScript API only
3. The key is loaded server-side via `dotenv` and injected into `index.html` at runtime.

---

## 🚀 Features

| Feature | Module in `main.js` | Description |
|---------|---------------------|-------------|
| **Gallery Modal** | `GalleryModal` | "View all images" fetches `/images`. Desktop = scrollable grid (background scroll locked). Mobile = swipeable slider with touch gestures, prev/next arrows, and counter. |
| **Show More / Less** | `AboutToggle` | Toggles the extra About paragraph. `aria-expanded` updated for accessibility. |
| **Hotel Datepicker** | `Datepicker` | Date range picker using the Hotel Datepicker library. Default price **$2,026/night**. Total price auto-calculated on date selection. Past dates disabled. Minimum 1-night stay enforced. Close button included. |
| **Nearby Properties** | `NearbyProperties` | Dropdown (Most Popular / Highest Price / Lowest Price). Fetches `/get-property`. Limit 6 on desktop / 4 on mobile. Cards rebuilt on dropdown change and window resize. |
| **Google Maps** | `NearbyMap` | Custom gold circle markers linked to property cards. Hovering a card highlights its marker (red). Clicking a marker highlights and scrolls to its card. Falls back to `<iframe>` embed when API key is absent. |
| **Favourites** | `Favourites` | Heart icon toggles red fill. Property IDs persisted in `localStorage` key `aibr_favourites` — survives page reloads. |

---

## 🌐 API Endpoints

### `GET /get-property`

Returns a filtered and sliced list of nearby properties from the local JSON data files.

| Query Param | Type   | Default        | Description |
|-------------|--------|----------------|-------------|
| `sort`      | string | `most_popular` | `most_popular` · `highest_price` · `lowest_price` |
| `limit`     | number | `6`            | Number of items to return |

**Example request:**
```
GET /get-property?sort=highest_price&limit=4
```

**Example response:**
```json
{
  "success": true,
  "total": 10,
  "data": [
    {
      "ID": "BC-12345",
      "Property": { "PropertyName": "Ocean View Villa", "Price": 803 },
      "GeoInfo": { "Lat": "36.74", "Lng": "-119.46" },
      "Partner": { "URL": "https://booking.com/..." }
    }
  ]
}
```

---

### `GET /images`

Scans `/public/images/` and returns an array of web-accessible image paths.

**Example response:**
```json
{
  "success": true,
  "images": [
    "/images/resort-pool.jpg",
    "/images/beachfront.webp"
  ]
}
```

---

## 📦 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `express` | ^4.19 | HTTP server & routing |
| `dotenv` | ^16.4 | Environment variable loading |
| `nodemon` *(dev)* | ^3.1 | Auto-restart on file change |
| `hotel-datepicker` *(local)* | 4.5.0 | Date range picker UI |
| Google Maps JS API *(CDN)* | latest | Interactive map |

---

## 🌍 Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3000` | HTTP port the server listens on |
| `GOOGLE_MAPS_API_KEY` | Yes (for map) | — | Google Maps JavaScript API key |

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|----------|
| `command not found: node` | Install Node.js from [nodejs.org](https://nodejs.org/) |
| `Cannot find module 'express'` | Run `npm install` again |
| Port 3000 already in use | Change `PORT=3001` in your `.env` file |
| Map not showing | Check your `GOOGLE_MAPS_API_KEY` in `.env` — the page falls back to iframe automatically |
| Gallery shows no images | Add image files to `/public/images/` |

---

## License

MIT © 2026 AIBR Resort