// =========================================================
// STUDIO: PERSONALIZZAZIONE GRAFICA, SALVATAGGIO JSON E MODALE EDITOR NUMERI
// =========================================================

const temiPredefiniti = {
    classic: { primary: "#c0392b", bg: "#fdf6e3", empty: "#e6dec8", text: "#2c3e50", pattern: "none" },
    christmas: { primary: "#145a32", bg: "#fffdf5", empty: "#d4efdf", text: "#145a32", pattern: "dots" },
    vietri: { primary: "#1a5276", bg: "#ffffff", empty: "#f9e79f", text: "#154360", pattern: "diagonal" },
    vintage: { primary: "#5d4037", bg: "#e8d8b5", empty: "#cbb589", text: "#3e2723", pattern: "stripes" },
    neon: { primary: "#8e44ad", bg: "#1a1a2e", empty: "#16213e", text: "#0f3460", pattern: "none" },
    minimal: { primary: "#222222", bg: "#ffffff", empty: "#e0e0e0", text: "#111111", pattern: "none" }
};

let editingCardIndex = null;

// --- GESTIONE ORIENTAMENTO FOGLIO (VERTICALE 14 vs ORIZZONTALE 6) ---
function cambiaOrientamentoFoglio(orientamento) {
    const prevPerPagina = getCartellePerFoglio();
    configGrafica.pageOrientation = orientamento === "landscape" ? "landscape" : "portrait";
    const newPerPagina = getCartellePerFoglio();

    // Se la quantità attuale corrispondeva esattamente a 1, 2 o 3 fogli completi del formato precedente,
    // aggiorna in automatico al numero equivalente di fogli del nuovo formato
    if (cartelle.length === prevPerPagina || cartelle.length === prevPerPagina * 2 || cartelle.length === prevPerPagina * 3) {
        const numFogli = cartelle.length / prevPerPagina;
        const targetQty = numFogli * newPerPagina;
        document.getElementById("inp-card-count").value = targetQty;
        if (targetQty > cartelle.length) {
            const daAggiungere = targetQty - cartelle.length;
            for (let i = 0; i < daAggiungere; i++) {
                cartelle.push({ grid: creaMatriceCartella(), marked: new Set() });
            }
        } else if (targetQty < cartelle.length) {
            cartelle = cartelle.slice(0, targetQty);
        }
    }

    aggiornaTestiOrientamentoUI();
    renderizzaDemo();
    if (typeof renderizzaFogliA4 === "function") renderizzaFogliA4();
}

function aggiornaTestiOrientamentoUI() {
    const isLandscape = configGrafica.pageOrientation === "landscape";
    const perPagina = getCartellePerFoglio();

    const selSidebar = document.getElementById("sel-page-orientation");
    if (selSidebar) selSidebar.value = configGrafica.pageOrientation;

    const selA4 = document.getElementById("sel-a4-orientation");
    if (selA4) selA4.value = configGrafica.pageOrientation;

    const tabPerPage = document.getElementById("tab-a4-per-page");
    if (tabPerPage) tabPerPage.textContent = perPagina;

    const btnPreview = document.getElementById("btn-preview-per-page");
    if (btnPreview) btnPreview.textContent = perPagina;

    const btnPrint = document.getElementById("btn-print-per-page");
    if (btnPrint) btnPrint.textContent = perPagina;

    const quickBtns = document.getElementById("quick-qty-btns");
    if (quickBtns) {
        quickBtns.innerHTML = `
            <button class="btn-xs btn-secondary" onclick="impostaQuantitaRapida(${perPagina})">1 Foglio (${perPagina})</button>
            <button class="btn-xs btn-secondary" onclick="impostaQuantitaRapida(${perPagina * 2})">2 Fogli (${perPagina * 2})</button>
            <button class="btn-xs btn-secondary" onclick="impostaQuantitaRapida(${perPagina * 3})">3 Fogli (${perPagina * 3})</button>
        `;
    }

    const demoHint = document.getElementById("demo-layout-hint");
    if (demoHint) {
        demoHint.innerHTML = isLandscape
            ? `Le cartelle occupano <strong>tutto il foglio A4 Orizzontale</strong> (6 per pagina: 2 colonne × 3 righe).`
            : `Le cartelle occupano <strong>tutto il foglio A4 Verticale</strong> (14 per pagina: 2 colonne × 7 righe).`;
    }

    const a4Title = document.getElementById("a4-toolbar-title");
    if (a4Title) {
        a4Title.textContent = `📄 Impaginazione Stampa A4 a Pieno Foglio (${perPagina} Cartelle)`;
    }

    const a4Desc = document.getElementById("a4-toolbar-desc");
    if (a4Desc) {
        a4Desc.textContent = isLandscape
            ? "Formato A4 Orizzontale (2 colonne × 3 righe) a tutta pagina con linee di taglio."
            : "Formato A4 Verticale (2 colonne × 7 righe) a tutta pagina con linee di taglio.";
    }
}

