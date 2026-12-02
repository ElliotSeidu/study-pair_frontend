const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (rgb) => 0.2126 * lin(rgb[0] / 255) + 0.7152 * lin(rgb[1] / 255) + 0.0722 * lin(rgb[2] / 255);

function isPurple([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 24) return false;
  let h;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360;
  return h >= 245 && h <= 330;
}

/** Returns { bg, fg } so initials always meet 4.5:1: picks white or near-black, darkening the tile if needed. */
function readablePair(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return { bg: "#0E7490", fg: "#ffffff" };
  let rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  if (isPurple(rgb)) rgb = [0x15, 0x5e, 0x75]; // brand palette has no purple: legacy mock colours map to deep teal
  for (let step = 0; step < 12; step++) {
    const L = lum(rgb);
    const white = 1.05 / (L + 0.05);
    const dark = (L + 0.05) / 0.056;
    if (white >= 4.5) return { bg: `rgb(${rgb.join(",")})`, fg: "#ffffff" };
    if (dark >= 4.5) return { bg: `rgb(${rgb.join(",")})`, fg: "#0b1316" };
    rgb = rgb.map((c) => Math.round(c * 0.9));
  }
  return { bg: `rgb(${rgb.join(",")})`, fg: "#ffffff" };
}

export function initials(name = "", n = 2) {
  return name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, n).toUpperCase() || "?";
}

export default function Avatar({ name, color = "#0E7490", size = "md", className = "", style }) {
  const dims = { sm: "size-10 text-sm", md: "size-14 text-lg", lg: "size-24 text-3xl" }[size] ?? "size-14 text-lg";
  const { bg, fg } = readablePair(color);
  return (
    <span
      className={`avatar grid shrink-0 place-items-center rounded-full font-display font-bold ${dims} ${className}`}
      style={{ backgroundColor: bg, color: fg, ...style }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
