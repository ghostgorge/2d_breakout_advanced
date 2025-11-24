/**
 * 2D Breakout Advanced
 * Premium aesthetics, 2D paddle movement, bombs, power-ups.
 */

// --- Constants & Config ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
const BALL_RADIUS = 8;
const BRICK_ROWS = 6;
const BRICK_COLS = 10;
const BRICK_PADDING = 10;
const BRICK_OFFSET_TOP = 60;
const BRICK_OFFSET_LEFT = 35;
const BRICK_WIDTH = (CANVAS_WIDTH - (BRICK_OFFSET_LEFT * 2) - (BRICK_PADDING * (BRICK_COLS - 1))) / BRICK_COLS;
const BRICK_HEIGHT = 25;

const COLORS = {
    paddle: '#00f3ff',
    ball: '#ffffff',
    brick: ['#ff00ff', '#00ff00', '#ffff00', '#ff0000', '#00f3ff'],
    bomb: '#ff3333',
    powerup: {
        health: '#00ff00',
        multiball: '#ffff00',
        size: '#00f3ff',
        power: '#ff00ff',
        slow: '#ffffff',
        wide: '#ffa500'
    }
};

// --- Classes ---

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = CANVAS_WIDTH;
        this.height = CANVAS_HEIGHT;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.state = 'MENU'; // MENU, PLAYING, PAUSED, GAMEOVER, VICTORY
        this.difficulty = 3;
        this.score = 0;
        this.lives = 3;
        this.level = 1;

        this.paddle = new Paddle(this);
        this.balls = [new Ball(this)];
        this.bricks = [];
        this.bombs = [];
        this.powerups = [];
        this.particles = [];

        this.initInput();
        this.initUI();

        this.lastTime = 0;
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    initInput() {
        this.keys = {
            ArrowUp: false,
            ArrowDown: false,
            ArrowLeft: false,
            ArrowRight: false,
            Space: false
        };

        window.addEventListener('keydown', (e) => {
            if (this.keys.hasOwnProperty(e.code)) {
                this.keys[e.code] = true;
                if (e.code === 'Space') this.togglePause();
            }
        });

        window.addEventListener('keyup', (e) => {
            if (this.keys.hasOwnProperty(e.code)) {
                this.keys[e.code] = false;
            }
        });
    }

    initUI() {
        this.ui = {
            startScreen: document.getElementById('start-screen'),
            gameOverScreen: document.getElementById('game-over-screen'),
            pauseScreen: document.getElementById('pause-screen'),
            score: document.getElementById('score'),
            lives: document.getElementById('lives'),
            level: document.getElementById('level'),
            finalScore: document.getElementById('final-score'),
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn'),
            diffBtns: document.querySelectorAll('.diff-btn')
        };

        this.ui.startBtn.addEventListener('click', () => this.start());
        this.ui.restartBtn.addEventListener('click', () => this.resetAndStart());

        this.ui.diffBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.ui.diffBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.difficulty = parseInt(btn.dataset.level);
            });
        });
    }

    start() {
        this.state = 'PLAYING';
        this.ui.startScreen.classList.remove('active');
        this.ui.gameOverScreen.classList.remove('active');
        this.initLevel();
    }

    resetAndStart() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.updateHUD();
        this.start();
    }

    initLevel() {
        this.paddle.reset();
        this.balls = [new Ball(this)];
        this.bombs = [];
        this.powerups = [];
        this.createBricks();
    }

    createBricks() {
        this.bricks = [];
        // Simple grid for now, can be enhanced with patterns
        for (let r = 0; r < BRICK_ROWS; r++) {
            for (let c = 0; c < BRICK_COLS; c++) {
                // Skip some bricks for patterns based on level/difficulty?
                // For now, full grid
                let x = BRICK_OFFSET_LEFT + c * (BRICK_WIDTH + BRICK_PADDING);
                let y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_PADDING);
                this.bricks.push(new Brick(this, x, y, COLORS.brick[r % COLORS.brick.length]));
            }
        }
    }

    togglePause() {
        if (this.state === 'PLAYING') {
            this.state = 'PAUSED';
            this.ui.pauseScreen.classList.add('active');
        } else if (this.state === 'PAUSED') {
            this.state = 'PLAYING';
            this.ui.pauseScreen.classList.remove('active');
        }
    }

    update(dt) {
        if (this.state !== 'PLAYING') return;

        this.paddle.update(dt);

        this.balls.forEach(ball => ball.update(dt));
        this.balls = this.balls.filter(ball => !ball.markedForDeletion);

        if (this.balls.length === 0) {
            this.lives--;
            this.updateHUD();
            if (this.lives <= 0) {
                this.gameOver();
            } else {
                this.balls.push(new Ball(this));
                this.paddle.reset();
            }
        }

        // Bomb spawning logic
        if (Math.random() < 0.001 * this.difficulty) { // Adjust spawn rate
            this.bombs.push(new Bomb(this));
        }

        this.bombs.forEach(bomb => bomb.update(dt));
        this.bombs = this.bombs.filter(bomb => !bomb.markedForDeletion);

        this.powerups.forEach(p => p.update(dt));
        this.powerups = this.powerups.filter(p => !p.markedForDeletion);

        this.particles.forEach(p => p.update(dt));
        this.particles = this.particles.filter(p => !p.markedForDeletion);

        // Check level clear
        if (this.bricks.length > 0 && this.bricks.every(b => b.destroyed)) {
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.updateHUD();
        this.initLevel(); // Regenerate bricks, maybe speed up
        // Increase difficulty slightly?
    }

    gameOver() {
        this.state = 'GAMEOVER';
        this.ui.finalScore.textContent = this.score;
        this.ui.gameOverScreen.classList.add('active');
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(5, 5, 5, 0.4)'; // Trail effect
        this.ctx.fillRect(0, 0, this.width, this.height);

        if (this.state === 'MENU') return; // Menu overlay handles it

        this.paddle.draw(this.ctx);
        this.balls.forEach(ball => ball.draw(this.ctx));
        this.bricks.forEach(brick => brick.draw(this.ctx));
        this.bombs.forEach(bomb => bomb.draw(this.ctx));
        this.powerups.forEach(p => p.draw(this.ctx));
        this.particles.forEach(p => p.draw(this.ctx));
    }

    loop(timestamp) {
        let dt = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame(this.loop);
    }

    updateHUD() {
        this.ui.score.textContent = this.score;
        this.ui.lives.textContent = this.lives;
        this.ui.level.textContent = this.level;
    }
}

