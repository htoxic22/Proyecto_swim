const API = 'http://127.0.0.1:8000';
let chartSwolf = null;
let chartAngulos = null;
let animacionInterval = null;
let frameCount = 0;

function showPage(name, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  el.classList.add('active');
  if (name === 'analisis') iniciarCanvasDemo();
}

// ─── DASHBOARD ─────────────────────────────────────────────
async function cargarDashboard() {
  const nadadores = await fetch(API + '/nadadores').then(r => r.json());
  const sesiones = await fetch(API + '/sesiones').then(r => r.json());
  document.getElementById('total-nadadores').textContent = nadadores.length;
  document.getElementById('total-sesiones').textContent = sesiones.length;

  let mejorSwolf = 999;
  for (const n of nadadores) {
    const swolfs = await fetch(API + '/swolf/' + n.id).then(r => r.json());
    swolfs.forEach(s => { if (s.swolf < mejorSwolf) mejorSwolf = s.swolf; });
  }
  document.getElementById('mejor-swolf').textContent = mejorSwolf === 999 ? '-' : mejorSwolf;

  let totalComp = 0;
  for (const n of nadadores) {
    const comps = await fetch(API + '/competencias/' + n.id).then(r => r.json());
    totalComp += comps.length;
  }
  document.getElementById('total-competencias').textContent = totalComp;

  const tbody = document.getElementById('tabla-dashboard');
  tbody.innerHTML = nadadores.map(n => `
    <tr>
      <td>${n.nombre} ${n.apellido}</td>
      <td><span class="badge badge-blue">${n.categoria}</span></td>
      <td>${n.peso_kg} kg</td>
      <td>${n.altura_cm} cm</td>
    </tr>`).join('');
}

// ─── NADADORES ─────────────────────────────────────────────
async function cargarNadadores() {
  const nadadores = await fetch(API + '/nadadores').then(r => r.json());
  const tbody = document.getElementById('tabla-nadadores');
  tbody.innerHTML = nadadores.map(n => `
    <tr>
      <td>${n.id}</td>
      <td>${n.nombre} ${n.apellido}</td>
      <td><span class="badge badge-blue">${n.categoria}</span></td>
      <td>${n.peso_kg} kg</td>
      <td>${n.altura_cm} cm</td>
    </tr>`).join('');

  ['m-nadador', 'chat-nadador', 'comp-nadador'].forEach(id => {
    const sel = document.getElementById(id);
    sel.innerHTML = '<option value="">-- Selecciona --</option>' +
      nadadores.map(n => `<option value="${n.id}">${n.nombre} ${n.apellido}</option>`).join('');
  });
}

async function crearNadador() {
  const data = {
    nombre: document.getElementById('n-nombre').value,
    apellido: document.getElementById('n-apellido').value,
    peso_kg: parseFloat(document.getElementById('n-peso').value),
    altura_cm: parseFloat(document.getElementById('n-altura').value),
    fecha_nacimiento: document.getElementById('n-fecha').value,
    categoria: document.getElementById('n-categoria').value
  };
  await fetch(API + '/nadadores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  alert('Nadador registrado exitosamente!');
  cargarNadadores();
}

// ─── MÉTRICAS ──────────────────────────────────────────────
async function cargarSwolf() {
  const id = document.getElementById('m-nadador').value;
  if (!id) return;
  const data = await fetch(API + '/swolf/' + id).then(r => r.json());
  if (chartSwolf) chartSwolf.destroy();
  const ctx = document.getElementById('chart-swolf').getContext('2d');
  chartSwolf = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => d.fecha),
      datasets: [{
        label: 'SWOLF',
        data: data.map(d => d.swolf),
        borderColor: '#4fc3f7',
        backgroundColor: 'rgba(79,195,247,0.1)',
        tension: 0.4, fill: true
      }, {
        label: 'Tiempo (s)',
        data: data.map(d => d.tiempo_segundos),
        borderColor: '#ffc107',
        backgroundColor: 'rgba(255,193,7,0.1)',
        tension: 0.4, fill: true
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#b0bec5' } } },
      scales: {
        x: { ticks: { color: '#546e7a' }, grid: { color: '#1e2a3a' } },
        y: { ticks: { color: '#546e7a' }, grid: { color: '#1e2a3a' } }
      }
    }
  });
}

