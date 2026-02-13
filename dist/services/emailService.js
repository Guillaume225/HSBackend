"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSmtpConnection = exports.sendFactureEmail = exports.sendDevisEmail = exports.sendEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const index_js_1 = require("../config/index.js");
const transporter = nodemailer_1.default.createTransport({
    host: index_js_1.env.SMTP_HOST,
    port: index_js_1.env.SMTP_PORT,
    secure: index_js_1.env.SMTP_PORT === 465,
    auth: {
        user: index_js_1.env.SMTP_USER,
        pass: index_js_1.env.SMTP_PASS,
    },
});
const sendEmail = async (options) => {
    try {
        if (!index_js_1.env.SMTP_USER || !index_js_1.env.SMTP_PASS) {
            console.warn('Configuration SMTP incomplète, email non envoyé');
            return false;
        }
        await transporter.sendMail({
            from: index_js_1.env.SMTP_FROM,
            to: options.to,
            subject: options.subject,
            html: options.html,
            attachments: options.attachments,
        });
        return true;
    }
    catch (error) {
        console.error('Erreur envoi email:', error);
        return false;
    }
};
exports.sendEmail = sendEmail;
const sendDevisEmail = async (to, devisNumero, clientNom, montantTTC, dateValidite, pdfBuffer) => {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { background-color: #132A54; color: white; padding: 20px; text-align: center; }
        .header h1 { color: #DEB156; margin: 0; }
        .content { padding: 20px; }
        .footer { background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 12px; }
        .amount { font-size: 24px; color: #132A54; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${index_js_1.env.COMPANY_NAME}</h1>
      </div>
      <div class="content">
        <p>Bonjour <strong>${clientNom}</strong>,</p>
        
        <p>Veuillez trouver ci-joint notre devis <strong>${devisNumero}</strong>.</p>
        
        <p>Montant total : <span class="amount">${montantTTC.toLocaleString('fr-FR')} FCFA</span></p>
        
        <p>Ce devis est valable jusqu'au <strong>${dateValidite.toLocaleDateString('fr-FR')}</strong>.</p>
        
        <p>N'hésitez pas à nous contacter pour toute question.</p>
        
        <p>Cordialement,<br>L'équipe ${index_js_1.env.COMPANY_NAME}</p>
      </div>
      <div class="footer">
        <p>${index_js_1.env.COMPANY_NAME} - ${index_js_1.env.COMPANY_ADDRESS}</p>
        <p>Tél: ${index_js_1.env.COMPANY_PHONE} | Email: ${index_js_1.env.COMPANY_EMAIL}</p>
      </div>
    </body>
    </html>
  `;
    return (0, exports.sendEmail)({
        to,
        subject: `Devis ${devisNumero} - ${index_js_1.env.COMPANY_NAME}`,
        html,
        attachments: pdfBuffer ? [{
                filename: `${devisNumero}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf',
            }] : undefined,
    });
};
exports.sendDevisEmail = sendDevisEmail;
const sendFactureEmail = async (to, factureNumero, clientNom, montantTTC, dateEcheance, pdfBuffer) => {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { background-color: #132A54; color: white; padding: 20px; text-align: center; }
        .header h1 { color: #DEB156; margin: 0; }
        .content { padding: 20px; }
        .footer { background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 12px; }
        .amount { font-size: 24px; color: #132A54; font-weight: bold; }
        .warning { color: #dc3545; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${index_js_1.env.COMPANY_NAME}</h1>
      </div>
      <div class="content">
        <p>Bonjour <strong>${clientNom}</strong>,</p>
        
        <p>Veuillez trouver ci-joint notre facture <strong>${factureNumero}</strong>.</p>
        
        <p>Montant à régler : <span class="amount">${montantTTC.toLocaleString('fr-FR')} FCFA</span></p>
        
        <p class="warning">Date d'échéance : <strong>${dateEcheance.toLocaleDateString('fr-FR')}</strong></p>
        
        <p>Nous vous remercions de votre confiance.</p>
        
        <p>Cordialement,<br>L'équipe ${index_js_1.env.COMPANY_NAME}</p>
      </div>
      <div class="footer">
        <p>${index_js_1.env.COMPANY_NAME} - ${index_js_1.env.COMPANY_ADDRESS}</p>
        <p>Tél: ${index_js_1.env.COMPANY_PHONE} | Email: ${index_js_1.env.COMPANY_EMAIL}</p>
      </div>
    </body>
    </html>
  `;
    return (0, exports.sendEmail)({
        to,
        subject: `Facture ${factureNumero} - ${index_js_1.env.COMPANY_NAME}`,
        html,
        attachments: pdfBuffer ? [{
                filename: `${factureNumero}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf',
            }] : undefined,
    });
};
exports.sendFactureEmail = sendFactureEmail;
const testSmtpConnection = async () => {
    try {
        await transporter.verify();
        return { success: true, message: 'Connexion SMTP réussie' };
    }
    catch (error) {
        return {
            success: false,
            message: `Erreur de connexion SMTP: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
        };
    }
};
exports.testSmtpConnection = testSmtpConnection;
//# sourceMappingURL=emailService.js.map