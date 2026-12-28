// অফলাইন সহায়ক: অ্যাপের ফাইলগুলো একবার নামিয়ে ফোনে/কম্পিউটারে সংরক্ষণ করে রাখে
const VERSION = 'hibab-v2';

// প্রথমবার খোলার সময় যে ফাইলগুলো সংরক্ষণ হবে (ফোল্ডারের পথ অনুযায়ী)
const CORE = [
  './',
  './index.html',
  './pdf-editor.html',
  './fonts/fonts.css',
  './fonts/SutonnyOMJ-1.ttf',
  './fonts/SutonnyOMJ-2.ttf',
  './fonts/Hind-Siliguri-Updated/Hind Siliguri Regular.ttf',
  './fonts/Hind-Siliguri-Updated/Hind Siliguri Medium.ttf',
  './fonts/Hind-Siliguri-Updated/Hind Siliguri Bold.ttf',
  './fonts/poppins/Poppins-Regular.ttf',
  './fonts/poppins/Poppins-SemiBold.ttf',
  './fonts/poppins/Poppins-Bold.ttf',
  './vendor/app.css',
  './vendor/html2pdf.bundle.min.js',
  './vendor/xlsx.full.min.js'
];

const STATIC = /\.(js|css|ttf|woff2?|png|jpe?g|svg|gif|ico)(\?|$)/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(CORE.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  // পেজ: আগে ইন্টারনেট, না থাকলে সংরক্ষিত কপি (আপডেট সবসময় দেখা যাবে)
  if (isPage) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // ফন্ট, স্টাইল, লাইব্রেরি ও ছবি: আগে সংরক্ষিত কপি, না থাকলে ইন্টারনেট থেকে নিয়ে সংরক্ষণ
  if (STATIC.test(url.pathname)) {
    // আগে ইন্টারনেট থেকে নতুন কপি, না পেলে সংরক্ষিত কপি (পুরোনো স্টাইল যাতে না থাকে)
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
