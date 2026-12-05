// 8b-multiplayer-sync.js

async function syncGameState() {
    if (!isOnline || !roomId) return;
    
    const d1Text = document.getElementById('dice1').textContent;
    const d2Text = document.getElementById('dice2').textContent;
    const resText = document.getElementById('dice-result').textContent;

    try {
        await window.db.collection("games").doc(roomId).update({
            players: players,
            currentPlayerIndex: currentPlayerIndex,
            diceRolled: diceRolled,
            lastDiceRoll: lastDiceRoll,
            boardSpaces: boardSpaces,
            d1: parseInt(d1Text) || 1,
            d2: parseInt(d2Text) || 1,
            diceResultText: resText,
            auctionData: auctionData,
            tradeData: tradeData,
            gameLogs: gameLogs
        });
    } catch (e) {
        console.error("Errore syncGameState:", e);
    }
}

async function executeAtomicPropertyPurchase(playerIndex, position) {
    if (!isOnline || !roomId) return;
    const gameRef = window.db.collection("games").doc(roomId);

    try {
        await window.db.runTransaction(async (transaction) => {
            const doc = await transaction.get(gameRef);
            if (!doc.exists) return;

            const data = doc.data();
            const remoteSpace = data.boardSpaces[position];
            const remotePlayer = data.players[playerIndex];

            if (!remoteSpace || remoteSpace.owner !== null) {
                throw new Error("ALREADY_OWNED");
            }
            if (remotePlayer.money < remoteSpace.price) {
                throw new Error("NO_FUNDS");
            }

            remotePlayer.money -= remoteSpace.price;
            remoteSpace.owner = playerIndex;

            const logEntry = {
                time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
                text: `🏷️ ${remotePlayer.name} acquista ${remoteSpace.name} per ${remoteSpace.price} €.`
            };
            const updatedLogs = [logEntry, ...(data.gameLogs || [])].slice(0, 35);

            players[playerIndex].money = remotePlayer.money;
            boardSpaces[position].owner = playerIndex;
            gameLogs = updatedLogs;

            transaction.update(gameRef, {
                players: data.players,
                boardSpaces: data.boardSpaces,
                gameLogs: updatedLogs
            });
        });

        updatePlayersUI();
        updateSpaceVisuals(position);
        renderGameLogs();
    } catch (e) {
        console.error("Errore acquisto atomico:", e);
        if (e.message === "ALREADY_OWNED") {
            await showGameAlert("Troppo Tardi!", "Questa proprietà è già stata acquistata!", "⚠️");
        }
    }
}

async function executeAtomicTrade(proposal) {
    if (!isOnline || !roomId) return;
    const gameRef = window.db.collection("games").doc(roomId);

    try {
        await window.db.runTransaction(async (transaction) => {
            const doc = await transaction.get(gameRef);
            if (!doc.exists) return;

            const data = doc.data();
            const fromP = data.players[proposal.fromId];
            const toP = data.players[proposal.toId];

            fromP.money -= proposal.offerMoney;
            toP.money += proposal.offerMoney;

            toP.money -= proposal.requestMoney;
            fromP.money += proposal.requestMoney;

            proposal.offerProps.forEach(pos => {
                if (data.boardSpaces[pos]) data.boardSpaces[pos].owner = proposal.toId;
            });
            proposal.requestProps.forEach(pos => {
                if (data.boardSpaces[pos]) data.boardSpaces[pos].owner = proposal.fromId;
            });

            const logEntry = {
                time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
                text: `🤝 Scambio completato tra ${fromP.name} e ${toP.name}!`
            };
            const updatedLogs = [logEntry, ...(data.gameLogs || [])].slice(0, 35);
            const finishedTrade = { ...proposal, status: 'accepted' };

            transaction.update(gameRef, {
                players: data.players,
                boardSpaces: data.boardSpaces,
                tradeData: finishedTrade,
                gameLogs: updatedLogs
            });
        });
    } catch (e) {
        console.error("Errore scambio atomico:", e);
    }
}