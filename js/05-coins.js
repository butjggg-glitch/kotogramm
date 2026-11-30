// ============================================================
// 05-coins.js — Койны, Возможности ролей, Магазин и Апгрейдер (Колесо)
// ============================================================

// ============ 🐾 rCoins ============
window.rCoins = function() {
    if (!currentUser) return;
    $('feedContainer').innerHTML = '<div class="divider">🐾 КОЙНЫ</div><div class="card" style="text-align:center; padding:40px;"><div style="font-size:36px;">⏳</div><div class="text-bold" style="margin-top:8px;">Загрузка...</div></div>';
    db.ref('users').once('value').then(s => {
        const u = s.val() || {};
        db.ref('config').once('value').then(cfgSnap => {
            const cfg = cfgSnap.val() || {};
            const nextWipe = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).getTime();
            const daysLeft = Math.ceil((nextWipe - Date.now()) / 86400000);
            const hoursLeft = Math.floor((nextWipe - Date.now()) / 3600000);
            let grad, emoji, warning, pulseStyle = '';
            if (daysLeft > 10) { grad = 'linear-gradient(135deg, #2e7d32, #66bb6a)'; emoji = '🟢'; warning = 'Спокойный сезон'; }
            else if (daysLeft > 5) { grad = 'linear-gradient(135deg, #f9a825, #ffd54f)'; emoji = '🟡'; warning = 'Скоро вайп!'; }
            else if (daysLeft > 1) { grad = 'linear-gradient(135deg, #e65100, #ff9800)'; emoji = '🟠'; warning = 'Готовься!'; }
            else { grad = 'linear-gradient(135deg, #b71c1c, #ff0000)'; emoji = '🔴'; warning = 'ПОСЛЕДНИЙ ДЕНЬ!'; pulseStyle = 'animation: celebrateGlow 1s infinite;'; }
            const timerText = daysLeft <= 1 ? `${hoursLeft} ч` : `${daysLeft} дн.`;
            // Оставляем только плашку с инфой, но без таймера
            let banner = `<div class="card" style="background: ${grad}; border: none; text-align: center; padding: 20px; color: white; box-shadow: 0 10px 40px rgba(0,0,0,0.4); ${pulseStyle}"><div style="font-size: 36px; margin-bottom: 6px;">${emoji}🐱💎</div><div style="font-weight: 900; font-size: 18px; letter-spacing: 1px;">${warning}</div><div style="font-size: 13px; opacity: 0.95; margin-top: 8px;">Койны сбрасываются, <b>токены остаются!</b></div><div style="font-size: 11px; opacity: 0.8; margin-top: 10px;">Всего вайпов: ${cfg.wipeCount || 0} • Токены сгорят через ${6 - ((cfg.wipeCount || 0) % 6)} вайп(ов)</div></div>`;
            renderCoinsBody(banner, u);
            if (daysLeft <= 1) startWipeCountdown(nextWipe);
        });
    });
};

