"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateBonLivraisonPDF = exports.generateFacturePDF = exports.generateDevisPDF = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
const index_js_1 = require("../config/index.js");
const calculations_js_1 = require("../utils/calculations.js");
const COLORS = {
    primary: '#132A54',
    accent: '#DEB156',
    text: '#333333',
    lightGray: '#f4f4f4',
};
const generateDevisPDF = async (data) => {
    return generateDocumentPDF(data, 'DEVIS');
};
exports.generateDevisPDF = generateDevisPDF;
const generateFacturePDF = async (data) => {
    return generateDocumentPDF(data, 'FACTURE');
};
exports.generateFacturePDF = generateFacturePDF;
const generateBonLivraisonPDF = async (data) => {
    return generateDocumentPDF(data, 'BON DE LIVRAISON');
};
exports.generateBonLivraisonPDF = generateBonLivraisonPDF;
const generateDocumentPDF = (data, type) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
            const buffers = [];
            doc.on('data', (chunk) => buffers.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(buffers)));
            doc.on('error', reject);
            // En-tête
            doc
                .fillColor(COLORS.primary)
                .fontSize(24)
                .font('Helvetica-Bold')
                .text(index_js_1.env.COMPANY_NAME, 50, 50);
            doc
                .fillColor(COLORS.text)
                .fontSize(10)
                .font('Helvetica')
                .text(index_js_1.env.COMPANY_ADDRESS, 50, 80)
                .text(`Tél: ${index_js_1.env.COMPANY_PHONE}`, 50, 95)
                .text(`Email: ${index_js_1.env.COMPANY_EMAIL}`, 50, 110);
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
                .text(`Date: ${(0, calculations_js_1.formatDate)(data.date)}`, 350, 102, { align: 'right' });
            if (data.dateValidite) {
                doc.text(`Validité: ${(0, calculations_js_1.formatDate)(data.dateValidite)}`, 350, 119, { align: 'right' });
            }
            if (data.dateEcheance) {
                doc.text(`Échéance: ${(0, calculations_js_1.formatDate)(data.dateEcheance)}`, 350, 119, { align: 'right' });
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
                doc.text((0, calculations_js_1.formatCurrency)(ligne.prixUnitaireHT), xPos + 5, yPos, { width: columnWidths[2] - 10 });
                xPos += columnWidths[2];
                doc.text(`${ligne.tauxTVA}%`, xPos + 5, yPos, { width: columnWidths[3] - 10 });
                xPos += columnWidths[3];
                doc.text((0, calculations_js_1.formatCurrency)(ligne.montantHT), xPos + 5, yPos, { width: columnWidths[4] - 10, align: 'right' });
                yPos += 20;
            });
            // Totaux
            yPos += 20;
            const totalsX = 380;
            doc.font('Helvetica').fontSize(11);
            doc.text('Total HT:', totalsX, yPos);
            doc.text((0, calculations_js_1.formatCurrency)(data.totalHT), totalsX + 80, yPos, { align: 'right', width: 70 });
            yPos += 18;
            doc.text('Total TVA:', totalsX, yPos);
            doc.text((0, calculations_js_1.formatCurrency)(data.totalTVA), totalsX + 80, yPos, { align: 'right', width: 70 });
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
            doc.text((0, calculations_js_1.formatCurrency)(data.totalTTC), totalsX + 80, yPos, { align: 'right', width: 70 });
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
                .text(`${index_js_1.env.COMPANY_NAME} - Document généré le ${(0, calculations_js_1.formatDate)(new Date())}`, 50, 800, { align: 'center', width: 500 });
            doc.end();
        }
        catch (error) {
            reject(error);
        }
    });
};
//# sourceMappingURL=pdfService.js.map