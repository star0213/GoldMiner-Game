/* ========================================
   Gold Miner - 黄金矿工 (HTML5 Canvas)
   关卡制 · 商店系统 · 道具 · 闯关模式
   ======================================== */

// ==================== 图片资源 ====================

const IMAGE_PATHS = {
    background: 'images/bkg.png',
    claw: 'images/claw.png',
    miner: 'images/man.png',
    goldLarge: 'images/gold1.gif',
    goldMedium: 'images/gold2.gif',
    goldSmall: 'images/gold3.gif',
    stone: 'images/stone.png',
    diamond: 'images/diamond.png',
    logo: 'images/logo.png',
};

const IMG = {};

async function loadAllImages() {
    const jobs = Object.entries(IMAGE_PATHS).map(([key, src]) =>
        new Promise((resolve) => {
            const img = new Image();
            img.onload = () => { IMG[key] = img; resolve(true); };
            img.onerror = () => { console.warn('图片加载失败:', src); resolve(false); };
            img.src = src;
        })
    );
    await Promise.all(jobs);
}

// ==================== 游戏配置 ====================

const GW = 960;   // 画布宽
const GH = 640;   // 画布高

const ROPE_ORIGIN_X = 470;
const ROPE_ORIGIN_Y = 100;
const ROPE_MIN_LEN = 95;
const ROPE_MAX_LEN = 660;
const ROPE_EXTEND_SPEED = 9;
const ROPE_RETRACT_EMPTY = 14;
const ROPE_BASE_RETRACT = 8;
const ROPE_SWING_SPEED = 0.007;
const SWING_MIN = 0.13;
const SWING_MAX = 0.87;
const ROPE_BASE_WEIGHT = 20;

// 5关定义：时间、目标、金块数、石头数、钻石概率
const LEVELS = [
    { time: 60, goal: 10,  gold: 12, stone: 8,  diamondChance: 0.15, name: '第一关 · 初入矿场' },
    { time: 55, goal: 22,  gold: 10, stone: 10, diamondChance: 0.10, name: '第二关 · 渐入佳境' },
    { time: 50, goal: 35,  gold: 9,  stone: 11, diamondChance: 0.08, name: '第三关 · 矿脉深处' },
    { time: 45, goal: 48,  gold: 8,  stone: 12, diamondChance: 0.05, name: '第四关 · 险中求富' },
    { time: 40, goal: 65,  gold: 7,  stone: 13, diamondChance: 0.03, name: '第五关 · 终极矿工' },
];
const TOTAL_LEVELS = LEVELS.length;

// 商店道具
const SHOP_ITEMS = [
    {
        id: 'dynamite', name: '炸药', icon: '💣', price: 5,
        desc: '炸毁场上2块随机石头',
        effect: 'dynamite',
    },
    {
        id: 'strength', name: '力量药水', icon: '⚡', price: 8,
        desc: '抓钩收回速度 +30%',
        effect: 'strength',
    },
    {
        id: 'hourglass', name: '时间沙漏', icon: '⏱', price: 10,
        desc: '下关时间 +10 秒',
        effect: 'hourglass',
    },
    {
        id: 'charm', name: '幸运符', icon: '🍀', price: 12,
        desc: '钻石出现概率翻倍',
        effect: 'charm',
    },
];

// ==================== 游戏状态枚举 ====================

const SCREEN = {
    LOADING: 'loading',
    HOME: 'home',
    PLAYING: 'playing',
    SHOP: 'shop',
    VICTORY: 'victory',
    GAME_OVER: 'gameOver',
};

const RSTATE = {
    SWING: 0,
    EXTEND: 1,
    RETRACT_EMPTY: 2,
    RETRACT_WITH_ITEM: 3,
};

// ==================== 粒子类 ====================

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = (Math.random() - 0.5) * 7;
        this.vy = (Math.random() - 0.5) * 7 - 4;
        this.life = 1;
        this.decay = 0.015 + Math.random() * 0.04;
        this.size = 3 + Math.random() * 5;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.12;
        this.life -= this.decay;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    get dead() { return this.life <= 0; }
}

// ==================== 物品类 ====================

