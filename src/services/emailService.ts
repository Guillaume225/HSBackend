import nodemailer from 'nodemailer';
import { env } from '../config/index.js';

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

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  try {
    if (!env.SMTP_USER || !env.SMTP_PASS) {
      console.warn('Configuration SMTP incomplète, email non envoyé');
      return false;
    }

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      attachments: options.attachments,
    });

    return true;
  } catch (error) {
    console.error('Erreur envoi email:', error);
    return false;
  }
};

export const sendDevisEmail = async (
  to: string,
  devisNumero: string,
  clientNom: string,
  montantTTC: number,
  dateValidite: Date,
  pdfBuffer?: Buffer
): Promise<boolean> => {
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
        <h1>${env.COMPANY_NAME}</h1>
      </div>
      <div class="content">
        <p>Bonjour <strong>${clientNom}</strong>,</p>
        
        <p>Veuillez trouver ci-joint notre devis <strong>${devisNumero}</strong>.</p>
        
        <p>Montant total : <span class="amount">${montantTTC.toLocaleString('fr-FR')} FCFA</span></p>
        
        <p>Ce devis est valable jusqu'au <strong>${dateValidite.toLocaleDateString('fr-FR')}</strong>.</p>
        
        <p>N'hésitez pas à nous contacter pour toute question.</p>
        
        <p>Cordialement,<br>L'équipe ${env.COMPANY_NAME}</p>
      </div>
      <div class="footer">
        <p>${env.COMPANY_NAME} - ${env.COMPANY_ADDRESS}</p>
        <p>Tél: ${env.COMPANY_PHONE} | Email: ${env.COMPANY_EMAIL}</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to,
    subject: `Devis ${devisNumero} - ${env.COMPANY_NAME}`,
    html,
    attachments: pdfBuffer ? [{
      filename: `${devisNumero}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf',
    }] : undefined,
  });
};

export const sendFactureEmail = async (
  to: string,
  factureNumero: string,
  clientNom: string,
  montantTTC: number,
  dateEcheance: Date,
  pdfBuffer?: Buffer
): Promise<boolean> => {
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
        <h1>${env.COMPANY_NAME}</h1>
      </div>
      <div class="content">
        <p>Bonjour <strong>${clientNom}</strong>,</p>
        
        <p>Veuillez trouver ci-joint notre facture <strong>${factureNumero}</strong>.</p>
        
        <p>Montant à régler : <span class="amount">${montantTTC.toLocaleString('fr-FR')} FCFA</span></p>
        
        <p class="warning">Date d'échéance : <strong>${dateEcheance.toLocaleDateString('fr-FR')}</strong></p>
        
        <p>Nous vous remercions de votre confiance.</p>
        
        <p>Cordialement,<br>L'équipe ${env.COMPANY_NAME}</p>
      </div>
      <div class="footer">
        <p>${env.COMPANY_NAME} - ${env.COMPANY_ADDRESS}</p>
        <p>Tél: ${env.COMPANY_PHONE} | Email: ${env.COMPANY_EMAIL}</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to,
    subject: `Facture ${factureNumero} - ${env.COMPANY_NAME}`,
    html,
    attachments: pdfBuffer ? [{
      filename: `${factureNumero}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf',
    }] : undefined,
  });
};

export const testSmtpConnection = async (): Promise<{ success: boolean; message: string }> => {
  try {
    await transporter.verify();
    return { success: true, message: 'Connexion SMTP réussie' };
  } catch (error) {
    return { 
      success: false, 
      message: `Erreur de connexion SMTP: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    };
  }
};
