// script.js - Полная исправленная версия

// ========== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ==========
let canvas, ctx;
let currentTab = 'static';
let animationId = null;
let lastTime = 0;
let frameCount = 0;
let fps = 60;

// Переменные для анимации шариков
let balls = [];
let collisionsEnabled = false;
let gravity = 0;
let ballSpeed = 5;
let ballSize = 5;

// Переменные для рисования
let isDrawing = false;
let isErasing = false;
let lastX = 0, lastY = 0;
let drawingHistory = [];
let currentDrawing = [];

// Переменные для игры
let gameState = 'menu'; // 'menu', 'playing', 'paused', 'gameover'
let player = { x: 400, y: 300, radius: 20, speed: 5 };
let targets = [];
let enemies = [];
let score = 0;
let gameTime = 30;
let gameTimer = null;
let difficulty = 'medium';

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

// Получение координат мыши с учетом масштабирования Canvas
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
    };
}

// Создание SVG изображения дерева
function createTreeSVG() {
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150">
        <path fill="#228B22" d="M50 10 L20 60 L80 60 Z"/>
        <path fill="#1B5E20" d="M50 30 L15 80 L85 80 Z"/>
        <path fill="#145214" d="M50 50 L10 100 L90 100 Z"/>
        <rect x="45" y="100" width="10" height="50" fill="#5D4037"/>
    </svg>`;
    
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
}

// Создание SVG изображения листа
function createLeafSVG() {
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50">
        <ellipse cx="25" cy="25" rx="20" ry="10" fill="#7CFC00" transform="rotate(45 25 25)"/>
        <ellipse cx="25" cy="25" rx="15" ry="7" fill="#32CD32" transform="rotate(45 25 25)"/>
    </svg>`;
    
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
}

// ФПС счетчик
function updateFPSCounter(currentTime) {
    frameCount++;
    
    if (currentTime >= lastTime + 1000) {
        fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        document.getElementById('fpsCounter').textContent = `FPS: ${fps}`;
        frameCount = 0;
        lastTime = currentTime;
    }
}

// Проверка производительности
function updatePerformanceWarning(ballCount) {
    const warningElement = document.getElementById('performanceWarning');
    if (ballCount > 100 && fps < 30) {
        warningElement.textContent = '⚠️ Много шариков! Производительность падает.';
    } else if (ballCount > 150) {
        warningElement.textContent = '⚠️ Очень много шариков! Будьте осторожны.';
    } else {
        warningElement.textContent = '';
    }
}

// ========== СТАТИЧЕСКАЯ СЦЕНА ==========

