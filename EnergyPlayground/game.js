const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let cw, ch;

// Game State
const state = {
  view: 'overview', // 'overview', 'zone1', 'zone2', 'zone3', 'zone4'
  xray: false,
  totalKw: 0,
  maxKw: 4000,
  credits: 0,
  lastTime: performance.now()
};

// Zones State
const zones = {
  1: { id: 1, name: 'Roundabout Bridge', color: '#00d4b8', kw: 0, maxKw: 800, angle: 0, velocity: 0, x: 0, y: 0, r: 0, friction: 0.98 },
  2: { id: 2, name: 'Helm Winder', color: '#ffb347', kw: 0, maxKw: 1000, angle: 0, velocity: 0, x: 0, y: 0, r: 0, friction: 0.95 },
  3: { id: 3, name: 'Trampoline/Natural Gas', color: '#ff8c00', kw: 0, maxKw: 2000, trampolineY: 0, jumpVelocity: 0, airPressure: 0, angle: 0, velocity: 0, valveOpen: false, particles: [], x: 0, y: 0, w: 0, h: 0 },
  4: { id: 4, name: 'Waterwheel Dam', color: '#1e90ff', kw: 0, maxKw: 700, gate: 0, angle: 0, velocity: 0, particles: [], x: 0, y: 0, w: 0, h: 0 }
};

// UI Elements
const els = {
  backBtn: document.getElementById('backBtn'),
  xrayBtn: document.getElementById('xrayBtn'),
  powerNum: document.getElementById('powerNum'),
  powerBar: document.getElementById('powerBar'),
  creditsNum: document.getElementById('creditsNum'),
  zoneStats: document.getElementById('zoneStats'),
  infoPanel: document.getElementById('infoPanel'),
  infoTitle: document.getElementById('infoPanelTitle'),
  infoText: document.getElementById('infoPanelText'),
  hint: document.getElementById('hint'),
  z3Controls: document.getElementById('z3Controls'),
  z4Controls: document.getElementById('z4Controls'),
  damSlider: document.getElementById('damSlider')
};

function resize() {
  cw = window.innerWidth;
  ch = window.innerHeight;
  canvas.width = cw;
  canvas.height = ch;
  
  // Layout for Overview
  const cx = cw / 2;
  const cy = ch / 2;
  const spacing = Math.min(cw, ch) * 0.25;

  zones[1].x = cx; zones[1].y = cy; zones[1].r = spacing * 0.5;
  zones[2].x = cx; zones[2].y = cy - spacing; zones[2].r = spacing * 0.4;
  zones[3].x = cx - spacing; zones[3].y = cy; zones[3].w = spacing * 0.8; zones[3].h = spacing * 0.8;
  zones[4].x = cx + spacing; zones[4].y = cy; zones[4].w = spacing * 0.8; zones[4].h = spacing * 0.8;
}
window.addEventListener('resize', resize);
resize();

// Input Handling
let isDragging = false;
let dragZone = null;
let lastMouse = { x: 0, y: 0 };

canvas.addEventListener('mousedown', (e) => {
  const x = e.clientX;
  const y = e.clientY;
  lastMouse = { x, y };

  if (state.view === 'overview') {
    // Click to enter zone
    for (let id in zones) {
      const z = zones[id];
      let hit = false;
      if (id == 1 || id == 2) {
        if (Math.hypot(x - z.x, y - z.y) < z.r) hit = true;
      } else {
        if (x > z.x - z.w/2 && x < z.x + z.w/2 && y > z.y - z.h/2 && y < z.y + z.h/2) hit = true;
      }
      if (hit) {
        enterZone('zone' + id);
        return;
      }
    }
  } else if (state.view === 'zone1' || state.view === 'zone2') {
    isDragging = true;
  } else if (state.view === 'zone3') {
    const z = zones[3];
    if (Math.abs(z.jumpVelocity) < 2 && z.trampolineY > -10) {
      z.jumpVelocity = -18;
    }
  }
});

