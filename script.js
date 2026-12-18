
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050016);
scene.fog = new THREE.Fog(0x050016, 25, 100);

const camera = new THREE.PerspectiveCamera(
    65, window.innerWidth / window.innerHeight, 0.1, 200
);

camera.position.set(0, 5, 9);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));

const light = new THREE.PointLight(0x00ffff, 3, 40);
light.position.set(0, 8, 0);
scene.add(light);

// ROAD
const road = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 120),
    new THREE.MeshStandardMaterial({color: 0x100d35})
);

road.rotation.x = -Math.PI / 2;
road.position.z = -35;
scene.add(road);

// NEON LINES
const lines = [];

for(let z = 10; z > -100; z -= 5) {
    for(let x of [-2, 2]) {
        const line = new THREE.Mesh(
            new THREE.BoxGeometry(0.06, 0.04, 2),
            new THREE.MeshBasicMaterial({color: 0x00ffff})
        );

        line.position.set(x, 0.04, z);
        scene.add(line);
        lines.push(line);
    }
}

// CITY BUILDINGS
for(let i = 0; i < 45; i++) {
    for(let side of [-1, 1]) {
        const height = 5 + Math.random() * 15;

        const building = new THREE.Mesh(
            new THREE.BoxGeometry(3, height, 3),
            new THREE.MeshStandardMaterial({
                color: 0x160b40,
                emissive: 0x310066,
                emissiveIntensity: 0.7
            })
        );

        building.position.set(
            side * (9 + Math.random() * 5),
            height / 2,
            -i * 5
        );

        scene.add(building);
    }
}

// PLAYER
const player = new THREE.Group();

const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.2, 0.45),
    new THREE.MeshStandardMaterial({
        color: 0x00ffff,
        emissive: 0x0088ff,
        emissiveIntensity: 1.5
    })
);

body.position.y = 1.1;
player.add(body);

const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 20),
    new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x00ffff,
        emissiveIntensity: 0.5
    })
);

head.position.y = 1.95;
player.add(head);

player.position.set(0, 0, 3);
scene.add(player);

// OBSTACLES AND COINS
let obstacles = [];
let coins = [];

function createObstacle() {
    const lane = Math.floor(Math.random() * 3) - 1;

    const obstacle = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.5, 1),
        new THREE.MeshStandardMaterial({
            color: 0xff0066,
            emissive: 0xff0033,
            emissiveIntensity: 1.5
        })
    );

    obstacle.position.set(lane * 2, 0.75, -65);
    scene.add(obstacle);
    obstacles.push(obstacle);
}

function createCoin() {
    const lane = Math.floor(Math.random() * 3) - 1;

    const coin = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.09, 12, 24),
        new THREE.MeshBasicMaterial({color: 0xffff00})
    );

    coin.position.set(lane * 2, 1.2, -65);
    scene.add(coin);
    coins.push(coin);
}

// GAME CONTROLS
let lane = 0;
let jumping = false;
let jumpVelocity = 0;
let score = 0;
let speed = 0.35;
let running = true;

function move(direction) {
    if(!running) return;
    lane = Math.max(-1, Math.min(1, lane + direction));
}

function jump() {
    if(!running || jumping) return;

    jumping = true;
    jumpVelocity = 0.22;
}

document.addEventListener("keydown", e => {
    if(e.key === "ArrowLeft" || e.key === "a") move(-1);
    if(e.key === "ArrowRight" || e.key === "d") move(1);
    if(e.key === "ArrowUp" || e.key === " ") jump();
});

// GAME OVER
function gameOver() {
    running = false;

    document.getElementById("finalScore").innerText =
        "Score: " + score;

    document.getElementById("gameOver").style.display = "flex";
}

function restartGame() {
    obstacles.forEach(o => scene.remove(o));
    coins.forEach(c => scene.remove(c));

    obstacles = [];
    coins = [];

    score = 0;
    lane = 0;
    speed = 0.35;
    jumping = false;

    player.position.set(0, 0, 3);
    running = true;

    document.getElementById("score").innerText = "SCORE: 0";
    document.getElementById("gameOver").style.display = "none";
}

// ANIMATION
let frame = 0;

function animate() {
    requestAnimationFrame(animate);

    if(running) {
        frame++;

        player.position.x +=
            (lane * 2 - player.position.x) * 0.15;

        if(jumping) {
            player.position.y += jumpVelocity;
            jumpVelocity -= 0.012;

            if(player.position.y <= 0) {
                player.position.y = 0;
                jumping = false;
            }
        }

        player.rotation.z = Math.sin(frame * 0.15) * 0.04;

        lines.forEach(line => {
            line.position.z += speed;

            if(line.position.z > 10) {
                line.position.z -= 110;
            }
        });

        if(frame % 85 === 0) createObstacle();
        if(frame % 50 === 0) createCoin();

        obstacles.forEach((o, index) => {
            o.position.z += speed;

            const hitX =
                Math.abs(o.position.x - player.position.x) < 0.85;

            const hitZ =
                Math.abs(o.position.z - player.position.z) < 0.9;

            const hitY = player.position.y < 1.1;

            if(hitX && hitZ && hitY) gameOver();

            if(o.position.z > 12) {
                scene.remove(o);
                obstacles.splice(index, 1);
            }
        });

        coins.forEach((c, index) => {
            c.position.z += speed;
            c.rotation.y += 0.08;

            if(
                Math.abs(c.position.x - player.position.x) < 0.9 &&
                Math.abs(c.position.z - player.position.z) < 1
            ) {
                score += 10;

                document.getElementById("score").innerText =
                    "SCORE: " + score;

                scene.remove(c);
                coins.splice(index, 1);
            }

            if(c.position.z > 12) {
                scene.remove(c);
                coins.splice(index, 1);
            }
        });

        speed += 0.00005;
    }

    renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
