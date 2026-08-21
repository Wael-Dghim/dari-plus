/**
 * DARI+ — art direction asset generator
 * ---------------------------------------------------------------------------
 * Produces the site's imagery as layered SVG "material studies": each file is
 * a composed studio scene (wall, floor, light falloff, object, contact shadow,
 * film grain) where surfaces are filled with procedural material patterns —
 * oak and walnut grain, marble veining, concrete, travertine, linen, brass.
 *
 * Why generated rather than sourced: every asset is local, versioned, tiny,
 * resolution-independent, and licence-free. They are deliberately *art* rather
 * than faux-photography — abstract elevations that read as an editorial
 * lookbook. To move to real photography, drop JPEG/WebP files into
 * public/images/ using the same filenames; nothing in the app changes.
 *
 *   node scripts/generate-images.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "images");

/* ==========================================================================
   Materials — procedural fills
   ========================================================================== */

/** Palette per finish key. `base` fills the form, `shade` darkens, `lit` catches light. */
const FINISHES = {
  ivoire: { base: "#EFE9DF", shade: "#CFC5B6", lit: "#FBF8F3", grain: "linen" },
  sable: { base: "#D8C7A9", shade: "#B39C77", lit: "#EBDDC4", grain: "linen" },
  noir: { base: "#221F1C", shade: "#100E0C", lit: "#3B3631", grain: "matte" },
  noyer: { base: "#6B4A32", shade: "#472F1E", lit: "#8A6444", grain: "wood" },
  chene: { base: "#C3A277", shade: "#9C7C52", lit: "#DCC098", grain: "wood" },
  marbre: { base: "#EDEAE4", shade: "#CBC6BC", lit: "#FAF8F5", grain: "marble" },
  beton: { base: "#A9A49D", shade: "#847F78", lit: "#C2BDB6", grain: "concrete" },
  travertin: { base: "#D9CDB8", shade: "#B4A48A", lit: "#EBE2D2", grain: "travertine" },
  laiton: { base: "#9C7C4A", shade: "#6E5530", lit: "#D6B980", grain: "metal" },
  lin: { base: "#CFC6B6", shade: "#A79C89", lit: "#E4DCCF", grain: "linen" },
  argile: { base: "#A86A4D", shade: "#7E4B34", lit: "#C58A6A", grain: "linen" },
  sauge: { base: "#7B8271", shade: "#5A6152", lit: "#9CA391", grain: "linen" },
};

/**
 * Grain filters. Each returns SVG <filter> markup producing a monochrome
 * texture that is composited over the base colour with `multiply`.
 */