window.renderCoinsBody = function(banner, u) {
    if (!currentUser) return;
    const me = u[currentUser.username] || {};
    const myTokens = me.tokens;
    const isInfiniteTok = myTokens === Infinity || myTokens === "Infinity" || currentUser.username === 'Филипп';
    const currentVip = getCurrentVipRole(me);
        // Проверяем, есть ли активное предупреждение о вайпе
    db.ref('config/wipeWarning').once('value').then(warnSnap => {
        const warn = warnSnap.val();
        if (warn && warn.active) {
            // Если предупреждение активно, меняем баннер на красный
            banner = `<div class="card" style="background: linear-gradient(135deg, #b71c1c, #ff0000); border: 2px solid #ffd700; text-align: center; padding: 20px; color: white; box-shadow: 0 0 30px rgba(255,0,0,0.5); animation: glow 2s infinite;">
                <div style="font-size: 40px;">🚨</div>
                <div style="font-weight: 900; font-size: 22px; letter-spacing: 1px;">ВАЙП ЧЕРЕЗ 3 ДНЯ!</div>
                <div style="font-size: 14px; margin-top: 8px;">Все койны сгорят! Успей потратить их на роли, кейсы или шахту!</div>
                <div style="font-size: 12px; margin-top: 10px; opacity: 0.8;">Токены и ножи сохранятся.</div>
            </div>`;
        }
    });
    let h = banner;

    if (!me.gift6Months) {
        h += `<div class="card" style="background: linear-gradient(135deg, #ffd700, #ff8c00); color: #000; text-align: center; padding: 20px; margin-bottom: 10px; border: 3px solid #fff; box-shadow: 0 0 30px rgba(255,215,0,0.8);">
            <div style="font-size: 40px;">🎂</div>
            <div class="text-bold" style="font-size: 20px;">ПОДАРОК НА 6 МЕСЯЦЕВ!</div>
            <div style="font-size: 14px; margin: 8px 0;">Забери 10 000 🐾 и особую аватарку «Золотой Кот»!</div>
            <button class="btn btn-success" id="claimGift6" style="background: #000; color: #ffd700; font-size: 18px;">🎁 ЗАБРАТЬ ПОДАРОК</button>
        </div>`;
    }

    h += `<div class="row-between"><div class="row">${avatarHTML(currentUser.username, me, 44)}<div><div class="text-bold">${nickHTML(currentUser.username, me)}</div>`;
    if (currentUser.role==='admin') h+='<span class="badge badge-admin">АДМИН</span>';
    if (currentUser.role==='owner') h+='<span class="badge badge-admin" style="background:#ffd700;">ВЛАДЕЛЕЦ</span>';
    if (currentUser.role==='tester') h+='<span class="badge badge-tester">ТЕСТЕР</span>';
    if (currentVip && ROLES[currentVip]) h += `<span class="role-badge ${ROLES[currentVip].cls}" style="padding:2px 8px;">${roleIcon(currentVip)} ${ROLES[currentVip].name}</span>`;
    h+=`</div></div><div class="row"><span class="text-bold">🐾 ${fc(currentUser.coins)}</span>`;
    if (currentUser.coins===Infinity) h+='<span class="badge-infinity">∞</span>';
    h+='</div></div>';

    h += `<div class="token-card"><div>${tokenIcon(48)}</div><div class="token-balance">${isInfiniteTok ? '∞' : (myTokens || 0)}</div><div style="font-size: 12px; font-weight: 700; margin-top: 4px;">ТОКЕНОВ</div>${isInfiniteTok ? '<div style="font-size: 11px; margin-top: 4px;">♾️ БЕСКОНЕЧНО</div>' : `<div style="font-size: 11px; margin-top: 4px;">≈ ${((myTokens || 0) * 100).toLocaleString('ru-RU')} 🐾</div>`}</div>`;

    if (me.freeCase && me.freeCase > 0) {
        h += `<div class="card" style="background: linear-gradient(135deg, #9c27b0, #4a148c); color: white; text-align: center; padding: 14px; margin-top: 8px;"><div style="font-size: 36px;">🎁</div><div style="font-weight: 900; font-size: 16px; margin-top: 4px;">ДОНАТ-КЕЙСЫ: ${me.freeCase}</div><div style="font-size: 11px; opacity: 0.9; margin-top: 4px;">Открой в 🎭Роли или подари в 🔄Обмен</div></div>`;
    }

    if (originalAdmin) h += '<div style="margin:8px 0; font-size:12px; color:var(--text2);">🔑 Пароль: скрыто</div>';
    else h+=`<div style="margin:8px 0;"><span class="password-chip" onclick="window.cp('${ea(currentUser.password)}')">🔑 ${esc(currentUser.password)} 📋</span></div>`;

    const vipLevel = currentVip ? ROLES[currentVip].level : 0;
    const canSetAvatar = currentUser.role === 'admin' || currentUser.role === 'owner' || vipLevel >= 2 || me.canSetAvatar === true || me.gift6Months;
    h += '<div class="divider">🖼️ МОЯ АВАТАРКА</div>';
    h += `<div class="card"><div class="text-sm" style="margin-bottom:8px;">${canSetAvatar ? 'Выбери готовую или вставь ссылку' : '🔒 Купи «Свой аватар» в Токен-Шопе или получи Барона+'}</div>`;
    if (canSetAvatar) {
        h += `<div class="row-wrap" style="margin-bottom:8px;">
            <button class="btn-sm btn-gold" onclick="window.setPresetAvatar('gold_cat')">👑 Золотой Кот (6 мес)</button>
            <button class="btn-sm btn-purple" onclick="window.setPresetAvatar('default')">🎮 Стандартная</button>
        </div>`;
    }
    h += `<div class="row-wrap"><input class="input-sm" id="avatarUrlInput" placeholder="https://..." style="flex:1;" value="${me.avatarUrl && !me.avatarUrl.startsWith('preset:') ? esc(me.avatarUrl) : ''}" ${canSetAvatar ? '' : 'disabled'}><button class="btn-sm btn-blue" id="setAvatarBtn" ${canSetAvatar ? '' : 'disabled'}>🖼️ Установить</button>${me.avatarUrl ? '<button class="btn-sm btn-red" id="removeAvatarBtn">🗑️ Убрать</button>' : ''}</div></div>`;

    h+=`<div class="card" style="margin-bottom:8px;"><div style="font-weight:700;font-size:13px;color:var(--accent);">🎁 Промокод</div><div class="row-wrap"><input class="input-sm" id="pi" placeholder="Код"><button class="btn-sm btn-purple" id="pa">Применить</button></div><div class="text-sm">KOTOSTART, BIGKOT, MEOW50, GOLDEN100, LUCKY777</div></div>`;

    if (currentUser.role==='admin' || currentUser.role === 'owner') {
        h+=`<div class="card card-glow"><div style="font-weight:700;font-size:13px;color:var(--accent);">⚡ Управление</div><div class="row-wrap"><select class="select-sm" id="rs">`;
        Object.entries(u).forEach(([k,v]) => { if (v.coins !== Infinity && v.coins !== "Infinity" && k !== 'Филипп') h+=`<option value="${esc(k)}">${esc(k)} (${fc(v.coins)}🐾)</option>`; });
        h+=`</select><input class="input-sm" id="ai" type="number" value="50"><button class="btn-sm btn-green" id="ab">➕</button><button class="btn-sm btn-red" id="rb">➖</button></div></div>`;
        h+=`<div class="card" style="border:1px solid var(--red);"><div style="font-weight:700;font-size:13px;color:var(--red);">🚨 ВАЙП</div><button class="btn-sm btn-red" id="forceWipeBtn" style="margin-top:8px;">🚨 ЗАПУСТИТЬ ВАЙП ВРУЧНУЮ</button></div>`;
    }

    h+=`<button class="btn-sm btn-green" id="refreshCoins" style="margin-bottom:8px;">🔄 Обновить</button>`;

    h+='<div class="divider">👥 Аккаунты</div>';
    Object.entries(u).forEach(([k,v]) => {
        const ic = k===currentUser.username;
        const vip = getCurrentVipRole(v);
        h+=`<div class="card${ic?' card-glow':''}" style="margin-bottom:6px;"><div class="row-between"><div class="row">${avatarHTML(k, v, 44)}<div><div class="text-bold">${nickHTML(k, v)}`;
        if (v.role==='admin') h+=' <span class="badge badge-admin">админ</span>';
        if (v.role==='owner') h+=' <span class="badge badge-admin" style="background:#ffd700;">владелец</span>';
        if (v.role==='tester') h+=' <span class="badge badge-tester">тестер</span>';
        if (vip && ROLES[vip]) h += ` <span class="role-badge ${ROLES[vip].cls}" style="padding:2px 6px;">${roleIcon(vip)}</span>`;
        if (ic) h+=' <span class="badge-you">(вы)</span>';
        h+=`</div><div class="text-sm">🐾 ${fc(v.coins)} • ${tokenIcon(14)} ${ft(v.tokens)}`;
        if (v.coins===Infinity||v.coins==="Infinity") h+=' <span class="badge-infinity">∞</span>';
        h+='</div></div></div><div style="margin-top:4px;">';
        if (ic) h+=`<span class="password-chip" onclick="window.cp('${ea(v.password)}')">🔐 ${esc(v.password)} 📋</span>`;
        else h+='<span style="color:var(--text2)">🔐 ••••••••</span>';
        h+='</div></div></div>';
    });

    $('feedContainer').innerHTML = h;

    if ($('claimGift6')) {
        $('claimGift6').onclick = () => {
            db.ref('users/' + currentUser.username).once('value').then(s => {
                const me2 = s.val();
                if (me2.gift6Months) return toast('Вы уже забрали подарок!');
                const updates = {};
                updates['gift6Months'] = true;
                if (me2.coins !== Infinity && me2.coins !== "Infinity") {
                    updates['coins'] = (me2.coins || 0) + 10000;
                }
                updates['avatarUrl'] = 'preset:gold_cat';
                db.ref('users/' + currentUser.username).update(updates).then(() => {
                    toast('🎉 Подарок получен! +10 000🐾 и аватарка!');
                    rCoins();
                });
            });
        };
    }

    if ($('setAvatarBtn')) $('setAvatarBtn').onclick = () => {
        const url = $('avatarUrlInput').value.trim();
        if (!url) { toast('Вставь ссылку'); return; }
        if (!url.startsWith('http')) { toast('❌ Ссылка должна начинаться с http'); return; }
        db.ref('users/' + currentUser.username + '/avatarUrl').set(url).then(() => { toast('✅ Аватарка установлена'); rCoins(); });
    };
    if ($('removeAvatarBtn')) $('removeAvatarBtn').onclick = () => {
        db.ref('users/' + currentUser.username + '/avatarUrl').remove().then(() => { toast('🗑️ Аватарка убрана'); rCoins(); });
    };

    $('pa').onclick = () => {
        const c = $('pi').value.trim().toUpperCase();
        if (!c) return;
        db.ref('usedPromos/'+currentUser.username).once('value').then(async s => {
            const used = s.val()||[];
            if (used.includes(c)) { toast('❌ Уже использован'); return; }
            let reward = PROMO[c];
            if (!reward) {
                const snap = await db.ref('customPromos/' + c).once('value');
                if (snap.exists()) reward = snap.val().reward;
            }
            if (!reward) { toast('❌ Неверный код'); return; }
            if (currentUser.coins!==Infinity) db.ref('users/'+currentUser.username+'/coins').set(currentUser.coins+reward);
            used.push(c); db.ref('usedPromos/'+currentUser.username).set(used);
            toast('✅ +'+reward+'🐾');
            addAuditLog('promo', currentUser.username, reward);
            $('pi').value = '';
        });
    };

    if ($('ab')) $('ab').onclick = () => chCoins('add');
    if ($('rb')) $('rb').onclick = () => chCoins('remove');
    if ($('forceWipeBtn')) $('forceWipeBtn').onclick = () => {
        if (confirm('🚨 ЗАПУСТИТЬ ВАЙП?')) db.ref('config/wipeCount').once('value').then(s => runWipe(s.val() || 0));
    };

    $('refreshCoins').onclick = () => rCoins();
};