// --- SALVATAGGIO & CARICAMENTO PROGETTO IN JSON ---
function esportaProgettoJSON() {
    const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        configGrafica: { ...configGrafica },
        cartelle: cartelle.map(c => ({
            grid: c.grid
        }))
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "Progetto_Tombola_Cartelle.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importaProgettoJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data || !Array.isArray(data.cartelle) || data.cartelle.length === 0) {
                alert("Il file JSON selezionato non contiene cartelle valide.");
                return;
            }

            if (data.configGrafica && typeof data.configGrafica === "object") {
                configGrafica = { ...configGrafica, ...data.configGrafica };
                sincronizzaControlliUIConConfig();
            }

            cartelle = data.cartelle.map(item => ({
                grid: item.grid,
                marked: new Set()
            }));

            document.getElementById("inp-card-count").value = cartelle.length;
            renderizzaDemo();
            if (typeof renderizzaFogliA4 === "function") renderizzaFogliA4();
            if (typeof renderizzaCartelleGioco === "function") renderizzaCartelleGioco();
            alert(`Progetto caricato con successo (${cartelle.length} cartelle)!`);
        } catch (err) {
            alert("Errore durante la lettura del file JSON: formato non valido.");
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsText(file);
}

function sincronizzaControlliUIConConfig() {
    document.getElementById("sel-page-orientation").value = configGrafica.pageOrientation || "portrait";
    aggiornaTestiOrientamentoUI();

    document.getElementById("inp-header-title").value = configGrafica.headerTitle || "";
    document.getElementById("size-header-title").value = configGrafica.titleSize || 10.5;

    document.getElementById("inp-subtitle-text").value = configGrafica.subtitleText || "";
    document.getElementById("size-subtitle-text").value = configGrafica.subtitleSize || 8;

    document.getElementById("inp-series-label").value = configGrafica.seriesLabel || "";
    document.getElementById("size-series-label").value = configGrafica.seriesSize || 8.5;

    document.getElementById("size-serial-badge").value = configGrafica.serialSize || 9.5;

    document.getElementById("inp-footer-left").value = configGrafica.footerLeft || "";
    document.getElementById("size-footer-left").value = configGrafica.footerLeftSize || 8;

    document.getElementById("inp-footer-right").value = configGrafica.footerRight || "";
    document.getElementById("size-footer-right").value = configGrafica.footerRightSize || 8;

    document.getElementById("chk-player-line").checked = !!configGrafica.showPlayerLine;
    document.getElementById("size-player-line").value = configGrafica.playerLineSize || 8;

    document.getElementById("sel-layout-style").value = configGrafica.layoutStyle || "top";
    document.getElementById("sel-cell-shape").value = configGrafica.cellShape || "rounded";
    document.getElementById("sel-border-style").value = configGrafica.borderStyle || "solid";
    document.getElementById("inp-font-style").value = configGrafica.fontStyle === "italic" ? "italic" : "opensans";
    document.getElementById("rng-num-size").value = configGrafica.numScale || 1;

    document.getElementById("inp-num-prefix").value = configGrafica.numPrefix || "";
    document.getElementById("inp-num-start").value = configGrafica.numStart || 1;
    document.getElementById("inp-num-pad").value = String(configGrafica.numPad || 3);

    document.getElementById("col-primary").value = configGrafica.primaryColor || "#c0392b";
    document.getElementById("col-bg").value = configGrafica.bgColor || "#fdf6e3";
    document.getElementById("col-empty").value = configGrafica.emptyColor || "#e6dec8";
    document.getElementById("col-text").value = configGrafica.textColor || "#2c3e50";
    document.getElementById("sel-bg-pattern").value = configGrafica.pattern || "none";
    document.getElementById("rng-watermark-opacity").value = configGrafica.watermarkOpacity || 0.18;
}

