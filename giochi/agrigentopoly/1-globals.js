// 1-globals.js
let players = [];
let currentPlayerIndex = 0;
let diceRolled = false;
let lastDiceRoll = 7; // Valore dell'ultimo lancio dei dadi (usato per le Utenze)

// Variabili per il Multiplayer Online
let roomId = null;
let myPlayerId = null;
let isOnline = false;

// Variabili per Aste e Scambi (Trading)
let auctionData = null; 
let tradeData = null;

// Cronologia degli eventi in tempo reale
let gameLogs = [];

function addGameLog(message) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    gameLogs.unshift({ time: timeStr, text: message });
    if (gameLogs.length > 35) {
        gameLogs.pop();
    }
    if (typeof renderGameLogs === 'function') {
        renderGameLogs();
    }
}

// Salva lo stato su Firebase (se online) o su localStorage (se offline)
function saveGame() {
    if (isOnline && roomId && typeof syncGameState === 'function') {
        syncGameState();
    } else if (!isOnline && players.length > 0) {
        saveLocalGameState();
    }
}

function saveLocalGameState() {
    try {
        const state = {
            players: players,
            currentPlayerIndex: currentPlayerIndex,
            diceRolled: diceRolled,
            lastDiceRoll: lastDiceRoll,
            boardSpaces: boardSpaces,
            gameLogs: gameLogs,
            d1: document.getElementById('dice1') ? document.getElementById('dice1').textContent : '1',
            d2: document.getElementById('dice2') ? document.getElementById('dice2').textContent : '1',
            diceResultText: document.getElementById('dice-result') ? document.getElementById('dice-result').textContent : '',
            btnRollVisible: document.getElementById('btn-roll') ? document.getElementById('btn-roll').style.display !== 'none' : true
        };
        localStorage.setItem('agrigentopoly_local_save', JSON.stringify(state));
    } catch (e) {
        console.error("Errore salvataggio locale:", e);
    }
}

function clearAllSavedGames() {
    localStorage.removeItem('agrigentopoly_local_save');
    localStorage.removeItem('agrigentopoly_online_session');
    sessionStorage.removeItem('agrigentopoly_roomId');
    sessionStorage.removeItem('agrigentopoly_playerId');
}

async function resetAndReloadGame() {
    const ok = await showGameConfirm(
        "Abbandona Partita",
        "Vuoi terminare la partita attuale e tornare alla schermata iniziale?",
        "🚪",
        "Sì, Esci",
        "Continua a Giocare"
    );
    if (ok) {
        clearAllSavedGames();
        window.location.reload();
    }
}