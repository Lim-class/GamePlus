// modal-ui.js
// Sistema centralizzato per Modali HTML/CSS non bloccanti, Carte Contratto e Scambi (Trading)

function closeGameModal() {
    const modal = document.getElementById('custom-game-modal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('modal-body').innerHTML = '';
        document.getElementById('modal-actions').innerHTML = '';
    }
}

function showGameAlert(title, message, icon = 'ℹ️', btnText = 'OK') {
    return new Promise((resolve) => {
        const modal = document.getElementById('custom-game-modal');
        document.getElementById('modal-icon').textContent = icon;
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = `<p>${message}</p>`;

        const actions = document.getElementById('modal-actions');
        actions.innerHTML = '';

        const okBtn = document.createElement('button');
        okBtn.className = 'btn-modal-primary';
        okBtn.textContent = btnText;
        okBtn.onclick = () => {
            closeGameModal();
            resolve(true);
        };

        actions.appendChild(okBtn);
        modal.style.display = 'flex';
        okBtn.focus();
    });
}

function showGameConfirm(title, message, icon = '❓', yesText = 'Conferma', noText = 'Annulla') {
    return new Promise((resolve) => {
        const modal = document.getElementById('custom-game-modal');
        document.getElementById('modal-icon').textContent = icon;
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = `<p>${message}</p>`;

        const actions = document.getElementById('modal-actions');
        actions.innerHTML = '';

        const yesBtn = document.createElement('button');
        yesBtn.className = 'btn-modal-primary';
        yesBtn.textContent = yesText;
        yesBtn.onclick = () => {
            closeGameModal();
            resolve(true);
        };

        const noBtn = document.createElement('button');
        noBtn.className = 'btn-modal-danger';
        noBtn.textContent = noText;
        noBtn.onclick = () => {
            closeGameModal();
            resolve(false);
        };

        actions.appendChild(yesBtn);
        actions.appendChild(noBtn);
        modal.style.display = 'flex';
        yesBtn.focus();
    });
}

function showGamePrompt(title, message, options = {}) {
    const {
        icon = '✏️',
        placeholder = '',
        defaultValue = '',
        inputType = 'text',
        confirmText = 'Conferma',
        cancelText = 'Annulla',
        validate = null
    } = options;

    return new Promise((resolve) => {
        const modal = document.getElementById('custom-game-modal');
        document.getElementById('modal-icon').textContent = icon;
        document.getElementById('modal-title').textContent = title;

        const body = document.getElementById('modal-body');
        body.innerHTML = `
            <p>${message}</p>
            <input type="${inputType}" id="modal-prompt-input" class="game-modal-input" placeholder="${placeholder}" value="${defaultValue}">
            <div id="modal-prompt-error" class="game-modal-error"></div>
        `;

        const inputEl = document.getElementById('modal-prompt-input');
        const errorEl = document.getElementById('modal-prompt-error');

        const actions = document.getElementById('modal-actions');
        actions.innerHTML = '';

        const submit = () => {
            const val = inputEl.value.trim();
            if (validate) {
                const errMsg = validate(val);
                if (errMsg) {
                    errorEl.textContent = errMsg;
                    return;
                }
            }
            closeGameModal();
            resolve(val);
        };

        const okBtn = document.createElement('button');
        okBtn.className = 'btn-modal-primary';
        okBtn.textContent = confirmText;
        okBtn.onclick = submit;

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn-modal-secondary';
        cancelBtn.textContent = cancelText;
        cancelBtn.onclick = () => {
            closeGameModal();
            resolve(null);
        };

        inputEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') submit();
            if (e.key === 'Escape') cancelBtn.click();
        });

        actions.appendChild(okBtn);
        actions.appendChild(cancelBtn);
        modal.style.display = 'flex';
        inputEl.focus();
        inputEl.select();
    });
}

/**
 * Modale Carta Contratto & Dettagli Casella (Click sulle caselle del tabellone)
 */
