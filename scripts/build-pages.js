// Builds pages/ : the iPhone (and any browser) Home Screen web app, served by GitHub Pages.
// Same page as the desktop app (offline fonts and 3D library), plus a manifest, icons and a
// service worker so it opens full screen and works offline. It runs in app mode: the ask-Claude
// features are hidden and the Tuner tab is shown.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), web = path.join(root, 'web'), out = path.join(root, 'pages');
const version = require(path.join(root, 'package.json')).version;
execSync('node ' + JSON.stringify(path.join(__dirname, 'build-web.js')), { stdio: 'inherit' });
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(web, out, { recursive: true });
fs.cpSync(path.join(root, 'build', 'web-icons'), path.join(out, 'icons'), { recursive: true });

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const vp = '<meta name="viewport" content="width=device-width,initial-scale=1">';
if (!html.includes(vp)) throw new Error('build-pages: viewport tag not found');
html = html.replace(vp, `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Seastrum">
<meta name="theme-color" content="#0d3b44">
<script>window.seastrum={desktop:true,web:true,version:()=>Promise.resolve(${JSON.stringify(version)})};
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>`);
fs.writeFileSync(path.join(out, 'index.html'), html);

fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Seastrum', short_name: 'Seastrum', description: 'Learn ukulele by the sea.',
  start_url: './', scope: './', display: 'standalone', orientation: 'any',
  background_color: '#0d3b44', theme_color: '#0d3b44',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2));

// every file, so the app works with no connection after the first visit
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(path.relative(out, p).split(path.sep).join('/')); } })(out);
const list = ['./', ...files.filter(f => f !== 'sw.js')];
fs.writeFileSync(path.join(out, 'sw.js'), `// Seastrum offline cache, version ${version}
const CACHE='seastrum-${version}';
const FILES=${JSON.stringify(list)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 // the page itself: network first so updates show up, cache when offline; everything else: cache first
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put('./',c));return res;}).catch(()=>caches.match('./')));return;}
 e.respondWith(caches.match(r).then(m=>m||fetch(r)));});
`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('pages/ built,', list.length, 'files cached offline, version', version);
