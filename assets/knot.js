// A trefoil with a twisting elliptical cross section. All dimensions below
// refer to the same 800 x 600 drawing space, independent of pixel density.
(() => {
  const canvas = document.querySelector(".knot");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { cos, sin, PI } = Math;
  const tau = PI * 2;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const steps = 360;
  const strands = 76;
  const centerline = [];

  for (let i = 0; i <= steps; i++) {
    const t = tau * i / steps;
    const dx = cos(t) + 4 * cos(2 * t);
    const dy = -sin(t) + 4 * sin(2 * t);
    const a = Math.atan2(dy, dx);
    const b = Math.atan2(-3 * cos(3 * t), Math.hypot(dx, dy));
    centerline.push({
      x: sin(t) + 2 * sin(2 * t), y: cos(t) - 2 * cos(2 * t), z: -sin(3 * t),
      nx: -sin(a), ny: cos(a),
      bx: -sin(b) * cos(a), by: -sin(b) * sin(a), bz: cos(b),
      twist: 1.5 * t + 0.55
    });
  }

  // Build each strand once. Pointer movement only changes the projection.
  const paths = Array.from({ length: strands }, (_, j) => {
    const phase = tau * j / strands;
    const points = new Float32Array(centerline.length * 3);
    let i = 0;
    for (const p of centerline) {
      const angle = phase + p.twist;
      const u = .82 * cos(angle) * cos(p.twist) - .46 * sin(angle) * sin(p.twist);
      const v = .82 * cos(angle) * sin(p.twist) + .46 * sin(angle) * cos(p.twist);
      points[i++] = p.x + u * p.nx + v * p.bx;
      points[i++] = p.y + u * p.ny + v * p.by;
      points[i++] = p.z + v * p.bz;
    }
    return { points, width: j % 13 === 0 ? 1.45 : .87, opacity: .8 + .2 * cos(5 * phase) };
  });

  function stars(light) {
    // A repeatable field so that the points stay still during rotation.
    let seed = 127;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.fillStyle = light ? "#2754c7" : "#b3cdff";
    for (let i = 0; i < 680; i++) {
      const x = random() * 800, y = random() * 600;
      const r = 0.3 + random() ** 4 * 1.25;
      const edge = Math.min(1, x / 120, (800 - x) / 120, y / 75, (600 - y) / 75);
      ctx.globalAlpha = (light ? .42 : .8) * edge * random();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = light ? "#446dd852" : "#79a6f05e";
    ctx.lineWidth = 1.1;
    for (const [x, y] of [[103,191], [652,99], [697,425], [215,529]]) {
      ctx.beginPath();
      ctx.moveTo(x-5,y); ctx.lineTo(x+5,y);
      ctx.moveTo(x,y-5); ctx.lineTo(x,y+5);
      ctx.stroke();
    }
    ctx.lineWidth = .8;
    for (const [rx, ry, tilt, t] of [[390,141,-.4,3.8],[343,218,.35,5.63]]) {
      ctx.beginPath();
      ctx.ellipse(410, 299, rx, ry, tilt, 0, tau);
      ctx.stroke();
      const x = 410 + rx * cos(t) * cos(tilt) - ry * sin(t) * sin(tilt);
      const y = 299 + rx * cos(t) * sin(tilt) + ry * sin(t) * cos(tilt);
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, tau);
      ctx.shadowColor = "#579aff";
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function draw(yaw, pitch) {
    const light = document.body.classList.contains("quarto-light");
    ctx.clearRect(0, 0, 800, 600);
    stars(light);
    const scale = 87;
    const roll = -.36;
    const ink = ctx.createLinearGradient(135, 340, 685, 230);
    const colors = light ? ["#1680d9","#145bec","#4046cf","#723acc"] :
      ["#36cdff","#267bff","#5852ff","#bd82ff"];
    colors.forEach((c,i) => ink.addColorStop(i / 3, c));
    ctx.strokeStyle = ink;
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";

    for (const { points, width, opacity } of paths) {
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i], y = points[i + 1], z = points[i + 2];
        const dx = x * cos(yaw) - z * sin(yaw);
        const dy = y * cos(pitch) - (z * cos(yaw) + x * sin(yaw)) * sin(pitch);
        ctx.lineTo(403 + scale * (dx * cos(roll) - dy * sin(roll)),
                   333 + scale * (dx * sin(roll) + dy * cos(roll)) * .8);
      }
      ctx.lineWidth = width;
      ctx.globalAlpha = (light ? .52 : .7) * opacity;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  let yaw = -.3, pitch = .32, toYaw = yaw, toPitch = pitch;
  let frame;
  function animate() {
    yaw += (toYaw - yaw) * .11;
    pitch += (toPitch - pitch) * .11;
    draw(yaw, pitch);
    frame = Math.abs(toYaw-yaw) + Math.abs(toPitch-pitch) > .001
      ? requestAnimationFrame(animate) : null;
  }

  function aim(x, y) {
    toYaw = -.3 + x * .25;
    toPitch = .32 + y * .2;
    if (!frame) frame = requestAnimationFrame(animate);
  }

  canvas.addEventListener("pointermove", e => {
    if (!motion.matches && e.pointerType === "mouse") {
      aim(e.offsetX / canvas.clientWidth - .5, e.offsetY / canvas.clientHeight - .5);
    }
  });
  canvas.addEventListener("pointerleave", () => {
    if (!motion.matches) aim(0, 0);
  });
  let lastWidth = 0;
  new ResizeObserver(() => {
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio * 1.5, 2.5));
    if (!width || width === lastWidth) return;
    lastWidth = width;
    canvas.width = width;
    canvas.height = width * .75;
    ctx.scale(width / 800, width / 800);
    draw(yaw, pitch);
  }).observe(canvas);
  new MutationObserver(() => draw(yaw, pitch)).observe(document.body, {attributeFilter: ["class"]});
})();
