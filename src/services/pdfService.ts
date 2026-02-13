import PDFDocument from 'pdfkit';
import { env } from '../config/index.js';
import { formatCurrency, formatDate } from '../utils/calculations.js';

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

const COLORS = {
  primary: '#132A54',
  accent: '#DEB156',
  text: '#333333',
  lightGray: '#f4f4f4',
};

export const generateDevisPDF = async (data: DocumentPDFData): Promise<Buffer> => {
  return generateDocumentPDF(data, 'DEVIS');
};

export const generateFacturePDF = async (data: DocumentPDFData): Promise<Buffer> => {
  return generateDocumentPDF(data, 'FACTURE');
};

export const generateBonLivraisonPDF = async (data: DocumentPDFData): Promise<Buffer> => {
  return generateDocumentPDF(data, 'BON DE LIVRAISON');
};

const generateDocumentPDF = (data: DocumentPDFData, type: string): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // En-tête
      doc
        .fillColor(COLORS.primary)
        .fontSize(24)
        .font('Helvetica-Bold')
        .text(env.COMPANY_NAME, 50, 50);

      doc
        .fillColor(COLORS.text)
        .fontSize(10)
        .font('Helvetica')
        .text(env.COMPANY_ADDRESS, 50, 80)
        .text(`Tél: ${env.COMPANY_PHONE}`, 50, 95)
        .text(`Email: ${env.COMPANY_EMAIL}`, 50, 110);

      // Type de document et numéro
      doc
        .fillColor(COLORS.accent)
        .fontSize(28)
        .font('Helvetica-Bold')
        .text(type, 350, 50, { align: 'right' });

      doc
        .fillColor(COLORS.primary)
        .fontSize(12)
        .text(`N° ${data.numero}`, 350, 85, { align: 'right' })
        .text(`Date: ${formatDate(data.date)}`, 350, 102, { align: 'right' });

      if (data.dateValidite) {
        doc.text(`Validité: ${formatDate(data.dateValidite)}`, 350, 119, { align: 'right' });
      }
      if (data.dateEcheance) {
        doc.text(`Échéance: ${formatDate(data.dateEcheance)}`, 350, 119, { align: 'right' });
      }

      // Informations client
      doc
        .fillColor(COLORS.primary)
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('FACTURER À:', 50, 160);

      doc
        .fillColor(COLORS.text)
        .fontSize(11)
        .font('Helvetica')
        .text(data.client.raisonSociale, 50, 180);

      if (data.client.adresse) {
        doc.text(data.client.adresse, 50, 195);
      }
      if (data.client.telephone) {
        doc.text(`Tél: ${data.client.telephone}`, 50, 210);
      }
      if (data.client.email) {
        doc.text(`Email: ${data.client.email}`, 50, 225);
      }

      // Tableau des lignes
      const tableTop = 270;
      const tableHeaders = ['Désignation', 'Qté', 'P.U. HT', 'TVA', 'Total HT'];
      const columnWidths = [200, 50, 80, 60, 90];
      let xPos = 50;

      // En-tête du tableau
      doc
        .fillColor(COLORS.primary)
        .rect(50, tableTop, 500, 25)
        .fill();

      doc
        .fillColor('white')
        .fontSize(10)
        .font('Helvetica-Bold');

      tableHeaders.forEach((header, i) => {
        doc.text(header, xPos + 5, tableTop + 8, { width: columnWidths[i] - 10 });
        xPos += columnWidths[i];
      });

      // Lignes du tableau
      let yPos = tableTop + 30;
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.text);

      data.lignes.forEach((ligne, index) => {
        if (yPos > 700) {
          doc.addPage();
          yPos = 50;
        }

        // Alternance de couleur de fond
        if (index % 2 === 0) {
          doc.fillColor(COLORS.lightGray).rect(50, yPos - 5, 500, 20).fill();
        }

        xPos = 50;
        doc.fillColor(COLORS.text);
        doc.text(ligne.designation, xPos + 5, yPos, { width: columnWidths[0] - 10 });
        xPos += columnWidths[0];
        doc.text(String(ligne.quantite), xPos + 5, yPos, { width: columnWidths[1] - 10 });
        xPos += columnWidths[1];
        doc.text(formatCurrency(ligne.prixUnitaireHT), xPos + 5, yPos, { width: columnWidths[2] - 10 });
        xPos += columnWidths[2];
        doc.text(`${ligne.tauxTVA}%`, xPos + 5, yPos, { width: columnWidths[3] - 10 });
        xPos += columnWidths[3];
        doc.text(formatCurrency(ligne.montantHT), xPos + 5, yPos, { width: columnWidths[4] - 10, align: 'right' });

        yPos += 20;
      });

      // Totaux
      yPos += 20;
      const totalsX = 380;

      doc.font('Helvetica').fontSize(11);
      doc.text('Total HT:', totalsX, yPos);
      doc.text(formatCurrency(data.totalHT), totalsX + 80, yPos, { align: 'right', width: 70 });

      yPos += 18;
      doc.text('Total TVA:', totalsX, yPos);
      doc.text(formatCurrency(data.totalTVA), totalsX + 80, yPos, { align: 'right', width: 70 });

      yPos += 20;
      doc
        .fillColor(COLORS.primary)
        .rect(totalsX - 10, yPos - 5, 170, 25)
        .fill();

      doc
        .fillColor('white')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('TOTAL TTC:', totalsX, yPos);
      doc.text(formatCurrency(data.totalTTC), totalsX + 80, yPos, { align: 'right', width: 70 });

      // Notes
      if (data.notes) {
        yPos += 50;
        doc
          .fillColor(COLORS.primary)
          .font('Helvetica-Bold')
          .fontSize(10)
          .text('Notes:', 50, yPos);
        doc
          .fillColor(COLORS.text)
          .font('Helvetica')
          .fontSize(9)
          .text(data.notes, 50, yPos + 15, { width: 500 });
      }

      // Mentions légales
      if (data.mentionsLegales) {
        doc
          .fillColor(COLORS.text)
          .font('Helvetica')
          .fontSize(8)
          .text(data.mentionsLegales, 50, 750, { width: 500 });
      }

      // Pied de page
      doc
        .fillColor(COLORS.accent)
        .fontSize(8)
        .text(
          `${env.COMPANY_NAME} - Document généré le ${formatDate(new Date())}`,
          50,
          800,
          { align: 'center', width: 500 }
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
