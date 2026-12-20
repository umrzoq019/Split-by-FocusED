import type { RunRecord, Track } from "@/types/split";
import { formatModeLabel, formatSplit, formatTime } from "./format";

const CARD_SIZE = 1080;
const SANS_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO_STACK =
  '"SF Mono", "JetBrains Mono", "Fira Code", Menlo, Monaco, Consolas, ui-monospace, monospace';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(34, 197, 94, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTopRoundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/**
 * Renders a crisp 1080×1080 PNG-ready result card using the HTML5 Canvas API.
 * Designed for Telegram, Instagram Stories/Feed, and X with generous margins
 * and zero clipping.
 */
export function renderResultCardToCanvas(
  record: RunRecord,
  track: Track,
  streak: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const accent = track.accent || "#22c55e";
  const danger = "#ef4444";

  // 1. Base matte obsidian backdrop
  ctx.fillStyle = "#070709";
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  // Subtle radial glow behind card corner
  const glow = ctx.createRadialGradient(840, 140, 40, 840, 140, 620);
  glow.addColorStop(0, hexToRgba(accent, 0.2));
  glow.addColorStop(0.55, hexToRgba(accent, 0.05));
  glow.addColorStop(1, "rgba(7, 7, 9, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  // Subtle secondary glow if penalties exist
  if (record.penaltyCount > 0) {
    const redGlow = ctx.createRadialGradient(180, 920, 20, 180, 920, 420);
    redGlow.addColorStop(0, "rgba(239, 68, 68, 0.09)");
    redGlow.addColorStop(1, "rgba(7, 7, 9, 0)");
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);
  }

  // Fine dot matrix texture
  ctx.fillStyle = "rgba(255, 255, 255, 0.032)";
  for (let gx = 36; gx < CARD_SIZE; gx += 36) {
    for (let gy = 36; gy < CARD_SIZE; gy += 36) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 2. Main card frame
  const pad = 56;
  const cardW = CARD_SIZE - pad * 2;
  const cardH = CARD_SIZE - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
  ctx.fillStyle = "#0e0e12";
  ctx.fill();
  ctx.clip();

  // Top accent hairline stripe inside card
  ctx.fillStyle = accent;
  ctx.fillRect(pad, pad, cardW, 5);

  // Inner soft gradient sheen
  const sheen = ctx.createLinearGradient(pad, pad, pad, pad + 320);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.035)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(pad, pad + 5, cardW, 315);
  ctx.restore();

  // Card border
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.stroke();

  const innerX = pad + 56;
  const innerW = cardW - 112;
  const rightX = innerX + innerW;

  // 3. Header row: SPLIT · by FocusED   |   mode pill
  const headerY = pad + 68;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#fafafa";
  ctx.font = `800 34px ${SANS_STACK}`;
  ctx.fillText("SPLIT", innerX, headerY);

  const splitWidth = ctx.measureText("SPLIT").width;

  // "by FocusED" badge
  const badgeX = innerX + splitWidth + 18;
  const badgeText = "by FocusED";
  ctx.font = `600 18px ${SANS_STACK}`;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeW = badgeTextW + 26;
  const badgeH = 34;
  drawRoundedRect(ctx, badgeX, headerY - badgeH / 2, badgeW, badgeH, 999);
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.stroke();
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText(badgeText, badgeX + 13, headerY + 1);

  // Mode pill on right
  const modeText = formatModeLabel(record).toUpperCase();
  ctx.font = `700 18px ${MONO_STACK}`;
  const modeTextW = ctx.measureText(modeText).width;
  const modeW = modeTextW + 32;
  const modeH = 38;
  drawRoundedRect(ctx, rightX - modeW, headerY - modeH / 2, modeW, modeH, 999);
  ctx.fillStyle = hexToRgba(accent, 0.12);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = hexToRgba(accent, 0.35);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.fillText(modeText, rightX - modeW / 2, headerY + 1);

  // 4. Track title + NEW PB pill
  const trackY = headerY + 74;
  ctx.textAlign = "left";
  ctx.fillStyle = "#d4d4d8";
  ctx.font = `600 30px ${SANS_STACK}`;
  ctx.fillText(record.trackTitle, innerX, trackY);

  const trackLabelW = ctx.measureText(record.trackTitle).width;
  ctx.fillStyle = "#52525b";
  ctx.fillText("  ·  ", innerX + trackLabelW, trackY);
  const dotW = ctx.measureText("  ·  ").width;
  ctx.fillStyle = "#71717a";
  ctx.font = `500 22px ${MONO_STACK}`;
  ctx.fillText(
    record.mode === "daily" ? "GLOBAL SEED" : "RANDOM SPRINT",
    innerX + trackLabelW + dotW,
    trackY + 1
  );

  if (record.isNewPb) {
    const pbText = "NEW PB";
    ctx.font = `800 17px ${MONO_STACK}`;
    const pbTextW = ctx.measureText(pbText).width;
    const pbW = pbTextW + 30;
    const pbH = 34;
    drawRoundedRect(ctx, rightX - pbW, trackY - pbH / 2, pbW, pbH, 999);
    ctx.fillStyle = "#fafafa";
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#09090b";
    ctx.fillText(pbText, rightX - pbW / 2, trackY + 1);
  }

  // 5. Hero final adjusted time
  const heroY = trackY + 118;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 132px ${MONO_STACK}`;
  ctx.fillText(formatTime(record.finalTimeMs), innerX - 4, heroY);

  // Subline: Raw time + penalty breakdown
  const subY = heroY + 86;
  ctx.font = `500 22px ${MONO_STACK}`;
  ctx.fillStyle = "#71717a";
  const rawLabel = `RAW ${formatTime(record.rawTimeMs)}`;
  ctx.fillText(rawLabel, innerX, subY);
  const rawW = ctx.measureText(rawLabel).width;

  ctx.fillStyle = "#3f3f46";
  ctx.fillText("   ·   ", innerX + rawW, subY);
  const sepW = ctx.measureText("   ·   ").width;

  if (record.penaltyCount > 0) {
    ctx.fillStyle = "#f87171";
    ctx.fillText(
      `+${record.penaltyTimeMs / 1000}s PENALTY (${record.penaltyCount}×)`,
      innerX + rawW + sepW,
      subY
    );
  } else {
    ctx.fillStyle = accent;
    ctx.fillText("CLEAN RUN · 0 PENALTIES", innerX + rawW + sepW, subY);
  }

  // 6. Four-column metrics bar
  const statsY = subY + 48;
  const statsH = 118;
  drawRoundedRect(ctx, innerX, statsY, innerW, statsH, 20);
  ctx.fillStyle = "#141419";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.stroke();

  const metrics = [
    {
      label: "ACCURACY",
      value: `${record.correctCount}/${record.questionCount}`,
      color:
        record.correctCount === record.questionCount ? accent : "#fafafa",
    },
    {
      label: "AVG SPLIT",
      value: formatSplit(record.averageSplitMs),
      color: "#fafafa",
    },
    {
      label: "FASTEST",
      value:
        record.fastestCorrectSplitMs !== null
          ? formatSplit(record.fastestCorrectSplitMs)
          : "—",
      color: "#fafafa",
    },
    {
      label: "STREAK",
      value: streak > 0 ? `${streak}d` : "0d",
      color: streak > 0 ? accent : "#a1a1aa",
    },
  ];

  const colW = innerW / metrics.length;
  metrics.forEach((m, idx) => {
    const cx = innerX + idx * colW;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, statsY + 22);
      ctx.lineTo(cx, statsY + statsH - 22);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#71717a";
    ctx.font = `600 15px ${MONO_STACK}`;
    ctx.fillText(m.label, cx + colW / 2, statsY + 38);

    ctx.fillStyle = m.color;
    ctx.font = `700 32px ${MONO_STACK}`;
    ctx.fillText(m.value, cx + colW / 2, statsY + 80);
  });

  // 7. Split bar visualization panel
  const chartY = statsY + statsH + 36;
  const chartH = 294;
  drawRoundedRect(ctx, innerX, chartY, innerW, chartH, 22);
  ctx.fillStyle = "#09090d";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.stroke();

  // Chart header & legend
  const chHeaderY = chartY + 34;
  ctx.textAlign = "left";
  ctx.fillStyle = "#71717a";
  ctx.font = `600 15px ${MONO_STACK}`;
  ctx.fillText("SPLIT TIMELINE", innerX + 28, chHeaderY);

  // Legend right
  ctx.textAlign = "right";
  const penLabel = `Penalty +${record.penaltySecondsPerMiss}s`;
  ctx.font = `500 14px ${MONO_STACK}`;
  const penTextW = ctx.measureText(penLabel).width;
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText(penLabel, rightX - 28, chHeaderY);
  ctx.fillStyle = danger;
  ctx.beginPath();
  ctx.arc(rightX - 28 - penTextW - 12, chHeaderY, 5, 0, Math.PI * 2);
  ctx.fill();

  const corLabel = "Correct";
  const corTextW = ctx.measureText(corLabel).width;
  const corEnd = rightX - 28 - penTextW - 38;
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText(corLabel, corEnd, chHeaderY);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(corEnd - corTextW - 12, chHeaderY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Bars geometry
  const barAreaX = innerX + 34;
  const barAreaW = innerW - 68;
  const baselineY = chartY + chartH - 46;
  const maxBarH = 152;
  const n = record.splits.length;

  // Faint horizontal guide lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  [0, 0.5, 1].forEach((frac) => {
    const ly = baselineY - maxBarH * frac;
    ctx.beginPath();
    ctx.moveTo(barAreaX, ly);
    ctx.lineTo(barAreaX + barAreaW, ly);
    ctx.stroke();
  });

  if (n > 0) {
    const maxSplitMs = Math.max(
      12_000,
      ...record.splits.map((s) => s.splitMs)
    );
    const gap = n <= 5 ? 36 : 16;
    const slotW = (barAreaW - gap * (n - 1)) / n;
    const barW = Math.min(slotW, n <= 5 ? 84 : 58);

    record.splits.forEach((split, i) => {
      const slotCenter = barAreaX + i * (slotW + gap) + slotW / 2;
      const ratio = Math.min(1, split.splitMs / maxSplitMs);
      const h = Math.max(20, Math.round(ratio * maxBarH));
      const bx = slotCenter - barW / 2;
      const by = baselineY - h;

      drawTopRoundedBar(ctx, bx, by, barW, h, 9);
      ctx.fillStyle = split.correct ? accent : danger;
      ctx.fill();

      // Subtle inner sheen on top of bar
      if (h > 14) {
        drawTopRoundedBar(ctx, bx, by, barW, Math.min(14, h), 9);
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.fill();
      }

      // Value label above bar
      ctx.textAlign = "center";
      ctx.font = `600 ${n <= 5 ? 16 : 14}px ${MONO_STACK}`;
      ctx.fillStyle = split.correct ? "#d4d4d8" : "#fca5a5";
      ctx.fillText(formatSplit(split.splitMs), slotCenter, by - 14);

      // Question index underneath baseline
      ctx.font = `600 14px ${MONO_STACK}`;
      ctx.fillStyle = "#52525b";
      ctx.fillText(`Q${i + 1}`, slotCenter, baselineY + 22);
    });
  }

  // 8. Footer row
  const footerLineY = pad + cardH - 86;
  ctx.beginPath();
  ctx.moveTo(innerX, footerLineY);
  ctx.lineTo(rightX, footerLineY);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.stroke();

  const footerTextY = footerLineY + 42;
  ctx.textAlign = "left";
  ctx.fillStyle = "#a1a1aa";
  ctx.font = `600 20px ${MONO_STACK}`;
  ctx.fillText("focused-edu.vercel.app", innerX, footerTextY);

  ctx.textAlign = "right";
  ctx.fillStyle = "#52525b";
  ctx.font = `600 16px ${MONO_STACK}`;
  ctx.fillText("TIMED EXAM DRILLS", rightX, footerTextY);

  return canvas;
}

/** Triggers a PNG download of the 1080×1080 result card via HTML5 Canvas. */
export function downloadResultCard(
  record: RunRecord,
  track: Track,
  streak: number
): boolean {
  try {
    const canvas = renderResultCardToCanvas(record, track, streak);
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    const modeSlug =
      record.mode === "daily" && record.dailyDate
        ? `daily-${record.dailyDate}`
        : `sprint-${record.questionCount}`;
    link.download = `split-${record.trackId}-${modeSlug}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}