const ITEM_DEFS = {
    goldSmall:  { name: '小金块', score: 2,  weight: 20,  w: 36,  h: 36,  imgKey: 'goldSmall',  color: '#ffd700' },
    goldMedium: { name: '金块',   score: 4,  weight: 40,  w: 52,  h: 52,  imgKey: 'goldMedium', color: '#ffaa00' },
    goldLarge:  { name: '大金块', score: 10, weight: 100, w: 105, h: 105, imgKey: 'goldLarge',  color: '#ff8800' },
    stone:      { name: '石头',   score: 1,  weight: 110, w: 71,  h: 71,  imgKey: 'stone',      color: '#888888' },
    diamond:    { name: '钻石',   score: 20, weight: 8,   w: 32,  h: 32,  imgKey: 'diamond',    color: '#00ddff' },
};

class Item {
    constructor(typeKey) {
        const def = ITEM_DEFS[typeKey];
        this.type = typeKey;
        this.x = 0; this.y = 0;
        this.w = def.w; this.h = def.h;
        this.score = def.score;
        this.weight = def.weight;
        this.name = def.name;
        this.imgKey = def.imgKey;
        this.color = def.color;
        this.caught = false;
    }
    place(x, y) { this.x = x; this.y = y; }
    get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
    contains(px, py) {
        return px >= this.x && px <= this.x + this.w &&
               py >= this.y && py <= this.y + this.h;
    }
    draw(ctx) {
        const img = IMG[this.imgKey];
        if (img && img.complete) {
            ctx.drawImage(img, this.x, this.y, this.w, this.h);
        } else {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.w, this.h);
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, this.y, this.w, this.h);
        }
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.fillText('$' + this.score, this.x + this.w / 2, this.y - 5);
    }
}

// ==================== 绳索/抓钩类 ====================

class Rope {
    constructor() {
        this.ox = ROPE_ORIGIN_X;
        this.oy = ROPE_ORIGIN_Y;
        this.ex = 600; this.ey = 30;
        this.len = ROPE_MIN_LEN;
        this.angleParam = 0.5;
        this.swingDir = 1;
        this.state = RSTATE.SWING;
        this.caught = null;

        // 道具加成
        this.speedMul = 1.0;   // 速度倍率
    }

    get angle() { return this.angleParam * Math.PI; }

    update() {
        let scoreResult = null;
        switch (this.state) {
            case RSTATE.SWING:    this._swing(); break;
            case RSTATE.EXTEND:   this._extend(); break;
            case RSTATE.RETRACT_EMPTY: this._retractEmpty(); break;
            case RSTATE.RETRACT_WITH_ITEM: scoreResult = this._retractItem(); break;
        }
        this.ex = this.ox + this.len * Math.cos(this.angle);
        this.ey = this.oy + this.len * Math.sin(this.angle);
        return scoreResult;
    }

    _swing() {
        if (this.angleParam < SWING_MIN) this.swingDir = 1;
        else if (this.angleParam > SWING_MAX) this.swingDir = -1;
        this.angleParam += ROPE_SWING_SPEED * this.swingDir;
    }

    _extend() {
        this.len += ROPE_EXTEND_SPEED * this.speedMul;
        if (this.len >= ROPE_MAX_LEN) {
            this.len = ROPE_MAX_LEN;
            this.state = RSTATE.RETRACT_EMPTY;
        }
    }

    _retractEmpty() {
        this.len -= ROPE_RETRACT_EMPTY * this.speedMul;
        if (this.len <= ROPE_MIN_LEN) {
            this.len = ROPE_MIN_LEN;
            this.state = RSTATE.SWING;
        }
    }

    _retractItem() {
        if (!this.caught) { this.state = RSTATE.RETRACT_EMPTY; return null; }
        const spd = Math.max(0.8, ROPE_BASE_RETRACT * ROPE_BASE_WEIGHT / this.caught.weight) * this.speedMul;
        this.len -= spd;
        this.caught.x = this.ex - this.caught.w / 2;
        this.caught.y = this.ey;
        if (this.len <= ROPE_MIN_LEN) {
            this.len = ROPE_MIN_LEN;
            const c = this.caught;
            c.x = -200; c.y = -200; c.caught = false;
            const pts = c.score;
            this.caught = null;
            this.state = RSTATE.SWING;
            return pts;
        }
        return null;
    }

