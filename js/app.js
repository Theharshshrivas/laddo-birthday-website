
import { SceneManager } from "./scene-manager.js";
import { createAmbientEffects } from "./effects/ambient.js";

const experience = document.getElementById("experience");
const beginButton = document.getElementById("begin-button");

const manager = new SceneManager(
  document.getElementById("scene-container")
);

// Ambient particles
const ambient = createAmbientEffects(experience, {
  count: 22
});

// Opening interaction
beginButton.addEventListener("click", () => {
  if (beginButton.disabled) return;

  beginButton.disabled = true;
  beginButton.textContent = "Preparing Your Surprise...";

  setTimeout(() => {
    manager.goTo("heart");
  }, 650);
});

// Clean up
window.addEventListener("pagehide", () => {
  ambient.dispose();
  manager.dispose();
});
