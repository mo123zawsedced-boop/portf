const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const announcement = document.getElementById("announcement");

// نقاط الأهداف
let playerScore = 0;
let aiScore = 0;

// إعدادات اللعبة والفيزياء
const physics = {
    friction: 0.98, // احتكاك الأرضية اللي بيبطأ الكورة
    bounce: 0.7     // قوة الارتداد من العوارض والحوائط
};

// الكائن: اللاعب (الأبيض بخطين حمر)
const player = {
    x: 200,
    y: 250,
    radius: 20,
    speed: 4.5,
    vx: 0,
    vy: 0,
    color: '#ffffff'
};

// الكائن: الكمبيوتر (الذكاء الاصطناعي - أحمر)
const ai = {
    x: 700,
    y: 250,
    radius: 20,
    speed: 3.2, // سرعة متوازنة لتكون اللعبة حماسية
    vx: 0,
    vy: 0,
    color: '#ff3333'
};

// الكائن: الكورة
const ball = {
    x: 450,
    y: 250,
    radius: 12,
    vx: 0,
    vy: 0,
    color: '#ffffff'
};

// حدود المرمى (الجول) يمين وشمال
const goalHeight = 140;
const goalTop = (canvas.height - goalHeight) / 2;
const goalBottom = goalTop + goalHeight;

// أزرار التحكم النشطة
const keys = {};

window.addEventListener("keydown", (e) => { keys[e.key] = true; });
window.addEventListener("keyup", (e) => { keys[e.key] = false; });

// رسم ملعب كرة القدم بالتفصيل
function drawPitch() {
    // خط المنتصف
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    // دائرة المنتصف
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 80, 0, Math.PI * 2);
    ctx.stroke();

    // نقطة السنتر
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 6, 0, Math.PI * 2);
    ctx.fill();

    // منطقة جزاء اليسار (اللاعب)
    ctx.beginPath();
    ctx.rect(0, canvas.height/2 - 120, 100, 240);
    ctx.stroke();

    // منطقة جزاء اليمين (الكمبيوتر)
    ctx.beginPath();
    ctx.rect(canvas.width - 100, canvas.height/2 - 120, 100, 240);
    ctx.stroke();

    // رسم الشباك والعوارض للمرمى الأيسر
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, goalTop, -15, goalHeight);
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(-15, goalTop, 15, goalHeight);

    // رسم الشباك والعوارض للمرمى الأيمن
    ctx.fillStyle = "#111111";
    ctx.fillRect(canvas.width, goalTop, 15, goalHeight);
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(canvas.width, goalTop, 15, goalHeight);
}

// رسم اللاعبين بتصميم التيشرتات
function drawPlayer(p, isUser = false) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#111";
    ctx.stroke();

    // لو اللاعب بتاعنا، نرسم عليه الخطين الحمر المميزين
    if (isUser) {
        ctx.strokeStyle = "red";
        ctx.lineWidth = 3;
        // الخط الأول
        ctx.beginPath();
        ctx.moveTo(p.x - 10, p.y - 12);
        ctx.lineTo(p.x - 10, p.y + 12);
        ctx.stroke();
        // الخط الثاني
        ctx.beginPath();
        ctx.moveTo(p.x - 3, p.y - 14);
        ctx.lineTo(p.x - 3, p.y + 14);
        ctx.stroke();
    }
}

// رسم الكورة بشكل كلاسيكي (أبيض وأسود)
function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000000";
    ctx.stroke();

    // إضافة خطوط سوداء خفيفة تدي شكل كورة حقيقية
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius * 0.5, 0, Math.PI, true);
    ctx.stroke();
}

// دالة كشف وتطبيق التصادم بين كائنين دائريين (اللاعب والكورة مثلاً)
function checkCollision(circle1, circle2) {
    let dx = circle2.x - circle1.x;
    let dy = circle2.y - circle1.y;
    let distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < circle1.radius + circle2.radius) {
        // تداخل حصل! نقوم بزق الكورة بعيداً عن اللاعب بناءً على اتجاه اللمس وزاوية الاصطدام
        let angle = Math.atan2(dy, dx);
        
        // حساب سرعة الدفع بناءً على سرعة اندفاع اللاعب
        let pushForce = 1.5; 
        circle2.vx = Math.cos(angle) * (Math.abs(circle1.vx) + 4) * pushForce;
        circle2.vy = Math.sin(angle) * (Math.abs(circle1.vy) + 4) * pushForce;

        // منع الالتصاق: زق الكورة يدوياً برة نصف القطر فوراً
        let overlap = (circle1.radius + circle2.radius) - distance;
        circle2.x += Math.cos(angle) * overlap;
        circle2.y += Math.sin(angle) * overlap;
    }
}

