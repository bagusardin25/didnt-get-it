/** Draws a 16:9 chalkboard slide with the class QR code and downloads it as a PNG. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) lines.length = maxLines;
  return lines;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("QR image failed to load"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export async function downloadQrSlide({
  name,
  code,
  link,
  qrSvg,
}: {
  name: string;
  code: string;
  link: string;
  qrSvg: string;
}) {
  const W = 1600;
  const H = 900;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

  // Chalkboard background
  ctx.fillStyle = "#16211c";
  ctx.fillRect(0, 0, W, H);

  // Subtle right card panel
  ctx.fillStyle = "#213029";
  roundedRect(ctx, 1020, 96, 492, 708, 28);
  ctx.fill();
  ctx.strokeStyle = "#3b4d44";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand mark (three slanted strokes)
  ctx.save();
  ctx.translate(96, 98);
  ctx.fillStyle = "#213029";
  roundedRect(ctx, 0, 0, 48, 48, 12);
  ctx.fill();
  ctx.transform(1, 0, -0.14, 1, 0, 0);
  ctx.fillStyle = "rgba(238, 243, 239, 0.45)";
  roundedRect(ctx, 12, 11, 6, 26, 2);
  ctx.fill();
  ctx.fillStyle = "#ffe03d";
  roundedRect(ctx, 23, 11, 6, 26, 2);
  ctx.fill();
  roundedRect(ctx, 34, 11, 6, 26, 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#eef3ef";
  ctx.font = `700 32px ${font}`;
  ctx.fillText("Didn't Get It", 162, 134);

  // Class name
  ctx.fillStyle = "#eef3ef";
  ctx.font = `800 80px ${font}`;
  const titleLines = wrapText(ctx, name, 840, 2);
  titleLines.forEach((line, i) => ctx.fillText(line, 96, 285 + i * 94));

  // Tagline with yellow highlight behind "Tap once."
  const tagY = 285 + titleLines.length * 94 + 54;
  ctx.font = `700 44px ${font}`;
  const prefix = "Lost in class? ";
  const highlight = "Tap once.";
  const prefixW = ctx.measureText(prefix).width;
  const highlightW = ctx.measureText(highlight).width;

  ctx.fillStyle = "#ffe03d";
  roundedRect(ctx, 96 + prefixW - 10, tagY - 38, highlightW + 20, 52, 8);
  ctx.fill();

  ctx.fillStyle = "#eef3ef";
  ctx.fillText(prefix, 96, tagY);
  ctx.fillStyle = "#16211c";
  ctx.fillText(highlight, 96 + prefixW, tagY);

  // Subline
  ctx.fillStyle = "#a9b8b0";
  ctx.font = `500 34px ${font}`;
  const subLines = wrapText(ctx, "Someone who got it explains it once, for everyone stuck at the same minute.", 830, 3);
  subLines.forEach((line, i) => ctx.fillText(line, 96, tagY + 76 + i * 48));

  // Footer reassurance
  ctx.fillStyle = "#a9b8b0";
  ctx.font = `600 26px ${font}`;
  ctx.fillText("No account  ·  No names  ·  Works without signal", 96, 780);

  // QR card on right
  const qrBoxX = 1072;
  const qrBoxY = 148;
  const qrBoxSize = 388;
  ctx.fillStyle = "#ffffff";
  roundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
  ctx.fill();

  const img = await loadSvgImage(qrSvg);
  ctx.drawImage(img, qrBoxX + 18, qrBoxY + 18, qrBoxSize - 36, qrBoxSize - 36);

  // Code + URL under QR
  ctx.textAlign = "center";
  const centerX = 1020 + 492 / 2;
  ctx.fillStyle = "#a9b8b0";
  ctx.font = `600 24px ${font}`;
  ctx.fillText("CLASS CODE", centerX, 608);

  ctx.fillStyle = "#ffe03d";
  ctx.font = `800 58px ${font}`;
  ctx.fillText(code.toUpperCase(), centerX, 678);

  ctx.fillStyle = "#eef3ef";
  ctx.font = `600 24px ${font}`;
  const shortLink = link.replace(/^https?:\/\//, "");
  ctx.fillText(shortLink.length > 36 ? `${shortLink.slice(0, 35)}…` : shortLink, centerX, 744);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create slide image");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `didnt-get-it-${code}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
