
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const controls = new THREE.FlyControls(camera, renderer.domElement);
controls.movementSpeed = 1000;
controls.rollSpeed = Math.PI / 24;
controls.autoForward = false;
controls.dragToLook = true;

const speedControl = document.getElementById('speed');
speedControl.addEventListener('input', (event) => {
    controls.movementSpeed = event.target.value;
});

const textureLoader = new THREE.TextureLoader();

// Add a panoramic Milky Way background
const cubeTextureLoader = new THREE.CubeTextureLoader();
const cubeTexture = cubeTextureLoader.load([
    'textures/milkyway.jpg', 'textures/milkyway.jpg',
    'textures/milkyway.jpg', 'textures/milkyway.jpg',
    'textures/milkyway.jpg', 'textures/milkyway.jpg'
]);
scene.background = cubeTexture;

const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

const sunLight = new THREE.PointLight(0xffffff, 1, 0, 2);
scene.add(sunLight);

// Add Lens Flare
const lensflareTexture = textureLoader.load('textures/lensflare0.png');
const lensflare = new THREE.Lensflare();
lensflare.addElement(new THREE.LensflareElement(lensflareTexture, 300, 0, sunLight.color));
sunLight.add(lensflare);

const clock = new THREE.Clock();

let solarSystemData;
const celestialBodies = {};

const loader = new THREE.FileLoader();
loader.load('data.json', (data) => {
    solarSystemData = JSON.parse(data);
    solarSystemData.forEach(bodyData => {
        createCelestialBody(bodyData);
    });
    solarSystemData.forEach(bodyData => {
        if (bodyData.parent === 'Sun') {
            createOrbitalPath(celestialBodies[bodyData.name].orbitalRadius);
        }
    });
    createStarfield();
    animate();
});

function createCelestialBody(bodyData) {
    const radius = bodyData.name === 'Sun' ? 20 : Math.log10(bodyData.radius) * 2;
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    
    let material;
    if (bodyData.name === 'Sun') {
        material = new THREE.MeshBasicMaterial({
            map: textureLoader.load(bodyData.textureMap)
        });
    } else {
        material = new THREE.MeshStandardMaterial({
            map: textureLoader.load(bodyData.textureMap)
        });
    }

    const body = new THREE.Mesh(geometry, material);
    body.rotation.x = (bodyData.axialTilt || 0) * Math.PI / 180;
    body.rotationPeriod = bodyData.rotationPeriod;
    body.orbitalPeriod = bodyData.orbitalPeriod;
    body.orbitalRadius = bodyData.name === 'Sun' ? 0 : Math.log10(bodyData.orbitalRadius) * 200;
    body.parentName = bodyData.parent;

    if (bodyData.parent) {
        const parent = celestialBodies[bodyData.parent];
        if (parent) {
            parent.add(body);
        }
    } else {
        scene.add(body);
    }

    celestialBodies[bodyData.name] = body;

    if (bodyData.rings) {
        createRings(body, bodyData.rings);
    }

    if (bodyData.moons) {
        bodyData.moons.forEach(moonData => {
            createCelestialBody(moonData);
        });
    }
}

function createRings(parent, ringData) {
    const innerRadius = Math.log10(ringData.innerRadius) * 2;
    const outerRadius = Math.log10(ringData.outerRadius) * 2;
    const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 128);
    const material = new THREE.MeshBasicMaterial({
        map: textureLoader.load(ringData.textureMap),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
    });
    const rings = new THREE.Mesh(geometry, material);
    rings.rotation.x = Math.PI / 2;
    parent.add(rings);
}

function createOrbitalPath(radius) {
    const geometry = new THREE.RingGeometry(radius - 0.1, radius + 0.1, 256);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const path = new THREE.Mesh(geometry, material);
    path.rotation.x = Math.PI / 2;
    scene.add(path);
}

function createStarfield() {
    const starGeometry = new THREE.BufferGeometry();
    const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
    const starVertices = [];
    for (let i = 0; i < 10000; i++) {
        const x = (Math.random() - 0.5) * 20000;
        const y = (Math.random() - 0.5) * 20000;
        const z = (Math.random() - 0.5) * 20000;
        starVertices.push(x, y, z);
    }
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    const starfield = new THREE.Points(starGeometry, starMaterial);
    scene.add(starfield);
}

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    for (const bodyName in celestialBodies) {
        const body = celestialBodies[bodyName];

        if (body.rotationPeriod) {
            body.rotation.y += (Math.PI * 2) / (body.rotationPeriod * 60 * 60) * delta * 1000;
        }

        if (body.parentName) {
            const parent = celestialBodies[body.parentName];
            const orbitalSpeed = body.orbitalPeriod ? (2 * Math.PI) / (body.orbitalPeriod * 24 * 60 * 60) : 0;
            const angle = elapsedTime * orbitalSpeed * 10000;
            const x = parent.position.x + body.orbitalRadius * Math.cos(angle);
            const z = parent.position.z + body.orbitalRadius * Math.sin(angle);
            body.position.set(x, 0, z);
        }
    }

    controls.update(delta);
    renderer.render(scene, camera);
}

camera.position.z = 1500;

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