window.setPresetAvatar = function(preset) {
    db.ref('users/' + currentUser.username + '/avatarUrl').set('preset:' + preset).then(() => {
        toast('✅ Аватарка установлена');
        rCoins();
    });
};

window.chCoins = function(op) {
    const s = $('rs'); const a = Number($('ai').value);
    if (!s || s.value === '' || isNaN(a) || a <= 0) { toast('Выбери пользователя и сумму'); return; }
    const t = s.value;
    if (t === 'Филипп') { toast('Нельзя изменить баланс Филиппа'); return; }
    db.ref('users/' + t + '/coins').once('value').then(x => {
        let c = x.val() || 0;
        if (c === Infinity || c === "Infinity") { toast('Нельзя изменить ∞'); return; }
        c = op === 'add' ? c + a : c - a;
        if (c < 0) c = 0;
        db.ref('users/' + t + '/coins').set(c).then(() => { toast((op === 'add' ? '✅ +' : '❌ -') + a + '🐾 → ' + t); rCoins(); });
    });
};

// ============ ✨ rAbilities ============
window.rAbilities = function() {
    if (!currentUser) return;
    db.ref('users/' + currentUser.username).once('value').then(s => {
        const me = s.val() || {};
        const currentVip = getCurrentVipRole(me);
        let h = '<div class="divider">✨ ВОЗМОЖНОСТИ И ТЕМЫ</div>';
        h += '<div class="text-sm" style="margin-bottom:8px;">Что даёт каждая роль + её тема</div>';
        Object.entries(ROLES).forEach(([key, r]) => {
            const isCurrent = currentVip === key;
            const info = ROLE_ABILITIES[key];
            const theme = ROLE_THEMES[key];
            if (!info || !theme) return;
            h += `<div class="card${isCurrent ? ' card-glow' : ''}" style="margin-bottom:12px;">`;
            h += `<div class="theme-preview ${theme.cls}"><div class="theme-preview-label"><span class="theme-preview-swatch" style="background:rgba(255,255,255,0.6);"></span>${theme.label}</div><div class="theme-preview-desc">${theme.desc}</div></div>`;
            h += `<div class="row-between" style="margin-bottom:8px;"><div class="row" style="align-items:center;"><div>${r.img ? `<img src="${r.img}" style="width:48px;height:48px;image-rendering:pixelated;" onerror="this.outerHTML='<span style=\\'font-size:36px;\\'>${r.emoji}</span>'">` : `<span style="font-size:36px;">${r.emoji}</span>`}</div><div><div class="text-bold">${r.name}</div><div class="text-sm">${info.subtitle}</div></div></div>${isCurrent ? '<span class="badge badge-admin">АКТИВНА</span>' : ''}</div>`;
            h += `<div>${info.features.map(f => `<div class="ability-item"><div class="ability-icon">${f.icon}</div><div><div class="ability-name">${f.name}</div><div class="ability-desc">${f.desc}</div></div></div>`).join('')}</div>`;
            h += `</div>`;
        });
        $('feedContainer').innerHTML = h;
    });
};