function grainFilter(kind, id, seed) {
  switch (kind) {
    case "wood":
      // Turbulence stretched hard along X → long directional grain lines.
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.42" numOctaves="5" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.55" intercept="0"/></feComponentTransfer>
      </filter>`;
    case "marble":
      // Low-frequency turbulence displaces itself into soft, wandering veins.
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="6" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncA type="table" tableValues="0 0 0.05 0.7 0.1 0 0"/>
        </feComponentTransfer>
      </filter>`;
    case "concrete":
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.35"/></feComponentTransfer>
      </filter>`;
    case "travertine":
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.16" numOctaves="4" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.42"/></feComponentTransfer>
      </filter>`;
    case "linen":
      // Fine cross-hatched weave.
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="turbulence" baseFrequency="0.62 0.62" numOctaves="2" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.3"/></feComponentTransfer>
      </filter>`;
    case "metal":
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.002 0.9" numOctaves="3" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.4"/></feComponentTransfer>
      </filter>`;
    default: // matte
      return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${seed}" result="t"/>
        <feColorMatrix in="t" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.22"/></feComponentTransfer>
      </filter>`;
  }
}

/**
 * Builds a <pattern> that paints a finish: flat base colour, procedural grain
 * multiplied over it, then a raking light gradient. Referenced as fill="url(#id)".
 */
function materialPattern(id, finishKey, seed, w, h) {
  const f = FINISHES[finishKey] ?? FINISHES.chene;
  const gid = `${id}-g`;
  return `
  ${grainFilter(f.grain, gid, seed)}
  <linearGradient id="${id}-l" x1="0" y1="0" x2="1" y2="0.35">
    <stop offset="0%" stop-color="${f.lit}" stop-opacity="0.85"/>
    <stop offset="42%" stop-color="${f.lit}" stop-opacity="0.12"/>
    <stop offset="100%" stop-color="${f.shade}" stop-opacity="0.55"/>
  </linearGradient>
  <pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="${f.base}"/>
    <rect width="${w}" height="${h}" filter="url(#${gid})" opacity="0.5" style="mix-blend-mode:multiply"/>
    <rect width="${w}" height="${h}" fill="url(#${id}-l)" style="mix-blend-mode:soft-light"/>
  </pattern>`;
}

/* ==========================================================================
   Scene chrome — wall, floor, light, shadow, grain
   ========================================================================== */

const WALLS = {
  chalk: { top: "#EFEAE1", bottom: "#DFD7CA", floor: "#CFC5B4" },
  clay: { top: "#E3D6C7", bottom: "#CDBBA6", floor: "#B9A48C" },
  ash: { top: "#DCD8D2", bottom: "#C6C1B9", floor: "#B2ACA3" },
  ink: { top: "#26221E", bottom: "#15120F", floor: "#0E0C0A" },
  sage: { top: "#CFD2C6", bottom: "#B2B7A6", floor: "#9BA18E" },
};

function sceneDefs(wallKey, w, h, seed) {
  const wall = WALLS[wallKey] ?? WALLS.chalk;
  return `
  <linearGradient id="wall" x1="0" y1="0" x2="0.25" y2="1">
    <stop offset="0%" stop-color="${wall.top}"/>
    <stop offset="100%" stop-color="${wall.bottom}"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${wall.floor}"/>
    <stop offset="100%" stop-color="${wall.bottom}"/>
  </linearGradient>
  <radialGradient id="keylight" cx="0.3" cy="0.18" r="0.85">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.5"/>
    <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.06"/>
    <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.78">
    <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#000000" stop-opacity="0.3"/>
  </radialGradient>
  <radialGradient id="contact" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0%" stop-color="#000000" stop-opacity="0.42"/>
    <stop offset="60%" stop-color="#000000" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
  </radialGradient>
  <filter id="soften" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="${Math.round(w * 0.012)}"/>
  </filter>
  <filter id="film" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="${seed}"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`;
}

/** Wall + floor + key light. `horizon` is the floor line as a fraction of height. */
function stage(w, h, horizon = 0.74) {
  const y = Math.round(h * horizon);
  return `
  <rect width="${w}" height="${h}" fill="url(#wall)"/>
  <rect y="${y}" width="${w}" height="${h - y}" fill="url(#floor)"/>
  <rect y="${y}" width="${w}" height="1.5" fill="#000000" opacity="0.07"/>
  <rect width="${w}" height="${h}" fill="url(#keylight)"/>`;
}

/** Soft elliptical contact shadow beneath an object. */
function shadow(cx, cy, rx, ry, opacity = 1) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#contact)" opacity="${opacity}"/>`;
}

/**
 * Scales the subject up within the frame without moving the stage.
 *
 * The shapes are drawn at a comfortable elevation scale, which leaves a lot of
 * bare wall above them — fine on a wide hero, but at card size it reads as an
 * empty photograph. Scaling about the horizon line enlarges the piece while
 * keeping it planted on the floor, so the crop tightens without the object
 * appearing to float.
 */
function zoom(body, w, h, horizon, scale) {
  const cx = w / 2;
  const cy = h * horizon;
  const tx = cx * (1 - scale);
  const ty = cy * (1 - scale);
  return `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale})">${body}</g>`;
}

/** Film grain + vignette, always the last layer. */
function finish(w, h) {
  return `
  <rect width="${w}" height="${h}" fill="url(#vignette)" style="mix-blend-mode:multiply"/>
  <rect width="${w}" height="${h}" filter="url(#film)" opacity="0.055" style="mix-blend-mode:multiply"/>`;
}

function svg(w, h, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<defs>${defs}</defs>
${body}
</svg>`;
}

function write(name, content) {
  const file = join(OUT, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content.replace(/\n\s*\n/g, "\n"), "utf8");
  count += 1;
}

let count = 0;

/* ==========================================================================
   Object vocabulary — each returns SVG for one piece of furniture, drawn in
   elevation with a lit face and a shaded return so it reads as a volume.
   `m` is the material pattern id, `s` the shade colour for returns.
   ========================================================================== */

const shapes = {
  /** Round-topped low table on a blade base. */
  eclipse(w, h, m, s) {
    const cx = w / 2;
    const topY = h * 0.5;
    const rx = w * 0.3;
    const ry = rx * 0.17;
    const thick = h * 0.022;
    const baseTop = topY + thick;
    const baseH = h * 0.2;
    return `
    ${shadow(cx, baseTop + baseH + h * 0.012, rx * 1.15, h * 0.028)}
    <path d="M ${cx - rx * 0.34} ${baseTop} h ${rx * 0.68} v ${baseH} h -${rx * 0.68} Z" fill="url(#${m})"/>
    <path d="M ${cx + rx * 0.12} ${baseTop} h ${rx * 0.22} v ${baseH} h -${rx * 0.22} Z" fill="${s}" opacity="0.4"/>
    <ellipse cx="${cx}" cy="${baseTop + baseH}" rx="${rx * 0.34}" ry="${ry * 0.34}" fill="${s}" opacity="0.55"/>
    <path d="M ${cx - rx} ${topY} a ${rx} ${ry} 0 0 0 ${rx * 2} 0 v ${thick} a ${rx} ${ry} 0 0 1 -${rx * 2} 0 Z" fill="${s}"/>
    <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="${ry}" fill="url(#${m})"/>
    <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="${ry}" fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.5"/>`;
  },

  /** Square table top / tray, shown at a slight angle. */
  atelier(w, h, m, s) {
    const cx = w / 2;
    const cy = h * 0.55;
    const half = w * 0.26;
    const d = half * 0.34;
    const thick = h * 0.018;
    return `
    ${shadow(cx, cy + d + thick + h * 0.02, half * 1.3, h * 0.03)}
    <path d="M ${cx - half} ${cy} L ${cx} ${cy - d} L ${cx + half} ${cy} L ${cx} ${cy + d} Z" fill="url(#${m})"/>
    <path d="M ${cx - half} ${cy} L ${cx} ${cy + d} L ${cx} ${cy + d + thick} L ${cx - half} ${cy + thick} Z" fill="${s}"/>
    <path d="M ${cx + half} ${cy} L ${cx} ${cy + d} L ${cx} ${cy + d + thick} L ${cx + half} ${cy + thick} Z" fill="${s}" opacity="0.72"/>
    <path d="M ${cx - half} ${cy} L ${cx} ${cy - d} L ${cx + half} ${cy}" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.5"/>`;
  },

  /** Long storage credenza on a plinth, with door reveals. */
  ligne(w, h, m, s) {
    const x = w * 0.16;
    const y = h * 0.44;
    const bw = w * 0.68;
    const bh = h * 0.26;
    const plinth = h * 0.045;
    const door = bw / 3;
    return `
    ${shadow(w / 2, y + bh + plinth + h * 0.012, bw * 0.62, h * 0.026)}
    <rect x="${x + bw * 0.06}" y="${y + bh}" width="${bw * 0.88}" height="${plinth}" fill="${s}"/>
    <rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="url(#${m})"/>
    <line x1="${x + door}" y1="${y}" x2="${x + door}" y2="${y + bh}" stroke="${s}" stroke-width="2" opacity="0.8"/>
    <line x1="${x + door * 2}" y1="${y}" x2="${x + door * 2}" y2="${y + bh}" stroke="${s}" stroke-width="2" opacity="0.8"/>
    <rect x="${x}" y="${y}" width="${bw}" height="${bh * 0.06}" fill="#FFFFFF" opacity="0.16"/>
    <rect x="${x}" y="${y + bh - bh * 0.1}" width="${bw}" height="${bh * 0.1}" fill="${s}" opacity="0.35"/>
    <rect x="${x + door * 0.5 - bw * 0.035}" y="${y + bh * 0.47}" width="${bw * 0.07}" height="3" fill="#9C7C4A"/>
    <rect x="${x + door * 1.5 - bw * 0.035}" y="${y + bh * 0.47}" width="${bw * 0.07}" height="3" fill="#9C7C4A"/>
    <rect x="${x + door * 2.5 - bw * 0.035}" y="${y + bh * 0.47}" width="${bw * 0.07}" height="3" fill="#9C7C4A"/>`;
  },

  /** Low modular sofa: seat, two arms, three back cushions. */
  horizon(w, h, m, s) {
    const x = w * 0.13;
    const y = h * 0.46;
    const bw = w * 0.74;
    const backH = h * 0.15;
    const seatH = h * 0.09;
    const armW = bw * 0.075;
    const cushion = (bw - armW * 2) / 3;
    let cushions = "";
    for (let i = 0; i < 3; i += 1) {
      const cxs = x + armW + i * cushion;
      cushions += `<rect x="${cxs + 3}" y="${y + 4}" width="${cushion - 6}" height="${backH - 6}" rx="6" fill="url(#${m})"/>
      <rect x="${cxs + 3}" y="${y + backH - 12}" width="${cushion - 6}" height="8" fill="${s}" opacity="0.3"/>`;
    }
    return `
    ${shadow(w / 2, y + backH + seatH + h * 0.022, bw * 0.6, h * 0.028)}
    <rect x="${x}" y="${y}" width="${bw}" height="${backH}" rx="4" fill="${s}" opacity="0.55"/>
    ${cushions}
    <rect x="${x}" y="${y + backH}" width="${bw}" height="${seatH}" rx="5" fill="url(#${m})"/>
    <rect x="${x}" y="${y}" width="${armW}" height="${backH + seatH}" rx="5" fill="url(#${m})"/>
    <rect x="${x + bw - armW}" y="${y}" width="${armW}" height="${backH + seatH}" rx="5" fill="url(#${m})"/>
    <rect x="${x + bw - armW}" y="${y}" width="${armW}" height="${backH + seatH}" rx="5" fill="${s}" opacity="0.28"/>
    <rect x="${x}" y="${y + backH + seatH - 6}" width="${bw}" height="6" fill="${s}" opacity="0.4"/>
    <rect x="${x + bw * 0.08}" y="${y + backH + seatH}" width="${bw * 0.03}" height="${h * 0.03}" fill="#9C7C4A"/>
    <rect x="${x + bw * 0.89}" y="${y + backH + seatH}" width="${bw * 0.03}" height="${h * 0.03}" fill="#9C7C4A"/>`;
  },

  /** Sculptural decorative object: stacked sphere and tapered column. */
  forma(w, h, m, s) {
    const cx = w / 2;
    const baseY = h * 0.68;
    const r = w * 0.115;
    const colH = h * 0.16;
    return `
    ${shadow(cx, baseY + h * 0.012, r * 1.7, h * 0.022)}
    <path d="M ${cx - r * 0.7} ${baseY} L ${cx - r * 0.42} ${baseY - colH} L ${cx + r * 0.42} ${baseY - colH} L ${cx + r * 0.7} ${baseY} Z" fill="url(#${m})"/>
    <path d="M ${cx} ${baseY} L ${cx + r * 0.42} ${baseY - colH} L ${cx + r * 0.7} ${baseY} Z" fill="${s}" opacity="0.45"/>
    <circle cx="${cx}" cy="${baseY - colH - r * 0.86}" r="${r}" fill="url(#${m})"/>
    <path d="M ${cx} ${baseY - colH - r * 1.86} a ${r} ${r} 0 0 1 0 ${r * 2} Z" fill="${s}" opacity="0.35"/>
    <ellipse cx="${cx - r * 0.34}" cy="${baseY - colH - r * 1.2}" rx="${r * 0.26}" ry="${r * 0.17}" fill="#FFFFFF" opacity="0.28"/>`;
  },

  /** Dining table: broad top, two blade legs. */
  meridien(w, h, m, s) {
    const cx = w / 2;
    const topY = h * 0.48;
    const half = w * 0.34;
    const thick = h * 0.016;
    const legH = h * 0.2;
    return `
    ${shadow(cx, topY + thick + legH + h * 0.012, half * 1.12, h * 0.026)}
    <rect x="${cx - half * 0.78}" y="${topY + thick}" width="${half * 0.1}" height="${legH}" fill="url(#${m})"/>
    <rect x="${cx + half * 0.68}" y="${topY + thick}" width="${half * 0.1}" height="${legH}" fill="url(#${m})"/>
    <rect x="${cx + half * 0.68}" y="${topY + thick}" width="${half * 0.1}" height="${legH}" fill="${s}" opacity="0.3"/>
    <rect x="${cx - half}" y="${topY}" width="${half * 2}" height="${thick}" fill="url(#${m})"/>
    <rect x="${cx - half}" y="${topY + thick}" width="${half * 2}" height="${thick * 0.55}" fill="${s}"/>
    <rect x="${cx - half}" y="${topY}" width="${half * 2}" height="2" fill="#FFFFFF" opacity="0.24"/>`;
  },

  /** Wall shelving: three floating planes with brackets. */
  cadre(w, h, m, s) {
    const x = w * 0.2;
    const bw = w * 0.6;
    let out = "";
    for (let i = 0; i < 3; i += 1) {
      const y = h * 0.34 + i * h * 0.13;
      out += `<rect x="${x}" y="${y}" width="${bw}" height="${h * 0.014}" fill="url(#${m})"/>
      <rect x="${x}" y="${y + h * 0.014}" width="${bw}" height="${h * 0.007}" fill="${s}"/>
      <rect x="${x + bw * 0.08}" y="${y + h * 0.021}" width="3" height="${h * 0.03}" fill="${s}" opacity="0.5"/>
      <rect x="${x + bw * 0.9}" y="${y + h * 0.021}" width="3" height="${h * 0.03}" fill="${s}" opacity="0.5"/>`;
    }
    return `
    ${shadow(w / 2, h * 0.78, bw * 0.5, h * 0.02, 0.5)}
    ${out}
    <circle cx="${x + bw * 0.22}" cy="${h * 0.315}" r="${w * 0.022}" fill="#9C7C4A" opacity="0.85"/>
    <rect x="${x + bw * 0.68}" y="${h * 0.29}" width="${w * 0.05}" height="${h * 0.048}" fill="${s}" opacity="0.6"/>`;
  },

  /** Upholstered pouf / low seat. */
  galet(w, h, m, s) {
    const cx = w / 2;
    const cy = h * 0.62;
    const rx = w * 0.21;
    const ry = h * 0.105;
    return `
    ${shadow(cx, cy + ry + h * 0.012, rx * 1.2, h * 0.024)}
    <path d="M ${cx - rx} ${cy} a ${rx} ${ry} 0 0 0 ${rx * 2} 0 v ${h * 0.03} a ${rx} ${ry} 0 0 1 -${rx * 2} 0 Z" fill="${s}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${m})"/>
    <path d="M ${cx - rx * 0.5} ${cy - ry * 0.62} q ${rx * 0.5} ${ry * 0.5} ${rx} 0" fill="none" stroke="${s}" stroke-opacity="0.3" stroke-width="2"/>
    <ellipse cx="${cx - rx * 0.3}" cy="${cy - ry * 0.35}" rx="${rx * 0.3}" ry="${ry * 0.28}" fill="#FFFFFF" opacity="0.14"/>`;
  },

  /** Slim console with a lower rail. */
  onde(w, h, m, s) {
    const cx = w / 2;
    const topY = h * 0.44;
    const half = w * 0.28;
    const thick = h * 0.014;
    const legH = h * 0.24;
    return `
    ${shadow(cx, topY + thick + legH + h * 0.012, half * 1.1, h * 0.024)}
    <rect x="${cx - half * 0.92}" y="${topY + thick}" width="${half * 0.06}" height="${legH}" fill="url(#${m})"/>
    <rect x="${cx + half * 0.86}" y="${topY + thick}" width="${half * 0.06}" height="${legH}" fill="url(#${m})"/>
    <rect x="${cx - half * 0.92}" y="${topY + thick + legH * 0.62}" width="${half * 1.84}" height="${half * 0.035}" fill="${s}" opacity="0.7"/>
    <rect x="${cx - half}" y="${topY}" width="${half * 2}" height="${thick}" fill="url(#${m})"/>
    <rect x="${cx - half}" y="${topY + thick}" width="${half * 2}" height="${thick * 0.5}" fill="${s}"/>`;
  },

  /** Vase: a turned silhouette with a narrow neck. */
  sablier(w, h, m, s) {
    const cx = w / 2;
    const baseY = h * 0.7;
    const bw = w * 0.11;
    const bh = h * 0.26;
    return `
    ${shadow(cx, baseY + h * 0.01, bw * 1.7, h * 0.018)}
    <path d="M ${cx - bw * 0.5} ${baseY}
             C ${cx - bw * 1.5} ${baseY - bh * 0.35}, ${cx - bw * 1.3} ${baseY - bh * 0.8}, ${cx - bw * 0.42} ${baseY - bh}
             L ${cx + bw * 0.42} ${baseY - bh}
             C ${cx + bw * 1.3} ${baseY - bh * 0.8}, ${cx + bw * 1.5} ${baseY - bh * 0.35}, ${cx + bw * 0.5} ${baseY} Z"
          fill="url(#${m})"/>
    <path d="M ${cx} ${baseY} C ${cx + bw * 1.5} ${baseY - bh * 0.35}, ${cx + bw * 1.3} ${baseY - bh * 0.8}, ${cx + bw * 0.42} ${baseY - bh} L ${cx} ${baseY - bh} Z" fill="${s}" opacity="0.32"/>
    <ellipse cx="${cx}" cy="${baseY - bh}" rx="${bw * 0.42}" ry="${bw * 0.14}" fill="${s}"/>
    <ellipse cx="${cx}" cy="${baseY - bh}" rx="${bw * 0.42}" ry="${bw * 0.14}" fill="none" stroke="#FFFFFF" stroke-opacity="0.2"/>`;
  },

  /** Chest of drawers: four stacked fronts with recessed pulls. */
  tiroir(w, h, m, s) {
    const x = w * 0.28;
    const y = h * 0.34;
    const bw = w * 0.44;
    const bh = h * 0.38;
    const rows = 4;
    const rh = bh / rows;
    let fronts = "";
    for (let i = 0; i < rows; i += 1) {
      const ry = y + i * rh;
      fronts += `<rect x="${x}" y="${ry}" width="${bw}" height="${rh - 2}" fill="url(#${m})"/>
      <rect x="${x}" y="${ry + rh - 4}" width="${bw}" height="2" fill="${s}" opacity="0.8"/>
      <rect x="${x + bw * 0.38}" y="${ry + rh * 0.44}" width="${bw * 0.24}" height="3" rx="1.5" fill="#9C7C4A" opacity="0.9"/>`;
    }
    return `
    ${shadow(w / 2, y + bh + h * 0.028, bw * 0.72, h * 0.024)}
    <rect x="${x + bw * 0.05}" y="${y + bh}" width="${bw * 0.9}" height="${h * 0.035}" fill="${s}"/>
    ${fronts}
    <rect x="${x}" y="${y}" width="${bw}" height="2" fill="#FFFFFF" opacity="0.2"/>`;
  },

  /** Accessory: a slim wall sconce / hook rail in metal. */
  fil(w, h, m, s) {
    const cx = w / 2;
    const y = h * 0.34;
    const len = h * 0.3;
    return `
    ${shadow(cx, h * 0.76, w * 0.16, h * 0.016, 0.6)}
    <circle cx="${cx}" cy="${y}" r="${w * 0.035}" fill="url(#${m})"/>
    <circle cx="${cx}" cy="${y}" r="${w * 0.035}" fill="${s}" opacity="0.25"/>
    <rect x="${cx - 2}" y="${y}" width="4" height="${len}" fill="url(#${m})"/>
    <path d="M ${cx} ${y + len} q 0 ${h * 0.06} ${w * 0.09} ${h * 0.06}" fill="none" stroke="url(#${m})" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${cx + w * 0.09}" cy="${y + len + h * 0.06}" r="${w * 0.018}" fill="${s}"/>`;
  },
};