function showSpaceDetailsModal(position) {
    const space = boardSpaces[position];
    const modal = document.getElementById('custom-game-modal');
    const actions = document.getElementById('modal-actions');
    actions.innerHTML = '';

    if (!space) {
        const specialDescriptions = {
            0: { icon: '🏁', title: 'VIA!', desc: 'Ogni volta che passi o ti fermi sul VIA ritiri 200 € dalla Banca.' },
            3: { icon: '🃏', title: 'A Sorte', desc: 'Pesca una carta dal mazzo "A Sorte": può portarti fortuna, imprevisti o spostamenti!' },
            10: { icon: '🚗', title: 'Parcheggio Gratuito', desc: 'Area di sosta libera ad Agrigento. Nessun pedaggio da pagare.' },
            13: { icon: '🃏', title: 'A Sorte', desc: 'Pesca una carta dal mazzo "A Sorte": può portarti fortuna, imprevisti o spostamenti!' },
            18: { icon: '🃏', title: 'A Sorte', desc: 'Pesca una carta dal mazzo "A Sorte": può portarti fortuna, imprevisti o spostamenti!' },
            20: { icon: '🚨', title: 'Vai in Prigione!', desc: 'Infrazione grave! Vieni trasferito direttamente all\'ex Carcere di San Vito senza passare dal VIA.' },
            28: { icon: '🃏', title: 'A Sorte', desc: 'Pesca una carta dal mazzo "A Sorte": può portarti fortuna, imprevisti o spostamenti!' },
            30: { icon: '⛓️', title: 'Prigione / Transito', desc: 'Se sei qui di passaggio non succede nulla. Se sei detenuto, puoi pagare 50 € di cauzione o tentare un doppio entro 3 turni.' },
            38: { icon: '🃏', title: 'A Sorte', desc: 'Pesca una carta dal mazzo "A Sorte": può portarti fortuna, imprevisti o spostamenti!' }
        };
        const info = specialDescriptions[position] || { icon: '📍', title: `Casella #${position}`, desc: 'Casella del tabellone di Agrigentopoly.' };
        showGameAlert(info.title, info.desc, info.icon, 'Chiudi');
        return;
    }

    const colorMap = {
        rosso: '#e74c3c', arancione: '#f39c12', azzurro: '#5dade2',
        marrone: '#8b4513', viola: '#8e44ad', verde: '#27ae60',
        giallo: '#d4ac0d', rosa: '#ec407a', stazioni: '#34495e', utenze: '#2980b9', cultura: '#16a085'
    };
    const headerColor = colorMap[space.group] || '#16a085';

    const ownerObj = (space.owner !== null && players[space.owner]) ? players[space.owner] : null;
    const ownerText = ownerObj
        ? `${ownerObj.token} <strong>${ownerObj.name}</strong> ${space.mortgaged ? '<span style="color:#e74c3c;">(IPOTECATA)</span>' : ''}`
        : '<span style="color:#27ae60; font-weight:bold;">Disponibile (Banca)</span>';

    let rentTableHtml = '';

    if (space.type === 'property') {
        const hasSet = ownerObj && ownsColorSet(space.owner, space.group);
        rentTableHtml = `
            <div class="deed-row ${space.houses === 0 && !hasSet ? 'highlight' : ''}"><span>Rendita terreno base</span><span>${space.rent[0]} €</span></div>
            <div class="deed-row ${space.houses === 0 && hasSet ? 'highlight' : ''}"><span>Con gruppo colore completo</span><span>${space.rent[0] * 2} €</span></div>
            <div class="deed-row ${space.houses === 1 ? 'highlight' : ''}"><span>Con 1 Casa 🏠</span><span>${space.rent[1]} €</span></div>
            <div class="deed-row ${space.houses === 2 ? 'highlight' : ''}"><span>Con 2 Case 🏠🏠</span><span>${space.rent[2]} €</span></div>
            <div class="deed-row ${space.houses === 3 ? 'highlight' : ''}"><span>Con 3 Case 🏠🏠🏠</span><span>${space.rent[3]} €</span></div>
            <div class="deed-row ${space.houses === 4 ? 'highlight' : ''}"><span>Con 4 Case 🏠🏠🏠🏠</span><span>${space.rent[4]} €</span></div>
            <div class="deed-row ${space.houses === 5 ? 'highlight' : ''}"><span>Con ALBERGO 🏨</span><span>${space.rent[5]} €</span></div>
        `;
    } else if (space.type === 'transport') {
        rentTableHtml = `
            <div class="deed-row"><span>Con 1 Trasporto</span><span>25 €</span></div>
            <div class="deed-row"><span>Con 2 Trasporti</span><span>50 €</span></div>
            <div class="deed-row"><span>Con 3 Trasporti</span><span>100 €</span></div>
            <div class="deed-row"><span>Con 4 Trasporti</span><span>200 €</span></div>
        `;
    } else if (space.type === 'utility') {
        rentTableHtml = `
            <div class="deed-row"><span>Con 1 Utenza (Luce o Acqua)</span><span>4 × Dadi €</span></div>
            <div class="deed-row"><span>Con entrambe le Utenze</span><span>10 × Dadi €</span></div>
        `;
    } else if (space.type === 'special') {
        rentTableHtml = `
            <div class="deed-row"><span>Con 1 Sito Culturale</span><span>${space.rent[0]} €</span></div>
            <div class="deed-row"><span>Con 2 Siti Culturali</span><span>${space.rent[1]} €</span></div>
            <div class="deed-row"><span>Con tutti e 3 i Siti Culturali</span><span>${space.rent[2]} €</span></div>
        `;
    }

    document.getElementById('modal-icon').textContent = '📜';
    document.getElementById('modal-title').textContent = 'Contratto di Proprietà';

    const body = document.getElementById('modal-body');
    body.innerHTML = `
        <div class="deed-card">
            <div class="deed-header" style="background-color: ${headerColor};">
                ${space.name}
            </div>
            <div class="deed-body">
                ${rentTableHtml}
                <div class="deed-footer-info">
                    <div>💰 <strong>Prezzo Acquisto:</strong> ${space.price} €</div>
                    ${space.housePrice ? `<div>🏗️ <strong>Costo 1 Casa / Albergo:</strong> ${space.housePrice} €</div>` : ''}
                    <div>🔒 <strong>Valore Ipoteca:</strong> ${space.price / 2} € (Riscatto: ${Math.round((space.price / 2) * 1.1)} €)</div>
                    <div>👑 <strong>Proprietario:</strong> ${ownerText}</div>
                </div>
            </div>
        </div>
    `;

    const isMyActiveTurn = space.owner !== null &&
        space.owner === currentPlayerIndex &&
        (!isOnline || myPlayerId === currentPlayerIndex);

    if (isMyActiveTurn) {
        if (space.type === 'property' && !space.mortgaged && space.houses < 5) {
            const hasSet = ownsColorSet(currentPlayerIndex, space.group);
            const uniform = canBuildUniformly(space.group, space.houses);
            const canAfford = players[currentPlayerIndex].money >= space.housePrice;

            const buildBtn = document.createElement('button');
            buildBtn.className = 'btn-modal-primary';
            buildBtn.textContent = space.houses === 4
                ? `🏨 Costruisci Albergo (${space.housePrice} €)`
                : `🏠 Costruisci Casa (${space.housePrice} €)`;

            if (!hasSet || !uniform || !canAfford) {
                buildBtn.disabled = true;
                buildBtn.title = !hasSet ? 'Serve il set completo' : (!uniform ? 'Costruisci in modo uniforme' : 'Fondi insufficienti');
            }

            buildBtn.onclick = async () => {
                closeGameModal();
                await buildHouseOnSpace(currentPlayerIndex, position);
                showSpaceDetailsModal(position);
            };
            actions.appendChild(buildBtn);
        }

        const manageBtn = document.createElement('button');
        manageBtn.className = 'btn-modal-info';
        manageBtn.textContent = '⚙️ Gestisci';
        manageBtn.onclick = async () => {
            closeGameModal();
            await manageProperties(currentPlayerIndex);
        };
        actions.appendChild(manageBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn-modal-secondary';
    closeBtn.textContent = 'Chiudi';
    closeBtn.onclick = () => closeGameModal();
    actions.appendChild(closeBtn);

    modal.style.display = 'flex';
}

/**
 * Modale per proporre uno Scambio (Trading) tra due giocatori
 */
function openTradeBuilder(proposerIndex) {
    if (isOnline && proposerIndex !== myPlayerId) {
        showGameAlert("Non è il tuo turno", "Puoi proporre scambi solo durante il tuo turno.", "⏳");
        return;
    }

    const proposer = players[proposerIndex];
    const opponents = players.filter(p => !p.isBankrupt && p.id !== proposerIndex);
    if (opponents.length === 0) return;

    const modal = document.getElementById('custom-game-modal');
    document.getElementById('modal-icon').textContent = '🤝';
    document.getElementById('modal-title').textContent = 'Proponi uno Scambio';

    const body = document.getElementById('modal-body');
    const opponentOptions = opponents.map(op => `<option value="${op.id}">${op.token} ${op.name} (${op.money} €)</option>`).join('');

    body.innerHTML = `
        <div style="text-align:left; font-size:0.88rem;">
            <label style="font-weight:bold; color:#f1c40f; display:block; margin-bottom:4px;">Scambia con:</label>
            <select id="trade-target-select" style="width:100%; padding:8px; border-radius:6px; margin-bottom:12px; font-weight:bold;">
                ${opponentOptions}
            </select>

            <div style="background:#1a252f; padding:10px; border-radius:8px; margin-bottom:10px; border-left:3px solid #2ecc71;">
                <div style="font-weight:bold; color:#2ecc71; margin-bottom:6px;">📤 Tu offri (${proposer.name}):</div>
                <div id="trade-offer-props" style="max-height:95px; overflow-y:auto; margin-bottom:6px;"></div>
                <input type="number" id="trade-offer-money" min="0" max="${proposer.money}" value="0" placeholder="Denaro offerto (€)" style="width:100%; padding:6px; border-radius:5px; border:1px solid #34495e; background:#2c3e50; color:#fff;">
            </div>

            <div style="background:#1a252f; padding:10px; border-radius:8px; border-left:3px solid #3498db;">
                <div style="font-weight:bold; color:#3498db; margin-bottom:6px;">📥 Tu chiedi in cambio:</div>
                <div id="trade-request-props" style="max-height:95px; overflow-y:auto; margin-bottom:6px;"></div>
                <input type="number" id="trade-request-money" min="0" value="0" placeholder="Denaro richiesto (€)" style="width:100%; padding:6px; border-radius:5px; border:1px solid #34495e; background:#2c3e50; color:#fff;">
            </div>
            <div id="trade-error-msg" class="game-modal-error"></div>
        </div>
    `;

    const targetSelect = document.getElementById('trade-target-select');
    const offerPropsContainer = document.getElementById('trade-offer-props');
    const requestPropsContainer = document.getElementById('trade-request-props');
    const reqMoneyInput = document.getElementById('trade-request-money');

    function renderPropCheckboxes(ownerId, container, inputName) {
        const owned = Object.keys(boardSpaces).filter(pos => boardSpaces[pos].owner === ownerId);
        if (owned.length === 0) {
            container.innerHTML = '<div style="color:#7f8c8d; font-size:0.8rem; font-style:italic;">Nessuna proprietà</div>';
            return;
        }
        container.innerHTML = owned.map(pos => {
            const sp = boardSpaces[pos];
            const hasHouses = sp.houses > 0;
            return `
                <label style="display:flex; align-items:center; gap:6px; margin-bottom:4px; font-size:0.82rem; opacity:${hasHouses ? '0.45' : '1'};">
                    <input type="checkbox" name="${inputName}" value="${pos}" ${hasHouses ? 'disabled' : ''}>
                    <span>${sp.name} (${sp.price} €) ${sp.mortgaged ? '🔒' : ''} ${hasHouses ? '🏠 (vendi case prima)' : ''}</span>
                </label>
            `;
        }).join('');
    }

    function refreshLists() {
        const targetId = parseInt(targetSelect.value);
        renderPropCheckboxes(proposerIndex, offerPropsContainer, 'offerProp');
        renderPropCheckboxes(targetId, requestPropsContainer, 'requestProp');
        reqMoneyInput.max = players[targetId].money;
    }

    targetSelect.addEventListener('change', refreshLists);
    refreshLists();

    const actions = document.getElementById('modal-actions');
    actions.innerHTML = '';

    const sendBtn = document.createElement('button');
    sendBtn.className = 'btn-modal-primary';
    sendBtn.textContent = '📨 Invia Offerta';
    sendBtn.onclick = async () => {
        const targetId = parseInt(targetSelect.value);
        const offerMoney = parseInt(document.getElementById('trade-offer-money').value) || 0;
        const requestMoney = parseInt(document.getElementById('trade-request-money').value) || 0;
        const offerProps = Array.from(document.querySelectorAll('input[name="offerProp"]:checked')).map(cb => parseInt(cb.value));
        const requestProps = Array.from(document.querySelectorAll('input[name="requestProp"]:checked')).map(cb => parseInt(cb.value));

        const errEl = document.getElementById('trade-error-msg');
        if (offerMoney < 0 || requestMoney < 0) {
            errEl.textContent = "Gli importi non possono essere negativi.";
            return;
        }
        if (offerMoney > proposer.money) {
            errEl.textContent = `Non hai abbastanza soldi (Max: ${proposer.money} €).`;
            return;
        }
        if (requestMoney > players[targetId].money) {
            errEl.textContent = `${players[targetId].name} ha solo ${players[targetId].money} €.`;
            return;
        }
        if (offerMoney === 0 && requestMoney === 0 && offerProps.length === 0 && requestProps.length === 0) {
            errEl.textContent = "Seleziona almeno una proprietà o un importo da scambiare!";
            return;
        }

        closeGameModal();
        const proposal = {
            status: 'pending',
            fromId: proposerIndex,
            toId: targetId,
            offerMoney: offerMoney,
            requestMoney: requestMoney,
            offerProps: offerProps,
            requestProps: requestProps
        };

        if (isOnline) {
            tradeData = proposal;
            addGameLog(`🤝 ${proposer.name} propone uno scambio a ${players[targetId].name}...`);
            await syncGameState();
            await showGameAlert("Offerta Inviata", `In attesa che ${players[targetId].name} valuti la tua proposta...`, "📨");
        } else {
            await evaluateTradeProposal(proposal);
        }
    };

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn-modal-secondary';
    cancelBtn.textContent = 'Annulla';
    cancelBtn.onclick = () => closeGameModal();

    actions.appendChild(sendBtn);
    actions.appendChild(cancelBtn);
    modal.style.display = 'flex';
}

async function evaluateTradeProposal(proposal) {
    const fromP = players[proposal.fromId];
    const toP = players[proposal.toId];

    const offerPropNames = proposal.offerProps.map(pos => boardSpaces[pos].name).join(', ') || 'Nessuna';
    const reqPropNames = proposal.requestProps.map(pos => boardSpaces[pos].name).join(', ') || 'Nessuna';

    const summary = `${toP.name}, ${fromP.name} ti propone questo scambio:\n\n` +
        `🎁 RICEVI:\n• Denaro: ${proposal.offerMoney} €\n• Proprietà: ${offerPropNames}\n\n` +
        `📤 CEDI IN CAMBIO:\n• Denaro: ${proposal.requestMoney} €\n• Proprietà: ${reqPropNames}`;

    const accepted = await showGameConfirm(
        "Proposta di Scambio 🤝",
        summary,
        "🤝",
        "✅ Accetta Scambio",
        "❌ Rifiuta"
    );

    if (accepted) {
        await executeTradeTransaction(proposal);
        if (!isOnline) {
            await showGameAlert("Scambio Concluso!", `Accordo raggiunto tra ${fromP.name} e ${toP.name}!`, "🎉");
        }
    } else {
        addGameLog(`❌ ${toP.name} rifiuta lo scambio proposto da ${fromP.name}.`);
        if (isOnline) {
            tradeData = { ...proposal, status: 'rejected' };
            await syncGameState();
        } else {
            await showGameAlert("Scambio Rifiutato", `${toP.name} ha rifiutato la proposta.`, "🚫");
        }
    }
}

async function executeTradeTransaction(proposal) {
    const fromId = proposal.fromId;
    const toId = proposal.toId;

    if (isOnline && roomId && typeof executeAtomicTrade === 'function') {
        await executeAtomicTrade(proposal);
        return;
    }

    // Esecuzione Offline
    players[fromId].money -= proposal.offerMoney;
    players[toId].money += proposal.offerMoney;

    players[toId].money -= proposal.requestMoney;
    players[fromId].money += proposal.requestMoney;

    proposal.offerProps.forEach(pos => {
        boardSpaces[pos].owner = toId;
        updateSpaceVisuals(pos);
    });
    proposal.requestProps.forEach(pos => {
        boardSpaces[pos].owner = fromId;
        updateSpaceVisuals(pos);
    });

    addGameLog(`🤝 Scambio completato tra ${players[fromId].name} e ${players[toId].name}!`);
    updatePlayersUI();
    saveGame();
}

function showAuctionModal(propertyName, currentBid, highestBidderName, bidderName, bidderMoney) {
    return new Promise((resolve) => {
        const modal = document.getElementById('custom-game-modal');
        document.getElementById('modal-icon').textContent = '🔨';
        document.getElementById('modal-title').textContent = `Asta: ${propertyName}`;

        const minBid = currentBid + 1;
        const body = document.getElementById('modal-body');
        body.innerHTML = `
            <div style="background:#1a252f; padding:10px; border-radius:8px; margin-bottom:10px;">
                <div style="font-size:0.85rem; color:#bdc3c7;">Offerta attuale</div>
                <div style="font-size:1.5rem; font-weight:900; color:#2ecc71;">${currentBid} €</div>
                <div style="font-size:0.85rem; color:#f1c40f;">Miglior offerente: ${highestBidderName}</div>
            </div>
            <p style="font-size:0.9rem;">Tocca a <strong>${bidderName}</strong> (Saldo: <strong>${bidderMoney} €</strong>)</p>
            <input type="number" id="auction-bid-input" class="game-modal-input" min="${minBid}" max="${bidderMoney}" value="${Math.min(currentBid + 10, bidderMoney)}" placeholder="La tua offerta...">
            <div class="quick-bid-row">
                <button type="button" id="btn-bid-10">+10 €</button>
                <button type="button" id="btn-bid-50">+50 €</button>
                <button type="button" id="btn-bid-100">+100 €</button>
            </div>
            <div id="auction-bid-error" class="game-modal-error"></div>
        `;

        const inputEl = document.getElementById('auction-bid-input');
        const errorEl = document.getElementById('auction-bid-error');

        document.getElementById('btn-bid-10').onclick = () => {
            inputEl.value = Math.min((parseInt(inputEl.value) || currentBid) + 10, bidderMoney);
        };
        document.getElementById('btn-bid-50').onclick = () => {
            inputEl.value = Math.min((parseInt(inputEl.value) || currentBid) + 50, bidderMoney);
        };
        document.getElementById('btn-bid-100').onclick = () => {
            inputEl.value = Math.min((parseInt(inputEl.value) || currentBid) + 100, bidderMoney);
        };

        const actions = document.getElementById('modal-actions');
        actions.innerHTML = '';

        const bidBtn = document.createElement('button');
        bidBtn.className = 'btn-modal-primary';
        bidBtn.textContent = '💰 Rilancia';
        bidBtn.onclick = () => {
            const val = parseInt(inputEl.value);
            if (isNaN(val) || val <= currentBid) {
                errorEl.textContent = `Devi offrire più di ${currentBid} €!`;
                return;
            }
            if (val > bidderMoney) {
                errorEl.textContent = `Fondi insufficienti! Hai solo ${bidderMoney} €.`;
                return;
            }
            closeGameModal();
            resolve({ action: 'bid', amount: val });
        };

        const passBtn = document.createElement('button');
        passBtn.className = 'btn-modal-secondary';
        passBtn.textContent = '⏭️ Passa';
        passBtn.onclick = () => {
            closeGameModal();
            resolve({ action: 'pass' });
        };

        const quitBtn = document.createElement('button');
        quitBtn.className = 'btn-modal-danger';
        quitBtn.textContent = '🚪 Ritirati';
        quitBtn.onclick = () => {
            closeGameModal();
            resolve({ action: 'quit' });
        };

        actions.appendChild(bidBtn);
        actions.appendChild(passBtn);
        actions.appendChild(quitBtn);
        modal.style.display = 'flex';
    });
}

function showPropertyManagerModal(playerIndex) {
    return new Promise((resolve) => {
        const p = players[playerIndex];
        const ownedPositions = Object.keys(boardSpaces).filter(pos => boardSpaces[pos].owner === playerIndex);

        if (ownedPositions.length === 0) {
            showGameAlert("Portafoglio Vuoto", "Non possiedi alcuna proprietà da gestire.", "🏚️").then(() => resolve());
            return;
        }

        const colorMap = {
            rosso: '#e74c3c', arancione: '#f39c12', azzurro: '#5dade2',
            marrone: '#8b4513', viola: '#8e44ad', verde: '#27ae60',
            giallo: '#f1c40f', rosa: '#ec407a', stazioni: '#7f8c8d', utenze: '#3498db', cultura: '#16a085'
        };

        const modal = document.getElementById('custom-game-modal');
        document.getElementById('modal-icon').textContent = '🏘️';
        document.getElementById('modal-title').textContent = `Patrimonio di ${p.name} (${p.money} €)`;

        const body = document.getElementById('modal-body');
        const listContainer = document.createElement('div');
        listContainer.className = 'prop-manager-list';

        ownedPositions.forEach(posStr => {
            const pos = parseInt(posStr);
            const space = boardSpaces[pos];
            const dotColor = colorMap[space.group] || '#95a5a6';

            const item = document.createElement('div');
            item.className = 'prop-manager-item';

            const statusText = space.mortgaged
                ? '🔒 IPOTECATA'
                : (space.type === 'property' ? (space.houses === 5 ? '🏨 1 Albergo' : `🏠 ${space.houses || 0} Case`) : 'Attiva');

            item.innerHTML = `
                <div class="prop-manager-header">
                    <span><span class="prop-color-dot" style="background:${dotColor};"></span>${space.name}</span>
                    <span style="font-size:0.8rem; color:#f1c40f;">${statusText}</span>
                </div>
                <div class="prop-manager-meta">Valore: ${space.price} € | Ipoteca: ${space.price / 2} €</div>
            `;

            const btnRow = document.createElement('div');
            btnRow.className = 'prop-manager-btns';

            const btnMortgage = document.createElement('button');
            btnMortgage.className = space.mortgaged ? 'btn-modal-primary' : 'btn-modal-warning';
            btnMortgage.textContent = space.mortgaged
                ? `🔓 Riscatta (${Math.round((space.price / 2) * 1.1)} €)`
                : `🔒 Ipoteca (+${space.price / 2} €)`;
            btnMortgage.onclick = async () => {
                closeGameModal();
                await toggleMortgage(playerIndex, pos);
                await showPropertyManagerModal(playerIndex);
                resolve();
            };
            btnRow.appendChild(btnMortgage);

            if (space.type === 'property' && space.houses > 0) {
                const btnSellHouse = document.createElement('button');
                btnSellHouse.className = 'btn-modal-danger';
                btnSellHouse.textContent = `🏚️ Vendi Casa (+${space.housePrice / 2} €)`;
                btnSellHouse.onclick = async () => {
                    closeGameModal();
                    await sellHouse(playerIndex, pos);
                    await showPropertyManagerModal(playerIndex);
                    resolve();
                };
                btnRow.appendChild(btnSellHouse);
            }

            const btnAuction = document.createElement('button');
            btnAuction.className = 'btn-modal-info';
            btnAuction.textContent = '🔨 Asta';
            btnAuction.onclick = async () => {
                closeGameModal();
                await startPlayerAuction(playerIndex, pos);
                resolve();
            };
            btnRow.appendChild(btnAuction);

            item.appendChild(btnRow);
            listContainer.appendChild(item);
        });

        body.innerHTML = '';
        body.appendChild(listContainer);

        const actions = document.getElementById('modal-actions');
        actions.innerHTML = '';

        const closeBtn = document.createElement('button');
        closeBtn.className = 'btn-modal-secondary';
        closeBtn.textContent = 'Chiudi';
        closeBtn.onclick = () => {
            closeGameModal();
            resolve();
        };

        actions.appendChild(closeBtn);
        modal.style.display = 'flex';
    });
}