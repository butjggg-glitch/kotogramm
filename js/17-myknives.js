// ============================================================
// 17-myknives.js — Мои ножи (Инвентарь скинов)
// ============================================================

window.rMyKnives = function() {
    if (!currentUser) return;

    // Загружаем инвентарь игрока
    db.ref('users/' + currentUser.username + '/inventory/items').once('value').then(snap => {
        const myItems = snap.val() || {};

        let h = '<div class="divider">🔪 МОИ НОЖИ И СКИНЫ</div>';

        // Собираем все возможные дропы из всех кейсов
        let allDropItems = [];
        if (window.CASES_DATA) {
            Object.values(CASES_DATA).forEach(c => {
                c.drops.forEach(d => {
                    if (!allDropItems.find(x => x.id === d.id)) allDropItems.push(d);
                });
            });
        }

        // Оставляем только те ножи, которые есть у игрока
        const myKnives = allDropItems.filter(item => myItems[item.id] > 0);

        if (myKnives.length === 0) {
            h += `<div class="empty-state" style="padding: 40px 20px;">
                <div style="font-size: 50px; margin-bottom: 10px;">📭</div>
                <div class="text-bold">У тебя пока нет ножей</div>
                <div class="text-sm">Открывай кейсы во вкладке «Кейсы», чтобы выбить скины!</div>
            </div>`;
            $('feedContainer').innerHTML = h;
            return;
        }

        h += '<div style="display: flex; flex-direction: column; gap: 12px;">';
        
        myKnives.forEach(item => {
            const count = myItems[item.id];
            // Цена за 1 шт в звездах берется из массива дропа (item.price)
            const priceStars = item.price || 50; 
            // Цена в котость-койнах (x10 от звезд)
            const priceCoins = priceStars * 10;
            
            // Считаем общую стоимость при продаже всего
            const totalStars = priceStars * count;
            const totalCoins = priceCoins * count;

            h += `<div class="card" style="display: flex; flex-direction: column; padding: 15px; background: linear-gradient(135deg, #1a1a24, #252530); border: 1px solid var(--border); gap: 10px;">
                
                <!-- Информация и картинка -->
                <div style="display: flex; gap: 15px; align-items: center;">
                    <div style="flex-shrink: 0;">
                        <img src="${item.img}" style="width: 80px; height: 80px; object-fit: contain; filter: drop-shadow(0 0 10px rgba(255,215,0,0.5));" onerror="this.outerHTML='<div style=\\'font-size:40px;\\'>🔪</div>'">
                    </div>
                    
                    <div style="flex: 1;">
                        <div class="text-bold" style="font-size: 16px; color: #fff; margin-bottom: 4px;">${item.name}</div>
                        <div class="text-sm" style="color: #ffd700; font-weight: 800;">В наличии: ${count} шт.</div>
                    </div>
                </div>

                <!-- Кнопки продажи -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 5px;">
                    <button class="btn-sm btn-gold" onclick="window.sellKnife('${item.id}', 'stars', 1)" style="padding: 8px; font-size: 11px; border-radius: 10px;">
                        Продать 1 за ${priceStars} ⭐
                    </button>
                    <button class="btn-sm btn-gold" onclick="window.sellKnife('${item.id}', 'stars', ${count})" style="padding: 8px; font-size: 11px; border-radius: 10px; background: linear-gradient(135deg, #ff9800, #ff5722); box-shadow: 0 0 10px rgba(255,87,34,0.4);">
                        Продать всё за ${totalStars} ⭐
                    </button>
                    <button class="btn-sm btn-green" onclick="window.sellKnife('${item.id}', 'coins', 1)" style="padding: 8px; font-size: 11px; border-radius: 10px;">
                        Продать 1 за ${priceCoins} 🐾
                    </button>
                    <button class="btn-sm btn-green" onclick="window.sellKnife('${item.id}', 'coins', ${count})" style="padding: 8px; font-size: 11px; border-radius: 10px; background: linear-gradient(135deg, #2e7d32, #1b5e20); box-shadow: 0 0 10px rgba(27,94,32,0.4);">
                        Продать всё за ${totalCoins} 🐾
                    </button>
                </div>
            </div>`;
        });
        
        h += '</div>';

        $('feedContainer').innerHTML = h;
    });
};

// Функция продажи (принимает количество)
window.sellKnife = function(itemId, currency, amountToSell) {
    if (!currentUser) return;

    // Находим данные предмета (чтобы узнать цену)
    let itemData = null;
    if (window.CASES_DATA) {
        Object.values(CASES_DATA).forEach(c => {
            const found = c.drops.find(d => d.id === itemId);
            if (found) itemData = found;
        });
    }

    if (!itemData) { toast('❌ Ошибка предмета'); return; }

    const priceStars = itemData.price || 50;
    const priceCoins = priceStars * 10;

    db.ref('users/' + currentUser.username).once('value').then(s => {
        const userData = s.val() || {};
        const inv = userData.inventory || { items: {} };
        const items = inv.items || {};

        if (!items[itemId] || items[itemId] < amountToSell) {
            toast('❌ Недостаточно предметов');
            return;
        }

        const totalPrice = currency === 'stars' ? priceStars * amountToSell : priceCoins * amountToSell;
        const curName = currency === 'stars' ? `${totalPrice} ⭐` : `${totalPrice} 🐾`;
        
        if (!confirm(`Продать ${amountToSell} шт. "${itemData.name}" за ${curName}?`)) return;

        // Обновляем данные
        const updates = {};
        // Убираем нужное количество из инвентаря
        updates['inventory/items/' + itemId] = items[itemId] - amountToSell;

        if (currency === 'stars') {
            const curStars = userData.stars || 0;
            updates['stars'] = curStars + totalPrice;
        } else if (currency === 'coins') {
            const curCoins = userData.coins === Infinity || userData.coins === "Infinity" ? Infinity : (userData.coins || 0);
            if (curCoins !== Infinity) {
                updates['coins'] = curCoins + totalPrice;
            }
        }

        db.ref('users/' + currentUser.username).update(updates).then(() => {
            toast(`✅ Продано ${amountToSell} шт.! Получено ${curName}`);
            addAuditLog('sell_knife', currentUser.username, totalPrice);
            // Перерисовываем страницу с ножами
            rMyKnives();
        });
    });
};