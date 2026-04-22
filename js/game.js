// 核心游戏逻辑
const Game = {
    CANVAS_WIDTH: 1200,
    CANVAS_HEIGHT: 675,
    
    engine: null,
    world: null,
    render: null,
    runner: null,
    
    currentLevel: 0,
    isCustomLevel: false,
    levelData: null,
    
    score: 0,
    ammo: { normal: 0, bomb: 0, split: 0 },
    selectedAmmo: 'normal',
    remainingAmmo: 0,
    
    slingshot: null,
    activeBird: null,
    isAiming: false,
    isLaunched: false,
    
    pigs: [],
    blocks: [],
    particles: [],
    
    bombTimer: null,
    splitAvailable: false,
    
    isPaused: false,
    isPlaying: false,
    
    shakeOffset: { x: 0, y: 0 },
    shakeDuration: 0,
    
    clouds: [],
    
    start(levelIndex, isCustom = false) {
        this.currentLevel = levelIndex;
        this.isCustomLevel = isCustom;
        
        this.initMatter();
        this.loadLevel(levelIndex, isCustom);
        this.initUI();
        this.initClouds();
        this.bindGameEvents();
        
        this.isPlaying = true;
    },
    
    startCustomLevel(levelData) {
        this.isCustomLevel = true;
        this.levelData = levelData;
        
        this.initMatter();
        this.loadLevelData(levelData);
        this.initUI();
        this.initClouds();
        this.bindGameEvents();
        
        this.isPlaying = true;
    },
    
    initMatter() {
        const { Engine, World, Render, Runner, Mouse, MouseConstraint, Events } = Matter;
        
        this.engine = Engine.create();
        this.world = this.engine.world;
        
        const canvas = document.getElementById('gameCanvas');
        const container = document.getElementById('gameContainer');
        
        container.style.width = this.CANVAS_WIDTH + 'px';
        container.style.height = this.CANVAS_HEIGHT + 'px';
        
        this.render = Render.create({
            element: container,
            canvas: canvas,
            engine: this.engine,
            options: {
                width: this.CANVAS_WIDTH,
                height: this.CANVAS_HEIGHT,
                wireframes: false,
                background: 'transparent',
                showAngleIndicator: false
            }
        });
        
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);
        Render.run(this.render);
        
        this.mouse = Mouse.create(this.render.canvas);
        const mouseConstraint = MouseConstraint.create(this.engine, {
            mouse: this.mouse,
            constraint: {
                stiffness: 0.2,
                render: {
                    visible: false
                }
            }
        });
        World.add(this.world, mouseConstraint);
        
        Events.on(this.engine, 'beforeUpdate', () => this.update());
        Events.on(this.render, 'afterRender', () => this.draw());
        
        this.render.mouse = this.mouse;
    },
    
    loadLevel(index, isCustom) {
        const levelData = getLevelData(index, isCustom);
        this.levelData = levelData;
        this.loadLevelData(levelData);
    },
    
    loadLevelData(levelData) {
        const { World } = Matter;
        
        this.score = 0;
        this.ammo = { ...levelData.ammo };
        this.selectedAmmo = 'normal';
        this.remainingAmmo = this.ammo.normal + this.ammo.bomb + this.ammo.split;
        this.isLaunched = false;
        this.pigs = [];
        this.blocks = [];
        this.particles = [];
        this.activeBird = null;
        this.splitAvailable = false;
        
        this.createGround();
        this.createSlingshot(levelData.slingshot.x, levelData.slingshot.y);
        
        levelData.objects.forEach(obj => {
            if (obj.type === 'pig') {
                this.createPig(obj.x, obj.y, obj.radius);
            } else {
                this.createBlock(obj.type, obj.x, obj.y, obj.width, obj.height, obj.angle || 0);
            }
        });
        
        this.spawnBird();
    },
    
    initUI() {
        UI.hideMainMenu();
        UI.showGameUI();
        
        if (this.isCustomLevel) {
            UI.updateLevel('?', '自定义');
        } else {
            UI.updateLevel(this.currentLevel + 1, TOTAL_BUILTIN_LEVELS);
        }
        
        UI.updateScore(this.score);
        UI.updateAmmo(this.ammo);
        UI.updateSelectedAmmo(this.selectedAmmo);
    },
    
    initClouds() {
        this.clouds = [];
        for (let i = 0; i < 5; i++) {
            this.clouds.push({
                x: Math.random() * this.CANVAS_WIDTH,
                y: 50 + Math.random() * 100,
                size: 30 + Math.random() * 40,
                speed: 0.2 + Math.random() * 0.3
            });
        }
    },
    
    createGround() {
        const { Bodies, World } = Matter;
        
        const ground = Bodies.rectangle(
            this.CANVAS_WIDTH / 2,
            this.CANVAS_HEIGHT - 25,
            this.CANVAS_WIDTH,
            50,
            {
                isStatic: true,
                render: {
                    fillStyle: '#4CAF50'
                },
                label: 'ground'
            }
        );
        
        World.add(this.world, ground);
    },
    
    createSlingshot(x, y) {
        this.slingshot = {
            x: x,
            y: y,
            anchorY: y - 60,
            width: 20,
            height: 120
        };
    },
    
    createBlock(type, x, y, width, height, angle) {
        const { Bodies, Body, World } = Matter;
        
        const materialProps = {
            glass: {
                density: 0.001,
                restitution: 0.8,
                friction: 0.3,
                color: '#87CEEB',
                breakThreshold: 2,
                particleColor: '#FFFFFF'
            },
            wood: {
                density: 0.003,
                restitution: 0.3,
                friction: 0.8,
                color: '#8B4513',
                breakThreshold: 5,
                particleColor: '#D2691E'
            },
            stone: {
                density: 0.008,
                restitution: 0.1,
                friction: 1,
                color: '#696969',
                breakThreshold: 15,
                particleColor: '#A9A9A9'
            }
        };
        
        const props = materialProps[type];
        
        const block = Bodies.rectangle(x, y, width, height, {
            density: props.density,
            restitution: props.restitution,
            friction: props.friction,
            frictionAir: 0.01,
            angle: angle,
            render: {
                fillStyle: props.color,
                strokeStyle: '#333',
                lineWidth: 2
            },
            label: 'block',
            blockType: type,
            breakThreshold: props.breakThreshold,
            particleColor: props.particleColor,
            health: props.breakThreshold
        });
        
        Body.setPosition(block, { x, y });
        World.add(this.world, block);
        this.blocks.push(block);
    },
    
    createPig(x, y, radius) {
        const { Bodies, World } = Matter;
        
        const pig = Bodies.circle(x, y, radius, {
            density: 0.002,
            restitution: 0.4,
            friction: 0.5,
            frictionAir: 0.02,
            render: {
                fillStyle: '#32CD32',
                strokeStyle: '#228B22',
                lineWidth: 2
            },
            label: 'pig',
            health: 100,
            maxHealth: 100,
            isDead: false,
            deathAnimation: 0
        });
        
        World.add(this.world, pig);
        this.pigs.push(pig);
    },
    
    spawnBird() {
        const { Bodies, World, Body } = Matter;
        
        if (this.ammo[this.selectedAmmo] <= 0) {
            const types = ['normal', 'bomb', 'split'];
            for (const type of types) {
                if (this.ammo[type] > 0) {
                    this.selectedAmmo = type;
                    UI.updateSelectedAmmo(type);
                    break;
                }
            }
        }
        
        if (this.ammo[this.selectedAmmo] <= 0) {
            return;
        }
        
        const birdProps = {
            normal: {
                color: '#c92a2a',
                radius: 18,
                density: 0.005
            },
            bomb: {
                color: '#212529',
                radius: 20,
                density: 0.006
            },
            split: {
                color: '#2f9e44',
                radius: 16,
                density: 0.004
            }
        };
        
        const props = birdProps[this.selectedAmmo];
        
        this.activeBird = Bodies.circle(
            this.slingshot.x,
            this.slingshot.anchorY,
            props.radius,
            {
                isStatic: true,
                density: props.density,
                restitution: 0.5,
                friction: 0.3,
                render: {
                    fillStyle: props.color
                },
                label: 'bird',
                birdType: this.selectedAmmo,
                radius: props.radius
            }
        );
        
        World.add(this.world, this.activeBird);
        this.isAiming = false;
        this.isLaunched = false;
        this.splitAvailable = false;
    },
    
    bindGameEvents() {
        const canvas = this.render.canvas;
        
        canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        canvas.addEventListener('mouseup', () => this.onMouseUp());
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.splitAvailable && this.isLaunched) {
                this.splitBird();
            }
        });
    },
    
    onMouseDown(e) {
        if (!this.isPlaying || this.isPaused || this.isLaunched) return;
        
        const rect = this.render.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const dx = mouseX - this.activeBird.position.x;
        const dy = mouseY - this.activeBird.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 50) {
            this.isAiming = true;
        }
    },
    
    onMouseMove(e) {
        if (!this.isAiming) return;
        
        const { Body } = Matter;
        const rect = this.render.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const dx = mouseX - this.slingshot.x;
        const dy = mouseY - this.slingshot.anchorY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const maxPull = 150;
        if (dist > maxPull) {
            const angle = Math.atan2(dy, dx);
            const newX = this.slingshot.x + Math.cos(angle) * maxPull;
            const newY = this.slingshot.anchorY + Math.sin(angle) * maxPull;
            Body.setPosition(this.activeBird, { x: newX, y: newY });
        } else {
            Body.setPosition(this.activeBird, { x: mouseX, y: mouseY });
        }
    },
    
    onMouseUp() {
        if (!this.isAiming) return;
        
        this.launchBird();
        this.isAiming = false;
    },
    
    launchBird() {
        const { Body } = Matter;
        
        if (!this.activeBird) return;
        
        const birdPos = this.activeBird.position;
        const dx = this.slingshot.x - birdPos.x;
        const dy = this.slingshot.anchorY - birdPos.y;
        
        const power = 0.015;
        const velocity = {
            x: dx * power,
            y: dy * power
        };
        
        Body.setStatic(this.activeBird, false);
        Body.setVelocity(this.activeBird, velocity);
        
        this.isLaunched = true;
        this.ammo[this.selectedAmmo]--;
        this.remainingAmmo--;
        UI.updateAmmo(this.ammo);
        
        if (this.selectedAmmo === 'bomb') {
            this.startBombTimer();
        } else if (this.selectedAmmo === 'split') {
            this.splitAvailable = true;
        }
    },
    
    startBombTimer() {
        if (this.bombTimer) {
            clearTimeout(this.bombTimer);
        }
        
        this.bombTimer = setTimeout(() => {
            this.explodeBird();
        }, 2000);
    },
    
    explodeBird() {
        if (!this.activeBird || !this.isLaunched) return;
        
        const { Bodies, Body, World } = Matter;
        
        const explosionRadius = 150;
        const explosionForce = 0.05;
        
        const center = this.activeBird.position;
        
        const allBodies = [...this.blocks, ...this.pigs];
        allBodies.forEach(body => {
            const dx = body.position.x - center.x;
            const dy = body.position.y - center.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < explosionRadius) {
                const force = explosionForce * (1 - dist / explosionRadius);
                const angle = Math.atan2(dy, dx);
                
                Body.applyForce(body, body.position, {
                    x: Math.cos(angle) * force,
                    y: Math.sin(angle) * force
                });
                
                if (body.label === 'pig') {
                    this.damagePig(body, 50);
                } else if (body.label === 'block') {
                    this.damageBlock(body, body.breakThreshold);
                }
            }
        });
        
        for (let i = 0; i < 30; i++) {
            this.createParticle(center.x, center.y, '#FF4500', 5 + Math.random() * 5);
        }
        
        this.startShake(10, 300);
        
        World.remove(this.world, this.activeBird);
        this.activeBird = null;
        
        setTimeout(() => {
            this.checkGameState();
        }, 1000);
    },
    
    splitBird() {
        if (!this.activeBird || !this.splitAvailable) return;
        
        const { Bodies, Body, World } = Matter;
        
        const currentVel = this.activeBird.velocity;
        const currentPos = this.activeBird.position;
        const speed = Math.sqrt(currentVel.x * currentVel.x + currentVel.y * currentVel.y);
        const angle = Math.atan2(currentVel.y, currentVel.x);
        
        const splitAngles = [angle - 0.3, angle, angle + 0.3];
        
        World.remove(this.world, this.activeBird);
        
        splitAngles.forEach((sa, i) => {
            const newBird = Bodies.circle(
                currentPos.x,
                currentPos.y,
                this.activeBird.radius * 0.7,
                {
                    density: this.activeBird.density / 3,
                    restitution: 0.5,
                    friction: 0.3,
                    render: {
                        fillStyle: '#2f9e44'
                    },
                    label: 'bird',
                    birdType: 'split_child',
                    radius: this.activeBird.radius * 0.7
                }
            );
            
            World.add(this.world, newBird);
            Body.setVelocity(newBird, {
                x: Math.cos(sa) * speed * 1.2,
                y: Math.sin(sa) * speed * 1.2
            });
        });
        
        this.activeBird = null;
        this.splitAvailable = false;
    },
    
    createParticle(x, y, color, size) {
        const { Bodies, World } = Matter;
        
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        
        const particle = Bodies.circle(x, y, size / 2, {
            density: 0.0005,
            restitution: 0.8,
            friction: 0.1,
            frictionAir: 0.05,
            render: {
                fillStyle: color
            },
            label: 'particle',
            life: 60 + Math.random() * 60
        });
        
        Body.setVelocity(particle, {
            x: Math.cos(angle) * speed,
            y: Math.sin(angle) * speed
        });
        
        World.add(this.world, particle);
        this.particles.push(particle);
    },
    
    startShake(intensity, duration) {
        this.shakeOffset = { x: 0, y: 0 };
        this.shakeDuration = duration;
        this.shakeIntensity = intensity;
        this.shakeStartTime = Date.now();
    },
    
    damagePig(pig, damage) {
        if (pig.isDead) return;
        
        pig.health -= damage;
        
        if (pig.health <= 0) {
            pig.isDead = true;
            pig.health = 0;
            this.score += 1000;
            UI.updateScore(this.score);
            
            const { Body } = Matter;
            Body.applyForce(pig, pig.position, {
                x: (Math.random() - 0.5) * 0.1,
                y: -0.2
            });
            
            for (let i = 0; i < 10; i++) {
                this.createParticle(pig.position.x, pig.position.y, '#32CD32', 3 + Math.random() * 4);
            }
        }
    },
    
    damageBlock(block, damage) {
        if (!block || block.isDestroyed) return;
        
        block.health -= damage;
        
        if (block.health <= 0) {
            block.isDestroyed = true;
            this.score += 500;
            UI.updateScore(this.score);
            
            for (let i = 0; i < 8; i++) {
                this.createParticle(block.position.x, block.position.y, block.particleColor, 4 + Math.random() * 6);
            }
            
            const { World } = Matter;
            World.remove(this.world, block);
            
            const index = this.blocks.indexOf(block);
            if (index !== -1) {
                this.blocks.splice(index, 1);
            }
        }
    },
    
    update() {
        if (!this.isPlaying || this.isPaused) return;
        
        const { Collision, Query } = Matter;
        
        if (this.activeBird && this.isLaunched) {
            const birdSpeed = Math.sqrt(
                this.activeBird.velocity.x ** 2 + 
                this.activeBird.velocity.y ** 2
            );
            
            if (birdSpeed < 0.5) {
                const activeBird = this.activeBird;
                setTimeout(() => {
                    if (activeBird && activeBird.position) {
                        this.checkGameState();
                    }
                }, 1500);
            }
        }
        
        this.pigs.forEach(pig => {
            if (!pig.isDead) {
                const colliding = this.world.bodies.filter(body => {
                    if (body === pig || body.label === 'ground') return false;
                    
                    const dx = body.position.x - pig.position.x;
                    const dy = body.position.y - pig.position.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    return dist < 50;
                });
                
                if (colliding.length > 0) {
                    const totalSpeed = colliding.reduce((sum, body) => {
                        const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);
                        return sum + speed;
                    }, 0);
                    
                    if (totalSpeed > 3) {
                        this.damagePig(pig, totalSpeed * 10);
                    }
                }
            }
        });
        
        this.blocks.forEach(block => {
            if (block.isDestroyed) return;
            
            const birdSpeed = this.activeBird ? Math.sqrt(
                this.activeBird.velocity.x ** 2 + 
                this.activeBird.velocity.y ** 2
            ) : 0;
            
            if (birdSpeed > 5) {
                const dx = block.position.x - (this.activeBird?.position?.x || 0);
                const dy = block.position.y - (this.activeBird?.position?.y || 0);
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 50) {
                    this.damageBlock(block, birdSpeed * 2);
                }
            }
        });
        
        this.particles = this.particles.filter(particle => {
            particle.life--;
            if (particle.life <= 0) {
                const { World } = Matter;
                World.remove(this.world, particle);
                return false;
            }
            return true;
        });
        
        if (this.shakeDuration > 0) {
            const elapsed = Date.now() - this.shakeStartTime;
            if (elapsed < this.shakeDuration) {
                const progress = 1 - elapsed / this.shakeDuration;
                this.shakeOffset = {
                    x: (Math.random() - 0.5) * this.shakeIntensity * progress * 2,
                    y: (Math.random() - 0.5) * this.shakeIntensity * progress * 2
                };
            } else {
                this.shakeOffset = { x: 0, y: 0 };
                this.shakeDuration = 0;
            }
        }
        
        this.clouds.forEach(cloud => {
            cloud.x += cloud.speed;
            if (cloud.x > this.CANVAS_WIDTH + 100) {
                cloud.x = -100;
            }
        });
    },
    
    draw() {
        const ctx = this.render.context;
        
        ctx.save();
        ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        
        this.drawClouds(ctx);
        
        if (this.slingshot) {
            this.drawSlingshot(ctx);
        }
        
        if (this.isAiming && this.activeBird) {
            this.drawTrajectory(ctx);
        }
        
        this.pigs.forEach(pig => {
            if (!pig.isDead) {
                this.drawPigHealthBar(ctx, pig);
            }
            this.drawPigFace(ctx, pig);
        });
        
        ctx.restore();
    },
    
    drawClouds(ctx) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        
        this.clouds.forEach(cloud => {
            ctx.beginPath();
            ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
            ctx.arc(cloud.x + cloud.size * 0.6, cloud.y - cloud.size * 0.2, cloud.size * 0.7, 0, Math.PI * 2);
            ctx.arc(cloud.x + cloud.size * 1.2, cloud.y, cloud.size * 0.8, 0, Math.PI * 2);
            ctx.fill();
        });
    },
    
    drawSlingshot(ctx) {
        const s = this.slingshot;
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(s.x - s.width / 2, s.y - s.height, s.width, s.height);
        
        ctx.strokeStyle = '#A0522D';
        ctx.lineWidth = 3;
        
        if (this.activeBird && this.activeBird.position) {
            ctx.beginPath();
            ctx.moveTo(s.x - s.width / 2, s.anchorY);
            ctx.lineTo(this.activeBird.position.x, this.activeBird.position.y);
            ctx.lineTo(s.x + s.width / 2, s.anchorY);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(s.x - s.width / 2, s.anchorY);
            ctx.lineTo(s.x + s.width / 2, s.anchorY);
            ctx.stroke();
        }
    },
    
    drawTrajectory(ctx) {
        if (!this.activeBird) return;
        
        const { Body } = Matter;
        
        const birdPos = this.activeBird.position;
        const dx = this.slingshot.x - birdPos.x;
        const dy = this.slingshot.anchorY - birdPos.y;
        
        const power = 0.015;
        const velocity = {
            x: dx * power,
            y: dy * power
        };
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(birdPos.x, birdPos.y);
        
        let px = birdPos.x;
        let py = birdPos.y;
        let vx = velocity.x;
        let vy = velocity.y;
        const gravity = 0.001;
        
        for (let i = 0; i < 50; i++) {
            px += vx;
            py += vy;
            vy += gravity;
            
            ctx.lineTo(px, py);
            
            if (py > this.CANVAS_HEIGHT) break;
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
    },
    
    drawPigHealthBar(ctx, pig) {
        const barWidth = 40;
        const barHeight = 6;
        const x = pig.position.x - barWidth / 2;
        const y = pig.position.y - pig.circleRadius - 15;
        
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        const healthPercent = pig.health / pig.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? '#4CAF50' : healthPercent > 0.25 ? '#FF9800' : '#f44336';
        ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
    },
    
    drawPigFace(ctx, pig) {
        const x = pig.position.x;
        const y = pig.position.y;
        const r = pig.circleRadius;
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(pig.angle);
        
        ctx.fillStyle = '#228B22';
        
        ctx.beginPath();
        ctx.arc(-r * 0.6, -r * 0.6, r * 0.2, 0, Math.PI * 2);
        ctx.arc(r * 0.6, -r * 0.6, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.1, r * 0.2, 0, Math.PI * 2);
        ctx.arc(r * 0.3, -r * 0.1, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.1, r * 0.1, 0, Math.PI * 2);
        ctx.arc(r * 0.3, -r * 0.1, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#FF69B4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, r * 0.2, r * 0.3, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath();
        ctx.arc(-r * 0.1, r * 0.2, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.1, r * 0.2, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    },
    
    checkGameState() {
        if (!this.isPlaying) return;
        
        const alivePigs = this.pigs.filter(pig => !pig.isDead);
        
        if (alivePigs.length === 0) {
            this.levelComplete();
            return;
        }
        
        if (this.remainingAmmo <= 0 && !this.activeBird) {
            const totalAmmo = this.ammo.normal + this.ammo.bomb + this.ammo.split;
            if (totalAmmo <= 0) {
                this.gameOver();
            }
        } else if (!this.activeBird && this.ammo[this.selectedAmmo] > 0) {
            setTimeout(() => {
                if (this.isPlaying && !this.activeBird) {
                    this.spawnBird();
                }
            }, 500);
        }
    },
    
    levelComplete() {
        this.isPlaying = false;
        
        if (this.bombTimer) {
            clearTimeout(this.bombTimer);
        }
        
        const remaining = this.ammo.normal + this.ammo.bomb + this.ammo.split;
        
        let stars = 1;
        if (this.levelData) {
            if (remaining >= this.levelData.threeStarsAmmo) {
                stars = 3;
            } else if (remaining >= this.levelData.twoStarsAmmo) {
                stars = 2;
            }
        }
        
        UI.showLevelComplete(stars, remaining);
    },
    
    gameOver() {
        this.isPlaying = false;
        
        if (this.bombTimer) {
            clearTimeout(this.bombTimer);
        }
        
        UI.showGameOver();
    },
    
    selectAmmo(type) {
        if (this.ammo[type] <= 0 || this.isLaunched) return;
        
        this.selectedAmmo = type;
        UI.updateSelectedAmmo(type);
        
        if (this.activeBird && !this.isLaunched) {
            const { World } = Matter;
            World.remove(this.world, this.activeBird);
            this.activeBird = null;
            this.spawnBird();
        }
    },
    
    pause() {
        this.isPaused = true;
        
        if (this.runner) {
            Matter.Runner.stop(this.runner);
        }
    },
    
    resume() {
        this.isPaused = false;
        
        if (this.runner) {
            Matter.Runner.run(this.runner, this.engine);
        }
    },
    
    retry() {
        this.stop();
        this.start(this.currentLevel, this.isCustomLevel);
    },
    
    nextLevel() {
        if (this.isCustomLevel) {
            UI.showMainMenu();
            this.stop();
            return;
        }
        
        if (this.currentLevel + 1 < TOTAL_BUILTIN_LEVELS) {
            this.stop();
            this.start(this.currentLevel + 1, false);
        } else {
            UI.showMainMenu();
            this.stop();
        }
    },
    
    stop() {
        this.isPlaying = false;
        
        if (this.bombTimer) {
            clearTimeout(this.bombTimer);
            this.bombTimer = null;
        }
        
        if (this.render) {
            Matter.Render.stop(this.render);
        }
        
        if (this.runner) {
            Matter.Runner.stop(this.runner);
        }
        
        if (this.engine) {
            Matter.World.clear(this.world, this.world.bodies, false);
        }
        
        this.pigs = [];
        this.blocks = [];
        this.particles = [];
        this.activeBird = null;
        
        UI.hideGameUI();
    }
};