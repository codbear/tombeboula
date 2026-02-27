// =========================== //
// COMPOSANT CAROUSEL //
// =========================== //

class CarouselComponent {
    constructor() {
        this.trackStates = new Map();
        this.audioContext = null;
        this.lastTickTime = 0;
    }

    generateCards(trackId, includeMultiples = true, participantManager = null) {
        const track = document.getElementById(trackId);
        if (!track) return null;
        
        const participants = participantManager ? participantManager.getEligibleParticipants() : [];
        if (participants.length === 0) {
            track.innerHTML = '<div class="no-participants-carousel">Aucun participant disponible</div>';
            return null;
        }
        
        let cards = [];
        
        if (includeMultiples) {
            participants.forEach(participant => {
                for (let i = 0; i < participant.tickets; i++) {
                    cards.push({ name: participant.name, tickets: participant.tickets });
                }
            });
        } else {
            cards = participants.map(p => ({ name: p.name, tickets: p.tickets }));
        }
        
        // Mélanger les cartes
        this.shuffleArray(cards);

        this.setupVirtualTrack(trackId, cards);

        return cards;
    }
    
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
    
    async animateToWinner(trackId, winnerName, loops = 3) {
        const track = document.getElementById(trackId);
        if (!track) return -1;

        const state = this.trackStates.get(trackId);
        if (!state || state.data.length === 0) {
            return -1;
        }

        if (state.isAnimating) return -1;
        state.isAnimating = true;

        const total = state.data.length;
        const winnerId = this.participantId(winnerName);
        const winnerIndexes = [];

        for (let i = 0; i < total; i++) {
            if (this.participantId(state.data[i].name) === winnerId) {
                winnerIndexes.push(i);
            }
        }

        if (winnerIndexes.length === 0) {
            state.isAnimating = false;
            return -1;
        }

        const centerSlot = state.centerSlot;
        const baseIndex = state.baseIndex;
        let targetBaseIndex = null;
        let shiftsToTarget = null;

        for (const winnerIndex of winnerIndexes) {
            const candidateBase = (winnerIndex - centerSlot + total) % total;
            const candidateShifts = (candidateBase - baseIndex + total) % total;
            if (shiftsToTarget === null || candidateShifts < shiftsToTarget) {
                shiftsToTarget = candidateShifts;
                targetBaseIndex = candidateBase;
            }
        }

        const totalShifts = loops * total + shiftsToTarget;
        const totalDistance = totalShifts * state.cardWidth;
        const baseSpeed = 0.5;
        const maxDurationMs = 15000;
        const durationMs = Math.min(totalDistance / baseSpeed, maxDurationMs);

        let lastTime = null;
        let elapsed = 0;
        let prevDistance = 0;

        return await new Promise(resolve => {
            const step = (time) => {
            if (!lastTime) lastTime = time;
            const delta = time - lastTime;
            lastTime = time;

            elapsed += delta;
            const progress = Math.min(1, elapsed / durationMs);
            const eased = 1 - Math.pow(1 - progress, 3);
            const distance = totalDistance * eased;
            const deltaMove = distance - prevDistance;
            prevDistance = distance;

            state.offsetX -= deltaMove;

            while (state.offsetX <= -state.cardWidth) {
                state.offsetX += state.cardWidth;
                state.baseIndex = (state.baseIndex + 1) % total;
                this.updateVisibleCards(trackId);
                this.playTick();
            }

            track.style.transition = 'none';
            track.style.transform = `translateX(${state.offsetX}px)`;

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                state.offsetX = 0;
                state.baseIndex = targetBaseIndex;
                this.updateVisibleCards(trackId);
                track.style.transition = 'none';
                track.style.transform = 'translateX(0px)';
                state.isAnimating = false;

                const winnerCard = this.getCenterCard(trackId);
                if (winnerCard) {
                    winnerCard.classList.add('winner');
                }
                this.playSelect();
                resolve({ index: -1, card: winnerCard });
            }
            };

            this.clearWinnerHighlight(trackId);
            requestAnimationFrame(step);
        });
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    participantId(name) {
        return encodeURIComponent(name);
    }