class Paddle {
    constructor(game) {
        this.game = game;
        this.width = PADDLE_WIDTH;
        this.height = PADDLE_HEIGHT;
        this.reset();
        this.speed = 8; // Base speed
    }

    reset() {
        this.x = this.game.width / 2 - this.width / 2;
        this.y = this.game.height - 50;
    }

    update(dt) {
        // 2D Movement
        if (this.game.keys.ArrowLeft) this.x -= this.speed;
        if (this.game.keys.ArrowRight) this.x += this.speed;
        if (this.game.keys.ArrowUp) this.y -= this.speed;
        if (this.game.keys.ArrowDown) this.y += this.speed;

        // Boundaries
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > this.game.width) this.x = this.game.width - this.width;

        // Vertical boundaries (Bottom 30% area)
        const minY = this.game.height * 0.7;
        if (this.y < minY) this.y = minY;
        if (this.y + this.height > this.game.height) this.y = this.game.height - this.height;
    }

    draw(ctx) {
        ctx.fillStyle = COLORS.paddle;
        ctx.shadowBlur = 15;
        ctx.shadowColor = COLORS.paddle;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }
}

class Ball {
    constructor(game) {
        this.game = game;
        this.radius = BALL_RADIUS;
        this.reset();
    }

    reset() {
        this.x = this.game.paddle.x + this.game.paddle.width / 2;
        this.y = this.game.paddle.y - 20;
        let speed = 3 + this.game.difficulty * 0.8; // Slower base speed (was 4 + diff)
        this.dx = speed * (Math.random() > 0.5 ? 1 : -1);
        this.dy = -speed;
        this.markedForDeletion = false;
        this.penetrate = false; // Power ball ability
        this.penetrateCount = 0; // How many bricks it can break in one go
    }

