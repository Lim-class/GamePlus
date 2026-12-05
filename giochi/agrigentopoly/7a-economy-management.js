// 7a-economy-management.js

async function manageProperties(playerIndex) {
    if (isOnline && playerIndex !== myPlayerId) {
        await showGameAlert("Accesso Negato", "Non puoi gestire i beni degli altri giocatori!", "🚫");
        return;
    }

    await showPropertyManagerModal(playerIndex);
}

async function toggleMortgage(playerIndex, position) {
    let space = boardSpaces[position];
    if (space.houses > 0) {
        await showGameAlert("Operazione Impossibile", "Non puoi ipotecare un terreno edificato! Vendi prima tutte le case.", "⚠️");
        return;
    }

    if (!space.mortgaged) {
        let mortgageValue = space.price / 2;
        space.mortgaged = true;
        changeMoney(playerIndex, mortgageValue);
        addGameLog(`🔒 ${players[playerIndex].name} ipoteca ${space.name} (+${mortgageValue} €).`);
        await showGameAlert("Terreno Ipotecato", `Hai ipotecato ${space.name}. La Banca ti eroga ${mortgageValue} €.`, "🔒");
    } else {
        let unmortgageCost = Math.round((space.price / 2) * 1.1); 
        if (players[playerIndex].money >= unmortgageCost) {
            space.mortgaged = false;
            changeMoney(playerIndex, -unmortgageCost);
            addGameLog(`🔓 ${players[playerIndex].name} riscatta ${space.name} (-${unmortgageCost} €).`);
            await showGameAlert("Terreno Riscattato", `Hai riscattato ${space.name} pagando ${unmortgageCost} € (inclusi interessi).`, "🔓");
        } else {
            await showGameAlert("Fondi Insufficienti", `Fondi insufficienti per riscattare. Ti servono ${unmortgageCost} €.`, "💸");
        }
    }
    updateSpaceVisuals(position);
    saveGame();
}

async function sellHouse(playerIndex, position) {
    let space = boardSpaces[position];
    if (space.type !== "property" || space.houses === 0) {
        await showGameAlert("Nessuna Casa", "Non ci sono case da vendere su questa proprietà.", "ℹ️");
        return;
    }
    if (!canSellUniformly(space.group, space.houses)) {
        await showGameAlert("Vendita non uniforme", "Devi prima vendere le case dai terreni dello stesso colore che ne hanno di più!", "⚖️");
        return;
    }
    let refund = space.housePrice / 2;
    space.houses--;
    changeMoney(playerIndex, refund);
    addGameLog(`🏚️ ${players[playerIndex].name} vende una casa su ${space.name} (+${refund} €).`);
    await showGameAlert("Immobile Venduto", `Hai venduto un immobile su ${space.name}. Recuperi ${refund} €.`, "🏚️");
    updateSpaceVisuals(position);
    saveGame();
}