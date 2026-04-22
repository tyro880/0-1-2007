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
    
    slingshotMarker: null,
    mouseDownPos: null,
    isMouseDown: false,
    mouseDownTime: 0,
    dragOffset: null,
    
    start() {
        this.initMatter();
        UI.hideMainMenu();
        UI.showEditorUI();
        this.bindEditorEvents();
        this.createGround();
        this.showGrid();
        
        this.slingshot = null;
        this.slingshotMarker = null;
        this.selectedObject = null;
    },
    
    initMatter() {
        const { Engine, World, Render, Runner, Mouse, MouseConstraint, Events, Body, Bodies } = Matter;
        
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
                stiffness: 0.8,
                render: {
                    visible: false
                }
            }
        });
        
        mouseConstraint.constraint.label = 'editor_drag';
        
        Events.on(mouseConstraint, 'startdrag', (event) => {
            if (event.body && event.body.isEditorObject) {
                this.selectedObject = event.body;
                this.isDragging = true;
            }
        });
        
        Events.on(mouseConstraint, 'enddrag', (event) => {
            if (this.selectedObject) {
                this.snapToGrid(this.selectedObject);
                
                if (this.selectedObject.isSlingshotMarker && this.slingshot) {
                    this.slingshot.x = this.selectedObject.position.x;
                    this.slingshot.y = this.selectedObject.position.y;
                }
            }
            this.selectedObject = null;
            this.isDragging = false;
        });
        
        Events.on(this.render, 'afterRender', () => this.draw());
        
        World.add(this.world, mouseConstraint);
        this.render.mouse = this.mouse;
    },
    
    draw() {
        const ctx = this.render.context;
        
        if (this.slingshot) {
            this.drawSlingshotMarker(ctx);
        }
        
        if (this.selectedObject && this.isDragging) {
            this.drawSelectionHighlight(ctx, this.selectedObject);
        }
    },
    
    drawSlingshotMarker(ctx) {
        const s = this.slingshot;
        
        ctx.save();
        ctx.globalAlpha = 0.85;
        
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(s.x - 8, s.y - 120, 16, 120);
        
        ctx.save();
        ctx.translate(s.x - 30, s.y - 100);
        ctx.rotate(-0.4);
        ctx.fillRect(-6, -40, 12, 50);
        ctx.restore();
        
        ctx.save();
        ctx.translate(s.x + 30, s.y - 100);
        ctx.rotate(0.4);
        ctx.fillRect(-6, -40, 12, 50);
        ctx.restore();
        
        ctx.fillStyle = '#8D6E63';
        
        ctx.save();
        ctx.translate(s.x - 30, s.y - 100);
        ctx.rotate(-0.4);
        ctx.beginPath();
        ctx.arc(0, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        ctx.save();
        ctx.translate(s.x + 30, s.y - 100);
        ctx.rotate(0.4);
        ctx.beginPath();
        ctx.arc(0, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        ctx.strokeStyle = '#A0522D';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        
        const leftAnchor = {
            x: s.x - 30 + Math.cos(-0.4) * 0 + Math.sin(-0.4) * (-40),
            y: s.y - 100 + Math.sin(-0.4) * 0 - Math.cos(-0.4) * (-40)
        };
        
        const rightAnchor = {
            x: s.x + 30 + Math.cos(0.4) * 0 + Math.sin(0.4) * (-40),
            y: s.y - 100 + Math.sin(0.4) * 0 - Math.cos(0.4) * (-40)
        };
        
        ctx.beginPath();
        ctx.moveTo(leftAnchor.x, leftAnchor.y);
        ctx.lineTo(rightAnchor.x, rightAnchor.y);
        ctx.stroke();
        
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('弹弓', s.x, s.y - 145);
        
        ctx.restore();
    },
    
    drawSelectionHighlight(ctx, body) {
        ctx.save();
        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(body.angle);
        
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        
        const bounds = body.bounds;
        const w = bounds.max.x - bounds.min.x;
        const h = bounds.max.y - bounds.min.y;
        
        ctx.strokeRect(-w/2 - 3, -h/2 - 3, w + 6, h + 6);
        
        ctx.setLineDash([]);
        ctx.restore();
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
        
        canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (this.selectedObject) {
                    this.deleteSelectedObject();
                }
            }
        });
    },
    
    getMousePos(e) {
        if (!this.render || !this.render.canvas) return null;
        
        const rect = this.render.canvas.getBoundingClientRect();
        const scaleX = Game.CANVAS_WIDTH / rect.width;
        const scaleY = Game.CANVAS_HEIGHT / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    },
    
    onMouseDown(e) {
        const mousePos = this.getMousePos(e);
        if (!mousePos) return;
        
        this.isMouseDown = true;
        this.mouseDownPos = { ...mousePos };
        this.mouseDownTime = Date.now();
        
        const clickedObject = this.findObjectAt(mousePos.x, mousePos.y);
        if (clickedObject) {
            this.selectedObject = clickedObject;
            this.dragOffset = {
                x: clickedObject.position.x - mousePos.x,
                y: clickedObject.position.y - mousePos.y
            };
            this.isDragging = true;
            return;
        }
        
        this.selectedObject = null;
        this.dragOffset = null;
    },
    
    onMouseMove(e) {
        const mousePos = this.getMousePos(e);
        if (!mousePos) return;
        
        if (this.isDragging && this.selectedObject && this.dragOffset) {
            const { Body } = Matter;
            const newX = mousePos.x + this.dragOffset.x;
            const newY = mousePos.y + this.dragOffset.y;
            Body.setPosition(this.selectedObject, { x: newX, y: newY });
        } else if (this.isMouseDown && this.mouseDownPos) {
            const dx = Math.abs(mousePos.x - this.mouseDownPos.x);
            const dy = Math.abs(mousePos.y - this.mouseDownPos.y);
            if (dx > 5 || dy > 5) {
                this.isDragging = true;
            }
        }
    },
    
    onMouseUp(e) {
        const mousePos = this.getMousePos(e);
        
        if (this.isDragging && this.selectedObject) {
            this.snapToGrid(this.selectedObject);
            
            if (this.selectedObject.isSlingshotMarker && this.slingshot) {
                this.slingshot.x = this.selectedObject.position.x;
                this.slingshot.y = this.selectedObject.position.y;
            }
        } else if (!this.isDragging && this.mouseDownPos && mousePos) {
            const elapsed = Date.now() - this.mouseDownTime;
            const dx = Math.abs(mousePos.x - this.mouseDownPos.x);
            const dy = Math.abs(mousePos.y - this.mouseDownPos.y);
            
            if (elapsed < 300 && dx < 10 && dy < 10) {
                const snappedX = Math.round(mousePos.x / 40) * 40;
                const snappedY = Math.round(mousePos.y / 40) * 40;
                this.placeObject(snappedX, snappedY);
            }
        }
        
        this.isMouseDown = false;
        this.isDragging = false;
        this.mouseDownPos = null;
        this.dragOffset = null;
    },
    
    findObjectAt(x, y) {
        const { Query } = Matter;
        
        const point = { x, y };
        const allEditorObjects = this.objects.filter(obj => obj.isEditorObject);
        
        for (const obj of allEditorObjects) {
            if (Query.point([obj], point).length > 0) {
                return obj;
            }
        }
        
        return null;
    },
    
    placeObject(x, y) {
        const { Bodies, World } = Matter;
        let body;
        
        if (this.selectedTool === 'slingshot') {
            this.slingshot = { x, y };
            
            if (this.slingshotMarker) {
                World.remove(this.world, this.slingshotMarker);
                const idx = this.objects.indexOf(this.slingshotMarker);
                if (idx !== -1) {
                    this.objects.splice(idx, 1);
                }
            }
            
            this.slingshotMarker = Bodies.rectangle(x, y, 60, 80, {
                isStatic: true,
                isSensor: true,
                isEditorObject: true,
                isSlingshotMarker: true,
                render: {
                    visible: false
                }
            });
            
            World.add(this.world, this.slingshotMarker);
            this.objects.push(this.slingshotMarker);
            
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
            this.selectedObject = body;
        }
    },
    
    getToolColor() {
        switch (this.selectedTool) {
            case 'glass': return 'rgba(135, 206, 235, 0.85)';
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
        
        if (this.selectedObject && this.selectedObject.isSlingshotMarker) {
            this.slingshot = null;
            this.slingshotMarker = null;
        }
        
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
            alert('请先放置弹弓！点击左侧"弹弓"按钮，然后在画布上点击放置。');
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
            if (obj.isSlingshotMarker) return;
            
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
            alert('请先放置弹弓！点击左侧"弹弓"按钮，然后在画布上点击放置。');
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
        this.slingshotMarker = null;
        this.selectedObject = null;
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
        this.slingshotMarker = null;
        this.selectedObject = null;
    }
};