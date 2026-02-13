"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = exports.formatCurrency = exports.determinerStatutFacture = exports.calculerSoldeFacture = exports.calculerTotaux = exports.calculerLigne = void 0;
const calculerLigne = (ligne) => {
    const quantite = Number(ligne.quantite);
    const prixHT = Number(ligne.prixUnitaireHT);
    const tva = Number(ligne.tauxTVA);
    const montantHT = Math.round(quantite * prixHT * 100) / 100;
    const montantTVA = Math.round(montantHT * tva / 100 * 100) / 100;
    const montantTTC = Math.round((montantHT + montantTVA) * 100) / 100;
    return { montantHT, montantTVA, montantTTC };
};
exports.calculerLigne = calculerLigne;
const calculerTotaux = (lignes) => {
    const totalHT = lignes.reduce((sum, l) => sum + l.montantHT, 0);
    const totalTVA = lignes.reduce((sum, l) => sum + l.montantTVA, 0);
    const totalTTC = lignes.reduce((sum, l) => sum + l.montantTTC, 0);
    return {
        totalHT: Math.round(totalHT * 100) / 100,
        totalTVA: Math.round(totalTVA * 100) / 100,
        totalTTC: Math.round(totalTTC * 100) / 100,
    };
};
exports.calculerTotaux = calculerTotaux;
const calculerSoldeFacture = (totalTTC, montantPaye) => {
    return Math.round((totalTTC - montantPaye) * 100) / 100;
};
exports.calculerSoldeFacture = calculerSoldeFacture;
const determinerStatutFacture = (totalTTC, montantPaye) => {
    if (montantPaye >= totalTTC)
        return 'PAYEE';
    if (montantPaye > 0)
        return 'PARTIELLEMENT_PAYEE';
    return 'EMISE';
};
exports.determinerStatutFacture = determinerStatutFacture;
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'XOF',
        minimumFractionDigits: 0,
    }).format(amount);
};
exports.formatCurrency = formatCurrency;
const formatDate = (date) => {
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
};
exports.formatDate = formatDate;
//# sourceMappingURL=calculations.js.map