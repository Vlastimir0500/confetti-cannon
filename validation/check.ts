import Confetti from "../src/Confetti";
import Environment from "../src/Environment";
import * as C from "../src/createConfetti";
import { easeInOutQuad } from "../src/easing";
let bad = 0;
const near = (name: string, got: number, want: number) => {
  const ok = Math.abs(got - want) < 1e-6; if (!ok) bad++;
  console.log(ok ? "ok  " : "FAIL", name, "got", got, "want", want);
};
const range = (name: string, f: () => number, lo: number, hi: number) => {
  let a = Infinity, b = -Infinity, out = 0; const n = 100000;
  for (let i = 0; i < n; i++) { const v = f(); a = Math.min(a, v); b = Math.max(b, v); if (v < lo || v > hi) out++; }
  if (out) bad++;
  console.log(out ? "FAIL" : "ok  ", name, `outside ${out}/${n}, observed ${a.toFixed(3)}..${b.toFixed(3)}, configured ${lo}..${hi}`);
};
const only = process.argv[2];
const v3 = (x: number, y: number, z: number) => ({ x, y, z });
if (only === "axes") {
  const l = C.getUpdatableValueVector2({ type: "linear-random", minValue: 0, maxValue: 0, minAddValue: { x: 1, y: 5 }, maxAddValue: { x: 1, y: 5 } } as any);
  l.update(1); near("linear-random Vector2 x", l.x, 1); near("linear-random Vector2 y", l.y, 5);
  const osc = { type: "oscillating", value: 0, start: 0, final: 10, direction: 1, easingFunction: easeInOutQuad };
  const o2 = C.getUpdatableValueVector2({ ...osc, duration: { x: 1, y: 2 } } as any);
  o2.update(1); near("oscillating Vector2 x", o2.x, 10); near("oscillating Vector2 y", o2.y, 5);
  const o3 = C.getUpdatableValueVector3({ ...osc, duration: v3(1, 2, 4) } as any);
  o3.update(1); near("oscillating Vector3 x", o3.x, 10); near("oscillating Vector3 y", o3.y, 5); near("oscillating Vector3 z", o3.z, 1.25);
}
if (only === "range") {
  range("opacity 0.5..1", () => C.getUpdatableValueNumber({ type: "static-random", minValue: 0.5, maxValue: 1 }).value, 0.5, 1);
  range("velocity -5..5", () => C.getUpdatableValueVector2({ type: "static-random", minValue: -5, maxValue: 5 }).y, -5, 5);
  near("equal bounds", C.getUpdatableValueNumber({ type: "static-random", minValue: 3, maxValue: 3 }).value, 3);
  const seen = new Set<string>();
  const data = { sprites: ["a", "b", "c"].map((src) => ({ src, colorize: true })), colors: ["r", "g"], spriteWidth: 1, spriteHeight: 1 } as any;
  for (let i = 0; i < 5000; i++) { const c = C.default("x", { position: { type: "static", value: 0 }, size: { type: "static", value: 1 } }, data); seen.add(`${c.spriteX},${c.spriteY}`); }
  near("sprite and color combinations", seen.size, 6);
}
if (only === "osc") {
  const mk = (value: number, start: number, final: number, direction: 1 | -1) => C.getUpdatableValueNumber({ type: "oscillating", value, start, final, duration: 1, direction, easingFunction: easeInOutQuad } as any);
  const step = (...a: [number, number, number, 1 | -1]) => { const v = mk(...a); v.update(0.001); return Math.round(v.value * 100) / 100; };
  near("start 5..10 at 5", step(5, 5, 10, 1), 5); near("start 5..10 at 10", step(10, 5, 10, -1), 10);
  near("start 5..10 at 7.5 (middle)", Math.round(step(7.5, 5, 10, 1) * 10) / 10, 7.5);
  near("start -10..10 at 0 (middle)", Math.round(step(0, -10, 10, 1) * 10) / 10, 0);
  near("start 10..5 at 10", step(10, 10, 5, 1), 10); near("start 0..10 at 0", step(0, 0, 10, 1), 0); near("start 0..10 at 10", step(10, 0, 10, -1), 10);
}
if (only === "dpr") {
  const make = (x: number, y: number, vx: number, vy: number) => new Confetti({ id: "a", spriteX: 0, spriteY: 0, spriteWidth: 1, spriteHeight: 1,
    ...Object.fromEntries(["position", "velocity", "size", "dragCoefficient", "airResistanceArea"].map((k) => [k, C.getUpdatableValueVector2({ type: "static", value: k === "position" ? { x, y } : k === "velocity" ? { x: vx, y: vy } : k === "size" ? 10 : 0 })])),
    rotation: C.getUpdatableValueVector3({ type: "static", value: 0 }), opacity: C.getUpdatableValueNumber({ type: "static", value: 1 }) } as any);
  for (const dpr of [0.5, 1, 2]) {
    (global as any).devicePixelRatio = dpr;
    const canvas = { width: 1000 * dpr, height: 800 * dpr } as any; const env = new Environment();
    near(`dpr ${dpr} inside, bottom`, +make(500, 700, 0, 5).shouldDestroy(canvas, env), 0); near(`dpr ${dpr} inside, right`, +make(900, 100, 5, 0).shouldDestroy(canvas, env), 0);
    near(`dpr ${dpr} below`, +make(500, 811, 0, 5).shouldDestroy(canvas, env), 1); near(`dpr ${dpr} right of`, +make(1011, 100, 5, 0).shouldDestroy(canvas, env), 1);
  }
}
console.log("RESULT", only, "failures", bad); process.exit(bad ? 1 : 0);
