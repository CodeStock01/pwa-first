# NavaWeb

A modern single-page website with:

- a real landing-page layout
- a sticky navigation bar
- a clear header/hero section
- multiple content cards
- a professional footer
- PWA install support

## Project Files

- `index.html` main website structure
- `style.css` visual design and responsive layout
- `main.js` service worker registration and install button logic
- `products.json` fallback product data source if the placeholder API is unavailable
- `manifest.json` PWA metadata
- `sw.js` offline caching for core assets

## Retained Icons

- `favicon.ico`
- `favicon-16x16.png`
- `favicon-32x32.png`
- `apple-touch-icon.png`
- `android-chrome-192x192.png`
- `android-chrome-512x512.png`
- `maskable_icon.png`

## Local Preview

Use a local server instead of opening the file directly:

```powershell
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## PWA Install Notes

- The install prompt usually works on `localhost` or `HTTPS`.
- On iPhone/iPad, use `Share > Add to Home Screen`.
- Replace `https://your-domain.com/` placeholders in `index.html` and `sitemap.xml` before publishing.
- The product section loads from `https://dummyjson.com/products` and falls back to `products.json` if needed.
