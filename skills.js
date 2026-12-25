document.querySelectorAll(".signature .card-faces").forEach((faces) => {
    const front = faces.querySelector(".card-front");
    const back = faces.querySelector(".card-back");
    const frontButton = front.querySelector(".card-turn");
    const backButton = back.querySelector(".card-turn");

    function flipCard() {
        const flipped = faces.classList.toggle("is-flipped");
        front.inert = flipped;
        back.inert = !flipped;
        const visibleButton = flipped ? backButton : frontButton;
        visibleButton.focus({ preventScroll: true });
    }

    frontButton.addEventListener("click", flipCard);
    backButton.addEventListener("click", flipCard);
});

const labCategories = document.querySelectorAll(".lab-categories a");
const labFeatures = document.querySelectorAll(".lab-feature");
const labTitle = document.querySelector(".lab-details h3");
const labProjectTitle = document.querySelector("#lab-project-title");
const labPreview = document.querySelector(".lab-project-preview:not(#lab-default-preview)");
const labDefaultPreview = document.querySelector("#lab-default-preview");
const labGuerlain = document.querySelector("#lab-guerlain");
const labRalph = document.querySelector("#lab-ralph-lauren");
const labRalphPreview = document.querySelector("#lab-ralph-preview");
const labGaleries = document.querySelector("#lab-galeries-lafayette");
const labGaleriesPreview = document.querySelector("#lab-galeries-preview");
const labMontblanc = document.querySelector("#lab-montblanc");
const labMontblancPreview = document.querySelector("#lab-montblanc-preview");
const labConsulting = document.querySelector(".lab-consulting");

function updateLabPreview() {
    labDefaultPreview.hidden = labConsulting.hidden || Boolean(labConsulting.querySelector("details[open]"));
    labPreview.hidden = labConsulting.hidden || !labGuerlain.open;
    labRalphPreview.hidden = labConsulting.hidden || !labRalph.open;
    labGaleriesPreview.hidden = labConsulting.hidden || !labGaleries.open;
    labMontblancPreview.hidden = labConsulting.hidden || !labMontblanc.open;
}

labGuerlain.addEventListener("toggle", updateLabPreview);
labRalph.addEventListener("toggle", updateLabPreview);
labGaleries.addEventListener("toggle", updateLabPreview);
labMontblanc.addEventListener("toggle", updateLabPreview);
updateLabPreview();

labCategories.forEach((category) => {
    category.addEventListener("click", (event) => {
        event.preventDefault();
        const consulting = category.textContent.trim() === "Consulting";
        labCategories.forEach((item) => item.removeAttribute("aria-current"));
        category.setAttribute("aria-current", "page");
        labFeatures.forEach((feature) => {
            feature.hidden = category.hash !== `#${feature.id}`;
        });
        if (labTitle) labTitle.textContent = consulting ? "Projets de conseil" : category.textContent.trim();
        labConsulting.hidden = !consulting;
        updateLabPreview();
        labProjectTitle.textContent = category.textContent.trim();
    });
});
