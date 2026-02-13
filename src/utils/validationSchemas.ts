import { z } from 'zod';

// ==================== AUTH SCHEMAS ====================

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
});

export const registerSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
  nom: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  role: z.enum(['ADMIN', 'DG', 'COMMERCIAL', 'COMPTABLE']).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
  newPassword: z.string().min(6, 'Le nouveau mot de passe doit contenir au moins 6 caractères'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token requis'),
});

// ==================== CLIENT SCHEMAS ====================

export const createClientSchema = z.object({
  raisonSociale: z.string().min(2, 'La raison sociale est requise'),
  nom: z.string().optional(),
  email: z.string().email('Email invalide').optional().nullable(),
  telephone: z.string().optional().nullable(),
  adresse: z.string().optional().nullable(),
  conditionsPaiement: z.enum(['COMPTANT', 'TRENTE_JOURS', 'SOIXANTE_JOURS', 'QUATRE_VINGT_DIX_JOURS']).optional(),
  plafondCredit: z.number().positive().optional().nullable(),
});

export const updateClientSchema = createClientSchema.partial();

// ==================== FOURNISSEUR SCHEMAS ====================

export const createFournisseurSchema = z.object({
  raisonSociale: z.string().min(2, 'La raison sociale est requise'),
  nom: z.string().optional(),
  email: z.string().email('Email invalide').optional().nullable(),
  telephone: z.string().optional().nullable(),
  adresse: z.string().optional().nullable(),
});

export const updateFournisseurSchema = createFournisseurSchema.partial();

// ==================== ARTICLE SCHEMAS ====================

export const createArticleSchema = z.object({
  designation: z.string().min(2, 'La désignation est requise'),
  description: z.string().optional().nullable(),
  unite: z.string().default('unité'),
  prixUnitaireHT: z.number().positive('Le prix doit être positif'),
  tauxTVA: z.number().min(0).max(100).default(18),
  categorie: z.string().optional().nullable(),
  stockActuel: z.number().int().min(0).optional(),
  stockMinimum: z.number().int().min(0).optional(),
});

export const updateArticleSchema = createArticleSchema.partial();

// ==================== LIGNE DOCUMENT SCHEMA ====================

export const ligneDocumentSchema = z.object({
  articleId: z.string().uuid('ID article invalide'),
  designation: z.string().optional(),
  quantite: z.number().positive('La quantité doit être positive'),
  prixUnitaireHT: z.number().nonnegative('Le prix doit être positif ou nul').optional(),
  tauxTVA: z.number().min(0).max(100).optional(),
});

// ==================== DEVIS SCHEMAS ====================

export const createDevisSchema = z.object({
  clientId: z.string().uuid('ID client invalide'),
  dateValidite: z.string().or(z.date()),
  lignes: z.array(ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
  notes: z.string().optional().nullable(),
});

export const updateDevisSchema = z.object({
  dateValidite: z.string().or(z.date()).optional(),
  lignes: z.array(ligneDocumentSchema).min(1).optional(),
  notes: z.string().optional().nullable(),
});

export const updateStatutDevisSchema = z.object({
  statut: z.enum(['BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE', 'EXPIRE']),
});

// ==================== COMMANDE SCHEMAS ====================

export const createCommandeSchema = z.object({
  clientId: z.string().uuid('ID client invalide'),
  devisId: z.string().uuid().optional().nullable(),
  lignes: z.array(ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
  notes: z.string().optional().nullable(),
});

export const updateCommandeSchema = z.object({
  lignes: z.array(ligneDocumentSchema).min(1).optional(),
  notes: z.string().optional().nullable(),
});

export const updateStatutCommandeSchema = z.object({
  statut: z.enum(['EN_COURS', 'LIVREE', 'FACTUREE', 'ANNULEE']),
});

// ==================== BON LIVRAISON SCHEMAS ====================

export const createBonLivraisonSchema = z.object({
  commandeId: z.string().uuid('ID commande invalide'),
  adresseLivraison: z.string().optional().nullable(),
  lignes: z.array(z.object({
    articleId: z.string().uuid(),
    designation: z.string().optional(),
    quantite: z.number().positive(),
  })).min(1),
  notes: z.string().optional().nullable(),
});

export const updateBonLivraisonSchema = z.object({
  adresseLivraison: z.string().optional().nullable(),
  statut: z.enum(['EN_PREPARATION', 'LIVRE', 'ANNULE']).optional(),
  notes: z.string().optional().nullable(),
});

// ==================== FACTURE SCHEMAS ====================

export const createFactureSchema = z.object({
  clientId: z.string().uuid('ID client invalide'),
  devisId: z.string().uuid().optional().nullable(),
  commandeId: z.string().uuid().optional().nullable(),
  bonLivraisonId: z.string().uuid().optional().nullable(),
  dateEcheance: z.string().or(z.date()),
  lignes: z.array(ligneDocumentSchema).min(1, 'Au moins une ligne est requise'),
  mentionsLegales: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateFactureSchema = z.object({
  dateEcheance: z.string().or(z.date()).optional(),
  lignes: z.array(ligneDocumentSchema).min(1).optional(),
  mentionsLegales: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// ==================== REGLEMENT SCHEMAS ====================

export const createReglementSchema = z.object({
  factureId: z.string().uuid('ID facture invalide'),
  montant: z.number().positive('Le montant doit être positif'),
  modeReglement: z.enum(['ESPECES', 'CHEQUE', 'VIREMENT', 'CARTE_BANCAIRE', 'MOBILE_MONEY', 'cheque_comptant', 'virement']),
  dateReglement: z.string().or(z.date()).optional(),
  reference: z.string().optional().nullable(),
  banque: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// ==================== QUERY SCHEMAS ====================

export const paginationSchema = z.object({
  page: z.string().transform(v => parseInt(v, 10) || 1).default('1'),
  limit: z.string().transform(v => Math.min(parseInt(v, 10) || 20, 100)).default('20'),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
}).passthrough(); // Conserver les paramètres supplémentaires (nonFacture, statut, clientId, etc.)

export const idParamSchema = z.object({
  id: z.string().uuid('ID invalide'),
});

// ==================== EMAIL SCHEMA ====================

export const sendEmailSchema = z.object({
  to: z.string().email('Email destinataire invalide'),
  subject: z.string().optional(),
  message: z.string().optional(),
});

// ==================== TYPE EXPORTS ====================

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type CreateDevisInput = z.infer<typeof createDevisSchema>;

// ==================== SCHEMA ALIASES ====================

export const clientSchema = createClientSchema;
export const fournisseurSchema = createFournisseurSchema;
export const articleSchema = createArticleSchema;
export const devisSchema = createDevisSchema;
export const ligneDevisSchema = ligneDocumentSchema;
export const commandeSchema = createCommandeSchema;
export const factureSchema = createFactureSchema;
export const reglementSchema = createReglementSchema;
export type CreateCommandeInput = z.infer<typeof createCommandeSchema>;
export type CreateFactureInput = z.infer<typeof createFactureSchema>;
export type CreateReglementInput = z.infer<typeof createReglementSchema>;
export type PaginationQuery = z.infer<typeof paginationSchema>;
