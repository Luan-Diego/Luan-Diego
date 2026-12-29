// Pac-Man que come os dias com commit em ordem de data (temas claro e escuro).
import fs from 'node:fs';

const username = process.env.USERNAME_GH;
const token = process.env.GITHUB_TOKEN;
if (!username || !token) throw new Error('Faltam USERNAME_GH ou GITHUB_TOKEN');

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: 'query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}',
    variables: { u: username },
  }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(`GitHub API: ${JSON.stringify(json.errors ?? json)}`);
const weeks = json.data.user.contributionsCollection.contributionCalendar.weeks;

const STEP = 22;
const LEFT = 33;
const TOP = 52;
const WIDTH = LEFT * 2 + (weeks.length - 1) * STEP;
const HEIGHT = TOP + 8 * STEP;
const X = (week) => LEFT + week * STEP;
const Y = (day) => TOP + day * STEP;
const ABOVE = TOP - STEP;
const BELOW = TOP + 7 * STEP;

// dias com commit, já em ordem cronológica
const dots = weeks.flatMap((w, week) =>
  w.contributionDays
    .map((d) => ({ week, day: new Date(`${d.date}T00:00:00Z`).getUTCDay(), count: d.contributionCount }))
    .filter((d) => d.count > 0),
);

// Caminho: vai direto quando não cruza bolinha ainda não comida;
// senão contorna pelos vãos, para nunca passar por cima de uma.
const points = [[X(dots[0]?.week ?? 0) - STEP, Y(dots[0]?.day ?? 0)]];
const eatenAt = [];
let length = 0;
const go = (x, y) => {
  const [px, py] = points.at(-1);
  if (x === px && y === py) return;
  length += Math.abs(x - px) + Math.abs(y - py);
  points.push([x, y]);
};

const between = (v, a, b) => v >= Math.min(a, b) && v <= Math.max(a, b);
const crosses = (corner, from, to, pending) =>
  pending.some((d) => {
    const x = X(d.week);
    const y = Y(d.day);
    return [[from, corner], [corner, to]].some(([a, b]) =>
      (a[0] === b[0] && x === a[0] && between(y, a[1], b[1])) ||
      (a[1] === b[1] && y === a[1] && between(x, a[0], b[0])));
  });

dots.forEach((dot, i) => {
  const from = points.at(-1);
  const to = [X(dot.week), Y(dot.day)];
  const pending = dots.slice(i + 1);
  const corner = [[to[0], from[1]], [from[0], to[1]]].find((c) => !crosses(c, from, to, pending));
  if (corner) {
    go(...corner);
  } else {
    const gap = from[0] + STEP / 2;
    go(from[0], BELOW);
    go(gap, BELOW);
    go(gap, ABOVE);
    go(to[0], ABOVE);
  }
  go(...to);
  eatenAt.push(length);
});
if (dots.length) go(points.at(-1)[0] + STEP, points.at(-1)[1]);

const PAUSE = 3; // segundos parado antes de recomeçar
const move = Math.min(90, Math.max(12, length / 130));
const total = move + PAUSE;
const end = (move / total).toFixed(5);
const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

const motion = (delay, rotate) =>
  `<animateMotion dur="${total.toFixed(2)}s" begin="${delay ? -(total - delay) : 0}s" repeatCount="indefinite" path="${path}" keyPoints="0;1;1" keyTimes="0;${end};1" calcMode="linear"${rotate ? ' rotate="auto"' : ''}/>`;

const ghost = (color, delay) =>
  `<g><path d="M-9 9V-1a9 9 0 0 1 18 0V9l-3-3-3 3-3-3-3 3-3-3z" fill="${color}"/><circle cx="-3.5" cy="-2" r="2.5" fill="#fff"/><circle cx="3.5" cy="-2" r="2.5" fill="#fff"/><circle cx="-3" cy="-2" r="1.2" fill="#1f2a8a"/><circle cx="4" cy="-2" r="1.2" fill="#1f2a8a"/>${motion(delay)}</g>`;

const OPEN = 'M0 0L8.7 -5A10 10 0 1 0 8.7 5Z';
const CLOSED = 'M0 0L10 -0.3A10 10 0 1 0 10 0.3Z';

let month = -1;
const months = weeks
  .map((w, week) => {
    const m = new Date(`${w.contributionDays[0].date}T00:00:00Z`).getUTCMonth();
    if (m === month || week > weeks.length - 3) return '';
    const first = month === -1;
    month = m;
    if (first && new Date(`${w.contributionDays[0].date}T00:00:00Z`).getUTCDate() > 14) return '';
    return `<text x="${X(week) - 5}" y="14">${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m]}</text>`;
  })
  .join('');

const render = ({ dot, text }) => {
  const circles = dots
    .map((d, i) => {
      const t = ((eatenAt[i] / length) * (move / total)).toFixed(5);
      return `<circle cx="${X(d.week)}" cy="${Y(d.day)}" r="5" fill="${dot}"><animate attributeName="opacity" dur="${total.toFixed(2)}s" repeatCount="indefinite" calcMode="discrete" values="1;0" keyTimes="0;${t}"/></circle>`;
    })
    .join('');
  const actors = dots.length
    ? ghost('#ff3b30', 0.9) + ghost('#ff8ad8', 1.4) + ghost('#22c7e8', 1.9) +
      `<g><path d="${OPEN}" fill="${dot}" stroke="#1f2328" stroke-width="0.6"><animate attributeName="d" dur="0.3s" repeatCount="indefinite" values="${OPEN};${CLOSED};${OPEN}"/></path>${motion(0, true)}</g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"><g fill="${text}" font-family="sans-serif" font-size="11">${months}</g>${circles}${actors}</svg>`;
};

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/pacman-light.svg', render({ dot: '#f2b200', text: '#57606a' }));
fs.writeFileSync('dist/pacman-dark.svg', render({ dot: '#ffd500', text: '#8b949e' }));
console.log(`Pac-Man gerado: ${dots.length} dias com commit, ciclo de ${total.toFixed(0)}s`);
