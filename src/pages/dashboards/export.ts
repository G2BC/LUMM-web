/** Same download approach as the public data page (`pages/dados`). */
export function downloadFile(filename: string, data: Blob | string, mime: string) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(href), 4000);
}

const INLINE_PROPS = [
  "fill",
  "stroke",
  "stroke-width",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
] as const;

const SVG_NS = "http://www.w3.org/2000/svg";

interface StandaloneSvg {
  markup: string;
  width: number;
  height: number;
}

function svgText(x: number, y: number, text: string, style: string) {
  const node = document.createElementNS(SVG_NS, "text");
  node.setAttribute("x", String(x));
  node.setAttribute("y", String(y));
  node.setAttribute("style", style);
  node.textContent = text;
  return node;
}

/** Greedy word wrap by an average glyph width; good enough for sans-serif captions. */
function wrapText(text: string, widthPx: number, fontPx: number): string[] {
  const maxChars = Math.max(20, Math.floor(widthPx / (fontPx * 0.55)));
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && `${line} ${word}`.length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const MIN_FIGURE_WIDTH = 480;
const CAPTION_LINE = 15;

/**
 * Builds one self-contained SVG from every chart SVG inside `container`: computed styles are
 * inlined (Tailwind classes do not travel with the file), and a header/footer carries the title,
 * active filters and data source so an exported figure can be cited.
 */
export function buildStandaloneSvg(
  container: HTMLElement,
  title: string,
  subtitle: string,
  details: string,
  footer: string
): StandaloneSvg | null {
  const charts = Array.from(container.querySelectorAll<SVGSVGElement>("svg[data-chart-svg]"));
  if (!charts.length) return null;

  const pad = 16;
  const width = Math.max(
    MIN_FIGURE_WIDTH,
    ...charts.map((svg) => Number(svg.getAttribute("width")) || 0)
  );
  const captionLines = [...wrapText(subtitle, width, 11), ...wrapText(details, width, 11)];
  const footerLines = wrapText(footer, width, 11);
  const headerHeight = 34 + captionLines.length * CAPTION_LINE + 8;
  const out = document.createElementNS(SVG_NS, "svg");
  const parts: Element[] = [];
  let y = headerHeight;

  for (const svg of charts) {
    const label = svg.getAttribute("data-chart-label");
    if (label) {
      parts.push(svgText(pad, y + 14, label, "font: 600 12px sans-serif; fill: #334155"));
      y += 22;
    }
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const source = svg.querySelectorAll("*");
    const target = clone.querySelectorAll("*");
    source.forEach((element, index) => {
      const computed = getComputedStyle(element);
      const style = INLINE_PROPS.map((prop) => `${prop}:${computed.getPropertyValue(prop)}`).join(
        ";"
      );
      const node = target[index];
      node.setAttribute("style", style);
      node.removeAttribute("class");
      node.removeAttribute("tabindex");
      node.removeAttribute("role");
    });
    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("transform", `translate(${pad},${y})`);
    while (clone.firstChild) group.appendChild(clone.firstChild);
    parts.push(group);
    y += (Number(svg.getAttribute("height")) || 0) + 12;
  }

  const height = y + 10 + footerLines.length * CAPTION_LINE;
  const fullWidth = width + pad * 2;
  out.setAttribute("xmlns", SVG_NS);
  out.setAttribute("width", String(fullWidth));
  out.setAttribute("height", String(height));
  out.setAttribute("viewBox", `0 0 ${fullWidth} ${height}`);

  const background = document.createElementNS(SVG_NS, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", "#ffffff");
  out.appendChild(background);
  out.appendChild(svgText(pad, 26, title, "font: 700 16px sans-serif; fill: #0f172a"));
  captionLines.forEach((line, index) =>
    out.appendChild(
      svgText(pad, 44 + index * CAPTION_LINE, line, "font: 400 11px sans-serif; fill: #64748b")
    )
  );
  parts.forEach((part) => out.appendChild(part));
  footerLines.forEach((line, index) =>
    out.appendChild(
      svgText(pad, y + 14 + index * CAPTION_LINE, line, "font: 400 11px sans-serif; fill: #64748b")
    )
  );

  return { markup: new XMLSerializer().serializeToString(out), width: fullWidth, height };
}

export function svgToPngBlob(svg: StandaloneSvg, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg.markup], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = svg.width * scale;
      canvas.height = svg.height * scale;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas 2D context unavailable"));
        return;
      }
      context.scale(scale, scale);
      context.drawImage(image, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG could not be rasterized"));
    };
    image.src = url;
  });
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
