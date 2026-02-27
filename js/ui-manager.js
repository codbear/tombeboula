// =========================== //
// GESTIONNAIRE UI //
// =========================== //

class UIManager {
    constructor(app) {
        this.app = app;
    }
    
    attachEvents() {
        const configModeBtn = document.getElementById('configModeBtn');
        if (configModeBtn) configModeBtn.addEventListener('click', () => this.app.switchMode('config'));

        const streamModeBtn = document.getElementById('streamModeBtn');
        if (streamModeBtn) streamModeBtn.addEventListener('click', () => this.app.switchMode('stream'));

        const addParticipantBtn = document.getElementById('addParticipantBtn');
        if (addParticipantBtn) addParticipantBtn.addEventListener('click', () => this.app.addParticipant());

        const importParticipantsBtn = document.getElementById('importParticipantsBtn');
        if (importParticipantsBtn) importParticipantsBtn.addEventListener('click', () => this.app.importParticipants());

        const drawButton = document.getElementById('drawButton');
        if (drawButton) drawButton.addEventListener('click', () => this.app.startDraw(false));

        const streamDrawButton = document.getElementById('streamDrawButton');
        if (streamDrawButton) streamDrawButton.addEventListener('click', () => this.app.startDraw(true));

        const resetAllBtn = document.getElementById('resetAllBtn');
        if (resetAllBtn) resetAllBtn.addEventListener('click', () => this.app.resetAll());

        const goToStreamBtn = document.getElementById('goToStreamBtn');
        if (goToStreamBtn) goToStreamBtn.addEventListener('click', () => this.app.switchMode('stream'));

        const backToConfigBtn = document.getElementById('backToConfigBtn');
        if (backToConfigBtn) backToConfigBtn.addEventListener('click', () => this.app.switchMode('config'));
        
        // Enter key events
        ['participantName', 'ticketCount'].forEach(id => {
            const input = document.getElementById(id);
            if (!input) return;
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.app.addParticipant();
            });
        });
    }
    
    switchMode(mode) {
        // Hide all modes
        document.querySelectorAll('.mode-container').forEach(container => {
            container.classList.remove('active');
        });
        
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Show selected mode
        if (mode === 'config') {
            document.getElementById('configMode').classList.add('active');
            document.getElementById('configModeBtn').classList.add('active');
        } else {
            document.getElementById('streamMode').classList.add('active');
            document.getElementById('streamModeBtn').classList.add('active');
        }
        
        this.updateDisplay();
    }
    
    updateDisplay() {
        this.updateParticipantsList();
        this.updateTotalTickets();
        this.updateWinnerHistory();
        this.updateStreamInfo();
        this.updateStreamRecentWinners();
    }
    
    updateParticipantsList() {
        const list = document.getElementById('participantsList');
        const participants = this.app.participantManager.participants;
        
        if (participants.length === 0) {
            list.innerHTML = '<div class="no-participants">Aucun participant ajouté</div>';
            return;
        }
        
        list.innerHTML = participants.map(p => `
            <div class="participant-card">
                <div class="participant-name">${this.escapeHtml(p.name)}</div>
                <div class="participant-tickets">${p.tickets} ticket(s)</div>
            </div>
        `).join('');
    }
    
    updateTotalTickets() {
        document.getElementById('totalTickets').textContent = this.app.participantManager.getTotalTickets();
    }
    
    updateWinnerHistory() {
        const historyContainer = document.getElementById('winnerHistory');
        const history = this.app.participantManager.drawHistory;
        
        if (history.length === 0) {
            historyContainer.innerHTML = '<div class="no-participants">Aucun tirage effectué</div>';
            return;
        }
        
        historyContainer.innerHTML = history.map(item => `
            <div class="history-item">
                <div>
                    <span class="winner-name">${this.escapeHtml(item.winner)}</span>
                    <small> - ${item.ticketsRemaining} ticket(s) restant(s)</small>
                </div>
                <div class="draw-number">Tirage #${item.number}</div>
            </div>
        `).join('');
    }
    
    updateStreamInfo() {
        const eligible = this.app.participantManager.getEligibleParticipants();
        const totalTickets = this.app.participantManager.getTotalTickets();
        const drawCount = this.app.participantManager.drawNumber;
        
        document.getElementById('streamParticipantsCount').textContent = eligible.length;
        document.getElementById('streamTicketsCount').textContent = totalTickets;
        document.getElementById('streamDrawsCount').textContent = drawCount;
    }
    
    updateStreamRecentWinners() {
        const recentList = document.getElementById('streamRecentList');
        const recent = this.app.participantManager.drawHistory.slice(0, 6);
        
        if (recent.length === 0) {
            recentList.innerHTML = '<div style="text-align: center; color: rgba(255,255,255,0.7);">Aucun tirage effectué</div>';
            return;
        }
        
        recentList.innerHTML = recent.map(item => `
            <div class="stream-winner-item">
                <div class="winner-name">${this.escapeHtml(item.winner)}</div>
                <div class="winner-info">Tirage #${item.number} - ${item.ticketsRemaining} ticket(s) restant(s)</div>
            </div>
        `).join('');
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}