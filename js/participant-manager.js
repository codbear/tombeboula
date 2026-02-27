// =========================== //
// GESTIONNAIRE DES PARTICIPANTS //
// =========================== //

class ParticipantManager {
    constructor() {
        this.participants = [];
        this.drawHistory = [];
        this.drawNumber = 0;
    }
    
    addParticipant(name, tickets) {
        const existing = this.participants.find(p => p.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            existing.tickets += tickets;
        } else {
            this.participants.push({ name, tickets });
        }
        this.saveData();
    }
    
    importFromText(text) {
        const lines = text.split('\n');
        let imported = 0;
        
        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            
            const parts = trimmed.split(':');
            if (parts.length === 2) {
                const name = parts[0].trim();
                const tickets = parseInt(parts[1].trim());
                
                if (name && tickets > 0) {
                    this.addParticipant(name, tickets);
                    imported++;
                }
            }
        });
        
        return imported;
    }
    
    getEligibleParticipants() {
        return this.participants.filter(p => p.tickets > 0);
    }
    
    getTotalTickets() {
        return this.participants.reduce((sum, p) => sum + p.tickets, 0);
    }
    
    selectRandomWinner() {
        const eligible = this.getEligibleParticipants();
        if (eligible.length === 0) return null;
        
        const totalTickets = eligible.reduce((sum, p) => sum + p.tickets, 0);
        let random = Math.floor(Math.random() * totalTickets) + 1;
        
        for (const participant of eligible) {
            random -= participant.tickets;
            if (random <= 0) {
                return participant;
            }
        }
        return eligible[0];
    }
    
    recordDraw(winner) {
        winner.tickets--;
        this.drawNumber++;
        this.drawHistory.unshift({
            number: this.drawNumber,
            winner: winner.name,
            ticketsRemaining: winner.tickets
        });
        this.saveData();
    }
    
    reset() {
        this.participants = [];
        this.drawHistory = [];
        this.drawNumber = 0;
        this.saveData();
    }
    
    saveData() {
        const data = {
            participants: this.participants,
            drawHistory: this.drawHistory,
            drawNumber: this.drawNumber
        };
        localStorage.setItem('tombeboula-data', JSON.stringify(data));
    }
    
    loadData() {
        const saved = localStorage.getItem('tombeboula-data');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.participants = data.participants || [];
                this.drawHistory = data.drawHistory || [];
                this.drawNumber = data.drawNumber || 0;
            } catch (error) {
                console.error('Erreur lors du chargement:', error);
            }
        }
    }
}