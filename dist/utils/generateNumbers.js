"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateArticleCode = exports.generateFournisseurCode = exports.generateClientCode = exports.generateDocumentNumber = void 0;
const index_js_1 = require("../config/index.js");
const prefixMap = {
    devis: 'DEV',
    commande: 'CMD',
    bonLivraison: 'BL',
    facture: 'FAC',
    reglement: 'REG',
};
const generateDocumentNumber = async (type) => {
    const currentYear = new Date().getFullYear();
    const prefix = prefixMap[type];
    // Chercher ou créer le compteur
    const compteur = await index_js_1.prisma.compteur.upsert({
        where: { type },
        update: {
            dernierNumero: { increment: 1 },
            annee: currentYear,
        },
        create: {
            type,
            prefixe: prefix,
            annee: currentYear,
            dernierNumero: 1,
        },
    });
    // Réinitialiser le compteur si l'année a changé
    if (compteur.annee !== currentYear) {
        await index_js_1.prisma.compteur.update({
            where: { type },
            data: {
                annee: currentYear,
                dernierNumero: 1,
            },
        });
        return `${prefix}-${currentYear}-0001`;
    }
    const numero = String(compteur.dernierNumero).padStart(4, '0');
    return `${prefix}-${currentYear}-${numero}`;
};
exports.generateDocumentNumber = generateDocumentNumber;
const generateClientCode = async () => {
    const count = await index_js_1.prisma.client.count();
    return `CLI-${String(count + 1).padStart(5, '0')}`;
};
exports.generateClientCode = generateClientCode;
const generateFournisseurCode = async () => {
    const count = await index_js_1.prisma.fournisseur.count();
    return `FOU-${String(count + 1).padStart(5, '0')}`;
};
exports.generateFournisseurCode = generateFournisseurCode;
const generateArticleCode = async () => {
    const count = await index_js_1.prisma.article.count();
    return `ART-${String(count + 1).padStart(5, '0')}`;
};
exports.generateArticleCode = generateArticleCode;
//# sourceMappingURL=generateNumbers.js.map