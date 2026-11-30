// ============================================================
// 12-events.js — Ивенты (Дед Мороз) и Голосование
// ============================================================

let currentEvent = null;
let eventsListener = null;
let eventTickInterval = null;
let autoEventCheckInterval = null;

window.listenEvents = function() {
    if (autoEventCheckInterval) clearInterval(autoEventCheckInterval);
    
    autoEventCheckInterval = setInterval(() => {
        if (!currentUser) return;
        
        // Проверяем активный ивент
        db.ref('events/active').once('value').then(s => {
            const ev = s.val();
            if (ev && ev.status !== 'ended') return;
            
            // Проверяем голосование
            db.ref('events/voting').once('value').then(vSnap => {
                const v = vSnap.val();
                
                // Если голосование активно, но время вышло — завершаем его
                if (v && v.active) {
                    if (Date.now() > v.endTime) {
                        let maxVotes = -1;
                        let winner = 'santa_gifts';
                        Object.entries(v.votes).forEach(([opt, count]) => {
                            if (count > maxVotes) { maxVotes = count; winner = opt; }
                        });
                        db.ref('events/voting').update({ active: false });
                        startSpecificEvent(winner);
                    }
                    return; // Если голосование идет, новый ивент не запускаем
                }

                // Проверяем время последнего ивента
                db.ref('events/lastEventTime').once('value').then(timeSnap => {
                    const lastTime = timeSnap.val() || 0;
                    const now = Date.now();
                    const waitTime = 1200000; // 20 минут
                    
                    if (now - lastTime > waitTime) {
                        if (Math.random() < 0.5) startEventVoting();
                        else startRandomEvent();
                    }
                });
            });
        });
    }, 1000);
};

// Запуск голосования
window.startEventVoting = function() {
    db.ref('events/active').once('value').then(s => {
        if (s.exists() && s.val().status !== 'ended') return;
        
        db.ref('events/voting').set({
            active: true,
            endTime: Date.now() + 60000,
            options: ['santa_gifts', 'killer_chest', 'meteor_shower'],
            votes: { santa_gifts: 0, killer_chest: 0, meteor_shower: 0 }
        });
        
        db.ref('messages').push({ 
            username: '📢 SYSTEM', 
            text: '🗳️ ГОЛОСОВАНИЕ! Какой ивент запустить? Перейдите во вкладку «Ивенты» и сделайте выбор!', 
            timestamp: firebase.database.ServerValue.TIMESTAMP, 
            isSystem: true 
        });
    });
};

window.startSpecificEvent = function(type) {
    db.ref('events/lastEventTime').set(Date.now());
    db.ref('events/voting').update({ active: false });

    const ev = {
        type: type,
        status: 'waiting',
        startTime: Date.now(),
        endTime: Date.now() + 60000, 
        participants: {}
    };
    db.ref('events/active').set(ev);
    db.ref('events/lastType').set(type);
    
    const msg = type === 'santa_gifts' ? '🎅 ВНИМАНИЕ! Дед Мороз сбросил подарки! Успей поймать их!' : '🎁 ВНИМАНИЕ! На карте появился «Сундук Убийца»!';
    db.ref('messages').push({ username: '📢 SYSTEM', text: msg, timestamp: firebase.database.ServerValue.TIMESTAMP, isSystem: true });
};

window.startRandomEvent = function() {
    db.ref('events/active').once('value').then(s => {
        if (s.exists() && s.val().status !== 'ended') return;
        
        db.ref('events/lastType').once('value').then(typeSnap => {
            const lastType = typeSnap.val();
            const types = ['killer_chest', 'santa_gifts', 'killer_lighthouse', 'minesweeper'];
            let nextType = types[Math.floor(Math.random() * types.length)];
            if (nextType === lastType) nextType = types[(types.indexOf(nextType) + 1) % types.length];
            
            startSpecificEvent(nextType);
        });
    });
};

window.forceStartEvent = function() {
    db.ref('events/active').remove().then(() => {
        db.ref('events/voting').remove();
        startRandomEvent();
        toast('🚀 Ивент запущен!');
    });
};