/* ==========================================================================
   Catalogue — products, their colourways and scene treatment
   ========================================================================== */

const PRODUCTS = [
  { slug: "eclipse", shape: "eclipse", wall: "chalk", colors: ["ivoire", "sable", "noir", "noyer"] },
  { slug: "atelier", shape: "atelier", wall: "ash", colors: ["chene", "marbre", "beton", "noir"] },
  { slug: "ligne", shape: "ligne", wall: "clay", colors: ["noyer", "ivoire", "noir"] },
  { slug: "horizon", shape: "horizon", wall: "sage", colors: ["lin", "sable", "argile", "sauge"] },
  { slug: "forma", shape: "forma", wall: "ink", colors: ["laiton", "marbre", "noir", "travertin"] },
  { slug: "meridien", shape: "meridien", wall: "chalk", colors: ["chene", "noyer", "marbre"] },
  { slug: "cadre", shape: "cadre", wall: "ash", colors: ["chene", "noir", "ivoire"] },
  { slug: "galet", shape: "galet", wall: "clay", colors: ["lin", "argile", "sauge", "sable"] },
  { slug: "onde", shape: "onde", wall: "chalk", colors: ["travertin", "chene", "noir"] },
  { slug: "sablier", shape: "sablier", wall: "ink", colors: ["travertin", "laiton", "marbre"] },
  { slug: "commode", shape: "tiroir", wall: "ash", colors: ["noyer", "ivoire", "chene"] },
  { slug: "fil", shape: "fil", wall: "ink", colors: ["laiton", "noir"] },
];

