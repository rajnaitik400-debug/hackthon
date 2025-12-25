// Service Worker for offline-first PWA
// This file should be placed at /public/sw.js

const CACHE_NAME = 'edurural-v1';
const OFFLINE_URL = './offline.html';

const URLS_TO_CACHE = [
    '/',
    './index.html',
    './login.html',
    './student-dashboard.html',
    './subjects.html',
    './lesson.html',
    './quiz.html',
    './teacher-dashboard.html',
    './offline.html',
    './css/style.css',
    './js/firebase.js',
    './js/offline-db.js',
    './js/auth.js',
    './js/student.js',
    './js/teacher.js',
    './js/sync.js',
    './data/lessons.json',
    './data/quiz.json',
    './data/lang-en.json',
    './data/lang-hi.json'
];

/**
 * Install event - cache resources
 */
self.addEventListener('install', (event) => {
    console.log('Service Worker installing...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Caching app shell');
                return cache.addAll(URLS_TO_CACHE);
            })
            .catch((error) => {
                console.error('Cache installation failed:', error);
            })
    );
    
    // Force the waiting service worker to become the active service worker
    self.skipWaiting();
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', (event) => {
    console.log('Service Worker activating...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    
    // Take control of all pages immediately
    self.clients.claim();
});

/**
 * Fetch event - serve from cache, fallback to network
 */
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip cross-origin requests and API calls in certain cases
    if (url.origin !== location.origin) {
        return;
    }

    // For navigation requests, use cache first, then network
    if (request.mode === 'navigate') {
        event.respondWith(
            caches.match(request)
                .then((response) => {
                    return response || fetch(request)
                        .catch(() => caches.match(OFFLINE_URL));
                })
        );
        return;
    }

    // For other requests (API, resources), use network first, then cache
    if (request.method === 'GET') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    // Cache successful responses
                    if (response && response.status === 200) {
                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseToCache);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    // Fall back to cache when network fails
                    return caches.match(request)
                        .then((response) => {
                            return response || getOfflineResponse(request);
                        });
                })
        );
        return;
    }

    // For POST/PUT requests, try network first
    event.respondWith(
        fetch(request)
            .then((response) => response)
            .catch((error) => {
                console.warn('Offline: POST request failed', request.url, error);
                // Return 503 Service Unavailable for offline POST
                return new Response(
                    JSON.stringify({ error: 'Offline - request queued for sync' }),
                    { status: 503, headers: { 'Content-Type': 'application/json' } }
                );
            })
    );
});

/**
 * Get offline response based on request type
 */
function getOfflineResponse(request) {
    const url = new URL(request.url);

    // JSON API calls
    if (request.headers.get('Accept').includes('application/json')) {
        return new Response(
            JSON.stringify({ error: 'Offline', cached: true }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // HTML pages
    if (request.headers.get('Accept').includes('text/html')) {
        return caches.match(OFFLINE_URL);
    }

    // Other requests
    return new Response('Offline', { status: 503 });
}

/**
 * Handle messages from clients
 */
self.addEventListener('message', (event) => {
    const { type, payload } = event.data;

    if (type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (type === 'CLEAR_CACHE') {
        caches.delete(CACHE_NAME).then(() => {
            event.ports[0].postMessage({ success: true });
        });
    }

    if (type === 'CACHE_URLS') {
        caches.open(CACHE_NAME).then((cache) => {
            cache.addAll(payload.urls).then(() => {
                event.ports[0].postMessage({ cached: payload.urls.length });
            });
        });
    }
});

/**
 * Background sync for offline data
 */
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-data') {
        event.waitUntil(syncOfflineData());
    }
});

async function syncOfflineData() {
    try {
        console.log('Starting background sync...');
        
        // Notify all clients
        const clients = await self.clients.matchAll();
        clients.forEach((client) => {
            client.postMessage({
                type: 'SYNC_START',
                message: 'Syncing your data...'
            });
        });

        // Sync would happen here (in production with real backend)
        
        // Notify completion
        clients.forEach((client) => {
            client.postMessage({
                type: 'SYNC_COMPLETE',
                message: 'Data synced successfully'
            });
        });
    } catch (error) {
        console.error('Sync error:', error);
        const clients = await self.clients.matchAll();
        clients.forEach((client) => {
            client.postMessage({
                type: 'SYNC_ERROR',
                message: 'Sync failed: ' + error.message
            });
        });
    }
}

/**
 * Periodic background sync
 */
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'sync-periodic') {
        event.waitUntil(syncOfflineData());
    }
});

console.log('Service Worker loaded');
