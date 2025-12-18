import jsPDF from 'jspdf';
import { InvoiceData } from '../types/hotel';

/**
 * Format price in Indian Rupee format
 */
function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Format date
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Generate PDF invoice for hotel booking
 */
export async function generateHotelInvoicePDF(invoiceData: InvoiceData): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 15;
      let yPos = margin;

      // Helper function to add text
      const addText = (
        text: string,
        fontSize: number,
        isBold: boolean = false,
        align: 'left' | 'center' | 'right' = 'left',
        x?: number
      ) => {
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        const xPos = x !== undefined ? x : align === 'center' ? pageWidth / 2 : align === 'right' ? pageWidth - margin : margin;
        doc.text(text, xPos, yPos, { align });
        yPos += fontSize * 0.5;
      };

      // Header
      addText('Rumz Residency', 20, true, 'center');
      yPos += 2;
      addText('Guest Invoice', 14, false, 'center');
      yPos += 1;
      addText('Includes MiniMart Purchases from Desi Zaika', 10, false, 'center');
      yPos += 8;

      // Hotel Info
      addText(invoiceData.hotelInfo.name, 10, true);
      addText(invoiceData.hotelInfo.address, 9);
      addText(`Phone: ${invoiceData.hotelInfo.phone}`, 9);
      yPos += 5;

      // Customer Info
      addText('Guest Information', 12, true);
      yPos += 1;
      addText(`Name: ${invoiceData.customer.fullName}`, 9);
      addText(`Phone: ${invoiceData.customer.phone}`, 9);
      addText(`Aadhaar: ${invoiceData.customer.adhaarNumber}`, 9);
      if (invoiceData.customer.address) {
        addText(`Address: ${invoiceData.customer.address}`, 9);
      }
      yPos += 5;

      // Booking Details
      addText('Booking Details', 12, true);
      yPos += 1;
      addText(`Room: ${invoiceData.room.roomNumber} (${invoiceData.room.type})`, 9);
      addText(`Check-in: ${formatDate(invoiceData.booking.checkInDate)}`, 9);
      if (invoiceData.booking.checkOutDate) {
        addText(`Check-out: ${formatDate(invoiceData.booking.checkOutDate)}`, 9);
      }
      addText(`Nights: ${invoiceData.booking.numberOfNights}`, 9);
      addText(`Guests: ${invoiceData.booking.numberOfGuests}`, 9);
      if (invoiceData.booking.reasonForVisit) {
        addText(`Purpose: ${invoiceData.booking.reasonForVisit}`, 9);
      }
      yPos += 5;

      // Room Stay Charges
      addText('Room Stay Charges (Rumz Residency)', 12, true);
      yPos += 2;
      
      // Table header
      const colWidths = [40, 25, 35, 30];
      const tableStartX = margin;
      
      addText('Date', 9, true, 'left', tableStartX);
      addText('Nights', 9, true, 'left', tableStartX + colWidths[0]);
      addText('Price/Night', 9, true, 'left', tableStartX + colWidths[0] + colWidths[1]);
      addText('Total', 9, true, 'right', tableStartX + colWidths[0] + colWidths[1] + colWidths[2]);
      yPos += 1;
      
      // Draw line
      doc.setLineWidth(0.5);
      doc.line(tableStartX, yPos, pageWidth - margin, yPos);
      yPos += 3;

      // Room charges rows
      invoiceData.roomCharges.forEach((charge) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = margin;
        }
        addText(formatDate(charge.date), 9, false, 'left', tableStartX);
        addText(charge.nights.toString(), 9, false, 'left', tableStartX + colWidths[0]);
        addText(formatPrice(charge.pricePerNight), 9, false, 'left', tableStartX + colWidths[0] + colWidths[1]);
        addText(formatPrice(charge.total), 9, false, 'right', tableStartX + colWidths[0] + colWidths[1] + colWidths[2]);
        yPos += 4;
      });

      yPos += 3;

      // MiniMart Charges
      if (invoiceData.miniMartCharges.length > 0) {
        addText('MiniMart Charges (Desi Zaika)', 12, true);
        yPos += 2;

        invoiceData.miniMartCharges.forEach((charge) => {
          if (yPos > 250) {
            doc.addPage();
            yPos = margin;
          }

          addText(`${formatDate(charge.date)} - ${charge.customerName}`, 10, true);
          yPos += 1;

          // Items table
          const itemColWidths = [60, 20, 30, 30];
          addText('Item', 8, true, 'left', tableStartX);
          addText('Qty', 8, true, 'left', tableStartX + itemColWidths[0]);
          addText('Price', 8, true, 'left', tableStartX + itemColWidths[0] + itemColWidths[1]);
          addText('Total', 8, true, 'right', tableStartX + itemColWidths[0] + itemColWidths[1] + itemColWidths[2]);
          yPos += 1;
          
          doc.setLineWidth(0.3);
          doc.line(tableStartX, yPos, pageWidth - margin, yPos);
          yPos += 2;

          charge.items.forEach((item) => {
            if (yPos > 250) {
              doc.addPage();
              yPos = margin;
            }
            addText(item.name, 8, false, 'left', tableStartX);
            addText(item.qty.toString(), 8, false, 'left', tableStartX + itemColWidths[0]);
            addText(formatPrice(item.price), 8, false, 'left', tableStartX + itemColWidths[0] + itemColWidths[1]);
            addText(formatPrice(item.total), 8, false, 'right', tableStartX + itemColWidths[0] + itemColWidths[1] + itemColWidths[2]);
            yPos += 3;
          });

          yPos += 1;
          addText(`Subtotal: ${formatPrice(charge.total)}`, 9, true, 'right', pageWidth - margin);
          yPos += 4;
        });
      }

      yPos += 3;

      // Totals
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;

      // Show discount if applicable
      if (invoiceData.totals.discount && invoiceData.totals.discount > 0) {
        addText('Original Room Charges:', 9, true, 'right', pageWidth - margin - 60);
        addText(formatPrice(invoiceData.totals.roomTotal + invoiceData.totals.discount), 9, false, 'right', pageWidth - margin);
        yPos += 4;
        addText('Discount:', 9, true, 'right', pageWidth - margin - 60);
        addText(`-${formatPrice(invoiceData.totals.discount)}`, 9, false, 'right', pageWidth - margin);
        yPos += 4;
      }

      addText('Room Total:', 10, true, 'right', pageWidth - margin - 60);
      addText(formatPrice(invoiceData.totals.roomTotal), 10, false, 'right', pageWidth - margin);
      yPos += 4;

      if (invoiceData.totals.miniMartTotal > 0) {
        addText('Desi Zaika Total:', 10, true, 'right', pageWidth - margin - 60);
        addText(formatPrice(invoiceData.totals.miniMartTotal), 10, false, 'right', pageWidth - margin);
        yPos += 4;
      }

      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;

      addText('Grand Total:', 14, true, 'right', pageWidth - margin - 60);
      addText(formatPrice(invoiceData.totals.grandTotal), 14, true, 'right', pageWidth - margin);
      yPos += 8;

      // Ledger Summary
      if (invoiceData.ledger && invoiceData.ledger.entries.length > 0) {
        doc.setLineWidth(0.5);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 5;

        addText('Payment Summary', 11, true);
        yPos += 3;

        addText('Total Charges:', 9, true, 'right', pageWidth - margin - 60);
        addText(formatPrice(invoiceData.ledger.totalCharges), 9, false, 'right', pageWidth - margin);
        yPos += 4;

        addText('Total Payments:', 9, true, 'right', pageWidth - margin - 60);
        addText(formatPrice(invoiceData.ledger.totalPayments), 9, false, 'right', pageWidth - margin);
        yPos += 4;

        doc.setLineWidth(0.5);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 5;

        addText('Balance Due:', 10, true, 'right', pageWidth - margin - 60);
        addText(formatPrice(invoiceData.ledger.balanceDue), 10, true, 'right', pageWidth - margin);
        yPos += 6;
      }

      // Footer
      addText('Thank you for choosing Rumz Residency', 10, false, 'center');
      yPos += 1;
      addText('Generated by Rumz Residency PMS', 9, false, 'center');

      // Generate blob URL
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      resolve(url);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Download hotel invoice PDF
 */
export async function downloadHotelInvoicePDF(invoiceData: InvoiceData, filename: string): Promise<void> {
  const url = await generateHotelInvoicePDF(invoiceData);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Get hotel invoice PDF as data URL
 */
export async function getHotelInvoicePDFAsDataURL(invoiceData: InvoiceData): Promise<string> {
  return new Promise((resolve, reject) => {
    generateHotelInvoicePDF(invoiceData)
      .then((url) => {
        fetch(url)
          .then((res) => res.blob())
          .then((blob) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          })
          .catch(reject);
      })
      .catch(reject);
  });
}