const W = 1600;
const H = 2000; // 4:5 portrait — the editorial product ratio

let seed = 11;
const nextSeed = () => (seed = (seed * 7 + 13) % 97);

/** One product colourway on its studio stage. */
function productScene(product, colorKey, variantIndex) {
  const s = nextSeed();
  const defs =
    sceneDefs(product.wall, W, H, s) + materialPattern("mat", colorKey, s, W, H);
  const finishSpec = FINISHES[colorKey] ?? FINISHES.chene;
  const body = `
  ${stage(W, H, 0.74)}
  ${zoom(shapes[product.shape](W, H, "mat", finishSpec.shade), W, H, 0.74, 1.42)}
  ${finish(W, H)}`;
  write(`products/${product.slug}-${colorKey}.svg`, svg(W, H, defs, body));
  return variantIndex;
}

/** A tight crop on the material itself — the "detail" shot. */
function detailScene(product, colorKey) {
  const s = nextSeed();
  const defs = materialPattern("mat", colorKey, s, W, H) + sceneDefs(product.wall, W, H, s);
  const f = FINISHES[colorKey] ?? FINISHES.chene;
  const body = `
  <rect width="${W}" height="${H}" fill="url(#mat)"/>
  <rect width="${W}" height="${H}" fill="url(#keylight)"/>
  <path d="M 0 ${H * 0.62} L ${W} ${H * 0.44} L ${W} ${H} L 0 ${H} Z" fill="${f.shade}" opacity="0.5"/>
  <path d="M 0 ${H * 0.62} L ${W} ${H * 0.44}" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2" fill="none"/>
  ${finish(W, H)}`;
  write(`products/${product.slug}-detail.svg`, svg(W, H, defs, body));
}

