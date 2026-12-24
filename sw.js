/**
 * Service Worker for Blood Type App
 * Enables offline functionality and caching
 */

const CACHE_NAME = 'blood-type-culture-v9-label-free-play';
const APP_ROOT = new URL('./', self.location.href);
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './css/style.css?v=20261225k',
    './js/i18n.js?v=20261225k',
    './js/play.js?v=20261225k',
    './js/app.js?v=20261225k',
    './icon-192.svg',
    './icon-512.svg',
    './js/locales/ko.json?v=20261225k',
    './js/locales/en.json?v=20261225k',
    './js/locales/ja.json?v=20261225k',
    './js/locales/zh.json?v=20261225k',
    './js/locales/es.json?v=20261225k',
    './js/locales/pt.json?v=20261225k',
    './js/locales/id.json?v=20261225k',
    './js/locales/tr.json?v=20261225k',
    './js/locales/de.json?v=20261225k',
    './js/locales/fr.json?v=20261225k',
    './js/locales/hi.json?v=20261225k',
    './js/locales/ru.json?v=20261225k'
];

// Install event - cache assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        if ((cacheName.startsWith('blood-type-culture-') || cacheName.startsWith('blood-type-')) && cacheName !== CACHE_NAME) {
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => self.clients.claim())
    );
});

// Fetch event - network first, fallback to cache
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(APP_ROOT.pathname)) return;

    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response && response.status === 200) {
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return response;
            })
            .catch(() => {
                return caches.match(event.request)
                    .then(cached => cached || caches.match('./index.html'));
            })
    );
});
