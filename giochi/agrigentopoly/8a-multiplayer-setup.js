// 8a-multiplayer-setup.js

function showSetupMessage(msg, type) {
    const msgDiv = document.getElementById('setup-message');
    msgDiv.textContent = msg;
    msgDiv.className = `setup-message ${type}`;
    msgDiv.style.display = 'block';
    
    if (type === 'error') {
        setTimeout(() => { msgDiv.style.display = 'none'; }, 4000);
    }
}

function resetBtn(btnId, originalText) {
    const btn = document.getElementById(btnId);
    if(btn) {
        btn.classList.remove('loading');
        btn.disabled = false;
        if(originalText) btn.textContent = originalText;
    }
}

function saveSessionState() {
    if (isOnline && roomId && myPlayerId !== null) {
        sessionStorage.setItem('agrigentopoly_roomId', roomId);
        sessionStorage.setItem('agrigentopoly_playerId', myPlayerId.toString());
        localStorage.setItem('agrigentopoly_online_session', JSON.stringify({
            roomId: roomId,
            myPlayerId: myPlayerId
        }));
    }
}

function clearSessionState() {
    sessionStorage.removeItem('agrigentopoly_roomId');
    sessionStorage.removeItem('agrigentopoly_playerId');
    localStorage.removeItem('agrigentopoly_online_session');
}

function copiaCodice() {
    const code = document.getElementById('online-room-id-display').textContent;
    navigator.clipboard.writeText(code).then(() => {
        const btn = document.getElementById('btn-copy-code');
        btn.innerHTML = '✅ Copiato!';
        btn.style.backgroundColor = '#27ae60';
        setTimeout(() => {
            btn.innerHTML = '📋 Copia';
            btn.style.backgroundColor = ''; 
        }, 2000);
    }).catch(err => {
        console.error('Errore nella copia: ', err);
        showSetupMessage("❌ Impossibile copiare il codice.", "error");
    });
}

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 7).toUpperCase();
}

async function creaStanza() {
    let nameInput = document.getElementById('playerName').value.trim();
    let tokenSelect = document.getElementById('playerToken').value;

    if (nameInput === '') { 
        showSetupMessage("⚠️ Inserisci il tuo nome allo Step 1 prima di creare la stanza.", "error");
        return;
    }

    const btnCreate = document.getElementById('btn-create-room');
    btnCreate.classList.add('loading');
    btnCreate.disabled = true;

    roomId = generateRoomCode();
    myPlayerId = 0; 
    isOnline = true;

    const primoGiocatore = {
        id: 0, name: nameInput, token: tokenSelect, position: 0, money: 1500,
        inJail: false, jailTurns: 0, isSkipped: false, isBankrupt: false, consecutiveDoubles: 0
    };

    players = [primoGiocatore];
    gameLogs = [{ time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), text: `🎉 ${nameInput} ha creato la stanza ${roomId}.` }];

    const gameData = {
        status: "waiting", 
        currentPlayerIndex: 0,
        diceRolled: false,
        lastDiceRoll: 7,
        players: players,
        boardSpaces: boardSpaces, 
        diceResultText: "",
        d1: 1, d2: 1,
        auctionData: null,
        tradeData: null,
        gameLogs: gameLogs
    };

    try {
        await window.db.collection("games").doc(roomId).set(gameData);
        saveSessionState();
        
        document.getElementById('step-1-container').style.display = 'none';
        document.getElementById('step-2-container').style.display = 'none';
        
        document.getElementById('online-room-id-display').textContent = roomId;
        const lobby = document.getElementById('online-lobby-status');
        lobby.classList.remove('hidden-start');
        lobby.classList.add('fade-in');
        
        showSetupMessage(`🎉 Stanza creata! Invia il codice in basso ai tuoi amici.`, "success");
        ascoltaCambiamentiPartita();
    } catch (error) {
        console.error("Errore Firebase:", error);
        showSetupMessage("❌ Errore di rete. Controlla la tua connessione.", "error");
        resetBtn('btn-create-room', '✨ Crea Nuova Stanza');
    }
}

