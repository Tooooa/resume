(function () {
  const canvas = document.getElementById("particle-field");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!canvas || prefersReducedMotion.matches) {
    return;
  }

  const context = canvas.getContext("2d");
  const particles = [];
  const sparks = [];
  const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, active: false, intensity: 0 };
  const palette = [
    "rgba(212, 175, 55, 0.74)",
    "rgba(86, 99, 93, 0.42)",
    "rgba(26, 26, 26, 0.28)",
    "rgba(111, 45, 47, 0.32)",
  ];

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrame = 0;

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const targetCount = Math.min(180, Math.max(72, Math.floor((width * height) / 10500)));
    particles.length = 0;

    for (let index = 0; index < targetCount; index += 1) {
      particles.push(createParticle(Math.random() * width, Math.random() * height));
    }
  }

  function createParticle(x, y) {
    const radius = Math.random() * 2 + 0.55;
    const speed = Math.random() * 0.34 + 0.1;
    const angle = Math.random() * Math.PI * 2;

    return {
      x,
      y,
      originX: x,
      originY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      color: palette[Math.floor(Math.random() * palette.length)],
      drift: Math.random() * 0.012 + 0.004,
    };
  }

  function createSpark(x, y, speedBoost) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 1.45 + 0.45 + speedBoost * 0.018;

    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: Math.random() * 1.9 + 0.7,
      life: 1,
      decay: Math.random() * 0.018 + 0.022,
      color: Math.random() > 0.38 ? "212, 175, 55" : "26, 26, 26",
    };
  }

  function drawParticle(particle) {
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    context.fillStyle = particle.color;
    context.fill();
  }

  function drawSpark(spark) {
    context.beginPath();
    context.arc(spark.x, spark.y, spark.radius * (0.8 + spark.life), 0, Math.PI * 2);
    context.fillStyle = `rgba(${spark.color}, ${spark.life * 0.68})`;
    context.fill();
  }

  function drawConnection(first, second, distance) {
    const opacity = 1 - distance / 142;
    context.beginPath();
    context.moveTo(first.x, first.y);
    context.lineTo(second.x, second.y);
    context.strokeStyle = `rgba(26, 26, 26, ${opacity * 0.08})`;
    context.lineWidth = 1;
    context.stroke();
  }

  function drawPointerGlow() {
    if (!pointer.active || pointer.intensity <= 0.01) {
      return;
    }

    const radius = 92 + pointer.intensity * 34;
    const gradient = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
    gradient.addColorStop(0, `rgba(212, 175, 55, ${0.16 * pointer.intensity})`);
    gradient.addColorStop(0.36, `rgba(212, 175, 55, ${0.06 * pointer.intensity})`);
    gradient.addColorStop(1, "rgba(212, 175, 55, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function updateParticle(particle) {
    particle.x += particle.vx;
    particle.y += particle.vy;

    particle.vx += (particle.originX - particle.x) * particle.drift * 0.002;
    particle.vy += (particle.originY - particle.y) * particle.drift * 0.002;

    if (pointer.active) {
      const dx = particle.x - pointer.x;
      const dy = particle.y - pointer.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 230) {
        const force = (230 - distance) / 230;
        const angle = Math.atan2(dy, dx);
        particle.vx += Math.cos(angle) * force * (0.07 + pointer.intensity * 0.03);
        particle.vy += Math.sin(angle) * force * (0.07 + pointer.intensity * 0.03);
      }
    }

    particle.vx *= 0.992;
    particle.vy *= 0.992;

    if (particle.x < -20 || particle.x > width + 20) {
      particle.vx *= -1;
    }

    if (particle.y < -20 || particle.y > height + 20) {
      particle.vy *= -1;
    }
  }

  function updateSpark(spark) {
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vx *= 0.965;
    spark.vy *= 0.965;
    spark.life -= spark.decay;
  }

  function animate() {
    context.clearRect(0, 0, width, height);
    drawPointerGlow();
    pointer.intensity *= 0.92;

    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      updateParticle(particle);
      drawParticle(particle);

      for (let nextIndex = index + 1; nextIndex < particles.length; nextIndex += 1) {
        const next = particles[nextIndex];
        const dx = particle.x - next.x;
        const dy = particle.y - next.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 142) {
          drawConnection(particle, next, distance);
        }
      }
    }

    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      const spark = sparks[index];
      updateSpark(spark);
      if (spark.life <= 0) {
        sparks.splice(index, 1);
      } else {
        drawSpark(spark);
      }
    }

    animationFrame = window.requestAnimationFrame(animate);
  }

  function addPointerSparks(x, y, movement) {
    const amount = Math.min(8, Math.max(2, Math.round(movement / 18)));

    for (let index = 0; index < amount; index += 1) {
      sparks.push(createSpark(x, y, movement));
    }

    if (sparks.length > 140) {
      sparks.splice(0, sparks.length - 140);
    }
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (event) => {
      const movement = pointer.active
        ? Math.hypot(event.clientX - pointer.lastX, event.clientY - pointer.lastY)
        : 0;

      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
      pointer.active = true;
      pointer.intensity = Math.min(1, pointer.intensity + 0.22 + movement / 260);
      addPointerSparks(pointer.x, pointer.y, movement);
    },
    { passive: true }
  );
  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  });
  window.addEventListener("pagehide", () => {
    window.cancelAnimationFrame(animationFrame);
  });

  resize();
  animate();
})();