    setupVirtualTrack(trackId, data) {
        const track = document.getElementById(trackId);
        if (!track) return;

        track.innerHTML = '';

        if (!data || data.length === 0) {
            track.innerHTML = '<div class="no-participants-carousel">Aucun participant disponible</div>';
            return;
        }

        const sampleCard = this.createCardElement(data[0]);
        track.appendChild(sampleCard);
        const cardRect = sampleCard.getBoundingClientRect();
        const cardWidth = cardRect.width || 110;
        track.innerHTML = '';

        const container = track.parentElement;
        const wrapper = container ? container.parentElement : null;
        const containerWidth = container ? container.getBoundingClientRect().width : 500;
        const trackStyle = window.getComputedStyle(track);
        const gap = parseFloat(trackStyle.columnGap || trackStyle.gap) || 0;
        const paddingLeft = parseFloat(trackStyle.paddingLeft) || 0;
        const paddingRight = parseFloat(trackStyle.paddingRight) || 0;
        const step = cardWidth + gap;
        const columns = 5;
        const fittedWidth = columns * step - gap + paddingLeft + paddingRight + 8;
        const visibleCount = Math.max(3, columns + 2);
        if (wrapper && fittedWidth > 0) {
            wrapper.style.width = `${fittedWidth}px`;
        }

        for (let i = 0; i < visibleCount; i++) {
            const item = data[i % data.length];
            const card = this.createCardElement(item);
            track.appendChild(card);
        }

        const centerSlot = Math.max(0, Math.floor((visibleCount - 1) / 2) - 1);

        this.trackStates.set(trackId, {
            data,
            baseIndex: 0,
            cardWidth: step,
            visibleCount,
            centerSlot,
            offsetX: 0,
            isAnimating: false
        });

        track.style.transition = 'none';
        track.style.transform = 'translateX(0px)';
    }

    updateVisibleCards(trackId) {
        const track = document.getElementById(trackId);
        const state = this.trackStates.get(trackId);
        if (!track || !state) return;

        const total = state.data.length;
        const children = track.children;

        for (let i = 0; i < children.length; i++) {
            const item = state.data[(state.baseIndex + i) % total];
            this.applyCardContent(children[i], item);
        }
    }

    getCenterCard(trackId) {
        const track = document.getElementById(trackId);
        const state = this.trackStates.get(trackId);
        if (!track || !state) return null;
        return track.children[state.centerSlot] || null;
    }

    clearWinnerHighlight(trackId) {
        const track = document.getElementById(trackId);
        if (!track) return;
        track.querySelectorAll('.participant-card-carousel.winner').forEach(card => {
            card.classList.remove('winner');
        });
    }

    createCardElement(item) {
        const card = document.createElement('div');
        card.className = 'participant-card-carousel';
        this.applyCardContent(card, item);
        return card;
    }

    applyCardContent(card, item) {
        card.dataset.participantId = this.participantId(item.name);
        card.innerHTML = `
            <div class="name">${this.escapeHtml(item.name)}</div>
            <div class="tickets">${item.tickets} 🎫</div>
        `;
    }

    playTick() {
        const now = performance.now();
        if (now - this.lastTickTime < 40) return;
        this.lastTickTime = now;

        try {
            if (!this.audioContext) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextClass) return;
                this.audioContext = new AudioContextClass();
            }

            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            const ctx = this.audioContext;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'square';
            osc.frequency.value = 900;

            gain.gain.value = 0.0001;
            gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.035);
        } catch (error) {
            // ignore audio errors
        }
    }

    playSelect() {
        try {
            if (!this.audioContext) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextClass) return;
                this.audioContext = new AudioContextClass();
            }

            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            const ctx = this.audioContext;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(700, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.08);

            gain.gain.value = 0.0001;
            gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.18);
        } catch (error) {
            // ignore audio errors
        }
    }
}