async function uniscitiStanza() {
    let nameInput = document.getElementById('playerName').value.trim();
    let tokenSelect = document.getElementById('playerToken').value;
    let codeInput = document.getElementById('roomCode').value.trim().toUpperCase();

    if (nameInput === '') { 
        showSetupMessage("⚠️ Inserisci il tuo nome allo Step 1 prima di entrare.", "error"); return;
    }
    if (codeInput === '') { 
        showSetupMessage("⚠️ Manca il codice della stanza! Fattelo inviare da chi l'ha creata.", "error"); return;
    }

    const btnJoin = document.getElementById('btn-join-room');
    btnJoin.classList.add('loading');
    btnJoin.disabled = true;

    try {
        const gameRef = window.db.collection("games").doc(codeInput);

        const assignedPlayerId = await window.db.runTransaction(async (transaction) => {
            const doc = await transaction.get(gameRef);
            if (!doc.exists) throw new Error("NOT_FOUND");

            const data = doc.data();
            if (data.status === "playing") throw new Error("ALREADY_PLAYING");
            if (data.players.length >= 6) throw new Error("ROOM_FULL");
            if (data.players.some(p => p.token === tokenSelect)) throw new Error("TOKEN_TAKEN");

            const newId = data.players.length;
            const nuovoGiocatore = {
                id: newId, name: nameInput, token: tokenSelect, position: 0, money: 1500,
                inJail: false, jailTurns: 0, isSkipped: false, isBankrupt: false, consecutiveDoubles: 0
            };

            const updatedPlayers = [...data.players, nuovoGiocatore];
            const updatedLogs = [
                { time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), text: `👋 ${nameInput} (${tokenSelect}) è entrato nella partita.` },
                ...(data.gameLogs || [])
            ];

            transaction.update(gameRef, { players: updatedPlayers, gameLogs: updatedLogs });
            return newId;
        });

        roomId = codeInput;
        myPlayerId = assignedPlayerId;
        isOnline = true;
        saveSessionState();

        document.getElementById('step-1-container').style.display = 'none';
        document.getElementById('step-2-container').style.display = 'none';

        document.getElementById('online-room-id-display').textContent = roomId;
        const lobby = document.getElementById('online-lobby-status');
        lobby.classList.remove('hidden-start');
        lobby.classList.add('fade-in');
        
        showSetupMessage(`✅ Connesso con successo! In attesa che l'Host avvii la partita...`, "success");
        ascoltaCambiamentiPartita();
    } catch (error) {
        console.error("Errore:", error);
        const errMap = {
            "NOT_FOUND": "❌ Stanza inesistente! Controlla di aver scritto bene il codice.",
            "ALREADY_PLAYING": "⛔ Partita già avviata! Non puoi più entrare.",
            "ROOM_FULL": "⛔ Stanza piena! Ci sono già 6 giocatori.",
            "TOKEN_TAKEN": `⚠️ La pedina ${tokenSelect} è già stata presa! Scegline un'altra allo Step 1.`
        };
        showSetupMessage(errMap[error.message] || "❌ Errore durante la connessione al server.", "error");
        resetBtn('btn-join-room', '🚀 Unisciti');
    }
}

async function avviaPartitaOnline() {
    if (myPlayerId !== 0) return; 
    if (players.length < 2) { 
        showSetupMessage("⚠️ Servono almeno 2 giocatori nella stanza per iniziare!", "error"); 
        return; 
    }

    const btnStartOnline = document.getElementById('btn-start-online');
    btnStartOnline.classList.add('loading');
    btnStartOnline.disabled = true;

    try {
        addGameLog("🚀 La partita è iniziata! Buon divertimento!");
        const setupScreen = document.getElementById('setup-screen');
        setupScreen.classList.add('fade-out');
        
        setTimeout(() => {
            setupScreen.style.display = 'none';
            document.getElementById('game-ui').style.display = '';
        }, 400); 
        
        await window.db.collection("games").doc(roomId).update({ 
            status: "playing",
            gameLogs: gameLogs
        });
    } catch (e) { 
        console.error(e); 
        showSetupMessage("❌ Si è verificato un errore durante l'avvio.", "error");
        resetBtn('btn-start-online', '▶ Avvia la Partita! 🚀');
    }
}

