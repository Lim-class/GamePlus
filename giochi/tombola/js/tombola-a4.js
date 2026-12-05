// =========================================================
// IMPAGINAZIONE A4 A PIENO FOGLIO (VERTICALE 2x7 O ORIZZONTALE 2x3) & STAMPA / PDF
// =========================================================

function aggiornaRegolaStampaPagina() {
    let styleEl = document.getElementById("dynamic-print-page-style");
    if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = "dynamic-print-page-style";
        document.head.appendChild(styleEl);
    }
    const orientamento = configGrafica.pageOrientation === "landscape" ? "landscape" : "portrait";
    styleEl.textContent = `@media print { @page { size: A4 ${orientamento}; margin: 0; } }`;
}

function renderizzaFogliA4() {
    const container = document.getElementById("a4-sheets-container");
    container.innerHTML = "";

    const isLandscape = configGrafica.pageOrientation === "landscape";
    const perPagina = getCartellePerFoglio();
    const totalePagine = Math.ceil(cartelle.length / perPagina);

    aggiornaRegolaStampaPagina();

    for (let p = 0; p < totalePagine; p++) {
        const sheet = document.createElement("div");
        sheet.className = isLandscape ? "a4-sheet landscape" : "a4-sheet";

        for (let s = 0; s < perPagina; s++) {
            const cardIdx = p * perPagina + s;
            const slot = document.createElement("div");
            slot.className = "a4-card-slot";

            if (cardIdx < cartelle.length) {
                slot.appendChild(creaElementoCartellaDOM(cartelle[cardIdx], cardIdx, false));
            }
            sheet.appendChild(slot);
        }

        container.appendChild(sheet);
    }
}

function stampaFogliA4() {
    renderizzaFogliA4();
    setTimeout(() => {
        window.print();
    }, 150);
}

function scaricaPDFDiretto() {
    renderizzaFogliA4();
    const element = document.getElementById("a4-sheets-container");

    if (typeof html2pdf === "undefined") {
        stampaFogliA4();
        return;
    }

    const isLandscape = configGrafica.pageOrientation === "landscape";
    const perPagina = getCartellePerFoglio();

    const opt = {
        margin: 0,
        filename: `Cartelle_Tombola_${perPagina}perFoglio_A4_${isLandscape ? "Orizzontale" : "Verticale"}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: isLandscape ? "landscape" : "portrait" },
        pagebreak: { mode: ["css", "legacy"] }
    };

    html2pdf().set(opt).from(element).save();
}