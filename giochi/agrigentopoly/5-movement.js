// 5-movement.js
async function rollDice() {
    if (diceRolled) return;
    
    let player = players[currentPlayerIndex];
    if (player.isBankrupt) return;

    if (isOnline && currentPlayerIndex !== myPlayerId) {
        await showGameAlert("Non è il tuo turno", "Attendi che l'altro giocatore finisca la sua mossa.", "⏳");
        return;
    }

    if (player.inJail) {
        const payBail = await showGameConfirm(
            "Sei in Prigione! 🚨",
            `${player.name}, vuoi pagare 50 € di cauzione per uscire subito ed effettuare il lancio?`,
            "🚓",
            "Paga 50 €",
            "Tenta il Doppio"
        );
        if (payBail) {
            if (player.money >= 50) {
                changeMoney(currentPlayerIndex, -50);
                player.inJail = false;
                player.jailTurns = 0;
                addGameLog(`🔓 ${player.name} paga 50 € di cauzione ed esce di prigione.`);
                await showGameAlert("Libero!", "Sei uscito di prigione pagando la cauzione!", "🔓");
                updatePlayersUI();
                saveGame();
            } else {
                await showGameAlert("Fondi Insufficienti", "Non hai abbastanza soldi! Devi tentare di fare un doppio.", "💸");
            }
        }
    }

    diceRolled = true; 

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const totale = d1 + d2;
    lastDiceRoll = totale;
    const isDouble = (d1 === d2);

    const dice1El = document.getElementById('dice1');
    const dice2El = document.getElementById('dice2');
    
    dice1El.style.transform = 'rotate(360deg)';
    dice2El.style.transform = 'rotate(-360deg)';
    
    setTimeout(async () => {
        dice1El.textContent = d1;
        dice2El.textContent = d2;
        dice1El.style.transform = 'none';
        dice2El.style.transform = 'none';
        
        document.getElementById('dice-result').textContent = `Hai fatto ${totale}!`;
        addGameLog(`🎲 ${player.name} tira ${d1} + ${d2} = ${totale}${isDouble ? ' (Doppio!)' : ''}`);
        
        if (player.inJail) {
            if (isDouble) {
                document.getElementById('dice-result').textContent += ' 🔓 Doppio! Sei Libero!';
                player.inJail = false;
                player.jailTurns = 0;
                player.consecutiveDoubles = 0;
                addGameLog(`🔓 ${player.name} fa doppio ed esce di prigione!`);
                await moveCurrentPlayer(totale);
                document.getElementById('btn-roll').style.display = 'none';
                document.getElementById('btn-next').style.display = 'block';
            } else {
                player.jailTurns++;
                document.getElementById('dice-result').textContent += ' 🔒 Niente doppio. Resti dentro.';
                if (player.jailTurns >= 3) {
                    await showGameAlert("Fine Pena", "Sei rimasto dentro per 3 turni. Paghi 50 € di multa forzata ed esci.", "⚖️");
                    if (player.money < 50) {
                        await handleBankruptcy(currentPlayerIndex, null);
                    } else {
                        changeMoney(currentPlayerIndex, -50);
                        player.inJail = false;
                        player.jailTurns = 0;
                        addGameLog(`⚖️ ${player.name} sconta 3 turni, paga 50 € ed esce.`);
                        await moveCurrentPlayer(totale);
                    }
                }
                document.getElementById('btn-roll').style.display = 'none';
                document.getElementById('btn-next').style.display = 'block';
            }
        } else {
            if (isDouble) {
                player.consecutiveDoubles++;
                if (player.consecutiveDoubles === 3) {
                    document.getElementById('dice-result').textContent += ' 🚨 3 Doppi! Eccesso di velocità!';
                    player.consecutiveDoubles = 0;
                    addGameLog(`🚨 ${player.name} fa 3 doppi di fila e finisce in prigione!`);
                    await sendToJail(currentPlayerIndex);
                    return;
                }
            } else {
                player.consecutiveDoubles = 0;
            }

            await moveCurrentPlayer(totale);
            document.getElementById('btn-roll').style.display = 'none';
            document.getElementById('btn-next').style.display = 'block';

            if(isDouble && !player.isBankrupt && !player.inJail) {
                document.getElementById('dice-result').textContent += ' 🏆 Doppi! Tira di nuovo!';
                diceRolled = false; 
                document.getElementById('btn-roll').style.display = 'block';
                document.getElementById('btn-next').style.display = 'none';
            }
        }
        saveGame();
    }, 200);
}

async function moveCurrentPlayer(steps) {
    let player = players[currentPlayerIndex];
    let oldPos = player.position;
    let newPos = oldPos + steps;

    if (newPos >= 40) {
        newPos = newPos % 40;
        changeMoney(currentPlayerIndex, 200); 
        addGameLog(`💵 ${player.name} passa dal VIA e ritira 200 €.`);
        await showGameAlert("Passaggio dal VIA!", `${player.name} è passato dal VIA! Incassa 200 €.`, "💵");
    }

    player.position = newPos;
    updateBoardTokens();
    saveGame();
    
    await new Promise(r => setTimeout(r, 300));
    await handleSpaceAction(currentPlayerIndex, newPos);
}

async function jumpToSpace(playerIndex, targetSpace, checkVia) {
    let player = players[playerIndex];
    if (checkVia && targetSpace < player.position) {
        changeMoney(playerIndex, 200);
        addGameLog(`💵 ${player.name} passa dal VIA e ritira 200 €.`);
        await showGameAlert("Passaggio dal VIA!", `${player.name} passa dal VIA! Incassa 200 €.`, "💵");
    }
    player.position = targetSpace;
    updateBoardTokens();
    saveGame();
    await new Promise(r => setTimeout(r, 300));
    await handleSpaceAction(playerIndex, targetSpace);
}

async function endTurn() {
    diceRolled = false;
    let activePlayers = players.filter(p => !p.isBankrupt);
    if (activePlayers.length <= 1) {
        addGameLog(`👑 ${activePlayers[0].name} vince la partita!`);
        await showGameAlert("PARTITA TERMINATA!", `🏆 HA VINTO ${activePlayers[0].name}!!! È il padrone assoluto di Agrigento!`, "👑");
        document.getElementById('btn-roll').disabled = true;
        document.getElementById('btn-next').disabled = true;
        saveGame();
        return;
    }

    do {
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
    } while (players[currentPlayerIndex].isBankrupt);
    
    players[currentPlayerIndex].consecutiveDoubles = 0; 
    
    document.getElementById('dice-result').textContent = '';
    document.getElementById('btn-roll').style.display = 'block';
    document.getElementById('btn-next').style.display = 'none';
    
    updatePlayersUI();
    saveGame();
    
    if (players[currentPlayerIndex].isSkipped) {
        players[currentPlayerIndex].isSkipped = false;
        addGameLog(`🚦 ${players[currentPlayerIndex].name} salta il turno nel traffico.`);
        await showGameAlert("Turno Saltato!", `🚦 Il turno di ${players[currentPlayerIndex].name} viene saltato! È bloccato alla rotonda.`, "🚦");
        saveGame();
        await endTurn();
    }
}