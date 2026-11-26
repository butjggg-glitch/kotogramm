// ============================================================
// 15-polygon.js — Полигон на реакцию (звёзды ⭐)
// ============================================================

// Глобальные переменные для полигона
window.polygonActive = false;
window.polygonStars = 0;
window.polygonHits = 0;
window.polygonMisses = 0;
window.polygonTimeout = null;
window.polygonTargetTimeout = null;

window.rPolygon = function() {
    if (!currentUser) return;

    // Останавливаем старые таймеры при перезаходе
    if (window.polygonTimeout) clearTimeout(window.polygonTimeout);
    if (window.polygonTargetTimeout) clearTimeout(window.polygonTargetTimeout);
    window.polygonActive = false;

    // Загружаем звёзды из БД
    db.ref('users/' + currentUser.username + '/stars').once('value').then(snap => {
        const stars = snap.val() || 0;

        let h = '<div class="divider">🎯 ПОЛИГОН РЕАКЦИИ</div>';

        h += `<div class="polygon-stats">
            <div><div class="num" id="polyStars">${stars}</div><div class="lbl">⭐ Звёзды</div></div>
            <div><div class="num" id="polyHits">0</div><div class="lbl">🎯 Попадания</div></div>
            <div><div class="num" id="polyMisses">0</div><div class="lbl">❌ Промахи</div></div>
            <div><div class="num" id="polyScore">0</div><div class="lbl">🏆 Очки</div></div>
        </div>`;

        h += `<div class="card" style="padding:10px;">
            <div class="text-sm" style="margin-bottom:8px;">
                Успей кликнуть по мишени за <b>0.5 сек</b>!<br>
                Каждое попадание = <b>+1 ⭐</b>. Следующая мишень через 1 сек.
            </div>
            <div class="polygon-arena" id="polygonArena">
                <div class="polygon-overlay" id="polygonOverlay">
                    <div style="font-size:48px;">🎯</div>
                    <div>Нажми «СТАРТ», чтобы начать</div>
                </div>
            </div>
            <button class="polygon-start-btn" id="polygonStartBtn" style="margin-top:10px;">▶️ СТАРТ</button>
        </div>`;

        h += '<div class="divider">📖 КАК ИГРАТЬ</div>';
        h += `<div class="card">
            <div class="text-sm">1. Нажми «СТАРТ» — появится мишень.</div>
            <div class="text-sm">2. У тебя есть <b>0.5 секунды</b>, чтобы по ней кликнуть.</div>
            <div class="text-sm">3. Попал — <b>+1 ⭐</b>, промахнулся — минус очки.</div>
            <div class="text-sm">4. Следующая мишень появится через <b>1 секунду</b>.</div>
            <div class="text-sm" style="margin-top:6px; color:var(--accent);">Звёзды можно будет обменять на кейсы (скоро)!</div>
        </div>`;

        $('feedContainer').innerHTML = h;
        $('polygonStartBtn').onclick = startPolygon;
    });
};

window.startPolygon = function() {
    if (window.polygonActive) return;

    const arena = $('polygonArena');
    const overlay = $('polygonOverlay');
    const startBtn = $('polygonStartBtn');
    if (!arena || !startBtn) return;

    window.polygonActive = true;
    window.polygonHits = 0;
    window.polygonMisses = 0;
    window.polygonStars = parseInt($('polyStars').textContent) || 0;

    if (overlay) overlay.style.display = 'none';
    startBtn.disabled = true;
    startBtn.textContent = '🎯 ИГРА ИДЁТ...';

    // Убираем старые мишени
    arena.querySelectorAll('.polygon-target').forEach(el => el.remove());

    spawnPolygonTarget();
};

window.spawnPolygonTarget = function() {
    if (!window.polygonActive) return;
    const arena = $('polygonArena');
    if (!arena) return;

    // Убираем старые мишени
    arena.querySelectorAll('.polygon-target').forEach(el => el.remove());

    const target = document.createElement('div');
    target.className = 'polygon-target';
    target.innerHTML = '🎯';

    // Случайная позиция с отступом 10% от краёв
    const maxX = arena.clientWidth - 60;
    const maxY = arena.clientHeight - 60;
    const x = Math.random() * (maxX - 60) + 60;
    const y = Math.random() * (maxY - 60) + 60;

    target.style.left = x + 'px';
    target.style.top = y + 'px';

    // Клик по мишени
    target.onclick = (e) => {
        e.stopPropagation();
        if (!window.polygonActive) return;

        // Попадание
        window.polygonHits++;
        window.polygonStars++;
        showPolygonFloat(arena, x, y, '+1 ⭐');

        // Обновляем статистику
        updatePolygonStats();

        // Сохраняем звёзды в БД
        db.ref('users/' + currentUser.username + '/stars').set(window.polygonStars);

        // Убираем мишень и ждём 1 сек
        target.remove();
        if (window.polygonTargetTimeout) clearTimeout(window.polygonTargetTimeout);
        window.polygonTargetTimeout = setTimeout(spawnPolygonTarget, 1000);
    };

    arena.appendChild(target);

    // Таймер: мишень исчезает через 0.5 сек
    if (window.polygonTimeout) clearTimeout(window.polygonTimeout);
    window.polygonTimeout = setTimeout(() => {
        if (!window.polygonActive) return;
        target.remove();
        window.polygonMisses++;
        updatePolygonStats();

        // Следующая мишень через 1 сек
        if (window.polygonTargetTimeout) clearTimeout(window.polygonTargetTimeout);
        window.polygonTargetTimeout = setTimeout(spawnPolygonTarget, 1000);
    }, 500);
};

window.showPolygonFloat = function(arena, x, y, text) {
    const el = document.createElement('div');
    el.className = 'polygon-hit';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    arena.appendChild(el);
    setTimeout(() => el.remove(), 800);
};

window.updatePolygonStats = function() {
    const hitsEl = $('polyHits');
    const missesEl = $('polyMisses');
    const starsEl = $('polyStars');
    const scoreEl = $('polyScore');

    if (hitsEl) hitsEl.textContent = window.polygonHits;
    if (missesEl) missesEl.textContent = window.polygonMisses;
    if (starsEl) starsEl.textContent = window.polygonStars;

    // Очки = попадания * 10 - промахи * 2
    const score = Math.max(0, window.polygonHits * 10 - window.polygonMisses * 2);
    if (scoreEl) scoreEl.textContent = score;
};

// Останавливаем полигон при уходе с вкладки (нужно добавить в switchTab)
window.stopPolygon = function() {
    window.polygonActive = false;
    if (window.polygonTimeout) clearTimeout(window.polygonTimeout);
    if (window.polygonTargetTimeout) clearTimeout(window.polygonTargetTimeout);
    const arena = $('polygonArena');
    if (arena) arena.querySelectorAll('.polygon-target').forEach(el => el.remove());
};