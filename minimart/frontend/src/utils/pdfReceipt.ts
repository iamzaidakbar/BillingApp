import jsPDF from 'jspdf';
import { SaleResponse } from '../types/pos';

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
 * Format date and time
 */
function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Generate PDF receipt from sale data
 * Returns blob URL that can be downloaded or shared
 */
export async function generatePDFReceipt(sale: SaleResponse): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200], // Thermal receipt size (adjust as needed)
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 5;
      let yPos = margin;

      // Helper function to add text with word wrap
      const addText = (text: string, fontSize: number, isBold: boolean = false, align: 'left' | 'center' | 'right' = 'left') => {
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        
        const maxWidth = pageWidth - (margin * 2);
        const lines = doc.splitTextToSize(text, maxWidth);
        
        lines.forEach((line: string) => {
          if (yPos > doc.internal.pageSize.getHeight() - 10) {
            doc.addPage();
            yPos = margin;
          }
          
          let xPos = margin;
          if (align === 'center') {
            xPos = pageWidth / 2;
          } else if (align === 'right') {
            xPos = pageWidth - margin;
          }
          
          doc.text(line, xPos, yPos, { align });
          yPos += fontSize * 0.5;
        });
      };

      // Store Header
      addText('MiniMart', 12, true, 'center');
      yPos += 2;
      addText('Thank you for shopping!', 8, false, 'center');
      yPos += 4;

      // Invoice Info
      addText(`Invoice #: ${sale.invoiceNumber}`, 9, true);
      yPos += 3;
      addText(`Date: ${formatDateTime(sale.createdAt)}`, 8);
      yPos += 3;
      
      if (sale.customerName) {
        addText(`Customer: ${sale.customerName}`, 8);
        yPos += 3;
      }
      
      yPos += 2;
      addText('━━━━━━━━━━━━━━━━━━━━━━━━', 8, false, 'center');
      yPos += 3;

      // Items
      addText('Items:', 9, true);
      yPos += 3;
      
      sale.items.forEach((item) => {
        const itemLine = `${item.name} x${item.qty}`;
        const priceLine = formatPrice(item.lineTotal);
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(itemLine, margin, yPos);
        doc.text(priceLine, pageWidth - margin, yPos, { align: 'right' });
        yPos += 3;
      });

      yPos += 2;
      addText('━━━━━━━━━━━━━━━━━━━━━━━━', 8, false, 'center');
      yPos += 3;

      // Totals
      addText(`Subtotal: ${formatPrice(sale.subtotal)}`, 8);
      yPos += 3;
      addText(`Tax: ${formatPrice(sale.taxTotal)}`, 8);
      yPos += 3;
      
      if (sale.discount > 0) {
        addText(`Discount: -${formatPrice(sale.discount)}`, 8);
        yPos += 3;
      }
      
      yPos += 2;
      addText(`TOTAL: ${formatPrice(sale.total)}`, 10, true);
      yPos += 4;

      // Payment Details
      addText('Payment Details:', 9, true);
      yPos += 3;
      
      if (sale.payments && sale.payments.length > 1) {
        sale.payments.forEach((payment) => {
          let paymentText = payment.method;
          if (payment.reference) {
            paymentText += ` (${payment.reference})`;
          }
          paymentText += `: ${formatPrice(payment.amount)}`;
          addText(paymentText, 8);
          yPos += 3;
        });
      } else {
        addText(`Paid by: ${sale.paymentMethod}`, 8);
        yPos += 3;
      }
      
      if (sale.change && sale.change > 0) {
        addText(`Change: ${formatPrice(sale.change)}`, 8);
        yPos += 3;
      }

      yPos += 3;
      addText('━━━━━━━━━━━━━━━━━━━━━━━━', 8, false, 'center');
      yPos += 3;
      addText('Thank you for your purchase!', 8, false, 'center');
      yPos += 3;
      addText('Visit again soon!', 8, false, 'center');

      // Generate blob URL
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      
      resolve(blobUrl);
    } catch (error) {
      console.error('Error generating PDF:', error);
      reject(error);
    }
  });
}

/**
 * Download PDF receipt
 */
export async function downloadPDFReceipt(sale: SaleResponse, filename?: string): Promise<void> {
  try {
    const blobUrl = await generatePDFReceipt(sale);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename || `receipt-${sale.invoiceNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up blob URL after a delay
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 100);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
}

/**
 * Convert PDF blob to base64 data URL
 * This can be used for sharing or uploading
 */
export async function getPDFAsDataURL(sale: SaleResponse): Promise<string> {
  try {
    const blobUrl = await generatePDFReceipt(sale);
    
    return new Promise((resolve, reject) => {
      fetch(blobUrl)
        .then((response) => response.blob())
        .then((blob) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            URL.revokeObjectURL(blobUrl);
            resolve(reader.result as string);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
        .catch(reject);
    });
  } catch (error) {
    console.error('Error converting PDF to data URL:', error);
    throw error;
  }
}

