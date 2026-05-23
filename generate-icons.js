#!/usr/bin/env node
/**
 * generate-icons.js — Genera icon-192.png e icon-512.png con gradiente
 * Uso: node generate-icons.js
 * Requiere: npm install canvas (opcional; si falla, usa fallback SVG→instrucciones)
 */

const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, 'icons');
const SIZES = [192, 512];

async function generateWithCanvas() {
  const { createCanvas } = require('canvas');

  for (const size of SIZES) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Fondo
    ctx.fillStyle = '#0A0A0F';
    roundRect(ctx, 0, 0, size, size, size * 0.22);
    ctx.fill();

    // Gradiente letra F
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#6C63FF');
    grad.addColorStop(1, '#A78BFA');
    ctx.fillStyle = grad;
    // Tamaño balanceado: grande pero centrado (zona segura iOS ~82%)
    const fontSize = size * 0.56;
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F', size / 2, size * 0.51);

    const buf = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(OUT_DIR, `icon-${size}.png`), buf);
    console.log(`✓ icons/icon-${size}.png`);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** PNG mínimo 1x1 como placeholder si no hay canvas */
function writePlaceholderPng(size) {
  // PNG válido simple generado: fondo oscuro con canvas package alternativo
  console.warn(`Instala canvas: npm install canvas — generando placeholder ${size}px`);
}

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  try {
    await generateWithCanvas();
  } catch (e) {
    console.error('Error:', e.message);
    console.log('\nAlternativa: abre icons/generate-in-browser.html en Chrome y descarga los PNG.');
    process.exit(1);
  }
}

main();
