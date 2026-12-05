// 7b-economy-auctions.js

async function startPlayerAuction(sellerIndex, position) {
    let space = boardSpaces[position];
    let seller = players[sellerIndex];

    if (space.houses > 0) {
        await showGameAlert("Terreno Edificato", "Non puoi mettere all'asta un terreno edificato! Vendi prima tutte le case/alberghi.", "⚠️");
        return;
    }

    let activeBidders = players.filter(p => !p.isBankrupt && p.id !== sellerIndex);

    if (activeBidders.length === 0) {
        await showGameAlert("Nessun Acquirente", "Non ci sono altri giocatori attivi per l'asta.", "🚫");
        return;
    }

    let basePriceInput = await showGamePrompt(
        `Asta Privata: ${space.name}`,
        "A che prezzo base (in €) vuoi far partire l'asta?",
        {
            icon: "🔨",
            inputType: "number",
            defaultValue: Math.floor(space.price / 2),
            confirmText: "Avvia Asta",
            validate: (val) => {
                const n = parseInt(val);
                if (isNaN(n) || n < 0) return "Inserisci un importo valido (maggiore o uguale a 0).";
                return null;
            }
        }
    );

    if (basePriceInput === null) return; 
    let currentBid = parseInt(basePriceInput);

    // --- LOGICA ONLINE: INIZIALIZZA ASTA LUNGA A TURNI ---
    if (isOnline) {
        if (auctionData !== null) {
            await showGameAlert("Asta Occupata", "C'è già un'asta in corso sul server. Attendi.", "⏳");
            return;
        }
        
        auctionData = {
            status: "active",
            type: "player",
            sellerId: sellerIndex,
            propertyPos: position,
            currentBid: currentBid,
            highestBidder: null,
            activeBidders: activeBidders.map(p => p.id),
            turnIndex: 0,
            consecutivePasses: 0, 
            winnerId: null,
            finalPrice: 0
        };

        await showGameAlert("Asta Avviata!", `🔨 Asta iniziata! Il sistema chiederà le offerte a turno. Se nessuno rilancia dopo di te, vinci.`, "🔨");
        saveGame();
        return;
    }

    // --- LOGICA OFFLINE: CICLO LUNGO ---
    let highestBidder = null;
    let consecutivePasses = 0;
    let turnIndex = 0;
    
    await showGameAlert("Asta Privata!", `🔨 INIZIA L'ASTA DI ${seller.name} PER: ${space.name}! (Base: ${currentBid} €)`, "🔨");

    while (true) {
        let bidder = activeBidders[turnIndex];
        let highestBidderName = highestBidder ? highestBidder.name : "Nessuno";

        let choice = await showAuctionModal(space.name, currentBid, highestBidderName, bidder.name, bidder.money);
        
        if (choice.action === 'quit') {
            await showGameAlert("Ritirato", `${bidder.name} si ritira definitivamente dall'asta!`, "🚪");
            activeBidders.splice(turnIndex, 1);
            if (turnIndex >= activeBidders.length && activeBidders.length > 0) {
                 turnIndex = 0;
            }
        } else if (choice.action === 'pass') {
            consecutivePasses++;
            turnIndex = (turnIndex + 1) % activeBidders.length;
        } else if (choice.action === 'bid') {
            currentBid = choice.amount;
            highestBidder = bidder;
            consecutivePasses = 0; 
            turnIndex = (turnIndex + 1) % activeBidders.length;
        }

        if (activeBidders.length === 0) break;
        if (activeBidders.length === 1 && highestBidder !== null) break;
        if (highestBidder === null && consecutivePasses >= activeBidders.length) break; 
        if (highestBidder !== null && consecutivePasses >= activeBidders.length - 1) break; 
    }

    if (highestBidder) {
        highestBidder.money -= currentBid; 
        seller.money += currentBid;
        space.owner = highestBidder.id;
        await showGameAlert("AGGIUDICATO! 🎉", `${highestBidder.name} compra ${space.name} da ${seller.name} per ${currentBid} €!`, "🏆");
        updatePlayersUI(); updateSpaceVisuals(position);
    } else {
        await showGameAlert("Asta Deserta", `Nessuno ha fatto offerte valide. ${space.name} resta a ${seller.name}.`, "🛑");
    }
    saveGame();
}

async function startAuction(position) {
    let space = boardSpaces[position];
    let currentBid = 10;
    let activeBidders = players.filter(p => !p.isBankrupt);

    // --- LOGICA ONLINE: INIZIALIZZA ASTA LUNGA (BANCA) ---
    if (isOnline) {
        if (auctionData !== null) {
            await showGameAlert("Asta in Corso", "Asta già attiva. Attendi...", "⏳");
            return;
        }

        auctionData = {
            status: "active",
            type: "bank",
            sellerId: null,
            propertyPos: position,
            currentBid: 10,
            highestBidder: null,
            activeBidders: activeBidders.map(p => p.id),
            turnIndex: 0,
            consecutivePasses: 0,
            winnerId: null,
            finalPrice: 0
        };

        await showGameAlert("Asta della Banca!", `🔨 La Banca mette all'Asta ${space.name}! (Base: 10 €). Il sistema gestirà i turni continui.`, "🔨");
        saveGame();
        return;
    }

    // --- LOGICA OFFLINE: CICLO LUNGO (BANCA) ---
    let highestBidder = null;
    let consecutivePasses = 0;
    let turnIndex = 0;
    await showGameAlert("Asta della Banca!", `🔨 INIZIA L'ASTA PER: ${space.name}! (Base: 10 €)`, "🔨");

    while (true) {
        let bidder = activeBidders[turnIndex];
        let highestBidderName = highestBidder ? highestBidder.name : "Nessuno";

        let choice = await showAuctionModal(space.name, currentBid, highestBidderName, bidder.name, bidder.money);
        
        if (choice.action === 'quit') {
            await showGameAlert("Ritirato", `${bidder.name} si ritira dall'asta!`, "🚪");
            activeBidders.splice(turnIndex, 1);
            if (turnIndex >= activeBidders.length && activeBidders.length > 0) turnIndex = 0;
        } else if (choice.action === 'pass') {
            consecutivePasses++;
            turnIndex = (turnIndex + 1) % activeBidders.length;
        } else if (choice.action === 'bid') {
            currentBid = choice.amount; 
            highestBidder = bidder;
            consecutivePasses = 0;
            turnIndex = (turnIndex + 1) % activeBidders.length;
        }

        if (activeBidders.length === 0) break;
        if (activeBidders.length === 1 && highestBidder !== null) break;
        if (highestBidder === null && consecutivePasses >= activeBidders.length) break;
        if (highestBidder !== null && consecutivePasses >= activeBidders.length - 1) break;
    }

    if (highestBidder) {
        highestBidder.money -= currentBid; space.owner = highestBidder.id;
        await showGameAlert("AGGIUDICATO! 🎉", `${highestBidder.name} compra ${space.name} per ${currentBid} €!`, "🏆");
        updatePlayersUI(); updateSpaceVisuals(position);
    } else {
        await showGameAlert("Asta Deserta", "Nessuno ha fatto offerte. Il terreno resta alla Banca.", "🏛️");
    }
    saveGame();
}