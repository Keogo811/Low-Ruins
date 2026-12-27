// Assemble tout le jeu dans un seul fichier HTML, jouable hors ligne par double-clic.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const r = await build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', loader: { '.ogg': 'binary', '.webp': 'binary', '.bin': 'binary', '.glb': 'binary' }, legalComments: 'inline' });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const page = await readFile('src/page.html', 'utf8');
if (!page.includes('/*JEU*/')) throw new Error('Repère /*JEU*/ absent de src/page.html');
await mkdir('dist', { recursive: true });
const police = (await readFile('polices/im-fell-double-pica.woff2')).toString('base64');
await writeFile('dist/jeu.html', page.replace('/*POLICE*/', police).replace('/*JEU*/', () => js));
console.log(`dist/jeu.html : ${Math.round((js.length + page.length) / 1024)} Ko`);
