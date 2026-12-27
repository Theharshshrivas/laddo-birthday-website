
export function createAmbientEffects(container, options = {}) {
  const count = Math.min(options.count || 22, 35);

  const layer = document.createElement("div");
  layer.className = "ambient-particle-layer";

  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "0"
  });

  container.appendChild(layer);

  const particles = [];

  for (let i = 0; i < count; i++) {
    const particle = document.createElement("span");

    particle.className = "particle";

    particle.style.left = `${Math.random() * 100}%`;
    particle.style.top = `${Math.random() * 100}%`;

    particle.style.animationDelay =
      `${Math.random() * -12}s`;

    particle.style.animationDuration =
      `${6 + Math.random() * 8}s`;

    const size = 3 + Math.random() * 5;

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;

    layer.appendChild(particle);
    particles.push(particle);
  }

  let disposed = false;

  return {
    dispose() {
      if (disposed) return;

      disposed = true;

      particles.forEach(particle => {
        particle.remove();
      });

      layer.remove();
    }
  };
}
