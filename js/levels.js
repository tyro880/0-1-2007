// 关卡数据定义
const BUILTIN_LEVELS = [
    {
        name: "第 1 关 - 教学关",
        slingshot: { x: 150, y: 400 },
        ammo: { normal: 5, bomb: 0, split: 0 },
        objects: [
            { type: 'wood', x: 600, y: 400, width: 80, height: 40, angle: 0 },
            { type: 'wood', x: 600, y: 360, width: 80, height: 40, angle: 0 },
            { type: 'pig', x: 600, y: 320, radius: 20 }
        ],
        threeStarsAmmo: 3,
        twoStarsAmmo: 2,
        oneStarAmmo: 1
    },
    {
        name: "第 2 关 - 玻璃+木头混合",
        slingshot: { x: 150, y: 400 },
        ammo: { normal: 4, bomb: 1, split: 0 },
        objects: [
            { type: 'glass', x: 550, y: 400, width: 20, height: 80, angle: 0 },
            { type: 'glass', x: 650, y: 400, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 600, y: 340, width: 120, height: 20, angle: 0 },
            { type: 'wood', x: 550, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'wood', x: 650, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'wood', x: 600, y: 240, width: 120, height: 20, angle: 0 },
            { type: 'pig', x: 570, y: 370, radius: 20 },
            { type: 'pig', x: 630, y: 370, radius: 20 },
            { type: 'pig', x: 600, y: 210, radius: 20 }
        ],
        threeStarsAmmo: 3,
        twoStarsAmmo: 2,
        oneStarAmmo: 1
    },
    {
        name: "第 3 关 - 石头墙保护",
        slingshot: { x: 150, y: 400 },
        ammo: { normal: 3, bomb: 2, split: 0 },
        objects: [
            { type: 'stone', x: 700, y: 380, width: 40, height: 120, angle: 0 },
            { type: 'stone', x: 780, y: 380, width: 40, height: 120, angle: 0 },
            { type: 'stone', x: 740, y: 300, width: 120, height: 20, angle: 0 },
            { type: 'wood', x: 740, y: 260, width: 80, height: 40, angle: 0 },
            { type: 'wood', x: 680, y: 280, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 800, y: 280, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 740, y: 220, width: 100, height: 20, angle: 0 },
            { type: 'pig', x: 740, y: 380, radius: 20 },
            { type: 'pig', x: 740, y: 250, radius: 20 },
            { type: 'pig', x: 740, y: 190, radius: 20 }
        ],
        threeStarsAmmo: 3,
        twoStarsAmmo: 2,
        oneStarAmmo: 1
    },
    {
        name: "第 4 关 - 高空塔楼",
        slingshot: { x: 150, y: 400 },
        ammo: { normal: 3, bomb: 1, split: 1 },
        objects: [
            { type: 'wood', x: 700, y: 380, width: 20, height: 100, angle: 0 },
            { type: 'wood', x: 780, y: 380, width: 20, height: 100, angle: 0 },
            { type: 'wood', x: 740, y: 310, width: 100, height: 20, angle: 0 },
            { type: 'glass', x: 700, y: 260, width: 20, height: 80, angle: 0 },
            { type: 'glass', x: 780, y: 260, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 740, y: 210, width: 100, height: 20, angle: 0 },
            { type: 'wood', x: 700, y: 160, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 780, y: 160, width: 20, height: 80, angle: 0 },
            { type: 'wood', x: 740, y: 110, width: 100, height: 20, angle: 0 },
            { type: 'stone', x: 740, y: 70, width: 60, height: 40, angle: 0 },
            { type: 'pig', x: 740, y: 380, radius: 20 },
            { type: 'pig', x: 740, y: 260, radius: 20 },
            { type: 'pig', x: 740, y: 50, radius: 20 }
        ],
        threeStarsAmmo: 3,
        twoStarsAmmo: 2,
        oneStarAmmo: 1
    },
    {
        name: "第 5 关 - 复杂城堡",
        slingshot: { x: 150, y: 400 },
        ammo: { normal: 4, bomb: 2, split: 2 },
        objects: [
            { type: 'stone', x: 550, y: 400, width: 40, height: 100, angle: 0 },
            { type: 'stone', x: 650, y: 400, width: 40, height: 100, angle: 0 },
            { type: 'stone', x: 750, y: 400, width: 40, height: 100, angle: 0 },
            { type: 'stone', x: 850, y: 400, width: 40, height: 100, angle: 0 },
            { type: 'wood', x: 600, y: 330, width: 80, height: 20, angle: 0 },
            { type: 'wood', x: 700, y: 330, width: 80, height: 20, angle: 0 },
            { type: 'wood', x: 800, y: 330, width: 80, height: 20, angle: 0 },
            { type: 'glass', x: 600, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'glass', x: 680, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'glass', x: 720, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'glass', x: 800, y: 280, width: 20, height: 60, angle: 0 },
            { type: 'wood', x: 640, y: 240, width: 60, height: 20, angle: 0 },
            { type: 'wood', x: 760, y: 240, width: 60, height: 20, angle: 0 },
            { type: 'stone', x: 700, y: 180, width: 80, height: 40, angle: 0 },
            { type: 'wood', x: 650, y: 140, width: 20, height: 40, angle: 0 },
            { type: 'wood', x: 750, y: 140, width: 20, height: 40, angle: 0 },
            { type: 'glass', x: 700, y: 110, width: 60, height: 20, angle: 0 },
            { type: 'pig', x: 600, y: 400, radius: 20 },
            { type: 'pig', x: 800, y: 400, radius: 20 },
            { type: 'pig', x: 700, y: 280, radius: 20 },
            { type: 'pig', x: 640, y: 210, radius: 20 },
            { type: 'pig', x: 700, y: 80, radius: 20 }
        ],
        threeStarsAmmo: 4,
        twoStarsAmmo: 3,
        oneStarAmmo: 2
    }
];

// 获取自定义关卡
function getCustomLevels() {
    const saved = localStorage.getItem('customAngryBirdLevels');
    return saved ? JSON.parse(saved) : [];
}

// 保存自定义关卡
function saveCustomLevel(levelData) {
    const levels = getCustomLevels();
    levelData.id = Date.now();
    levelData.name = `自定义关卡 ${levels.length + 1}`;
    levels.push(levelData);
    localStorage.setItem('customAngryBirdLevels', JSON.stringify(levels));
    return levelData.id;
}

// 删除自定义关卡
function deleteCustomLevel(id) {
    const levels = getCustomLevels();
    const filtered = levels.filter(l => l.id !== id);
    localStorage.setItem('customAngryBirdLevels', JSON.stringify(filtered));
}

// 获取关卡数据
function getLevelData(index, isCustom = false) {
    if (isCustom) {
        const customLevels = getCustomLevels();
        return customLevels[index];
    }
    return BUILTIN_LEVELS[index];
}

// 总关卡数
const TOTAL_BUILTIN_LEVELS = BUILTIN_LEVELS.length;