    launch() {
        if (this.state === RSTATE.SWING) this.state = RSTATE.EXTEND;
    }

    grab(item) {
        this.caught = item;
        item.caught = true;
        this.state = RSTATE.RETRACT_WITH_ITEM;
    }

    reset() {
        this.len = ROPE_MIN_LEN;
        this.angleParam = 0.5;
        this.swingDir = 1;
        this.state = RSTATE.SWING;
        this.caught = null;
        this.speedMul = 1.0;
    }

    draw(ctx) {
        // 绳索
        ctx.strokeStyle = '#5c3d2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.ox, this.oy);
        ctx.lineTo(this.ex, this.ey);
        ctx.stroke();
        ctx.strokeStyle = '#8b7320';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.ox, this.oy);
        ctx.lineTo(this.ex, this.ey);
        ctx.stroke();

        // 抓钩
        const clawImg = IMG.claw;
        ctx.save();
        ctx.translate(this.ex, this.ey);
        ctx.rotate(this.angle + Math.PI / 2);
        if (clawImg && clawImg.complete) {
            const cw = 50, ch = 30;
            ctx.drawImage(clawImg, -cw / 2, -ch, cw, ch);
        } else {
            ctx.fillStyle = '#e44';
            ctx.beginPath();
            ctx.moveTo(0, 10); ctx.lineTo(-12, -14); ctx.lineTo(12, -14);
            ctx.closePath(); ctx.fill();
        }
        ctx.restore();
    }
}

// ==================== 主游戏 ====================

class GoldMinerGame {
    constructor(canvas) {
        this.cvs = canvas;
        this.cvs.width = GW;
        this.cvs.height = GH;
        this.ctx = canvas.getContext('2d');

        this.screen = SCREEN.LOADING;
        this.rope = new Rope();
        this.items = [];
        this.particles = [];
        this.floatingTexts = [];

        // 游戏数据
        this.score = 0;
        this.money = 0;        // 可消费金币
        this.levelIdx = 0;     // 当前关卡索引(0-4)
        this.goal = 10;
        this.timeLeft = 60;
        this.lastTime = 0;
        this.timerAccum = 0;
        this.levelTimeBonus = 0;   // 沙漏加成

        // 道具备用
        this.pendingDynamite = 0;   // 炸药剩余次数
        this._boughtStrength = false;
        this._boughtDynamite = false;
        this._boughtCharm = false;

        // UI 按钮区域（每帧重算）
        this._buttons = [];

        // 输入
        this._initInput();
    }

    // ==================== 初始化 ====================

