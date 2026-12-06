import * as THREE from 'three';
import friedSamosaCrustUrl from '../assets/images/fried_samosa_crust_1796500399323.jpg';
import indianClothingFabricUrl from '../assets/images/indian_clothing_fabric_sheet_1796502136875.jpg';
import indianTreeFoliageBarkUrl from '../assets/images/indian_tree_foliage_bark_1796502134369.jpg';
import indianWallPlasterUrl from '../assets/images/indian_wall_plaster_1796500397172.jpg';
import indianWoodCartUrl from '../assets/images/indian_wood_cart_1796500399215.jpg';
import modernIndianTowerUrl from '../assets/images/modern_indian_tower_facade_1796502136258.jpg';
import rollingShopShutterUrl from '../assets/images/rolling_shop_shutter_1796500398223.jpg';
import shopInteriorsSheetUrl from '../assets/images/shop_interiors_sheet_1796502133922.jpg';
import texDhabaInteriorUrl from '../assets/images/tex_dhaba_interior_wall_1796510647954.jpg';
import texHalwaiMithaiUrl from '../assets/images/tex_halwai_mithai_wall_1796510646590.jpg';
import texKiranaShelvesUrl from '../assets/images/tex_kirana_shop_shelves_1796510651999.jpg';

export interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const PHOTO_ASSET_URLS = {
  footpathTiles: '/assets/aistudio/Indian_Footpath_Tiles__Seamless_Top-Down_Texture__91af801f.png',
  asphaltRoad: '/assets/aistudio/Indian_City_Asphalt_Road__Seamless_Top-Down_Texture__6b0fd07d.png',
  bazaarFacade: '/assets/aistudio/Midtown_Indian_Bazaar_Shopfronts__Flat_Straight-On_Facade__8c84e0b2.png',
  stripedAwning: '/assets/aistudio/Blue-Yellow_Striped_Tarpaulin_Awning_Fabric__Seamless_Flat_Texture__c29d142b.png',
  foodShowcase: '/assets/aistudio/Thela_Glass_Food_Showcase_Sheet__Flat_Front_View__2ff3fa03.png',
  indianWallPlaster: indianWallPlasterUrl,
  rollingShopShutter: rollingShopShutterUrl,
  indianWoodCart: indianWoodCartUrl,
  friedSamosaCrust: friedSamosaCrustUrl,
  shopInteriorsSheet: shopInteriorsSheetUrl,
  treeFoliageBark: indianTreeFoliageBarkUrl,
  modernTowerFacade: modernIndianTowerUrl,
  clothingFabricSheet: indianClothingFabricUrl,
  halwaiMithaiWall: texHalwaiMithaiUrl,
  dhabaInteriorWall: texDhabaInteriorUrl,
  kiranaShopShelves: texKiranaShelvesUrl,
} as const;

const loadedImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadPhotoAsset(url: string): Promise<HTMLImageElement> {
  const existing = loadedImageCache.get(url);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  loadedImageCache.set(url, p);
  return p;
}

/** Generate a clean grayscale bump canvas from an albedo canvas for realistic PBR relief */
function bakeLuminanceBump(srcCanvas: HTMLCanvasElement, dstCanvas: HTMLCanvasElement, contrast = 1.35): void {
  const w = dstCanvas.width;
  const h = dstCanvas.height;
  const bCtx = dstCanvas.getContext('2d')!;
  bCtx.drawImage(srcCanvas, 0, 0, w, h);
  const imgData = bCtx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = Math.max(0, Math.min(255, Math.round((lum - 128) * contrast + 128)));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  bCtx.putImageData(imgData, 0, 0);
}

function finishTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** High-detail oak parquet hardwood floor with realistic plank seams, fiber variation & bump */
export function createHardwoodTextureSet(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#3f2615';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = ((row * 163) % 256);
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const v = (row * 13 + col * 23 + 60) % 28;
      const r = 92 + v;
      const g = 58 + Math.floor(v * 0.68);
      const b = 34 + Math.floor(v * 0.42);

      const plankGrad = ctx.createLinearGradient(x, y, x + 256, y + plankH);
      plankGrad.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
      plankGrad.addColorStop(0.5, `rgb(${r + 8}, ${g + 5}, ${b + 3})`);
      plankGrad.addColorStop(1, `rgb(${r - 6}, ${g - 4}, ${b - 2})`);
      ctx.fillStyle = plankGrad;
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);

      bCtx.fillStyle = `rgb(${165 + Math.floor(v * 0.5)}, ${165 + Math.floor(v * 0.5)}, ${165 + Math.floor(v * 0.5)})`;
      bCtx.fillRect(x + 2, y + 2, 252, plankH - 4);

      // Fine organic wood grain fibers
      for (let gLine = 4; gLine < plankH - 4; gLine += 5) {
        const wave = ((row + col + gLine) % 3 === 0 ? 3.5 : -2.5);
        ctx.strokeStyle = gLine % 10 === 0 ? 'rgba(26, 13, 5, 0.28)' : 'rgba(130, 86, 48, 0.14)';
        ctx.lineWidth = gLine % 10 === 0 ? 1.5 : 1.0;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + gLine);
        ctx.bezierCurveTo(x + 85, y + gLine + wave, x + 170, y + gLine - wave, x + 253, y + gLine);
        ctx.stroke();

        bCtx.strokeStyle = 'rgba(105, 105, 105, 0.4)';
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(x + 3, y + gLine);
        bCtx.bezierCurveTo(x + 85, y + gLine + wave, x + 170, y + gLine - wave, x + 253, y + gLine);
        bCtx.stroke();
      }
    }
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, 3, 3),
    bumpMap: finishTex(cBump, false, maxAnisotropy, 3, 3),
  };
}

