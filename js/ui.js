// UI 交互逻辑
const UI = {
    elements: {},
    
    init() {
        this.elements = {
            mainMenu: document.getElementById('mainMenu'),
            gameHUD: document.getElementById('gameHUD'),
            ammoBar: document.getElementById('ammoBar'),
            editorHUD: document.getElementById('editorHUD'),
            editorPanel: document.getElementById('editorPanel'),
            helpModal: document.getElementById('helpModal'),
            pauseModal: document.getElementById('pauseModal'),
            levelCompleteModal: document.getElementById('levelCompleteModal'),
            gameOverModal: document.getElementById('gameOverModal'),
            customLevelsModal: document.getElementById('customLevelsModal'),
            tooSmallWarning: document.getElementById('tooSmallWarning'),
            
            scoreDisplay: document.getElementById('scoreDisplay'),
            ammoDisplay: document.getElementById('ammoDisplay'),
            levelDisplay: document.getElementById('levelDisplay'),
            starsDisplay: document.getElementById('starsDisplay'),
            levelCompleteText: document.getElementById('levelCompleteText'),
            customLevelsList: document.getElementById('customLevelsList'),
            
            normalCount: document.getElementById('normalCount'),
            bombCount: document.getElementById('bombCount'),
            splitCount: document.getElementById('splitCount'),
            
            ammoNormal: document.getElementById('ammoNormal'),
            ammoBomb: document.getElementById('ammoBomb'),
            ammoSplit: document.getElementById('ammoSplit')
        };
        
        this.bindEvents();
        this.checkWindowSize();
    },
    
    bindEvents() {
        window.addEventListener('resize', () => this.checkWindowSize());
        
        document.getElementById('startGameBtn').addEventListener('click', () => {
            this.hideMainMenu();
            Game.start(0);
        });
        
        document.getElementById('editorBtn').addEventListener('click', () => {
            this.hideMainMenu();
            Editor.start();
        });
        
        document.getElementById('customLevelsBtn').addEventListener('click', () => {
            this.showCustomLevelsModal();
        });
        
        document.getElementById('helpBtn').addEventListener('click', () => {
            this.showModal(this.elements.helpModal);
        });
        
        document.getElementById('closeHelpBtn').addEventListener('click', () => {
            this.hideModal(this.elements.helpModal);
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            Game.pause();
            this.showModal(this.elements.pauseModal);
        });
        
        document.getElementById('resumeBtn').addEventListener('click', () => {
            this.hideModal(this.elements.pauseModal);
            Game.resume();
        });
        
        document.getElementById('backToMenuBtn').addEventListener('click', () => {
            this.hideModal(this.elements.pauseModal);
            this.showMainMenu();
            Game.stop();
        });
        
        document.getElementById('retryLevelBtn').addEventListener('click', () => {
            this.hideModal(this.elements.levelCompleteModal);
            Game.retry();
        });
        
        document.getElementById('nextLevelBtn').addEventListener('click', () => {
            this.hideModal(this.elements.levelCompleteModal);
            Game.nextLevel();
        });
        
        document.getElementById('levelCompleteMenuBtn').addEventListener('click', () => {
            this.hideModal(this.elements.levelCompleteModal);
            this.showMainMenu();
            Game.stop();
        });
        
        document.getElementById('retryGameOverBtn').addEventListener('click', () => {
            this.hideModal(this.elements.gameOverModal);
            Game.retry();
        });
        
        document.getElementById('gameOverMenuBtn').addEventListener('click', () => {
            this.hideModal(this.elements.gameOverModal);
            this.showMainMenu();
            Game.stop();
        });
        
        document.getElementById('closeCustomLevelsBtn').addEventListener('click', () => {
            this.hideModal(this.elements.customLevelsModal);
        });
        
        this.elements.ammoNormal.addEventListener('click', () => {
            Game.selectAmmo('normal');
        });
        
        this.elements.ammoBomb.addEventListener('click', () => {
            Game.selectAmmo('bomb');
        });
        
        this.elements.ammoSplit.addEventListener('click', () => {
            Game.selectAmmo('split');
        });
        
        document.getElementById('playTestBtn').addEventListener('click', () => {
            Editor.playTest();
        });
        
        document.getElementById('saveLevelBtn').addEventListener('click', () => {
            Editor.save();
        });
        
        document.getElementById('clearEditorBtn').addEventListener('click', () => {
            Editor.clear();
        });
        
        document.getElementById('editorMenuBtn').addEventListener('click', () => {
            Editor.stop();
            this.showMainMenu();
        });
    },
    
    checkWindowSize() {
        const canvasWidth = 1200;
        const canvasHeight = 675;
        const minScale = 0.5;
        
        const windowWidth = window.innerWidth - 40;
        const windowHeight = window.innerHeight - 40;
        
        const scaleX = windowWidth / canvasWidth;
        const scaleY = windowHeight / canvasHeight;
        const scale = Math.min(scaleX, scaleY, 1.0);
        
        const container = document.getElementById('gameContainer');
        
        if (scale < minScale) {
            this.elements.tooSmallWarning.style.display = 'flex';
            container.style.display = 'none';
        } else {
            this.elements.tooSmallWarning.style.display = 'none';
            container.style.display = 'block';
            container.style.transform = `scale(${scale})`;
            container.style.width = canvasWidth + 'px';
            container.style.height = canvasHeight + 'px';
        }
    },
    
    showMainMenu() {
        this.elements.mainMenu.style.display = 'flex';
        this.elements.gameHUD.style.display = 'none';
        this.elements.ammoBar.style.display = 'none';
        this.elements.editorHUD.style.display = 'none';
        this.elements.editorPanel.style.display = 'none';
    },
    
    hideMainMenu() {
        this.elements.mainMenu.style.display = 'none';
    },
    
    showGameUI() {
        this.elements.gameHUD.style.display = 'flex';
        this.elements.ammoBar.style.display = 'flex';
        this.elements.editorHUD.style.display = 'none';
        this.elements.editorPanel.style.display = 'none';
    },
    
    hideGameUI() {
        this.elements.gameHUD.style.display = 'none';
        this.elements.ammoBar.style.display = 'none';
    },
    
    showEditorUI() {
        this.elements.gameHUD.style.display = 'none';
        this.elements.ammoBar.style.display = 'none';
        this.elements.editorHUD.style.display = 'flex';
        this.elements.editorPanel.style.display = 'flex';
    },
    
    hideEditorUI() {
        this.elements.editorHUD.style.display = 'none';
        this.elements.editorPanel.style.display = 'none';
    },
    
    showModal(modal) {
        modal.style.display = 'flex';
    },
    
    hideModal(modal) {
        modal.style.display = 'none';
    },
    
    updateScore(score) {
        this.elements.scoreDisplay.textContent = `分数: ${score}`;
    },
    
    updateAmmo(ammo) {
        const total = ammo.normal + ammo.bomb + ammo.split;
        this.elements.ammoDisplay.textContent = `剩余弹药: ${total}`;
        
        this.elements.normalCount.textContent = ammo.normal;
        this.elements.bombCount.textContent = ammo.bomb;
        this.elements.splitCount.textContent = ammo.split;
        
        if (ammo.normal <= 0) {
            this.elements.ammoNormal.classList.add('disabled');
        } else {
            this.elements.ammoNormal.classList.remove('disabled');
        }
        
        if (ammo.bomb <= 0) {
            this.elements.ammoBomb.classList.add('disabled');
        } else {
            this.elements.ammoBomb.classList.remove('disabled');
        }
        
        if (ammo.split <= 0) {
            this.elements.ammoSplit.classList.add('disabled');
        } else {
            this.elements.ammoSplit.classList.remove('disabled');
        }
    },
    
    updateLevel(current, total) {
        this.elements.levelDisplay.textContent = `关卡: ${current}/${total}`;
    },
    
    updateSelectedAmmo(type) {
        this.elements.ammoNormal.classList.remove('selected');
        this.elements.ammoBomb.classList.remove('selected');
        this.elements.ammoSplit.classList.remove('selected');
        
        if (type === 'normal') {
            this.elements.ammoNormal.classList.add('selected');
        } else if (type === 'bomb') {
            this.elements.ammoBomb.classList.add('selected');
        } else if (type === 'split') {
            this.elements.ammoSplit.classList.add('selected');
        }
    },
    
    showLevelComplete(stars, remainingAmmo) {
        const starElements = this.elements.starsDisplay.querySelectorAll('.star');
        starElements.forEach((star, index) => {
            if (index < stars) {
                star.classList.add('active');
            } else {
                star.classList.remove('active');
            }
        });
        
        this.elements.levelCompleteText.textContent = `剩余弹药: ${remainingAmmo}`;
        this.showModal(this.elements.levelCompleteModal);
    },
    
    showGameOver() {
        this.showModal(this.elements.gameOverModal);
    },
    
    showCustomLevelsModal() {
        this.renderCustomLevelsList();
        this.showModal(this.elements.customLevelsModal);
    },
    
    renderCustomLevelsList() {
        const levels = getCustomLevels();
        const list = this.elements.customLevelsList;
        
        if (levels.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: #999;">暂无自定义关卡，快去编辑器创建吧！</p>';
            return;
        }
        
        list.innerHTML = levels.map((level, index) => `
            <div class="level-item">
                <p>${level.name}</p>
                <div>
                    <button class="level-btn btn-play-level" data-index="${index}">玩</button>
                    <button class="level-btn btn-delete-level" data-id="${level.id}">删除</button>
                </div>
            </div>
        `).join('');
        
        list.querySelectorAll('.btn-play-level').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.hideModal(this.elements.customLevelsModal);
                Game.start(index, true);
            });
        });
        
        list.querySelectorAll('.btn-delete-level').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id);
                deleteCustomLevel(id);
                this.renderCustomLevelsList();
            });
        });
    }
};