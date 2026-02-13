import { z } from 'zod';
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const registerSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    nom: z.ZodString;
    role: z.ZodOptional<z.ZodEnum<["ADMIN", "COMMERCIAL", "COMPTABLE"]>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    nom: string;
    role?: "ADMIN" | "COMMERCIAL" | "COMPTABLE" | undefined;
}, {
    email: string;
    password: string;
    nom: string;
    role?: "ADMIN" | "COMMERCIAL" | "COMPTABLE" | undefined;
}>;
export declare const changePasswordSchema: z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>;
export declare const refreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
export declare const createClientSchema: z.ZodObject<{
    raisonSociale: z.ZodString;
    nom: z.ZodOptional<z.ZodString>;
    email: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    telephone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    adresse: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    conditionsPaiement: z.ZodOptional<z.ZodEnum<["COMPTANT", "TRENTE_JOURS", "SOIXANTE_JOURS", "QUATRE_VINGT_DIX_JOURS"]>>;
    plafondCredit: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}>;
export declare const updateClientSchema: z.ZodObject<{
    raisonSociale: z.ZodOptional<z.ZodString>;
    nom: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    email: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    telephone: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    adresse: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    conditionsPaiement: z.ZodOptional<z.ZodOptional<z.ZodEnum<["COMPTANT", "TRENTE_JOURS", "SOIXANTE_JOURS", "QUATRE_VINGT_DIX_JOURS"]>>>;
    plafondCredit: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodNumber>>>;
}, "strip", z.ZodTypeAny, {
    email?: string | null | undefined;
    nom?: string | undefined;
    raisonSociale?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}, {
    email?: string | null | undefined;
    nom?: string | undefined;
    raisonSociale?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}>;
export declare const createFournisseurSchema: z.ZodObject<{
    raisonSociale: z.ZodString;
    nom: z.ZodOptional<z.ZodString>;
    email: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    telephone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    adresse: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}>;
export declare const updateFournisseurSchema: z.ZodObject<{
    raisonSociale: z.ZodOptional<z.ZodString>;
    nom: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    email: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    telephone: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    adresse: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
}, "strip", z.ZodTypeAny, {
    email?: string | null | undefined;
    nom?: string | undefined;
    raisonSociale?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}, {
    email?: string | null | undefined;
    nom?: string | undefined;
    raisonSociale?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}>;
export declare const createArticleSchema: z.ZodObject<{
    designation: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    unite: z.ZodDefault<z.ZodString>;
    prixUnitaireHT: z.ZodNumber;
    tauxTVA: z.ZodDefault<z.ZodNumber>;
    categorie: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    stockActuel: z.ZodOptional<z.ZodNumber>;
    stockMinimum: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    designation: string;
    unite: string;
    prixUnitaireHT: number;
    tauxTVA: number;
    description?: string | null | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}, {
    designation: string;
    prixUnitaireHT: number;
    description?: string | null | undefined;
    unite?: string | undefined;
    tauxTVA?: number | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}>;
export declare const updateArticleSchema: z.ZodObject<{
    designation: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    unite: z.ZodOptional<z.ZodDefault<z.ZodString>>;
    prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
    tauxTVA: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
    categorie: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    stockActuel: z.ZodOptional<z.ZodOptional<z.ZodNumber>>;
    stockMinimum: z.ZodOptional<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    designation?: string | undefined;
    description?: string | null | undefined;
    unite?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}, {
    designation?: string | undefined;
    description?: string | null | undefined;
    unite?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}>;