    update(dt) {
        this.x += this.dx;
        this.y += this.dy;

        // Wall collisions
        if (this.x - this.radius < 0 || this.x + this.radius > this.game.width) {
            this.dx = -this.dx;
        }
        if (this.y - this.radius < 0) {
            this.dy = -this.dy;
        }
        if (this.y - this.radius > this.game.height) {
            this.markedForDeletion = true;
        }

        // Paddle collision
        if (this.checkCollision(this.game.paddle)) {
            // Resolve overlap to prevent sticking
            let paddleCenterY = this.game.paddle.y + this.game.paddle.height / 2;
            let ballCenterY = this.y;

            // If hitting from top
            if (ballCenterY < paddleCenterY) {
                this.y = this.game.paddle.y - this.radius;
                this.dy = -Math.abs(this.dy); // Ensure it goes up
            } else {
                // Hitting from bottom (rare but possible if paddle moves fast)
                this.y = this.game.paddle.y + this.game.paddle.height + this.radius;
                this.dy = Math.abs(this.dy);
            }

            // Calculate angle based on where it hit the paddle
            let hitPoint = this.x - (this.game.paddle.x + this.game.paddle.width / 2);
            // Normalize
            hitPoint = hitPoint / (this.game.paddle.width / 2);

            // Angle
            let angle = hitPoint * (Math.PI / 3); // Max 60 degrees

            let speed = Math.sqrt(this.dx * this.dx + this.dy * this.dy);
            // Increase speed slightly on paddle hit for excitement
            speed = Math.min(speed * 1.02, 12);

            this.dx = speed * Math.sin(angle);
            // dy is already set direction-wise, just apply magnitude
            if (this.dy < 0) this.dy = -speed * Math.cos(angle);
            else this.dy = speed * Math.cos(angle);
        }

        // Brick collision
        this.game.bricks.forEach(brick => {
            if (!brick.destroyed && this.checkCollision(brick)) {
                brick.hit();

                if (this.penetrate && this.penetrateCount > 0) {
                    this.penetrateCount--;
                    // Don't reflect if penetrating
                } else {
                    this.dy = -this.dy; // Simple reflection
                    this.penetrateCount = 0; // Reset if we bounced
                }
            }
        });
    }

    checkCollision(rect) {
        // Circle-Rectangle collision
        let distX = Math.abs(this.x - rect.x - rect.width / 2);
        let distY = Math.abs(this.y - rect.y - rect.height / 2);

        if (distX > (rect.width / 2 + this.radius)) return false;
        if (distY > (rect.height / 2 + this.radius)) return false;

        if (distX <= (rect.width / 2)) return true;
        if (distY <= (rect.height / 2)) return true;

        let dx = distX - rect.width / 2;
        let dy = distY - rect.height / 2;
        return (dx * dx + dy * dy <= (this.radius * this.radius));
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.ball;
        ctx.shadowBlur = 10;
        ctx.shadowColor = COLORS.ball;
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
    }
}

class Brick {
    constructor(game, x, y, color) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.width = BRICK_WIDTH;
        this.height = BRICK_HEIGHT;
        this.color = color;
        this.destroyed = false;
    }

    hit() {
        this.destroyed = true;
        this.game.score += 10;
        this.game.updateHUD();

        // Spawn particles
        for (let i = 0; i < 10; i++) {
            this.game.particles.push(new Particle(this.game, this.x + this.width / 2, this.y + this.height / 2, this.color));
        }

        // Spawn powerup chance
        if (Math.random() < 0.1) { // 10% chance
            this.game.powerups.push(new PowerUp(this.game, this.x + this.width / 2, this.y + this.height / 2));
        }
    }

    draw(ctx) {
        if (this.destroyed) return;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 5;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;

        // Inner bevel effect
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
}

