// ============================================================
// 20-advent.js — Адвент-календарь (Строго по датам)
// ============================================================

window.rAdvent = function() {
    if (!currentUser) return;

    db.ref('users/' + currentUser.username).once('value').then(snap => {
        const u = snap.val() || {};
        const mySnow = u.snowflakes || 0;
        
        const now = new Date();
        const currentDay = now.getDate();
        const month = now.getMonth(); // 11 = Декабрь

        let h = '<div class="divider">🎄 АДВЕНТ-КАЛЕНДАРЬ</div>';
        
        h += `<div class="card" style="background: linear-gradient(135deg, #1a1a2e, #16213e); color: white; text-align: center; padding: 15px;">
            <div style="font-size: 20px; font-weight: 800; color: #42a5f5;">❄️ Твои снежинки: ${mySnow}</div>
            <div class="text-sm" style="margin-top: 5px; opacity: 0.8;">Чем больше снежинок, тем выше шанс выиграть 100к 🐾 в конце вайпа!</div>
        </div>`;

        // Если сейчас НЕ декабрь — показываем заглушку
        if (month !== 11) {
            h += `<div class="empty-state" style="padding: 40px 20px;">
                <div style="font-size: 50px; margin-bottom: 10px;">⏳</div>
                <div class="text-bold">Календарь откроется 1 декабря</div>
                <div class="text-sm">Заходи каждый день и забирай подарки!</div>
            </div>`;
            
            // Показываем сетку, но все кнопки заблокированы
            h += '<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 15px;">';
            for (let i = 1; i <= 31; i++) {
                h += renderAdventDay(i, u, 0, false); // Передаем 0, чтобы ничего нельзя было открыть
            }
            h += '</div>';
        } else {
            // Если декабрь — показываем доступные дни
            h += '<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 15px;">';
            for (let i = 1; i <= 31; i++) {
                h += renderAdventDay(i, u, currentDay, true);
            }
            h += '</div>';
        }

        $('feedContainer').innerHTML = h;
        
        document.querySelectorAll('.advent-btn').forEach(btn => {
            btn.onclick = () => claimAdvent(parseInt(btn.dataset.day));
        });
    });
};

function renderAdventDay(day, user, currentDay, isDecember) {
    const claimed = (user.adventClaimed && user.adventClaimed[day]) ? true : false;
    const isToday = (day === currentDay);
    const canClaim = isDecember && (day === currentDay || day < currentDay);

    let rewardText = '';
    let rewardType = '';
    
    if (day % 7 === 0) {
        rewardText = '1 💎';
        rewardType = 'token';
    } else if (day % 3 === 0) {
        rewardText = '5 ⭐';
        rewardType = 'stars';
    } else {
        rewardText = `${day * 10} ❄️`;
        rewardType = 'snow';
    }

    let btnClass = 'btn-gold';
    let btnText = 'Забрать';
    let disabled = false;

    if (claimed) {
        btnClass = 'btn-sm';
        btnText = '✅ Получено';
        disabled = true;
    } else if (!canClaim) {
        btnClass = 'btn-sm';
        btnText = '🔒 Закрыто';
        disabled = true;
    }

    return `<div class="card" style="text-align: center; padding: 15px 10px; background: ${claimed ? '#2a2a3a' : (isToday && isDecember ? 'linear-gradient(135deg, #b71c1c, #c62828)' : '#1a1a24')}; border: ${isToday && isDecember && !claimed ? '2px solid #ffd700' : '1px solid var(--border)'};">
        <div style="font-size: 14px; font-weight: 900; color: #fff; margin-bottom: 5px;">День ${day}</div>
        <div style="font-size: 24px; margin-bottom: 8px;">${rewardType === 'token' ? '💎' : (rewardType === 'stars' ? '⭐' : '❄️')}</div>
        <div style="font-size: 12px; font-weight: 800; color: #ffd700; margin-bottom: 8px;">${rewardText}</div>
        <button class="advent-btn btn-sm ${btnClass}" data-day="${day}" ${disabled ? 'disabled style="opacity:0.5;"' : ''}>${btnText}</button>
    </div>`;
}

window.claimAdvent = function(day) {
    const now = new Date();
    const currentDay = now.getDate();
    const month = now.getMonth();

    if (month !== 11) return toast('⏳ Календарь откроется 1 декабря!');
    if (day > currentDay) return toast('⏳ Этот день ещё не наступил!');

    db.ref('users/' + currentUser.username).once('value').then(s => {
        const u = s.val() || {};
        if (u.adventClaimed && u.adventClaimed[day]) return toast('❌ Ты уже забрал эту награду');

        const updates = {};
        updates['adventClaimed/' + day] = true;

        if (day % 7 === 0) {
            updates['tokens'] = (u.tokens === Infinity || u.tokens === "Infinity") ? "Infinity" : (u.tokens || 0) + 1;
            toast('🎁 Ты получил 1 💎!');
        } else if (day % 3 === 0) {
            db.ref('users/' + currentUser.username + '/stars').transaction(st => (st || 0) + 5);
            toast('🎁 Ты получил 5 ⭐!');
        } else {
            const snowAmount = day * 10;
            updates['snowflakes'] = (u.snowflakes || 0) + snowAmount;
            toast(`🎁 Ты получил ${snowAmount} ❄️!`);
        }

        db.ref('users/' + currentUser.username).update(updates).then(() => {
            rAdvent();
        });
    });
};