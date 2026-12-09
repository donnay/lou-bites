export interface ShippingLabelItem {
  quantity: number;
  nameEn: string;
}

export interface ShippingLabelParams {
  orderId: string;
  sessionId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  postalOrAddress: string | null;
  orderedItems: ShippingLabelItem[];
  flavorsSummary: string;
  pickupNotes: string | null;
  orderDate: string;
  isStaging: boolean;
}

const WIN_ANSI_REPLACEMENTS: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2022": "-",
  "\u2026": "...",
  "\u00A0": " ",
  "\u2122": "TM",
};

/**
 * Normalizes UTF-8 text into single-byte WinAnsi-safe text and escapes PDF
 * literal string delimiters so built-in Type1 fonts render reliably.
 */
export function toPdfWinAnsi(input: string): string {
  const cleaned = input
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u2018\u2019\u201C\u201D\u2013\u2014\u2022\u2026\u00A0\u2122]/g, (ch) => {
      return WIN_ANSI_REPLACEMENTS[ch] ?? " ";
    });

  let latin1 = "";
  for (const ch of cleaned) {
    const code = ch.charCodeAt(0);
    if (code >= 32 && code <= 255) {
      latin1 += ch;
    }
  }

  return latin1
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateLine(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  if (maxChars <= 3) return text.slice(0, maxChars);
  return `${text.slice(0, maxChars - 3)}...`;
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (!normalized) return [];

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = truncateLine(lines[maxLines - 1], maxChars);
        return lines;
      }
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
    } else {
      lines.push(truncateLine(word, maxChars));
      if (lines.length === maxLines) {
        return lines;
      }
      current = "";
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function textCmd(
  font: "F1" | "F2" | "F3",
  size: number,
  x: number,
  y: number,
  text: string
): string {
  return `BT /${font} ${size.toFixed(1)} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${toPdfWinAnsi(text)}) Tj ET`;
}

/**
 * Generates a pure black-and-white standard US Letter portrait PDF (8.5 x 11 in,
 * 612 x 792 pt) with the two-column landscape box/pickup label placed cleanly on
 * the top half (y=396..792), a subtle dashed cut/fold line at y=396, and the
 * bottom half left blank.
 */
export function buildShippingLabelPdf(params: ShippingLabelParams): Buffer {
  const cmds: string[] = [];
  const totalQty = params.orderedItems.reduce(
    (sum, item) => sum + Math.max(0, item.quantity || 0),
    0
  );
  // Shift the 8.5 x 5.5" landscape label onto the top half of a portrait 8.5 x 11" Letter sheet.
  const Y = 396;

  // Fill full-page opaque white background, then use strict black stroke and fill (0 G / 0 g).
  cmds.push("1 g 0 0 612 792 re f");
  cmds.push("0 G 0 g");

  // Outer 18pt (0.25") margin frame on the top half (x=18..594, y=414..774)
  cmds.push(`1.5 w 18 ${18 + Y} 576 360 re S`);

  // --- Top Header Band (y=308+Y..378+Y) ---
  cmds.push(textCmd("F2", 25, 32, 348 + Y, "LOUBites"));
  cmds.push(textCmd("F1", 9.5, 32, 331 + Y, "Bite better.  |  LOUBites.ca"));
  cmds.push(
    textCmd("F1", 8.5, 32, 317 + Y, "FROM: 1150 Burnaby St, Vancouver BC V6E 1P2")
  );

  // Order ID & Date (center-right)
  cmds.push(textCmd("F2", 7.5, 330, 362 + Y, "ORDER ID"));
  const orderIdFontSize = params.orderId.length > 10 ? 18 : 22;
  cmds.push(textCmd("F2", orderIdFontSize, 330, 339 + Y, params.orderId));
  cmds.push(textCmd("F1", 8.5, 330, 319 + Y, `DATE: ${params.orderDate}`));

  // Far-right status & bake count badges (x=474..580, width=106)
  cmds.push(`1.0 w 474 ${348 + Y} 106 20 re S`);
  cmds.push(
    textCmd(
      "F2",
      8.5,
      params.isStaging ? 493 : 495,
      355 + Y,
      params.isStaging ? "STAGING TEST" : "LOCAL PICKUP"
    )
  );

  cmds.push(`1.0 w 474 ${318 + Y} 106 23 re S`);
  const countLabel =
    totalQty > 0 ? `${totalQty} ${totalQty === 1 ? "BAKE" : "BAKES"}` : "ORDER";
  const countX = totalQty >= 100 ? 497 : totalQty >= 10 ? 501 : 506;
  cmds.push(textCmd("F2", 10.5, countX, 326 + Y, countLabel));

  cmds.push(`1.5 w 18 ${308 + Y} m 594 ${308 + Y} l S`);

  // --- Two-Column Body Vertical Divider (y=44+Y..308+Y) ---
  cmds.push(`1.0 w 278 ${44 + Y} m 278 ${308 + Y} l S`);

  // --- Left Column: Prepared For & Notes (x=32..266) ---
  cmds.push(textCmd("F2", 8.5, 32, 290 + Y, "PREPARED FOR:"));
  const nameLines = wrapLines(params.customerName || "Cookie Lover", 26, 2);
  let cursorY = 270 + Y;
  for (const line of nameLines) {
    cmds.push(textCmd("F2", 14.5, 32, cursorY, line));
    cursorY -= 16;
  }

  cursorY -= 2;
  cmds.push(
    textCmd(
      "F1",
      9,
      32,
      cursorY,
      `Tel: ${truncateLine(params.customerPhone || "Not provided", 38)}`
    )
  );
  cursorY -= 14;
  cmds.push(
    textCmd(
      "F1",
      9,
      32,
      cursorY,
      `Email: ${truncateLine(params.customerEmail || "Not provided", 38)}`
    )
  );
  if (params.postalOrAddress && params.postalOrAddress.trim().length > 0) {
    const locLines = wrapLines(`Location: ${params.postalOrAddress.trim()}`, 41, 2);
    for (const locLine of locLines) {
      cursorY -= 14;
      cmds.push(textCmd("F1", 8.5, 32, cursorY, locLine));
    }
  }

  // Left-column Notes Section (y=44+Y..164+Y)
  cmds.push(`1.0 w 18 ${164 + Y} m 278 ${164 + Y} l S`);
  cmds.push(textCmd("F2", 8.5, 32, 147 + Y, "PICKUP / GIFT NOTES:"));
  const noteLines = wrapLines(params.pickupNotes || "None", 38, 5);
  let noteY = 131 + Y;
  for (const line of noteLines) {
    cmds.push(textCmd("F1", 9.5, 32, noteY, line));
    noteY -= 13;
  }

  // --- Right Column: Packing List (x=292..580) ---
  cmds.push(textCmd("F2", 8.5, 292, 290 + Y, "PACKING LIST:"));

  const items = params.orderedItems;
  if (items.length > 0) {
    const compact = items.length > 8;
    const boxSize = compact ? 7.5 : 8.5;
    const itemSize = compact ? 9.5 : 10.5;
    const itemStep = compact ? 16.5 : 20.0;
    const maxItems = Math.min(items.length, 12);
    let rowY = (compact ? 268 : 266) + Y;

    for (let idx = 0; idx < maxItems; idx++) {
      const item = items[idx];
      cmds.push(
        `0.8 w 292 ${(rowY - 1).toFixed(1)} ${boxSize.toFixed(1)} ${boxSize.toFixed(1)} re S`
      );
      const textX = 292 + boxSize + 6;
      const qtyPrefix = `${item.quantity}x `;
      const prefixOffset = qtyPrefix.length * (compact ? 5.6 : 6.2);
      cmds.push(textCmd("F2", itemSize, textX, rowY, qtyPrefix));
      cmds.push(
        textCmd(
          "F1",
          itemSize,
          textX + prefixOffset,
          rowY,
          truncateLine(item.nameEn, compact ? 42 : 38)
        )
      );
      rowY -= itemStep;
    }

    if (items.length > maxItems) {
      cmds.push(
        textCmd(
          "F1",
          8.5,
          306,
          rowY,
          `+ ${items.length - maxItems} more item(s) on email ticket`
        )
      );
    }
  } else {
    const fallbackLines = wrapLines(params.flavorsSummary || "Signature Bakes", 40, 6);
    let rowY = 266 + Y;
    cmds.push(`0.8 w 292 ${(rowY - 1).toFixed(1)} 8.5 8.5 re S`);
    for (const line of fallbackLines) {
      cmds.push(textCmd("F1", 10, 306.5, rowY, line));
      rowY -= 16;
    }
  }

  // --- Bottom Footer Band (y=18+Y..44+Y) ---
  cmds.push(`1.0 w 18 ${44 + Y} m 594 ${44 + Y} l S`);
  cmds.push(
    textCmd(
      "F3",
      7.5,
      32,
      27 + Y,
      "Saturday Pickup: LOUBites, 1150 Burnaby St, Vancouver BC V6E 1P2"
    )
  );
  const shortSession = params.sessionId ? params.sessionId.slice(-12) : "N/A";
  cmds.push(textCmd("F3", 7.5, 450, 27 + Y, `Ref: ${shortSession}`));

  // Subtle dashed fold/cut guide across midpoint (y=396); bottom half (y=0..396) remains blank.
  cmds.push("q [4 4] 0 d 0.5 w 18 396 m 594 396 l S Q");

  const contentStream = cmds.join("\n");
  const contentLength = Buffer.byteLength(contentStream, "latin1");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n",
    `7 0 obj\n<< /Length ${contentLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n%\xFF\xFF\xFF\xFF\n";
  const chunks: Buffer[] = [Buffer.from(header, "latin1")];
  let byteOffset = chunks[0].length;
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(byteOffset);
    const buf = Buffer.from(obj, "latin1");
    chunks.push(buf);
    byteOffset += buf.length;
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref + trailer, "latin1"));

  return Buffer.concat(chunks);
}