canvas.addEventListener('mousemove', (e) => {
  if (!isDragging) {
    if (state.view === 'overview') {
      let hover = false;
      for (let id in zones) {
        const z = zones[id];
        let hit = false;
        if (id == 1 || id == 2) {
          if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < z.r) hit = true;
        } else {
          if (e.clientX > z.x - z.w/2 && e.clientX < z.x + z.w/2 && e.clientY > z.y - z.h/2 && e.clientY < z.y + z.h/2) hit = true;
        }
        if (hit) hover = true;
      }
      canvas.style.cursor = hover ? 'pointer' : 'default';
    } else if (state.view === 'zone1' || state.view === 'zone2') {
      canvas.style.cursor = 'grab';
    }
    return;
  }

  // Handle Dragging in Zones 1 and 2
  canvas.style.cursor = 'grabbing';
  const z = state.view === 'zone1' ? zones[1] : zones[2];
  const cx = cw / 2;
  const cy = ch / 2;
  
  const a1 = Math.atan2(lastMouse.y - cy, lastMouse.x - cx);
  const a2 = Math.atan2(e.clientY - cy, e.clientX - cx);
  let da = a2 - a1;
  if (da > Math.PI) da -= Math.PI * 2;
  if (da < -Math.PI) da += Math.PI * 2;
  
  z.velocity += da * 0.5;
  lastMouse = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('mouseup', () => { isDragging = false; canvas.style.cursor = 'default'; });
canvas.addEventListener('mouseleave', () => { isDragging = false; canvas.style.cursor = 'default'; });

// UI Interactions
function toggleXray() {
  state.xray = !state.xray;
  els.xrayBtn.classList.toggle('active', state.xray);
}

function enterZone(z) {
  state.view = z;
  els.backBtn.style.display = 'block';
  els.zoneStats.style.display = 'none';
  els.infoPanel.style.display = 'block';
  
  if (z === 'zone1') {
    els.infoTitle.innerText = "THE ROUNDABOUT BRIDGE";
    els.infoText.innerText = "Kinetic energy from movement is converted into rotational energy, which drives a hidden turbine generator below the floor to produce electrical energy. (Drag to spin)";
    els.hint.innerText = "Click and drag circularly to spin the roundabout.";
  } else if (z === 'zone2') {
    els.infoTitle.innerText = "THE SHIP'S HELM";
    els.infoText.innerText = "Mechanical advantage of gears. Turning this large wheel drives a gearbox connected to a turbine generator below deck. (Drag to spin)";
    els.hint.innerText = "Click and drag circularly to spin the helm.";
  } else if (z === 'zone3') {
    els.infoTitle.innerText = "TRAMPOLINE / NATURAL GAS";
    els.infoText.innerText = "This simulation models a natural gas power plant. In real life, burning gas heats water to make steam that spins a turbine. Here, jumping on the trampoline compresses an air sack, forcing air through a tube to spin a turbine and generator. (Click the trampoline to jump!)";
    els.hint.innerText = "Click or tap the trampoline repeatedly to jump and generate power.";
    els.z3Controls.style.display = 'flex';
  } else if (z === 'zone4') {
    els.infoTitle.innerText = "WATERWHEEL DAM";
    els.infoText.innerText = "Hydroelectric power uses gravitational potential energy. Falling water spins the waterwheel, converting kinetic energy to electrical energy. (Adjust dam gate)";
    els.z4Controls.style.display = 'flex';
    els.hint.innerText = "";
  }
}

function goOverview() {
  state.view = 'overview';
  els.backBtn.style.display = 'none';
  els.zoneStats.style.display = 'flex';
  els.infoPanel.style.display = 'none';
  els.hint.innerText = "Click on any zone to interact with it.";
  els.z3Controls.style.display = 'none';
  els.z4Controls.style.display = 'none';
}

els.damSlider.addEventListener('input', (e) => {
  zones[4].gate = parseInt(e.target.value);
});

// Setup Initial Hint
goOverview();

// Update Loop
function update(dt) {
  // Update Physics
  zones[1].angle += zones[1].velocity;
  zones[1].velocity *= zones[1].friction;
  zones[1].kw = Math.min(zones[1].maxKw, Math.abs(zones[1].velocity) * 2000);

  zones[2].angle += zones[2].velocity;
  zones[2].velocity *= zones[2].friction;
  zones[2].kw = Math.min(zones[2].maxKw, Math.abs(zones[2].velocity) * 2500);

  // Zone 3: Trampoline Physics
  const z3 = zones[3];
  z3.jumpVelocity += 0.8; // Gravity
  z3.trampolineY += z3.jumpVelocity;
  
  if (z3.trampolineY > 0) {
    // Compression phase
    z3.jumpVelocity -= z3.trampolineY * 0.25; // Spring force
    z3.jumpVelocity *= 0.85; // Damping
    z3.airPressure = Math.max(z3.airPressure, z3.trampolineY * 2.5);
  } else {
    // Air pressure decay
    z3.airPressure *= 0.96;
  }
  
  z3.valveOpen = (z3.jumpVelocity < -2); // Open to let air in when moving up
  z3.velocity = z3.airPressure * 0.01;
  z3.angle += z3.velocity;
  z3.kw = Math.min(z3.maxKw, z3.velocity * 6000);

  z3.particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.02; });
  z3.particles = z3.particles.filter(p => p.life > 0);

  zones[4].velocity = (zones[4].gate / 100) * 0.1;
  zones[4].angle += zones[4].velocity;
  zones[4].kw = (zones[4].gate / 100) * zones[4].maxKw;
  if (zones[4].gate > 0) {
    const unit = zones[4].w / 30; // radius is 10 units
    zones[4].particles.push({
      x: 18 * unit + (Math.random()-0.5)*10, 
      y: -11 * unit, 
      vx: -1.5, 
      vy: (zones[4].gate/100)*4, 
      life: 1
    });
  }
  zones[4].particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.03; });
  zones[4].particles = zones[4].particles.filter(p => p.life > 0);

  // Total Power
  const currentKw = (zones[1].kw || 0) + (zones[2].kw || 0) + (zones[3].kw || 0) + (zones[4].kw || 0);
  state.totalKw = isNaN(currentKw) ? 0 : currentKw;
  
  const creditsInc = (state.totalKw / 3600) * (dt || 0) / 1000;
  if (!isNaN(creditsInc) && isFinite(creditsInc)) {
    state.credits += creditsInc;
  }

  // Update UI
  els.powerNum.innerText = Math.round(state.totalKw);
  els.powerBar.style.width = Math.min(100, (state.totalKw / state.maxKw) * 100) + '%';
  els.creditsNum.innerText = state.credits.toFixed(1);

  if (state.view === 'overview') {
    for (let i=1; i<=4; i++) {
      document.getElementById('z'+i+'bar').style.width = Math.min(100, (zones[i].kw / zones[i].maxKw) * 100) + '%';
      document.getElementById('z'+i+'kw').innerText = Math.round(zones[i].kw) + 'kW';
    }
  }
}

