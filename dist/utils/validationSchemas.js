"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reglementSchema = exports.factureSchema = exports.commandeSchema = exports.ligneDevisSchema = exports.devisSchema = exports.articleSchema = exports.fournisseurSchema = exports.clientSchema = exports.sendEmailSchema = exports.idParamSchema = exports.paginationSchema = exports.createReglementSchema = exports.updateFactureSchema = exports.createFactureSchema = exports.updateBonLivraisonSchema = exports.createBonLivraisonSchema = exports.updateStatutCommandeSchema = exports.updateCommandeSchema = exports.createCommandeSchema = exports.updateStatutDevisSchema = exports.updateDevisSchema = exports.createDevisSchema = exports.ligneDocumentSchema = exports.updateArticleSchema = exports.createArticleSchema = exports.updateFournisseurSchema = exports.createFournisseurSchema = exports.updateClientSchema = exports.createClientSchema = exports.refreshTokenSchema = exports.changePasswordSchema = exports.registerSchema = exports.loginSchema = void 0;
const zod_1 = require("zod");
// ==================== AUTH SCHEMAS ====================
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide'),
    password: zod_1.z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
});
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide'),
    password: zod_1.z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
    nom: zod_1.z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    role: zod_1.z.enum(['ADMIN', 'COMMERCIAL', 'COMPTABLE']).optional(),
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, 'Mot de passe actuel requis'),
    newPassword: zod_1.z.string().min(6, 'Le nouveau mot de passe doit contenir au moins 6 caractères'),
});
exports.refreshTokenSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1, 'Refresh token requis'),
});
// ==================== CLIENT SCHEMAS ====================
exports.createClientSchema = zod_1.z.object({
    raisonSociale: zod_1.z.string().min(2, 'La raison sociale est requise'),
    nom: zod_1.z.string().optional(),
    email: zod_1.z.string().email('Email invalide').optional().nullable(),
    telephone: zod_1.z.string().optional().nullable(),
    adresse: zod_1.z.string().optional().nullable(),
    conditionsPaiement: zod_1.z.enum(['COMPTANT', 'TRENTE_JOURS', 'SOIXANTE_JOURS', 'QUATRE_VINGT_DIX_JOURS']).optional(),
    plafondCredit: zod_1.z.number().positive().optional().nullable(),
});
exports.updateClientSchema = exports.createClientSchema.partial();
// ==================== FOURNISSEUR SCHEMAS ====================
exports.createFournisseurSchema = zod_1.z.object({
    raisonSociale: zod_1.z.string().min(2, 'La raison sociale est requise'),
    nom: zod_1.z.string().optional(),
    email: zod_1.z.string().email('Email invalide').optional().nullable(),
    telephone: zod_1.z.string().optional().nullable(),
    adresse: zod_1.z.string().optional().nullable(),
});
exports.updateFournisseurSchema = exports.createFournisseurSchema.partial();
// ==================== ARTICLE SCHEMAS ====================
exports.createArticleSchema = zod_1.z.object({
    designation: zod_1.z.string().min(2, 'La désignation est requise'),
    description: zod_1.z.string().optional().nullable(),
    unite: zod_1.z.string().default('unité'),
    prixUnitaireHT: zod_1.z.number().positive('Le prix doit être positif'),
    tauxTVA: zod_1.z.number().min(0).max(100).default(18),
    categorie: zod_1.z.string().optional().nullable(),
    stockActuel: zod_1.z.number().int().min(0).optional(),
    stockMinimum: zod_1.z.number().int().min(0).optional(),
});
exports.updateArticleSchema = exports.createArticleSchema.partial();
// ==================== LIGNE DOCUMENT SCHEMA ====================
exports.ligneDocumentSchema = zod_1.z.object({
    articleId: zod_1.z.string().uuid('ID article invalide'),
    designation: zod_1.z.string().optional(),
    quantite: zod_1.z.number().positive('La quantité doit être positive'),
    prixUnitaireHT: zod_1.z.number().positive('Le prix doit être positif').optional(),
    tauxTVA: zod_1.z.number().min(0).max(100).optional(),
});
// ==================== DEVIS SCHEMAS ====================
exports.createDevisSchema = zod_1.z.object({
    clientId: zod_1.z.string().uuid('ID client invalide'),
    dateValidite: zod_1.z.string().or(zod_1.z.date()),
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateDevisSchema = zod_1.z.object({
    dateValidite: zod_1.z.string().or(zod_1.z.date()).optional(),
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1).optional(),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateStatutDevisSchema = zod_1.z.object({
    statut: zod_1.z.enum(['BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE', 'EXPIRE']),
});
// ==================== COMMANDE SCHEMAS ====================
exports.createCommandeSchema = zod_1.z.object({
    clientId: zod_1.z.string().uuid('ID client invalide'),
    devisId: zod_1.z.string().uuid().optional().nullable(),
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateCommandeSchema = zod_1.z.object({
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1).optional(),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateStatutCommandeSchema = zod_1.z.object({
    statut: zod_1.z.enum(['EN_COURS', 'LIVREE', 'FACTUREE', 'ANNULEE']),
});
// ==================== BON LIVRAISON SCHEMAS ====================
exports.createBonLivraisonSchema = zod_1.z.object({
    commandeId: zod_1.z.string().uuid('ID commande invalide'),
    adresseLivraison: zod_1.z.string().optional().nullable(),
    lignes: zod_1.z.array(zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        designation: zod_1.z.string().optional(),
        quantite: zod_1.z.number().positive(),
    })).min(1),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateBonLivraisonSchema = zod_1.z.object({
    adresseLivraison: zod_1.z.string().optional().nullable(),
    statut: zod_1.z.enum(['EN_PREPARATION', 'LIVRE', 'ANNULE']).optional(),
    notes: zod_1.z.string().optional().nullable(),
});
// ==================== FACTURE SCHEMAS ====================
exports.createFactureSchema = zod_1.z.object({
    clientId: zod_1.z.string().uuid('ID client invalide'),
    devisId: zod_1.z.string().uuid().optional().nullable(),
    commandeId: zod_1.z.string().uuid().optional().nullable(),
    bonLivraisonId: zod_1.z.string().uuid().optional().nullable(),
    dateEcheance: zod_1.z.string().or(zod_1.z.date()),
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
    mentionsLegales: zod_1.z.string().optional().nullable(),
    notes: zod_1.z.string().optional().nullable(),
});
exports.updateFactureSchema = zod_1.z.object({
    dateEcheance: zod_1.z.string().or(zod_1.z.date()).optional(),
    lignes: zod_1.z.array(exports.ligneDocumentSchema).min(1).optional(),
    mentionsLegales: zod_1.z.string().optional().nullable(),
    notes: zod_1.z.string().optional().nullable(),
});
// ==================== REGLEMENT SCHEMAS ====================
exports.createReglementSchema = zod_1.z.object({
    factureId: zod_1.z.string().uuid('ID facture invalide'),
    montant: zod_1.z.number().positive('Le montant doit être positif'),
    modeReglement: zod_1.z.enum(['ESPECES', 'CHEQUE', 'VIREMENT', 'CARTE_BANCAIRE', 'MOBILE_MONEY']),
    dateReglement: zod_1.z.string().or(zod_1.z.date()).optional(),
    reference: zod_1.z.string().optional().nullable(),
    banque: zod_1.z.string().optional().nullable(),
    notes: zod_1.z.string().optional().nullable(),
});
// ==================== QUERY SCHEMAS ====================
exports.paginationSchema = zod_1.z.object({
    page: zod_1.z.string().transform(v => parseInt(v, 10) || 1).default('1'),
    limit: zod_1.z.string().transform(v => Math.min(parseInt(v, 10) || 20, 100)).default('20'),
    search: zod_1.z.string().optional(),
    sortBy: zod_1.z.string().optional(),
    sortOrder: zod_1.z.enum(['asc', 'desc']).optional().default('desc'),
});
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid('ID invalide'),
});
// ==================== EMAIL SCHEMA ====================
exports.sendEmailSchema = zod_1.z.object({
    to: zod_1.z.string().email('Email destinataire invalide'),
    subject: zod_1.z.string().optional(),
    message: zod_1.z.string().optional(),
});
// ==================== SCHEMA ALIASES ====================
exports.clientSchema = exports.createClientSchema;
exports.fournisseurSchema = exports.createFournisseurSchema;
exports.articleSchema = exports.createArticleSchema;
exports.devisSchema = exports.createDevisSchema;
exports.ligneDevisSchema = exports.ligneDocumentSchema;
exports.commandeSchema = exports.createCommandeSchema;
exports.factureSchema = exports.createFactureSchema;
exports.reglementSchema = exports.createReglementSchema;
//# sourceMappingURL=validationSchemas.js.map