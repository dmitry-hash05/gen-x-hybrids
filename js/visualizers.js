let activeDnaRaf = null;

export function stopDnaCanvas() {
  if (activeDnaRaf) {
    cancelAnimationFrame(activeDnaRaf);
    activeDnaRaf = null;
  }
}

export function startDnaCanvas(canvas, subject) {
  stopDnaCanvas();
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const stability = Number(subject?.genome_stability || 95);
  let phase = 0;

  function render() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const pairs = 14;
    for (let i = 0; i < pairs; i++) {
      const x = 10 + (i / (pairs - 1)) * (w - 20);
      const t = phase + i * 0.48;
      const amp = (h * 0.34) * (0.85 + (100 - stability) * 0.008);
      const y1 = h / 2 + Math.sin(t) * amp;
      const y2 = h / 2 - Math.sin(t) * amp;

      ctx.strokeStyle = "rgba(226, 168, 75, 0.38)";
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      ctx.fillStyle = Math.cos(t) >= 0 ? "#38bdf8" : "#0ea5e9";
      ctx.beginPath();
      ctx.arc(x, y1, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = Math.cos(t) >= 0 ? "#e2a84b" : "#10b981";
      ctx.beginPath();
      ctx.arc(x, y2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    phase += 0.045;
    activeDnaRaf = requestAnimationFrame(render);
  }
  render();
}

export function drawRadarChart(canvas, metricsA, metricsB = null) {
  if (!canvas || !metricsA) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.34;
  ctx.clearRect(0, 0, w, h);

  const axes = [
    ["vision", "Зрение"],
    ["hearing", "Слух"],
    ["strength", "Сила"],
    ["intellect", "Интеллект"],
    ["reflexes", "Реакция"],
    ["stealth", "Скрытность"],
  ];

  for (let ring = 1; ring <= 4; ring++) {
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.beginPath();
    axes.forEach((_, idx) => {
      const ang = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
      const rr = (r * ring) / 4;
      const x = cx + Math.cos(ang) * rr;
      const y = cy + Math.sin(ang) * rr;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  }

  axes.forEach(([_, label], idx) => {
    const ang = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    ctx.stroke();

    ctx.fillStyle = "#9ab0cc";
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillText(label, cx + Math.cos(ang) * (r + 18), cy + Math.sin(ang) * (r + 18) + 4);
  });

  const drawPoly = (m, fill, stroke) => {
    ctx.beginPath();
    axes.forEach(([key], idx) => {
      const val = Math.max(0, Math.min(100, Number(m[key] || 0))) / 100;
      const ang = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
      const x = cx + Math.cos(ang) * r * val;
      const y = cy + Math.sin(ang) * r * val;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  drawPoly(metricsA, "rgba(56, 189, 248, 0.24)", "#38bdf8");
  if (metricsB) {
    drawPoly(metricsB, "rgba(226, 168, 75, 0.22)", "#e2a84b");
  }
}

export function drawSectorMap(canvas, sectors, activeId, onSelect) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "#040912";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.1)";
  for (let gx = 24; gx < w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 24; gy < h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const pts = sectors.map((s) => ({ ...s, px: (s.x / 100) * w, py: (s.y / 100) * h }));
  ctx.strokeStyle = "rgba(226, 168, 75, 0.3)";
  ctx.setLineDash([4, 4]);
  for (let i = 1; i < pts.length; i++) {
    ctx.beginPath();
    ctx.moveTo(pts[0].px, pts[0].py);
    ctx.lineTo(pts[i].px, pts[i].py);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  pts.forEach((p) => {
    const isAct = p.id === activeId;
    const color = p.status === "ALERT" ? "#ef4444" : isAct ? "#e2a84b" : "#38bdf8";
    ctx.strokeStyle = color;
    ctx.lineWidth = isAct ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(p.px, p.py, isAct ? 15 : 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.px, p.py, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e2ecf8";
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.fillText(p.id, p.px + 18, p.py + 4);
  });

  canvas.onclick = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) / rect.width) * w;
    const my = ((ev.clientY - rect.top) / rect.height) * h;
    const hit = pts.find((p) => Math.hypot(p.px - mx, p.py - my) < 22);
    if (hit && onSelect) onSelect(hit.id);
  };
}