// --- GESTIONE QUANTITÀ CARTELLE NELLA DEMO ---
function aggiornaQuantitaCartelle(val) {
    const qty = Math.max(1, parseInt(val, 10) || getCartellePerFoglio());
    document.getElementById("inp-card-count").value = qty;

    if (qty > cartelle.length) {
        const daAggiungere = qty - cartelle.length;
        for (let i = 0; i < daAggiungere; i++) {
            cartelle.push({ grid: creaMatriceCartella(), marked: new Set() });
        }
    } else if (qty < cartelle.length) {
        cartelle = cartelle.slice(0, qty);
    }

    renderizzaDemo();
}

function impostaQuantitaRapida(qty) {
    document.getElementById("inp-card-count").value = qty;
    aggiornaQuantitaCartelle(qty);
}

function aggiungiSingolaCartella() {
    cartelle.push({ grid: creaMatriceCartella(), marked: new Set() });
    document.getElementById("inp-card-count").value = cartelle.length;
    renderizzaDemo();
}

function eliminaCartella(idx) {
    if (cartelle.length <= 1) {
        alert("Deve rimanere almeno 1 cartella.");
        return;
    }
    cartelle.splice(idx, 1);
    document.getElementById("inp-card-count").value = cartelle.length;
    renderizzaDemo();
}

function rigeneraSingolaCartella(idx) {
    cartelle[idx].grid = creaMatriceCartella();
    cartelle[idx].marked = new Set();
    renderizzaDemo();
}

function rigeneraTutteLeCartelle() {
    inizializzaCartelleDemo(cartelle.length);
    renderizzaDemo();
}

// --- PERSONALIZZAZIONE LIVE ---
function applicaTemaPredefinito(nomeTema) {
    const t = temiPredefiniti[nomeTema] || temiPredefiniti.classic;
    document.getElementById("col-primary").value = t.primary;
    document.getElementById("col-bg").value = t.bg;
    document.getElementById("col-empty").value = t.empty;
    document.getElementById("col-text").value = t.text;
    document.getElementById("sel-bg-pattern").value = t.pattern;
    aggiornaStileLive();
}

function aggiornaStileLive() {
    configGrafica.headerTitle = document.getElementById("inp-header-title").value;
    configGrafica.titleSize = parseFloat(document.getElementById("size-header-title").value) || 10.5;

    configGrafica.subtitleText = document.getElementById("inp-subtitle-text").value;
    configGrafica.subtitleSize = parseFloat(document.getElementById("size-subtitle-text").value) || 8;

    configGrafica.seriesLabel = document.getElementById("inp-series-label").value;
    configGrafica.seriesSize = parseFloat(document.getElementById("size-series-label").value) || 8.5;

    configGrafica.serialSize = parseFloat(document.getElementById("size-serial-badge").value) || 9.5;

    configGrafica.footerLeft = document.getElementById("inp-footer-left").value;
    configGrafica.footerLeftSize = parseFloat(document.getElementById("size-footer-left").value) || 8;

    configGrafica.footerRight = document.getElementById("inp-footer-right").value;
    configGrafica.footerRightSize = parseFloat(document.getElementById("size-footer-right").value) || 8;

    configGrafica.showPlayerLine = document.getElementById("chk-player-line").checked;
    configGrafica.playerLineSize = parseFloat(document.getElementById("size-player-line").value) || 8;

    configGrafica.layoutStyle = document.getElementById("sel-layout-style").value;
    configGrafica.cellShape = document.getElementById("sel-cell-shape").value;
    configGrafica.borderStyle = document.getElementById("sel-border-style").value;
    configGrafica.fontStyle = document.getElementById("inp-font-style").value;
    configGrafica.numScale = parseFloat(document.getElementById("rng-num-size").value) || 1;

    configGrafica.numPrefix = document.getElementById("inp-num-prefix").value;
    configGrafica.numStart = parseInt(document.getElementById("inp-num-start").value, 10) || 1;
    configGrafica.numPad = parseInt(document.getElementById("inp-num-pad").value, 10) || 1;

    configGrafica.primaryColor = document.getElementById("col-primary").value;
    configGrafica.bgColor = document.getElementById("col-bg").value;
    configGrafica.emptyColor = document.getElementById("col-empty").value;
    configGrafica.textColor = document.getElementById("col-text").value;
    configGrafica.pattern = document.getElementById("sel-bg-pattern").value;
    configGrafica.watermarkOpacity = parseFloat(document.getElementById("rng-watermark-opacity").value) || 0.18;

    renderizzaDemo();
}