function drawStaticScene() {
    // Очищаем холст
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Получаем настройки из контролов
    const shadowColor = document.getElementById('shadowColor').value;
    const shadowBlur = parseInt(document.getElementById('shadowBlur').value);
    const houseColor = document.getElementById('houseColor').value;
    
    // 1. НЕБО (градиент)
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.7);
    skyGradient.addColorStop(0, '#87CEEB');
    skyGradient.addColorStop(0.7, '#B3E5FC');
    skyGradient.addColorStop(1, '#E1F5FE');
    
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.7);
    
    // 2. СОЛНЦЕ (радиальный градиент)
    ctx.save();
    const sunGradient = ctx.createRadialGradient(700, 100, 10, 700, 100, 60);
    sunGradient.addColorStop(0, '#FFFF00');
    sunGradient.addColorStop(0.7, '#FFA500');
    sunGradient.addColorStop(1, '#FF4500');
    
    ctx.fillStyle = sunGradient;
    ctx.beginPath();
    ctx.arc(700, 100, 60, 0, Math.PI * 2);
    ctx.fill();
    
    // Лучи солнца
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        const x1 = 700 + Math.cos(angle) * 70;
        const y1 = 100 + Math.sin(angle) * 70;
        const x2 = 700 + Math.cos(angle) * 90;
        const y2 = 100 + Math.sin(angle) * 90;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
    ctx.restore();
    
    // 3. ОБЛАКА
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    drawCloud(100, 80, 60);
    drawCloud(300, 60, 40);
    drawCloud(500, 120, 50);
    
    function drawCloud(x, y, size) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        ctx.arc(x + size * 0.4, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
        ctx.arc(x + size * 0.8, y, size * 0.6, 0, Math.PI * 2);
        ctx.arc(x + size * 0.4, y + size * 0.2, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 4. ЗЕМЛЯ
    const groundGradient = ctx.createLinearGradient(0, canvas.height * 0.7, 0, canvas.height);
    groundGradient.addColorStop(0, '#8BC34A');
    groundGradient.addColorStop(1, '#689F38');
    
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, canvas.height * 0.7, canvas.width, canvas.height * 0.3);
    
    // 5. ДОРОЖКА (кривая Безье)
    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 5;
    
    ctx.beginPath();
    ctx.moveTo(440, canvas.height * 0.7);
    ctx.bezierCurveTo(500, canvas.height * 0.8, 600, canvas.height * 0.85, 700, canvas.height * 0.9);
    ctx.lineWidth = 40;
    ctx.strokeStyle = '#795548';
    ctx.stroke();
    
    // Разделительная линия на дорожке
    ctx.beginPath();
    ctx.moveTo(440, canvas.height * 0.7);
    ctx.bezierCurveTo(500, canvas.height * 0.8, 600, canvas.height * 0.85, 700, canvas.height * 0.9);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFD700';
    ctx.setLineDash([10, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    
    // 6. ДОМИК
    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 5;
    
    // Корпус дома
    ctx.fillStyle = houseColor;
    ctx.fillRect(300, 300, 200, 150);
    
    // Контур дома
    ctx.strokeStyle = '#795548';
    ctx.lineWidth = 3;
    ctx.strokeRect(300, 300, 200, 150);
    
    // Крыша
    ctx.beginPath();
    ctx.moveTo(280, 300);
    ctx.lineTo(400, 220);
    ctx.lineTo(520, 300);
    ctx.closePath();
    ctx.fillStyle = '#8B0000';
    ctx.fill();
    ctx.stroke();
    
    // Окно
    ctx.fillStyle = '#E1F5FE';
    ctx.fillRect(340, 340, 50, 50);
    ctx.strokeStyle = '#01579B';
    ctx.lineWidth = 2;
    ctx.strokeRect(340, 340, 50, 50);
    
    // Рама окна
    ctx.beginPath();
    ctx.moveTo(365, 340);
    ctx.lineTo(365, 390);
    ctx.moveTo(340, 365);
    ctx.lineTo(390, 365);
    ctx.stroke();
    
    // Дверь
    ctx.fillStyle = '#5D4037';
    ctx.fillRect(420, 380, 40, 70);
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 2;
    ctx.strokeRect(420, 380, 40, 70);
    
    // Ручка двери
    ctx.beginPath();
    ctx.arc(435, 415, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700';
    ctx.fill();
    ctx.strokeStyle = '#FF6F00';
    ctx.stroke();
    ctx.restore();
    
    // 7. ДЕРЕВЬЯ (загружаем SVG)
    const treeImg = new Image();
    treeImg.onload = function() {
        ctx.save();
        // Несколько деревьев разного размера
        ctx.drawImage(treeImg, 100, 350, 80, 120);
        ctx.drawImage(treeImg, 600, 400, 80, 100);
        ctx.drawImage(treeImg, 150, 400, 60, 90);
        ctx.drawImage(treeImg, 650, 350, 90, 130);
        ctx.drawImage(treeImg, 50, 380, 70, 110);
        ctx.restore();
        
        // Подписи
        ctx.fillStyle = '#1565C0';
        ctx.font = 'bold 28px "Arial", sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 5;
        ctx.fillText('Мой домик в деревне', canvas.width / 2, 50);
        
        ctx.font = '18px "Arial", sans-serif';
        ctx.fillStyle = '#424242';
        ctx.fillText('Лабораторная работа по Canvas API', canvas.width / 2, 80);
        ctx.shadowBlur = 0;
    };
    treeImg.src = createTreeSVG();
    
    // 8. ЛИСТЬЯ (спрайт через паттерн)
    const leafImg = new Image();
    leafImg.onload = function() {
        const leafPattern = ctx.createPattern(leafImg, 'repeat');
        ctx.save();
        ctx.fillStyle = leafPattern;
        
        // Рисуем падающие листья
        for(let i = 0; i < 25; i++) {
            const x = Math.random() * canvas.width;
            const y = Math.random() * (canvas.height * 0.7);
            const size = 8 + Math.random() * 15;
            const rotation = Math.random() * Math.PI * 2;
            
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rotation);
            ctx.globalAlpha = 0.3 + Math.random() * 0.7;
            ctx.fillRect(-size/2, -size/2, size, size);
            ctx.restore();
        }
        ctx.restore();
    };
    leafImg.src = createLeafSVG();
}

// ========== АНИМАЦИЯ ШАРИКОВ ==========

function initBalls() {
    const ballCount = parseInt(document.getElementById('ballCountSlider').value);
    balls = [];
    
    for (let i = 0; i < ballCount; i++) {
        balls.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius: 5 + Math.random() * (ballSize * 5),
            dx: (Math.random() - 0.5) * ballSpeed * 2,
            dy: (Math.random() - 0.5) * ballSpeed * 2,
            color: `hsl(${Math.random() * 360}, 80%, 60%)`,
            originalColor: `hsl(${Math.random() * 360}, 80%, 60%)`,
            mass: 0.5 + Math.random() * 1.5
        });
    }
    
    document.getElementById('ballCount').textContent = ballCount;
}

