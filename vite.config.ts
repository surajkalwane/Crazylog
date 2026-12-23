import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const MANIFEST_JSON = JSON.stringify(
  {
    id: '/',
    name: 'Crazylog',
    short_name: 'Crazylog',
    description:
      'A calm personal daily journal and mood log with custom themes, streaks, activity tags, and local browser backup.',
    theme_color: '#ffffff',
    background_color: '#ffffff',
    display: 'standalone',
    start_url: '/',
    scope: '/',
    lang: 'en',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  null,
  2
);

const ACTIVE_AVATAR_URLS = [
  '/assets/aistudio/ff5ecfdcf4e2dcfd3ef46d87256efb9c_7aa38a9b.jpg',
  '/assets/aistudio/f0123e14114d3627042aec273549350a_f8e8b3a8.jpg',
  '/assets/aistudio/05e131e9b310fb1af825cda4e6b33fec_09d82343.jpg',
  '/assets/aistudio/fccf996f13c5752df6b32ae216471dd3_0a8aef9f.jpg',
  '/assets/aistudio/dc084951ea2679149a478934fddaae3f_8692a002.jpg',
  '/assets/aistudio/06ca4e8991799574c6283311e3e5990e_0dac84fe.jpg',
];

function createOfflineSW(buildId: string, precacheUrls: string[]): string {
  const uniqueUrls = Array.from(new Set(precacheUrls));
  return [
    '/* Crazylog lightweight ES5 offline service worker — build ' + buildId + ' */',
    'var CACHE_NAME = ' + JSON.stringify('crazylog-shell-' + buildId) + ';',
    'var RUNTIME_CACHE = "crazylog-runtime-v1";',
    'var PRECACHE_URLS = ' + JSON.stringify(uniqueUrls) + ';',
    '',
    'function cacheOne(cache, url) {',
    '  return fetch(url, { cache: "reload" }).then(function(res) {',
    '    if (res && res.ok) {',
    '      return cache.put(url, res.clone());',
    '    }',
    '  }).catch(function() {});',
    '}',
    '',
    'self.addEventListener("install", function(event) {',
    '  event.waitUntil(',
    '    caches.open(CACHE_NAME).then(function(cache) {',
    '      return Promise.all(PRECACHE_URLS.map(function(url) {',
    '        return cacheOne(cache, url);',
    '      }));',
    '    }).catch(function() {})',
    '  );',
    '});',
    '',
    'self.addEventListener("activate", function(event) {',
    '  event.waitUntil(',
    '    caches.keys().then(function(keys) {',
    '      return Promise.all(keys.map(function(key) {',
    '        if (key !== CACHE_NAME && key !== RUNTIME_CACHE) {',
    '          if (key.indexOf("crazylog-shell-") === 0 || key.indexOf("workbox-") === 0) {',
    '            return caches.delete(key);',
    '          }',
    '        }',
    '      }));',
    '    }).catch(function() {})',
    '  );',
    '});',
    '',
    'function isExcludedPath(pathname) {',
    '  return (',
    '    pathname.indexOf("/__") === 0 ||',
    '    pathname.indexOf("/api/") === 0 ||',
    '    pathname.indexOf("/_aistudio") === 0 ||',
    '    pathname.indexOf("/offline-sw.js") === 0',
    '  );',
    '}',
    '',
    'function isCacheableAsset(url) {',
    '  var isSameOrigin = url.origin === self.location.origin;',
    '  if (isSameOrigin) {',
    '    return (',
    '      url.pathname.indexOf("/assets/") === 0 ||',
    '      url.pathname.indexOf("/src/assets/") === 0 ||',
    '      /\\.(?:js|css|png|jpg|jpeg|webp|svg|ico|woff|woff2|webmanifest)$/i.test(url.pathname)',
    '    );',
    '  }',
    '  return (',
    '    url.hostname === "fonts.googleapis.com" ||',
    '    url.hostname === "fonts.gstatic.com"',
    '  );',
    '}',
    '',
    'self.addEventListener("fetch", function(event) {',
    '  var req = event.request;',
    '  if (!req || req.method !== "GET") return;',
    '  var url;',
    '  try {',
    '    url = new URL(req.url);',
    '  } catch (e) {',
    '    return;',
    '  }',
    '  if (url.protocol !== "http:" && url.protocol !== "https:") return;',
    '  if (url.origin === self.location.origin && isExcludedPath(url.pathname)) return;',
    '',
    '  var accept = req.headers.get("accept") || "";',
    '  var isNavigate = req.mode === "navigate" || (url.origin === self.location.origin && accept.indexOf("text/html") !== -1);',
    '',
    '  if (isNavigate) {',
    '    event.respondWith(',
    '      fetch(req).then(function(res) {',
    '        if (res && res.ok && res.type === "basic") {',
    '          var copy = res.clone();',
    '          caches.open(CACHE_NAME).then(function(cache) {',
    '            cache.put("/index.html", copy).catch(function() {});',
    '          }).catch(function() {});',
    '        }',
    '        return res;',
    '      }).catch(function() {',
    '        return caches.match("/index.html").then(function(cached) {',
    '          return cached || caches.match("/") || Response.error();',
    '        });',
    '      })',
    '    );',
    '    return;',
    '  }',
    '',
    '  if (!isCacheableAsset(url)) return;',
    '',
    '  event.respondWith(',
    '    caches.match(req).then(function(cached) {',
    '      if (cached) return cached;',
    '      return fetch(req).then(function(res) {',
    '        if (res && (res.ok || res.type === "opaque")) {',
    '          var copy = res.clone();',
    '          caches.open(RUNTIME_CACHE).then(function(cache) {',
    '            cache.put(req, copy).catch(function() {});',
    '          }).catch(function() {});',
    '        }',
    '        return res;',
    '      }).catch(function() {',
    '        return cached || Response.error();',
    '      });',
    '    })',
    '  );',
    '});',
  ].join('\n');
}

function crazylogPwaPlugin(): Plugin {
  let buildId = 'dev';
  return {
    name: 'crazylog-pwa-manifest-and-sw',
    apply: 'build',
    buildStart() {
      buildId = crypto.randomBytes(4).toString('hex');
    },
    transformIndexHtml(html) {
      const metaTag = `    <meta name="crazylog-sw" content="/offline-sw.js?v=${buildId}" />\n    <link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials" />`;
      return html.replace('</head>', `${metaTag}\n  </head>`);
    },
    closeBundle(error?: Error): void {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      // Emit manifest.webmanifest cleanly
      fs.writeFileSync(path.join(distDir, 'manifest.webmanifest'), MANIFEST_JSON, 'utf8');

      // Collect built JS & CSS bundle URLs
      const assetUrls: string[] = [];
      const assetsDir = path.join(distDir, 'assets');
      if (fs.existsSync(assetsDir)) {
        for (const name of fs.readdirSync(assetsDir)) {
          if (/\.(?:js|css)$/i.test(name)) {
            assetUrls.push('/assets/' + name);
          }
        }
      }

      const precacheUrls = [
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/pwa-192x192.png',
        '/pwa-512x512.png',
        '/pwa-maskable-512x512.png',
        '/apple-touch-icon.png',
        '/icon.svg',
        ...assetUrls,
        ...ACTIVE_AVATAR_URLS.filter((u) => fs.existsSync(path.join(distDir, u.slice(1)))),
      ];

      fs.writeFileSync(
        path.join(distDir, 'offline-sw.js'),
        createOfflineSW(buildId, precacheUrls),
        'utf8'
      );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      crazylogPwaPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: ['chrome68', 'es2018'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