window.rEvents = function() {
    if (eventsListener) db.ref('events/active').off('value', eventsListener);
    if (eventTickInterval) { clearInterval(eventTickInterval); eventTickInterval = null; }

    let currentVoteState = null;
    let currentEventState = null;
    let isResolvingVote = false;

    function renderEventsUI() {
        // 1. Если активно голосование
        if (currentVoteState && currentVoteState.active) {
            
            // Проверяем, не вышло ли время
            if (Date.now() > currentVoteState.endTime) {
                if (!isResolvingVote) {
                    isResolvingVote = true;
                    let maxVotes = -1;
                    let winner = 'santa_gifts';
                    Object.entries(currentVoteState.votes).forEach(([opt, count]) => {
                        if (count > maxVotes) { maxVotes = count; winner = opt; }
                    });
                    db.ref('events/voting').update({ active: false }).then(() => {
                        startSpecificEvent(winner);
                        isResolvingVote = false;
                    });
                }
                return; 
            }

            let h = '<div class="divider">🗳️ ГОЛОСОВАНИЕ ЗА ИВЕНТ</div>';
            h += `<div class="card" style="text-align:center; padding:20px; background:linear-gradient(135deg, #1a1a2e, #16213e); color:white;">`;
            h += `<div style="font-size:30px; margin-bottom:10px;">🎅 vs 🎁</div>`;
            h += `<div class="text-bold" style="margin-bottom:10px;">Какой ивент запустить?</div>`;
            
            const timeLeft = Math.max(0, Math.ceil((currentVoteState.endTime - Date.now()) / 1000));
            h += `<div class="vote-timer" style="font-size:20px; font-weight:900; color:#ffd700; margin-bottom:15px;">⏳ ${timeLeft} сек</div>`;
            
            currentVoteState.options.forEach(opt => {
                let name = opt === 'santa_gifts' ? '🎅 Дед Мороз' : (opt === 'killer_chest' ? '🎁 Сундук' : '☄️ Метеор');
                h += `<button class="btn-sm btn-purple vote-btn" data-vote="${opt}" style="width:100%; margin-bottom:5px; padding:10px;">${name} (${currentVoteState.votes[opt] || 0})</button>`;
            });
            
            h += `</div>`;
            $('feedContainer').innerHTML = h;
            
            document.querySelectorAll('.vote-btn').forEach(btn => {
                btn.onclick = () => {
                    const vote = btn.dataset.vote;
                    db.ref('events/voting/votes/' + vote).transaction(vc => (vc || 0) + 1);
                    toast('✅ Твой голос учтен!');
                };
            });
            return; 
        }

        // 2. Если голосования нет, показываем ивент
        const ev = currentEventState;
        db._eventsCache = ev;
        const now = Date.now();
        
        let h = '<div class="divider">🎉 ГЛОБАЛЬНЫЕ ИВЕНТЫ</div>';
        
        if (currentUser && currentUser.username === 'Филипп') {
            h += `<div class="card" style="background: #333; text-align: center;"><button class="btn-sm btn-red" onclick="window.forceStartEvent()">🛠️ ТЕСТ: Запустить ивент</button></div>`;
        }

        if (!ev || ev.status === 'ended') {
            h += `<div class="card" style="text-align: center; padding: 40px;">
                <div style="font-size: 40px; margin-bottom: 10px;">⏳</div>
                <div class="text-bold">Следующий ивент скоро...</div>
                <div class="text-sm">Ивенты проходят каждые 20 минут!</div>
            </div>`;
            $('feedContainer').innerHTML = h;
            return;
        }
        
        // --- СУНДУК ---
        if (ev.type === 'killer_chest') {
            if (ev.status === 'waiting') {
                h += `<div class="card" style="background: linear-gradient(135deg, #ffd700, #ff8c00); color: #000; text-align: center; padding: 30px;">
                    <div style="font-size: 80px; margin-bottom: 10px;">🧰</div>
                    <div class="text-bold" style="font-size: 24px;">СУНДУК УБИЙЦА</div>
                    <div style="font-size: 16px; margin-top: 10px;">Откроется через</div>
                    <div class="event-timer-text" style="font-size: 30px; font-weight: 900; margin-top: 15px;">⏳ ${Math.ceil((ev.endTime - now)/1000)} сек</div>
                </div>`;
            } else if (ev.status === 'active') {
                const items = ev.loot || [];
                const myTaken = ev.taken || {};
                h += `<div class="divider">🎁 СУНДУК ОТКРЫТ!</div><div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;">`;
                items.forEach((item, index) => {
                    if (myTaken[index] && myTaken[index] !== currentUser.username) {
                        h += `<div class="card" style="text-align:center; opacity:0.3; padding:4px;">${item.emoji}</div>`;
                    } else if (myTaken[index] === currentUser.username) {
                        h += `<div class="card" style="text-align:center; border: 2px solid #4caf50; padding:4px;">✅</div>`;
                    } else {
                        h += `<div class="card loot-item" data-index="${index}" style="text-align:center; cursor: pointer; border: 2px solid #ffd700; padding:4px; background:#2a2a3a;"><div style="font-size: 20px;">${item.emoji}</div><div class="text-sm" style="color: #4caf50; font-size:10px;">+${item.price}</div></div>`;
                    }
                });
                h += `</div>`;
                setTimeout(() => {
                    document.querySelectorAll('.loot-item').forEach(el => {
                        el.onclick = () => {
                            const idx = el.dataset.index;
                            db.ref(`events/active/taken/${idx}`).transaction(t => t === null ? currentUser.username : t).then(res => {
                                if (res.committed) {
                                    const item = items[idx];
                                    if (currentUser.coins !== Infinity) { currentUser.coins += item.price; db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins); }
                                    addAuditLog('event_chest_loot', currentUser.username, item.price);
                                    toast(`🎉 Ты забрал: ${item.name} (+${item.price}🐾)`);
                                } else toast('❌ Уже забрали!');
                            });
                        };
                    });
                }, 50);
            }
        }

        // --- ДЕД МОРОЗ (ПОДАРКИ) ---
        else if (ev.type === 'santa_gifts') {
            if (ev.status === 'waiting') {
                h += `<div class="card" style="background: linear-gradient(135deg, #b71c1c, #c62828); color: white; text-align: center; padding: 30px; border: 3px solid #ffd700; border-radius: 16px;">
                    <div style="font-size: 80px; margin-bottom: 10px; animation: float 2s infinite;">🎅</div>
                    <div class="text-bold" style="font-size: 24px;">ДЕД МОРОЗ ЕДЕТ!</div>
                    <div style="font-size: 14px; margin-top: 10px;">Приготовься ловить подарки!</div>
                    <div class="event-timer-text" style="font-size: 30px; font-weight: 900; margin-top: 15px; color: #ffd700;">⏳ ${Math.ceil((ev.endTime - now)/1000)} сек</div>
                </div>`;
            } else if (ev.status === 'active') {
                const gifts = ev.gifts || {};
                h += `<div class="divider">🎁 ЛОВИ ПОДАРКИ!</div>
                <div id="giftsContainer" style="position:relative; width:100%; height:400px; background: linear-gradient(180deg, #0a1428 0%, #1e3462 100%); border-radius:12px; overflow:hidden; border:2px solid #ffd700; box-shadow: inset 0 0 30px rgba(0,0,0,0.8);">
                    <div style="position:absolute; inset:0; background-image: radial-gradient(white 1px, transparent 1px); background-size: 50px 50px; opacity:0.2; pointer-events:none;"></div>`;
                
                Object.entries(gifts).forEach(([id, g]) => {
                    if (!g.taken) {
                        h += `<div class="gift-item" data-id="${id}" style="position:absolute; left:${g.x}%; top:${g.y}%; font-size:50px; cursor:pointer; filter: drop-shadow(0 0 10px rgba(255,215,0,0.5));" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'">${g.emoji}</div>`;
                    }
                });
                h += `</div>`;
                
                setTimeout(() => {
                    document.querySelectorAll('.gift-item').forEach(el => {
                        const initialTop = parseFloat(el.style.top);
                        const duration = 30000;
                        const startTime = Date.now();
                        const speed = (450 - initialTop) / duration;

                        function fall() {
                            if (!el.parentNode) return;
                            const elapsed = Date.now() - startTime;
                            const currentTop = initialTop + (speed * elapsed);
                            
                            if (currentTop > 450 || elapsed > duration) {
                                el.style.display = 'none';
                            } else {
                                el.style.top = currentTop + 'px';
                                requestAnimationFrame(fall);
                            }
                        }
                        requestAnimationFrame(fall);
                    });

                    document.querySelectorAll('.gift-item').forEach(el => {
                        el.onclick = () => {
                            const id = el.dataset.id;
                            db.ref(`events/active/gifts/${id}`).transaction(t => t && !t.taken ? { ...t, taken: currentUser.username } : t).then(res => {
                                if (res.committed) {
                                    const gift = res.snapshot.val();
                                    if (gift.type === 'coins') {
                                        if (currentUser.coins !== Infinity) { currentUser.coins += gift.amount; db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins); }
                                    } else if (gift.type === 'stars') {
                                        db.ref('users/' + currentUser.username + '/stars').transaction(s => (s || 0) + gift.amount);
                                    } else if (gift.type === 'token') {
                                        db.ref('users/' + currentUser.username + '/tokens').transaction(t => (t || 0) + gift.amount);
                                    }
                                    toast(`🎁 Ты поймал ${gift.name}!`);
                                    el.style.transition = 'transform 0.2s';
                                    el.style.transform = 'scale(0)';
                                    setTimeout(() => el.remove(), 200);
                                }
                            });
                        };
                    });
                }, 50);
            }
        }

        // --- МАЯК ---
        else if (ev.type === 'killer_lighthouse') {
            if (ev.status === 'waiting') {
                h += `<div class="card" style="background: linear-gradient(135deg, #4a148c, #9c27b0); color: white; text-align: center; padding: 30px;">
                    <div style="font-size: 80px; margin-bottom: 10px;">🗼</div>
                    <div class="text-bold" style="font-size: 24px;">МАЯК-КИЛЛЕР</div>
                    <div class="event-timer-text" style="font-size: 30px; font-weight: 900; margin-top: 15px;">⏳ ${Math.ceil((ev.endTime - now)/1000)} сек</div>
                </div>`;
            } else if (ev.status === 'active') {
                const participants = ev.participants || {};
                const sorted = Object.entries(participants).sort((a, b) => b[1] - a[1]);
                const king = sorted.length > 0 ? sorted[0][0] : 'Никто';
                h += `<div class="card" style="text-align: center; background: #1a1a2e; border: 2px solid #ffd700;">
                    <div class="text-bold" style="font-size: 24px; color: #ffd700;">🗼 МАЯК-КИЛЛЕР</div>
                    <div class="text-sm" style="margin: 10px 0;">На маяке: <b>${esc(king)}</b></div>
                    <div class="event-timer-text" style="font-size: 20px; color: #fff;">⏳ ${Math.ceil((ev.endTime - now)/1000)} сек</div>
                    <button id="pushBtn" style="width: 100%; padding: 20px; margin-top: 15px; background: radial-gradient(circle, #ffeb3b, #f44336); border: 3px solid #fff; border-radius: 20px; font-size: 20px; font-weight: 900; cursor: pointer;">ТОЛКНУТЬ ВСЕХ!</button>
                </div>`;
                h += '<div class="divider">🏆 ТОП</div>';
                sorted.slice(0, 5).forEach(([name, score], i) => h += `<div class="card" style="margin-bottom:4px; display:flex; justify-content:space-between;"><span>${i+1}. ${esc(name)}</span><span>${score} очков</span></div>`);
                setTimeout(() => {
                    const btn = $('pushBtn');
                    if (btn) {
                        let lastPush = 0;
                        btn.onclick = () => {
                            const now = Date.now();
                            if (now - lastPush < 100) return;
                            lastPush = now;
                            db.ref('events/active/participants/' + currentUser.username).transaction(c => (c || 0) + 2);
                            btn.style.transform = 'scale(0.9)'; setTimeout(() => { btn.style.transform = 'scale(1)'; }, 50);
                        };
                    }
                }, 50);
            }
        }

        // --- САПЁР ---
        else if (ev.type === 'minesweeper') {
            if (ev.status === 'waiting') {
                h += `<div class="card" style="background: linear-gradient(135deg, #2e7d32, #66bb6a); color: white; text-align: center; padding: 30px;">
                    <div style="font-size: 80px; margin-bottom: 10px;">💣</div>
                    <div class="text-bold" style="font-size: 24px;">КОТО-САПЁР</div>
                    <div class="text-sm">Ищем монеты...</div>
                    <div class="event-timer-text" style="font-size: 30px; font-weight: 900; margin-top: 15px;">⏳ ${Math.ceil((ev.endTime - now)/1000)} сек</div>
                </div>`;
            } else if (ev.status === 'active') {
                const grid = ev.grid || [];
                h += `<div class="divider">💣 ИЩИ МОНЕТЫ, НЕ ТРОГАЙ БОМБЫ!</div>`;
                h += `<div style="display:grid; grid-template-columns: repeat(4, 1fr); gap: 10px;">`;
                grid.forEach((cell, i) => {
                    if (cell.opened) {
                        h += `<div class="card" style="text-align:center; font-size:30px; padding:15px; opacity:0.6;">${cell.type === 'bomb' ? '💥' : '🪙'}</div>`;
                    } else {
                        h += `<div class="card mine-cell" data-idx="${i}" style="text-align:center; font-size:30px; padding:15px; cursor:pointer; background:#2a2a3a; border:2px solid #555;">❓</div>`;
                    }
                });
                h += `</div>`;
                setTimeout(() => {
                    document.querySelectorAll('.mine-cell').forEach(el => {
                        el.onclick = () => {
                            const idx = el.dataset.idx;
                            db.ref(`events/active/grid/${idx}`).transaction(cell => {
                                if (cell && !cell.opened) return { ...cell, opened: true, openedBy: currentUser.username };
                                return cell;
                            }).then(res => {
                                if (res.committed) {
                                    const cell = res.snapshot.val();
                                    if (cell.type === 'bomb') {
                                        if (currentUser.coins !== Infinity) {
                                            currentUser.coins = Math.max(0, currentUser.coins - 100);
                                            db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins);
                                        }
                                        toast('💥 БУМ! Ты потерял 100🐾');
                                    } else {
                                        if (currentUser.coins !== Infinity) {
                                            currentUser.coins += 150;
                                            db.ref('users/' + currentUser.username + '/coins').set(currentUser.coins);
                                        }
                                        toast('🪙 +150🐾!');
                                    }
                                }
                            });
                        };
                    });
                }, 50);
            }
        }
        
        $('feedContainer').innerHTML = h;
    }

    db.ref('events/voting').on('value', vSnap => {
        currentVoteState = vSnap.val();
        renderEventsUI();
    });

    eventsListener = db.ref('events/active').on('value', snap => {
        currentEventState = snap.val();
        renderEventsUI();
    });

    eventTickInterval = setInterval(() => {
        if (activeTab !== 'events') { clearInterval(eventTickInterval); eventTickInterval = null; return; }
        
        // Обновляем таймер голосования прямо на экране
        if (currentVoteState && currentVoteState.active) {
            const timeLeft = Math.max(0, Math.ceil((currentVoteState.endTime - Date.now()) / 1000));
            const timeEl = document.querySelector('.vote-timer');
            if (timeEl) timeEl.textContent = `⏳ ${timeLeft} сек`;
        }

        const ev = db._eventsCache;
        if (!ev || !ev.endTime) return;
        const now = Date.now();
        const left = Math.max(0, ev.endTime - now);
        
        document.querySelectorAll('.event-timer-text').forEach(el => el.textContent = `⏳ ${Math.ceil(left/1000)} сек`);
        
        if (left <= 0) {
            db.ref('events/active').once('value').then(s => {
                const currentEv = s.val();
                if (currentEv && currentEv.status === 'waiting') {
                    if (currentEv.type === 'killer_chest') generateChestLoot();
                    else if (currentEv.type === 'santa_gifts') spawnSantaGifts();
                    else if (currentEv.type === 'minesweeper') spawnMinesweeper();
                    else db.ref('events/active').update({ status: 'active', endTime: Date.now() + 30000 }); 
                } else if (currentEv && currentEv.status === 'active') {
                    if (currentEv.type === 'killer_lighthouse') endLighthouse(currentEv);
                    else db.ref('events/active').update({ status: 'ended' });
                }
            });
        }
    }, 1000);
};