function drawBalls() {
    // Фон для анимации
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#0c2461');
    gradient.addColorStop(1, '#1e3799');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Рисуем сетку
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
    
    // Рисуем шарики
    balls.forEach(ball => {
        // Градиент для шарика
        const ballGradient = ctx.createRadialGradient(
            ball.x - ball.radius/3, ball.y - ball.radius/3, 1,
            ball.x, ball.y, ball.radius
        );
        ballGradient.addColorStop(0, '#FFFFFF');
        ballGradient.addColorStop(0.3, ball.color);
        ballGradient.addColorStop(1, '#000000');
        
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ballGradient;
        ctx.fill();
        
        // Обводка
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Блик
        ctx.beginPath();
        ctx.arc(ball.x - ball.radius/3, ball.y - ball.radius/3, ball.radius/4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fill();
    });
    
    // Информация на экране
    ctx.fillStyle = 'white';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Шариков: ${balls.length}`, 20, 30);
    ctx.fillText(`Коллизии: ${collisionsEnabled ? 'ВКЛ' : 'ВЫКЛ'}`, 20, 55);
    ctx.fillText(`FPS: ${fps}`, 20, 80);
    ctx.fillText('Двигайте мышью для притяжения шариков', 20, canvas.height - 20);
}

function updateBalls() {
    // Получаем текущие настройки
    ballSpeed = parseInt(document.getElementById('speedSlider').value);
    gravity = parseInt(document.getElementById('gravitySlider').value) / 10;
    ballSize = parseInt(document.getElementById('sizeSlider').value);
    
    const mousePos = { x: lastX, y: lastY };
    
    balls.forEach(ball => {
        // Применяем гравитацию
        ball.dy += gravity;
        
        // Притяжение к курсору мыши
        const dx = mousePos.x - ball.x;
        const dy = mousePos.y - ball.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0 && distance < 300) {
            const force = 0.2 * (1 - distance / 300);
            ball.dx += (dx / distance) * force;
            ball.dy += (dy / distance) * force;
        }
        
        // Обновляем позицию
        ball.x += ball.dx;
        ball.y += ball.dy;
        
        // Сопротивление воздуха
        ball.dx *= 0.995;
        ball.dy *= 0.995;
        
        // Отскок от границ
        if (ball.x - ball.radius < 0) {
            ball.x = ball.radius;
            ball.dx = Math.abs(ball.dx) * 0.9;
        } else if (ball.x + ball.radius > canvas.width) {
            ball.x = canvas.width - ball.radius;
            ball.dx = -Math.abs(ball.dx) * 0.9;
        }
        
        if (ball.y - ball.radius < 0) {
            ball.y = ball.radius;
            ball.dy = Math.abs(ball.dy) * 0.9;
        } else if (ball.y + ball.radius > canvas.height) {
            ball.y = canvas.height - ball.radius;
            ball.dy = -Math.abs(ball.dy) * 0.9;
        }
    });
    
    // Проверка коллизий (оптимизированная)
    if (collisionsEnabled) {
        checkBallCollisions();
    }
}

function checkBallCollisions() {
    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            const ball1 = balls[i];
            const ball2 = balls[j];
            
            const dx = ball2.x - ball1.x;
            const dy = ball2.y - ball1.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < ball1.radius + ball2.radius) {
                // Столкновение обнаружено
                ball1.color = '#FF0000';
                ball2.color = '#FF0000';
                
                // Угол столкновения
                const angle = Math.atan2(dy, dx);
                const sin = Math.sin(angle);
                const cos = Math.cos(angle);
                
                // Поворачиваем систему координат
                const pos1 = { x: 0, y: 0 };
                const pos2 = { x: dx * cos + dy * sin, y: dy * cos - dx * sin };
                
                const vel1 = { 
                    x: ball1.dx * cos + ball1.dy * sin, 
                    y: ball1.dy * cos - ball1.dx * sin 
                };
                const vel2 = { 
                    x: ball2.dx * cos + ball2.dy * sin, 
                    y: ball2.dy * cos - ball2.dx * sin 
                };
                
                // Одномерное столкновение
                const vxTotal = vel1.x - vel2.x;
                vel1.x = ((ball1.mass - ball2.mass) * vel1.x + 2 * ball2.mass * vel2.x) / (ball1.mass + ball2.mass);
                vel2.x = vxTotal + vel1.x;
                
                // Корректировка позиций
                const absV = Math.abs(vel1.x) + Math.abs(vel2.x);
                const overlap = (ball1.radius + ball2.radius - Math.abs(pos2.x - pos1.x));
                
                ball1.x -= (vel1.x / absV) * overlap * cos;
                ball1.y -= (vel1.x / absV) * overlap * sin;
                ball2.x += (vel2.x / absV) * overlap * cos;
                ball2.y += (vel2.x / absV) * overlap * sin;
                
                // Возвращаем скорости в исходную систему
                ball1.dx = vel1.x * cos - vel1.y * sin;
                ball1.dy = vel1.y * cos + vel1.x * sin;
                ball2.dx = vel2.x * cos - vel2.y * sin;
                ball2.dy = vel2.y * cos + vel2.x * sin;
                
                // Постепенно возвращаем цвет
                setTimeout(() => {
                    ball1.color = ball1.originalColor;
                    ball2.color = ball2.originalColor;
                }, 300);
            }
        }
    }
}

// ========== ВИРТУАЛЬНЫЙ МАРКЕР ==========

function initDrawing() {
    // Очищаем историю
    drawingHistory = [];
    currentDrawing = [];
    
    // Фон для рисования
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#1a1a1a');
    gradient.addColorStop(1, '#2d3436');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Инструкция
    ctx.fillStyle = 'white';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✏️ Виртуальный маркер', canvas.width / 2, 40);
    
    ctx.font = '16px Arial';
    ctx.fillText('ЛКМ - рисовать | ПКМ - ластик | Колесо мыши - очистить', canvas.width / 2, 70);
    
    // Сохраняем начальное состояние
    saveDrawingState();
}

function startDrawing(e) {
    if (currentTab !== 'drawing') return;
    
    isDrawing = true;
    const pos = getMousePos(e);
    lastX = pos.x;
    lastY = pos.y;
    
    // Определяем режим (рисование или ластик)
    isErasing = e.button === 2 || e.ctrlKey;
    
    // Начинаем новый путь
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    
    // Предотвращаем контекстное меню
    e.preventDefault();
}

function draw(e) {
    if (!isDrawing || currentTab !== 'drawing') return;
    
    const pos = getMousePos(e);
    const currentX = pos.x;
    const currentY = pos.y;
    
    // Настройки рисования
    const lineWidth = parseInt(document.getElementById('lineWidth').value);
    const opacity = parseInt(document.getElementById('lineOpacity').value) / 100;
    
    if (isErasing) {
        // Режим ластика
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = lineWidth * 2;
    } else {
        // Режим рисования
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = document.getElementById('drawColor').value;
        ctx.lineWidth = lineWidth;
        ctx.globalAlpha = opacity;
    }
    
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Рисуем линию
    ctx.lineTo(currentX, currentY);
    ctx.stroke();
    
    // Сохраняем точку для истории
    currentDrawing.push({
        x: currentX,
        y: currentY,
        color: isErasing ? 'eraser' : ctx.strokeStyle,
        width: ctx.lineWidth,
        opacity: ctx.globalAlpha
    });
    
    // Обновляем последнюю позицию
    lastX = currentX;
    lastY = currentY;
}

function stopDrawing() {
    if (!isDrawing) return;
    
    isDrawing = false;
    ctx.closePath();
    
    // Сохраняем рисунок в историю
    if (currentDrawing.length > 0) {
        drawingHistory.push([...currentDrawing]);
        currentDrawing = [];
    }
    
    // Восстанавливаем настройки
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
}

function saveDrawingState() {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    drawingHistory.push(imageData);
}

function restoreDrawingState() {
    if (drawingHistory.length > 0) {
        ctx.putImageData(drawingHistory[drawingHistory.length - 1], 0, 0);
    }
}

function saveDrawingToFile() {
    const link = document.createElement('a');
    link.download = 'рисунок.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// ========== ИГРА "СОБИРАТЕЛЬ ШАРИКОВ" ==========

function initGame() {
    // Сброс игры
    gameState = 'menu';
    score = 0;
    gameTime = 30;
    
    // Настройки из контролов
    player.speed = parseInt(document.getElementById('playerSpeed').value);
    difficulty = document.getElementById('gameDifficulty').value;
    
    // Настройки в зависимости от сложности
    let targetCount, enemyCount;
    switch(difficulty) {
        case 'easy':
            targetCount = 15;
            enemyCount = 3;
            gameTime = 40;
            break;
        case 'hard':
            targetCount = 25;
            enemyCount = 8;
            gameTime = 20;
            player.speed = Math.min(player.speed, 4);
            break;
        default: // medium
            targetCount = 20;
            enemyCount = 5;
            gameTime = 30;
    }
    
    // Инициализация игрока
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    
    // Создание целей
    targets = [];
    for (let i = 0; i < targetCount; i++) {
        targets.push(createTarget());
    }
    
    // Создание врагов
    enemies = [];
    for (let i = 0; i < enemyCount; i++) {
        enemies.push(createEnemy());
    }
    
    // Обновление интерфейса
    updateGameUI();
    drawGame();
}

function createTarget() {
    return {
        x: Math.random() * (canvas.width - 40) + 20,
        y: Math.random() * (canvas.height - 40) + 20,
        radius: 8 + Math.random() * 12,
        color: `hsl(${Math.random() * 360}, 100%, 60%)`,
        collected: false
    };
}

function createEnemy() {
    return {
        x: Math.random() * (canvas.width - 40) + 20,
        y: Math.random() * (canvas.height - 40) + 20,
        radius: 15 + Math.random() * 10,
        dx: (Math.random() - 0.5) * 3,
        dy: (Math.random() - 0.5) * 3,
        color: '#FF0000',
        type: Math.random() > 0.5 ? 'chaser' : 'roamer'
    };
}

function drawGame() {
    // Фон игры
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#0f0c29');
    gradient.addColorStop(0.5, '#302b63');
    gradient.addColorStop(1, '#24243e');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Звезды на фоне
    ctx.fillStyle = 'white';
    for (let i = 0; i < 100; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 2;
        
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Цели
    targets.forEach(target => {
        if (!target.collected) {
            // Свечение
            ctx.shadowColor = target.color;
            ctx.shadowBlur = 20;
            
            // Градиент
            const targetGradient = ctx.createRadialGradient(
                target.x, target.y, 0,
                target.x, target.y, target.radius
            );
            targetGradient.addColorStop(0, '#FFFFFF');
            targetGradient.addColorStop(0.7, target.color);
            targetGradient.addColorStop(1, 'rgba(0,0,0,0)');
            
            ctx.beginPath();
            ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
            ctx.fillStyle = targetGradient;
            ctx.fill();
            
            ctx.shadowBlur = 0;
            
            // Контур
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // Блик
            ctx.beginPath();
            ctx.arc(target.x - target.radius/3, target.y - target.radius/3, target.radius/4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fill();
        }
    });
    
    // Враги
    enemies.forEach(enemy => {
        // Свечение
        ctx.shadowColor = enemy.color;
        ctx.shadowBlur = 15;
        
        // Градиент
        const enemyGradient = ctx.createRadialGradient(
            enemy.x, enemy.y, 0,
            enemy.x, enemy.y, enemy.radius
        );
        enemyGradient.addColorStop(0, '#FFFFFF');
        enemyGradient.addColorStop(0.6, enemy.color);
        enemyGradient.addColorStop(1, '#8B0000');
        
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
        ctx.fillStyle = enemyGradient;
        ctx.fill();
        
        ctx.shadowBlur = 0;
        
        // Злые глаза
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(enemy.x - enemy.radius/3, enemy.y - enemy.radius/3, enemy.radius/4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(enemy.x + enemy.radius/3, enemy.y - enemy.radius/3, enemy.radius/4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(enemy.x - enemy.radius/3, enemy.y - enemy.radius/3, enemy.radius/8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(enemy.x + enemy.radius/3, enemy.y - enemy.radius/3, enemy.radius/8, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Игрок
    ctx.shadowColor = '#00FF00';
    ctx.shadowBlur = 25;
    
    const playerGradient = ctx.createRadialGradient(
        player.x, player.y, 0,
        player.x, player.y, player.radius
    );
    playerGradient.addColorStop(0, '#FFFFFF');
    playerGradient.addColorStop(0.6, '#00FF00');
    playerGradient.addColorStop(1, '#006400');
    
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = playerGradient;
    ctx.fill();
    
    ctx.shadowBlur = 0;
    
    // Глаза игрока
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(player.x - player.radius/3, player.y - player.radius/3, player.radius/4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(player.x + player.radius/3, player.y - player.radius/3, player.radius/4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(player.x - player.radius/3, player.y - player.radius/3, player.radius/8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(player.x + player.radius/3, player.y - player.radius/3, player.radius/8, 0, Math.PI * 2);
    ctx.fill();
    
    // Улыбка игрока
    ctx.beginPath();
    ctx.arc(player.x, player.y + player.radius/4, player.radius/3, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Интерфейс игры
    drawGameUI();
    
    // Экран меню или завершения
    if (gameState === 'menu') {
        drawMenuScreen();
    } else if (gameState === 'gameover') {
        drawGameOverScreen();
    }
}

function drawGameUI() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 200, 120);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('СОБИРАТЕЛЬ ШАРИКОВ', 20, 40);
    
    ctx.font = '16px Arial';
    ctx.fillText(`Счет: ${score}`, 20, 70);
    ctx.fillText(`Время: ${gameTime} сек`, 20, 95);
    ctx.fillText(`Цели: ${targets.filter(t => !t.collected).length}`, 20, 120);
}

function drawMenuScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#00FF00';
    ctx.font = 'bold 60px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('СОБИРАТЕЛЬ', canvas.width / 2, canvas.height / 2 - 60);
    ctx.fillText('ШАРИКОВ', canvas.width / 2, canvas.height / 2);
    
    ctx.font = '24px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText('Соберите все цветные шарики', canvas.width / 2, canvas.height / 2 + 60);
    ctx.fillText('Избегайте красных врагов!', canvas.width / 2, canvas.height / 2 + 100);
    ctx.fillText('Нажмите "Начать игру"', canvas.width / 2, canvas.height / 2 + 160);
    
    ctx.font = '18px Arial';
    ctx.fillText(`Сложность: ${getDifficultyText(difficulty)}`, canvas.width / 2, canvas.height / 2 + 200);
}

function drawGameOverScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = score >= getTargetGoal() ? '#00FF00' : '#FF0000';
    ctx.font = 'bold 60px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(score >= getTargetGoal() ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ!', canvas.width / 2, canvas.height / 2 - 60);
    
    ctx.font = '36px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText(`Ваш счет: ${score}/${getTargetGoal()}`, canvas.width / 2, canvas.height / 2);
    
    ctx.font = '24px Arial';
    ctx.fillText(`Время: ${30 - gameTime} секунд`, canvas.width / 2, canvas.height / 2 + 60);
    
    if (score >= getTargetGoal()) {
        ctx.fillStyle = '#FFD700';
        ctx.fillText('Отличная работа!', canvas.width / 2, canvas.height / 2 + 120);
    } else {
        ctx.fillStyle = '#FF6B6B';
        ctx.fillText('Попробуйте еще раз!', canvas.width / 2, canvas.height / 2 + 120);
    }
    
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText('Нажмите "Заново" для новой игры', canvas.width / 2, canvas.height / 2 + 180);
}

function updateGame() {
    if (gameState !== 'playing') return;
    
    // Обновляем врагов
    enemies.forEach(enemy => {
        // Движение в зависимости от типа
        if (enemy.type === 'chaser') {
            // Преследование игрока
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                enemy.dx = (dx / distance) * 1.5;
                enemy.dy = (dy / distance) * 1.5;
            }
        }
        
        // Обновление позиции
        enemy.x += enemy.dx;
        enemy.y += enemy.dy;
        
        // Отскок от границ
        if (enemy.x - enemy.radius < 0 || enemy.x + enemy.radius > canvas.width) {
            enemy.dx = -enemy.dx;
            enemy.x = Math.max(enemy.radius, Math.min(canvas.width - enemy.radius, enemy.x));
        }
        
        if (enemy.y - enemy.radius < 0 || enemy.y + enemy.radius > canvas.height) {
            enemy.dy = -enemy.dy;
            enemy.y = Math.max(enemy.radius, Math.min(canvas.height - enemy.radius, enemy.y));
        }
        
        // Проверка столкновения с игроком
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < player.radius + enemy.radius) {
            gameOver(false);
        }
    });
    
    // Проверка сбора целей
    targets.forEach(target => {
        if (!target.collected) {
            const dx = player.x - target.x;
            const dy = player.y - target.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < player.radius + target.radius) {
                target.collected = true;
                score++;
                updateGameUI();
                
                // Эффект сбора
                createCollectEffect(target.x, target.y, target.color);
                
                // Проверка победы
                if (score >= getTargetGoal()) {
                    gameOver(true);
                }
            }
        }
    });
    
    drawGame();
}

function createCollectEffect(x, y, color) {
    // Создание частиц для эффекта сбора
    for (let i = 0; i < 10; i++) {
        setTimeout(() => {
            ctx.save();
            ctx.globalAlpha = 0.7;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(
                x + (Math.random() - 0.5) * 50,
                y + (Math.random() - 0.5) * 50,
                3 + Math.random() * 5,
                0,
                Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
        }, i * 30);
    }
}

function getTargetGoal() {
    switch(difficulty) {
        case 'easy': return 15;
        case 'hard': return 25;
        default: return 20;
    }
}

function getDifficultyText(diff) {
    switch(diff) {
        case 'easy': return 'Легкая';
        case 'hard': return 'Сложная';
        default: return 'Средняя';
    }
}

function updateGameUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('time').textContent = gameTime;
    document.getElementById('targetsLeft').textContent = targets.filter(t => !t.collected).length;
    document.getElementById('enemiesCount').textContent = enemies.length;
}

function startGame() {
    if (gameState === 'playing') return;
    
    gameState = 'playing';
    score = 0;
    
    // Сброс целей
    targets.forEach(target => target.collected = false);
    
    // Обновление интерфейса
    document.getElementById('startGame').classList.add('hidden');
    document.getElementById('pauseGame').classList.remove('hidden');
    document.getElementById('restartGame').classList.remove('hidden');
    document.getElementById('gameMessage').textContent = 'Игра началась! Удачи!';
    
    // Запуск таймера
    clearInterval(gameTimer);
    gameTimer = setInterval(() => {
        gameTime--;
        document.getElementById('time').textContent = gameTime;
        
        if (gameTime <= 0) {
            gameOver(false);
        }
    }, 1000);
    
    // Запуск игрового цикла
    if (animationId) cancelAnimationFrame(animationId);
    gameLoop();
}

function gameOver(isWin) {
    gameState = 'gameover';
    clearInterval(gameTimer);
    
    document.getElementById('pauseGame').classList.add('hidden');
    document.getElementById('restartGame').classList.remove('hidden');
    
    if (isWin) {
        document.getElementById('gameMessage').textContent = '🎉 Поздравляем! Вы победили!';
    } else {
        document.getElementById('gameMessage').textContent = '💥 Игра окончена! Попробуйте еще раз.';
    }
}

function pauseGame() {
    if (gameState === 'playing') {
        gameState = 'paused';
        clearInterval(gameTimer);
        document.getElementById('pauseGame').textContent = '▶️ Продолжить';
        document.getElementById('gameMessage').textContent = 'Игра на паузе';
    } else if (gameState === 'paused') {
        gameState = 'playing';
        document.getElementById('pauseGame').textContent = '⏸️ Пауза';
        document.getElementById('gameMessage').textContent = '';
        
        // Перезапуск таймера
        gameTimer = setInterval(() => {
            gameTime--;
            document.getElementById('time').textContent = gameTime;
            
            if (gameTime <= 0) {
                gameOver(false);
            }
        }, 1000);
        
        gameLoop();
    }
}

// ========== УПРАВЛЕНИЕ ИГРОКОМ ==========

function handleGameInput(e) {
    if (gameState !== 'playing') return;
    
    switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            player.y = Math.max(player.radius, player.y - player.speed);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            player.y = Math.min(canvas.height - player.radius, player.y + player.speed);
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            player.x = Math.max(player.radius, player.x - player.speed);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            player.x = Math.min(canvas.width - player.radius, player.x + player.speed);
            break;
    }
}

function handleMouseMove(e) {
    if (gameState !== 'playing') return;
    
    const pos = getMousePos(e);
    const dx = pos.x - player.x;
    const dy = pos.y - player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > player.speed) {
        player.x += (dx / distance) * player.speed;
        player.y += (dy / distance) * player.speed;
    } else {
        player.x = pos.x;
        player.y = pos.y;
    }
    
    // Ограничение в пределах холста
    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
}

// ========== УПРАВЛЕНИЕ ВКЛАДКАМИ ==========

function switchTab(tabName) {
    // Остановка предыдущей анимации
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    
    // Остановка игрового таймера
    if (gameTimer) {
        clearInterval(gameTimer);
        gameTimer = null;
    }
    
    // Сброс состояния рисования
    isDrawing = false;
    
    // Обновление текущей вкладки
    currentTab = tabName;
    
    // Обновление активной кнопки
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Скрытие всех панелей управления
    document.querySelectorAll('.control-section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Показ нужной панели
    document.getElementById(`${tabName}Controls`).classList.remove('hidden');
    
    // Инициализация выбранной вкладки
    switch(tabName) {
        case 'static':
            drawStaticScene();
            break;
        case 'animation':
            initBalls();
            animate();
            break;
        case 'drawing':
            initDrawing();
            break;
        case 'game':
            initGame();
            break;
    }
    
    // Скрытие загрузки
    document.getElementById('canvasLoading').classList.add('hidden');
}

// ========== ГЛАВНЫЙ ЦИКЛ АНИМАЦИИ ==========

function animate(currentTime = 0) {
    if (currentTab !== 'animation') return;
    
    updateFPSCounter(currentTime);
    updateBalls();
    drawBalls();
    updatePerformanceWarning(balls.length);
    
    animationId = requestAnimationFrame(animate);
}

function gameLoop() {
    if (currentTab !== 'game' || gameState !== 'playing') return;
    
    updateGame();
    animationId = requestAnimationFrame(gameLoop);
}

// ========== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ ==========

function init() {
    // Получение элементов
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    if (!ctx) {
        alert('Ваш браузер не поддерживает Canvas!');
        return;
    }
    
    // Настройка размеров Canvas
    function resizeCanvas() {
        const container = canvas.parentElement;
        const containerWidth = container.clientWidth;
        const maxWidth = 800;
        
        canvas.width = Math.min(maxWidth, containerWidth);
        canvas.height = canvas.width * (600 / 800);
        
        // Перерисовка текущей вкладки
        switch(currentTab) {
            case 'static':
                drawStaticScene();
                break;
            case 'animation':
                drawBalls();
                break;
            case 'drawing':
                initDrawing();
                break;
            case 'game':
                drawGame();
                break;
        }
    }
    
    // Обработчики ресайза
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    
    // Обработчики вкладок
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });
    
    // === ОБРАБОТЧИКИ СТАТИЧЕСКОЙ СЦЕНЫ ===
    document.getElementById('redrawScene').addEventListener('click', drawStaticScene);
    document.getElementById('shadowColor').addEventListener('input', drawStaticScene);
    document.getElementById('shadowBlur').addEventListener('input', function() {
        document.getElementById('blurValue').textContent = this.value;
        drawStaticScene();
    });
    document.getElementById('houseColor').addEventListener('input', drawStaticScene);
    
    // === ОБРАБОТЧИКИ АНИМАЦИИ ===
    document.getElementById('ballCountSlider').addEventListener('input', function() {
        document.getElementById('ballCount').textContent = this.value;
        if (currentTab === 'animation') {
            initBalls();
        }
    });
    
    document.getElementById('speedSlider').addEventListener('input', function() {
        document.getElementById('speedValue').textContent = this.value;
    });
    
    document.getElementById('gravitySlider').addEventListener('input', function() {
        const value = parseInt(this.value) / 10;
        document.getElementById('gravityValue').textContent = value.toFixed(1);
    });
    
    document.getElementById('sizeSlider').addEventListener('input', function() {
        document.getElementById('sizeValue').textContent = this.value;
        if (currentTab === 'animation') {
            initBalls();
        }
    });
    
    document.getElementById('resetBalls').addEventListener('click', function() {
        if (currentTab === 'animation') {
            initBalls();
        }
    });
    
    document.getElementById('toggleCollisions').addEventListener('click', function() {
        collisionsEnabled = !collisionsEnabled;
        const infoElement = document.getElementById('collisionInfo');
        const buttonElement = document.getElementById('toggleCollisions');
        
        if (collisionsEnabled) {
            infoElement.innerHTML = '<strong>ℹ️ Статус:</strong> Коллизии включены<br>' +
                                  '<div class="instructions">Шарики сталкиваются и отталкиваются.</div>';
            buttonElement.textContent = '⚠️ Выключить коллизии';
            buttonElement.classList.remove('secondary');
        } else {
            infoElement.innerHTML = '<strong>ℹ️ Статус:</strong> Коллизии выключены<br>' +
                                  '<div class="instructions">Двигайте мышью для притяжения шариков.</div>';
            buttonElement.textContent = '⚠️ Включить коллизии';
            buttonElement.classList.add('secondary');
        }
    });
    
    // === ОБРАБОТЧИКИ РИСОВАНИЯ ===
    document.getElementById('lineWidth').addEventListener('input', function() {
        document.getElementById('widthValue').textContent = this.value;
    });
    
    document.getElementById('lineOpacity').addEventListener('input', function() {
        document.getElementById('opacityValue').textContent = this.value + '%';
    });
    
    document.getElementById('clearDrawing').addEventListener('click', initDrawing);
    document.getElementById('saveDrawing').addEventListener('click', saveDrawingToFile);
    
    // Обработчики мыши для рисования
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    // Предотвращение контекстного меню
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // === ОБРАБОТЧИКИ ИГРЫ ===
    document.getElementById('playerSpeed').addEventListener('input', function() {
        document.getElementById('playerSpeedValue').textContent = this.value;
        player.speed = parseInt(this.value);
    });
    
    document.getElementById('gameDifficulty').addEventListener('change', function() {
        if (currentTab === 'game') {
            initGame();
        }
    });
    
    document.getElementById('startGame').addEventListener('click', startGame);
    document.getElementById('pauseGame').addEventListener('click', pauseGame);
    document.getElementById('restartGame').addEventListener('click', function() {
        initGame();
        document.getElementById('startGame').classList.remove('hidden');
        document.getElementById('pauseGame').classList.add('hidden');
        this.classList.add('hidden');
        document.getElementById('gameMessage').textContent = 'Нажмите "Начать игру"';
    });
    
    // Управление игрой
    document.addEventListener('keydown', handleGameInput);
    canvas.addEventListener('mousemove', handleMouseMove);
    
    // Инициализация первой вкладки
    switchTab('static');
    
    // Запуск FPS счетчика
    requestAnimationFrame(function updateFPS(time) {
        updateFPSCounter(time);
        requestAnimationFrame(updateFPS);
    });
}

// Запуск приложения после загрузки страницы
window.addEventListener('load', init);