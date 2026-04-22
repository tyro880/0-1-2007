// 关卡编辑器逻辑
const Editor = {
    engine: null,
    world: null,
    render: null,
    runner: null,
    
    objects: [],
    slingshot: null,
    selectedTool: 'glass',
    selectedObject: null,
    isDragging: false,
    mouse: null,
    
    start() {
        this.initMatter();
        UI.hideMainMenu();
        UI.showEditorUI();
        this.bindEditorEvents();
        this.createGround();
        this.showGrid();
    },
    
    initMatter() {
        const { Engine, World, Render, Runner, Mouse, MouseConstraint, Events } = Matter;
        
        this.engine = Engine.create();
        this.world = this.engine.world;
        
        this.render = Render.create({
            element: document.getElementById('gameContainer'),
            canvas: document.getElementById('gameCanvas'),
            engine: this.engine,
            options: {
                width: Game.CANVAS_WIDTH,
                height: Game.CANVAS_HEIGHT,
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
        
        Events.on(mouseConstraint, 'startdrag', (event) => {
            if (event.body && event.body.isEditorObject) {
                this.selectedObject = event.body;
                this.isDragging = true;
            }
        });
        
        Events.on(mouseConstraint, 'enddrag', (event) => {
            if (this.selectedObject) {
                this.snapToGrid(this.selectedObject);
            }
            this.selectedObject = null;
            this.isDragging = false;
        });
        
        this.render.mouse = this.mouse;
    },
    
    bindEditorEvents() {
        const canvas = this.render.canvas;
        
        document.querySelectorAll('.editor-tool').forEach(tool => {
            tool.addEventListener('click', () => {
                document.querySelectorAll('.editor-tool').forEach(t => t.classList.remove('selected'));
                tool.classList.add('selected');
                this.selectedTool = tool.dataset.tool;
            });
        });
        
        canvas.addEventListener('click', (e) => {
            if (this.isDragging) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const snappedX = Math.round(x / 40) * 40;
            const snappedY = Math.round(y / 40) * 40;
            
            this.placeObject(snappedX, snappedY);
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (this.selectedObject) {
                    this.deleteSelectedObject();
                }
            }
        });
    },
    
    placeObject(x, y) {
        const { Bodies, World } = Matter;
        let body;
        
        if (this.selectedTool === 'slingshot') {
            this.slingshot = { x, y };
            return;
        }
        
        const props = {
            render: {
                fillStyle: this.getToolColor(),
                strokeStyle: '#333',
                lineWidth: 2
            },
            isStatic: true,
            isEditorObject: true,
            friction: 1,
            restitution: 0
        };
        
        if (this.selectedTool === 'glass') {
            body = Bodies.rectangle(x, y, 80, 40, props);
            body.editorType = 'glass';
            body.editorWidth = 80;
            body.editorHeight = 40;
        } else if (this.selectedTool === 'wood') {
            body = Bodies.rectangle(x, y, 80, 40, props);
            body.editorType = 'wood';
            body.editorWidth = 80;
            body.editorHeight = 40;
        } else if (this.selectedTool === 'stone') {
            body = Bodies.rectangle(x, y, 80, 40, props);
            body.editorType = 'stone';
            body.editorWidth = 80;
            body.editorHeight = 40;
        } else if (this.selectedTool === 'pig') {
            body = Bodies.circle(x, y, 20, props);
            body.editorType = 'pig';
            body.editorRadius = 20;
        }
        
        if (body) {
            World.add(this.world, body);
            this.objects.push(body);
        }
    },
    
    getToolColor() {
        switch (this.selectedTool) {
            case 'glass': return '#87CEEB';
            case 'wood': return '#8B4513';
            case 'stone': return '#696969';
            case 'pig': return '#32CD32';
            default: return '#888';
        }
    },
    
    snapToGrid(body) {
        const { Body } = Matter;
        const gridSize = 40;
        const snappedX = Math.round(body.position.x / gridSize) * gridSize;
        const snappedY = Math.round(body.position.y / gridSize) * gridSize;
        
        Body.setPosition(body, { x: snappedX, y: snappedY });
    },
    
    deleteSelectedObject() {
        const { World } = Matter;
        
        const index = this.objects.indexOf(this.selectedObject);
        if (index !== -1) {
            World.remove(this.world, this.selectedObject);
            this.objects.splice(index, 1);
        }
        this.selectedObject = null;
    },
    
    createGround() {
        const { Bodies, World } = Matter;
        
        const ground = Bodies.rectangle(
            Game.CANVAS_WIDTH / 2,
            Game.CANVAS_HEIGHT - 25,
            Game.CANVAS_WIDTH,
            50,
            {
                isStatic: true,
                render: {
                    fillStyle: '#4CAF50'
                }
            }
        );
        
        World.add(this.world, ground);
    },
    
    showGrid() {
        const { Bodies, World } = Matter;
        
        const gridSize = 40;
        for (let x = 0; x <= Game.CANVAS_WIDTH; x += gridSize) {
            for (let y = 0; y <= Game.CANVAS_HEIGHT; y += gridSize) {
                const dot = Bodies.circle(x, y, 2, {
                    isStatic: true,
                    isSensor: true,
                    render: {
                        fillStyle: 'rgba(200, 200, 200, 0.5)'
                    }
                });
                World.add(this.world, dot);
            }
        }
    },
    
    playTest() {
        const levelData = this.exportLevel();
        
        if (!levelData.slingshot) {
            alert('请先放置弹弓！');
            return;
        }
        
        if (levelData.objects.filter(o => o.type === 'pig').length === 0) {
            alert('请至少放置一只小猪！');
            return;
        }
        
        this.stop();
        Game.startCustomLevel(levelData);
    },
    
    exportLevel() {
        const levelData = {
            slingshot: this.slingshot || { x: 150, y: 400 },
            ammo: { normal: 5, bomb: 2, split: 1 },
            objects: [],
            threeStarsAmmo: 3,
            twoStarsAmmo: 2,
            oneStarAmmo: 1
        };
        
        this.objects.forEach(obj => {
            if (obj.editorType === 'pig') {
                levelData.objects.push({
                    type: 'pig',
                    x: obj.position.x,
                    y: obj.position.y,
                    radius: obj.editorRadius || 20
                });
            } else {
                levelData.objects.push({
                    type: obj.editorType,
                    x: obj.position.x,
                    y: obj.position.y,
                    width: obj.editorWidth || 80,
                    height: obj.editorHeight || 40,
                    angle: obj.angle
                });
            }
        });
        
        return levelData;
    },
    
    save() {
        const levelData = this.exportLevel();
        
        if (!this.slingshot) {
            alert('请先放置弹弓！');
            return;
        }
        
        if (levelData.objects.filter(o => o.type === 'pig').length === 0) {
            alert('请至少放置一只小猪！');
            return;
        }
        
        saveCustomLevel(levelData);
        alert('关卡已保存！可以在"自定义关卡"中查看');
    },
    
    clear() {
        const { World } = Matter;
        
        this.objects.forEach(obj => {
            World.remove(this.world, obj);
        });
        
        this.objects = [];
        this.slingshot = null;
    },
    
    stop() {
        const { Render, Runner, World } = Matter;
        
        if (this.render) {
            Render.stop(this.render);
        }
        
        if (this.runner) {
            Runner.stop(this.runner);
        }
        
        if (this.engine) {
            World.clear(this.world, this.world.bodies, false);
        }
        
        this.objects = [];
        this.slingshot = null;
        this.selectedObject = null;
    }
};