    async start() {
        try {
            await loadAllImages();
        } catch (err) {
            console.error('图片加载异常:', err);
        }
        this.screen = SCREEN.HOME;
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this._loop(t));
    }

    _initInput() {
        this.cvs.addEventListener('click', (e) => {
            const { mx, my } = this._mousePos(e);
            this._onClick(mx, my);
        });
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') {
                e.preventDefault();
                this._onKey(e.key || e.code);
            }
        });
        this.cvs.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches.length > 0) {
                const { mx, my } = this._mousePos(e.touches[0]);
                this._onClick(mx, my);
            }
        });
    }

    _mousePos(e) {
        const r = this.cvs.getBoundingClientRect();
        return {
            mx: (e.clientX - r.left) * (GW / r.width),
            my: (e.clientY - r.top) * (GH / r.height),
        };
    }

    // ==================== 游戏循环 ====================

    _loop(ts) {
        const dt = Math.min(0.1, (ts - this.lastTime) / 1000);
        this.lastTime = ts;
        this._update(dt);
        this._render();
        requestAnimationFrame((t) => this._loop(t));
    }

    _update(dt) {
        // 粒子更新（全局）
        this.particles = this.particles.filter(p => { p.update(); return !p.dead; });

        if (this.screen === SCREEN.PLAYING) {
            this._updatePlaying(dt);
        }
    }

    _updatePlaying(dt) {
        // 计时器
        this.timerAccum += dt;
        if (this.timerAccum >= 1) {
            this.timerAccum -= 1;
            this.timeLeft--;
            if (this.timeLeft <= 0) {
                this.timeLeft = 0;
                this._timeUp();
                return;
            }
        }

        // 绳索更新
        const pts = this.rope.update();
        if (pts !== null) {
            this._addScore(pts);
        }

        // 碰撞检测
        if (this.rope.state === RSTATE.EXTEND) {
            for (const item of this.items) {
                if (!item.caught && item.contains(this.rope.ex, this.rope.ey)) {
                    // 炸药效果：抓到石头时自动销毁
                    if (item.type === 'stone' && this.pendingDynamite > 0) {
                        this.pendingDynamite--;
                        item.x = -200; item.y = -200;
                        this.rope.state = RSTATE.RETRACT_EMPTY;
                        this._burstEffect(this.rope.ex, this.rope.ey, '#ff6600', 12);
                        break;
                    }
                    this.rope.grab(item);
                    break;
                }
            }
        }
    }

    _addScore(pts) {
        this.score += pts;
        this.money += pts;
        // 粒子
        const cx = ROPE_ORIGIN_X, cy = ROPE_ORIGIN_Y;
        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(cx + (Math.random()-0.5)*40, cy, '#ffd700'));
        }
        // 检查过关
        if (this.score >= this.goal) {
            if (this.levelIdx + 1 >= TOTAL_LEVELS) {
                // 通关！
                this._victory();
            } else {
                this._openShop();
            }
        }
    }

    _timeUp() {
        this.screen = SCREEN.GAME_OVER;
    }

    _openShop() {
        this.screen = SCREEN.SHOP;
    }

    _victory() {
        this.screen = SCREEN.VICTORY;
        for (let i = 0; i < 60; i++) {
            const colors = ['#ffd700','#ff6b6b','#51cf66','#339af0','#f06595','#ff922b'];
            this.particles.push(new Particle(
                GW/2 + (Math.random()-0.5)*300,
                GH/2 + (Math.random()-0.5)*200,
                colors[Math.floor(Math.random()*colors.length)]
            ));
        }
    }

    _burstEffect(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    // ==================== 关卡 & 道具逻辑 ====================

    _startLevel() {
        const lv = LEVELS[this.levelIdx];
        this.goal = lv.goal;
        this.timeLeft = lv.time + this.levelTimeBonus;
        this.levelTimeBonus = 0;  // 仅一关有效
        this.score = 0;
        this.timerAccum = 0;
        this.rope.reset();

        // 应用道具
        if (this._boughtStrength) {
            this.rope.speedMul = 1.3;
            this._boughtStrength = false;
        }

        // 道具：炸药
        if (this._boughtDynamite) {
            this.pendingDynamite += 2;
            this._boughtDynamite = false;
        }

        // 道具：幸运符
        let diamondChance = lv.diamondChance;
        if (this._boughtCharm) {
            diamondChance *= 2;
            this._boughtCharm = false;
        }

        this._spawnItems(lv.gold, lv.stone, diamondChance);
        this.screen = SCREEN.PLAYING;
    }

    _spawnItems(goldCount, stoneCount, diamondChance) {
        this.items = [];

        const tryPlace = (item) => {
            for (let attempt = 0; attempt < 60; attempt++) {
                const x = 40 + Math.random() * (GW - 160 - item.w);
                const y = 190 + Math.random() * (GH - 290 - item.h);
                item.place(x, y);
                const r1 = item.rect;
                if (!this.items.some(ex => this._overlap(r1, ex.rect))) {
                    this.items.push(item);
                    return;
                }
            }
            // 强放
            const x = 40 + Math.random() * (GW - 160 - item.w);
            const y = 190 + Math.random() * (GH - 290 - item.h);
            item.place(x, y);
            this.items.push(item);
        };

        // 生成金块
        for (let i = 0; i < goldCount; i++) {
            const r = Math.random();
            let key = 'goldSmall';
            if (r < 0.4) key = 'goldSmall';
            else if (r < 0.8) key = 'goldMedium';
            else key = 'goldLarge';
            tryPlace(new Item(key));
        }

        // 生成石头
        for (let i = 0; i < stoneCount; i++) {
            tryPlace(new Item('stone'));
        }

        // 钻石
        if (Math.random() < diamondChance) {
            tryPlace(new Item('diamond'));
        }
    }

    _overlap(a, b) {
        return !(a.x + a.w <= b.x || b.x + b.w <= a.x ||
                 a.y + a.h <= b.y || b.y + b.h <= a.y);
    }

    // 下一关
    _nextLevel() {
        this.levelIdx++;
        this._startLevel();
    }

    // 回到首页
    _goHome() {
        this.screen = SCREEN.HOME;
        this.levelIdx = 0;
        this.score = 0;
        this.money = 0;
        this.timeLeft = 60;
        this.timerAccum = 0;
        this.levelTimeBonus = 0;
        this.pendingDynamite = 0;
        this.rope.reset();
        this.items = [];
        this.particles = [];
        this._boughtStrength = false;
        this._boughtDynamite = false;
        this._boughtCharm = false;
    }

    // ==================== 商店逻辑 ====================

    _buyItem(shopItem) {
        if (this.money < shopItem.price) return false;
        this.money -= shopItem.price;
        switch (shopItem.effect) {
            case 'dynamite':
                this._boughtDynamite = true;
                break;
            case 'strength':
                this._boughtStrength = true;
                break;
            case 'hourglass':
                this.levelTimeBonus += 10;
                break;
            case 'charm':
                this._boughtCharm = true;
                break;
        }
        return true;
    }

    // ==================== 输入处理 ====================

    _onClick(mx, my) {
        switch (this.screen) {
            case SCREEN.HOME:
                this._handleHomeClick(mx, my);
                break;
            case SCREEN.PLAYING:
                this.rope.launch();
                break;
            case SCREEN.SHOP:
                this._handleShopClick(mx, my);
                break;
            case SCREEN.GAME_OVER:
                this._handleEndClick(mx, my);
                break;
            case SCREEN.VICTORY:
                this._handleEndClick(mx, my);
                break;
        }
    }

    _onKey(key) {
        switch (this.screen) {
            case SCREEN.HOME:
                if (key === ' ' || key === 'Space' || key === 'Enter') {
                    this._startGame();
                }
                break;
            case SCREEN.PLAYING:
                if (key === ' ' || key === 'Space' || key === 'ArrowDown') {
                    this.rope.launch();
                }
                break;
            case SCREEN.SHOP:
                if (key === 'Enter') {
                    this._nextLevel();
                }
                break;
            case SCREEN.GAME_OVER:
            case SCREEN.VICTORY:
                if (key === 'Enter' || key === ' ') {
                    this._goHome();
                }
                break;
        }
    }

    _startGame() {
        this.levelIdx = 0;
        this.score = 0;
        this.money = 0;
        this.timeLeft = LEVELS[0].time;
        this.timerAccum = 0;
        this.levelTimeBonus = 0;
        this.pendingDynamite = 0;
        this._boughtStrength = false;
        this._boughtDynamite = false;
        this._boughtCharm = false;
        this.rope.reset();
        this._startLevel();
    }

    _handleHomeClick(mx, my) {
        for (const btn of this._buttons) {
            if (mx >= btn.x && mx <= btn.x + btn.w &&
                my >= btn.y && my <= btn.y + btn.h) {
                if (btn.id === 'start') this._startGame();
            }
        }
    }

    _handleShopClick(mx, my) {
        // 道具购买
        for (const btn of this._buttons) {
            if (btn.type !== 'shopItem') continue;
            if (mx >= btn.x && mx <= btn.x + btn.w &&
                my >= btn.y && my <= btn.y + btn.h) {
                this._buyItem(btn.item);
            }
        }
        // 继续按钮
        for (const btn of this._buttons) {
            if (btn.id === 'nextLevel') {
                if (mx >= btn.x && mx <= btn.x + btn.w &&
                    my >= btn.y && my <= btn.y + btn.h) {
                    this._nextLevel();
                }
            }
        }
    }

    _handleEndClick(mx, my) {
        for (const btn of this._buttons) {
            if (mx >= btn.x && mx <= btn.x + btn.w &&
                my >= btn.y && my <= btn.y + btn.h) {
                if (btn.id === 'home') this._goHome();
                if (btn.id === 'restart') this._startGame();
            }
        }
    }

    // ==================== 渲染总控 ====================

    _render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, GW, GH);
        this._buttons = [];

        this._drawBackground(ctx);

        switch (this.screen) {
            case SCREEN.LOADING:  this._renderLoading(ctx); break;
            case SCREEN.HOME:     this._renderHome(ctx); break;
            case SCREEN.PLAYING:  this._renderPlaying(ctx); break;
            case SCREEN.SHOP:     this._renderShop(ctx); break;
            case SCREEN.GAME_OVER: this._renderGameOver(ctx); break;
            case SCREEN.VICTORY:  this._renderVictory(ctx); break;
        }

        // 全局粒子
        for (const p of this.particles) p.draw(ctx);
    }

    // ==================== 背景 ====================

    _drawBackground(ctx) {
        const bg = IMG.background;
        if (bg && bg.complete) {
            ctx.drawImage(bg, 0, 0, GW, GH);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, GH);
            g.addColorStop(0, '#87CEEB');
            g.addColorStop(0.3, '#4a8f6a');
            g.addColorStop(1, '#2d1810');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, GW, GH);
        }

        // 矿工
        const miner = IMG.miner;
        if (miner && miner.complete) {
            ctx.drawImage(miner, ROPE_ORIGIN_X - 55, ROPE_ORIGIN_Y - 30, 110, 110);
        }
    }

    // ==================== 加载画面 ====================

    _renderLoading(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(0, 0, GW, GH);
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 30px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.fillText('加载中...', GW / 2, GH / 2);
    }

    // ==================== 首页 ====================

    _renderHome(ctx) {
        // 遮罩
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, GW, GH);

        // 大标题
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 64px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255,215,0,0.7)';
        ctx.shadowBlur = 25;
        ctx.fillText('黄 金 矿 工', GW / 2, GH / 2 - 80);
        ctx.shadowBlur = 0;

        // 副标题
        ctx.fillStyle = '#e0d5c1';
        ctx.font = '22px "Microsoft YaHei"';
        ctx.fillText('Gold Miner · 闯关模式', GW / 2, GH / 2 - 25);

        // 说明
        ctx.fillStyle = '#b0a090';
        ctx.font = '16px "Microsoft YaHei"';
        ctx.fillText('共 5 关 · 每关需达标分数 · 过关可购买道具', GW / 2, GH / 2 + 15);
        ctx.fillText('🖱 点击画面 或 按 ↓ 空格 发射抓钩', GW / 2, GH / 2 + 42);

        // 开始按钮
        const bx = GW / 2 - 120, by = GH / 2 + 70, bw = 240, bh = 56;
        this._drawButton(ctx, bx, by, bw, bh, '🎮  开 始 游 戏', '#ffd700', true);
        this._buttons.push({ id: 'start', x: bx, y: by, w: bw, h: bh });
    }

    // ==================== 游戏画面 ====================

    _renderPlaying(ctx) {
        // 物品（全部绘制，被抓的跟随抓钩）
        for (const item of this.items) item.draw(ctx);
        // 绳索
        this.rope.draw(ctx);
        // HUD
        this._renderHUD(ctx);
    }

    _renderHUD(ctx) {
        const lv = LEVELS[this.levelIdx];
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        this._roundRect(ctx, 14, 10, 230, 140, 10);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 17px "Microsoft YaHei"';
        ctx.fillText('💰 分数: ' + this.score + ' / ' + this.goal, 28, 42);
        ctx.fillText('⏱ 时间: ' + this.timeLeft + 's', 28, 72);
        ctx.fillText('🏆 关卡: ' + (this.levelIdx + 1) + ' / ' + TOTAL_LEVELS, 28, 102);
        ctx.fillStyle = '#ccc';
        ctx.font = '14px "Microsoft YaHei"';
        ctx.fillText(lv.name, 28, 132);

        // 道具状态
        let sy = 14;
        if (this.pendingDynamite > 0) {
            ctx.fillStyle = '#ff8800';
            ctx.font = 'bold 15px "Microsoft YaHei"';
            ctx.textAlign = 'right';
            ctx.fillText('💣 炸药×' + this.pendingDynamite, GW - 20, 40);
            sy += 26;
        }
        if (this.rope.speedMul > 1.0) {
            ctx.fillStyle = '#00ccff';
            ctx.font = 'bold 15px "Microsoft YaHei"';
            ctx.textAlign = 'right';
            ctx.fillText('⚡ 力量UP', GW - 20, 40 + sy);
        }
    }

    // ==================== 商店画面 ====================

    _renderShop(ctx) {
        // 遮罩
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, GW, GH);

        const lv = LEVELS[this.levelIdx];

        // 标题栏
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 36px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.fillText('🎉 第 ' + (this.levelIdx + 1) + ' 关 通过！', GW / 2, 55);

        ctx.fillStyle = '#e0d5c1';
        ctx.font = '18px "Microsoft YaHei"';
        ctx.fillText('进入道具商店 — 下一关: ' + lv.name, GW / 2, 88);

        // 金币
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 22px "Microsoft YaHei"';
        ctx.fillText('🪙 剩余金币: ' + this.money, GW / 2, 125);

        // 道具卡片
        const cardW = 190, cardH = 210, gap = 22;
        const totalW = SHOP_ITEMS.length * cardW + (SHOP_ITEMS.length - 1) * gap;
        let startX = (GW - totalW) / 2;
        const startY = 155;

        for (let i = 0; i < SHOP_ITEMS.length; i++) {
            const si = SHOP_ITEMS[i];
            const cx = startX + i * (cardW + gap);
            const cy = startY;

            const bought = this._isBought(si);

            // 卡片背景
            ctx.fillStyle = bought ? 'rgba(50,50,50,0.7)' : 'rgba(40,40,40,0.85)';
            ctx.strokeStyle = bought ? '#555' : (this.money >= si.price ? '#ffd700' : '#666');
            ctx.lineWidth = bought ? 1 : 2;
            this._roundRect(ctx, cx, cy, cardW, cardH, 12);
            ctx.fill();
            ctx.stroke();

            // 图标
            ctx.font = '40px serif';
            ctx.textAlign = 'center';
            ctx.fillText(si.icon, cx + cardW / 2, cy + 55);

            // 名称
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 17px "Microsoft YaHei"';
            ctx.fillText(si.name, cx + cardW / 2, cy + 85);

            // 描述
            ctx.fillStyle = '#aaa';
            ctx.font = '13px "Microsoft YaHei"';
            ctx.fillText(si.desc, cx + cardW / 2, cy + 115);

            // 价格/状态
            if (bought) {
                ctx.fillStyle = '#5f5';
                ctx.font = 'bold 16px "Microsoft YaHei"';
                ctx.fillText('✓ 已购买', cx + cardW / 2, cy + 155);
            } else {
                ctx.fillStyle = this.money >= si.price ? '#ffd700' : '#e44';
                ctx.font = 'bold 18px "Microsoft YaHei"';
                ctx.fillText('🪙 ' + si.price, cx + cardW / 2, cy + 155);

                // 购买按钮
                const bbx = cx + 30, bby = cy + 168, bbw = cardW - 60, bbh = 32;
                const canBuy = this.money >= si.price;
                ctx.fillStyle = canBuy ? '#4a8f3f' : '#555';
                this._roundRect(ctx, bbx, bby, bbw, bbh, 6);
                ctx.fill();
                ctx.fillStyle = canBuy ? '#fff' : '#888';
                ctx.font = '14px "Microsoft YaHei"';
                ctx.fillText(canBuy ? '购买' : '金币不足', cx + cardW / 2, bby + 23);

                if (canBuy) {
                    this._buttons.push({ type: 'shopItem', item: si, x: bbx, y: bby, w: bbw, h: bbh });
                }
            }

            // 卡片整体也可点击
            if (!bought && this.money >= si.price) {
                this._buttons.push({ type: 'shopItem', item: si, x: cx, y: cy, w: cardW, h: cardH });
            }
        }

        // 继续按钮
        const nbx = GW / 2 - 130, nby = startY + cardH + 35, nbw = 260, nbh = 52;
        this._drawButton(ctx, nbx, nby, nbw, nbh,
            '▶  进入第 ' + (this.levelIdx + 2) + ' 关', '#4ecdc4', true);
        this._buttons.push({ id: 'nextLevel', x: nbx, y: nby, w: nbw, h: nbh });
    }

    _isBought(si) {
        switch (si.effect) {
            case 'dynamite': return this._boughtDynamite;
            case 'strength': return this._boughtStrength;
            case 'hourglass': return this.levelTimeBonus >= 10;
            case 'charm': return this._boughtCharm;
        }
        return false;
    }

    // ==================== 游戏结束画面 ====================

    _renderGameOver(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, GW, GH);

        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 48px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.fillText('⏰ 时 间 到！', GW / 2, GH / 2 - 55);

        ctx.fillStyle = '#e0d5c1';
        ctx.font = '20px "Microsoft YaHei"';
        ctx.fillText('到达关卡: 第 ' + (this.levelIdx + 1) + ' 关  |  得分: ' + this.score, GW / 2, GH / 2);

        const lv = LEVELS[this.levelIdx];
        ctx.fillText('目标: ' + lv.goal + '分  |  时间: ' + lv.time + 's', GW / 2, GH / 2 + 35);

        // 两个按钮
        const bx1 = GW / 2 - 270, by = GH / 2 + 75, bw = 250, bh = 52;
        const bx2 = GW / 2 + 20;

        this._drawButton(ctx, bx1, by, bw, bh, '🏠  返回首页', '#c8943e', false);
        this._buttons.push({ id: 'home', x: bx1, y: by, w: bw, h: bh });

        this._drawButton(ctx, bx2, by, bw, bh, '🔄  再来一局', '#4a8f3f', false);
        this._buttons.push({ id: 'restart', x: bx2, y: by, w: bw, h: bh });
    }

    // ==================== 通关画面 ====================

    _renderVictory(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, GW, GH);

        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 52px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255,215,0,0.8)';
        ctx.shadowBlur = 30;
        ctx.fillText('🏆 恭喜通关！🏆', GW / 2, GH / 2 - 60);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#e0d5c1';
        ctx.font = '22px "Microsoft YaHei"';
        ctx.fillText('你成功完成了全部 ' + TOTAL_LEVELS + ' 关挑战！', GW / 2, GH / 2 - 5);

        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 28px "Microsoft YaHei"';
        ctx.fillText('最终金币: 🪙 ' + this.money, GW / 2, GH / 2 + 45);

        // 按钮
        const bx = GW / 2 - 130, by = GH / 2 + 85, bw = 260, bh = 54;
        this._drawButton(ctx, bx, by, bw, bh, '🏠  返回首页', '#ffd700', true);
        this._buttons.push({ id: 'home', x: bx, y: by, w: bw, h: bh });
    }

    // ==================== 通用UI组件 ====================

    _drawButton(ctx, x, y, w, h, text, color, glow) {
        if (glow) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 15;
        }
        ctx.fillStyle = color;
        this._roundRect(ctx, x, y, w, h, 12);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        this._roundRect(ctx, x, y, w, h, 12);
        ctx.stroke();

        ctx.fillStyle = '#000';
        ctx.font = 'bold 20px "Microsoft YaHei"';
        ctx.textAlign = 'center';
        ctx.fillText(text, x + w / 2, y + h / 2 + 7);
    }

    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r);
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h);
        ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.lineTo(x, y + r);
        ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
    }
}

// ==================== 启动 ====================

document.addEventListener('DOMContentLoaded', () => {
    try {
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) {
            console.error('找不到 gameCanvas 元素！');
            return;
        }
        canvas.width = GW;
        canvas.height = GH;
        const game = new GoldMinerGame(canvas);
        game.start().catch(err => {
            console.error('游戏启动失败:', err);
        });
    } catch (err) {
        console.error('初始化失败:', err);
    }
});