async function registrarMetrica() {
  const tiempo = parseFloat(document.getElementById('met-tiempo').value);
  const brazadas = parseInt(document.getElementById('met-brazadas').value);
  const data = {
    sesion_id: parseInt(document.getElementById('met-sesion').value),
    tiempo_segundos: tiempo,
    brazadas_por_piscina: brazadas,
    angulo_entrada_mano: parseFloat(document.getElementById('met-angulo').value)
  };
  const res = await fetch(API + '/metricas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const result = await res.json();
  document.getElementById('swolf-calculado').textContent = 'SWOLF calculado: ' + result.swolf;
  alert('Métrica registrada! SWOLF: ' + result.swolf);
}

// ─── ANÁLISIS YOLO ─────────────────────────────────────────
function iniciarCanvasDemo() {
  const canvas = document.getElementById('pose-canvas');
  const ctx = canvas.getContext('2d');
  dibujarPoseNadador(ctx, 0);
  dibujarGraficoAngulos();
}

function dibujarPoseNadador(ctx, frame) {
  ctx.clearRect(0, 0, 480, 280);

  // Fondo piscina
  ctx.fillStyle = '#050d1a';
  ctx.fillRect(0, 0, 480, 280);

  // Agua
  ctx.fillStyle = 'rgba(79,195,247,0.08)';
  ctx.fillRect(0, 120, 480, 160);

  // Línea del agua
  ctx.strokeStyle = 'rgba(79,195,247,0.3)';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 4]);
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.lineTo(480, 120);
  ctx.stroke();
  ctx.setLineDash([]);

  // Animación del nadador
  const offset = Math.sin(frame * 0.1) * 6;
  const bodyY = 130 + offset;

  // Puntos clave del cuerpo (keypoints YOLO)
  const puntos = {
    cabeza:    { x: 320, y: bodyY - 10 },
    hombro_d:  { x: 290, y: bodyY + 5 },
    hombro_i:  { x: 260, y: bodyY + 5 },
    codo_d:    { x: 340 + offset, y: bodyY - 5 },
    codo_i:    { x: 220 - offset, y: bodyY + 15 },
    mano_d:    { x: 390 + offset * 1.5, y: bodyY - 15 },
    mano_i:    { x: 170 - offset * 1.5, y: bodyY + 20 },
    cadera:    { x: 210, y: bodyY + 8 },
    rodilla_d: { x: 170, y: bodyY + 25 + Math.sin(frame * 0.15) * 8 },
    rodilla_i: { x: 155, y: bodyY + 15 + Math.cos(frame * 0.15) * 8 },
    pie_d:     { x: 130, y: bodyY + 35 + Math.sin(frame * 0.15) * 12 },
    pie_i:     { x: 115, y: bodyY + 20 + Math.cos(frame * 0.15) * 12 },
  };

  // Esqueleto
  const conexiones = [
    ['cabeza', 'hombro_d'], ['hombro_d', 'hombro_i'],
    ['hombro_d', 'codo_d'], ['codo_d', 'mano_d'],
    ['hombro_i', 'codo_i'], ['codo_i', 'mano_i'],
    ['hombro_i', 'cadera'],
    ['cadera', 'rodilla_d'], ['rodilla_d', 'pie_d'],
    ['cadera', 'rodilla_i'], ['rodilla_i', 'pie_i'],
  ];

  ctx.strokeStyle = '#4fc3f7';
  ctx.lineWidth = 2.5;
  conexiones.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(puntos[a].x, puntos[a].y);
    ctx.lineTo(puntos[b].x, puntos[b].y);
    ctx.stroke();
  });

  // Puntos articulares
  Object.values(puntos).forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffc107';
    ctx.fill();
  });

  // Ángulo entrada mano
  const angulo = (42 + Math.sin(frame * 0.1) * 3).toFixed(1);
  ctx.fillStyle = 'rgba(79,195,247,0.15)';
  ctx.beginPath();
  ctx.moveTo(puntos.mano_d.x, puntos.mano_d.y);
  ctx.arc(puntos.mano_d.x, puntos.mano_d.y, 30, -0.8, 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4fc3f7';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Label ángulo
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 11px Segoe UI';
  ctx.fillText(angulo + '°', puntos.mano_d.x + 15, puntos.mano_d.y - 20);

  // Línea trayectoria
  ctx.strokeStyle = 'rgba(255,193,7,0.4)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(puntos.cadera.x, puntos.cadera.y);
  ctx.lineTo(puntos.mano_d.x, puntos.mano_d.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Info frame
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(8, 250, 200, 22);
  ctx.fillStyle = '#78909c';
  ctx.font = '10px Segoe UI';
  ctx.fillText(`YOLO-Pose | Frame ${frame} | 17 keypoints`, 14, 264);

  document.getElementById('y-angulo').textContent = angulo + '°';
}

function dibujarGraficoAngulos() {
  if (chartAngulos) chartAngulos.destroy();
  const ctx = document.getElementById('chart-angulos').getContext('2d');
  chartAngulos = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Hombro', 'Codo', 'Cadera', 'Rodilla', 'Entrada mano', 'Alineación'],
      datasets: [{
        label: 'Atleta',
        data: [145, 160, 175, 155, 42, 88],
        borderColor: '#4fc3f7',
        backgroundColor: 'rgba(79,195,247,0.15)',
        pointBackgroundColor: '#4fc3f7'
      }, {
        label: 'Élite',
        data: [150, 165, 178, 158, 44, 92],
        borderColor: '#ffc107',
        backgroundColor: 'rgba(255,193,7,0.1)',
        pointBackgroundColor: '#ffc107'
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#b0bec5' } } },
      scales: {
        r: {
          ticks: { color: '#546e7a', backdropColor: 'transparent' },
          grid: { color: '#1e2a3a' },
          pointLabels: { color: '#b0bec5', font: { size: 11 } }
        }
      }
    }
  });
}

