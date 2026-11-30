// ============================================================
// 18-kotbit.js — Кот-Бит (Биржа с автообновлением)
// ============================================================

window.rKotbit = function() {
    if (!currentUser) return;

    // Загружаем текущий курс и баланс
    db.ref('config/kotbitRate').once('value').then(rateSnap => {
        let rate = rateSnap.val();
        
        if (!rate) {
            rate = 150000;
            db.ref('config/kotbitRate').set(rate);
            db.ref('config/lastKotbitUpdate').set(Date.now());
        }

        db.ref('users/' + currentUser.username).once('value').then(snap => {
            const u = snap.val() || {};
            const myKotbit = u.kotbit || 0;
            const myCoins = u.coins === Infinity || u.coins === "Infinity" ? Infinity : (u.coins || 0);

            let h = '<div class="divider">📈 КОТ-БИТ (БИРЖА)</div>';

            h += `<div class="card" style="background: linear-gradient(135deg, #1a1a2e, #16213e); color: white; text-align: center; padding: 20px;">
                <div class="text-sm" style="opacity: 0.8;">Текущий курс 1 Кот-Бита</div>
                <div style="font-size: 32px; font-weight: 900; color: #ffd700; margin: 10px 0;">${rate.toLocaleString('ru-RU')} 🐾</div>
                <div class="text-sm" style="margin-bottom: 10px;">У тебя: <b>${myKotbit} шт.</b> | Баланс: <b>${fc(myCoins)} 🐾</b></div>
                
                <div class="row-wrap" style="justify-content: center; gap: 10px;">
                    <div style="flex: 1; min-width: 120px;">
                        <input class="input-sm" id="kbBuyAmount" type="number" placeholder="Купить шт." min="1" style="width: 100%; text-align: center;">
                        <button class="btn-sm btn-green" id="kbBuyBtn" style="width: 100%; margin-top: 5px;">Купить</button>
                    </div>
                    <div style="flex: 1; min-width: 120px;">
                        <input class="input-sm" id="kbSellAmount" type="number" placeholder="Продать шт." min="1" style="width: 100%; text-align: center;">
                        <button class="btn-sm btn-orange" id="kbSellBtn" style="width: 100%; margin-top: 5px;">Продать</button>
                    </div>
                </div>
            </div>`;

            h += `<div class="card" style="margin-top: 10px; border: 1px solid var(--red); background: rgba(198,40,40,0.1);">
                <div class="text-sm" style="color: var(--red); font-weight: 800;">⚠️ ВНИМАНИЕ: Защита рынка!</div>
                <div class="text-sm" style="margin-top: 5px;">Если курс вырастает на 75% и более (или превышает 150 000), продажа ограничена: <b>максимум 3 биткойна на человека</b>.</div>
            </div>`;

            $('feedContainer').innerHTML = h;

            // --- ЛОГИКА ПОКУПКИ ---
            $('kbBuyBtn').onclick = () => {
                const amount = parseInt($('kbBuyAmount').value);
                if (!amount || amount < 1) return toast('❌ Введи целое число');
                const cost = amount * rate;
                
                if (myCoins !== Infinity && myCoins < cost) return toast('❌ Недостаточно 🐾');

                if (!confirm(`Купить ${amount} Кот-Битов за ${cost.toLocaleString('ru-RU')} 🐾?`)) return;

                const updates = {
                    coins: myCoins === Infinity ? Infinity : myCoins - cost,
                    kotbit: myKotbit + amount
                };
                
                // Меняем Infinity на строку для базы данных
                if (updates.coins === Infinity) updates.coins = "Infinity";

                db.ref('users/' + currentUser.username).update(updates).then(() => {
                    toast(`✅ Куплено ${amount} Кот-Битов!`);
                    rKotbit(); // Перерисовываем страницу, чтобы обновить баланс
                });
            };

            // --- ЛОГИКА ПРОДАЖИ ---
            $('kbSellBtn').onclick = () => {
                let amount = parseInt($('kbSellAmount').value);
                if (!amount || amount < 1) return toast('❌ Введи целое число');
                if (amount > myKotbit) return toast('❌ У тебя нет столько биткойнов');

                // Защита от слива
                let isLimited = false;
                if (rate > 150000 && amount > 3) {
                    amount = 3;
                    isLimited = true;
                }

                const profit = amount * rate;
                if (!confirm(`Продать ${amount} Кот-Битов за ${profit.toLocaleString('ru-RU')} 🐾?`)) return;

                const updates = {
                    coins: myCoins === Infinity ? Infinity : myCoins + profit,
                    kotbit: myKotbit - amount
                };

                if (updates.coins === Infinity) updates.coins = "Infinity";

                db.ref('users/' + currentUser.username).update(updates).then(() => {
                    toast(`💰 Продано ${amount} Кот-Битов! +${profit.toLocaleString('ru-RU')} 🐾`);
                    if (isLimited) toast('⚠️ Сработала защита рынка (лимит 3 шт.)');
                    rKotbit();
                });
            };
        });
    });
};

// АВТООБНОВЛЕНИЕ КУРСА (Раз в час)
window.checkKotbitAutoUpdate = function() {
    db.ref('config/lastKotbitUpdate').once('value').then(tSnap => {
        const lastTime = tSnap.val() || 0;
        const now = Date.now();
        
        if (now - lastTime >= 3600000) {
            db.ref('config/kotbitRate').once('value').then(rateSnap => {
                let currentRate = rateSnap.val() || 150000;
                const rand = Math.random();
                let changePercent = 0;
                
                if (rand < 0.6) {
                    changePercent = -(Math.random() * 20 + 5);
                } else {
                    changePercent = Math.random() * 30 + 5;
                }
                
                let newRate = Math.floor(currentRate * (1 + changePercent / 100));
                if (newRate < 10000) newRate = 10000;

                db.ref('config').update({
                    kotbitRate: newRate,
                    lastKotbitUpdate: now
                });

                const msg = changePercent > 0 
                    ? `📈 КУРС КОТ-БИТА ВЫРОС на ${changePercent.toFixed(1)}%! Новый курс: ${newRate.toLocaleString('ru-RU')} 🐾`
                    : `📉 КУРС КОТ-БИТА УПАЛ на ${Math.abs(changePercent).toFixed(1)}%! Новый курс: ${newRate.toLocaleString('ru-RU')} 🐾`;
                
                db.ref('messages').push({ username: '📢 SYSTEM', text: msg, timestamp: firebase.database.ServerValue.TIMESTAMP, isSystem: true });

                if (activeTab === 'kotbit' && currentUser) {
                    toast(`Курс обновлен: ${newRate.toLocaleString('ru-RU')} 🐾`);
                    rKotbit();
                }
            });
        }
    });
};

window.addEventListener('load', () => { setTimeout(checkKotbitAutoUpdate, 2000); });