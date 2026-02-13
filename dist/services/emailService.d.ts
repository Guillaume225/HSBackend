interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    attachments?: Array<{
        filename: string;
        content: Buffer;
        contentType: string;
    }>;
}
export declare const sendEmail: (options: EmailOptions) => Promise<boolean>;
export declare const sendDevisEmail: (to: string, devisNumero: string, clientNom: string, montantTTC: number, dateValidite: Date, pdfBuffer?: Buffer) => Promise<boolean>;
export declare const sendFactureEmail: (to: string, factureNumero: string, clientNom: string, montantTTC: number, dateEcheance: Date, pdfBuffer?: Buffer) => Promise<boolean>;
export declare const testSmtpConnection: () => Promise<{
    success: boolean;
    message: string;
}>;
export {};
//# sourceMappingURL=emailService.d.ts.map