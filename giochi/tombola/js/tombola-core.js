// =========================================================
// CORE CONDIVISO: STATO, GENERATORI CARTELLE, RENDERING E ROUTER VISTE
// =========================================================

let configGrafica = {
    pageOrientation: "portrait", // "portrait" (14: 2x7) o "landscape" (6: 2x3)
    headerTitle: "TOMBOLA DI NATALE 2026",
    titleSize: 10.5,
    subtitleText: "Serata in Famiglia • Edizione Speciale",
    subtitleSize: 8,
    seriesLabel: "Serie",
    seriesSize: 8.5,
    serialSize: 9.5,
    footerLeft: "Ambo • Terno • Quaterna • Cinquina • Tombola",
    footerLeftSize: 8,
    footerRight: "Buona Fortuna!",
    footerRightSize: 8,
    showPlayerLine: false,
    playerLineSize: 8,
    layoutStyle: "top",      // "top" o "side"
    cellShape: "rounded",    // "rounded", "square", "circle"
    borderStyle: "solid",    // "solid", "double", "dashed"
    fontStyle: "opensans",   // "opensans" o "italic"
    numScale: 1,
    numPrefix: "Cartella #",
    numStart: 1,
    numPad: 3,
    primaryColor: "#c0392b",
    bgColor: "#fdf6e3",
    emptyColor: "#e6dec8",
    textColor: "#2c3e50",
    pattern: "none",
    logoDataUrl: null,
    cardBgDataUrl: null,
    watermarkDataUrl: null,
    watermarkOpacity: 0.18,
    emptyIconDataUrl: null
};

let cartelle = [];

function getCartellePerFoglio() {
    return configGrafica.pageOrientation === "landscape" ? 6 : 14;
}

// Avvio iniziale dell'applicazione
window.addEventListener("DOMContentLoaded", () => {
    inizializzaCartelleDemo(getCartellePerFoglio());
    if (typeof aggiornaTestiOrientamentoUI === "function") aggiornaTestiOrientamentoUI();
    if (typeof inizializzaPartita === "function") inizializzaPartita();
    if (typeof renderizzaDemo === "function") renderizzaDemo();
});

// Router per aprire le 3 schermate principali
function cambiaVista(vista) {
    document.getElementById("view-demo").classList.add("hidden");
    document.getElementById("view-a4").classList.add("hidden");
    document.getElementById("view-game").classList.add("hidden");

    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));

    if (vista === "demo") {
        document.getElementById("view-demo").classList.remove("hidden");
        document.getElementById("tab-btn-demo").classList.add("active");
        if (typeof renderizzaDemo === "function") renderizzaDemo();
    } else if (vista === "a4") {
        document.getElementById("view-a4").classList.remove("hidden");
        document.getElementById("tab-btn-a4").classList.add("active");
        if (typeof renderizzaFogliA4 === "function") renderizzaFogliA4();
    } else if (vista === "game") {
        document.getElementById("view-game").classList.remove("hidden");
        document.getElementById("tab-btn-game").classList.add("active");
        if (typeof renderizzaCartelleGioco === "function") renderizzaCartelleGioco();
    }
}

// Generazione cartelle (a serie di 6 senza doppioni + singole)
function inizializzaCartelleDemo(quantita) {
    cartelle = [];
    let rimanenti = quantita;
    while (rimanenti > 0) {
        if (rimanenti >= 6) {
            const serie = generaSerieSeiCartelle();
            serie.forEach(grid => cartelle.push({ grid, marked: new Set() }));
            rimanenti -= 6;
        } else {
            cartelle.push({ grid: creaMatriceCartella(), marked: new Set() });
            rimanenti--;
        }
    }
}

