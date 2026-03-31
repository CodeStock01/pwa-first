const CACHE_NAME = "navaweb-v3";
const ASSETS_TO_CACHE = [
	"./",
	"index.html",
	"style.css",
	"main.js",
	"products.json",
	"manifest.json",
	"favicon.ico",
	"favicon-16x16.png",
	"favicon-32x32.png",
	"apple-touch-icon.png",
	"android-chrome-192x192.png",
	"android-chrome-512x512.png",
	"maskable_icon.png",
	"robots.txt",
	"sitemap.xml",
];

self.addEventListener("install", event => {
	self.skipWaiting();

	event.waitUntil(
		caches.open(CACHE_NAME).then(cache => {
			return cache.addAll(ASSETS_TO_CACHE);
		})
	);
});

self.addEventListener("activate", event => {
	event.waitUntil(
		caches.keys().then(keys => {
			return Promise.all(
				keys.map(key => {
					if (key !== CACHE_NAME) {
						return caches.delete(key);
					}

					return Promise.resolve();
				})
			).then(() => self.clients.claim());
		})
	);
});

self.addEventListener("fetch", event => {
	const { request } = event;

	if (request.method !== "GET") {
		return;
	}

	const requestUrl = new URL(request.url);

	if (requestUrl.origin !== self.location.origin) {
		return;
	}

	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request).catch(() => {
				return caches.match("index.html");
			})
		);
		return;
	}

	event.respondWith(
		caches.match(request).then(cachedResponse => {
			if (cachedResponse) {
				return cachedResponse;
			}

			return fetch(request).then(networkResponse => {
				if (
					!networkResponse ||
					networkResponse.status !== 200 ||
					networkResponse.type !== "basic"
				) {
					return networkResponse;
				}

				const responseClone = networkResponse.clone();
				caches.open(CACHE_NAME).then(cache => {
					cache.put(request, responseClone);
				});

				return networkResponse;
			});
		})
	);
});