// Draw Utils
function drawXrayUnderground(z, cx, cy) {
  if (!state.xray) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.5;
  
  if (z.id === 1) {
    // Drive shaft
    ctx.strokeStyle = '#777'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke();
    
    // Turbine (better blades)
    ctx.save();
    ctx.translate(0, 60);
    ctx.rotate(z.angle * 2);
    ctx.fillStyle = '#555';
    for (let i=0; i<6; i++) {
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(15, -20, 0, -40);
      ctx.quadraticCurveTo(-15, -20, 0, 0);
      ctx.fill();
      ctx.rotate(Math.PI/3);
    }
    ctx.restore();

    // Generator Assembly
    const genY = 110;
    const glow = Math.max(0, Math.min(1, z.kw / (z.maxKw || 1)));

    // Stator Housing (Casing)
    ctx.fillStyle = '#222';
    ctx.fillRect(-50, genY, 100, 70);
    ctx.strokeStyle = '#00d4b8'; ctx.lineWidth = 2;
    ctx.strokeRect(-50, genY, 100, 70);

    // Stator Coils (Copper windings)
    ctx.fillStyle = `rgba(184, 115, 51, ${0.4 + glow * 0.6})`;
    for (let i=0; i<4; i++) {
        ctx.fillRect(-45, genY + 10 + i * 15, 20, 8);
        ctx.fillRect(25, genY + 10 + i * 15, 20, 8);
    }

    // Rotor (Spinning magnets)
    ctx.save();
    ctx.translate(0, genY + 35);
    ctx.rotate(z.angle * 4);
    ctx.fillStyle = '#cc0000'; // North
    ctx.fillRect(-10, -25, 20, 25);
    ctx.fillStyle = '#0000cc'; // South
    ctx.fillRect(-10, 0, 20, 25);
    ctx.fillStyle = '#888';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    // Electric arcs
    if (glow > 0.05 && Math.random() < glow) {
      ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo((Math.random()-0.5)*15, genY + 35 + (Math.random()-0.5)*20);
      ctx.lineTo((Math.random()>0.5? 25 : -25), genY + 35 + (Math.random()-0.5)*20);
      ctx.stroke();
    }

    ctx.fillStyle = '#00d4b8'; ctx.font = 'bold 10px Orbitron'; ctx.textAlign='center';
    ctx.fillText('GENERATOR', 0, genY + 85);

    // Wires to grid
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(50, genY + 35); ctx.lineTo(80, genY + 35); ctx.lineTo(80, genY + 100); ctx.stroke();
    
    if (glow > 0.05) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -performance.now() / 25 * glow;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (z.id === 2) {
    // Gearbox & Shaft
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 50); ctx.stroke();
    
    // Turbine
    ctx.save();
    ctx.translate(0, 50);
    ctx.rotate(z.angle * 3); // Faster rotation
    ctx.fillStyle = '#888';
    for (let i=0; i<6; i++) {
      ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(10,-45); ctx.lineTo(-10,-45); ctx.fill();
      ctx.rotate(Math.PI/3);
    }
    ctx.restore();
    
    // Detailed Generator Cutaway
    const genY = 100;
    // Stator casing
    ctx.fillStyle = '#111'; ctx.fillRect(-60, genY, 120, 80);
    ctx.strokeStyle = '#00d4b8'; ctx.lineWidth = 3; ctx.strokeRect(-60, genY, 120, 80);
    // Stator coils (stationary)
    ctx.fillStyle = '#b87333'; // copper
    for (let i=0; i<5; i++) {
      ctx.fillRect(-50, genY + 8 + i*14, 25, 10);
      ctx.fillRect(25, genY + 8 + i*14, 25, 10);
    }
    // Rotor (spinning inside)
    ctx.save();
    ctx.translate(0, genY + 40);
    ctx.rotate(z.angle * 4); // Spins with turbine
    ctx.fillStyle = '#cc0000'; // North pole
    ctx.fillRect(-15, -35, 30, 35);
    ctx.fillStyle = '#0000cc'; // South pole
    ctx.fillRect(-15, 0, 30, 35);
    ctx.fillStyle = '#fff'; ctx.font='bold 10px Inter'; ctx.textAlign='center';
    ctx.fillText('N', 0, -15); ctx.fillText('S', 0, 20);
    ctx.restore();
    
    const glow = Math.max(0, Math.min(1, z.kw / (z.maxKw || 1)));

    // Sparks/electric arcs inside if generating
    if (glow > 0.05 && Math.random() < glow) {
      ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((Math.random()-0.5)*20, genY + 40 + (Math.random()-0.5)*30);
      ctx.lineTo((Math.random()>0.5? 25 : -25), genY + 40 + (Math.random()-0.5)*30);
      ctx.stroke();
    }
    
    ctx.fillStyle = '#00d4b8'; ctx.font = 'bold 12px Orbitron'; ctx.textAlign='center';
    ctx.fillText('GENERATOR', 0, genY + 95);
    
    // Wire to Transformer
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(60, genY + 40); ctx.lineTo(100, genY + 40); ctx.stroke();
    if (glow > 0.05) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -performance.now() / 20 * glow;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Step-Up Transformer
    const txX = 100; const txY = genY + 15;
    // Core
    ctx.fillStyle = '#555'; ctx.fillRect(txX, txY, 50, 50);
    ctx.clearRect(txX+12, txY+12, 26, 26);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 4; ctx.strokeRect(txX, txY, 50, 50);
    // Primary coils (few)
    ctx.strokeStyle = '#b87333'; ctx.lineWidth = 3;
    for(let i=0; i<4; i++) {
      ctx.beginPath(); ctx.moveTo(txX-3, txY+10+i*10); ctx.lineTo(txX+15, txY+10+i*10); ctx.stroke();
    }
    // Secondary coils (many - stepped up)
    for(let i=0; i<10; i++) {
      ctx.beginPath(); ctx.moveTo(txX+35, txY+5+i*4.5); ctx.lineTo(txX+53, txY+5+i*4.5); ctx.stroke();
    }
    ctx.fillStyle = '#ffb347'; ctx.font = 'bold 12px Orbitron'; ctx.textAlign='center';
    ctx.fillText('TRANSFORMER', txX+25, txY+80);
    ctx.fillStyle = '#aaa'; ctx.font = '9px Inter';
    ctx.fillText('Primary', txX-5, txY-5);
    ctx.fillText('Secondary', txX+55, txY-5);

    // Wire to Lightbulb
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(txX+50, genY+40); ctx.lineTo(txX+110, genY+40); ctx.lineTo(txX+110, genY+30); ctx.stroke();
    if (glow > 0.05) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -performance.now() / 20 * glow;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    // Lightbulb
    ctx.save();
    ctx.translate(txX+110, genY+15);
    ctx.fillStyle = '#555'; ctx.fillRect(-8, 0, 16, 15);
    ctx.beginPath(); ctx.arc(0, -12, 16, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255, 255, 0, ${0.1 + glow * 0.9})`;
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    // Glow effect
    ctx.beginPath(); ctx.arc(0, -12, 25 + glow*20, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255, 255, 0, ${glow * 0.4})`;
    ctx.fill();
    ctx.restore();
    
    // Wire to City
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(txX+110, genY+40); ctx.lineTo(txX+160, genY+40); ctx.stroke();
    if (glow > 0.05) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -performance.now() / 20 * glow;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    // City Symbol
    ctx.save();
    ctx.translate(txX+160, genY+50);
    ctx.fillStyle = '#aaa';
    ctx.fillRect(0, -35, 20, 35);
    ctx.fillRect(22, -50, 25, 50);
    ctx.fillRect(50, -30, 20, 30);
    // City windows glowing based on power
    ctx.fillStyle = `rgba(255, 255, 100, ${glow})`;
    for(let w=0; w<4; w++) {
      ctx.fillRect(3, -30 + w*7, 5, 5);
      ctx.fillRect(12, -30 + w*7, 5, 5);
      
      ctx.fillRect(25, -45 + w*10, 7, 7);
      ctx.fillRect(38, -45 + w*10, 7, 7);
      
      ctx.fillRect(53, -25 + w*7, 5, 5);
      ctx.fillRect(62, -25 + w*7, 5, 5);
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Orbitron'; ctx.textAlign = 'left';
    ctx.fillText('PUBLIC', 5, 15);
    ctx.fillText('FACILITIES', -5, 28);
    ctx.restore();
  } else if (z.id === 3) {
    // Air Delivery Tube (from bottom of bag to turbine)
    ctx.strokeStyle = 'rgba(255, 140, 0, 0.4)'; ctx.lineWidth = 18;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 75); // Bottom of air sack
    ctx.quadraticCurveTo(0, 110, 40, 110);
    ctx.lineTo(80, 110);
    ctx.stroke();
    
    // Air flow particles inside tube
    const glow = Math.max(0, Math.min(1, z.kw / (z.maxKw || 1)));
    if (z.airPressure > 1) {
      ctx.fillStyle = '#fff';
      const time = performance.now() * 0.005;
      for(let i=0; i<4; i++) {
        const d = (time + i * 0.25) % 1;
        const px = 10 + d * 60;
        ctx.beginPath(); ctx.arc(px, 110, 3, 0, Math.PI*2); ctx.fill();
      }
    }

    // Turbine at the end of the tube
    ctx.save();
    ctx.translate(95, 110);
    ctx.rotate(z.angle * 2);
    ctx.fillStyle = '#666';
    for(let i=0; i<8; i++) {
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(10,-35); ctx.lineTo(-10,-35); ctx.fill();
        ctx.rotate(Math.PI/4);
    }
    ctx.restore();

    // Generator connected to Turbine
    const genX = 160;
    const genY = 110;
    // Housing
    ctx.fillStyle = '#222'; ctx.fillRect(genX-35, genY-25, 70, 50);
    ctx.strokeStyle = '#ff8c00'; ctx.lineWidth = 2; ctx.strokeRect(genX-35, genY-25, 70, 50);
    
    // Stator Coils
    ctx.fillStyle = `rgba(184, 115, 51, ${0.4 + glow * 0.6})`;
    ctx.fillRect(genX-30, genY-15, 12, 30);
    ctx.fillRect(genX+18, genY-15, 12, 30);

    // Rotor (Spinning magnets N/S)
    ctx.save();
    ctx.translate(genX, genY);
    ctx.rotate(z.angle * 4);
    ctx.fillStyle = '#cc0000'; ctx.fillRect(-10, -22, 20, 22); // North
    ctx.fillStyle = '#0000cc'; ctx.fillRect(-10, 0, 20, 22); // South
    ctx.fillStyle = '#fff'; ctx.font='bold 9px Inter'; ctx.textAlign='center';
    ctx.fillText('N', 0, -10); ctx.fillText('S', 0, 15);
    ctx.restore();

    // Wires to Public Facility
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(genX+35, genY); ctx.lineTo(genX+60, genY); ctx.stroke();

    // Public Facility Symbol (e.g. Clinic/School)
    ctx.save();
    ctx.translate(genX + 80, genY + 10);
    ctx.fillStyle = '#444';
    // Main building
    ctx.fillRect(0, -45, 60, 45);
    // Roof sign/top
    ctx.fillRect(15, -55, 30, 10);
    ctx.fillStyle = '#cc0000'; ctx.fillRect(27, -53, 6, 6); // Red cross symbol for clinic
    
    // Windows glowing based on power
    ctx.fillStyle = `rgba(255, 255, 100, ${glow})`;
    for(let r=0; r<3; r++) {
      for(let c=0; c<4; c++) {
        ctx.fillRect(8 + c*12, -40 + r*12, 8, 8);
      }
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Orbitron'; ctx.textAlign='center';
    ctx.fillText('CLINIC', 30, 12);
    ctx.restore();

    ctx.fillStyle = '#ff8c00'; ctx.font = 'bold 9px Orbitron'; ctx.textAlign='center';
    ctx.fillText('GENERATOR', genX, genY + 40);
  } else if (z.id === 4) {
    // Vertical Drive Shaft
    ctx.strokeStyle = '#555'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke();
    
    const glow = Math.max(0, Math.min(1, z.kw / (z.maxKw || 1)));

    // Generator Assembly
    const genY = 100;
    // Housing
    ctx.fillStyle = '#222'; ctx.fillRect(-55, genY-30, 110, 60);
    ctx.strokeStyle = '#1e90ff'; ctx.lineWidth = 3; ctx.strokeRect(-55, genY-30, 110, 60);
    
    // Stator Coils (Copper)
    ctx.fillStyle = `rgba(184, 115, 51, ${0.4 + glow * 0.6})`;
    for(let i=0; i<4; i++) {
      ctx.fillRect(-50, genY-20 + i*12, 18, 8);
      ctx.fillRect(32, genY-20 + i*12, 18, 8);
    }

    // Rotor (Spinning N/S magnets)
    ctx.save();
    ctx.translate(0, genY);
    ctx.rotate(z.angle * 3);
    ctx.fillStyle = '#cc0000'; ctx.fillRect(-12, -25, 24, 25); // North
    ctx.fillStyle = '#0000cc'; ctx.fillRect(-12, 0, 24, 25); // South
    ctx.fillStyle = '#fff'; ctx.font='bold 10px Inter'; ctx.textAlign='center';
    ctx.fillText('N', 0, -10); ctx.fillText('S', 0, 15);
    ctx.restore();

    // Electrical arcs
    if (glow > 0.1 && Math.random() < glow) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo((Math.random()-0.5)*20, genY + (Math.random()-0.5)*30);
      ctx.lineTo((Math.random()>0.5? 30 : -30), genY + (Math.random()-0.5)*30);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e90ff'; ctx.font = 'bold 10px Orbitron'; ctx.textAlign='center';
    ctx.fillText('HYDRO GENERATOR', 0, genY + 45);
    
    // Wire to the distance
    ctx.strokeStyle = '#e6e600'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(55, genY); ctx.lineTo(100, genY); ctx.stroke();
  }
  
  ctx.restore();
}

function drawZone1(cx, cy, r, detail = false) {
  const z = zones[1];
  ctx.save();
  ctx.translate(cx, cy);
  
  drawXrayUnderground(z, 0, 0);

  ctx.globalAlpha = state.xray ? 0.3 : 1;
  ctx.rotate(z.angle);
  
  // Platform Segments (Colorful)
  const segments = 8;
  const colors = ['#ff4d4d', '#ff944d', '#ffdb4d', '#94ff4d', '#4dffdb', '#4da6ff', '#854dff', '#ff4db8'];
  for (let i = 0; i < segments; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, (i * Math.PI * 2) / segments, ((i + 1) * Math.PI * 2) / segments);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  
  // Inner ring
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();

  // Handles (Grip bars)
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 2) * i);
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -20);
    ctx.lineTo(r * 0.7, -20);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 0.5, -20);
    ctx.moveTo(r * 0.7, 0); ctx.lineTo(r * 0.7, -20);
    ctx.stroke();
    ctx.restore();
  }

  // Center Hub
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#333'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  
  if (detail) {
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
  
  if (!detail) {
    ctx.fillStyle = '#fff'; ctx.font = '12px Orbitron'; ctx.textAlign = 'center';
    ctx.fillText('ROUNDABOUT', cx, cy + r + 25);
  }
}