/** The piece placed in a room — wider crop, more air, a horizon and a rug. */
function lifestyleScene(product, colorKey) {
  const s = nextSeed();
  const defs = sceneDefs(product.wall, W, H, s) + materialPattern("mat", colorKey, s, W, H);
  const f = FINISHES[colorKey] ?? FINISHES.chene;
  const body = `
  ${stage(W, H, 0.66)}
  <rect x="${W * 0.08}" y="${H * 0.1}" width="${W * 0.26}" height="${H * 0.42}" fill="#FFFFFF" opacity="0.13"/>
  <rect x="${W * 0.08}" y="${H * 0.1}" width="${W * 0.26}" height="${H * 0.42}" fill="none" stroke="#FFFFFF" stroke-opacity="0.16"/>
  <ellipse cx="${W * 0.5}" cy="${H * 0.86}" rx="${W * 0.42}" ry="${H * 0.07}" fill="${f.shade}" opacity="0.18"/>
  ${zoom(shapes[product.shape](W, H, "mat", f.shade), W, H, 0.66, 1.28)}
  ${finish(W, H)}`;
  write(`products/${product.slug}-scene.svg`, svg(W, H, defs, body));
}

/* --- Products -------------------------------------------------------------- */
for (const product of PRODUCTS) {
  product.colors.forEach((c, i) => productScene(product, c, i));
  detailScene(product, product.colors[0]);
  lifestyleScene(product, product.colors[Math.min(1, product.colors.length - 1)]);
}

