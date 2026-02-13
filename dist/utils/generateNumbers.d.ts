type DocumentType = 'devis' | 'commande' | 'bonLivraison' | 'facture' | 'reglement';
export declare const generateDocumentNumber: (type: DocumentType) => Promise<string>;
export declare const generateClientCode: () => Promise<string>;
export declare const generateFournisseurCode: () => Promise<string>;
export declare const generateArticleCode: () => Promise<string>;
export {};
//# sourceMappingURL=generateNumbers.d.ts.map