function creaMatriceCartella() {
    const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
    let colCounts = Array(9).fill(0);
    let rowCols = [[], [], []];

    for (let col = 0; col < 9; col++) {
        const r = Math.floor(Math.random() * 3);
        rowCols[r].push(col);
        colCounts[col]++;
    }

    for (let r = 0; r < 3; r++) {
        while (rowCols[r].length < 5) {
            const col = Math.floor(Math.random() * 9);
            if (!rowCols[r].includes(col) && colCounts[col] < 3) {
                rowCols[r].push(col);
                colCounts[col]++;
            }
        }
    }

    for (let col = 0; col < 9; col++) {
        const min = col === 0 ? 1 : col * 10;
        const max = col === 8 ? 90 : col * 10 + 9;
        const pool = [];
        for (let n = min; n <= max; n++) pool.push(n);

        const scelti = [];
        for (let k = 0; k < colCounts[col]; k++) {
            const idx = Math.floor(Math.random() * pool.length);
            scelti.push(pool.splice(idx, 1)[0]);
        }
        scelti.sort((a, b) => a - b);

        let idxScelto = 0;
        for (let r = 0; r < 3; r++) {
            if (rowCols[r].includes(col)) {
                grid[r][col] = scelti[idxScelto++];
            }
        }
    }

    return grid;
}

function generaSerieSeiCartelle() {
    const pools = [];
    for (let col = 0; col < 9; col++) {
        const min = col === 0 ? 1 : col * 10;
        const max = col === 8 ? 90 : col * 10 + 9;
        const arr = [];
        for (let n = min; n <= max; n++) arr.push(n);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        pools.push(arr);
    }

    let cardColCounts = Array.from({ length: 6 }, () => Array(9).fill(1));
    for (let col = 0; col < 9; col++) {
        let extra = pools[col].length - 6;
        let candidates = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
        for (let pass = 0; pass < 2; pass++) {
            for (let c of candidates) {
                if (extra <= 0) break;
                const tot = cardColCounts[c].reduce((a, b) => a + b, 0);
                if (tot < 15 && cardColCounts[c][col] < 3) {
                    cardColCounts[c][col]++;
                    extra--;
                }
            }
        }
    }

    const serie = [];
    for (let c = 0; c < 6; c++) {
        const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
        const rowCols = [[], [], []];

        for (let col = 0; col < 9; col++) {
            if (cardColCounts[c][col] === 3) {
                rowCols[0].push(col);
                rowCols[1].push(col);
                rowCols[2].push(col);
            }
        }
        for (let col = 0; col < 9; col++) {
            if (cardColCounts[c][col] === 2) {
                const rows = [0, 1, 2].sort((a, b) => rowCols[a].length - rowCols[b].length);
                rowCols[rows[0]].push(col);
                rowCols[rows[1]].push(col);
            }
        }
        for (let col = 0; col < 9; col++) {
            if (cardColCounts[c][col] === 1) {
                const rows = [0, 1, 2].sort((a, b) => rowCols[a].length - rowCols[b].length);
                rowCols[rows[0]].push(col);
            }
        }

        for (let col = 0; col < 9; col++) {
            const count = cardColCounts[c][col];
            const nums = pools[col].splice(0, count).sort((a, b) => a - b);
            let idx = 0;
            for (let r = 0; r < 3; r++) {
                if (rowCols[r].includes(col)) {
                    grid[r][col] = nums[idx++];
                }
            }
        }
        serie.push(grid);
    }
    return serie;
}