/** Rich walnut/teak furniture woodgrain with realistic pores & bump */
export function createWalnutTextureSet(
  maxAnisotropy: number,
  baseR = 78,
  baseG = 47,
  baseB = 27
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, `rgb(${baseR + 8}, ${baseG + 5}, ${baseB + 3})`);
  grad.addColorStop(0.5, `rgb(${baseR}, ${baseG}, ${baseB})`);
  grad.addColorStop(1, `rgb(${baseR - 8}, ${baseG - 5}, ${baseB - 3})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 512, 512);

  for (let y = 2; y < 512; y += 4) {
    const wave = Math.sin(y * 0.045) * 6;
    ctx.strokeStyle = y % 12 === 0 ? 'rgba(24, 12, 5, 0.34)' : 'rgba(135, 92, 58, 0.12)';
    ctx.lineWidth = y % 12 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
    ctx.stroke();

    bCtx.strokeStyle = y % 12 === 0 ? 'rgba(55,55,55,0.5)' : 'rgba(170,170,170,0.25)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
    bCtx.stroke();
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, 1, 1),
    bumpMap: finishTex(cBump, false, maxAnisotropy, 1, 1),
  };
}

/** Tactile diamond-stitched quilted comforter/duvet texture + deep seam bump map */
export function createQuiltedFabricSet(
  maxAnisotropy: number,
  baseHex = '#2a3d52',
  stitchHex = '#1b2838'
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle woven linen threads
  for (let i = 0; i < 512; i += 3) {
    ctx.fillStyle = i % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(i, 0, 1, 512);
    ctx.fillRect(0, i, 512, 1);
  }

  // Puffed quilted diamond channels
  const step = 64;
  ctx.strokeStyle = stitchHex;
  ctx.lineWidth = 2.5;
  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 6;

  for (let i = -512; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.moveTo(i + 512, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + 512, 512);
    bCtx.moveTo(i + 512, 0);
    bCtx.lineTo(i, 512);
    bCtx.stroke();
  }

  // Soft cotton fold shadows across the duvet
  const foldGrad = ctx.createLinearGradient(0, 0, 0, 512);
  foldGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  foldGrad.addColorStop(0.28, 'rgba(0,0,0,0.08)');
  foldGrad.addColorStop(0.55, 'rgba(255,255,255,0.06)');
  foldGrad.addColorStop(0.85, 'rgba(0,0,0,0.12)');
  foldGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, 512, 512);

  return {
    map: finishTex(cColor, true, maxAnisotropy, 2, 2),
    bumpMap: finishTex(cBump, false, maxAnisotropy, 2, 2),
  };
}

/** Crisp woven cotton bedsheet & pillow fabric texture */
export function createLinenTextureSet(
  maxAnisotropy: number,
  baseHex = '#efeae0'
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 256;
  cColor.height = cBump.height = 256;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 256; i += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.025)';
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);

    bCtx.fillStyle = i % 8 === 0 ? '#a8a8a8' : '#787878';
    bCtx.fillRect(i, 0, 1, 256);
    bCtx.fillRect(0, i, 256, 1);
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, 3, 3),
    bumpMap: finishTex(cBump, false, maxAnisotropy, 3, 3),
  };
}

/** Matte architectural wall plaster with subtle tonal depth & micro-grain bump */
export function createPlasterTextureSet(
  maxAnisotropy: number,
  baseHex = '#d8cec0'
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 256;
  cColor.height = cBump.height = 256;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Subtle vertical ambient shading (warmer upper wall, slightly deeper near floor)
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0, 'rgba(255,248,235,0.08)');
  vGrad.addColorStop(0.7, 'rgba(0,0,0,0)');
  vGrad.addColorStop(1, 'rgba(20,14,10,0.12)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.03)' : 'rgba(30,22,15,0.035)';
    ctx.fillRect(x, y, 3, 3);

    bCtx.fillStyle = bright ? 'rgba(185,185,185,0.22)' : 'rgba(85,85,85,0.22)';
    bCtx.fillRect(x, y, 3, 3);
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, 2, 2),
    bumpMap: finishTex(cBump, false, maxAnisotropy, 2, 2),
  };
}

/** Realistic backlit mechanical keyboard with dark PBT keycaps & subtle amber-cyan glow */
export function createKeyboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Soft RGB underglow plate
  const glow = ctx.createLinearGradient(0, 0, 512, 0);
  glow.addColorStop(0, '#0ea5e9');
  glow.addColorStop(0.5, '#f59e0b');
  glow.addColorStop(1, '#fb7185');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 192);

  // Dark aluminum bezel frame
  ctx.strokeStyle = '#181b22';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 182);

  const rows = [
    { y: 16, h: 24, keys: 15 },
    { y: 48, h: 26, keys: 14 },
    { y: 82, h: 26, keys: 13 },
    { y: 116, h: 26, keys: 12 },
    { y: 150, h: 26, keys: 8 },
  ];

  rows.forEach((row, rIdx) => {
    const pad = 16;
    const availW = 512 - pad * 2;
    const gap = 5;
    let cx = pad;
    for (let k = 0; k < row.keys; k++) {
      let kw = (availW - gap * (row.keys - 1)) / row.keys;
      if (rIdx === 4 && k === 3) kw = 168; // Spacebar
      else if (rIdx === 4) kw = (availW - 168 - gap * (row.keys - 1)) / (row.keys - 1);

      const isAccent = (rIdx === 0 && k === 0) || (rIdx === 2 && k === row.keys - 1);
      ctx.fillStyle = isAccent ? '#b45309' : '#1b1f27';
      ctx.fillRect(cx, row.y, kw, row.h);

      // Keycap top bevel sheen
      ctx.fillStyle = isAccent ? '#d97706' : '#262b36';
      ctx.fillRect(cx + 2, row.y + 2, kw - 4, row.h - 6);

      // Tiny keycap legend dot/dash
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(cx + 6, row.y + 7, Math.min(10, kw * 0.35), 2);

      cx += kw + gap;
    }
  });

  return finishTex(canvas, true, maxAnisotropy);
}

/** High-resolution 1024x576 Video Editing Suite & Brand Offers Desktop Monitor UI */
export function createMonitorScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d')!;

  // Dark pro NLE workspace background
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, 1024, 576);

  // Top macOS/Pro App Menu Bar
  ctx.fillStyle = '#161b25';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.arc(20, 17, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(40, 17, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(60, 17, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ChaatCut Studio Pro 4K  —  Episode_04_OldDelhi_Final.proj', 92, 22);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px monospace';
  ctx.fillText('60 FPS · 4K HDR · 06:45 PM', 810, 22);

  // Left Project Media Bin
  ctx.fillStyle = '#131720';
  ctx.fillRect(14, 46, 210, 316);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('MEDIA CLIPS', 28, 72);
  const clips = ['CAM_A_PaniPuri.mov', 'CAM_B_VendorJoke.mov', 'AUDIO_LaughTrack.wav', 'BROLL_Sizzle4K.mov', 'THUMB_Final.png'];
  clips.forEach((c, i) => {
    ctx.fillStyle = i === 0 ? '#1f2937' : '#181d28';
    ctx.fillRect(24, 86 + i * 50, 190, 40);
    ctx.fillStyle = i === 0 ? '#f59e0b' : '#38bdf8';
    ctx.fillRect(24, 86 + i * 50, 5, 40);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.fillText(c, 38, 111 + i * 50);
  });

  // Center 4K Video Preview Viewport (Steaming Street Food Frame!)
  ctx.fillStyle = '#090b10';
  ctx.fillRect(236, 46, 512, 316);
  const previewGrad = ctx.createLinearGradient(246, 56, 738, 326);
  previewGrad.addColorStop(0, '#3f1d14');
  previewGrad.addColorStop(0.55, '#9a3412');
  previewGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = previewGrad;
  ctx.fillRect(246, 56, 492, 266);

  // Stylized warm street food preview bokeh & plate
  ctx.fillStyle = 'rgba(255, 220, 140, 0.25)';
  for (let b = 0; b < 8; b++) {
    ctx.beginPath();
    ctx.arc(290 + b * 62, 110 + (b % 3) * 28, 18 + (b % 3) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1e1b18';
  ctx.beginPath();
  ctx.ellipse(492, 255, 130, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(492, 245, 95, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111318';
  ctx.fillRect(262, 72, 136, 26);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('● 4K RAW PREVIEW', 274, 90);

  // Playback Controls bar
  ctx.fillStyle = '#181d27';
  ctx.fillRect(246, 328, 492, 28);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('00:08:14:22     ◀◀   ▶   ▶▶     100%  REC', 345, 347);

  // Right Panel: LIVE BRAND COLLAB INBOX
  ctx.fillStyle = '#131720';
  ctx.fillRect(760, 46, 250, 316);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('BRAND OFFERS INBOX', 776, 74);

  const cards = [
    { name: 'Raju Chaat Corner', tag: 'NEW COLLAB', col: '#f59e0b' },
    { name: 'Sharma Butter Pav', tag: 'HOT LEAD', col: '#34d399' },
    { name: 'Royal Tandoor Hub', tag: 'VIP OFFER', col: '#38bdf8' },
  ];
  cards.forEach((card, i) => {
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(774, 92 + i * 72, 222, 60);
    ctx.fillStyle = card.col;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(card.tag, 786, 112 + i * 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(card.name, 786, 136 + i * 72);
  });

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(774, 314, 222, 34);
  ctx.fillStyle = '#111318';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('PRESS INTERACT TO OPEN', 802, 336);

  // Bottom Multi-Track Video & Audio Timeline
  ctx.fillStyle = '#11151e';
  ctx.fillRect(14, 374, 996, 188);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < 1000; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 374);
    ctx.lineTo(gx, 562);
    ctx.stroke();
  }

  // Video & Audio timeline bars
  const tracks = [
    { y: 396, blocks: [[30, 260, '#2563eb'], [298, 220, '#3b82f6'], [526, 380, '#2563eb']] },
    { y: 438, blocks: [[110, 140, '#d97706'], [420, 260, '#f59e0b'], [720, 180, '#d97706']] },
    { y: 480, blocks: [[30, 880, '#059669']] },
    { y: 520, blocks: [[30, 410, '#7c3aed'], [455, 420, '#8b5cf6']] },
  ] as const;

  tracks.forEach((tr) => {
    tr.blocks.forEach(([bx, bw, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx, tr.y, bw, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx, tr.y, bw, 4);
    });
  });

  // Red playhead vertical scrubber line
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(468, 374);
  ctx.lineTo(468, 562);
  ctx.stroke();

  return finishTex(canvas, true, maxAnisotropy);
}

/** Vertical Secondary Monitor: Channel Analytics & Live Fan Comments */
export function createSecondaryMonitorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f131b';
  ctx.fillRect(0, 0, 320, 512);

  ctx.fillStyle = '#181e2a';
  ctx.fillRect(14, 14, 292, 145);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CREATOR ANALYTICS', 28, 42);

  // Growth chart line
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, 138);
  ctx.lineTo(84, 122);
  ctx.lineTo(138, 126);
  ctx.lineTo(192, 92);
  ctx.lineTo(244, 78);
  ctx.lineTo(288, 52);
  ctx.stroke();

  ctx.fillStyle = '#181e2a';
  ctx.fillRect(14, 174, 292, 324);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('LIVE FAN COMMENTS', 28, 202);

  const msgs = [
    '@DelhiFoodie: Bhaiya mast joke!',
    '@PriyaVlogs: Chutney recipe pls',
    '@Rohan99: Viral hone wala hai!',
    '@ChaatLover: Next Chandni Chowk!',
    '@Karan_YT: Full comedy gold 😂',
    '@NehaEats: Subscribed instantly!',
  ];
  msgs.forEach((m, i) => {
    ctx.fillStyle = '#1f2636';
    ctx.fillRect(26, 218 + i * 44, 268, 34);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.fillText(m, 36, 240 + i * 44);
  });

  return finishTex(canvas, true, maxAnisotropy);
}

/** Framed Wall Art / Creator Photography Poster */
export function createWallPosterTexture(
  maxAnisotropy: number,
  title: string,
  accentA: string,
  accentB: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f4efe6';
  ctx.fillRect(0, 0, 256, 340);

  const grad = ctx.createLinearGradient(20, 20, 236, 250);
  grad.addColorStop(0, accentA);
  grad.addColorStop(1, accentB);
  ctx.fillStyle = grad;
  ctx.fillRect(22, 22, 212, 242);

  // Stylized warm graphic sun/arch motif
  ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
  ctx.beginPath();
  ctx.arc(128, 122, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(22, 264);
  ctx.lineTo(86, 175);
  ctx.lineTo(148, 228);
  ctx.lineTo(192, 165);
  ctx.lineTo(234, 264);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 302);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Detailed Jaipur/Persian woven area rug with fringe & geometric motifs */
export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#682419';
  ctx.fillRect(0, 0, 512, 512);

  // Outer intricate borders
  ctx.strokeStyle = '#d49a47';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 472);

  ctx.strokeStyle = '#efe2ca';
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 436, 436);

  ctx.strokeStyle = '#204051';
  ctx.lineWidth = 18;
  ctx.strokeRect(58, 58, 396, 396);

  // Corner ornaments
  ctx.fillStyle = '#d49a47';
  for (const cx of [90, 422]) {
    for (const cy of [90, 422]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Central Persian medallion
  ctx.fillStyle = '#1e3a4c';
  ctx.beginPath();
  ctx.moveTo(256, 108);
  ctx.lineTo(382, 256);
  ctx.lineTo(256, 404);
  ctx.lineTo(130, 256);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#e7c68b';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(256, 162);
  ctx.lineTo(332, 256);
  ctx.lineTo(256, 350);
  ctx.lineTo(180, 256);
  ctx.closePath();
  ctx.fill();

  // Woven carpet micro-texture noise
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 512, 1);
  }

  return finishTex(canvas, true, maxAnisotropy);
}

/** Realistic Sunset City Skyline seen through the Bedroom Window */
export function createWindowViewTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#1a2749');
  sky.addColorStop(0.38, '#5f3b58');
  sky.addColorStop(0.74, '#d97848');
  sky.addColorStop(1, '#ffd080');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // Glowing golden setting sun near horizon
  const sunGlow = ctx.createRadialGradient(340, 175, 8, 340, 175, 110);
  sunGlow.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
  sunGlow.addColorStop(0.35, 'rgba(255, 190, 105, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 256);

  // Soft evening clouds
  ctx.fillStyle = 'rgba(255, 210, 165, 0.25)';
  ctx.beginPath();
  ctx.ellipse(140, 84, 96, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(360, 62, 118, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Distant hazy skyline layer
  ctx.fillStyle = 'rgba(38, 34, 52, 0.65)';
  for (let i = 0; i < 14; i++) {
    const h = 75 + ((i * 37) % 85);
    ctx.fillRect(i * 38, 256 - h, 34, h);
  }

  // Foreground apartment silhouettes with lit warm windows
  const heights = [96, 134, 82, 152, 112, 92, 144, 120, 88, 138, 102];
  let bx = 0;
  heights.forEach((h, i) => {
    const bw = 48;
    ctx.fillStyle = i % 2 === 0 ? '#161924' : '#1e2230';
    ctx.fillRect(bx, 256 - h, bw - 2, h);

    ctx.fillStyle = '#fde68a';
    for (let wy = 256 - h + 14; wy < 244; wy += 16) {
      for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
        if ((wx + wy + i * 7) % 3 !== 0) {
          ctx.fillRect(wx, wy, 6, 8);
        }
      }
    }
    bx += bw;
  });

  return finishTex(canvas, true, maxAnisotropy);
}

export function createAsphaltTextureSet(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  const drawRoadMarkings = () => {
    // Subtle dark rubber tire wear channels
    ctx.fillStyle = 'rgba(10, 12, 16, 0.22)';
    ctx.fillRect(114, 0, 68, 512);
    ctx.fillRect(330, 0, 68, 512);

    // Authentic Indian dashed yellow highway centerline (slightly weathered)
    ctx.fillStyle = 'rgba(234, 179, 44, 0.88)';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(250, y, 12, 48);
    }

    // Crisp faded white road shoulder edge lines
    ctx.fillStyle = 'rgba(235, 238, 245, 0.34)';
    ctx.fillRect(18, 0, 7, 512);
    ctx.fillRect(487, 0, 7, 512);
  };

  // Immediate procedural fallback before image decode finishes (~10ms)
  ctx.fillStyle = '#2b2e35';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#757575';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const v = 34 + (i % 24);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }
  drawRoadMarkings();

  const mapTex = finishTex(cColor, true, maxAnisotropy, 1, 14);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 1, 14);

  // Progressively upgrade with real photorealistic Indian asphalt texture (cropped core = zero edge frame or watermark!)
  loadPhotoAsset(PHOTO_ASSET_URLS.asphaltRoad)
    .then((img) => {
      const sx = Math.round(img.width * 0.16);
      const sy = Math.round(img.height * 0.16);
      const sw = Math.round(img.width * 0.68);
      const sh = Math.round(img.height * 0.68);
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);
      // Slight darkening so asphalt stays rich under sunny Indian daylight
      ctx.fillStyle = 'rgba(18, 21, 27, 0.24)';
      ctx.fillRect(0, 0, 512, 512);
      bakeLuminanceBump(cColor, cBump, 1.5);
      drawRoadMarkings();
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {
      // Keep procedural fallback silently
    });

  return { map: mapTex, bumpMap: bumpTex };
}

/** Pure seamless gravel asphalt texture (no lane markings) for 12m x 12m road intersections */
export function createIntersectionAsphaltTexture(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, 2, 2);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 2, 2);

  loadPhotoAsset(PHOTO_ASSET_URLS.asphaltRoad)
    .then((img) => {
      const sx = Math.round(img.width * 0.16);
      const sy = Math.round(img.height * 0.16);
      const sw = Math.round(img.width * 0.68);
      const sh = Math.round(img.height * 0.68);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);
      ctx.fillStyle = 'rgba(18, 21, 27, 0.24)';
      ctx.fillRect(0, 0, 512, 512);
      bakeLuminanceBump(cColor, cBump, 1.5);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Photorealistic Indian terracotta & sandstone weathered footpath tiles + matching grout bump map */
export function createSidewalkTextureSet(maxAnisotropy: number, repeatX = 6, repeatY = 6): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#735a4b';
  ctx.fillRect(0, 0, 512, 512);
  const tile = 128;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const shade = 132 + ((x + y) % 24);
      ctx.fillStyle = `rgb(${shade + 18}, ${shade - 4}, ${shade - 22})`;
      ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
    }
  }
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, repeatX, repeatY);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, repeatX, repeatY);

  loadPhotoAsset(PHOTO_ASSET_URLS.footpathTiles)
    .then((img) => {
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);
      // Cleanly patch out only the tiny bottom-right corner sparkle while keeping all 4 tile edges 100% seamless!
      ctx.drawImage(cColor, 40, 444, 62, 62, 446, 446, 62, 62);
      bakeLuminanceBump(cColor, cBump, 1.45);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

export function createSidewalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createSidewalkTextureSet(maxAnisotropy, 5, 22).map;
}

export function createWoodTexture(
  maxAnisotropy: number,
  baseHex = '#6e4527',
  grainHex = '#4d2e18'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  ctx.lineWidth = 2;
  for (let y = 8; y < 256; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 3, 170, y - 3, 256, y);
    ctx.stroke();
  }

  return finishTex(canvas, true, maxAnisotropy);
}

/** Photorealistic weathered Indian striped canvas tarpaulin awning + cloth crease bump map */
export function createPhotoAwningTextureSet(
  maxAnisotropy: number,
  tintOverlay?: string
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  const stripeW = 64;
  for (let x = 0; x < 512; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#3b526e' : '#c69943';
    ctx.fillRect(x, 0, stripeW, 512);
  }
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, 1, 1);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 1, 1);

  loadPhotoAsset(PHOTO_ASSET_URLS.stripedAwning)
    .then((img) => {
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);
      // Cleanly patch tiny bottom-right sparkle using the identical stripe right above it
      ctx.drawImage(cColor, 444, 380, 68, 68, 444, 444, 68, 68);
      if (tintOverlay) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = tintOverlay;
        ctx.fillRect(0, 0, 512, 512);
        ctx.restore();
      }
      bakeLuminanceBump(cColor, cBump, 1.65);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Photorealistic lit glass thela food showcase (bun maska, crispy samosas, golgappa puris, kulhads, coriander) */
export function createFoodShowcaseTextureSet(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const cColor = document.createElement('canvas');
  const cEmissive = document.createElement('canvas');
  cColor.width = cEmissive.width = 512;
  cColor.height = cEmissive.height = 256;
  const ctx = cColor.getContext('2d')!;
  const eCtx = cEmissive.getContext('2d')!;

  // Immediate appetizing warm fallback
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a3a1d');
  grad.addColorStop(0.5, '#925420');
  grad.addColorStop(1, '#3b2412');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  eCtx.fillStyle = '#332010';
  eCtx.fillRect(0, 0, 512, 256);

  const mapTex = finishTex(cColor, true, maxAnisotropy);
  const emissiveTex = finishTex(cEmissive, true, maxAnisotropy);

  loadPhotoAsset(PHOTO_ASSET_URLS.foodShowcase)
    .then((img) => {
      // Crop cleanly inside the lit glass display case (zero bottom steel lip or corner watermark!)
      const sx = Math.round(img.width * 0.025);
      const sy = Math.round(img.height * 0.085);
      const sw = Math.round(img.width * 0.95);
      const sh = Math.round(img.height * 0.77);
      ctx.clearRect(0, 0, 512, 256);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 256);

      // Soft warm emissive copy so snacks glow realistically under the interior tube light at dusk/night
      eCtx.clearRect(0, 0, 512, 256);
      eCtx.drawImage(cColor, 0, 0, 512, 256);
      eCtx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      eCtx.fillRect(0, 0, 512, 256);

      mapTex.needsUpdate = true;
      emissiveTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, emissiveMap: emissiveTex };
}

export function createAwningTexture(
  maxAnisotropy: number,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? colorA : colorB;
    ctx.fillRect(x, 0, stripeW, 256);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }

  return finishTex(canvas, true, maxAnisotropy);
}

export function createSignboardTexture(
  maxAnisotropy: number,
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 160);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#12141a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 26), 256, 62);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.slice(0, 32), 256, 114);

  return finishTex(canvas, true, maxAnisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Lush organic grass lawn texture for house garden & central city park */
export function createLawnTextureSet(maxAnisotropy: number, repeat = 4): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 256;
  cColor.height = cBump.height = 256;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#2d5a2e';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 75 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.48)}, ${g}, ${Math.floor(g * 0.44)})`;
    ctx.fillRect(x, y, 2, 4);

    const b = 85 + Math.floor(Math.random() * 110);
    bCtx.fillStyle = `rgb(${b},${b},${b})`;
    bCtx.fillRect(x, y, 2, 4);
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, repeat, repeat),
    bumpMap: finishTex(cBump, false, maxAnisotropy, repeat, repeat),
  };
}