function iniciarAnalisis() {
  if (animacionInterval) return;
  const canvas = document.getElementById('pose-canvas');
  const ctx = canvas.getContext('2d');
  animacionInterval = setInterval(() => {
    frameCount++;
    dibujarPoseNadador(ctx, frameCount);
  }, 80);
}

function detenerAnalisis() {
  clearInterval(animacionInterval);
  animacionInterval = null;
}

// ─── CHATBOT ───────────────────────────────────────────────
async function enviarConsulta() {
  const nadador_id = document.getElementById('chat-nadador').value;
  const pregunta = document.getElementById('chat-input').value;
  if (!nadador_id || !pregunta) {
    alert('Selecciona un nadador y escribe una pregunta');
    return;
  }
  const chatBox = document.getElementById('chat-box');
  chatBox.innerHTML += `
    <div class="msg user">
      <div class="name">Entrenador</div>
      <div class="bubble">${pregunta}</div>
    </div>`;
  chatBox.innerHTML += `
    <div class="msg bot" id="loading-msg">
      <div class="name">IA</div>
      <div class="bubble loading">Analizando datos del atleta...</div>
    </div>`;
  chatBox.scrollTop = chatBox.scrollHeight;
  document.getElementById('chat-input').value = '';

  const res = await fetch(API + '/consulta-entrenador', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nadador_id: parseInt(nadador_id), pregunta })
  });
  const data = await res.json();
  document.getElementById('loading-msg').remove();
  chatBox.innerHTML += `
    <div class="msg bot">
      <div class="name">IA Entrenador — ${data.nadador}</div>
      <div class="bubble">${data.respuesta}</div>
    </div>`;
  chatBox.scrollTop = chatBox.scrollHeight;
}

// ─── COMPETENCIAS ──────────────────────────────────────────
async function cargarCompetencias() {
  const id = document.getElementById('comp-nadador').value;
  if (!id) return;
  const data = await fetch(API + '/competencias/' + id).then(r => r.json());
  const tbody = document.getElementById('tabla-competencias');
  tbody.innerHTML = data.map(c => `
    <tr>
      <td>${c.nombre_competencia}</td>
      <td>${c.fecha}</td>
      <td><span class="badge badge-blue">${c.estilo}</span></td>
      <td>${c.distancia_metros}m</td>
      <td><span class="badge badge-green">${c.tiempo_segundos}s</span></td>
      <td><span class="badge badge-amber">#${c.posicion}</span></td>
    </tr>`).join('');
}

// ─── INICIO ────────────────────────────────────────────────
cargarDashboard();
cargarNadadores();