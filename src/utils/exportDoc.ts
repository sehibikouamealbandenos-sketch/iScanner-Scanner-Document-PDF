import { jsPDF } from 'jspdf';
import { ExportFormat, ScannedDocument } from '../types';

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'document-iscanner'
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportDocument(
  doc: ScannedDocument,
  format: ExportFormat,
  compressed: boolean
): Promise<string> {
  const baseName = slugify(doc.title);

  if (format === 'TXT') {
    const blob = new Blob([doc.ocrText || doc.title], {
      type: 'text/plain;charset=utf-8',
    });
    const filename = `${baseName}.txt`;
    triggerDownload(blob, filename);
    return filename;
  }

  if (format === 'DOCX') {
    const escaped = (doc.ocrText || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const htmlDoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${doc.title}</title></head><body style="font-family: Arial, sans-serif; line-height:1.6; padding: 32px;"><h1>${doc.title}</h1><p>${escaped}</p></body></html>`;
    const blob = new Blob([htmlDoc], {
      type: 'application/msword;charset=utf-8',
    });
    const filename = `${baseName}.doc`;
    triggerDownload(blob, filename);
    return filename;
  }

  if (format === 'JPG') {
    const canvas = document.createElement('canvas');
    canvas.width = compressed ? 840 : 1240;
    canvas.height = compressed ? 1188 : 1754;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const firstPage = doc.pages[0];
      if (firstPage?.imageDataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = firstPage.imageDataUrl!;
        });
      } else {
        ctx.fillStyle = '#181C1C';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText(doc.title, 72, 110);
        ctx.font = '24px sans-serif';
        const lines = (doc.ocrText || '').split('\n');
        let y = 180;
        for (const line of lines) {
          ctx.fillText(line.slice(0, 68), 72, y);
          y += 38;
        }
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', compressed ? 0.65 : 0.92)
      );
      if (blob) {
        const filename = `${baseName}.jpg`;
        triggerDownload(blob, filename);
        return filename;
      }
    }
  }

  // Default: PDF via jsPDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: compressed,
  });

  doc.pages.forEach((page, idx) => {
    if (idx > 0) pdf.addPage();
    if (page.imageDataUrl && page.imageDataUrl.startsWith('data:image/')) {
      try {
        pdf.addImage(page.imageDataUrl, 'JPEG', 10, 10, 190, 260, undefined, compressed ? 'FAST' : 'MEDIUM');
      } catch {
        pdf.setFontSize(16);
        pdf.text(doc.title, 20, 25);
      }
    } else if (page.structuredContent) {
      pdf.setFontSize(18);
      pdf.text(page.structuredContent.heading, 20, 26);
      pdf.setFontSize(10);
      pdf.setTextColor(90, 90, 90);
      pdf.text(`${page.structuredContent.ref} • ${page.structuredContent.badge}`, 20, 34);
      pdf.setTextColor(20, 20, 20);
      let y = 48;
      for (const art of page.structuredContent.articles) {
        pdf.setFontSize(12);
        pdf.text(art.title, 20, y);
        y += 7;
        pdf.setFontSize(10);
        const wrapped = pdf.splitTextToSize(art.body, 170);
        pdf.text(wrapped, 20, y);
        y += wrapped.length * 5.5 + 8;
      }
      pdf.setFontSize(10);
      pdf.text(page.structuredContent.footerDate, 20, 265);
      pdf.text(page.structuredContent.footerStatus, 145, 265);
    } else {
      pdf.setFontSize(16);
      pdf.text(doc.title, 20, 25);
      pdf.setFontSize(11);
      const wrapped = pdf.splitTextToSize(doc.ocrText || '', 170);
      pdf.text(wrapped, 20, 40);
    }
  });

  if (doc.isSigned) {
    pdf.setPage(1);
    pdf.setFontSize(10);
    pdf.setTextColor(0, 92, 85);
    pdf.text('Document signé numériquement via iScanner', 20, 282);
  }

  const filename = `${baseName}.pdf`;
  pdf.save(filename);
  return filename;
}