/* --- Hero + editorial (wide) ---------------------------------------------- */
const HW = 2400;
const HH = 1350;

function heroScene(name, wall, colorKey, shapeKey) {
  const s = nextSeed();
  const defs = sceneDefs(wall, HW, HH, s) + materialPattern("mat", colorKey, s, HW, HH);
  const f = FINISHES[colorKey];
  const body = `
  ${stage(HW, HH, 0.72)}
  <rect x="${HW * 0.06}" y="${HH * 0.06}" width="${HW * 0.2}" height="${HH * 0.56}" fill="#FFFFFF" opacity="0.1"/>
  <rect x="${HW * 0.78}" y="${HH * 0.12}" width="${HW * 0.14}" height="${HH * 0.48}" fill="${f.shade}" opacity="0.14"/>
  ${shapes[shapeKey](HW, HH, "mat", f.shade)}
  ${finish(HW, HH)}`;
  write(`editorial/${name}.svg`, svg(HW, HH, defs, body));
}

heroScene("hero-primary", "chalk", "travertin", "meridien");
heroScene("hero-secondary", "ink", "laiton", "forma");
heroScene("collection-tables", "chalk", "chene", "meridien");
heroScene("collection-rangements", "ash", "noyer", "ligne");
heroScene("collection-canapes", "sage", "lin", "horizon");
heroScene("collection-decoration", "ink", "travertin", "sablier");
heroScene("bespoke", "clay", "noyer", "atelier");
heroScene("atelier-craft", "ash", "chene", "cadre");

