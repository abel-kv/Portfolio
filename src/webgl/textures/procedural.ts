import {
  CanvasTexture,
  LinearFilter,
  LinearMipMapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
} from "three";

type MapSet = {
  color: Texture;
  normal: Texture;
  roughness: Texture;
};

/* -------- helpers -------- */
function mkCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.5) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = Math.floor(alpha * 255);
  }
  ctx.putImageData(img, 0, 0);
}

function polish(t: CanvasTexture, srgb = false, repeat = 1) {
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.minFilter = LinearMipMapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Convert a greyscale canvas into a tangent-space-ish normal map texture. */
function heightToNormal(src: HTMLCanvasElement, strength = 1.5): CanvasTexture {
  const w = src.width;
  const h = src.height;
  const srcCtx = src.getContext("2d")!;
  const data = srcCtx.getImageData(0, 0, w, h).data;
  const dst = mkCanvas(w);
  const dstCtx = dst.getContext("2d")!;
  const out = dstCtx.createImageData(w, h);
  const at = (x: number, y: number) => {
    const ix = ((x + w) % w) + ((y + h) % h) * w;
    return data[ix * 4];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) / 255;
      const dy = (at(x, y + 1) - at(x, y - 1)) / 255;
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      out.data[i] = (nx / len) * 127 + 128;
      out.data[i + 1] = (ny / len) * 127 + 128;
      out.data[i + 2] = (nz / len) * 127 + 128;
      out.data[i + 3] = 255;
    }
  }
  dstCtx.putImageData(out, 0, 0);
  return new CanvasTexture(dst);
}

/* -------- asphalt (cracked, wet) -------- */
export function asphaltMaps(): MapSet {
  const size = 512;

  // colour
  const cc = mkCanvas(size);
  const cctx = cc.getContext("2d")!;
  cctx.fillStyle = "#1b1d22";
  cctx.fillRect(0, 0, size, size);
  // speckled aggregate
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.6 + 0.3;
    const g = 24 + Math.floor(Math.random() * 42);
    cctx.fillStyle = `rgba(${g}, ${g}, ${g + 4}, ${Math.random() * 0.7 + 0.3})`;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }
  // oil streaks
  for (let i = 0; i < 6; i++) {
    cctx.strokeStyle = `rgba(0,0,0,${Math.random() * 0.3 + 0.1})`;
    cctx.lineWidth = Math.random() * 3 + 1;
    cctx.beginPath();
    cctx.moveTo(Math.random() * size, 0);
    cctx.bezierCurveTo(
      Math.random() * size,
      size / 3,
      Math.random() * size,
      (size * 2) / 3,
      Math.random() * size,
      size,
    );
    cctx.stroke();
  }
  noise(cctx, size, size, 0.09);

  // heightmap for cracks + roughness
  const hh = mkCanvas(size);
  const hctx = hh.getContext("2d")!;
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, size, size);
  // crack strokes
  for (let i = 0; i < 24; i++) {
    hctx.strokeStyle = `rgba(0,0,0,${Math.random() * 0.4 + 0.3})`;
    hctx.lineWidth = Math.random() * 1.2 + 0.4;
    hctx.beginPath();
    let x = Math.random() * size;
    let y = Math.random() * size;
    hctx.moveTo(x, y);
    const steps = 6 + Math.floor(Math.random() * 10);
    for (let s = 0; s < steps; s++) {
      x += (Math.random() - 0.5) * 60;
      y += (Math.random() - 0.5) * 60;
      hctx.lineTo(x, y);
    }
    hctx.stroke();
  }
  noise(hctx, size, size, 0.15);

  // roughness — wetter = lower roughness. Mostly 0.35 with puddle patches at 0.08.
  const rc = mkCanvas(size);
  const rctx = rc.getContext("2d")!;
  rctx.fillStyle = "#59595b"; // ~0.35
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 10; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 90 + 30;
    const g = rctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(14,14,14,0.9)");
    g.addColorStop(1, "rgba(89,89,91,0)");
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();
  }
  noise(rctx, size, size, 0.08);

  return {
    color: polish(new CanvasTexture(cc), true, 8),
    normal: polish(heightToNormal(hh, 1.1), false, 8),
    roughness: polish(new CanvasTexture(rc), false, 8),
  };
}

/* -------- mud on bus -------- */
export function busMudMaps(): MapSet {
  const size = 256;

  const cc = mkCanvas(size);
  const cctx = cc.getContext("2d")!;
  cctx.fillStyle = "#2b2e34";
  cctx.fillRect(0, 0, size, size);
  // base paint
  const grad = cctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "rgba(46,54,66,1)");
  grad.addColorStop(1, "rgba(22,22,24,1)");
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, size, size);
  // mud splatter along bottom half
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = size * 0.45 + Math.random() * size * 0.55;
    const r = Math.random() * 6 + 1;
    cctx.fillStyle = `rgba(${60 + Math.random() * 30},${44 + Math.random() * 20},${
      30 + Math.random() * 18
    },${Math.random() * 0.55 + 0.15})`;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }
  noise(cctx, size, size, 0.07);

  const hh = mkCanvas(size);
  const hctx = hh.getContext("2d")!;
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, size, size);
  noise(hctx, size, size, 0.2);

  const rc = mkCanvas(size);
  const rctx = rc.getContext("2d")!;
  rctx.fillStyle = "#555558"; // somewhat glossy wet metal
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * size;
    const y = size * 0.5 + Math.random() * size * 0.5;
    rctx.fillStyle = `rgba(${150 + Math.random() * 60},${150 + Math.random() * 60},${
      150 + Math.random() * 60
    },${Math.random() * 0.4})`;
    rctx.beginPath();
    rctx.arc(x, y, Math.random() * 5 + 1, 0, Math.PI * 2);
    rctx.fill();
  }
  noise(rctx, size, size, 0.1);

  return {
    color: polish(new CanvasTexture(cc), true, 1),
    normal: polish(heightToNormal(hh, 0.9), false, 1),
    roughness: polish(new CanvasTexture(rc), false, 1),
  };
}

/* -------- rusted metal -------- */
export function rustMaps(): MapSet {
  const size = 256;

  const cc = mkCanvas(size);
  const cctx = cc.getContext("2d")!;
  cctx.fillStyle = "#3a2822";
  cctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.8 + 0.4;
    const hue = 12 + Math.random() * 18;
    cctx.fillStyle = `hsla(${hue}, ${50 + Math.random() * 30}%, ${10 + Math.random() * 25}%, ${
      Math.random() * 0.6 + 0.3
    })`;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }
  noise(cctx, size, size, 0.09);

  const hh = mkCanvas(size);
  const hctx = hh.getContext("2d")!;
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, size, size);
  noise(hctx, size, size, 0.28);

  const rc = mkCanvas(size);
  const rctx = rc.getContext("2d")!;
  rctx.fillStyle = "#b3b3b5"; // rough
  rctx.fillRect(0, 0, size, size);
  noise(rctx, size, size, 0.2);

  return {
    color: polish(new CanvasTexture(cc), true, 1),
    normal: polish(heightToNormal(hh, 1.2), false, 1),
    roughness: polish(new CanvasTexture(rc), false, 1),
  };
}