export declare const ligneDocumentSchema: z.ZodObject<{
    articleId: z.ZodString;
    designation: z.ZodOptional<z.ZodString>;
    quantite: z.ZodNumber;
    prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
    tauxTVA: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    articleId: string;
    quantite: number;
    designation?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
}, {
    articleId: string;
    quantite: number;
    designation?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
}>;
export declare const createDevisSchema: z.ZodObject<{
    clientId: z.ZodString;
    dateValidite: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    dateValidite: string | Date;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
}, {
    clientId: string;
    dateValidite: string | Date;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
}>;
export declare const updateDevisSchema: z.ZodObject<{
    dateValidite: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodDate]>>;
    lignes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    dateValidite?: string | Date | undefined;
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
}, {
    dateValidite?: string | Date | undefined;
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
}>;
export declare const updateStatutDevisSchema: z.ZodObject<{
    statut: z.ZodEnum<["BROUILLON", "ENVOYE", "ACCEPTE", "REFUSE", "EXPIRE"]>;
}, "strip", z.ZodTypeAny, {
    statut: "BROUILLON" | "ENVOYE" | "ACCEPTE" | "REFUSE" | "EXPIRE";
}, {
    statut: "BROUILLON" | "ENVOYE" | "ACCEPTE" | "REFUSE" | "EXPIRE";
}>;
export declare const createCommandeSchema: z.ZodObject<{
    clientId: z.ZodString;
    devisId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
}, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
}>;
export declare const updateCommandeSchema: z.ZodObject<{
    lignes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
}, {
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
}>;
export declare const updateStatutCommandeSchema: z.ZodObject<{
    statut: z.ZodEnum<["EN_COURS", "LIVREE", "FACTUREE", "ANNULEE"]>;
}, "strip", z.ZodTypeAny, {
    statut: "EN_COURS" | "LIVREE" | "FACTUREE" | "ANNULEE";
}, {
    statut: "EN_COURS" | "LIVREE" | "FACTUREE" | "ANNULEE";
}>;
export declare const createBonLivraisonSchema: z.ZodObject<{
    commandeId: z.ZodString;
    adresseLivraison: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
    }>, "many">;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
    }[];
    commandeId: string;
    notes?: string | null | undefined;
    adresseLivraison?: string | null | undefined;
}, {
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
    }[];
    commandeId: string;
    notes?: string | null | undefined;
    adresseLivraison?: string | null | undefined;
}>;
export declare const updateBonLivraisonSchema: z.ZodObject<{
    adresseLivraison: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    statut: z.ZodOptional<z.ZodEnum<["EN_PREPARATION", "LIVRE", "ANNULE"]>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    notes?: string | null | undefined;
    statut?: "EN_PREPARATION" | "LIVRE" | "ANNULE" | undefined;
    adresseLivraison?: string | null | undefined;
}, {
    notes?: string | null | undefined;
    statut?: "EN_PREPARATION" | "LIVRE" | "ANNULE" | undefined;
    adresseLivraison?: string | null | undefined;
}>;
export declare const createFactureSchema: z.ZodObject<{
    clientId: z.ZodString;
    devisId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    commandeId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    bonLivraisonId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    dateEcheance: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    mentionsLegales: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    dateEcheance: string | Date;
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
    commandeId?: string | null | undefined;
    bonLivraisonId?: string | null | undefined;
    mentionsLegales?: string | null | undefined;
}, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    dateEcheance: string | Date;
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
    commandeId?: string | null | undefined;
    bonLivraisonId?: string | null | undefined;
    mentionsLegales?: string | null | undefined;
}>;
export declare const updateFactureSchema: z.ZodObject<{
    dateEcheance: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodDate]>>;
    lignes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">>;
    mentionsLegales: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
    dateEcheance?: string | Date | undefined;
    mentionsLegales?: string | null | undefined;
}, {
    lignes?: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[] | undefined;
    notes?: string | null | undefined;
    dateEcheance?: string | Date | undefined;
    mentionsLegales?: string | null | undefined;
}>;
export declare const createReglementSchema: z.ZodObject<{
    factureId: z.ZodString;
    montant: z.ZodNumber;
    modeReglement: z.ZodEnum<["ESPECES", "CHEQUE", "VIREMENT", "CARTE_BANCAIRE", "MOBILE_MONEY"]>;
    dateReglement: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodDate]>>;
    reference: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    banque: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    factureId: string;
    montant: number;
    modeReglement: "ESPECES" | "CHEQUE" | "VIREMENT" | "CARTE_BANCAIRE" | "MOBILE_MONEY";
    notes?: string | null | undefined;
    dateReglement?: string | Date | undefined;
    reference?: string | null | undefined;
    banque?: string | null | undefined;
}, {
    factureId: string;
    montant: number;
    modeReglement: "ESPECES" | "CHEQUE" | "VIREMENT" | "CARTE_BANCAIRE" | "MOBILE_MONEY";
    notes?: string | null | undefined;
    dateReglement?: string | Date | undefined;
    reference?: string | null | undefined;
    banque?: string | null | undefined;
}>;
export declare const paginationSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodEffects<z.ZodString, number, string>>;
    limit: z.ZodDefault<z.ZodEffects<z.ZodString, number, string>>;
    search: z.ZodOptional<z.ZodString>;
    sortBy: z.ZodOptional<z.ZodString>;
    sortOrder: z.ZodDefault<z.ZodOptional<z.ZodEnum<["asc", "desc"]>>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    sortOrder: "asc" | "desc";
    search?: string | undefined;
    sortBy?: string | undefined;
}, {
    search?: string | undefined;
    page?: string | undefined;
    limit?: string | undefined;
    sortBy?: string | undefined;
    sortOrder?: "asc" | "desc" | undefined;
}>;
export declare const idParamSchema: z.ZodObject<{
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
}, {
    id: string;
}>;
export declare const sendEmailSchema: z.ZodObject<{
    to: z.ZodString;
    subject: z.ZodOptional<z.ZodString>;
    message: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    to: string;
    message?: string | undefined;
    subject?: string | undefined;
}, {
    to: string;
    message?: string | undefined;
    subject?: string | undefined;
}>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type CreateDevisInput = z.infer<typeof createDevisSchema>;
export declare const clientSchema: z.ZodObject<{
    raisonSociale: z.ZodString;
    nom: z.ZodOptional<z.ZodString>;
    email: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    telephone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    adresse: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    conditionsPaiement: z.ZodOptional<z.ZodEnum<["COMPTANT", "TRENTE_JOURS", "SOIXANTE_JOURS", "QUATRE_VINGT_DIX_JOURS"]>>;
    plafondCredit: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
    conditionsPaiement?: "COMPTANT" | "TRENTE_JOURS" | "SOIXANTE_JOURS" | "QUATRE_VINGT_DIX_JOURS" | undefined;
    plafondCredit?: number | null | undefined;
}>;
export declare const fournisseurSchema: z.ZodObject<{
    raisonSociale: z.ZodString;
    nom: z.ZodOptional<z.ZodString>;
    email: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    telephone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    adresse: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}, {
    raisonSociale: string;
    email?: string | null | undefined;
    nom?: string | undefined;
    telephone?: string | null | undefined;
    adresse?: string | null | undefined;
}>;
export declare const articleSchema: z.ZodObject<{
    designation: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    unite: z.ZodDefault<z.ZodString>;
    prixUnitaireHT: z.ZodNumber;
    tauxTVA: z.ZodDefault<z.ZodNumber>;
    categorie: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    stockActuel: z.ZodOptional<z.ZodNumber>;
    stockMinimum: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    designation: string;
    unite: string;
    prixUnitaireHT: number;
    tauxTVA: number;
    description?: string | null | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}, {
    designation: string;
    prixUnitaireHT: number;
    description?: string | null | undefined;
    unite?: string | undefined;
    tauxTVA?: number | undefined;
    categorie?: string | null | undefined;
    stockActuel?: number | undefined;
    stockMinimum?: number | undefined;
}>;
export declare const devisSchema: z.ZodObject<{
    clientId: z.ZodString;
    dateValidite: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    dateValidite: string | Date;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
}, {
    clientId: string;
    dateValidite: string | Date;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
}>;
export declare const ligneDevisSchema: z.ZodObject<{
    articleId: z.ZodString;
    designation: z.ZodOptional<z.ZodString>;
    quantite: z.ZodNumber;
    prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
    tauxTVA: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    articleId: string;
    quantite: number;
    designation?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
}, {
    articleId: string;
    quantite: number;
    designation?: string | undefined;
    prixUnitaireHT?: number | undefined;
    tauxTVA?: number | undefined;
}>;
export declare const commandeSchema: z.ZodObject<{
    clientId: z.ZodString;
    devisId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
}, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
}>;
export declare const factureSchema: z.ZodObject<{
    clientId: z.ZodString;
    devisId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    commandeId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    bonLivraisonId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    dateEcheance: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    lignes: z.ZodArray<z.ZodObject<{
        articleId: z.ZodString;
        designation: z.ZodOptional<z.ZodString>;
        quantite: z.ZodNumber;
        prixUnitaireHT: z.ZodOptional<z.ZodNumber>;
        tauxTVA: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }, {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }>, "many">;
    mentionsLegales: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    dateEcheance: string | Date;
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
    commandeId?: string | null | undefined;
    bonLivraisonId?: string | null | undefined;
    mentionsLegales?: string | null | undefined;
}, {
    clientId: string;
    lignes: {
        articleId: string;
        quantite: number;
        designation?: string | undefined;
        prixUnitaireHT?: number | undefined;
        tauxTVA?: number | undefined;
    }[];
    dateEcheance: string | Date;
    notes?: string | null | undefined;
    devisId?: string | null | undefined;
    commandeId?: string | null | undefined;
    bonLivraisonId?: string | null | undefined;
    mentionsLegales?: string | null | undefined;
}>;
export declare const reglementSchema: z.ZodObject<{
    factureId: z.ZodString;
    montant: z.ZodNumber;
    modeReglement: z.ZodEnum<["ESPECES", "CHEQUE", "VIREMENT", "CARTE_BANCAIRE", "MOBILE_MONEY"]>;
    dateReglement: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodDate]>>;
    reference: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    banque: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    notes: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    factureId: string;
    montant: number;
    modeReglement: "ESPECES" | "CHEQUE" | "VIREMENT" | "CARTE_BANCAIRE" | "MOBILE_MONEY";
    notes?: string | null | undefined;
    dateReglement?: string | Date | undefined;
    reference?: string | null | undefined;
    banque?: string | null | undefined;
}, {
    factureId: string;
    montant: number;
    modeReglement: "ESPECES" | "CHEQUE" | "VIREMENT" | "CARTE_BANCAIRE" | "MOBILE_MONEY";
    notes?: string | null | undefined;
    dateReglement?: string | Date | undefined;
    reference?: string | null | undefined;
    banque?: string | null | undefined;
}>;
export type CreateCommandeInput = z.infer<typeof createCommandeSchema>;
export type CreateFactureInput = z.infer<typeof createFactureSchema>;
export type CreateReglementInput = z.infer<typeof createReglementSchema>;
export type PaginationQuery = z.infer<typeof paginationSchema>;
//# sourceMappingURL=validationSchemas.d.ts.map