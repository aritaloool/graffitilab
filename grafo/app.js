/* GraffitiLab — App Logic v3 */

// ── Nozzles ── tuned for visible strokes at all sizes
const NOZZLES = [
  { id:'needle',    name:'Needle Cap',    desc:'Línea ultra fina',    badge:'<1mm',    radius:2,  density:1.0,  scatter:0.06, softness:0.98, dripRate:0.001, flat:false },
  { id:'skinny',    name:'Skinny Cap',    desc:'Contorno preciso',    badge:'1–2mm',   radius:4,  density:0.95, scatter:0.22, softness:0.90, dripRate:0.005, flat:false },
  { id:'female',    name:'Female Cap',    desc:'Línea media delgada', badge:'2–4mm',   radius:8,  density:0.88, scatter:0.48, softness:0.82, dripRate:0.012, flat:false },
  { id:'level3',    name:'Level 3 Cap',   desc:'Uso general',         badge:'4–6mm',   radius:14, density:0.80, scatter:0.72, softness:0.74, dripRate:0.022, flat:false },
  { id:'fat',       name:'Fat Cap',       desc:'Relleno rápido',      badge:'8–12mm',  radius:24, density:0.70, scatter:1.0,  softness:0.62, dripRate:0.05,  flat:false },
  { id:'ultra-fat', name:'Ultra Fat Cap', desc:'Cobertura máxima',    badge:'15–20mm', radius:38, density:0.55, scatter:1.4,  softness:0.50, dripRate:0.09,  flat:false },
  { id:'soft',      name:'Soft Cap',      desc:'Difuminado suave',    badge:'10–14mm', radius:30, density:0.22, scatter:2.6,  softness:0.18, dripRate:0.004, flat:false },
  { id:'calligraphy',name:'Calligraphy', desc:'Punta plana / tag',   badge:'Flat 6mm',radius:9,  density:0.93, scatter:0.32, softness:0.88, dripRate:0.016, flat:true  },
  { id:'rusto',     name:'Rusto Cap',     desc:'Old school clásico',  badge:'5–8mm',   radius:16, density:0.76, scatter:0.82, softness:0.68, dripRate:0.032, flat:false },
];

const NOZZLE_INFO = {
  needle:      { uso:'Micro-detalles',   presión:'Muy alta', flujo:'Mínimo'   },
  skinny:      { uso:'Contornos finos',  presión:'Alta',     flujo:'Bajo'     },
  female:      { uso:'Rellenos finos',   presión:'Alta',     flujo:'Medio'    },
  level3:      { uso:'Todo uso',         presión:'Media',    flujo:'Medio'    },
  fat:         { uso:'Rellenos grandes', presión:'Media',    flujo:'Alto'     },
  'ultra-fat': { uso:'Fondos / fills',   presión:'Baja',     flujo:'Muy alto' },
  soft:        { uso:'Degradados',       presión:'Muy baja', flujo:'Difuso'   },
  calligraphy: { uso:'Letras / tags',    presión:'Media',    flujo:'Uniforme' },
  rusto:       { uso:'Estilo old school',presión:'Media',    flujo:'Medio'    },
};

// ── Palette — real spray paint colors (no neons) ─────
const PALETTE = [
  // Whites / Greys / Blacks
  '#f2ede8','#c8c2bb','#9a9590','#6b6560','#3a3530','#0d0d0d',
  // Reds
  '#8b0000','#b22222','#cc2200','#d9341a','#e05533','#c04040',
  // Oranges
  '#a03800','#c85010','#d4680a','#e07830','#c86820','#8b4500',
  // Yellows / Ochres
  '#8b7200','#b89800','#c8a800','#d4b830','#b89040','#7a6000',
  // Greens
  '#1a4010','#2d6020','#3a7830','#4a9040','#5aaa50','#2d5a20',
  // Blues
  '#0a1a4a','#102060','#1a3080','#2040a0','#3060c0','#1a4080',
  // Purples / Violets
  '#2a0a3a','#400a60','#5a1080','#7020a0','#5a1870','#380850',
  // Browns / Earth
  '#2a1500','#4a2800','#6a3c10','#8a5020','#7a4018','#502810',
  // Pinks / Magentas (muted)
  '#7a1030','#a02040','#b83050','#801828','#902038','#601020',
  // Metallic / Chrome tones
  '#707880','#889098','#a8b0b8','#c0c8d0','#485058','#303840',
];

