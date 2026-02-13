interface LignePDF {
    designation: string;
    quantite: number;
    prixUnitaireHT: number;
    tauxTVA: number;
    montantHT: number;
}
interface DocumentPDFData {
    numero: string;
    date: Date;
    client: {
        raisonSociale: string;
        adresse?: string | null;
        telephone?: string | null;
        email?: string | null;
    };
    lignes: LignePDF[];
    totalHT: number;
    totalTVA: number;
    totalTTC: number;
    notes?: string | null;
    dateValidite?: Date;
    dateEcheance?: Date;
    mentionsLegales?: string | null;
}
export declare const generateDevisPDF: (data: DocumentPDFData) => Promise<Buffer>;
export declare const generateFacturePDF: (data: DocumentPDFData) => Promise<Buffer>;
export declare const generateBonLivraisonPDF: (data: DocumentPDFData) => Promise<Buffer>;
export {};
//# sourceMappingURL=pdfService.d.ts.map