// ============================================================
// 16-cases.js — Кейсы за звёзды ⭐ (Рулетка)
// ============================================================

window.CASES_DATA = {
        'doon-case': {
        name: 'ДОН-КЕЙС',
        price: 5000, // Цена за открытие
        imgClosed: 'doon-case.png', // Картинка самого кейса (если нет, покажет 🎁)
        imgOpen: 'doon-case.png',
        drops: [
            { id: 'katana', name: 'Катана', img: 'katana.png', chance: 55, price: 2500 },
            { id: 'm9', name: 'M9', img: 'm-9.png', chance: 30, price: 4500 },
            { id: 'babochka', name: 'Бабочка', img: 'babochka.png', chance: 11, price: 6000 },
            { id: 'kukri', name: 'Кукри', img: 'kurki.png', chance: 4, price: 7000 }
        ]
    },
    'b-case': {
        name: 'Б-КЕЙС',
        price: 150,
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
    'polk-case': {
        name: 'ПОЛК-КЕЙС',
        price: 150, 
        imgClosed: 'kays.png',
        imgOpen: 'kays.png',
        drops: [
            { id: 'kosa', name: 'Коса', img: 'kosa.png', chance: 60, price: 70 },
            { id: 'skorpion', name: 'Скорпион', img: 'skorpion.png', chance: 20, price: 90 },
            { id: 'kerambit', name: 'Керамбит', img: 'kerambit.png', chance: 15, price: 150 },
            { id: 'fang', name: 'Фэнг', img: 'fang.png', chance: 5, price: 500 }
        ]
    },
    'all-or-nothing': {
        name: 'ВСЁ ИЛИ НИЧЕГО',
        price: 300, 
        imgClosed: 'nichego.png',
        imgOpen: 'vse.jpg',
        drops: [
            { id: 'nothing', name: 'НИЧЕГО', img: 'ничего.png', chance: 85, price: 0 },
            { id: 'stars_1000', name: '1000 ⭐', img: 'vse.jpg', chance: 15, price: 1000 }
        ]
    },
    'free-case': {
        name: 'ФРИ-КЕЙС',
        price: 0,
        isFree: true, // Флаг для кулдауна
        imgClosed: 'free.png',
        imgOpen: 'free.png',
        drops: [
            { id: 'kunai', name: 'Кунай', img: 'kynai.png', chance: 70, price: 20 },
            { id: 'topor', name: 'Топор', img: 'topor.png', chance: 25, price: 50 },
            { id: 'dj', name: 'Джкомандо', img: 'dj.png', chance: 4, price: 300 },
            { id: 'free_stars', name: '1 ⭐', img: null, chance: 1, price: 1 } // Бонусный 1%
        ]
    }
};

window.rCases = function() {
    if (!currentUser) return;

    Promise.all([
        db.ref('users/' + currentUser.username + '/stars').once('value'),
        db.ref('users/' + currentUser.username + '/lastFreeCaseTime').once('value')
    ]).then(([starsSnap, timeSnap]) => {
        const myStars = starsSnap.val() || 0;
        const lastFree = timeSnap.val() || 0;
        
        // Проверка кулдауна фри-кейса
        const now = Date.now();
        const cooldown = 24 * 60 * 60 * 1000;
        const freeLeft = lastFree + cooldown - now;
        const freeReady = freeLeft <= 0;

        let h = '<div class="divider">🎁 КЕЙСЫ ЗА ЗВЁЗДЫ</div>';
        
        h += `<div class="card" style="background: linear-gradient(135deg, #1a1a2e, #16213e); color: white; text-align: center; padding: 15px;">
            <div style="font-size: 20px; font-weight: 800; color: #ffd700;">⭐ Твой баланс: ${myStars} звёзд</div>
            <div class="text-sm" style="margin-top: 5px; opacity: 0.8;">Играй в Полигон, чтобы заработать больше!</div>
        </div>`;

        h += '<div style="display: grid; grid-template-columns: 1fr; gap: 10px; margin-top: 15px;">';
        
        Object.entries(CASES_DATA).forEach(([id, c]) => {
            let canBuy = false;
            let btnText = '';
            let btnStyle = '';

            if (c.isFree) {
                canBuy = freeReady;
                if (freeReady) {
                    btnText = 'Забрать бесплатно';
                    btnStyle = 'btn-gold';
                } else {
                    const leftH = Math.floor(freeLeft / 3600000);
                    const leftM = Math.floor((freeLeft % 3600000) / 60000);
                    btnText = `⏳ Доступно через ${leftH}ч ${leftM}м`;
                    btnStyle = '';
                }
            } else {
                canBuy = myStars >= c.price;
                btnText = `Открыть за ${c.price} ⭐`;
                btnStyle = canBuy ? 'btn-gold' : '';
            }

            h += `<div class="card" style="text-align: center; padding: 20px; position: relative; overflow: hidden;">
                <img src="${c.imgClosed}" style="width: 160px; height: 160px; object-fit: contain; margin-bottom: 10px; filter: drop-shadow(0 0 15px rgba(255,0,0,0.5));" onerror="this.outerHTML='<div style=\\'font-size:100px;\\'>🎁</div>'">
                <div class="text-bold" style="font-size: 20px; margin-bottom: 5px;">${c.name}</div>
                
                <div class="text-sm" style="color: var(--text2); margin-bottom: 10px;">
                    ${c.drops.map(d => `${d.name} (${d.chance}%)`).join(' • ')}
                </div>

                <button class="btn-sm ${btnStyle}" 
                    onclick="window.buyCase('${id}')" 
                    ${canBuy ? '' : 'disabled style="opacity:0.5; background:#555;"'}>
                    ${btnText}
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

    // Логика для фри-кейса
    if (c.isFree) {
        db.ref('users/' + currentUser.username + '/lastFreeCaseTime').once('value').then(timeSnap => {
            const lastTime = timeSnap.val() || 0;
            const now = Date.now();
            const cooldown = 24 * 60 * 60 * 1000;
            
            if (now - lastTime < cooldown) {
                const leftMs = cooldown - (now - lastTime);
                const leftH = Math.floor(leftMs / 3600000);
                const leftM = Math.floor((leftMs % 3600000) / 60000);
                return toast(`⏳ Фри-кейс будет доступен через ${leftH}ч ${leftM}м`);
            }
            
            openCaseLogic(c, caseId);
        });
        return;
    }

    // Логика для платных кейсов
    db.ref('users/' + currentUser.username + '/stars').once('value').then(snap => {
        const myStars = snap.val() || 0;
        if (myStars < c.price) { toast('❌ Недостаточно звёзд!'); return; }

        if (!confirm(`Открыть ${c.name} за ${c.price} ⭐?`)) return;

        db.ref('users/' + currentUser.username + '/stars').set(myStars - c.price).then(() => {
            openCaseLogic(c, caseId);
        });
    });
};

// Вспомогательная функция для запуска рулетки
function openCaseLogic(c, caseId) {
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
    const winnerIndex = 50; 
    let trackHtml = '';

    for (let i = 0; i < totalItems; i++) {
        let item = (i === winnerIndex) ? wonItem : c.drops[Math.floor(Math.random() * c.drops.length)];
        const imgSrc = item.img ? item.img : '';
        const imgHtml = imgSrc 
            ? `<img src="${imgSrc}" onerror="this.outerHTML='<div style=\\'font-size:30px;\\'>🎁</div>'">` 
            : `<div style="font-size:40px;">⭐</div>`;

        trackHtml += `
            <div class="case-roulette-item" data-index="${i}">
                ${imgHtml}
                <div class="item-name">${item.name}</div>
            </div>
        `;
    }
    track.innerHTML = trackHtml;

    const itemWidth = 120;
    const containerWidth = 340;
    const centerOffset = containerWidth / 2;
    const itemCenter = 50;
    const targetX = (winnerIndex * itemWidth) + itemCenter - centerOffset;
    const randomOffset = (Math.random() * 80) - 40; 
    const finalX = targetX + randomOffset;

    setTimeout(() => {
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
                
                // Выдача награды
                if (wonItem.id === 'free_stars' || wonItem.id === 'stars_1000') {
                    const amount = wonItem.id === 'stars_1000' ? 1000 : 1;
                    db.ref('users/' + currentUser.username + '/stars').once('value').then(s => {
                        const curStars = s.val() || 0;
                        db.ref('users/' + currentUser.username + '/stars').set(curStars + amount);
                    });
                } 
                else if (wonItem.id === 'nothing') {
                    // Ничего
                }
                else {
                    db.ref('users/' + currentUser.username + '/inventory/items/' + wonItem.id).transaction(cnt => (cnt || 0) + 1);
                }
                
                // Записываем время открытия (для фри-кейса)
                if (c.isFree) {
                    db.ref('users/' + currentUser.username + '/lastFreeCaseTime').set(Date.now());
                }

                addAuditLog('case_open', currentUser.username, c.price);
                rCases();
            };
        }, 4000);
    }, 50);
}
// Начисляем 1 снежинку за открытие кейса
db.ref('users/' + currentUser.username + '/snowflakes').transaction(s => (s || 0) + 1);