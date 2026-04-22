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
    
    mouseDownTime: 0,
    mouseDownPos: null,
    mouseWasDown: false,
    
    gameStateChecked: false,
    checkStateTimeout: null,
    
    start(levelIndex, isCustom = false) {
        this.currentLevel = levelIndex;
        this.isCustomLevel = isCustom;
        this.gameStateChecked = false;
        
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
        this.gameStateChecked = false;
        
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
        this.mouseWasDown = false;
        this.gameStateChecked = false;
        
        if (this.checkStateTimeout) {
            clearTimeout(this.checkStateTimeout);
            this.checkStateTimeout = null;
        }
        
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
        const leftAngle = -0.4;
        const rightAngle = 0.4;
        const anchorOffset = -40;
        
        const leftAnchorX = x - 30 + Math.cos(leftAngle) * 0 + Math.sin(leftAngle) * anchorOffset;
        const leftAnchorY = y - 100 + Math.sin(leftAngle) * 0 - Math.cos(leftAngle) * anchorOffset;
        
        const rightAnchorX = x + 30 + Math.cos(rightAngle) * 0 + Math.sin(rightAngle) * anchorOffset;
        const rightAnchorY = y - 100 + Math.sin(rightAngle) * 0 - Math.cos(rightAngle) * anchorOffset;
        
        const middleAnchorX = (leftAnchorX + rightAnchorX) / 2;
        const middleAnchorY = (leftAnchorY + rightAnchorY) / 2;
        
        this.slingshot = {
            x: x,
            y: y,
            anchorX: middleAnchorX,
            anchorY: middleAnchorY,
            leftAnchor: { x: leftAnchorX, y: leftAnchorY },
            rightAnchor: { x: rightAnchorX, y: rightAnchorY },
            width: 20,
            height: 120,
            leftBranch: {
                x: x - 30,
                y: y - 100,
                angle: leftAngle
            },
            rightBranch: {
                x: x + 30,
                y: y - 100,
                angle: rightAngle
            }
        };
    },
    
    createBlock(type, x, y, width, height, angle) {
        const { Bodies, Body, World } = Matter;
        
        const materialProps = {
            glass: {
                density: 0.001,
                restitution: 0.8,
                friction: 0.3,
                color: 'rgba(135, 206, 235, 0.85)',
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
            this.slingshot.anchorX,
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
        canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        canvas.addEventListener('mouseleave', (e) => this.onMouseUp(e));
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.splitAvailable && this.isLaunched) {
                this.splitBird();
            }
        });
    },
    
    getMousePos(e) {
        if (!this.render || !this.render.canvas) return null;
        
        const rect = this.render.canvas.getBoundingClientRect();
        const scaleX = this.CANVAS_WIDTH / rect.width;
        const scaleY = this.CANVAS_HEIGHT / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    },
    
    onMouseDown(e) {
        if (!this.isPlaying || this.isPaused || this.isLaunched) return;
        
        const mousePos = this.getMousePos(e);
        if (!mousePos || !this.activeBird) return;
        
        const birdCenter = this.activeBird.position;
        const birdRadius = this.activeBird.radius || 20;
        
        const dx = mousePos.x - birdCenter.x;
        const dy = mousePos.y - birdCenter.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const clickRadius = birdRadius + 50;
        
        if (dist < clickRadius || mousePos.x < this.slingshot.x + 80) {
            this.isAiming = true;
            this.mouseDownTime = Date.now();
            this.mouseDownPos = { ...mousePos };
            this.mouseWasDown = true;
        }
    },
    
    onMouseMove(e) {
        if (!this.isAiming || !this.activeBird) return;
        
        const { Body } = Matter;
        const mousePos = this.getMousePos(e);
        if (!mousePos) return;
        
        const slingshotCenter = {
            x: this.slingshot.anchorX,
            y: this.slingshot.anchorY
        };
        
        const dx = mousePos.x - slingshotCenter.x;
        const dy = mousePos.y - slingshotCenter.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const maxPull = 200;
        
        if (dist > maxPull) {
            const angle = Math.atan2(dy, dx);
            const newX = slingshotCenter.x + Math.cos(angle) * maxPull;
            const newY = slingshotCenter.y + Math.sin(angle) * maxPull;
            Body.setPosition(this.activeBird, { x: newX, y: newY });
        } else {
            Body.setPosition(this.activeBird, { x: mousePos.x, y: mousePos.y });
        }
    },
    
    onMouseUp(e) {
        if (!this.isAiming || !this.mouseWasDown) {
            this.isAiming = false;
            return;
        }
        
        if (this.activeBird) {
            const birdPos = this.activeBird.position;
            const slingshotCenter = {
                x: this.slingshot.anchorX,
                y: this.slingshot.anchorY
            };
            
            const dx = birdPos.x - slingshotCenter.x;
            const dy = birdPos.y - slingshotCenter.y;
            const pullDistance = Math.sqrt(dx * dx + dy * dy);
            
            const minPullDistance = 10;
            
            if (pullDistance > minPullDistance) {
                this.launchBird();
            } else {
                const { Body } = Matter;
                Body.setPosition(this.activeBird, { 
                    x: slingshotCenter.x, 
                    y: slingshotCenter.y 
                });
            }
        }
        
        this.isAiming = false;
        this.mouseWasDown = false;
    },
    
    launchBird() {
        const { Body, World } = Matter;
        
        if (!this.activeBird) return;
        
        const birdPos = this.activeBird.position;
        const slingshotCenter = {
            x: this.slingshot.anchorX,
            y: this.slingshot.anchorY
        };
        
        const dx = slingshotCenter.x - birdPos.x;
        const dy = slingshotCenter.y - birdPos.y;
        const pullDistance = Math.sqrt(dx * dx + dy * dy);
        
        const basePower = 0.02;
        const distanceMultiplier = Math.min(pullDistance / 100, 1.8);
        const power = basePower * distanceMultiplier;
        
        const velocityX = dx * power;
        const velocityY = dy * power;
        
        const birdRadius = this.activeBird.radius || 18;
        const birdType = this.activeBird.birdType || 'normal';
        const birdDensity = this.activeBird.density || 0.005;
        const birdColor = this.activeBird.render.fillStyle;
        
        World.remove(this.world, this.activeBird);
        
        const { Bodies } = Matter;
        const newBird = Bodies.circle(
            birdPos.x,
            birdPos.y,
            birdRadius,
            {
                isStatic: false,
                density: birdDensity,
                restitution: 0.5,
                friction: 0.3,
                render: {
                    fillStyle: birdColor
                },
                label: 'bird',
                birdType: birdType,
                radius: birdRadius
            }
        );
        
        World.add(this.world, newBird);
        
        Body.setVelocity(newBird, { x: velocityX, y: velocityY });
        
        this.activeBird = newBird;
        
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
        const explosionForce = 0.08;
        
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
                    this.damagePig(body, 80);
                } else if (body.label === 'block') {
                    this.damageBlock(body, body.breakThreshold);
                }
            }
        });
        
        for (let i = 0; i < 40; i++) {
            this.createParticle(center.x, center.y, '#FF4500', 5 + Math.random() * 8);
        }
        
        this.startShake(15, 400);
        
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
        
        const splitAngles = [angle - 0.4, angle, angle + 0.4];
        
        const birdRadius = this.activeBird.radius || 16;
        const birdDensity = this.activeBird.density || 0.004;
        
        World.remove(this.world, this.activeBird);
        
        splitAngles.forEach((sa, i) => {
            const newBird = Bodies.circle(
                currentPos.x,
                currentPos.y,
                birdRadius * 0.7,
                {
                    density: birdDensity / 3,
                    restitution: 0.5,
                    friction: 0.3,
                    render: {
                        fillStyle: '#2f9e44'
                    },
                    label: 'bird',
                    birdType: 'split_child',
                    radius: birdRadius * 0.7
                }
            );
            
            World.add(this.world, newBird);
            Body.setVelocity(newBird, {
                x: Math.cos(sa) * speed * 1.3,
                y: Math.sin(sa) * speed * 1.3
            });
        });
        
        this.activeBird = null;
        this.splitAvailable = false;
    },
    
    createParticle(x, y, color, size) {
        const { Bodies, World } = Matter;
        
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 7;
        
        const particle = Bodies.circle(x, y, size / 2, {
            density: 0.0005,
            restitution: 0.8,
            friction: 0.1,
            frictionAir: 0.05,
            render: {
                fillStyle: color
            },
            label: 'particle',
            life: 80 + Math.random() * 80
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
                x: (Math.random() - 0.5) * 0.15,
                y: -0.25
            });
            
            for (let i = 0; i < 15; i++) {
                this.createParticle(pig.position.x, pig.position.y, '#32CD32', 3 + Math.random() * 5);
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
            
            for (let i = 0; i < 10; i++) {
                this.createParticle(block.position.x, block.position.y, block.particleColor, 4 + Math.random() * 8);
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
        
        const { Collision, Query, Events, Body } = Matter;
        
        if (this.activeBird && this.isLaunched) {
            const birdPos = this.activeBird.position;
            const birdSpeed = Math.sqrt(
                this.activeBird.velocity.x ** 2 + 
                this.activeBird.velocity.y ** 2
            );
            
            if (birdSpeed < 0.8 && !this.gameStateChecked) {
                this.gameStateChecked = true;
                if (this.checkStateTimeout) {
                    clearTimeout(this.checkStateTimeout);
                }
                this.checkStateTimeout = setTimeout(() => {
                    this.checkGameState();
                }, 2000);
            }
            
            if (birdPos.x < -50 || birdPos.x > this.CANVAS_WIDTH + 50 || 
                birdPos.y > this.CANVAS_HEIGHT + 50) {
                if (!this.gameStateChecked) {
                    this.gameStateChecked = true;
                    const { World } = Matter;
                    World.remove(this.world, this.activeBird);
                    this.activeBird = null;
                    setTimeout(() => {
                        this.checkGameState();
                    }, 500);
                }
            }
            
            const allBodies = [...this.blocks, ...this.pigs];
            allBodies.forEach(body => {
                if (body.isDestroyed || body.isDead) return;
                
                const dx = body.position.x - birdPos.x;
                const dy = body.position.y - birdPos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                const bodyRadius = body.circleRadius || 40;
                
                if (dist < bodyRadius + 20 && birdSpeed > 3) {
                    if (body.label === 'pig') {
                        this.damagePig(body, birdSpeed * 15);
                    } else if (body.label === 'block') {
                        this.damageBlock(body, birdSpeed * 3);
                    }
                }
            });
        }
        
        this.pigs.forEach(pig => {
            if (pig.isDead) return;
            
            const pigPos = pig.position;
            const pigRadius = pig.circleRadius || 20;
            
            this.blocks.forEach(block => {
                if (block.isDestroyed) return;
                
                const dx = block.position.x - pigPos.x;
                const dy = block.position.y - pigPos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                const blockSpeed = Math.sqrt(block.velocity.x ** 2 + block.velocity.y ** 2);
                
                if (dist < 60 && blockSpeed > 2) {
                    this.damagePig(pig, blockSpeed * 12);
                }
            });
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
        
        this.blocks.forEach(block => {
            if (!block.isDestroyed) {
                this.drawBlockTexture(ctx, block);
            }
        });
        
        if (this.activeBird) {
            this.drawBirdFace(ctx, this.activeBird);
        }
        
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
        
        ctx.fillStyle = '#5D4037';
        
        ctx.fillRect(s.x - 8, s.y - s.height, 16, s.height);
        
        ctx.save();
        ctx.translate(s.leftBranch.x, s.leftBranch.y);
        ctx.rotate(s.leftBranch.angle);
        ctx.fillRect(-6, -40, 12, 50);
        ctx.restore();
        
        ctx.save();
        ctx.translate(s.rightBranch.x, s.rightBranch.y);
        ctx.rotate(s.rightBranch.angle);
        ctx.fillRect(-6, -40, 12, 50);
        ctx.restore();
        
        ctx.fillStyle = '#8D6E63';
        
        ctx.save();
        ctx.translate(s.leftBranch.x, s.leftBranch.y);
        ctx.rotate(s.leftBranch.angle);
        ctx.beginPath();
        ctx.arc(0, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        ctx.save();
        ctx.translate(s.rightBranch.x, s.rightBranch.y);
        ctx.rotate(s.rightBranch.angle);
        ctx.beginPath();
        ctx.arc(0, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        ctx.strokeStyle = '#A0522D';
        ctx.lineWidth = 4;
        
        const leftAnchor = {
            x: s.leftBranch.x + Math.cos(s.leftBranch.angle) * 0 + Math.sin(s.leftBranch.angle) * (-40),
            y: s.leftBranch.y + Math.sin(s.leftBranch.angle) * 0 - Math.cos(s.leftBranch.angle) * (-40)
        };
        
        const rightAnchor = {
            x: s.rightBranch.x + Math.cos(s.rightBranch.angle) * 0 + Math.sin(s.rightBranch.angle) * (-40),
            y: s.rightBranch.y + Math.sin(s.rightBranch.angle) * 0 - Math.cos(s.rightBranch.angle) * (-40)
        };
        
        if (this.activeBird && this.activeBird.position && this.isAiming) {
            const birdPos = this.activeBird.position;
            
            ctx.beginPath();
            ctx.moveTo(leftAnchor.x, leftAnchor.y);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.lineTo(rightAnchor.x, rightAnchor.y);
            ctx.stroke();
            
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            
            ctx.beginPath();
            ctx.moveTo(leftAnchor.x, leftAnchor.y);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.lineTo(rightAnchor.x, rightAnchor.y);
            ctx.stroke();
            
            ctx.setLineDash([]);
        } else {
            ctx.beginPath();
            ctx.moveTo(leftAnchor.x, leftAnchor.y);
            ctx.lineTo(rightAnchor.x, rightAnchor.y);
            ctx.stroke();
        }
    },
    
    drawTrajectory(ctx) {
        if (!this.activeBird) return;
        
        const birdPos = this.activeBird.position;
        const slingshotCenter = {
            x: this.slingshot.anchorX,
            y: this.slingshot.anchorY
        };
        
        const dx = slingshotCenter.x - birdPos.x;
        const dy = slingshotCenter.y - birdPos.y;
        const pullDistance = Math.sqrt(dx * dx + dy * dy);
        
        const basePower = 0.02;
        const distanceMultiplier = Math.min(pullDistance / 100, 1.8);
        const power = basePower * distanceMultiplier;
        
        const velocityX = dx * power;
        const velocityY = dy * power;
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.setLineDash([10, 5]);
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(birdPos.x, birdPos.y);
        
        let px = birdPos.x;
        let py = birdPos.y;
        let vx = velocityX;
        let vy = velocityY;
        
        const gravity = this.engine.world.gravity.y * 0.001;
        const airResistance = 0.998;
        
        for (let i = 0; i < 80; i++) {
            px += vx;
            py += vy;
            vy += gravity;
            vx *= airResistance;
            vy *= airResistance;
            
            if (i % 2 === 0) {
                ctx.lineTo(px, py);
            }
            
            if (py > this.CANVAS_HEIGHT - 50) break;
            if (px < -50 || px > this.CANVAS_WIDTH + 50) break;
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
    },
    
    drawPigHealthBar(ctx, pig) {
        const barWidth = 44;
        const barHeight = 8;
        const x = pig.position.x - barWidth / 2;
        const y = pig.position.y - pig.circleRadius - 20;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        const healthPercent = pig.health / pig.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? '#4CAF50' : healthPercent > 0.25 ? '#FF9800' : '#f44336';
        ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
        
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barWidth, barHeight);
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
        ctx.arc(-r * 0.7, -r * 0.5, r * 0.25, 0, Math.PI * 2);
        ctx.arc(r * 0.7, -r * 0.5, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#32CD32';
        ctx.beginPath();
        ctx.arc(-r * 0.7, -r * 0.5, r * 0.15, 0, Math.PI * 2);
        ctx.arc(r * 0.7, -r * 0.5, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2);
        ctx.arc(r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.45);
        ctx.lineTo(-r * 0.15, -r * 0.35);
        ctx.moveTo(r * 0.55, -r * 0.45);
        ctx.lineTo(r * 0.15, -r * 0.35);
        ctx.stroke();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.1, r * 0.1, 0, Math.PI * 2);
        ctx.arc(r * 0.35, -r * 0.1, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.13, r * 0.04, 0, Math.PI * 2);
        ctx.arc(r * 0.38, -r * 0.13, r * 0.04, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#FF69B4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.25, r * 0.3, r * 0.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath();
        ctx.ellipse(-r * 0.12, r * 0.22, r * 0.06, r * 0.05, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.12, r * 0.22, r * 0.06, r * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 182, 193, 0.5)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.5, r * 0.2, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.5, r * 0.2, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    },
    
    drawBirdFace(ctx, bird) {
        const x = bird.position.x;
        const y = bird.position.y;
        const r = bird.circleRadius || bird.radius || 18;
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(bird.angle);
        
        ctx.fillStyle = '#FFE4B5';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.3, r * 0.6, r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.2, r * 0.25, 0, Math.PI * 2);
        ctx.arc(r * 0.3, -r * 0.2, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.15, r * 0.12, 0, Math.PI * 2);
        ctx.arc(r * 0.3, -r * 0.15, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-r * 0.26, -r * 0.2, r * 0.04, 0, Math.PI * 2);
        ctx.arc(r * 0.34, -r * 0.2, r * 0.04, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.5);
        ctx.lineTo(-r * 0.1, -r * 0.4);
        ctx.moveTo(r * 0.55, -r * 0.5);
        ctx.lineTo(r * 0.1, -r * 0.4);
        ctx.stroke();
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(r * 0.2, 0);
        ctx.lineTo(r * 0.6, r * 0.05);
        ctx.lineTo(r * 0.2, r * 0.1);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.moveTo(r * 0.2, 0);
        ctx.lineTo(r * 0.6, -r * 0.05);
        ctx.lineTo(r * 0.2, -r * 0.1);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    },
    
    drawBlockTexture(ctx, block) {
        const x = block.position.x;
        const y = block.position.y;
        const w = block.bounds.max.x - block.bounds.min.x;
        const h = block.bounds.max.y - block.bounds.min.y;
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(block.angle);
        
        if (block.blockType === 'glass') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1;
            
            ctx.beginPath();
            ctx.moveTo(-w/2 + w*0.2, -h/2 + h*0.3);
            ctx.lineTo(-w/2 + w*0.6, -h/2 + h*0.8);
            ctx.moveTo(-w/2 + w*0.1, -h/2 + h*0.6);
            ctx.lineTo(-w/2 + w*0.4, -h/2 + h*0.2);
            ctx.moveTo(-w/2 + w*0.7, -h/2 + h*0.4);
            ctx.lineTo(-w/2 + w*0.9, -h/2 + h*0.7);
            ctx.stroke();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.moveTo(-w/2 + 5, -h/2 + 5);
            ctx.lineTo(-w/2 + w*0.4, -h/2 + 5);
            ctx.lineTo(-w/2 + 5, -h/2 + h*0.4);
            ctx.closePath();
            ctx.fill();
            
        } else if (block.blockType === 'wood') {
            ctx.strokeStyle = 'rgba(101, 67, 33, 0.4)';
            ctx.lineWidth = 1;
            
            const lines = Math.floor(h / 8);
            for (let i = 1; i < lines; i++) {
                ctx.beginPath();
                ctx.moveTo(-w/2, -h/2 + i * 8);
                ctx.bezierCurveTo(
                    -w/2 + w*0.3, -h/2 + i * 8 + (Math.random() - 0.5) * 4,
                    -w/2 + w*0.7, -h/2 + i * 8 + (Math.random() - 0.5) * 4,
                    w/2, -h/2 + i * 8
                );
                ctx.stroke();
            }
            
            ctx.strokeStyle = 'rgba(101, 67, 33, 0.6)';
            ctx.lineWidth = 2;
            ctx.strokeRect(-w/2, -h/2, w, h);
            
        } else if (block.blockType === 'stone') {
            ctx.fillStyle = 'rgba(80, 80, 80, 0.5)';
            
            for (let i = 0; i < 15; i++) {
                const px = -w/2 + Math.random() * w;
                const py = -h/2 + Math.random() * h;
                const pr = 2 + Math.random() * 3;
                
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.fillStyle = 'rgba(150, 150, 150, 0.3)';
            ctx.beginPath();
            ctx.moveTo(-w/2 + 5, -h/2 + 5);
            ctx.lineTo(-w/2 + w*0.3, -h/2 + 5);
            ctx.lineTo(-w/2 + 5, -h/2 + h*0.2);
            ctx.closePath();
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(40, 40, 40, 0.8)';
            ctx.lineWidth = 2;
            ctx.strokeRect(-w/2, -h/2, w, h);
        }
        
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
                    this.gameStateChecked = false;
                }
            }, 800);
        }
    },
    
    levelComplete() {
        this.isPlaying = false;
        
        if (this.bombTimer) {
            clearTimeout(this.bombTimer);
        }
        
        if (this.checkStateTimeout) {
            clearTimeout(this.checkStateTimeout);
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
        
        if (this.checkStateTimeout) {
            clearTimeout(this.checkStateTimeout);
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
        
        if (this.checkStateTimeout) {
            clearTimeout(this.checkStateTimeout);
            this.checkStateTimeout = null;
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