const gallery = document.querySelector("#lab-nez");
const cards = [...gallery.querySelectorAll(".nez-card")];
const motion = gallery.querySelector(".nez-motion");
const viewer = gallery.querySelector(".nez-viewer");
const fullImage = viewer.querySelector("img");
let selected = 0;

function spiralPoint(t) {
    const radius = 28 - 12 * t;
    const angle = 4 * Math.PI * t - Math.PI / 2;
    return {
        x: 50 + radius * Math.cos(angle),
        y: 12 + 76 * t,
        depth: radius * Math.sin(angle) * .2,
        angle
    };
}

cards.forEach((card, index) => {
    const fraction = cards.length === 1 ? 0 : index / (cards.length - 1);
    const { x, y, depth, angle } = spiralPoint(fraction);
    card.style.setProperty("--x", x + "%");
    card.style.setProperty("--y", y + "%");
    card.style.setProperty("--size", (16.5 - 4 * fraction) + "%");
    card.style.setProperty("--depth", depth + "cqw");
    card.style.setProperty("--yaw", Math.cos(angle) * 14 + "deg");
    card.style.setProperty("--tilt", Math.sin(angle) * 7 + "deg");
    card.setAttribute("aria-pressed", "false");
    card.addEventListener("click", () => openPortrait(index));
});

function openPortrait(index) {
    selectPortrait(index);
    viewer.showModal();
}

function selectPortrait(index) {
    selected = (index + cards.length) % cards.length;
    cards.forEach((card, cardIndex) => card.setAttribute("aria-pressed", String(cardIndex === selected)));
    const image = cards[selected].querySelector("img");
    fullImage.src = image.currentSrc || image.src;
    fullImage.alt = image.alt;
    gallery.dispatchEvent(new CustomEvent("nez:selection", { detail: { index: selected } }));
}

gallery.addEventListener("nez:open", (event) => openPortrait(event.detail.index));
gallery.querySelector(".nez-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
});
gallery.querySelectorAll(".nez-prev, .nez-next").forEach((button) => {
    const step = button.classList.contains("nez-prev") ? -1 : 1;
    button.addEventListener("click", () => selectPortrait(selected + step));
});
viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        selectPortrait(selected + (event.key === "ArrowLeft" ? -1 : 1));
    }
});
viewer.addEventListener("close", () => {
    const canvas = gallery.querySelector(".nez-canvas");
    (canvas || cards[selected]).focus({ preventScroll: true });
});

function pauseSpiral(paused) {
    gallery.classList.toggle("is-paused", paused);
    motion.title = paused ? "Lancer la rotation" : "Mettre la rotation en pause";
    motion.setAttribute("aria-label", motion.title);
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
pauseSpiral(reducedMotion.matches);
reducedMotion.addEventListener("change", () => pauseSpiral(reducedMotion.matches));
motion.addEventListener("click", () => pauseSpiral(!gallery.classList.contains("is-paused")));

const threeScript = document.createElement("script");
threeScript.type = "module";
threeScript.src = "nez-3d.js";
threeScript.addEventListener("error", (error) => {
    const status = gallery.querySelector(".nez-status");
    status.textContent = "La galerie 3D est indisponible ; une version simplifiée reste accessible.";
    status.classList.remove("visually-hidden");
    gallery.classList.add("nez-fallback");
    console.error("Unable to load the Three.js gallery.", error);
});
document.head.append(threeScript);
