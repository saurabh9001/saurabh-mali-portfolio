const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Light and dark */
$("theme").onclick = () => {
  const root = document.documentElement;
  const now = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.theme = now === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
};

/* Flippio. Same rules as the iPhone app's easy level: six pairs,
   two points a pair, and each power-up works once. */
const KINDS = [
  ["bolt", "#e5405f", "M13.5 1 4 14h6.5L9 23l10-13.500h-6.800z"],
  ["leaf", "#1f86dd", "M21 3C10 3 4 7.500 4 14c0 1.500.4 2.900 1 4l-2 3 1.700 1L7 19.300c1 .4 2.200.7 3.500.7C18 20 21 13 21 3zM8 16c2-4 5-6.500 9-8.500-3 3-5.500 5.500-7.500 9z"],
  ["moon", "#129a63", "M20.500 14.500A9 9 0 0 1 9.500 3.500a9 9 0 1 0 11 11z"],
  ["flame", "#dd6010", "M12.500 1c.7 4.500 6.500 6.500 6.500 13a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500.2 2 .8 3 2 3.500C9.500 7 10.500 3.500 12.500 1z"],
  ["heart", "#8b45e6", "M12 21C5 16 2 12.500 2 8.500A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10 2.500c0 4-3 7.500-10 12.500z"],
  ["star", "#d63a86", "m12 1.500 3.200 6.800 7.300.9-5.400 5.100 1.400 7.300L12 18l-6.500 3.600 1.400-7.300L1.500 9.200l7.300-.9z"],
];
const SPARK = "M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11z";
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const shuffled = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let deck, first, busy, score, moves, pairs, round = 0;

function draw(card) {
  const { el, kind, up, done } = card;
  el.className = "card" + (up ? " up" : "") + (done ? " done" : "");
  el.setAttribute("aria-label", `Card ${[...$("board").children].indexOf(el) + 1}, ${up ? kind[0] + (done ? ", matched" : "") : "face down"}`);
}
function show() {
  $("score").textContent = score; $("moves").textContent = moves; $("pairs").textContent = pairs + "/6";
  document.querySelectorAll(".powers button").forEach(b => b.disabled = b.used || pairs === 6);
}
function later(ms, fn) { const r = round; setTimeout(() => { if (r === round) fn(); }, ms); }
function newGame() {
  round++; first = null; busy = false; score = moves = pairs = 0;
  document.querySelectorAll(".powers button").forEach(b => b.used = false);
  document.querySelectorAll(".bit").forEach(b => b.remove());
  $("win").hidden = true; $("board").replaceChildren();
  deck = shuffled([...KINDS, ...KINDS]).map(kind => {
    const el = document.createElement("button");
    el.style.setProperty("--c", kind[1]);
    el.innerHTML = `<span><i class="back">${icon(SPARK)}</i><i class="face">${icon(kind[2])}</i></span>`;
    const card = { el, kind, up: false, done: false };
    el.onclick = () => tap(card);
    $("board").append(el);
    return card;
  });
  deck.forEach(draw); show();
}
function tap(card) {
  if (busy || card.up || card.done) return;
  card.up = true; draw(card); $("say").textContent = card.kind[0];
  if (!first) { first = card; return; }
  const a = first; first = null; moves++;
  if (a.kind === card.kind) {
    a.done = card.done = true; score += 2; pairs++; draw(a); draw(card);
    $("say").textContent = `Pair found: ${card.kind[0]}`;
    if (pairs === 6) later(700, won);
  } else {
    busy = true;
    later(750, () => { a.up = card.up = false; draw(a); draw(card); busy = false; });
  }
  show();
}
function won() {
  $("result").textContent = `All six pairs in ${moves} moves.`;
  $("win").hidden = false; $("again2").focus({ preventScroll: true });
  if (!calm) for (let i = 0; i < 40; i++) {
    const b = document.createElement("div"); b.className = "bit";
    b.style.cssText = `left:${Math.random() * 100}%;background:${i % 7 ? KINDS[i % 6][1] : "#facc1f"};--x:${Math.random() * 120 - 60}px;--r:${Math.random() * 900}deg;animation-delay:${Math.random() * .6}s`;
    $("game").append(b);
  }
}
function flash(cards, ms) {
  busy = true; cards.forEach(c => { c.up = true; draw(c); });
  later(ms, () => { cards.forEach(c => { c.up = c.done; draw(c); }); busy = false; });
}
document.querySelectorAll(".powers button").forEach(b => b.onclick = () => {
  if (busy || first || pairs === 6) return;
  const left = deck.filter(c => !c.done);
  b.used = true;
  if (b.dataset.p === "reveal") flash(left, 2000);
  if (b.dataset.p === "peek") flash(shuffled(left).slice(0, 2), 1200);
  if (b.dataset.p === "shuffle") {
    const kinds = shuffled(left.map(c => c.kind));
    left.forEach((c, i) => {
      c.kind = kinds[i]; c.el.style.setProperty("--c", c.kind[1]);
      c.el.querySelector(".face").innerHTML = icon(c.kind[2]); draw(c);
      if (!calm) c.el.animate([{ transform: "scale(1)" }, { transform: "scale(.7)" }, { transform: "scale(1)" }], { duration: 350, delay: i * 20 });
    });
    $("say").textContent = "Cards shuffled";
  }
  show();
});
$("again").onclick = $("again2").onclick = newGame;
newGame();

