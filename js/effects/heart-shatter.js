
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

export function createHeartShatter(container, options = {}) {
  if (!container) {
    throw new Error("Heart container is required.");
  }

  const settings = {
    onBreak: options.onBreak || (() => {}),
    onReassemble: options.onReassemble || (() => {}),
    breakDuration: options.breakDuration || 1100,
    reassembleDuration: options.reassembleDuration || 1000
  };

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    1,
    0.1,
    100
  );

  camera.position.z = 5;

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(
    container.clientWidth || 300,
    container.clientHeight || 300
  );

  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.cursor = "pointer";
  renderer.domElement.setAttribute("role", "button");
  renderer.domElement.setAttribute(
    "aria-label",
    "Tap to break or rebuild the glass heart"
  );
  renderer.domElement.tabIndex = 0;

  container.appendChild(renderer.domElement);

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 1.8));

  const pinkLight = new THREE.PointLight(
    0xff77c8,
    35,
    12
  );
  pinkLight.position.set(-2, 2, 4);
  scene.add(pinkLight);

  const whiteLight = new THREE.PointLight(
    0xffffff,
    25,
    10
  );
  whiteLight.position.set(2, -1, 3);
  scene.add(whiteLight);

  // Heart shape
  const heartShape = new THREE.Shape();

  heartShape.moveTo(0, -1.1);
  heartShape.bezierCurveTo(
    -1.2, -0.2,
    -1.7, 0.8,
    -0.9, 1.25
  );
  heartShape.bezierCurveTo(
    -0.35, 1.55,
    0, 1.1,
    0, 0.8
  );
  heartShape.bezierCurveTo(
    0, 1.1,
    0.35, 1.55,
    0.9, 1.25
  );
  heartShape.bezierCurveTo(
    1.7, 0.8,
    1.2, -0.2,
    0, -1.1
  );

  const heartGeometry = new THREE.ExtrudeGeometry(
    heartShape,
    {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
      curveSegments: 16
    }
  );

  heartGeometry.center();

  const heartMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xff72b8,
    metalness: 0.08,
    roughness: 0.12,
    transmission: 0.25,
    thickness: 0.8,
    transparent: true,
    opacity: 0.92,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide
  });

  const heart = new THREE.Mesh(
    heartGeometry,
    heartMaterial
  );

  scene.add(heart);

  // Glass fragments
  const flatGeometry = new THREE.ShapeGeometry(
    heartShape,
    12
  );

  const positions = flatGeometry.attributes.position;
  const indices = flatGeometry.getIndex();

  const shards = [];

  const shardMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffa0d0,
    metalness: 0.12,
    roughness: 0.08,
    transmission: 0.3,
    thickness: 0.5,
    transparent: true,
    opacity: 0.95,
    clearcoat: 1,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < indices.count; i += 3) {
    const a = indices.getX(i);
    const b = indices.getX(i + 1);
    const c = indices.getX(i + 2);

    const points = [
      new THREE.Vector2(
        positions.getX(a),
        positions.getY(a)
      ),
      new THREE.Vector2(
        positions.getX(b),
        positions.getY(b)
      ),
      new THREE.Vector2(
        positions.getX(c),
        positions.getY(c)
      )
    ];

    const center = new THREE.Vector2(
      (points[0].x + points[1].x + points[2].x) / 3,
      (points[0].y + points[1].y + points[2].y) / 3
    );

    const triangle = new THREE.Shape();

    triangle.moveTo(
      points[0].x - center.x,
      points[0].y - center.y
    );

    triangle.lineTo(
      points[1].x - center.x,
      points[1].y - center.y
    );

    triangle.lineTo(
      points[2].x - center.x,
      points[2].y - center.y
    );

    triangle.closePath();

    const geometry = new THREE.ExtrudeGeometry(
      triangle,
      {
        depth: 0.055,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelSize: 0.008,
        bevelThickness: 0.008
      }
    );

    const material = shardMaterial.clone();

    const shard = new THREE.Mesh(
      geometry,
      material
    );

    shard.position.set(
      center.x,
      center.y,
      0
    );

    shard.userData.origin = shard.position.clone();
    shard.userData.rotation = shard.rotation.clone();

    shard.userData.direction = new THREE.Vector3(
      (Math.random() - 0.5) * 2.4,
      (Math.random() - 0.5) * 2.4,
      Math.random() * 2 - 0.4
    );

    shard.userData.spin = new THREE.Vector3(
      Math.random() * 3 - 1.5,
      Math.random() * 3 - 1.5,
      Math.random() * 3 - 1.5
    );

    shard.visible = false;

    shards.push(shard);
    scene.add(shard);
  }

  // Animation state
  let mode = "idle";
  let animationStart = 0;
  let animationDuration = 0;
  let animationFrame = 0;
  let destroyed = false;

  const clock = new THREE.Clock();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOut(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function breakHeart() {
    if (destroyed || mode !== "idle") return;

    mode = "breaking";
    animationStart = performance.now();
    animationDuration = settings.breakDuration;

    heart.visible = false;

    shards.forEach(shard => {
      shard.visible = true;
      shard.material.opacity = 0.95;
    });

    settings.onBreak();
  }

  function reassembleHeart() {
    if (destroyed || mode !== "broken") return;

    mode = "reassembling";
    animationStart = performance.now();
    animationDuration = settings.reassembleDuration;

    settings.onReassemble();
  }

  function toggleHeart() {
    if (mode === "idle") {
      breakHeart();
    } else if (mode === "broken") {
      reassembleHeart();
    }
  }

  function handleKey(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleHeart();
    }
  }

  renderer.domElement.addEventListener(
    "click",
    toggleHeart
  );

  renderer.domElement.addEventListener(
    "keydown",
    handleKey
  );

  // Main animation loop
  function animate() {
    if (destroyed) return;

    animationFrame = requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();

    if (mode === "idle") {
      heart.position.y = Math.sin(elapsed * 1.5) * 0.09;
      heart.rotation.y = Math.sin(elapsed * 0.8) * 0.12;
      heart.rotation.z = Math.sin(elapsed) * 0.025;

      const pulse = 1 + Math.sin(elapsed * 2.5) * 0.025;
      heart.scale.setScalar(pulse);
    }

    if (mode === "breaking") {
      const progress = Math.min(
        (performance.now() - animationStart) /
        animationDuration,
        1
      );

      const eased = easeOut(progress);

      shards.forEach(shard => {
        const origin = shard.userData.origin;
        const direction = shard.userData.direction;
        const spin = shard.userData.spin;

        shard.position.set(
          origin.x + direction.x * eased,
          origin.y + direction.y * eased,
          direction.z * eased
        );

        shard.rotation.set(
          spin.x * eased,
          spin.y * eased,
          spin.z * eased
        );

        shard.material.opacity = Math.max(
          0,
          0.95 - progress * 0.25
        );
      });

      if (progress >= 1) {
        mode = "broken";
      }
    }

    if (mode === "reassembling") {
      const progress = Math.min(
        (performance.now() - animationStart) /
        animationDuration,
        1
      );

      const eased = easeInOut(progress);

      shards.forEach(shard => {
        const origin = shard.userData.origin;
        const direction = shard.userData.direction;
        const rotation = shard.userData.rotation;
        const spin = shard.userData.spin;

        shard.position.set(
          origin.x + direction.x * (1 - eased),
          origin.y + direction.y * (1 - eased),
          direction.z * (1 - eased)
        );

        shard.rotation.set(
          rotation.x + spin.x * (1 - eased),
          rotation.y + spin.y * (1 - eased),
          rotation.z + spin.z * (1 - eased)
        );

        shard.material.opacity = 0.95;
      });

      if (progress >= 1) {
        shards.forEach(shard => {
          shard.visible = false;
        });

        heart.visible = true;
        heart.scale.setScalar(1);
        heart.rotation.set(0, 0, 0);
        heart.position.set(0, 0, 0);

        mode = "idle";
      }
    }

    renderer.render(scene, camera);
  }

  // Responsive canvas
  const resizeObserver = new ResizeObserver(() => {
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  });

  resizeObserver.observe(container);

  animate();

  return {
    breakHeart,
    reassembleHeart,

    getState() {
      return mode;
    },

    dispose() {
      destroyed = true;

      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();

      renderer.domElement.removeEventListener(
        "click",
        toggleHeart
      );

      renderer.domElement.removeEventListener(
        "keydown",
        handleKey
      );

      heartGeometry.dispose();
      heartMaterial.dispose();
      flatGeometry.dispose();

      shards.forEach(shard => {
        shard.geometry.dispose();
        shard.material.dispose();
      });

      shardMaterial.dispose();
      renderer.dispose();

      container.removeChild(renderer.domElement);
    }
  };
}
