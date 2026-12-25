const gallery = document.querySelector("#lab-nez");
const cards = [...gallery.querySelectorAll(".nez-card")];
const motion = gallery.querySelector(".nez-motion");
const preview = gallery.querySelector(".nez-enlarge img");
const caption = gallery.querySelector(".nez-pager span");
const viewer = gallery.querySelector(".nez-viewer");
const fullImage = viewer.querySelector("img");
const cover = { src: preview.src, alt: preview.alt };
let selected = 0;

// Coordinates in the SVG's 100 × 100 viewBox also position the cards in percent.
function spiralPoint(t) {
    const radius = 13 + 27 * t;
    const angle = 2.5 * Math.PI * t - Math.PI / 3;
    return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
}

const thread = Array.from({ length: 161 }, (_, i) => spiralPoint(-.45 + i / 100));
gallery.querySelector(".nez-thread polyline").setAttribute("points", thread.join(" "));
const tip = gallery.querySelector(".nez-thread circle");
tip.setAttribute("cx", thread.at(-1)[0]);
tip.setAttribute("cy", thread.at(-1)[1]);

cards.forEach((card, index) => {
    // Wider angular gaps near the centre keep the inner portraits apart.
    const fraction = index / (cards.length - 1);
    const t = .36 * fraction + .32 * (Math.sqrt(1 + 8 * fraction) - 1);
    const [x, y] = spiralPoint(t);
    card.style.left = x + "%";
    card.style.top = y + "%";
    card.style.width = (12 + 5 * t) + "%";
    card.addEventListener("click", () => selectPortrait(index + 1));
});

function selectPortrait(index) {
    const count = cards.length + 1;
    selected = (index + count) % count;
    const card = cards[selected - 1];
    const image = card ? card.querySelector("img") : cover;
    const name = card ? card.getAttribute("aria-label") : "Couverture";
    cards.forEach((button) => button.setAttribute("aria-pressed", button === card));
    caption.textContent = name;
    preview.src = image.src;
    preview.alt = image.alt;
    gallery.querySelector(".nez-enlarge").setAttribute("aria-label",
        card ? "Agrandir la fiche de " + name : "Agrandir la couverture");
    if (viewer.open) updateViewer();
}

function updateViewer() {
    fullImage.src = preview.src;
    fullImage.alt = preview.alt;
}

gallery.querySelector(".nez-enlarge").addEventListener("click", () => {
    updateViewer();
    viewer.showModal();
});
gallery.querySelector(".nez-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
});
gallery.querySelectorAll(".nez-prev, .nez-next").forEach((button) => {
    const step = button.classList.contains("nez-prev") ? -1 : 1;
    button.addEventListener("click", () => selectPortrait(selected + step));
});
gallery.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        selectPortrait(selected + (event.key === "ArrowLeft" ? -1 : 1));
    }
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
