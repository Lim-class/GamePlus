// 8d-multiplayer-events.js

let isProcessingTrade = false; 

function handleOnlineTrade() {
    if (!tradeData || isProcessingTrade) return;

    // 1. Il destinatario riceve la proposta di scambio
    if (tradeData.status === 'pending' && tradeData.toId === myPlayerId) {
        isProcessingTrade = true;
        setTimeout(async () => {
            await evaluateTradeProposal(tradeData);
            isProcessingTrade = false;
        }, 250);
    }
    // 2. Il proponente viene notificato dell'esito (accettato o rifiutato)
    else if ((tradeData.status === 'accepted' || tradeData.status === 'rejected') && tradeData.fromId === myPlayerId) {
        isProcessingTrade = true;
        const targetName = players[tradeData.toId] ? players[tradeData.toId].name : 'L\'avversario';
        const wasAccepted = tradeData.status === 'accepted';
        
        (async () => {
            tradeData = null;
            await syncGameState();
            if (wasAccepted) {
                await showGameAlert("Scambio Accettato! 🎉", `${targetName} ha accettato la tua offerta!`, "🤝");
            } else {
                await showGameAlert("Scambio Rifiutato", `${targetName} ha rifiutato la tua proposta.`, "🚫");
            }
            isProcessingTrade = false;
        })();
    }
}

function handleOnlineAuction() {
    if (!auctionData || isProcessingTrade) return;

    // 1. GESTIONE DEI RILANCI E DEI PASSI
    if (auctionData.status === "active") {
        let currentTurnId = auctionData.activeBidders[auctionData.turnIndex];
        
        if (currentTurnId === myPlayerId) {
            isProcessingTrade = true;
            
            setTimeout(async () => {
                let propertyName = boardSpaces[auctionData.propertyPos].name;
                let highestBidderName = auctionData.highestBidder !== null ? players[auctionData.highestBidder].name : "Nessuno";
                
                let choice = await showAuctionModal(
                    propertyName,
                    auctionData.currentBid,
                    highestBidderName,
                    players[myPlayerId].name,
                    players[myPlayerId].money
                );

                if (choice.action === 'pass') {
                    addGameLog(`⏭️ ${players[myPlayerId].name} passa all'asta per ${propertyName}.`);
                    auctionData.consecutivePasses++;
                    auctionData.turnIndex = (auctionData.turnIndex + 1) % auctionData.activeBidders.length;
                } else if (choice.action === 'quit') {
                    addGameLog(`🚪 ${players[myPlayerId].name} si ritira dall'asta per ${propertyName}.`);
                    auctionData.activeBidders.splice(auctionData.turnIndex, 1);
                    if (auctionData.activeBidders.length > 0) {
                        auctionData.turnIndex = auctionData.turnIndex % auctionData.activeBidders.length;
                    }
                } else if (choice.action === 'bid') {
                    addGameLog(`💰 ${players[myPlayerId].name} offre ${choice.amount} € per ${propertyName}!`);
                    auctionData.currentBid = choice.amount;
                    auctionData.highestBidder = myPlayerId;
                    auctionData.consecutivePasses = 0; 
                    auctionData.turnIndex = (auctionData.turnIndex + 1) % auctionData.activeBidders.length;
                }

                // CONTROLLO FINE ASTA LUNGA
                let endAuction = false;
                if (auctionData.activeBidders.length === 0) endAuction = true;
                else if (auctionData.activeBidders.length === 1 && auctionData.highestBidder !== null) endAuction = true;
                else if (auctionData.highestBidder === null && auctionData.consecutivePasses >= auctionData.activeBidders.length) endAuction = true;
                else if (auctionData.highestBidder !== null && auctionData.consecutivePasses >= auctionData.activeBidders.length - 1) endAuction = true;

                if (endAuction) {
                    let finalWinner = null;
                    if (auctionData.highestBidder !== null && auctionData.activeBidders.includes(auctionData.highestBidder)) {
                        finalWinner = auctionData.highestBidder;
                    } else if (auctionData.activeBidders.length === 1 && auctionData.highestBidder !== null) {
                        finalWinner = auctionData.highestBidder; 
                    }
                    await chiudiAstaOnline(finalWinner, auctionData.currentBid);
                } else {
                    await syncGameState();
                }
                
                isProcessingTrade = false;
            }, 300);
        }
    } 
    
    // 2. GESTIONE FINE ASTA (Annuncio a tutti)
    else if (auctionData.status === "finished") {
        isProcessingTrade = true;
        let propertyName = boardSpaces[auctionData.propertyPos].name;
        
        (async () => {
            if (auctionData.winnerId !== null) {
                let winnerName = players[auctionData.winnerId].name;
                await showGameAlert("🎉 ASTA CONCLUSA!", `${winnerName} si aggiudica ${propertyName} per ${auctionData.finalPrice} €!`, "🏆");
            } else {
                let text = auctionData.type === "player" ? "al venditore" : "alla Banca";
                await showGameAlert("🛑 ASTA CONCLUSA!", `Tutti hanno passato o abbandonato, il terreno resta ${text}.`, "🏛️");
            }
            
            if (myPlayerId === 0) {
                auctionData = null;
                await syncGameState();
            } else {
                auctionData = null; 
            }
            
            isProcessingTrade = false;
        })();
    }
}

async function chiudiAstaOnline(winnerId, price) {
    const propertyPos = auctionData.propertyPos;
    const propertyName = boardSpaces[propertyPos].name;
    const auctionType = auctionData.type;
    const sellerId = auctionData.sellerId;

    auctionData.status = "finished";
    auctionData.winnerId = winnerId;
    auctionData.finalPrice = price;

    if (winnerId !== null) {
        addGameLog(`🏆 ${players[winnerId].name} vince l'asta di ${propertyName} per ${price} €!`);
    } else {
        addGameLog(`🛑 Asta per ${propertyName} conclusa senza offerte.`);
    }

    if (isOnline && roomId) {
        const gameRef = window.db.collection("games").doc(roomId);
        try {
            await window.db.runTransaction(async (transaction) => {
                const doc = await transaction.get(gameRef);
                if (!doc.exists) return;
                const data = doc.data();

                if (winnerId !== null) {
                    data.players[winnerId].money -= price;
                    if (auctionType === "player" && sellerId !== null) {
                        data.players[sellerId].money += price;
                    }
                    data.boardSpaces[propertyPos].owner = winnerId;
                }

                transaction.update(gameRef, {
                    players: data.players,
                    boardSpaces: data.boardSpaces,
                    auctionData: auctionData,
                    gameLogs: gameLogs
                });
            });
        } catch (err) {
            console.error("Errore chiusura transazione asta:", err);
        }
    }

    if (winnerId !== null) {
        players[winnerId].money -= price; 
        if (auctionType === "player" && sellerId !== null) {
            players[sellerId].money += price;
        }
        boardSpaces[propertyPos].owner = winnerId; 
    }

    updatePlayersUI();
    updateSpaceVisuals(propertyPos);
    renderGameLogs();
}