function formattaNumeroCartella(index) {
    const numeroProgressivo = configGrafica.numStart + index;
    const numStr = String(numeroProgressivo).padStart(configGrafica.numPad, "0");
    return `${configGrafica.numPrefix}${numStr}`;
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Costruisce l'elemento DOM di una singola cartella (usato da Demo, Stampa A4 e Gioco)
function creaElementoCartellaDOM(cardObj, index, isPlayable = false) {
    const card = document.createElement("div");
    const classes = ["tombola-card"];
    if (configGrafica.pattern !== "none" && !configGrafica.cardBgDataUrl) {
        classes.push("pattern-" + configGrafica.pattern);
    }
    if (configGrafica.layoutStyle === "side") {
        classes.push("layout-side");
    }
    card.className = classes.join(" ");

    const radiusMap = { square: "0px", rounded: "3px", circle: "50%" };
    card.style.setProperty("--card-primary", configGrafica.primaryColor);
    card.style.setProperty("--card-bg-color", configGrafica.bgColor);
    card.style.setProperty("--card-empty-color", configGrafica.emptyColor);
    card.style.setProperty("--card-text-color", configGrafica.textColor);
    card.style.setProperty("--card-font-style", configGrafica.fontStyle === "italic" ? "italic" : "normal");
    card.style.setProperty("--card-border-style", configGrafica.borderStyle);
    card.style.setProperty("--cell-radius", radiusMap[configGrafica.cellShape] || "3px");
    card.style.setProperty("--num-scale", configGrafica.numScale);

    card.style.setProperty("--size-title", `${configGrafica.titleSize}px`);
    card.style.setProperty("--size-subtitle", `${configGrafica.subtitleSize}px`);
    card.style.setProperty("--size-series", `${configGrafica.seriesSize}px`);
    card.style.setProperty("--size-serial", `${configGrafica.serialSize}px`);
    card.style.setProperty("--size-footer-left", `${configGrafica.footerLeftSize}px`);
    card.style.setProperty("--size-footer-right", `${configGrafica.footerRightSize}px`);
    card.style.setProperty("--size-player-line", `${configGrafica.playerLineSize}px`);

    if (configGrafica.cardBgDataUrl) {
        card.style.backgroundImage = `url('${configGrafica.cardBgDataUrl}')`;
    }

    if (configGrafica.watermarkDataUrl) {
        const wm = document.createElement("img");
        wm.src = configGrafica.watermarkDataUrl;
        wm.className = "card-watermark";
        wm.style.opacity = configGrafica.watermarkOpacity;
        card.appendChild(wm);
    }

    // Intestazione: Etichetta Serie PRIMA del numero cartella
    const header = document.createElement("div");
    header.className = "tombola-card-header";
    const seriesText = configGrafica.seriesLabel.trim()
        ? `<span class="card-series-tag">${escapeHtml(configGrafica.seriesLabel)}</span>`
        : "";

    header.innerHTML = `
        <div class="card-header-left">
            ${configGrafica.logoDataUrl ? `<img src="${configGrafica.logoDataUrl}" class="card-logo-img" alt="Logo">` : ""}
            <div class="card-title-block">
                ${configGrafica.headerTitle ? `<span class="card-event-title">${escapeHtml(configGrafica.headerTitle)}</span>` : ""}
                ${configGrafica.subtitleText ? `<span class="card-event-subtitle">${escapeHtml(configGrafica.subtitleText)}</span>` : ""}
            </div>
        </div>
        <div class="card-header-right">
            ${seriesText}
            <span class="card-serial-badge">${escapeHtml(formattaNumeroCartella(index))}</span>
        </div>
    `;
    card.appendChild(header);

    const bodySide = document.createElement("div");
    bodySide.className = "card-body-side";

    const rowsDiv = document.createElement("div");
    rowsDiv.className = "card-rows";

    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            const val = cardObj.grid[r][c];
            const cell = document.createElement("div");
            cell.className = "card-cell";

            if (val !== null) {
                cell.textContent = val;
                if (isPlayable) {
                    cell.classList.add("has-number");
                    cell.id = `play-card-${index}-num-${val}`;
                    if (cardObj.marked.has(val)) cell.classList.add("marked");
                    cell.onclick = () => toggleNumeroCartellaGioco(index, val);
                }
            } else {
                cell.classList.add("empty");
                if (configGrafica.emptyIconDataUrl) {
                    const iconImg = document.createElement("img");
                    iconImg.src = configGrafica.emptyIconDataUrl;
                    iconImg.alt = "";
                    cell.appendChild(iconImg);
                }
            }
            rowsDiv.appendChild(cell);
        }
    }
    bodySide.appendChild(rowsDiv);

    if (configGrafica.footerLeft || configGrafica.footerRight || isPlayable) {
        const footer = document.createElement("div");
        footer.className = "tombola-card-footer";
        const rightContent = isPlayable
            ? `<span id="play-status-${index}" class="footer-right-text">${cardObj.marked.size}/15</span>`
            : `<span class="footer-right-text">${escapeHtml(configGrafica.footerRight)}</span>`;

        footer.innerHTML = `
            <span class="footer-left-text">${escapeHtml(configGrafica.footerLeft)}</span>
            ${rightContent}
        `;
        bodySide.appendChild(footer);
    }

    if (configGrafica.showPlayerLine && !isPlayable) {
        const playerLine = document.createElement("div");
        playerLine.className = "card-player-line";
        playerLine.textContent = "Giocatore: ______________________________________";
        bodySide.appendChild(playerLine);
    }

    card.appendChild(bodySide);
    return card;
}