/* --- Material swatches (square, for the craftsmanship section) ------------- */
const SW = 1200;
for (const key of ["chene", "noyer", "marbre", "beton", "travertin", "lin", "laiton", "argile"]) {
  const s = nextSeed();
  const f = FINISHES[key];
  const defs = materialPattern("mat", key, s, SW, SW) + sceneDefs("chalk", SW, SW, s);
  const body = `
  <rect width="${SW}" height="${SW}" fill="url(#mat)"/>
  <rect width="${SW}" height="${SW}" fill="url(#keylight)"/>
  <rect width="${SW}" height="${SW}" fill="url(#vignette)" style="mix-blend-mode:multiply"/>
  <rect width="${SW}" height="${SW}" filter="url(#film)" opacity="0.06" style="mix-blend-mode:multiply"/>`;
  write(`materials/${key}.svg`, svg(SW, SW, defs, body));
}

/* --- Open Graph card ------------------------------------------------------- */
{
  const s = nextSeed();
  const defs = sceneDefs("chalk", 1200, 630, s) + materialPattern("mat", "travertin", s, 1200, 630);
  const body = `
  ${stage(1200, 630, 0.78)}
  ${shapes.eclipse(1200, 630, "mat", FINISHES.travertin.shade)}
  <text x="72" y="96" font-family="Georgia, serif" font-size="54" fill="#16130F" letter-spacing="6">DARI+</text>
  <text x="72" y="140" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#6D6459" letter-spacing="5">MOBILIER &amp; INTÉRIEURS</text>
  ${finish(1200, 630)}`;
  write("og-default.svg", svg(1200, 630, defs, body));
}

/* --- Favicon ---------------------------------------------------------------
   Written to src/app/, not public/. Next's file convention serves an app-dir
   icon at /icon.svg and links it automatically; a copy in public/ would claim
   the same path and Next hard-errors on the collision. */
writeFileSync(
  join(ROOT, "src", "app", "icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" fill="#16130F"/>
  <text x="32" y="43" font-family="Georgia, serif" font-size="30" fill="#F5F2EC" text-anchor="middle" letter-spacing="1">D+</text>
</svg>`,
  "utf8",
);

console.log(`✓ generated ${count + 1} assets in public/images`);