function caricaImmagine(event, tipo) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        if (tipo === "logo") configGrafica.logoDataUrl = e.target.result;
        if (tipo === "cardBg") configGrafica.cardBgDataUrl = e.target.result;
        if (tipo === "watermark") configGrafica.watermarkDataUrl = e.target.result;
        if (tipo === "emptyIcon") configGrafica.emptyIconDataUrl = e.target.result;
        renderizzaDemo();
    };
    reader.readAsDataURL(file);
}

function rimuoviImmagine(tipo) {
    if (tipo === "logo") {
        configGrafica.logoDataUrl = null;
        document.getElementById("file-logo").value = "";
    }
    if (tipo === "cardBg") {
        configGrafica.cardBgDataUrl = null;
        document.getElementById("file-card-bg").value = "";
    }
    if (tipo === "watermark") {
        configGrafica.watermarkDataUrl = null;
        document.getElementById("file-watermark").value = "";
    }
    if (tipo === "emptyIcon") {
        configGrafica.emptyIconDataUrl = null;
        document.getElementById("file-empty-icon").value = "";
    }
    renderizzaDemo();
}

function ripristinaDemoDefault() {
    configGrafica.pageOrientation = "portrait";
    document.getElementById("sel-page-orientation").value = "portrait";
    aggiornaTestiOrientamentoUI();

    document.getElementById("inp-header-title").value = "TOMBOLA DI NATALE 2026";
    document.getElementById("size-header-title").value = 10.5;
    document.getElementById("inp-subtitle-text").value = "Serata in Famiglia • Edizione Speciale";
    document.getElementById("size-subtitle-text").value = 8;
    document.getElementById("inp-series-label").value = "Serie";
    document.getElementById("size-series-label").value = 8.5;
    document.getElementById("size-serial-badge").value = 9.5;
    document.getElementById("inp-footer-left").value = "Ambo • Terno • Quaterna • Cinquina • Tombola";
    document.getElementById("size-footer-left").value = 8;
    document.getElementById("inp-footer-right").value = "Buona Fortuna!";
    document.getElementById("size-footer-right").value = 8;
    document.getElementById("chk-player-line").checked = false;
    document.getElementById("size-player-line").value = 8;

    document.getElementById("sel-layout-style").value = "top";
    document.getElementById("sel-cell-shape").value = "rounded";
    document.getElementById("sel-border-style").value = "solid";
    document.getElementById("inp-font-style").value = "opensans";
    document.getElementById("rng-num-size").value = 1;

    document.getElementById("inp-num-prefix").value = "Cartella #";
    document.getElementById("inp-num-start").value = 1;
    document.getElementById("inp-num-pad").value = 3;
    document.getElementById("sel-preset-theme").value = "classic";

    rimuoviImmagine("logo");
    rimuoviImmagine("cardBg");
    rimuoviImmagine("watermark");
    rimuoviImmagine("emptyIcon");
    applicaTemaPredefinito("classic");
}

function renderizzaDemo() {
    const grid = document.getElementById("demo-cards-grid");
    grid.innerHTML = "";

    const perPagina = getCartellePerFoglio();
    const fogliNecessari = Math.ceil(cartelle.length / perPagina);
    document.getElementById("demo-total-label").textContent = cartelle.length;
    document.getElementById("demo-pages-label").textContent = `${fogliNecessari} ${fogliNecessari === 1 ? "foglio" : "fogli"}`;

    cartelle.forEach((cardObj, idx) => {
        const wrapper = document.createElement("div");
        wrapper.className = "demo-card-wrapper";

        const topActions = document.createElement("div");
        topActions.className = "demo-card-actions";
        topActions.innerHTML = `
            <span>Foglio A4: <strong>Pag. ${Math.floor(idx / perPagina) + 1} • Slot ${(idx % perPagina) + 1}/${perPagina}</strong></span>
            <div style="display:flex; gap:5px;">
                <button class="btn-xs btn-info" onclick="apriEditorNumeri(${idx})">✏️ Numeri</button>
                <button class="btn-xs btn-primary" onclick="rigeneraSingolaCartella(${idx})" title="Rigenera casuale">🎲</button>
                <button class="btn-xs btn-danger" onclick="eliminaCartella(${idx})" title="Elimina">🗑️</button>
            </div>
        `;

        wrapper.appendChild(topActions);
        wrapper.appendChild(creaElementoCartellaDOM(cardObj, idx, false));
        grid.appendChild(wrapper);
    });
}

