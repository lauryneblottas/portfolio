import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const gallery = document.querySelector("#lab-nez");
const orbit = gallery.querySelector(".nez-orbit");
const viewer = gallery.querySelector(".nez-viewer");
const status = gallery.querySelector(".nez-status");
const cards = [...gallery.querySelectorAll(".nez-card")];

const startAngle = -Math.PI / 2;
const angleRange = Math.PI * 4;
const topRadius = 260;
const bottomRadius = 160;
const helixHeight = 750;
const baseSpeed = .075;
let renderer;

function panelSize(index) {
    const last = cards.length - 1;
    if (last === 0) return 240;
    const fraction = index / last;
    const neighbor = index === last ? fraction - 1 / last : fraction + 1 / last;
    const radius = topRadius + (bottomRadius - topRadius) * fraction;
    const neighborRadius = topRadius + (bottomRadius - topRadius) * neighbor;
    const stepAngle = angleRange / last;
    const chord = Math.hypot(
        radius - neighborRadius * Math.cos(stepAngle),
        neighborRadius * Math.sin(stepAngle)
    );
    const verticalStep = helixHeight / last;
    return Math.hypot(chord, verticalStep) * .985;
}

function makePanelGeometry(t, size) {
    const angle = startAngle + angleRange * t;
    const radius = topRadius + (bottomRadius - topRadius) * t;
    const dr = (bottomRadius - topRadius) / angleRange;
    const dy = -helixHeight / angleRange;
    const centerlineSpeed = Math.hypot(
        dr * Math.cos(angle) - radius * Math.sin(angle),
        dy,
        dr * Math.sin(angle) + radius * Math.cos(angle)
    );
    const thetaSpan = size / centerlineSpeed;
    const columns = 18;
    const rows = 12;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let row = 0; row <= rows; row++) {
        const across = row / rows - .5;
        for (let column = 0; column <= columns; column++) {
            const along = column / columns;
            const theta = angle + (along - .5) * thetaSpan;
            const progress = (theta - startAngle) / angleRange;
            const localRadius = topRadius + (bottomRadius - topRadius) * progress;
            const localY = helixHeight / 2 - helixHeight * progress;
            const localDr = (bottomRadius - topRadius) / angleRange;
            const localTangent = new THREE.Vector3(
                localDr * Math.cos(theta) - localRadius * Math.sin(theta),
                dy,
                localDr * Math.sin(theta) + localRadius * Math.cos(theta)
            ).normalize();
            const radial = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
            const acrossDirection = localTangent.clone().cross(radial).normalize();
            const position = new THREE.Vector3(
                localRadius * Math.cos(theta),
                localY,
                localRadius * Math.sin(theta)
            ).addScaledVector(acrossDirection, across * size);

            positions.push(position.x, position.y, position.z);
            uvs.push(1 - along, row / rows);
        }
    }

    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const a = row * (columns + 1) + column;
            const b = a + columns + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function loadTexture(loader, image) {
    return new Promise((resolve, reject) => {
        loader.load(image.currentSrc || image.src, resolve, undefined, reject);
    });
}

function showFallback(error) {
    status.textContent = "La galerie 3D est indisponible ; une version simplifiée reste accessible.";
    status.classList.remove("visually-hidden");
    gallery.classList.add("nez-fallback");
    console.error("Unable to initialize the Three.js gallery.", error);
}

