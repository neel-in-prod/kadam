import type { Lang, Log } from "./types";
import { messages } from "@/messages";

// The size of a phone's status or story. WhatsApp covers the top and bottom with its own buttons, so those stay empty.
const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 90;

/** A picture of one finished activity, in the person's language. Drawn on the phone and never uploaded by Kadam. */
export async function storyPicture(log: Log, name: string, lang: Lang, icons: { activity: string; logo: string }): Promise<File> {
  const t = messages[lang];
  const root = getComputedStyle(document.documentElement);
  const css = (token: string) => root.getPropertyValue(token).trim();
  // Noto Sans Kannada has no bold Latin letters, so those always come from Noto Sans Devanagari.
  const family = `${css("--font-hi").split(",")[0]}, ${root.fontFamily}`;
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;

  const title = t.wellDone(name);
  const activity = log.note || t.activity[log.activity];
  const date = t.fullDate(log.date);
  const numbers: [value: string, word: string][] = [];
  if (log.steps) numbers.push([t.number(log.steps), t.stepsWord(log.steps)]);
  if (log.minutes) numbers.push([String(log.minutes), t.minutesWord(log.minutes)]);
  if (log.pace !== undefined) numbers.push([String(log.pace), t.paceWord]);

  // A canvas doesn't wait for fonts. Without internet the phone's own font is used.
  const letters = [title, activity, date, t.noStreak, "Kadam", location.host, ...numbers.flat()].join("");
  await Promise.all([400, 600, 700, 800].map((weight) => document.fonts.load(font(weight, 100), letters))).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext("2d")!;
  c.textAlign = "center";

  /** One centred line, made smaller if it is too wide. */
  function line(text: string, x: number, y: number, weight: number, size: number, token: string, width = WIDTH - 2 * MARGIN) {
    c.font = font(weight, size);
    const wide = c.measureText(text).width;
    if (wide > width) c.font = font(weight, Math.floor((size * width) / wide));
    c.fillStyle = css(token);
    c.fillText(text, x, y);
  }

  function icon(path: string, x: number, y: number, size: number) {
    c.save();
    c.translate(x, y);
    c.scale(size / 960, size / 960);
    c.translate(0, 960); // the icons are drawn upwards from the bottom
    c.fillStyle = css("--main");
    c.fill(new Path2D(path));
    c.restore();
  }

  function card(x: number, y: number, width: number, height: number, [value, word]: [string, string], size: number) {
    c.fillStyle = css("--card");
    c.beginPath();
    c.roundRect(x, y, width, height, 56);
    c.fill();
    line(value, x + width / 2, y + height * (word ? 0.56 : 0.7), 800, size, "--main", width - 60);
    line(word, x + width / 2, y + height * 0.83, 600, 54, "--ink", width - 60);
  }

  c.fillStyle = css("--bg");
  c.fillRect(0, 0, WIDTH, HEIGHT);
  line(title, WIDTH / 2, 340, 700, 92, "--ink");
  icon(icons.activity, (WIDTH - 300) / 2, 410, 300);
  line(activity, WIDTH / 2, 810, 700, 72, "--main");
  line(date, WIDTH / 2, 885, 400, 46, "--rest");

  const [first = [t.done, ""] as [string, string], ...others] = numbers;
  card(MARGIN, 945, WIDTH - 2 * MARGIN, 340, first, 200);
  const gap = 30;
  const width = (WIDTH - 2 * MARGIN - gap * (others.length - 1)) / others.length;
  others.forEach((n, i) => card(MARGIN + i * (width + gap), 1315, width, 230, n, 110));

  const footer = others.length ? 1640 : 1420;
  c.font = font(700, 60);
  const brand = 64 + 16 + c.measureText("Kadam").width;
  icon(icons.logo, (WIDTH - brand) / 2, footer - 54, 64);
  line("Kadam", (WIDTH + 80) / 2, footer, 700, 60, "--main");
  line(t.noStreak, WIDTH / 2, footer + 70, 600, 46, "--ink");
  line(location.host, WIDTH / 2, footer + 130, 400, 38, "--rest");

  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("No picture"))), "image/png"));
  return new File([blob], "kadam.png", { type: "image/png" });
}
