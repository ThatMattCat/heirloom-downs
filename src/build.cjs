const fs = require('fs'),
  esbuild = require('esbuild'),
  path = require('path');
process.chdir(__dirname);
const read = (p) => fs.readFileSync(p, 'utf8');
const fonts = [
  ['cormorant-garamond', 600],
  ['cormorant-garamond', 700],
  ['dm-sans', 400],
  ['dm-sans', 500],
  ['dm-sans', 600],
  ['dm-sans', 700],
  ['dm-sans', 800],
];
const deps = '../node_modules/';
const fontcss = fonts
  .map(
    ([f, w]) =>
      '@font-face{font-family:"' +
      (f === 'dm-sans' ? 'DM' : 'CG') +
      '";font-weight:' +
      w +
      ';font-display:swap;src:url(data:font/woff2;base64,' +
      fs
        .readFileSync(deps + '@fontsource/' + f + '/files/' + f + '-latin-' + w + '-normal.woff2')
        .toString('base64') +
      ') format("woff2")}',
  )
  .join('\n');
const result = esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: ['main.js'],
  legalComments: 'inline',
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  minify: true,
  target: ['es2021'],
  define: { DEV: process.argv.includes('--test') ? 'true' : 'false' },
});
const notes = ['three', '@fontsource/dm-sans', '@fontsource/cormorant-garamond']
  .map((n) => n + '\n' + read(deps + n + '/LICENSE'))
  .concat('Lucide\n' + read('Lucide-LICENSE.txt'))
  .join('\n\n')
  .replaceAll('--', ' — ');
const html = read('template.html')
  .replace('/*FONTS*/', () => fontcss)
  .replace('/*CSS*/', () => read('style.css'))
  .replace('/*JS*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('/*NOTICES*/', () => notes);
fs.mkdirSync('../docs', { recursive: true });
const dst = process.argv.includes('--test') ? 'test.html' : '../docs/index.html';
fs.writeFileSync(dst, html);
console.log(dst, Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
