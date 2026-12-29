// Gera o Pac-Man das contribuições com os commits em bolinhas amarelas.
import fs from 'node:fs';
import { ArcadeRenderer } from 'pacman-contribution-graph';

const username = process.env.USERNAME_GH;
const accessToken = process.env.GITHUB_TOKEN;
if (!username || !accessToken) throw new Error('Faltam USERNAME_GH ou GITHUB_TOKEN');

const YELLOW = '#ffd500';
const BLACK = '#000000';
const GREENS = /#(0e4429|006d32|26a641|39d353)/gi;

let svg = '';
await new ArcadeRenderer({
  game: 'pacman',
  platform: 'github',
  username,
  gameTheme: 'github-dark',
  githubSettings: { accessToken },
  svgCallback: (result) => { svg = result; },
}).start();

let dots = 0;
svg = svg
  .replace(
    /<rect id="(c-\d+-\d+)" x="(\d+)" y="(\d+)" width="20" height="20" rx="5" fill="([^"]+)">([\s\S]*?)<\/rect>/g,
    (_, id, x, y, fill, animation) => {
      dots++;
      const paint = (text) => text.replace(GREENS, YELLOW).replace(/#161b22/gi, BLACK);
      return `<circle id="${id}" cx="${Number(x) + 10}" cy="${Number(y) + 10}" r="5" fill="${paint(fill)}">${paint(animation)}</circle>`;
    },
  )
  .replace(/#0d1117/gi, BLACK);

if (!dots) throw new Error('Nenhuma célula convertida: o formato do SVG mudou');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/pacman.svg', svg);
console.log(`dist/pacman.svg gerado (${dots} células)`);