window.spawnSantaGifts = function() {
    let gifts = {};
    const types = [
        { emoji: '🎁', type: 'coins', name: '100 🐾', amount: 100 },
        { emoji: '🎁', type: 'coins', name: '500 🐾', amount: 500 },
        { emoji: '🎁', type: 'coins', name: '1000 🐾', amount: 1000 },
        { emoji: '🎁', type: 'stars', name: '5 ⭐', amount: 5 },
        { emoji: '🎁', type: 'stars', name: '15 ⭐', amount: 15 },
        { emoji: '💎', type: 'token', name: '1 💎', amount: 1 }
    ];

    for (let i = 0; i < 20; i++) {
        let rand = Math.random();
        let typeObj;
        if (rand < 0.6) typeObj = types[0];
        else if (rand < 0.8) typeObj = types[1];
        else if (rand < 0.9) typeObj = types[3];
        else if (rand < 0.98) typeObj = types[4];
        else typeObj = types[5];

        gifts['g' + i] = { x: Math.floor(Math.random() * 80) + 10, y: Math.floor(Math.random() * 40) - 50, emoji: typeObj.emoji, type: typeObj.type, name: typeObj.name, amount: typeObj.amount, taken: null };
    }
    
    db.ref('events/active').update({ status: 'active', endTime: Date.now() + 30000, gifts: gifts });
};

