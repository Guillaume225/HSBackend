import { Decimal } from '@prisma/client/runtime/library';
interface LigneCalcul {
    quantite: number | Decimal;
    prixUnitaireHT: number | Decimal;
    tauxTVA: number | Decimal;
}
interface ResultatCalculLigne {
    montantHT: number;
    montantTVA: number;
    montantTTC: number;
}
interface ResultatCalculTotal {
    totalHT: number;
    totalTVA: number;
    totalTTC: number;
}
export declare const calculerLigne: (ligne: LigneCalcul) => ResultatCalculLigne;
export declare const calculerTotaux: (lignes: ResultatCalculLigne[]) => ResultatCalculTotal;
export declare const calculerSoldeFacture: (totalTTC: number, montantPaye: number) => number;
export declare const determinerStatutFacture: (totalTTC: number, montantPaye: number) => "PAYEE" | "PARTIELLEMENT_PAYEE" | "EMISE";
export declare const formatCurrency: (amount: number) => string;
export declare const formatDate: (date: Date) => string;
export {};
//# sourceMappingURL=calculations.d.ts.map