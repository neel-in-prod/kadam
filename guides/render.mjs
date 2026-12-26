// Draw every frame of the figure in Chrome: node guides/render.mjs [pose ...]
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = fileURLToPath(new URL(".", import.meta.url));
const browser = await chromium.launch({ channel: "chrome" });
const pages = await Promise.all(
  Array.from({ length: 6 }, async () => {
    const page = await browser.newPage({ viewport: { width: 720, height: 720 } });
    await page.goto(new URL("stage.html", import.meta.url).href);
    return page;
  }),
);
const poses = JSON.parse(await pages[0].evaluate("JSON.stringify(POSES)"));
const chosen = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(poses);

// The big number build.py lays over each count.
mkdirSync(`${here}out/frames/count`, { recursive: true });
const digits = await browser.newPage({ viewport: { width: 720, height: 720 } });
for (let n = 1; n <= 10; n++) {
  await digits.setContent(`<body style="margin:0;background:transparent"><p style="margin:0;position:absolute;left:40px;top:24px;font:700 128px/1 'Noto Sans',Arial,sans-serif;color:#14532D">${n}</p>`);
  await digits.screenshot({ path: `${here}out/frames/count/${n}.png`, omitBackground: true });
}

const jobs = [];
for (const id of chosen) {
  mkdirSync(`${here}out/frames/${id}`, { recursive: true });
  const { lines, loop } = poses[id];
  let current = lines[0][1];
  const moves = new Map();
  const stills = new Set([current]);
  const add = (from, to, seconds) => {
    const frames = Math.round(seconds * 30);
    if (from !== to) moves.set(`${from}_${to}_${frames}`, [from, to, frames]);
    stills.add(to);
  };
  for (const [, move] of lines.slice(1)) {
    for (const step of typeof move === "string" ? [move] : (move ?? [])) {
      const [to, seconds] = Array.isArray(step) ? step : [step, 2.4];
      add(current, to, seconds);
      current = to;
    }
  }
  for (let i = 1; i < loop.length; i++) add(loop[i - 1], loop[i], 2.4);

  for (const [name, [from, to, frames]] of moves)
    for (let i = 0; i < frames; i++) jobs.push([id, from, to, (i + 1) / frames, 0, `${name}_${i}`]);
  // Half a breath; build.py plays it back and forth.
  for (const key of stills)
    for (let i = 0; i <= 45; i++) jobs.push([id, key, key, 0, (1 - Math.cos((i / 45) * Math.PI)) / 2, `idle_${key}_${i}`]);
}

const total = jobs.length;
await Promise.all(
  pages.map(async (page) => {
    for (let job; (job = jobs.shift()); ) {
      const path = `${here}out/frames/${job[0]}/${job[5]}.png`;
      if (existsSync(path)) continue;
      await page.evaluate((j) => show(j[0], j[1], j[2], j[3], j[4]), job);
      await page.screenshot({ path });
    }
  }),
);
await browser.close();
console.log(`${total} frames. After changing fig.js or poses.js, delete out/frames first.`);
