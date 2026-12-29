// Poeira dourada e fogos de fim de ano
const c = document.querySelector("canvas");
const x = c.getContext("2d");
const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
let fogos = [];
const poeira = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, f: Math.random() * 6 }));

function ajustar() { c.width = innerWidth; c.height = innerHeight; }
addEventListener("resize", ajustar);
ajustar();

export function estourar(px = Math.random() * c.width, py = Math.random() * c.height * 0.4) {
  if (parado) return;
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, v = 1 + Math.random() * 2.4;
    fogos.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 });
  }
}

function quadro(t) {
  x.clearRect(0, 0, c.width, c.height);
  for (const p of poeira) {
    x.fillStyle = `rgba(246,227,161,${0.25 + 0.35 * Math.abs(Math.sin(t / 900 + p.f))})`;
    x.beginPath(); x.arc(p.x * c.width, p.y * c.height, p.r, 0, 7); x.fill();
  }
  fogos = fogos.filter((f) => (f.vida -= 0.012) > 0);
  for (const f of fogos) {
    f.x += f.vx; f.y += f.vy; f.vy += 0.025; f.vx *= 0.99;
    x.fillStyle = `rgba(232,192,80,${f.vida})`;
    x.fillRect(f.x, f.y, 2.4, 2.4);
  }
  if (!parado) requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
setTimeout(estourar, 500);
setInterval(() => document.hidden || estourar(), 4500);