/** Interlocking stone driveway & garden courtyard pavers */
export function createPavingTextureSet(maxAnisotropy: number, repeatX = 4, repeatY = 5): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 256;
  cColor.height = cBump.height = 256;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#3c3834';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, 256, 256);

  const w = 64;
  const h = 32;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const shade = 112 + ((row * 17 + col * 23 + 40) % 26);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 3}, ${shade - 4})`;
      ctx.fillRect(col * w + off + 2, row * h + 2, w - 4, h - 4);
      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(col * w + off + 2, row * h + 2, w - 4, h - 4);
    }
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy, repeatX, repeatY),
    bumpMap: finishTex(cBump, false, maxAnisotropy, repeatX, repeatY),
  };
}

/** Illuminated evening GTA-style city building facade with warm lit & dark glass windows */
export function createBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#272c38';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle concrete floor ledges
  ctx.fillStyle = '#1b1f29';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 256, 6);
  }

  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 12 + col * 40;
      const wy = 10 + row * 32;
      const hash = (row * 19 + col * 37) % 11;
      if (hash < 4) {
        ctx.fillStyle = hash % 2 === 0 ? '#ffd88a' : '#ffe8b5';
      } else if (hash === 5) {
        ctx.fillStyle = '#7dd3fc';
      } else {
        ctx.fillStyle = '#151924';
      }
      ctx.fillRect(wx, wy, 28, 18);
    }
  }

  return finishTex(canvas, true, maxAnisotropy, 1, 1);
}

/** Living Room 65" 4K Smart TV Screen */
export function createSmartTvTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.55, '#7c2d12');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(24, 185, 464, 78);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('TRENDING ON FOODTUBE INDIA', 40, 214);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Top 10 Hidden Street Chaat Spots!', 40, 246);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Realistic organic dappled foliage canopy texture for multi-tier Indian Neem & Ashoka trees */
export function createFoliageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#25522c';
  ctx.fillRect(0, 0, 256, 256);

  // Layered leafy clusters with sunlight dapples & deep canopy shadows
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 131 + Math.floor(i / 7) * 19) % 256;
    const r = 6 + (i % 10);
    const tone = i % 5;
    if (tone === 0) ctx.fillStyle = 'rgba(20, 48, 22, 0.72)';
    else if (tone === 1) ctx.fillStyle = 'rgba(42, 92, 46, 0.72)';
    else if (tone === 2) ctx.fillStyle = 'rgba(64, 122, 54, 0.62)';
    else if (tone === 3) ctx.fillStyle = 'rgba(94, 146, 62, 0.45)';
    else ctx.fillStyle = 'rgba(28, 66, 32, 0.7)';

    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.58, ((i % 6) * Math.PI) / 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishTex(canvas, true, maxAnisotropy, 2, 2);
}

/** Authentic Indian yellow-and-black painted roadside footpath curb blocks */
export function createIndianCurbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#eab308' : '#1c2026';
    ctx.fillRect(i * 64, 0, 64, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(i * 64, 48, 64, 16);
    ctx.fillRect(i * 64, 0, 3, 64);
  }

  return finishTex(canvas, true, maxAnisotropy, 6, 1);
}

/**
 * Photorealistic Indian 2-3 storey Midtown Bazaar Shopfront Facade
 * Powered by the user's real Indian Bazaar elevation ("श्री टेक्सटाइल्स", "MOBILE REPAIR", "डॉ. कपूर क्लिनिक",
 * ornate green iron upper balconies & outdoor AC units) with auto-extracted Night Shop Glow emissiveMap!
 */
export function createIndianMarketFacadeTexture(
  maxAnisotropy: number,
  wallHex: string,
  shopName: string,
  signBg: string,
  variantIdx = 0
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const cColor = document.createElement('canvas');
  const cEmissive = document.createElement('canvas');
  cColor.width = cEmissive.width = 1024;
  cColor.height = cEmissive.height = 512;
  const ctx = cColor.getContext('2d')!;
  const eCtx = cEmissive.getContext('2d')!;

  // Immediate clean fallback until the photo asset decodes (~10ms)
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = signBg;
  ctx.fillRect(32, 310, 960, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(shopName, 512, 338);

  const mapTex = finishTex(cColor, true, maxAnisotropy);
  const emissiveTex = finishTex(cEmissive, true, maxAnisotropy);

  loadPhotoAsset(PHOTO_ASSET_URLS.bazaarFacade)
    .then((img) => {
      // Crop strictly to the clean architectural facade (removes top sky, bottom footpath & watermark!)
      const sx = Math.round(img.width * 0.022);
      const sy = Math.round(img.height * 0.038);
      const sw = Math.round(img.width * 0.946);
      const sh = Math.round(img.height * 0.858);

      ctx.clearRect(0, 0, 1024, 512);
      if (variantIdx % 2 === 1) {
        // Swap left textile showroom & right clinic/mobile half cleanly (keeps Hindi & English text 100% readable!)
        const splitSrcX = Math.round(sw * 0.455);
        const splitDstX = Math.round(1024 * 0.545);
        // Right half of source -> Left side of building
        ctx.drawImage(img, sx + splitSrcX, sy, sw - splitSrcX, sh, 0, 0, splitDstX, 512);
        // Left half of source -> Right side of building
        ctx.drawImage(img, sx, sy, splitSrcX, sh, splitDstX, 0, 1024 - splitDstX, 512);
      } else {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1024, 512);
      }

      // Subtle district tonal variation across different market blocks
      if (variantIdx === 2) {
        ctx.fillStyle = 'rgba(180, 115, 62, 0.12)';
        ctx.fillRect(0, 0, 1024, 512);
      } else if (variantIdx === 3) {
        ctx.fillStyle = 'rgba(42, 65, 92, 0.11)';
        ctx.fillRect(0, 0, 1024, 512);
      }

      // Auto-extract authentic Night Emissive Glow Map from bright lit shopfronts & signboards (lower 54% of facade)
      eCtx.clearRect(0, 0, 1024, 512);
      eCtx.drawImage(cColor, 0, 0, 1024, 512);
      const imgData = eCtx.getImageData(0, 0, 1024, 512);
      const d = imgData.data;
      for (let y = 0; y < 512; y++) {
        const isShopBand = y >= 232; // Ground floor glowing signboards & kurti/clinic interiors
        for (let x = 0; x < 1024; x++) {
          const idx = (y * 1024 + x) * 4;
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (isShopBand && lum > 118) {
            const boost = Math.min(1.0, (lum - 108) / 110);
            d[idx] = Math.min(255, Math.round(r * (0.85 + boost * 0.45)));
            d[idx + 1] = Math.min(255, Math.round(g * (0.82 + boost * 0.4)));
            d[idx + 2] = Math.min(255, Math.round(b * (0.72 + boost * 0.35)));
          } else {
            // Keep upper concrete balconies, pillars & shutters unlit at night so shops pop!
            d[idx] = 0;
            d[idx + 1] = 0;
            d[idx + 2] = 0;
          }
          d[idx + 3] = 255;
        }
      }
      eCtx.putImageData(imgData, 0, 0);

      mapTex.needsUpdate = true;
      emissiveTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, emissiveMap: emissiveTex };
}

/** Modern Indian Downtown IT Hub Glass-Curtain Tower with separate Day Albedo & Night Emissive Windows */
export function createDowntownTowerTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const cColor = document.createElement('canvas');
  const cEmissive = document.createElement('canvas');
  cColor.width = cEmissive.width = 256;
  cColor.height = cEmissive.height = 512;
  const ctx = cColor.getContext('2d')!;
  const eCtx = cEmissive.getContext('2d')!;

  // Sleek architectural steel-blue concrete spandrel frame
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 16; row++) {
    const wy = row * 32 + 6;
    // Concrete floor slab band
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, row * 32, 256, 6);

    for (let col = 0; col < 6; col++) {
      const wx = 8 + col * 41;
      const hash = (row * 17 + col * 29) % 11;
      // Daytime tinted sky-reflecting office glass
      ctx.fillStyle = hash < 4 ? '#64748b' : '#475569';
      ctx.fillRect(wx, wy, 33, 22);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.fillRect(wx + 2, wy + 2, 14, 18);

      // Nighttime lit office windows (modulated dynamically by nightFactor!)
      if (hash < 4) {
        eCtx.fillStyle = hash % 2 === 0 ? '#ffe09e' : '#f8d288';
        eCtx.fillRect(wx + 2, wy + 2, 29, 18);
      } else if (hash === 5) {
        eCtx.fillStyle = '#93c5fd';
        eCtx.fillRect(wx + 2, wy + 2, 29, 18);
      }
    }
  }

  return {
    map: finishTex(cColor, true, maxAnisotropy),
    emissiveMap: finishTex(cEmissive, true, maxAnisotropy),
  };
}

/** Realistic Indian HSRP License Plate (DL 01 FV 2026) */
export function createLicensePlateTexture(maxAnisotropy: number, plateText = 'DL 01 FV 2026'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);

  // Left IND blue strip
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(5, 5, 32, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 21, 44);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText, 144, 34);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Brushed Brass Indian Villa Gate Nameplate */
export function createVillaNameplateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#d4a459';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.fillStyle = '#f3d08b';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VILLA 14', 128, 42);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('GREEN PARK · VLOGGER HOUSE', 128, 70);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Modern Ceramic Subway Tile Kitchen Backsplash */
export function createKitchenBacksplashTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 128);
  const w = 64;
  const h = 32;
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#f1f5f9';
      ctx.fillRect(col * w + off + 2, row * h + 2, w - 4, h - 4);
    }
  }
  return finishTex(canvas, true, maxAnisotropy, 3, 1);
}

/** Realistic Indian NHAI Green Highway Overhead Signboard Gantry */
export function createRoadGantryTexture(
  maxAnisotropy: number,
  leftLabel: string,
  centerLabel: string,
  rightLabel: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  // Column dividers
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(170, 14, 2, 100);
  ctx.fillRect(340, 14, 2, 100);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(leftLabel, 88, 52);
  ctx.fillText(centerLabel, 256, 52);
  ctx.fillText(rightLabel, 424, 52);

  // Direction arrows
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('←', 88, 96);
  ctx.fillText('↑', 256, 96);
  ctx.fillText('→', 424, 96);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Soft Dual-Beam Headlight Ground Projection Pool (No ugly floating cones!) */
export function createHeadlightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Left & right overlapping warm-white headlight road projection gradients
  for (const cx of [92, 164]) {
    const grad = ctx.createRadialGradient(cx, 232, 8, cx, 130, 130);
    grad.addColorStop(0.0, 'rgba(255, 248, 220, 0.72)');
    grad.addColorStop(0.45, 'rgba(255, 244, 200, 0.28)');
    grad.addColorStop(1.0, 'rgba(255, 244, 200, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 250);
    ctx.lineTo(cx - 76, 8);
    ctx.lineTo(cx + 76, 8);
    ctx.lineTo(cx + 14, 250);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Pure seamless weathered Indian concrete & sandstone plaster wall PBR texture set */
export function createIndianPlasterWallSet(
  maxAnisotropy: number,
  repeatX = 2,
  repeatY = 2
): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#d3bea0';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, repeatX, repeatY);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, repeatX, repeatY);

  loadPhotoAsset(PHOTO_ASSET_URLS.indianWallPlaster)
    .then((img) => {
      ctx.drawImage(img, 0, 0, 512, 512);
      bakeLuminanceBump(cColor, cBump, 1.45);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Authentic Indian weathered corrugated galvanized steel shop rolling shutter PBR set */
export function createRollingShutterSet(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#7b848f';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 12) {
    ctx.fillStyle = 'rgba(20,24,30,0.28)';
    ctx.fillRect(0, y, 512, 3);
  }
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, 1, 1);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 1, 1);

  loadPhotoAsset(PHOTO_ASSET_URLS.rollingShopShutter)
    .then((img) => {
      ctx.drawImage(img, 0, 0, 512, 512);
      bakeLuminanceBump(cColor, cBump, 1.85);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Authentic weathered seasoned teak plank wood PBR texture for street food thelas & benches */
export function createCartWoodTextureSet(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 512;
  cColor.height = cBump.height = 512;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#6b4226';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy, 1, 1);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 1, 1);

  loadPhotoAsset(PHOTO_ASSET_URLS.indianWoodCart)
    .then((img) => {
      ctx.drawImage(img, 0, 0, 512, 512);
      bakeLuminanceBump(cColor, cBump, 1.55);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Photorealistic crispy blistered fried samosa & golden toasted bun pastry PBR surface texture */
export function createFriedPastryTextureSet(maxAnisotropy: number): MaterialTextureSet {
  const cColor = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cColor.width = cBump.width = 256;
  cColor.height = cBump.height = 256;
  const ctx = cColor.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#c87c2a';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  const mapTex = finishTex(cColor, true, maxAnisotropy, 1, 1);
  const bumpTex = finishTex(cBump, false, maxAnisotropy, 1, 1);

  loadPhotoAsset(PHOTO_ASSET_URLS.friedSamosaCrust)
    .then((img) => {
      // Crop the clean flaky golden pastry quadrant so 3D samosas & buns look crisp from every angle
      ctx.drawImage(img, img.width * 0.52, 0, img.width * 0.46, img.height * 0.46, 0, 0, 256, 256);
      bakeLuminanceBump(cColor, cBump, 1.75);
      mapTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, bumpMap: bumpTex };
}

/** Crisp Backlit Individual Indian Shop Signboard Lightbox Texture (for real 3D projecting signs!) */
export function createShopSignTexture(
  maxAnisotropy: number,
  title: string,
  subtitle: string,
  bgHex: string,
  textHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 144);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#18181b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);

  const topGlow = ctx.createLinearGradient(0, 0, 0, 44);
  topGlow.addColorStop(0, 'rgba(255, 248, 224, 0.24)');
  topGlow.addColorStop(1, 'rgba(255, 248, 224, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, 512, 44);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 40px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 56);

  ctx.fillStyle = accentHex;
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 108);

  return finishTex(canvas, true, maxAnisotropy);
}

/** Photorealistic Shop-Specific Interior Shelving Backdrops cropped cleanly from our 2x2 Indian Shop Atlas! */
export function createShopInteriorTexture(
  maxAnisotropy: number,
  style: 'clinic' | 'sweets' | 'textile' | 'tech'
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 512;
  const ctx = cColor.getContext('2d')!;
  const fallbackBg =
    style === 'clinic' ? '#e8f5ee' : style === 'sweets' ? '#3a2214' : style === 'textile' ? '#4a2518' : '#dbeafe';
  ctx.fillStyle = fallbackBg;
  ctx.fillRect(0, 0, 512, 512);

  const mapTex = finishTex(cColor, true, maxAnisotropy);
  mapTex.wrapS = THREE.ClampToEdgeWrapping;
  mapTex.wrapT = THREE.ClampToEdgeWrapping;

  const quad: [number, number] =
    style === 'clinic' ? [0.01, 0.01] : style === 'sweets' ? [0.51, 0.01] : style === 'textile' ? [0.01, 0.51] : [0.51, 0.51];

  loadPhotoAsset(PHOTO_ASSET_URLS.shopInteriorsSheet)
    .then((img) => {
      ctx.drawImage(
        img,
        img.width * quad[0],
        img.height * quad[1],
        img.width * 0.48,
        img.height * 0.48,
        0,
        0,
        512,
        512
      );
      mapTex.needsUpdate = true;
    })
    .catch(() => {});

  return { map: mapTex, emissiveMap: mapTex };
}

/** Photorealistic Indian Neem/Banyan Leaf Canopy & Rough Weathered Tree Bark PBR Sets! */
export function createTreeFoliageBarkSets(maxAnisotropy: number): {
  foliage: MaterialTextureSet;
  bark: MaterialTextureSet;
} {
  const cLeaf = document.createElement('canvas');
  cLeaf.width = 512;
  cLeaf.height = 512;
  const lCtx = cLeaf.getContext('2d')!;
  lCtx.fillStyle = '#244b24';
  lCtx.fillRect(0, 0, 512, 512);

  const cLeafBump = document.createElement('canvas');
  cLeafBump.width = 256;
  cLeafBump.height = 256;

  const cBark = document.createElement('canvas');
  cBark.width = 512;
  cBark.height = 512;
  const bCtx = cBark.getContext('2d')!;
  bCtx.fillStyle = '#533b27';
  bCtx.fillRect(0, 0, 512, 512);

  const cBarkBump = document.createElement('canvas');
  cBarkBump.width = 256;
  cBarkBump.height = 256;

  const leafMap = finishTex(cLeaf, true, maxAnisotropy);
  const leafBump = finishTex(cLeafBump, false, maxAnisotropy);
  leafMap.repeat.set(2, 2);
  leafBump.repeat.set(2, 2);

  const barkMap = finishTex(cBark, true, maxAnisotropy);
  const barkBump = finishTex(cBarkBump, false, maxAnisotropy);
  barkMap.repeat.set(1.5, 2.2);
  barkBump.repeat.set(1.5, 2.2);

  loadPhotoAsset(PHOTO_ASSET_URLS.treeFoliageBark)
    .then((img) => {
      // Top half = dense lush tropical neem/banyan leaf canopy
      lCtx.drawImage(img, 0, 0, img.width, img.height * 0.48, 0, 0, 512, 512);
      bakeLuminanceBump(cLeaf, cLeafBump, 1.55);
      leafMap.needsUpdate = true;
      leafBump.needsUpdate = true;

      // Bottom half = rough weathered vertical tree bark
      bCtx.drawImage(img, 0, img.height * 0.52, img.width, img.height * 0.48, 0, 0, 512, 512);
      bakeLuminanceBump(cBark, cBarkBump, 2.1);
      barkMap.needsUpdate = true;
      barkBump.needsUpdate = true;
    })
    .catch(() => {});

  return {
    foliage: { map: leafMap, bumpMap: leafBump },
    bark: { map: barkMap, bumpMap: barkBump },
  };
}

/** Authentic Indian Urban Multi-Storey Apartment & Commercial Tower Facade (Warm Sandstone, Terracotta Bands, Balconies & Grilled Windows!) */
export function createModernTowerTextureSet(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 512;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = 256;
  cBump.height = 256;

  const cEmissive = document.createElement('canvas');
  cEmissive.width = 256;
  cEmissive.height = 256;
  const eCtx = cEmissive.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 256);

  // Warm Indian sandstone / cream plaster base
  ctx.fillStyle = '#d8c2a5';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle weathered plaster grain & monsoon streak patina
  for (let i = 0; i < 650; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(92,62,38,0.06)' : 'rgba(255,248,235,0.05)';
    ctx.fillRect(gx, gy, 10 + (i % 14), 6 + (i % 18));
  }

  // 4 Authentic Indian Apartment Floors with Terracotta Chhajja Ledges, Balcony Grills & AC Units
  const floors = 4;
  const cols = 4;
  const floorH = 512 / floors;
  const colW = 512 / cols;

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Terracotta / burnt-sienna horizontal slab band
    ctx.fillStyle = '#9c4a32';
    ctx.fillRect(0, fy, 512, 16);
    // Warm cream concrete chhajja overhang shadow
    ctx.fillStyle = 'rgba(35, 22, 14, 0.24)';
    ctx.fillRect(0, fy + 16, 512, 8);

    // Subtle vertical sandstone pilasters
    ctx.fillStyle = '#c9ae8b';
    for (let c = 0; c <= cols; c++) {
      ctx.fillRect(c * colW - 5, fy + 16, 10, floorH - 16);
    }

    for (let c = 0; c < cols; c++) {
      const wx = c * colW + 16;
      const wy = fy + 28;
      const ww = colW - 32;
      const wh = floorH - 46;

      // Recessed Indian balcony alcove + wooden/iron window frame
      ctx.fillStyle = '#3c3029';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

      const lit = (f * 5 + c * 3) % 3 !== 0;
      ctx.fillStyle = lit ? '#463e35' : '#262d36';
      ctx.fillRect(wx, wy, ww, wh);

      // Warm interior glow for night emissive map
      if (lit) {
        ctx.fillStyle = 'rgba(255, 210, 140, 0.28)';
        ctx.fillRect(wx + 4, wy + 4, ww - 8, wh * 0.58);
        eCtx.fillStyle = (f + c) % 2 === 0 ? '#ffcc78' : '#ffdca0';
        eCtx.fillRect((wx + 4) / 2, (wy + 4) / 2, (ww - 8) / 2, (wh * 0.58) / 2);
      }

      // Balcony railing grill bars across lower half
      ctx.fillStyle = '#c8b398';
      ctx.fillRect(wx - 4, wy + wh * 0.56, ww + 8, wh * 0.46);
      ctx.fillStyle = '#2c2520';
      ctx.fillRect(wx - 4, wy + wh * 0.54, ww + 8, 4);
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(wx + 2 + g * ((ww - 4) / 5), wy + wh * 0.56, 2, wh * 0.42);
      }

      // Occasional outdoor AC compressor unit tucked beside window
      if ((f + c) % 2 === 1) {
        ctx.fillStyle = '#dedbd3';
        ctx.fillRect(wx + ww - 22, wy + 6, 18, 12);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(wx + ww - 15, wy + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  bakeLuminanceBump(cColor, cBump, 1.5);
  const mapTex = finishTex(cColor, true, maxAnisotropy);
  const bumpTex = finishTex(cBump, false, maxAnisotropy);
  const emissiveTex = finishTex(cEmissive, true, maxAnisotropy);
  mapTex.repeat.set(1.5, 2.2);
  bumpTex.repeat.set(1.5, 2.2);
  emissiveTex.repeat.set(1.5, 2.2);

  return { map: mapTex, bumpMap: bumpTex, emissiveMap: emissiveTex };
}

/** Authentic Bilingual Hindi (Devanagari) + English Indian Street Poster / Wall Ad Texture */
const posterTexCache = new Map<string, THREE.CanvasTexture>();
export function createHindiStreetPosterTexture(
  maxAnisotropy: number,
  hindiLine: string,
  englishLine: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `${hindiLine}|${englishLine}|${bgHex}`;
  const cached = posterTexCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 160);

  // Decorative Indian poster border & top ribbon
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 148);

  ctx.fillStyle = accentHex;
  ctx.fillRect(10, 10, 236, 24);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ स्पेशल • SPECIAL ★', 128, 22);

  // Bold Hindi Devanagari headline
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Noto Sans Devanagari", "Mangal", sans-serif';
  ctx.fillText(hindiLine, 128, 82, 228);

  // Crisp English subtitle
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(englishLine, 128, 126, 228);

  const tex = finishTex(c, true, maxAnisotropy);
  posterTexCache.set(key, tex);
  return tex;
}

/** 4 Authentic Woven Indian Clothing Fabric Textures (Saffron Kurta, Banarasi Silk Saree, Checkered Shirt, Teal Floral) */
let cachedClothingTextures: THREE.CanvasTexture[] | null = null;
export function getIndianClothingTextures(maxAnisotropy = 4): THREE.CanvasTexture[] {
  if (cachedClothingTextures) return cachedClothingTextures;
  const quads: [number, number, string][] = [
    [0.01, 0.01, '#ca8a04'], // Saffron cotton kurta
    [0.51, 0.01, '#991b1b'], // Crimson zari Banarasi silk saree
    [0.01, 0.51, '#475569'], // Casual blue-grey checkered shirt
    [0.51, 0.51, '#0f766e'], // Teal floral cotton print
  ];
  cachedClothingTextures = quads.map(([qx, qy, fallback]) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, 256, 256);
    const tex = finishTex(c, true, maxAnisotropy);
    tex.repeat.set(1.6, 1.6);

    loadPhotoAsset(PHOTO_ASSET_URLS.clothingFabricSheet)
      .then((img) => {
        ctx.drawImage(
          img,
          img.width * qx,
          img.height * qy,
          img.width * 0.48,
          img.height * 0.48,
          0,
          0,
          256,
          256
        );
        tex.needsUpdate = true;
      })
      .catch(() => {});
    return tex;
  });
  return cachedClothingTextures;
}

/** Photorealistic dedicated interior display wall textures for enterable Halwai Mithai, Dhaba & Kirana shops */
const shopWallTexCache = new Map<string, THREE.CanvasTexture>();
export function createAuthenticShopWallTexture(
  maxAnisotropy: number,
  kind: 'mithai' | 'dhaba' | 'kirana'
): THREE.CanvasTexture {
  const existing = shopWallTexCache.get(kind);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = kind === 'mithai' ? '#5c3b20' : kind === 'dhaba' ? '#6b3e26' : '#4a3d2d';
  ctx.fillRect(0, 0, 512, 384);

  const tex = finishTex(c, true, maxAnisotropy);
  const url =
    kind === 'mithai'
      ? PHOTO_ASSET_URLS.halwaiMithaiWall
      : kind === 'dhaba'
        ? PHOTO_ASSET_URLS.dhabaInteriorWall
        : PHOTO_ASSET_URLS.kiranaShopShelves;

  loadPhotoAsset(url)
    .then((img) => {
      ctx.drawImage(img, 0, 0, 512, 384);
      tex.needsUpdate = true;
    })
    .catch(() => {});

  shopWallTexCache.set(kind, tex);
  return tex;
}