// ============ 🛒 rShop (Магазин, без апгрейдера) ============
window.rShop = function() {
    db.ref('orders').once('value').then(s => {
        const o = s.val()?Object.values(s.val()):[];
        let h = '<div class="divider">🛒 Магазин за койны</div>';
        h+=`<div class="text-sm">💰 Баланс: <b>${fc(currentUser.coins)} 🐾</b></div>`;
        h+=`<div class="shop-item" style="border:2px solid var(--accent)"><div><div class="text-bold">🎰 Колесо фортуны</div><div class="text-sm">💰 100 🐾 • Призы: 1,5,10,100,200,300</div></div><button class="btn-orange" id="openWheel">🎰 Крутить</button></div>`;
        
        const SHOP_10X = [
            { name:"🌿 Золотая черемша", price:5000 },
            { name:"💎 Бриллиантовая котость", price:7000 },
            { name:"💜 Аметистовая котость", price:9000 },
            { name:"🔷 Синий бриллиант котость", price:10000 },
            { name:"🔴 Рубиновая котость", price:15000 },
            { name:"🟢 Бог котостей (зелёный свет)", price:25000 }
        ];
        
        SHOP_10X.forEach((item) => { 
            const ok = currentUser.coins===Infinity||currentUser.coins>=item.price; 
            h+=`<div class="shop-item"><div><div class="text-bold">${esc(item.name)}</div><div class="text-sm">💰 ${item.price} 🐾</div></div><button class="btn-sm btn-purple" onclick="window.buyItem('${ea(item.name)}',${item.price})" ${ok?'':'disabled'}>${ok?'Купить':'Не хватает'}</button></div>`; 
        });

        h+=`<button class="btn-sm btn-green" id="refreshShop" style="margin:8px 0;">🔄 Обновить</button>`;
        
        h+='<div class="divider">📦 Мои заказы</div>';
        const my = o.filter(x=>x.username===currentUser.username);
        if (!my.length) h+='<div class="empty-state">📭 Нет заказов</div>';
        else my.forEach(x => h+=`<div class="card" style="margin-bottom:4px;"><div class="row-between"><span>${esc(x.item)} (${x.price}🐾)</span><span class="status ${x.status==='pending'?'status-pending':x.status==='approved'?'status-done':'status-no'}">${x.status==='pending'?'⏳':x.status==='approved'?'✅':'❌'}</span></div></div>`);
        
        $('feedContainer').innerHTML = h;
        $('refreshShop').onclick = () => rShop();
        $('openWheel').onclick = () => { $('wheelOverlay').classList.remove('hidden'); drawWheel(); $('wheelResult').textContent = ''; $('wheelSpin').disabled = false; isSpinning = false; };
    });
};