async function initializeGallery() {
    const textureLoader = new THREE.TextureLoader();
    const textures = await Promise.all(cards.map((card) => loadTexture(
        textureLoader,
        card.querySelector("img")
    )));
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 1, 10000);
    const helix = new THREE.Group();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const meshes = [];
    const imageNames = cards.map((card) => card.getAttribute("aria-label"));

    camera.position.z = 1650;
    scene.add(helix);

    textures.forEach((texture, index) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
        const fraction = cards.length === 1 ? 0 : index / (cards.length - 1);
        const size = panelSize(index);
        const material = new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide,
            toneMapped: false
        });
        material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
                "texture2D( map, vMapUv )",
                "gl_FrontFacing ? texture2D( map, vMapUv ) : vec4( 0.973, 0.923, 0.880, 1.0 )"
            );
        };
        material.customProgramCacheKey = () => "outward-readable-neutral-backface";
        const panel = new THREE.Mesh(makePanelGeometry(fraction, size), material);
        panel.userData.cardIndex = index;
        meshes.push(panel);
        helix.add(panel);
    });

    const canvas = renderer.domElement;
    canvas.className = "nez-canvas";
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "group");
    canvas.setAttribute("aria-roledescription", "galerie 3D interactive");
    canvas.setAttribute("aria-label", "Galerie 3D. Utilisez les flèches pour parcourir les fiches, puis Entrée pour agrandir.");
    orbit.append(canvas);
    orbit.classList.add("has-3d");

    function resize() {
        const width = orbit.clientWidth;
        const height = orbit.clientHeight;
        if (!width || !height) return;
        const scale = width / 900;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = 1650 * scale;
        camera.near = scale;
        camera.far = 10000 * scale;
        camera.updateProjectionMatrix();
        helix.scale.setScalar(scale);
    }

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(orbit);
    } else {
        window.addEventListener("resize", resize);
    }
    resize();

    let speed = baseSpeed;
    let scrollSpeed = baseSpeed;
    let scrollUntil = 0;
    let hovered = false;
    let keyboardIndex = 0;
    let previousFrame = 0;
    let drag = null;
    let frame = 0;
    let inViewport = false;

    function intersectedCard(event) {
        const bounds = canvas.getBoundingClientRect();
        pointer.set(
            ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
            -((event.clientY - bounds.top) / bounds.height) * 2 + 1
        );
        raycaster.setFromCamera(pointer, camera);
        helix.updateMatrixWorld(true);
        return raycaster.intersectObjects(meshes, false)[0]?.object.userData.cardIndex ?? -1;
    }

    function updateAccessibleSelection(index) {
        keyboardIndex = (index + cards.length) % cards.length;
        const name = imageNames[keyboardIndex];
        canvas.setAttribute("aria-label",
            `${name}, fiche ${keyboardIndex + 1} sur ${cards.length}. Flèches pour parcourir, Entrée pour agrandir.`);
        status.textContent = `Fiche ${keyboardIndex + 1} sur ${cards.length} : ${name}.`;
    }

    gallery.addEventListener("nez:selection", (event) => updateAccessibleSelection(event.detail.index));

    canvas.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            updateAccessibleSelection(keyboardIndex + direction);
            helix.rotation.y += direction * Math.PI / 5;
        } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            gallery.dispatchEvent(new CustomEvent("nez:open", { detail: { index: keyboardIndex } }));
        }
    });

    canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, moved: false };
        canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
        if (drag) {
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            drag.x = event.clientX;
            drag.y = event.clientY;
            drag.moved ||= Math.abs(dx) + Math.abs(dy) > 4;
            helix.rotation.y += dx * .006;
            helix.rotation.x = THREE.MathUtils.clamp(helix.rotation.x + dy * .001, -.18, .18);
            hovered = false;
            return;
        }
        hovered = intersectedCard(event) >= 0;
        canvas.style.cursor = hovered ? "pointer" : "grab";
    });
    canvas.addEventListener("pointerup", (event) => {
        if (!drag) return;
        if (!drag.moved) {
            const index = intersectedCard(event);
            if (index >= 0) gallery.dispatchEvent(new CustomEvent("nez:open", { detail: { index } }));
        }
        drag = null;
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointercancel", () => {
        drag = null;
        hovered = false;
    });
    canvas.addEventListener("pointerleave", () => {
        if (!drag) hovered = false;
    });
    orbit.addEventListener("wheel", (event) => {
        scrollSpeed = THREE.MathUtils.clamp(scrollSpeed - event.deltaY * .001, -.45, .45);
        scrollUntil = performance.now() + 1200;
    }, { passive: true });

    function scheduleFrame() {
        if (!frame && inViewport && !document.hidden) {
            previousFrame = performance.now();
            frame = requestAnimationFrame(animate);
        }
    }

    function stopFrame() {
        cancelAnimationFrame(frame);
        frame = 0;
    }

    function animate(now) {
        const delta = Math.min((now - previousFrame) / 1000, .05);
        previousFrame = now;
        const paused = gallery.classList.contains("is-paused") || viewer.open;
        const targetSpeed = paused
            ? 0
            : hovered
                ? baseSpeed * .18
                : now < scrollUntil
                    ? scrollSpeed
                    : baseSpeed;
        speed = THREE.MathUtils.damp(speed, targetSpeed, 3, delta);
        if (!paused) helix.rotation.y += speed * delta;
        if (orbit.clientWidth) renderer.render(scene, camera);
        frame = requestAnimationFrame(animate);
    }

    if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
            inViewport = entries.some((entry) => entry.isIntersecting);
            if (inViewport) scheduleFrame();
            else stopFrame();
        }).observe(orbit);
    } else {
        inViewport = true;
        scheduleFrame();
    }
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopFrame();
        else scheduleFrame();
    });
}

initializeGallery().catch((error) => {
    orbit.classList.remove("has-3d");
    orbit.querySelector(".nez-canvas")?.remove();
    renderer?.dispose();
    showFallback(error);
});
