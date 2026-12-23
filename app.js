
const startButton = document.getElementById("startButton");
const chapters = document.getElementById("chapters");

startButton.addEventListener("click", () => {
  chapters.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth"
  });
});

document.querySelectorAll(".card").forEach((card, index) => {
  card.addEventListener("click", () => {
    const messages = [
      "Our special journey is coming soon.",
      "Family memories are being prepared.",
      "Little surprises are waiting for you."
    ];

    alert(messages[index]);
  });
});