// ── State ─────────────────────────────────────
let activeNozzle = NOZZLES[4];
let activeColor  = '#cc2200';
let opacity      = 0.90;
let pressure     = 'medium';
let drawMode     = 'spray';
let isDrawing    = false;
let lastDrawX    = null;     // stroke continuity
let lastDrawY    = null;
let history      = [];
let historyIndex = -1;
const MAX_HISTORY = 25;

// Active drips list
const drips = [];
let dripRafId = null;

// ── DOM ───────────────────────────────────────────────
const canvas    = document.getElementById('graffiti-canvas');
const ctx       = canvas.getContext('2d');
const container = document.getElementById('canvas-container');
const crosshair = document.getElementById('crosshair');

// ── Canvas resize ─────────────────────────────────────
function resizeCanvas() {
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width  = container.clientWidth;
  canvas.height = container.clientHeight;
  ctx.putImageData(img, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ── Colors ────────────────────────────────────────────
function buildColorGrid() {
  const grid = document.getElementById('color-grid');
  grid.innerHTML = '';
  PALETTE.forEach(hex => {
    const d = document.createElement('div');
    d.className = 'color-dot';
    d.style.background = hex;
    d.dataset.color = hex;
    d.title = hex;
    if (hex === activeColor) d.classList.add('active');
    d.addEventListener('click', () => setColor(hex));
    grid.appendChild(d);
  });
}

function setColor(hex) {
  activeColor = hex;
  try { document.getElementById('custom-color').value = hex; } catch(e){}
  document.getElementById('current-color-swatch').style.background = hex;
  document.getElementById('status-color-name').textContent = 'Color: ' + hex.toUpperCase();
  document.querySelectorAll('.color-dot').forEach(d =>
    d.classList.toggle('active', d.dataset.color === hex));
}

document.getElementById('custom-color').addEventListener('input', e => setColor(e.target.value));

// ── Opacity ───────────────────────────────────────────
const opacitySlider = document.getElementById('opacity-slider');
const opacityVal    = document.getElementById('opacity-val');
opacitySlider.addEventListener('input', () => {
  opacity = +opacitySlider.value / 100;
  opacityVal.textContent = opacitySlider.value;
});

// ── Pressure ──────────────────────────────────────────
function pm() {
  return pressure === 'low' ? 0.5 : pressure === 'high' ? 1.5 : 1.0;
}
document.querySelectorAll('.pressure-btn').forEach(btn =>
  btn.addEventListener('click', () => {
    pressure = btn.dataset.pressure;
    document.querySelectorAll('.pressure-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateCrosshair();
  })
);

// ── Mode ──────────────────────────────────────────────
document.querySelectorAll('.mode-btn').forEach(btn =>
  btn.addEventListener('click', () => {
    drawMode = btn.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  })
);

// ── Nozzle list ───────────────────────────────────────
function buildNozzleList() {
  const list = document.getElementById('nozzle-list');
  list.innerHTML = '';
  NOZZLES.forEach(n => {
    const item = document.createElement('div');
    item.className = 'nozzle-item' + (n.id === activeNozzle.id ? ' active' : '');
    item.id = 'nozzle-' + n.id;
    const sz = Math.max(8, Math.min(34, n.radius));
    item.innerHTML = `
      <div class="nozzle-spray-preview" style="width:${sz}px;height:${sz}px;"></div>
      <div class="nozzle-text">
        <div class="nozzle-name">${n.name}</div>
        <div class="nozzle-desc">${n.desc}</div>
      </div>
      <div class="nozzle-badge">${n.badge}</div>`;
    item.addEventListener('click', () => selectNozzle(n));
    list.appendChild(item);
  });
}

function selectNozzle(n) {
  activeNozzle = n;
  document.querySelectorAll('.nozzle-item').forEach(el => el.classList.remove('active'));
  const el = document.getElementById('nozzle-' + n.id);
  if (el) el.classList.add('active');
  updateCrosshair();
  updateNozzleInfo();
  document.getElementById('status-nozzle').innerHTML = 'Boquilla: <strong>' + n.name + '</strong>';
}

function updateNozzleInfo() {
  const n = activeNozzle;
  const prev = document.getElementById('nozzle-preview');
  const r = Math.max(24, Math.min(80, n.radius * 2));
  prev.style.width = r + 'px';
  prev.style.height = r + 'px';
  const info = NOZZLE_INFO[n.id] || {};
  document.getElementById('nozzle-details').innerHTML =
    Object.entries(info).map(([k,v]) =>
      `<div class="nozzle-stat"><span>${k.charAt(0).toUpperCase()+k.slice(1)}</span><strong>${v}</strong></div>`
    ).join('') +
    `<div class="nozzle-stat"><span>Radio</span><strong>${n.radius}px</strong></div>` +
    `<div class="nozzle-stat"><span>Dispersión</span><strong>${n.scatter.toFixed(1)}x</strong></div>`;
}

// ── Crosshair ─────────────────────────────────────────
function updateCrosshair() {
  const r = activeNozzle.radius * pm() * 2;
  crosshair.style.width  = r + 'px';
  crosshair.style.height = r + 'px';
}

container.addEventListener('mousemove', e => {
  const rect = container.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  crosshair.style.left = x + 'px';
  crosshair.style.top  = y + 'px';
  document.getElementById('status-pos').textContent = `X: ${Math.round(x)}  Y: ${Math.round(y)}`;
  if (isDrawing) doSpray(x, y);
});

container.addEventListener('mouseleave', () => {
  crosshair.style.opacity='0';
  if(isDrawing){ saveHistory(); isDrawing=false; }
  lastDrawX = null; lastDrawY = null;  // reset stroke
});
container.addEventListener('mouseenter', () => { crosshair.style.opacity='1'; });

// ── Draw events ───────────────────────────────────────
container.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  isDrawing = true;
  const rect = container.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  if (drawMode === 'fill') { saveHistory(); floodFill(Math.round(x), Math.round(y)); }
  else doSpray(x, y);
});
container.addEventListener('mouseup', () => {
  if(isDrawing){ saveHistory(); isDrawing=false; }
  lastDrawX = null; lastDrawY = null;  // reset stroke on lift
});
container.addEventListener('touchstart', e => {
  e.preventDefault(); isDrawing = true;
  lastDrawX = null; lastDrawY = null;
  const t=e.touches[0], r=container.getBoundingClientRect();
  doSpray(t.clientX-r.left, t.clientY-r.top);
},{passive:false});
container.addEventListener('touchmove', e => {
  e.preventDefault(); if(!isDrawing)return;
  const t=e.touches[0], r=container.getBoundingClientRect();
  doSpray(t.clientX-r.left, t.clientY-r.top);
},{passive:false});
container.addEventListener('touchend', () => {
  saveHistory(); isDrawing=false;
  lastDrawX = null; lastDrawY = null;
});

// ── Spray Algorithm ─────────────────────────────────
// Draws CONTINUOUS STROKED LINES for a fluid aerosol feel.
// lastDrawX/Y track the previous mouse position so we use lineTo()
function doSpray(x, y) {
  const n    = activeNozzle;
  const mult = pm();
  const R    = n.radius * mult;          // nozzle half-width
  const D    = Math.max(2, R * 2);       // full stroke diameter
  const [rC,gC,bC] = hexToRgbArr(activeColor);
  const fromX = lastDrawX ?? x;
  const fromY = lastDrawY ?? y;

  if (drawMode === 'erase') {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap  = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth   = D * 1.1;
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();
    ctx.restore();
    lastDrawX = x; lastDrawY = y;
    return;
  }

  ctx.save();
  ctx.lineCap  = 'round';
  ctx.lineJoin = 'round';

  if (n.flat) {
    // Calligraphy — flat wide stroke, uniform opacity
    ctx.globalAlpha = Math.min(1, opacity * n.density);
    ctx.strokeStyle = `rgb(${rC},${gC},${bC})`;
    ctx.lineWidth   = D * 1.4;
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();
    ctx.restore();
    lastDrawX = x; lastDrawY = y;
    maybeSpawnDrip(x, y, R, rC, gC, bC, n, mult);
    return;
  }

  // ── Multi-layer aerosol stroke (lines, not dots) ──────
  // Layer 1: Wide soft outer halo (scatter / diffusion)
  const scatterW = D * Math.max(1, n.scatter) * 1.8;
  if (n.scatter > 0.4) {
    ctx.globalAlpha = opacity * n.density * 0.06;
    ctx.strokeStyle = `rgb(${rC},${gC},${bC})`;
    ctx.lineWidth   = scatterW;
    ctx.shadowColor = `rgb(${rC},${gC},${bC})`;
    ctx.shadowBlur  = scatterW * 0.55;
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Layer 2: Medium mid-tone halo
  ctx.globalAlpha = opacity * n.density * 0.22;
  ctx.strokeStyle = `rgb(${rC},${gC},${bC})`;
  ctx.lineWidth   = D * Math.max(1, n.scatter) * 1.1;
  ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();

  // Layer 3: Dense inner halo
  ctx.globalAlpha = opacity * n.density * 0.55;
  ctx.lineWidth   = D * 0.72;
  ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();

  // Layer 4: Solid opaque core — defines the stroke
  ctx.globalAlpha = Math.min(1, opacity * n.density * 0.92);
  ctx.lineWidth   = Math.max(1.5, D * 0.38);
  ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x, y); ctx.stroke();

  ctx.restore();
  lastDrawX = x; lastDrawY = y;
  maybeSpawnDrip(x, y, R, rC, gC, bC, n, mult);
}


// ── Drip System ───────────────────────────────────────
function maybeSpawnDrip(x, y, R, rC, gC, bC, n, mult) {
  const chance = n.dripRate * mult * (opacity * 1.5);
  if (Math.random() > chance) return;

  // Offset drip slightly from center so it looks natural
  const ox = x + (Math.random() - 0.5) * R * 0.7;
  const dripW = Math.max(1.5, R * 0.18 * (0.5 + Math.random() * 0.5));
  const maxLen = 30 + Math.random() * 120;

  drips.push({
    x: ox, y: y + R * 0.4,
    renderedY: y + R * 0.4,
    w: dripW,
    speed: 0.4 + Math.random() * 0.6,
    maxLen,
    len: 0,
    alpha: Math.min(1, opacity * n.density * 0.9),
    rC, gC, bC,
    done: false,
    // Bulge shape for drip head
    headR: dripW * 1.8,
  });

  if (!dripRafId) animateDrips();
}

function animateDrips() {
  let alive = false;

  for (const d of drips) {
    if (d.done) continue;
    alive = true;

    const prevY = d.renderedY;
    d.speed    += 0.06;                   // gravity
    d.renderedY += d.speed;
    d.len       = d.renderedY - d.y;

    if (d.len >= d.maxLen || d.speed > 6) { d.done = true; continue; }

    // Draw incremental segment onto canvas
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.fillStyle   = `rgb(${d.rC},${d.gC},${d.bC})`;

    // Vertical trail
    const segH = d.renderedY - prevY + 1;
    ctx.beginPath();
    ctx.roundRect(d.x - d.w/2, prevY, d.w, segH, d.w/2);
    ctx.fill();

    // Rounded bottom bead
    ctx.beginPath();
    ctx.arc(d.x, d.renderedY, d.headR * (1 - d.len/d.maxLen * 0.5), 0, Math.PI*2);
    ctx.fill();

    ctx.restore();
  }

  // Remove old finished drips
  if (drips.length > 300) drips.splice(0, drips.findIndex(d => !d.done) || 50);

  if (alive) {
    dripRafId = requestAnimationFrame(animateDrips);
  } else {
    dripRafId = null;
  }
}

// ── Flood Fill ────────────────────────────────────────
function floodFill(sx, sy) {
  const img  = ctx.getImageData(0,0,canvas.width,canvas.height);
  const data = img.data;
  const W=canvas.width, H=canvas.height;
  const [fR,fG,fB] = hexToRgbArr(activeColor);
  const fA = Math.round(opacity*255);
  const idx = (sy*W+sx)*4;
  const tR=data[idx],tG=data[idx+1],tB=data[idx+2],tA=data[idx+3];
  if(tR===fR&&tG===fG&&tB===fB&&tA===fA) return;
  const visited=new Uint8Array(W*H);
  const stack=[[sx,sy]];
  const match=i=>Math.abs(data[i]-tR)<35&&Math.abs(data[i+1]-tG)<35&&Math.abs(data[i+2]-tB)<35&&Math.abs(data[i+3]-tA)<35;
  while(stack.length){
    const [cx,cy]=stack.pop();
    if(cx<0||cx>=W||cy<0||cy>=H)continue;
    const pi=cy*W+cx; if(visited[pi])continue; visited[pi]=1;
    const di=pi*4; if(!match(di))continue;
    data[di]=fR;data[di+1]=fG;data[di+2]=fB;data[di+3]=fA;
    stack.push([cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]);
  }
  ctx.putImageData(img,0,0);
}

// ── Helpers ───────────────────────────────────────────
function hexToRgbArr(hex) {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
}

// ── History ───────────────────────────────────────────
function saveHistory() {
  historyIndex++;
  history = history.slice(0, historyIndex);
  history.push(ctx.getImageData(0,0,canvas.width,canvas.height));
  if(history.length>MAX_HISTORY){history.shift();historyIndex--;}
}
function undo() {
  if(historyIndex<=0){ctx.clearRect(0,0,canvas.width,canvas.height);historyIndex=-1;history=[];return;}
  historyIndex--;
  ctx.putImageData(history[historyIndex],0,0);
}
document.getElementById('btn-undo').addEventListener('click', undo);
document.addEventListener('keydown', e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo();}});

