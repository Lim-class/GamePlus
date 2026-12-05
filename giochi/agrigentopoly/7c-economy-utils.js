// 7c-economy-utils.js

function ownsColorSet(playerIndex, groupName) {
    let spacesInGroup = Object.values(boardSpaces).filter(s => s.group === groupName);
    return spacesInGroup.every(s => s.owner === playerIndex);
}

function canBuildUniformly(groupName, currentHouses) {
    let spacesInGroup = Object.values(boardSpaces).filter(s => s.group === groupName);
    return spacesInGroup.every(s => s.houses >= currentHouses);
}

function canSellUniformly(groupName, currentHouses) {
    let spacesInGroup = Object.values(boardSpaces).filter(s => s.group === groupName);
    return spacesInGroup.every(s => s.houses <= currentHouses);
}

function calculateRent(position) {
    let space = boardSpaces[position];
    if (space.mortgaged) return 0; 
    
    if (space.type === "property") {
        let rent = space.rent[space.houses];
        if (space.houses === 0 && ownsColorSet(space.owner, space.group)) rent *= 2;
        return rent;
    }
    if (space.type === "transport" || space.type === "special") {
        let count = Object.values(boardSpaces).filter(s => s.type === space.type && s.owner === space.owner).length;
        const idx = Math.min(count - 1, space.rent.length - 1);
        return space.rent[idx] || space.rent[0];
    }
    if (space.type === "utility") {
        let count = Object.values(boardSpaces).filter(s => s.type === "utility" && s.owner === space.owner).length;
        const diceTotal = lastDiceRoll || 7;
        const multiplier = count >= 2 ? 10 : 4;
        return diceTotal * multiplier;
    }
    return 0;
}

async function handleBankruptcy(playerIndex, creditorIndex) {
    let player = players[playerIndex];
    player.isBankrupt = true; player.money = 0;
    
    let transferredProps = [];

    Object.keys(boardSpaces).forEach(pos => {
        let space = boardSpaces[pos];
        if (space.owner === playerIndex) {
            space.houses = 0;
            if (creditorIndex !== null && creditorIndex !== undefined) {
                space.owner = creditorIndex;
                transferredProps.push(space.name);
            } else {
                space.owner = null; space.mortgaged = false;
                transferredProps.push(space.name);
            }
        }
    });

    let detailMsg = `${player.name} è in BANCAROTTA e viene eliminato dal gioco!`;
    if (transferredProps.length > 0) {
        if (creditorIndex !== null && creditorIndex !== undefined) {
            detailMsg += `\n\n🏰 Le sue proprietà (${transferredProps.join(', ')}) passano a ${players[creditorIndex].name}!`;
        } else {
            detailMsg += `\n\n🏢 Le sue proprietà (${transferredProps.join(', ')}) tornano alla Banca!`;
        }
    }
    
    addGameLog(`💀 ${player.name} va in BANCAROTTA!`);
    await showGameAlert("❌ BANCAROTTA!", detailMsg, "💀");
    updateBoardTokens();
    Object.keys(boardSpaces).forEach(pos => updateSpaceVisuals(pos));
    updatePlayersUI();
    saveGame();
}