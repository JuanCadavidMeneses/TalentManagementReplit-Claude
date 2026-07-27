import { OfferTemplate, TokenValue } from '../types/offerLetter';
import { replaceTokens, processConditionalBlocks, stripTokenHighlighting } from './tokenEngine';
import html2pdf from 'html2pdf.js';
import DOMPurify from 'dompurify';
import { getDesignTokensCSS } from './printStyles';

export function buildHTMLDocument(template: OfferTemplate, tokenValues: TokenValue = {}): string {
  const mergedValues: TokenValue = {};
  
  template.tokens.forEach(token => {
    mergedValues[token.key] = tokenValues[token.key] ?? token.sample ?? '';
  });

  let headerHtml = replaceTokens(stripTokenHighlighting(template.theme?.headerHtml || ''), mergedValues, template.tokens, template.meta.locale);
  let bodyHtml = replaceTokens(stripTokenHighlighting(template.html), mergedValues, template.tokens, template.meta.locale);
  let footerHtml = replaceTokens(stripTokenHighlighting(template.theme?.footerHtml || ''), mergedValues, template.tokens, template.meta.locale);

  bodyHtml = processConditionalBlocks(bodyHtml, mergedValues);
  headerHtml = processConditionalBlocks(headerHtml, mergedValues);
  footerHtml = processConditionalBlocks(footerHtml, mergedValues);

  const sanitizedBody = DOMPurify.sanitize(bodyHtml);
  const sanitizedHeader = DOMPurify.sanitize(headerHtml);
  const sanitizedFooter = DOMPurify.sanitize(footerHtml);

  const paperSize = template.meta.paper === 'A4' ? 'A4' : 'Letter';
  const cssVariables = getDesignTokensCSS();
  const themeFontFamily = template.theme?.fontFamily?.trim();
  const fontFamily = themeFontFamily || 'var(--font-family)';

  const fullHTML = `<!DOCTYPE html>
<html lang="${template.meta.locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${template.meta.name}</title>
  <style>
    ${cssVariables}
    
    @page {
      size: ${paperSize};
      margin: var(--spacing-8);
    }
    
    body {
      font-family: ${fontFamily};
      font-size: var(--font-size-5);
      font-weight: var(--font-weight-regular);
      line-height: var(--line-height-default);
      color: var(--text-primary-main);
      margin: 0;
      padding: 0;
    }
    
    .header {
      margin-bottom: var(--spacing-4);
      padding-bottom: var(--spacing-2);
      border-bottom: var(--stroke-1) solid var(--border-neutral-soft);
    }
    
    .footer {
      margin-top: var(--spacing-10);
      padding-top: var(--spacing-2);
      border-top: var(--stroke-1) solid var(--border-neutral-soft);
      font-size: var(--font-size-4);
      color: var(--text-neutral-main);
    }
    
    .body-content {
      margin: var(--spacing-4) 0;
    }
    
    .page-break {
      page-break-before: always;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin: var(--spacing-4) 0;
    }
    
    table td, table th {
      padding: var(--spacing-2);
      border: var(--stroke-1) solid var(--border-neutral-soft);
    }
    
    table th {
      background-color: var(--background-neutral-subtle);
      font-weight: var(--font-weight-semi-bold);
    }
    
    @media print {
      .header {
        position: running(header);
      }
      
      .footer {
        position: running(footer);
      }
    }
  </style>
</head>
<body>
  <div class="header">
    ${sanitizedHeader}
  </div>
  
  <div class="body-content">
    ${sanitizedBody}
  </div>
  
  <div class="footer">
    ${sanitizedFooter}
  </div>
</body>
</html>`;

  return fullHTML;
}

export function exportToHTML(template: OfferTemplate, tokenValues: TokenValue = {}): void {
  const html = buildHTMLDocument(template, tokenValues);
  
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${template.meta.name.replace(/\s+/g, '_')}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPDF(template: OfferTemplate, tokenValues: TokenValue = {}): void {
  const html = buildHTMLDocument(template, tokenValues);
  
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const bodyContent = doc.body;

  const footerElement = bodyContent.querySelector('.footer');
  const footerHTML = footerElement?.innerHTML || '';
  
  // Remove footer from body content to avoid duplication (we'll add it manually to each page)
  if (footerElement) {
    footerElement.remove();
  }
  
  const options = {
    margin: [15, 15, 25, 15] as [number, number, number, number],
    filename: `${template.meta.name.replace(/\s+/g, '_')}.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true,
      logging: false,
      letterRendering: true
    },
    jsPDF: { 
      unit: 'mm', 
      format: template.meta.paper === 'A4' ? 'a4' : 'letter',
      orientation: 'portrait' as const
    },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  };

  html2pdf()
    .set(options)
    .from(bodyContent)
    .toPdf()
    .get('pdf')
    .then((pdf: any) => {
      const totalPages = pdf.internal.getNumberOfPages();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();
      
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(9);
        pdf.setTextColor(128, 128, 128);
        
        const footerText = footerElement?.textContent?.trim() || '';
        const textWidth = pdf.getTextWidth(footerText);
        const xPos = (pageWidth - textWidth) / 2;
        
        pdf.text(footerText, xPos, pageHeight - 10);
      }
      
      return pdf;
    })
    .then((pdf: any) => {
      pdf.save(`${template.meta.name.replace(/\s+/g, '_')}.pdf`);
    })
    .catch((error: Error) => {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    });
}
