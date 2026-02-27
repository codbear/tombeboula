// =========================== //
// APPLICATION PRINCIPALE //
// =========================== //

class TombolaApp {
    constructor() {
        this.currentMode = 'config';
        this.participantManager = new ParticipantManager();
        this.carouselComponent = new CarouselComponent();
        this.drawManager = new DrawManager(this.participantManager, this.carouselComponent);
        this.uiManager = new UIManager(this);
        this.drawManager.setUIManager(this.uiManager);
        
        this.init();
    }
    
    init() {
        this.participantManager.loadData();
        this.uiManager.updateDisplay();
        this.uiManager.attachEvents();
        this.switchMode('config');
    }
    
    switchMode(mode) {
        this.currentMode = mode;
        this.uiManager.switchMode(mode);
        if (mode === 'stream') {
            this.carouselComponent.generateCards('carouselTrack', true, this.participantManager);
        }
    }
    
    addParticipant() {
        const name = document.getElementById('participantName').value.trim();
        const tickets = parseInt(document.getElementById('ticketCount').value);
        
        if (!name || !tickets || tickets < 1) {
            alert('Veuillez entrer un nom et un nombre de tickets valides');
            return;
        }
        
        this.participantManager.addParticipant(name, tickets);
        this.uiManager.updateDisplay();
        this.clearInputs();
    }
    
    importParticipants() {
        const importText = document.getElementById('importList').value.trim();
        if (!importText) {
            alert('Veuillez entrer une liste de participants');
            return;
        }
        
        const imported = this.participantManager.importFromText(importText);
        if (imported > 0) {
            document.getElementById('importList').value = '';
            this.uiManager.updateDisplay();
            alert(`${imported} participant(s) importé(s) avec succès !`);
        } else {
            alert('Aucun participant valide trouvé. Vérifiez le format: Nom:Tickets');
        }
    }
    
    async startDraw(isStream = false) {
        return await this.drawManager.startDraw(isStream);
    }
    
    resetAll() {
        if (this.drawManager.isDrawing) {
            alert('Attendez la fin du tirage en cours');
            return;
        }
        
        if (confirm('Êtes-vous sûr de vouloir tout réinitialiser ?')) {
            this.participantManager.reset();
            this.uiManager.updateDisplay();
            this.clearInputs();
        }
    }
    
    clearInputs() {
        document.getElementById('participantName').value = '';
        document.getElementById('ticketCount').value = '1';
    }
}