// الذكاء الاصطناعي للمنافس
function updateAI() {
    // الكمبيوتر بيتحرك فقط لو الكورة في النصف بتاعه أو قريبة من النص عشان ميبقاش "خارق"
    let targetX = ball.x;
    let targetY = ball.y;

    let dx = targetX - ai.x;
    let dy = targetY - ai.y;
    let dist = Math.sqrt(dx*dx + dy*dy);

    if (dist > 10) {
        ai.vx = (dx / dist) * ai.speed;
        ai.vy = (dy / dist) * ai.speed;
    } else {
        ai.vx = 0;
        ai.vy = 0;
    }

    ai.x += ai.vx;
    ai.y += ai.vy;

    // تحديد حركة الـ AI جوة الملعب
    ai.x = Math.max(ai.radius, Math.min(canvas.width - ai.radius, ai.x));
    ai.y = Math.max(ai.radius, Math.min(canvas.height - ai.radius, ai.y));
}

// إعادة تشغيل اللعب بعد كل جول
function resetPositions(scoredTeam) {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.vx = 0;
    ball.vy = 0;

    player.x = 200;
    player.y = 250;
    player.vx = 0;
    player.vy = 0;

    ai.x = 700;
    ai.y = 250;
    ai.vx = 0;
    ai.vy = 0;

    if (scoredTeam) {
        announcement.innerText = `جـوووووول! ⚽\n(${scoredTeam})`;
        announcement.style.display = "block";
        setTimeout(() => {
            announcement.style.display = "none";
        }, 1500);
    }
}

// تحديث كل حركات اللعبة بانتظام
function update() {
    // 1. تحريك اللاعب بتاعنا
    player.vx = 0;
    player.vy = 0;
    if (keys["ArrowUp"] || keys["w"]) player.vy = -player.speed;
    if (keys["ArrowDown"] || keys["s"]) player.vy = player.speed;
    if (keys["ArrowLeft"] || keys["a"]) player.vx = -player.speed;
    if (keys["ArrowRight"] || keys["d"]) player.vx = player.speed;

    player.x += player.vx;
    player.y += player.vy;

    // تحديد حركة اللاعب جوة الملعب
    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

    // 2. تحديث الذكاء الاصطناعي
    updateAI();

    // 3. تحديث حركة الكورة والفيزياء بتاعتها
    ball.vx *= physics.friction;
    ball.vy *= physics.friction;

    ball.x += ball.vx;
    ball.y += ball.vy;

    // 4. فحص الاصطدامات بين اللعيبة والكورة
    checkCollision(player, ball);
    checkCollision(ai, ball);

    // 5. ارتداد الكورة من الحوائط الأفقية (الأرض والسقف)
    if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy = -ball.vy * physics.bounce;
    } else if (ball.y + ball.radius >= canvas.height) {
        ball.y = canvas.height - ball.radius;
        ball.vy = -ball.vy * physics.bounce;
    }

    // 6. الحوائط الرأسية (اليمين واليسار) والجون
    // المرمى الأيسر (جول اللاعب)
    if (ball.x - ball.radius <= 0) {
        if (ball.y > goalTop && ball.y < goalBottom) {
            // جول للكمبيوتر!
            aiScore++;
            document.getElementById("ai-score").innerText = aiScore;
            resetPositions("المنافس أحرز هدفاً!");
        } else {
            // ارتداد من الحائط
            ball.x = ball.radius;
            ball.vx = -ball.vx * physics.bounce;
        }
    }

    // المرمى الأيمن (جول الكمبيوتر)
    if (ball.x + ball.radius >= canvas.width) {
        if (ball.y > goalTop && ball.y < goalBottom) {
            // جول للاعب بتاعنا!
            playerScore++;
            document.getElementById("player-score").innerText = playerScore;
            resetPositions("هدف أسطوري لك!");
        } else {
            // ارتداد من الحائط
            ball.x = canvas.width - ball.radius;
            ball.vx = -ball.vx * physics.bounce;
        }
    }
}

// دالة الرسم الأساسية (شاشة اللعبة)
function draw() {
    // مسح الشاشة للرسم الجديد
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // رسم مكونات اللعبة
    drawPitch();
    drawPlayer(player, true); // لاعبك بالتيشرت الأبيض بخطين حمر المميزين
    drawPlayer(ai, false);
    drawBall();
}

// الحلقة اللانهائية لتشغيل اللعبة (Game Loop)
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ابدأ الماتش!
resetPositions(null);
gameLoop();