window.spawnMinesweeper = function() {
    let grid = [];
    for (let i = 0; i < 16; i++) grid.push({ type: 'coin', opened: false, openedBy: null });
    for (let i = 0; i < 6; i++) {
        let idx = Math.floor(Math.random() * 16);
        while (grid[idx].type === 'bomb') idx = Math.floor(Math.random() * 16);
        grid[idx].type = 'bomb';
    }
    db.ref('events/active').update({ status: 'active', endTime: Date.now() + 60000, grid: grid });
};

window.endLighthouse = function(ev) {
    const sorted = Object.entries(ev.participants || {}).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0) {
        const winner = sorted[0][0];
        const prize = 300;
        db.ref('users/' + winner).once('value').then(s => {
            const u = s.val();
            if (u && u.coins !== Infinity) db.ref('users/' + winner + '/coins').set((u.coins || 0) + prize);
            db.ref('messages').push({ username: '📢 SYSTEM', text: `🗼 Маяк-Киллер завершён! Победил: ${winner} (+${prize}🐾)`, timestamp: firebase.database.ServerValue.TIMESTAMP, isSystem: true });
        });
    }
    db.ref('events/active').update({ status: 'ended' });
};

window.generateChestLoot = function() {
    db.ref('sessions').once('value').then(snap => {
        const onlineCount = Object.values(snap.val() || {}).filter(s => s.online).length;
        let itemCount = onlineCount <= 1 ? 40 : 60;
        const rarities = [
            { name: 'Бедный', emoji: '🥔', min: 5, max: 10, chance: 0.5 },
            { name: 'Средний', emoji: '🍖', min: 10, max: 30, chance: 0.3 },
            { name: 'Богатый', emoji: '💎', min: 30, max: 50, chance: 0.15 },
            { name: 'Бриллиантовый', emoji: '👑', min: 50, max: 150, chance: 0.05 }
        ];
        let loot = [];
        for (let i = 0; i < itemCount; i++) {
            const rand = Math.random(); let cum = 0;
            for (const r of rarities) {
                cum += r.chance;
                if (rand <= cum) { loot.push({ name: `${r.name} котость`, emoji: r.emoji, price: Math.floor(Math.random() * (r.max - r.min + 1)) + r.min }); break; }
            }
        }
        db.ref('events/active').update({ status: 'active', endTime: Date.now() + 60000, loot: loot });
    });
};