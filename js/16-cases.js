// ============================================================
// 16-cases.js — Кейсы за звёзды ⭐ (Анимация Standoff)
// ============================================================
// ============================================================
// 16-cases.js — Кейсы за звёзды ⭐
// ============================================================

window.CASES_DATA = {
    'b-case': {
        name: 'Б-КЕЙС',
        price: 100,
        imgClosed: 'b-кейсс закрыт.png',
        imgOpen: 'b-кейс2.png',
        drops: [
            { id: 'ыыы_нож', name: 'ЫЫЫ-ножик', img: 'ы нож.png', chance: 60, price: 50 },
            { id: 'bee_нож', name: 'bee-нож', img: 'bee-нож.png', chance: 20, price: 70 },
            { id: 'серп', name: 'Серп', img: 'серп.png', chance: 16, price: 110 },
            { id: 'v_нож', name: 'V-нож', img: 'v-нож.png', chance: 3, price: 300 },
            { id: 'котонож', name: 'Котониж', img: 'koto-нож.png', chance: 1, price: 1000 }
        ]
    },
    // 👇 НОВЫЙ КЕЙС
    'polk-case': {
        name: 'ПОЛК-КЕЙС',
        price: 120, // Цену поставил 300 звезд (можешь поменять в коде)
        imgClosed: 'kays.png',
        imgOpen: 'kays.png',
        drops: [
            { id: 'kosa', name: 'Коса', img: 'kosa.png', chance: 60, price: 70 },
            { id: 'skorpion', name: 'Скорпион', img: 'skorpion.png', chance: 20, price: 90 },
            { id: 'kerambit', name: 'Керамбит', img: 'kerambit.png', chance: 15, price: 150 },
            { id: 'fang', name: 'Фэнг', img: 'fang.png', chance: 5, price: 500 }
        ]
    }
};

// ... (функции rCases и buyCase остаются без изменений, они автоматически подхватят новый кейс)

window.rCases = function() {
    if (!currentUser) return;

    db.ref('users/' + currentUser.username + '/stars').once('value').then(snap => {
        const myStars = snap.val() || 0;

        let h = '<div class="divider">🎁 КЕЙСЫ ЗА ЗВЁЗДЫ</div>';
        
        h += `<div class="card" style="background: linear-gradient(135deg, #1a1a2e, #16213e); color: white; text-align: center; padding: 15px;">
            <div style="font-size: 20px; font-weight: 800; color: #ffd700;">⭐ Твой баланс: ${myStars} звёзд</div>
            <div class="text-sm" style="margin-top: 5px; opacity: 0.8;">Играй в Полигон, чтобы заработать больше!</div>
        </div>`;

        h += '<div style="display: grid; grid-template-columns: 1fr; gap: 10px; margin-top: 15px;">';
        
        Object.entries(CASES_DATA).forEach(([id, c]) => {
            const canBuy = myStars >= c.price;
            h += `<div class="card" style="text-align: center; padding: 20px; position: relative; overflow: hidden;">
                <img src="${c.imgClosed}" style="width: 160px; height: 160px; object-fit: contain; margin-bottom: 10px; filter: drop-shadow(0 0 15px rgba(255,0,0,0.5));" onerror="this.outerHTML='<div style=\\'font-size:100px;\\'>🎁</div>'">
                <div class="text-bold" style="font-size: 20px; margin-bottom: 5px;">${c.name}</div>
                
                <div class="text-sm" style="color: var(--text2); margin-bottom: 10px;">
                    ${c.drops.map(d => `${d.name} (${d.chance}%)`).join(' • ')}
                </div>

                <button class="btn-sm ${canBuy ? 'btn-gold' : ''}" 
                    onclick="window.buyCase('${id}')" 
                    ${canBuy ? '' : 'disabled style="opacity:0.5; background:#555;"'}>
                    Открыть за ${c.price} ⭐
                </button>
            </div>`;
        });
        h += '</div>';

        $('feedContainer').innerHTML = h;
    });
};

