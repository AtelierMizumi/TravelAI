# Hội An — Scroll-Driven Travel Journey Hero Banner

A mobile-first, GPU-accelerated **scroll-driven tourism hero banner** built with plain **HTML + CSS + Vanilla JavaScript** and **GSAP 3 + ScrollTrigger + Flip** (loaded via CDN).

## Project Structure

```text
hoi-an-scroll-banner/
├── index.html          # Semantic markup, preloader, 100vw×100dvh hero, Flip detail modal, <main>
├── style.css           # Mobile-first polaroid layout, 3-layer parallax, reduced-motion support
├── main.js             # Config object, preloader, heroTimeline, flipOpen/flipClose, keyboard/scroll handlers
├── README.md           # Setup & customization guide
└── HoiAn/              # Optimized responsive JPEGs (full + -sm srcset variants)
    ├── mainHoiAn.jpg
    ├── chuaCau.jpg
    ├── caoLau.jpg
    ├── phucKien.jpg
    ├── monAn.jpg
    ├── hoiAnLanterns.jpg
    └── banhMi.jpg
```

## Quick Start

Serve the folder over any static HTTP server:

```bash
npx serve /home/ngoc49/WorkSpace/hoi-an-scroll-banner -l 8090
# or
python3 -m http.server 8090 --directory /home/ngoc49/WorkSpace/hoi-an-scroll-banner
```

It is also mirrored to `/home/ngoc49/WorkSpace/travel-ai-system-public/apps/mobile/public/hoi-an-banner/` so when the TravelAI web server is running on port `8084`, you can open `http://localhost:8084/hoi-an-banner/index.html`.

---

## How to Swap Images

1. Place your new image files inside the `HoiAn/` folder (for best mobile performance, provide both `myPhoto.jpg` at ~1000–1920px wide and `myPhoto-sm.jpg` at ~480–960px wide; if you use a single file, set both `placeImg` and `placeImgSm` to the same filename).
2. Open `main.js` and edit `BANNER_CONFIG` at the top of the file:
   - **Hero background**: update `backgroundImg` and `backgroundImgSm` (default: `"mainHoiAn.jpg"`).
   - **Landmark / Dish photos**: update `placeImg`, `placeImgSm`, `dishImg`, and `dishImgSm` on any item inside `BANNER_CONFIG.spots`.

---

## How to Add a New Destination Spot

Append a new object to `BANNER_CONFIG.spots` at the top of `main.js`. The `ScrollTrigger` pin distance (`+=${spots.length * 100}%`), stage-to-stage parallax transitions, snap points, progress counter, and clickable navigation dots update automatically:

```js
{
  id: "traQue",
  eyebrow: "STAGE 04 · ORGANIC HERB VILLAGE",
  tagline: "Cycle narrow country lanes framed by basil, perilla, and morning mist.",
  place: "Trà Quế Vegetable Village",
  placeSubtitle: "Làng Rau Trà Quế · 300-Year Farming Heritage",
  placeImg: "traQue.jpg",
  placeImgSm: "traQue.jpg",
  placeAlt: "Lush herb beds watered by hand in Tra Que Village",
  desc: "Just three kilometers north of the Old Town...",
  info: {
    notesHeading: "History & Farming Notes",
    notes: "Crops are fertilized exclusively with river lagoon seaweed...",
    hours: "Daily · 06:00 – 18:00",
    price: "35,000 VND village entry",
    address: "Cẩm Hà, Hội An, Quảng Nam",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Tra+Que+Vegetable+Village",
  },
  dish: "Tam Hữu Herb Rolls",
  dishSubtitle: "Three-Friend Shrimp, Pork & Mint Rolls",
  dishImg: "tamHuu.jpg",
  dishImgSm: "tamHuu.jpg",
  dishAlt: "Fresh Tam Huu spring rolls tied with scallion stems",
  dishDesc: "Hand-tied bundles of poached river shrimp, pork belly, and aromatic Trà Quế mint...",
  dishInfo: {
    notesHeading: "Flavor & Culinary Notes",
    notes: "Dipped into sweet-savory fermented fish or peanut sauce.",
    hours: "09:00 – 20:00",
    price: "50,000 VND / platter",
    address: "Trà Quế Village, Cẩm Hà, Hội An",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Tra+Que+Hoi+An",
  },
}
```

---

## Porting to React / Next.js

1. Move `BANNER_CONFIG` into `src/data/hoiAnSpots.ts`.
2. Copy the `<header class="hero-pin-wrap">`, `#detailModal`, and `style.css` rules into your component/module CSS.
3. Wrap `initHoiAnJourneyBanner()` inside `useGSAP(() => { ... }, { scope: containerRef })` from `@gsap/react` so `ScrollTrigger` and `Flip` instances automatically clean up on route unmount.