// --- MODALE EDITOR NUMERI MANUALE PER SINGOLA CARTELLA ---
function apriEditorNumeri(idx) {
    editingCardIndex = idx;
    document.getElementById("editor-modal-title").textContent = `✏️ Modifica Numeri (${formattaNumeroCartella(idx)})`;
    document.getElementById("editor-error-box").classList.add("hidden");

    const gridInputs = document.getElementById("editor-grid-inputs");
    gridInputs.innerHTML = "";

    const grid = cartelle[idx].grid;
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            const min = c === 0 ? 1 : c * 10;
            const max = c === 8 ? 90 : c * 10 + 9;
            const inp = document.createElement("input");
            inp.type = "number";
            inp.min = min;
            inp.max = max;
            inp.placeholder = "-";
            inp.className = "editor-num-input";
            inp.id = `ed-cell-${r}-${c}`;
            if (grid[r][c] !== null) {
                inp.value = grid[r][c];
            }
            inp.oninput = () => inp.classList.remove("invalid");
            gridInputs.appendChild(inp);
        }
    }

    document.getElementById("number-editor-modal").classList.remove("hidden");
}

function chiudiEditorNumeri() {
    document.getElementById("number-editor-modal").classList.add("hidden");
    editingCardIndex = null;
}

function svuotaEditorNumeri() {
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            const inp = document.getElementById(`ed-cell-${r}-${c}`);
            if (inp) {
                inp.value = "";
                inp.classList.remove("invalid");
            }
        }
    }
}

function compilaCasualeEditorNumeri() {
    const nuovaGriglia = creaMatriceCartella();
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            const inp = document.getElementById(`ed-cell-${r}-${c}`);
            if (inp) {
                inp.value = nuovaGriglia[r][c] !== null ? nuovaGriglia[r][c] : "";
                inp.classList.remove("invalid");
            }
        }
    }
}

function salvaNumeriCartella() {
    if (editingCardIndex === null) return;
    const errBox = document.getElementById("editor-error-box");
    errBox.classList.add("hidden");

    const nuovaGriglia = Array.from({ length: 3 }, () => Array(9).fill(null));
    const usati = new Set();

    for (let r = 0; r < 3; r++) {
        let countRiga = 0;
        for (let c = 0; c < 9; c++) {
            const inp = document.getElementById(`ed-cell-${r}-${c}`);
            inp.classList.remove("invalid");
            const raw = inp.value.trim();

            if (raw !== "") {
                const val = parseInt(raw, 10);
                const min = c === 0 ? 1 : c * 10;
                const max = c === 8 ? 90 : c * 10 + 9;

                if (isNaN(val) || val < min || val > max) {
                    inp.classList.add("invalid");
                    errBox.textContent = `⚠️ Riga ${r + 1}, Colonna ${c + 1}: inserisci un numero tra ${min} e ${max}.`;
                    errBox.classList.remove("hidden");
                    return;
                }
                if (usati.has(val)) {
                    inp.classList.add("invalid");
                    errBox.textContent = `⚠️ Il numero ${val} è già presente in questa cartella!`;
                    errBox.classList.remove("hidden");
                    return;
                }
                usati.add(val);
                nuovaGriglia[r][c] = val;
                countRiga++;
            }
        }
        if (countRiga !== 5) {
            errBox.textContent = `⚠️ La riga ${r + 1} deve contenere esattamente 5 numeri (attuali: ${countRiga}).`;
            errBox.classList.remove("hidden");
            return;
        }
    }

    for (let c = 0; c < 9; c++) {
        const vals = [];
        const rows = [];
        for (let r = 0; r < 3; r++) {
            if (nuovaGriglia[r][c] !== null) {
                vals.push(nuovaGriglia[r][c]);
                rows.push(r);
            }
        }
        vals.sort((a, b) => a - b);
        rows.forEach((r, i) => {
            nuovaGriglia[r][c] = vals[i];
        });
    }

    cartelle[editingCardIndex].grid = nuovaGriglia;
    cartelle[editingCardIndex].marked = new Set();
    chiudiEditorNumeri();
    renderizzaDemo();
}