window.buyCase = function(caseId) {
    const c = CASES_DATA[caseId];
    if (!c) return;

    db.ref('users/' + currentUser.username + '/stars').once('value').then(snap => {
        const myStars = snap.val() || 0;
        if (myStars < c.price) { toast('❌ Недостаточно звёзд!'); return; }

        if (!confirm(`Открыть ${c.name} за ${c.price} ⭐?`)) return;

        db.ref('users/' + currentUser.username + '/stars').set(myStars - c.price).then(() => {
            const rand = Math.random() * 100;
            let cumulative = 0;
            let wonItem = c.drops[0];

            for (const drop of c.drops) {
                cumulative += drop.chance;
                if (rand <= cumulative) {
                    wonItem = drop;
                    break;
                }
            }

            const overlay = $('caseOverlay');
            $('caseTitle').textContent = `ОТКРЫТИЕ ${c.name}`;
            $('caseHint').textContent = '';
            $('casePrize').textContent = '';
            
            let bodyHtml = `
                <div class="case-roulette-wrap">
                    <div class="case-roulette-pointer"></div>
                    <div class="case-roulette-track" id="rouletteTrack"></div>
                </div>
                <button class="btn-gold" id="closeCaseBtn" style="display:none; margin-top:20px; padding:10px 30px; border-radius:20px;">Забрать</button>
            `;
            $('caseBody').innerHTML = bodyHtml;
            overlay.classList.remove('hidden');

            const track = $('rouletteTrack');
            const totalItems = 60;
            const winnerIndex = 50; // Победный элемент
            let trackHtml = '';

            for (let i = 0; i < totalItems; i++) {
                let item = (i === winnerIndex) ? wonItem : c.drops[Math.floor(Math.random() * c.drops.length)];
                const imgSrc = item.img ? item.img : '';
                const imgHtml = imgSrc 
                    ? `<img src="${imgSrc}" onerror="this.outerHTML='<div style=\\'font-size:30px;\\'>🎁</div>'">` 
                    : `<div style="font-size:40px;">🐾</div>`;

                trackHtml += `
                    <div class="case-roulette-item" data-index="${i}">
                        ${imgHtml}
                        <div class="item-name">${item.name}</div>
                    </div>
                `;
            }
            track.innerHTML = trackHtml;

            // Фиксированная ширина одного элемента в CSS (100px) + отступы (10+10) = 120px
            const itemWidth = 120;
            // Ширина самого контейнера (у нас в CSS max-width: 340px)
            const containerWidth = 340;
            // Центр контейнера (170px)
            const centerOffset = containerWidth / 2;
            // Позиция центра элемента (элемент шириной 100px, центр = 50px)
            const itemCenter = 50;

            // Насколько сдвинуть ленту, чтобы центр победного элемента совпал с центром контейнера
            const targetX = (winnerIndex * itemWidth) + itemCenter - centerOffset;
            
            // Плюс небольшое случайное отклонение (чтобы остановка была не идеально ровной)
            const randomOffset = (Math.random() * 80) - 40; 
            const finalX = targetX + randomOffset;

            setTimeout(() => {
                // Прокрутка 4 секунды
                track.style.transition = 'transform 4s cubic-bezier(0.1, 0.7, 0.1, 1)';
                track.style.transform = `translateX(-${finalX}px)`;

                setTimeout(() => {
                    const winnerEl = document.querySelector(`.case-roulette-item[data-index="${winnerIndex}"]`);
                    if (winnerEl) winnerEl.classList.add('winner');

                    $('casePrize').innerHTML = `<div style="font-size: 24px; color: #4caf50; font-weight: 900; margin-top: 10px;">ВЫПАЛО:</div>
                                                <div style="font-size: 28px; font-weight: 900; color: #ffd700; margin-top: 5px;">${wonItem.name}</div>`;
                    
                    const btn = $('closeCaseBtn');
                    btn.style.display = 'block';
                    btn.onclick = () => {
                        overlay.classList.add('hidden');
                        if (wonItem.id !== 'coins_10') {
                            db.ref('users/' + currentUser.username + '/inventory/items/' + wonItem.id).transaction(cnt => (cnt || 0) + 1);
                        }
                        addAuditLog('case_open', currentUser.username, c.price);
                        rCases(); // Обновляем баланс
                    };
                }, 4000);
            }, 50);
        });
    });
};