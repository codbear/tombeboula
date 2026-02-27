// =========================== //
// GESTIONNAIRE DES TIRAGES //
// =========================== //

class DrawManager {
    constructor(participantManager, carouselComponent) {
        this.participantManager = participantManager;
        this.carouselComponent = carouselComponent;
        this.isDrawing = false;
        this.uiManager = null;
    }

    setUIManager(uiManager) {
        this.uiManager = uiManager;
    }
    
    async startDraw(isStream = false) {
        if (this.isDrawing) return;
        
        const eligible = this.participantManager.getEligibleParticipants();
        if (eligible.length === 0) {
            alert('Aucun participant avec des tickets disponibles !');
            return;
        }
        
        this.isDrawing = true;
        
        const buttonId = isStream ? 'streamDrawButton' : 'drawButton';
        const statusId = isStream ? 'carouselStatus' : 'configCarouselStatus';
        const winnerDisplayId = isStream ? 'streamWinner' : 'winner';
        const trackId = isStream ? 'carouselTrack' : null;
        
        const button = document.getElementById(buttonId);
        const statusElement = document.getElementById(statusId);
        const winnerDisplay = document.getElementById(winnerDisplayId);
        
        // Setup UI
        button.disabled = true;
        button.textContent = '🎰 TIRAGE EN COURS... 🎰';
        winnerDisplay.className = isStream ? 'stream-winner-display' : 'winner-display';
        winnerDisplay.innerHTML = '';
        
        // Generate carousel and start animation (stream only)
        if (isStream && trackId) {
            this.carouselComponent.generateCards(trackId, isStream, this.participantManager);
        }
        
        const winner = this.participantManager.selectRandomWinner();
        
        // Status animation
        const messages = ['🎰 MÉLANGE...', '🎲 SPINNING...', '🎯 SELECTING...', '✨ CHOOSING...'];
        let msgIndex = 0;
        const statusInterval = setInterval(() => {
            statusElement.textContent = messages[msgIndex % messages.length];
            msgIndex++;
        }, 300);
        
        // Carousel animation (stream only)
        const result = isStream && trackId
            ? await this.carouselComponent.animateToWinner(trackId, winner.name, 4)
            : { index: -1, card: null };
        
        clearInterval(statusInterval);
        
        // Show winner
        const winnerText = isStream ? winner.name.toUpperCase() : winner.name;
        statusElement.textContent = `🏆 ${winnerText} GAGNE ! 🏆`;
        
        winnerDisplay.className = isStream ? 'stream-winner-display show' : 'winner-display show';
        winnerDisplay.innerHTML = `
            <div>
                🎉 <strong>${this.carouselComponent.escapeHtml(winnerText)}</strong> a gagné ! 🎉
                <br><small ${isStream ? 'style="font-size: 1.5rem; margin-top: 10px; display: block;"' : ''}>Il lui reste ${winner.tickets - 1} ticket(s)</small>
            </div>
        `;
        
        // Effects
        if (isStream) {
            this.createConfetti(100);
        } else {
            this.createConfetti(50);
        }
        
        // Record draw
        this.participantManager.recordDraw(winner);
        if (this.uiManager) {
            this.uiManager.updateDisplay();
        }
        
        // Reset UI after delay
        setTimeout(() => {
            this.isDrawing = false;
            button.disabled = false;
            button.textContent = '🎰 LANCER LE TIRAGE 🎰';
            statusElement.textContent = isStream ? 'PRÊT POUR LE TIRAGE !' : 'Prêt pour le tirage !';
            
            if (result.card) {
                result.card.classList.remove('winner');
            }
        }, 3000);
    }
    
    createConfetti(count) {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b', '#eb4d4b', '#6c5ce7', '#a29bfe', '#ffd700'];
        
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + 'vw';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.width = (Math.random() * 8 + 4) + 'px';
                confetti.style.height = confetti.style.width;
                
                document.body.appendChild(confetti);
                
                setTimeout(() => {
                    if (confetti.parentNode) {
                        confetti.parentNode.removeChild(confetti);
                    }
                }, 3000);
            }, Math.random() * 1000);
        }
    }
}