// ============ ⚙️ rUpgrader (Отдельная вкладка) ============
window.rUpgrader = function() {
    let h = '<div class="divider">⚙️ АПГРЕЙДЕР КОТОСТЕЙ</div>';
    h += `<div class="card" style="background: #111; border: 2px solid #ff9800; text-align: center; padding: 20px;">
        <div style="position: relative; width: 280px; height: 280px; margin: 0 auto 20px;">
            <canvas id="upgradeWheelCanvas" width="280" height="280" style="border-radius: 50%; box-shadow: 0 0 20px rgba(255,152,0,0.3);"></canvas>
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: none;">
                <div id="upgradeChanceText" style="font-size: 28px; font-weight: 900; color: #a3e635;">0.00%</div>
                <div id="upgradeChanceLabel" style="font-size: 12px; color: #888;">НИЗКИЙ ШАНС</div>
            </div>
            <div id="upgradeArrow" style="position: absolute; bottom: -10px; left: 50%; transform: translateX(-50%); font-size: 30px; color: #ffd700; transition: transform 0.1s linear;">⬆️</div>
        </div>
        
        <div style="display: flex; gap: 10px; justify-content: center; margin-bottom: 15px;">
            <div style="flex: 1;">
                <div class="text-sm" style="margin-bottom: 5px;">Ставка</div>
                <select class="input-sm" id="upgradeBetSelect" style="width: 100%; background: #222; color: #fff; border: 1px solid #444; padding: 8px; border-radius: 8px;">
                    <option value="1000">1000 🐾</option>
                    <option value="5000">5000 🐾</option>
                    <option value="10000">10000 🐾</option>
                    <option value="20000">20000 🐾</option>
                </select>
            </div>
            <div style="flex: 1;">
                <div class="text-sm" style="margin-bottom: 5px;">Выигрыш</div>
                <select class="input-sm" id="upgradeWinSelect" style="width: 100%; background: #222; color: #fff; border: 1px solid #444; padding: 8px; border-radius: 8px;">
                    <option value="1000">1000 🐾</option>
                    <option value="5000">5000 🐾</option>
                    <option value="10000">10000 🐾</option>
                    <option value="20000">20000 🐾</option>
                </select>
            </div>
        </div>

        <button class="btn-gold" id="doUpgradeBtn" style="width: 100%; padding: 15px; font-weight: 900; font-size: 18px; border-radius: 12px; background: linear-gradient(135deg, #ffd700, #ff8c00); color: #000; border: none; cursor: pointer;">⚙️ ПРОКАЧАТЬ</button>
        <div class="text-sm" style="margin-top:8px; color:#ff5252;">При неудаче ставка сгорает!</div>
    </div>`;

    $('feedContainer').innerHTML = h;
    initUpgradeWheel();
};