function drawZone2(cx, cy, r, detail = false) {
  const z = zones[2];
  ctx.save();
  ctx.translate(cx, cy);
  
  drawXrayUnderground(z, 0, 0);

  ctx.globalAlpha = state.xray ? 0.3 : 1;
  ctx.rotate(z.angle);
  
  // Outer Rim (Wood)
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.lineWidth = 14; ctx.strokeStyle = '#5c3a21'; ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = '#8b5a2b'; ctx.stroke();
  
  // Inner Rim
  ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.lineWidth = 6; ctx.strokeStyle = '#6b4423'; ctx.stroke();

  // Spokes and Handles
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 4) * i);
    // Spoke
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r);
    ctx.lineWidth = 8; ctx.strokeStyle = '#7a4b24'; ctx.stroke();
    // Handle extending past rim
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r - 20);
    ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.strokeStyle = '#5c3a21'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r - 5); ctx.lineTo(0, -r - 18);
    ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = '#8b5a2b'; ctx.stroke();
    ctx.restore();
  }

  // Center Hub
  ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#b87333'; ctx.fill(); // Copper/brass hub
  ctx.lineWidth = 2; ctx.strokeStyle = '#8c5222'; ctx.stroke();
  
  // Hub details
  ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#4a2e1b'; ctx.fill();

  ctx.restore();

  if (!detail) {
    ctx.fillStyle = '#fff'; ctx.font = '12px Orbitron'; ctx.textAlign = 'center';
    ctx.fillText('HELM', cx, cy + r + 35);
  }
}

