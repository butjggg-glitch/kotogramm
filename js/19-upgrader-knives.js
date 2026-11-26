// ============================================================
// 19-upgrader-knives.js — Апгрейдер Ножей (С Колесом)
// ============================================================

window.rKnifeUpgrader = function() {
    if (!currentUser) return;

    // Загружаем инвентарь игрока
    db.ref('users/' + currentUser.username + '/inventory/items').once('value').then(snap => {
        const myItems = snap.val() || {};
        
        // Собираем все возможные ножи из кейсов
        let allKnives = [];
        if (window.CASES_DATA) {
            Object.values(CASES_DATA).forEach(c => {
                c.drops.forEach(d => {
                    if (!allKnives.find(x => x.id === d.id)) allKnives.push(d);
                });
            });
        }
        
        // Сортируем по цене (от дешевых к дорогим)
        allKnives.sort((a, b) => a.price - b.price);

        // Оставляем только те, что есть у игрока
        const availableKnives = allKnives.filter(k => myItems[k.id] > 0);

        if (availableKnives.length === 0) {
            $('feedContainer').innerHTML = `<div class="divider">⚙️ АПГРЕЙДЕР НОЖЕЙ</div>
                <div class="empty-state" style="padding: 40px 20px;">
                    <div style="font-size: 50px; margin-bottom: 10px;">📭</div>
                    <div class="text-bold">У тебя нет ножей для апгрейда</div>
                    <div class="text-sm">Открывай кейсы, чтобы получить скины!</div>
                </div>`;
            return;
        }

        let h = '<div class="divider">⚙️ АПГРЕЙДЕР НОЖЕЙ</div>';
        
        // Верстка с колесом
        h += `<div class="card" style="text-align: center; background: linear-gradient(135deg, #1a1a2e, #16213e); padding: 20px;">
            
            <!-- КОЛЕСО -->
            <div style="position: relative; width: 260px; height: 260px; margin: 0 auto 20px;">
                <canvas id="upgKnifeCanvas" width="260" height="260" style="border-radius: 50%; box-shadow: 0 0 20px rgba(255,152,0,0.3);"></canvas>
                <!-- Стрелка -->
                <div style="position: absolute; top: -15px; left: 50%; transform: translateX(-50%); font-size: 30px; color: #ffd700; z-index: 10; text-shadow: 0 0 10px #ffd700;">▼</div>
                <!-- Текст в центре -->
                <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: none;">
                    <div id="upgChanceText" style="font-size: 28px; font-weight: 900; color: #4caf50; text-shadow: 0 0 10px rgba(76, 175, 80, 0.5);">0%</div>
                    <div style="font-size: 10px; color: #ccc; font-weight: 700;">ШАНС</div>
                </div>
            </div>

            <!-- СЕЛЕКТЫ -->
            <div class="text-bold" style="color: #fff; margin-bottom: 8px;">Выбери свой нож:</div>
            <select class="select-sm" id="upgMyKnife" style="width: 100%; margin-bottom: 15px;">
                ${availableKnives.map(k => `<option value="${k.id}">${k.name} (${myItems[k.id]} шт.)</option>`).join('')}
            </select>

            <div class="text-bold" style="color: #fff; margin-bottom: 8px;">Выбери желаемый нож:</div>
            <select class="select-sm" id="upgTargetKnife" style="width: 100%; margin-bottom: 15px;">
                ${allKnives.map(k => `<option value="${k.id}">${k.name} (Цена: ${k.price} ⭐)</option>`).join('')}
            </select>

            <button class="btn-gold" id="startKnifeUpgrade" style="width: 100%; padding: 15px; border-radius: 12px; font-size: 18px;">⚙️ АПГРЕЙДИТЬ</button>
        </div>`;

        $('feedContainer').innerHTML = h;

        const myKnifeSelect = $('upgMyKnife');
        const targetKnifeSelect = $('upgTargetKnife');
        const chanceText = $('upgChanceText');
        const upgBtn = $('startKnifeUpgrade');
        const canvas = $('upgKnifeCanvas');
        const ctx = canvas.getContext('2d');

        let currentRotation = 0; // Текущий угол в радианах
        let isSpinning = false;

        // Функция отрисовки колеса
        const drawWheel = (chance, rotation = 0) => {
            const cx = 130, cy = 130, r = 120;
            ctx.clearRect(0, 0, 260, 260);

            // Фон
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, 2 * Math.PI);
            ctx.fillStyle = '#222';
            ctx.fill();

            // Угол начала (сверху)
            const startAngle = -Math.PI / 2;
            // Угол, который занимает зеленый сектор
            const winAngle = (chance / 100) * 2 * Math.PI;
            // Конец зеленого сектора
            const endGreen = startAngle + winAngle;

            // Зеленый сектор
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, startAngle + rotation, endGreen + rotation);
            ctx.closePath();
            ctx.fillStyle = '#4ade80';
            ctx.fill();

            // Красный сектор
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, endGreen + rotation, startAngle + 2 * Math.PI + rotation);
            ctx.closePath();
            ctx.fillStyle = '#ef4444';
            ctx.fill();

            // Внутренний круг
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.5, 0, 2 * Math.PI);
            ctx.fillStyle = '#1a1a2e';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 2;
            ctx.stroke();
        };

        // Функция пересчета шанса
        const updateChance = () => {
            const myKnifeId = myKnifeSelect.value;
            const targetKnifeId = targetKnifeSelect.value;
            
            const myK = allKnives.find(k => k.id === myKnifeId);
            const tgtK = allKnives.find(k => k.id === targetKnifeId);

            if (myK && tgtK) {
                let chance = (myK.price / tgtK.price) * 100;
                if (chance > 100) chance = 100;
                
                chanceText.textContent = `${chance.toFixed(1)}%`;
                chanceText.style.color = chance < 30 ? '#ef4444' : chance < 60 ? '#ff9800' : '#4caf50';
                
                // Сбрасываем угол при смене выбора, чтобы колесо не крутилось с прошлого раза
                currentRotation = 0; 
                drawWheel(chance, currentRotation);
            }
        };

        myKnifeSelect.onchange = updateChance;
        targetKnifeSelect.onchange = updateChance;
        updateChance();

        // Логика самого апгрейда
        upgBtn.onclick = () => {
            if (isSpinning) return;

            const myKnifeId = myKnifeSelect.value;
            const targetKnifeId = targetKnifeSelect.value;

            if (myKnifeId === targetKnifeId) return toast('❌ Выбери разные ножи!');

            const myK = allKnives.find(k => k.id === myKnifeId);
            const tgtK = allKnives.find(k => k.id === targetKnifeId);

            let chance = (myK.price / tgtK.price) * 100;
            if (chance > 100) chance = 100;

            if (!confirm(`Апгрейд: ${myK.name} -> ${tgtK.name} (Шанс: ${chance.toFixed(1)}%)?`)) return;

            isSpinning = true;
            upgBtn.disabled = true;
            upgBtn.textContent = '⏳ АПГРЕЙДИМ...';

            // Списываем старый нож
            db.ref('users/' + currentUser.username + '/inventory/items/' + myKnifeId).transaction(cnt => cnt - 1).then(() => {
                
                // Определяем выигрыш
                const isWin = (Math.random() * 100) <= chance;

                // --- МАТЕМАТИКА ОСТАНОВКИ ---
                // 1. Стрелка смотрит вверх (-Math.PI / 2).
                // 2. Зеленый сектор начинается с -Math.PI / 2 и идет по часовой стрелке.
                // 3. Нам нужно, чтобы центр нужного сектора оказался под стрелкой.

                const winAngle = (chance / 100) * 2 * Math.PI;
                
                // Центр зеленого сектора:
                const greenCenter = -Math.PI / 2 + (winAngle / 2);
                
                // Центр красного сектора:
                const redCenter = -Math.PI / 2 + winAngle + ((2 * Math.PI - winAngle) / 2);

                // Угол, на который нужно повернуть колесо, чтобы нужный центр оказался наверху (-Math.PI / 2)
                // Формула: targetRotation = (-Math.PI / 2) - centerAngle
                let targetRotation = 0;
                if (isWin) {
                    targetRotation = (-Math.PI / 2) - greenCenter;
                } else {
                    targetRotation = (-Math.PI / 2) - redCenter;
                }

                // Добавляем обороты для красоты (5-8 кругов)
                const spins = 5 + Math.floor(Math.random() * 3);
                // Если targetRotation отрицательный, приводим его к положительному
                while (targetRotation < 0) targetRotation += 2 * Math.PI;
                
                const finalRotation = currentRotation + (spins * 2 * Math.PI) + targetRotation;

                const dur = 4000; // 4 секунды
                const start = Date.now();
                const startRot = currentRotation;

                function animate() {
                    const p = Math.min((Date.now() - start) / dur, 1);
                    // Плавное замедление
                    const easeOut = 1 - Math.pow(1 - p, 3);
                    
                    currentRotation = startRot + (finalRotation - startRot) * easeOut;
                    
                    drawWheel(chance, currentRotation);

                    if (p < 1) {
                        requestAnimationFrame(animate);
                    } else {
                        isSpinning = false;
                        upgBtn.disabled = false;
                        upgBtn.textContent = '⚙️ АПГРЕЙДИТЬ';

                        if (isWin) {
                            db.ref('users/' + currentUser.username + '/inventory/items/' + targetKnifeId).transaction(cnt => (cnt || 0) + 1).then(() => {
                                toast(`🎉 УСПЕХ! Ты получил ${tgtK.name}!`);
                                addAuditLog('knife_upgrade_win', currentUser.username, tgtK.price);
                                rKnifeUpgrader();
                            });
                        } else {
                            toast(`💥 НЕУДАЧА! Твой ${myK.name} сгорел.`);
                            addAuditLog('knife_upgrade_lose', currentUser.username, myK.price);
                            rKnifeUpgrader();
                        }
                    }
                }
                requestAnimationFrame(animate);
            });
        };
    });
};