class Bomb {
    constructor(game) {
        this.game = game;
        this.x = Math.random() * (this.game.width - 20);
        this.y = -20;
        this.width = 20;
        this.height = 20;
        this.speed = 2 + this.game.difficulty * 0.5;
        this.markedForDeletion = false;
    }

    update(dt) {
        this.y += this.speed;
        if (this.y > this.game.height) {
            this.markedForDeletion = true;
        }

        // Collision with paddle
        if (this.checkCollision(this.game.paddle)) {
            this.game.lives--;
            this.game.updateHUD();
            this.markedForDeletion = true;
            // Visual effect?
            if (this.game.lives <= 0) this.game.gameOver();
        }
    }

    checkCollision(rect) {
        return (this.x < rect.x + rect.width &&
            this.x + this.width > rect.x &&
            this.y < rect.y + rect.height &&
            this.y + this.height > rect.y);
    }

    draw(ctx) {
        ctx.fillStyle = COLORS.bomb;
        ctx.shadowBlur = 10;
        ctx.shadowColor = COLORS.bomb;

        // Draw bomb shape (circle with fuse?)
        ctx.beginPath();
        ctx.arc(this.x + 10, this.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.fillText('!', this.x + 8, this.y + 14);

        ctx.shadowBlur = 0;
    }
}

class PowerUp {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.speed = 2;
        this.markedForDeletion = false;

        const types = ['health', 'multiball', 'size', 'power', 'slow', 'wide'];
        this.type = types[Math.floor(Math.random() * types.length)];
        this.color = COLORS.powerup[this.type];
    }

    update(dt) {
        this.y += this.speed;
        if (this.y > this.game.height) {
            this.markedForDeletion = true;
        }

        if (this.checkCollision(this.game.paddle)) {
            this.activate();
            this.markedForDeletion = true;
        }
    }

    activate() {
        switch (this.type) {
            case 'health':
                this.game.lives++;
                break;
            case 'multiball':
                // Add a new ball
                this.game.balls.push(new Ball(this.game));
                break;
            case 'size':
                // Increase paddle size temporarily? Or ball size?
                // Let's do ball size for all balls
                this.game.balls.forEach(b => b.radius *= 1.5);
                setTimeout(() => this.game.balls.forEach(b => b.radius /= 1.5), 5000);
                break;
            case 'power':
                // Power ball: penetrate next 2 bricks
                this.game.balls.forEach(b => {
                    b.penetrate = true;
                    b.penetrateCount = 2; // Can break 2 bricks without bouncing
                    b.radius = 12; // Visual cue
                    setTimeout(() => {
                        b.penetrate = false;
                        b.radius = BALL_RADIUS;
                    }, 10000);
                });
                break;
            case 'slow':
                this.game.balls.forEach(b => {
                    // Reduce speed by 30%, but keep minimum
                    let currentSpeed = Math.sqrt(b.dx * b.dx + b.dy * b.dy);
                    let newSpeed = Math.max(currentSpeed * 0.7, 3);
                    let angle = Math.atan2(b.dy, b.dx);
                    b.dx = newSpeed * Math.cos(angle);
                    b.dy = newSpeed * Math.sin(angle);
                });
                break;
            case 'wide':
                this.game.paddle.width = PADDLE_WIDTH * 1.5;
                setTimeout(() => this.game.paddle.width = PADDLE_WIDTH, 10000);
                break;
        }
        this.game.updateHUD();
    }

    checkCollision(rect) {
        return (this.x < rect.x + rect.width &&
            this.x + this.width > rect.x &&
            this.y < rect.y + rect.height &&
            this.y + this.height > rect.y);
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#000';
        ctx.font = '10px Arial';
        ctx.fillText(this.type[0].toUpperCase(), this.x + 6, this.y + 14);
    }
}

class Particle {
    constructor(game, x, y, color) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 6 - 3;
        this.speedY = Math.random() * 6 - 3;
        this.life = 1.0;
        this.markedForDeletion = false;
    }

    update(dt) {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= 0.02;
        if (this.life <= 0) this.markedForDeletion = true;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.globalAlpha = 1.0;
    }
}

// Start Game
window.onload = () => {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);
};