// 🟢 ЛОГИКА КОЛЕСА
let upgradeWheelAngle = 0;
let upgradeAnimFrame = null;
let upgradeIsSpinning = false;

function initUpgradeWheel() {
    const canvas = document.getElementById('upgradeWheelCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const betSelect = document.getElementById('upgradeBetSelect');
    const winSelect = document.getElementById('upgradeWinSelect');
    const chanceText = document.getElementById('upgradeChanceText');
    const chanceLabel = document.getElementById('upgradeChanceLabel');
    const arrow = document.getElementById('upgradeArrow');
    const doBtn = document.getElementById('doUpgradeBtn');

    function updateChance() {
        const bet = parseInt(betSelect.value);
        const win = parseInt(winSelect.value);
        let chance = (bet / win) * 100;
        if (chance > 100) chance = 100;
        chanceText.textContent = chance.toFixed(2) + '%';
        if (chance < 30) chanceLabel.textContent = 'НИЗКИЙ ШАНС';
        else if (chance < 60) chanceLabel.textContent = 'СРЕДНИЙ ШАНС';
        else chanceLabel.textContent = 'ВЫСОКИЙ ШАНС';
        drawUpgradeWheel(ctx, canvas.width, chance);
    }

    betSelect.onchange = updateChance;
    winSelect.onchange = updateChance;
    updateChance();

    doBtn.onclick = () => {
        if (upgradeIsSpinning) return;
        const bet = parseInt(betSelect.value);
        const win = parseInt(winSelect.value);
        if (currentUser.coins !== Infinity && currentUser.coins < bet) {
            toast('❌ Недостаточно 🐾');
            return;
        }

        if (currentUser.coins !== Infinity) {
            db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins - bet);
            currentUser.coins -= bet;
        }

        upgradeIsSpinning = true;
        doBtn.disabled = true;
        doBtn.textContent = '⏳ КРУТИМ...';

        const chance = Math.min((bet / win) * 100, 100);
        const isWin = Math.random() * 100 < chance;
        
        const startAngle = upgradeWheelAngle;
        const totalRot = Math.PI * 2 * (5 + Math.random() * 3);
        const dur = 3000;
        const startTime = Date.now();

        function animate() {
            const p = Math.min((Date.now() - startTime) / dur, 1);
            const easeOut = 1 - Math.pow(1 - p, 3);
            upgradeWheelAngle = startAngle + totalRot * easeOut;
            arrow.style.transform = `translate(-50%, -50%) rotate(${upgradeWheelAngle}rad) translateY(130px)`;
            
            if (p < 1) {
                upgradeAnimFrame = requestAnimationFrame(animate);
            } else {
                upgradeIsSpinning = false;
                doBtn.disabled = false;
                doBtn.textContent = '⚙️ ПРОКАЧАТЬ';
                
                if (isWin) {
                    toast(`🎉 УСПЕХ! Ты выиграл ${win} 🐾!`);
                    if (currentUser.coins !== Infinity) {
                        db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins + win);
                        currentUser.coins += win;
                    }
                } else {
                    toast(`💥 НЕУДАЧА! Ставка ${bet} 🐾 сгорела.`);
                }
                rUpgrader();
            }
        }
        requestAnimationFrame(animate);
    };
}

function drawUpgradeWheel(ctx, size, chance) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 10;
    ctx.clearRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = '#222';
    ctx.fill();

    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (chance / 100) * 2 * Math.PI;
    
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = '#4ade80';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, endAngle, startAngle + 2 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.6, 0, 2 * Math.PI);
    ctx.fillStyle = '#111';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 100; i++) {
        const angle = (i / 100) * 2 * Math.PI - Math.PI / 2;
        const x1 = cx + Math.cos(angle) * (r - 5);
        const y1 = cy + Math.sin(angle) * (r - 5);
        const x2 = cx + Math.cos(angle) * r;
        const y2 = cy + Math.sin(angle) * r;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
}

// Заглушки для старых вызовов (чтобы ничего не сломалось)
window.pickUpgradeItem = function() {};
window.doUpgrade = function() {};