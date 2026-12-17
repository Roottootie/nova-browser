import * as esbuild from 'esbuild';
import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const G = ROOT + '/public/games';
const plugin = { name: 'three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: G + '/lib/three/three.module.min.js' }));
  b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: G + '/lib/three/addons/' + a.path.slice('three/addons/'.length) }));
} };
const r = await esbuild.build({ entryPoints: [G + '/bg/main.js'], bundle: true, format: 'iife', minify: true, write: false, plugins: [plugin], target: 'es2020', legalComments: 'none' });
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const mime = { '.png': 'image/png', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.json': 'application/json', '.bin': 'application/octet-stream' };
const assets = {};
for (const dir of ['assets/bg/map', 'assets/bg/fx', 'assets/bg/space', 'assets/bg/props']) for (const f of fs.readdirSync(G + '/' + dir)) {
  const p = dir + '/' + f; assets[p] = 'data:' + mime[path.extname(f)] + ';base64,' + fs.readFileSync(G + '/' + p).toString('base64');
}
let html = fs.readFileSync(G + '/neon-battlegrounds.html', 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '');
const sbUmd = fs.readFileSync(ROOT + '/node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'utf8').replace(/<\/script/gi, '<\\/script');
html = html.replace('<script type="module" src="bg/main.js"></script>', () => '<!-- three.js (MIT) and game code bundled below; credits are in the game menu -->\n<script>' + sbUmd + '</script>\n<script>window.__BG_ASSETS=' + JSON.stringify(assets) + ';</script>\n<script>' + js + '</script>');
fs.mkdirSync(ROOT + '/standalone/out', { recursive: true });
fs.writeFileSync(ROOT + '/standalone/out/Neon Battlegrounds.html', html);
console.log('js', (js.length / 1e6).toFixed(2), 'MB · html', (html.length / 1e6).toFixed(2), 'MB');
