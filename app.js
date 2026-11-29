'use strict';

// Conversion math keeps full precision; rounding happens only at display boundaries.
function hexToRgb(hex) {
  let value = hex.replace(/^#/, '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw new Error('Invalid hex color');
  if (value.length === 3) value = [...value].map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16));
}
function rgbToHex(rgb) {
  return '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function rgbToHsl([r, g, b]) {
  [r, g, b] = [r, g, b].map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0, l * 100];
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)) * 100, l * 100];
}
function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const parts = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
  return parts.map(v => (v + m) * 255);
}
function luminance(rgb) {
  const linear = rgb.map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrastRatio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function generateHarmony(hex, mode) {
  const [h,s,l] = rgbToHsl(hexToRgb(hex));
  const offsets = {complementary:[0,0,180,180,180],analogous:[0,-30,-15,15,30],triadic:[0,120,240,120,240],split:[0,150,210,150,210],monochrome:[0,0,0,0,0],tetradic:[0,90,180,270,90]};
  const lightness = mode === 'monochrome' ? [l,20,35,65,82] : mode === 'analogous' ? [l,l,l,l,l] : [l,Math.min(85,l+16),l,Math.max(15,l-16),Math.min(90,l+28)];
  return offsets[mode].map((offset,i) => i === 0 ? rgbToHex(hexToRgb(hex)) : rgbToHex(hslToRgb([h+offset,s,lightness[i]])));
}
const picker = document.getElementById('base-color');
const hexInput = document.getElementById('base-hex');
const harmony = document.getElementById('harmony');
const palette = document.getElementById('palette');
const cssOutput = document.getElementById('css-output');
const toast = document.getElementById('toast');
const themeToggle = document.getElementById('theme-toggle');
let colors = [], locked = Array(5).fill(false), toastTimer;
function notify(message) {
  toast.textContent = message; toast.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
}
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const field = document.createElement('textarea'); field.value = text;
      field.style.position = 'fixed'; field.style.opacity = '0'; document.body.append(field);
      const previous = document.activeElement; field.select();
      const success = document.execCommand('copy'); field.remove(); previous?.focus();
      if (!success) throw new Error('Copy failed');
    }
    notify('Copied to clipboard');
  } catch { notify('Could not copy. Please select and copy manually.'); }
}
function render() {
  palette.replaceChildren();
  colors.forEach((hex,i) => {
    const rgb = hexToRgb(hex), hsl = rgbToHsl(rgb);
    const white = contrastRatio(rgb,[255,255,255]), black = contrastRatio(rgb,[0,0,0]);
    const card = document.createElement('article'); card.className = 'swatch';
    const face = document.createElement('div'); face.className = 'color-face'; face.style.backgroundColor = hex; face.style.color = white >= black ? '#fff' : '#000';
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'copy-color'; copy.textContent = hex; copy.setAttribute('aria-label', `Copy ${hex}`); copy.addEventListener('click', () => copyText(hex));
    const lock = document.createElement('button'); lock.type = 'button'; lock.className = 'lock'; lock.textContent = locked[i] ? 'Unlock' : 'Lock'; lock.setAttribute('aria-pressed', String(locked[i])); lock.setAttribute('aria-label', `${locked[i] ? 'Unlock' : 'Lock'} color ${i+1}`);
    lock.addEventListener('click', () => { locked[i] = !locked[i]; render(); palette.children[i].querySelector('.lock').focus(); });
    face.append(copy,lock);
    const details = document.createElement('div'); details.className = 'details';
    const values = document.createElement('p'); values.className = 'values'; values.append(`RGB ${rgb.join(', ')}`,document.createElement('br'),`HSL ${Math.round(hsl[0])}°, ${Math.round(hsl[1])}%, ${Math.round(hsl[2])}%`); details.append(values);
    [['White',white],['Black',black]].forEach(([name,ratio]) => {
      const badge = document.createElement('div'); badge.className = 'badge';
      const label = document.createElement('span'); label.textContent = `${name} ${ratio.toFixed(2)}:1`;
      const grade = document.createElement('strong'); grade.textContent = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail'; badge.append(label,grade); details.append(badge);
    });
    card.append(face,details); palette.append(card);
  });
  cssOutput.textContent = ':root {\n' + colors.map((c,i) => `  --color-${i+1}: ${c};`).join('\n') + '\n}';
}
function regenerate(random = false) {
  if (random) {
    if (locked.every(Boolean)) { notify('All colors are locked. Unlock a color to shuffle.'); return; }
    const rgb = hslToRgb([Math.random()*360,45+Math.random()*45,35+Math.random()*30]);
    picker.value = rgbToHex(rgb); hexInput.value = picker.value.toUpperCase(); hexInput.removeAttribute('aria-invalid');
  }
  const next = generateHarmony(picker.value,harmony.value);
  colors = next.map((color,i) => locked[i] ? colors[i] : color); render();
}
picker.addEventListener('input', () => { hexInput.value = picker.value.toUpperCase(); hexInput.removeAttribute('aria-invalid'); regenerate(); });
hexInput.addEventListener('input', () => {
  try { const hex = rgbToHex(hexToRgb(hexInput.value)); picker.value = hex; hexInput.removeAttribute('aria-invalid'); regenerate(); }
  catch { hexInput.setAttribute('aria-invalid','true'); }
});
hexInput.addEventListener('change', () => { if (hexInput.getAttribute('aria-invalid') !== 'true') hexInput.value = picker.value.toUpperCase(); });
harmony.addEventListener('change', () => regenerate());
document.getElementById('random').addEventListener('click', () => regenerate(true));
document.getElementById('copy-css').addEventListener('click', () => copyText(cssOutput.textContent));
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest('input,select,textarea,button,a,[contenteditable]')) { event.preventDefault(); regenerate(true); }
});
function setTheme(dark) { document.body.classList.toggle('dark',dark); themeToggle.setAttribute('aria-pressed',String(dark)); themeToggle.textContent = dark ? 'Light mode' : 'Dark mode'; }
let savedTheme;
try { savedTheme = localStorage.getItem('colorpal-theme'); } catch { /* Storage may be unavailable for local files. */ }
setTheme(savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);
themeToggle.addEventListener('click', () => { const dark = !document.body.classList.contains('dark'); setTheme(dark); try { localStorage.setItem('colorpal-theme',dark ? 'dark' : 'light'); } catch { /* Theme still works without storage. */ } });
regenerate();
