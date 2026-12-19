// Builds web/ (what the desktop app shows) from site/ (the same files as the website):
// the 3D library and the fonts come from vendor/ instead of the internet, so the app works offline.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = path.join(root, 'site'), out = path.join(root, 'web');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true });
let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const swap = (re, to, what) => { if (!re.test(html)) throw new Error('build-web: could not find ' + what); html = html.replace(re, to); };
swap(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?/, '', 'font preconnect');
swap(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, '<link href="vendor/fonts/fonts.css" rel="stylesheet">', 'Google Fonts link');
swap(/<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js"><\/script>/, '<script src="vendor/three.min.js"></script>', 'three.js script');
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('web/ built from site/');