function drawZone3(cx, cy, w, h, detail = false) {
  const z = zones[3];
  ctx.save();
  ctx.translate(cx, cy);
  
  drawXrayUnderground(z, 0, 0);

  ctx.globalAlpha = state.xray ? 0.3 : 1;
  
  // Trampoline Frame
  ctx.strokeStyle = '#444'; ctx.lineWidth = 12;
  ctx.strokeRect(-w/2, -5, w, 10);
  
  // Air Sack (below net)
  const sackY = 5;
  const sackH = 80 + (z.trampolineY > 0 ? -z.trampolineY * 0.8 : 0);
  ctx.fillStyle = '#ff8c00'; ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(-w*0.4, sackY);
  ctx.bezierCurveTo(-w*0.5, sackY + sackH, w*0.5, sackY + sackH, w*0.4, sackY);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.globalAlpha = 1;
  
  // Bicuspid Valve (Air input - facing IN)
  const valveX = -w * 0.42;
  const valveY = sackY + 15;
  ctx.save();
  ctx.translate(valveX, valveY);
  ctx.rotate(Math.PI/6);
  ctx.fillStyle = '#333'; ctx.fillRect(-15, -10, 15, 20);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  const vAngle = z.valveOpen ? Math.PI/4 : 0;
  // Flaps point inwards (to the right)
  ctx.beginPath();
  ctx.moveTo(-15, -7); ctx.lineTo(-3, -7 + Math.sin(vAngle)*8);
  ctx.moveTo(-15, 7); ctx.lineTo(-3, 7 - Math.sin(vAngle)*8);
  ctx.stroke();
  
  // Label for valve
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '8px Orbitron'; ctx.textAlign='right';
  ctx.fillText('AIR GOING IN', -18, 5);
  ctx.restore();

  // Trampoline Net (Lighter colour for visibility)
  ctx.strokeStyle = '#888'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-w/2, 0);
  ctx.quadraticCurveTo(0, z.trampolineY, w/2, 0);
  ctx.stroke();
  
  // Mesh lines
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
  for(let i = -w/2 + 20; i < w/2; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, z.trampolineY * (1 - Math.abs(i)/(w/2)));
    ctx.stroke();
  }

  ctx.restore();
  if (!detail) {
    ctx.fillStyle = '#fff'; ctx.font = '12px Orbitron'; ctx.textAlign = 'center';
    ctx.fillText('TRAMPOLINE/GAS', cx, cy + h/2 + 20);
  }
}

