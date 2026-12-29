// Gera o Pac-Man das contribuições (temas claro e escuro, fundo transparente).
import fs from 'node:fs';
import { ArcadeRenderer } from 'pacman-contribution-graph';

const username = process.env.USERNAME_GH;
const accessToken = process.env.GITHUB_TOKEN;
if (!username || !accessToken) throw new Error('Faltam USERNAME_GH ou GITHUB_TOKEN');

// dot: cor das bolinhas; empty: cor que o tema usa em dias sem commit
const THEMES = [
  { file: 'pacman-light.svg', gameTheme: 'github', dot: '#f2b200', empty: /#ebedf0/gi, greens: /#(9be9a8|40c463|30a14e|216e39)/gi },
  { file: 'pacman-dark.svg', gameTheme: 'github-dark', dot: '#ffd500', empty: /#161b22/gi, greens: /#(0e4429|006d32|26a641|39d353)/gi },
];

fs.mkdirSync('dist', { recursive: true });

for (const { file, gameTheme, dot, empty, greens } of THEMES) {
  let svg = '';
  await new ArcadeRenderer({
    game: 'pacman',
    platform: 'github',
    username,
    gameTheme,
    githubSettings: { accessToken },
    svgCallback: (result) => { svg = result; },
  }).start();

  let cells = 0;
  svg = svg
    .replace(
      /<rect id="(c-\d+-\d+)" x="(\d+)" y="(\d+)" width="20" height="20" rx="5" fill="([^"]+)">([\s\S]*?)<\/rect>/g,
      (_, id, x, y, fill, animation) => {
        cells++;
        const paint = (text) => text.replace(greens, dot).replace(empty, 'transparent');
        return `<circle id="${id}" cx="${Number(x) + 10}" cy="${Number(y) + 10}" r="5" fill="${paint(fill)}">${paint(animation)}</circle>`;
      },
    )
    // sem o retângulo de fundo, o perfil aparece por trás
    .replace(/<rect width="100%" height="100%" fill="#[0-9a-f]{6}"\s*\/>/i, '');

  if (!cells) throw new Error(`${file}: o formato do SVG mudou`);
  fs.writeFileSync(`dist/${file}`, svg);
  console.log(`dist/${file} gerado (${cells} células)`);
}