/* Sweet Slider. Names, prices and colours come from the app. */
const DONUTS = [
  ["strawberry", "Strawberry Glaze", 89, "#efc4ca"], ["blueberry", "Blueberry Dream", 99, "#c9c1e4"],
  ["chocolate", "Double Chocolate", 119, "#c9b8ab"], ["coconut", "Coconut Bliss", 95, "#ecd2ac"],
  ["caramel", "Salted Caramel", 109, "#ead09a"], ["green-apple", "Green Apple Twist", 99, "#b9dcc0"],
];
const imgs = DONUTS.map(([file, name]) => {
  const im = new Image(); im.src = `assets/donut-${file}.webp`; im.alt = name; im.draggable = false;
  $("stage").append(im); return im;
});
let at = 0;
function donut(step) {
  const old = at; at = (at + step + DONUTS.length) % DONUTS.length;
  imgs.forEach((im, i) => {
    if (i === at && step) { im.style.transition = "none"; im.className = step > 0 ? "" : "prev"; im.offsetWidth; im.style.transition = ""; }
    im.className = i === at ? "on" : i === old ? (step > 0 ? "prev" : "") : im.className;
    im.setAttribute("aria-hidden", i !== at);
  });
  $("dname").textContent = DONUTS[at][1]; $("dprice").textContent = "₹" + DONUTS[at][2];
  $("donut").style.setProperty("--bg", DONUTS[at][3]);
}
donut(0);
$("dprev").onclick = () => donut(-1); $("dnext").onclick = () => donut(1);
let from = null;
$("stage").onpointerdown = e => { from = e.clientX; try { $("stage").setPointerCapture(e.pointerId); } catch (x) {} };
$("stage").onpointerup = e => { if (from !== null && Math.abs(e.clientX - from) > 30) donut(e.clientX < from ? 1 : -1); from = null; };
$("stage").onpointercancel = () => from = null;

/* CircleLoader. The same four steps as the Swift package. */
const PAIRS = [["blue", "purple", "#0a84ff", "#af52de"], ["orange", "pink", "#ff9500", "#ff2d55"], ["green", "yellow", "#34c759", "#ffcc00"], ["red", "orange", "#ff3b30", "#ff9500"]];
let colour = 0, playing = !calm, clock = 0, last = 0;
PAIRS.forEach((p, i) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", `${p[0]} and ${p[1]}`);
  b.innerHTML = `<i style="background:${p[2]}"></i><i style="background:${p[3]}"></i>`;
  b.onclick = () => { colour = i; loader(); }; $("sw").append(b);
});
function loader() {
  const size = +$("size").value, width = +$("width").value, p = PAIRS[colour];
  $("ring").setAttribute("width", size); $("ring").setAttribute("height", size);
  $("track").setAttribute("stroke-width", 20 * 200 / size); $("arc").setAttribute("stroke-width", width * 200 / size);
  $("c1").setAttribute("stop-color", p[2]); $("c2").setAttribute("stop-color", p[3]);
  [...$("sw").children].forEach((b, i) => b.setAttribute("aria-pressed", i === colour));
  $("code").innerHTML = `CircleLoader(\n    size: <b>${size}</b>,\n    lineWidth: <b>${width}</b>,\n    colors: [<b>.${p[0]}</b>, <b>.${p[1]}</b>],\n    speed: <b>${+$("speed").value}</b>\n)`;
}
["size", "width", "speed"].forEach(id => $(id).oninput = loader);
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const inOut = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2, out = x => 1 - (1 - x) ** 2;
function pose(t) { /* t runs 0 to 3, one unit is one "speed" */
  const end = t < 2 ? .325 + .6 * out(span(t, 1.25, 2)) : .925 - .6 * out(span(t, 2, 3));
  const turn = 62.5 - 120 * out(span(t, 0, 1)) + 840 * inOut(span(t, 1, 3));
  $("arc").setAttribute("stroke-dasharray", `${end - .17} 2`);
  $("arc").setAttribute("stroke-dashoffset", -.17);
  $("arc").setAttribute("transform", `rotate(${turn} 100 100)`);
}
let seen = false;
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && playing) requestAnimationFrame(tick); }).observe($("ring"));
function tick(now) {
  if (!playing || !seen) { last = 0; return; }
  if (last) clock = (clock + Math.min(now - last, 50) / 1000 / +$("speed").value) % 3;
  last = now; pose(clock); requestAnimationFrame(tick);
}
$("pp").onclick = () => { playing = !playing; $("pp").textContent = playing ? "Pause" : "Play"; if (playing) { last = 0; requestAnimationFrame(tick); } };
$("pp").textContent = playing ? "Pause" : "Play";
loader(); pose(0);