function drawZone4(cx, cy, w, h, detail = false) {
  const z = zones[4];
  ctx.save();
  ctx.translate(cx, cy);
  
  drawXrayUnderground(z, 0, 0);

  ctx.globalAlpha = state.xray ? 0.3 : 1;
  
  // Enclosure (extended to the right)
  ctx.fillStyle = '#05101a'; ctx.fillRect(-w/2, -h/2, w*1.5, h);
  ctx.strokeStyle = z.color; ctx.lineWidth = 2; ctx.strokeRect(-w/2, -h/2, w*1.5, h);
  
  // Dam structure and water on the far right
  const unit = w / 30;
  const damStartX = w - 40;
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath(); ctx.moveTo(w, -h/2); ctx.lineTo(damStartX, -h/2); ctx.lineTo(damStartX - 10, h/2); ctx.lineTo(w, h/2); ctx.fill();
  ctx.fillStyle = 'rgba(30,144,255,0.6)';
  ctx.fillRect(damStartX, -h/2, w - damStartX, h);

  // Waterslide Tube
  const slideEndX = 18 * unit;
  const slideEndY = -11 * unit; // Lower than the dam (-15*unit)
  
  ctx.strokeStyle = '#555'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(damStartX, -h/2 + 10); // From dam water level
  ctx.lineTo(slideEndX, slideEndY); // Linear slide dropping down
  ctx.stroke();
  
  ctx.strokeStyle = '#888'; ctx.lineWidth = 8;
  ctx.stroke();

  // Flowing water inside tube
  if (z.gate > 0) {
    ctx.strokeStyle = 'rgba(30,144,255,0.8)';
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -performance.now() / 20 * (z.gate / 50);
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash
  }

  // Waterwheel Hub Base (behind)
  ctx.beginPath(); ctx.arc(0, 0, w/10, 0, Math.PI * 2);
  ctx.fillStyle = '#3e2723'; ctx.fill();
  
  // Waterwheel
  ctx.save();
  ctx.rotate(z.angle);
  for (let i = 0; i < 8; i++) {
    // Curved Blade
    ctx.beginPath(); 
    ctx.moveTo(0, 0); 
    // Curves right so that when on the right side, it forms an upward-facing cup (concave up)
    ctx.quadraticCurveTo(w/5, -w/6, 0, -w/3);
    ctx.lineWidth = 8; 
    ctx.strokeStyle = '#8b5a2b'; 
    ctx.stroke();
    
    // Inner rim for depth
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(w/5 - 2, -w/6, 0, -w/3);
    ctx.lineWidth = 4; 
    ctx.strokeStyle = '#5c3a21'; 
    ctx.stroke();
    
    ctx.rotate(Math.PI / 4);
  }
  
  // Front Hub
  ctx.beginPath(); ctx.arc(0, 0, w/16, 0, Math.PI * 2);
  ctx.fillStyle = '#795548'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3e2723'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, w/32, 0, Math.PI * 2);
  ctx.fillStyle = '#212121'; ctx.fill();
  ctx.restore();

  if (detail) {
    // Water particles
    ctx.globalAlpha = 1;
    z.particles.forEach(p => {
      ctx.fillStyle = `rgba(30,144,255,${p.life})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI*2); ctx.fill();
    });
  }

  ctx.restore();
  if (!detail) {
    ctx.fillStyle = '#fff'; ctx.font = '12px Orbitron'; ctx.textAlign = 'center';
    ctx.fillText('WATERWHEEL', cx, cy + h/2 + 20);
  }
}

function drawOverview() {
  // Connections
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(zones[3].x, zones[3].y); ctx.lineTo(zones[4].x, zones[4].y);
  ctx.moveTo(zones[1].x, zones[1].y); ctx.lineTo(zones[2].x, zones[2].y);
  ctx.stroke();

  drawZone1(zones[1].x, zones[1].y, zones[1].r);
  drawZone2(zones[2].x, zones[2].y, zones[2].r);
  drawZone3(zones[3].x, zones[3].y, zones[3].w, zones[3].h);
  drawZone4(zones[4].x, zones[4].y, zones[4].w, zones[4].h);
}

function draw() {
  ctx.fillStyle = '#0a0e1a';
  ctx.fillRect(0, 0, cw, ch);
  
  if (state.view === 'overview') {
    drawOverview();
  } else if (state.view === 'zone1') {
    drawZone1(cw/2, ch/2, Math.min(cw,ch)*0.3, true);
  } else if (state.view === 'zone2') {
    drawZone2(cw/2, ch/2, Math.min(cw,ch)*0.3, true);
  } else if (state.view === 'zone3') {
    drawZone3(cw/2, ch/2, Math.min(cw,ch)*0.5, Math.min(cw,ch)*0.5, true);
  } else if (state.view === 'zone4') {
    drawZone4(cw/2, ch/2, Math.min(cw,ch)*0.5, Math.min(cw,ch)*0.5, true);
  }
}

// Main Loop
function loop(time) {
  const dt = time - state.lastTime;
  state.lastTime = time;
  
  update(dt);
  draw();
  
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
