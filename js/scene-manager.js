
export class SceneManager {
  constructor(container) {
    if (!container) {
      throw new Error("Scene container not found.");
    }

    this.container = container;
    this.currentScene = "opening";
    this.heartEffect = null;
    this.destroyed = false;
  }

  async goTo(sceneName) {
    if (this.destroyed) return;

    if (sceneName === "heart") {
      await this.showHeartScene();
      return;
    }

    console.warn("Unknown scene:", sceneName);
  }

  async showHeartScene() {
    if (this.currentScene === "heart") return;

    this.heartEffect?.dispose();
    this.heartEffect = null;

    this.currentScene = "heart";

    this.container.innerHTML = `
      <section class="scene active scene-enter">
        <div class="opening-content">

          <p class="eyebrow">
            A SPECIAL SURPRISE
          </p>

          <h1 class="main-title">
            A Little
            <span>Heart Magic</span>
          </h1>

          <p class="opening-description">
            Every little surprise begins with a little magic.
          </p>

          <div class="heart-shatter-section">
            <div
              id="heart-container"
              class="heart-shatter-container"
            ></div>
          </div>

          <p class="heart-shatter-hint" id="heart-hint">
            TAP THE HEART TO BREAK IT
          </p>

          <button
            id="rebuild-heart"
            class="magic-button"
            type="button"
          >
            Rebuild Heart
          </button>

        </div>
      </section>
    `;

    const container = this.container.querySelector(
      "#heart-container"
    );

    const hint = this.container.querySelector(
      "#heart-hint"
    );

    try {
      const { createHeartShatter } = await import(
        "./effects/heart-shatter.js"
      );

      if (this.destroyed || this.currentScene !== "heart") {
        return;
      }

      this.heartEffect = createHeartShatter(container, {
        onBreak: () => {
          hint.textContent = "A LITTLE MAGIC HAPPENED";
        },

        onReassemble: () => {
          hint.textContent = "REBUILDING THE HEART...";
        }
      });

      this.container
        .querySelector("#rebuild-heart")
        .addEventListener("click", () => {
          if (this.heartEffect?.getState() === "broken") {
            this.heartEffect.reassembleHeart();
          }
        });

    } catch (error) {
      console.error("Heart scene failed:", error);

      hint.textContent =
        "The 3D effect could not load. Please check your internet.";
    }
  }

  dispose() {
    this.destroyed = true;

    this.heartEffect?.dispose();
    this.heartEffect = null;

    this.container.innerHTML = "";
  }
}