// Ripristina automaticamente partite Online o Locali al refresh della pagina
window.addEventListener('load', async () => {
    const nameInput = document.getElementById('playerName');
    const btnAddLocal = document.getElementById('btn-add-local');
    const btnCreateRoom = document.getElementById('btn-create-room');
    const btnJoinRoom = document.getElementById('btn-join-room');

    if (nameInput) {
        nameInput.addEventListener('input', () => {
            const hasName = nameInput.value.trim().length > 0;
            if (btnAddLocal) btnAddLocal.disabled = !hasName;
            if (btnCreateRoom) btnCreateRoom.disabled = !hasName;
            if (btnJoinRoom) btnJoinRoom.disabled = !hasName;
        });
    }

    // 1. Controllo riconnessione Online (prima sessionStorage poi localStorage)
    let savedRoom = sessionStorage.getItem('agrigentopoly_roomId');
    let savedPlayerId = sessionStorage.getItem('agrigentopoly_playerId');

    if (!savedRoom || savedPlayerId === null) {
        try {
            const rawOnline = localStorage.getItem('agrigentopoly_online_session');
            if (rawOnline) {
                const parsed = JSON.parse(rawOnline);
                savedRoom = parsed.roomId;
                savedPlayerId = parsed.myPlayerId;
            }
        } catch (e) {}
    }

    if (savedRoom && savedPlayerId !== null && window.db) {
        try {
            const doc = await window.db.collection("games").doc(savedRoom).get();
            if (doc.exists) {
                const data = doc.data();
                const parsedId = parseInt(savedPlayerId);
                if (data.players && data.players[parsedId]) {
                    roomId = savedRoom;
                    myPlayerId = parsedId;
                    isOnline = true;
                    saveSessionState();

                    document.getElementById('step-1-container').style.display = 'none';
                    document.getElementById('step-2-container').style.display = 'none';
                    document.getElementById('online-room-id-display').textContent = roomId;

                    if (data.status === "playing") {
                        document.getElementById('setup-screen').style.display = 'none';
                        document.getElementById('game-ui').style.display = '';
                    } else {
                        const lobby = document.getElementById('online-lobby-status');
                        lobby.classList.remove('hidden-start');
                        lobby.classList.add('fade-in');
                        showSetupMessage(`🔄 Riconnesso alla lobby ${roomId}!`, "success");
                    }

                    ascoltaCambiamentiPartita();
                    return;
                }
            }
            clearSessionState();
        } catch (err) {
            console.error("Errore riconnessione online:", err);
        }
    }

    // 2. Controllo ripristino Partita Locale (Offline)
    try {
        const rawLocal = localStorage.getItem('agrigentopoly_local_save');
        if (rawLocal) {
            const localState = JSON.parse(rawLocal);
            if (localState && Array.isArray(localState.players) && localState.players.length >= 2) {
                players = localState.players;
                currentPlayerIndex = localState.currentPlayerIndex || 0;
                diceRolled = localState.diceRolled || false;
                lastDiceRoll = localState.lastDiceRoll || 7;
                gameLogs = localState.gameLogs || [];

                if (localState.boardSpaces) {
                    Object.keys(localState.boardSpaces).forEach(pos => {
                        if (boardSpaces[pos]) {
                            boardSpaces[pos].owner = localState.boardSpaces[pos].owner !== undefined ? localState.boardSpaces[pos].owner : null;
                            boardSpaces[pos].houses = localState.boardSpaces[pos].houses || 0;
                            boardSpaces[pos].mortgaged = localState.boardSpaces[pos].mortgaged || false;
                        }
                    });
                }

                document.getElementById('setup-screen').style.display = 'none';
                document.getElementById('game-ui').style.display = '';
                document.getElementById('dice1').textContent = localState.d1 || '1';
                document.getElementById('dice2').textContent = localState.d2 || '1';
                document.getElementById('dice-result').textContent = localState.diceResultText || '';

                if (localState.btnRollVisible === false) {
                    document.getElementById('btn-roll').style.display = 'none';
                    document.getElementById('btn-next').style.display = 'block';
                }

                updatePlayersUI();
                updateBoardTokens();
                renderGameLogs();
                Object.keys(boardSpaces).forEach(pos => updateSpaceVisuals(pos));
            }
        }
    } catch (e) {
        console.error("Errore ripristino partita locale:", e);
    }
});