// ── Clear ─────────────────────────────────────────────
document.getElementById('btn-clear').addEventListener('click',()=>{
  saveHistory(); ctx.clearRect(0,0,canvas.width,canvas.height);
});

// ── Save ──────────────────────────────────────────────
document.getElementById('btn-save').addEventListener('click',()=>{
  const bgMap={shutter:'#5a5a5a',tiles:'#d0cdc8',subway:'#b0b0b0',truck:'#f0f0f0',poster:'#b0aaa0'};
  const tmp=document.createElement('canvas');
  tmp.width=canvas.width; tmp.height=canvas.height;
  const tc=tmp.getContext('2d');
  const bgClass=[...container.classList].find(c=>c.startsWith('bg-'));
  const bgKey=bgClass?bgClass.replace('bg-',''):'shutter';
  tc.fillStyle=bgMap[bgKey]||'#6b3520';
  tc.fillRect(0,0,tmp.width,tmp.height);
  tc.drawImage(canvas,0,0);
  const a=document.createElement('a');
  a.download='graffitilab-'+Date.now()+'.png';
  a.href=tmp.toDataURL('image/png');
  a.click();
});

// ── Backgrounds ───────────────────────────────────────
document.querySelectorAll('.bg-btn').forEach(btn=>
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.bg-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    container.className='canvas-container bg-'+btn.dataset.bg;
  })
);

// ── Init ──────────────────────────────────────────────
buildColorGrid();
setColor(activeColor);
buildNozzleList();
updateCrosshair();
updateNozzleInfo();
