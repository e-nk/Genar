import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PDFOptions {
  /** The filename for the downloaded PDF (without .pdf extension) */
  filename: string;
  /** Page orientation: 'portrait' or 'landscape' */
  orientation?: 'portrait' | 'landscape';
  /** Page format: 'a4', 'letter', etc. */
  format?: 'a4' | 'letter' | 'legal';
  /** Quality of the image (0-1, higher = better quality but larger file) */
  quality?: number;
  /** Scale factor for rendering (higher = better quality) */
  scale?: number;
  /** Margins in mm [top, right, bottom, left] */
  margins?: [number, number, number, number];
  /** Callback when PDF generation starts */
  onStart?: () => void;
  /** Callback when PDF generation completes */
  onComplete?: () => void;
  /** Callback when PDF generation fails */
  onError?: (error: Error) => void;
}

const defaultOptions: Required<Omit<PDFOptions, 'filename' | 'onStart' | 'onComplete' | 'onError'>> = {
  orientation: 'portrait',
  format: 'a4',
  quality: 0.95,
  scale: 2,
  margins: [10, 10, 10, 10],
};

/**
 * Get page dimensions in mm based on format
 */
function getPageDimensions(format: string, orientation: string): { width: number; height: number } {
  const dimensions: Record<string, { width: number; height: number }> = {
    a4: { width: 210, height: 297 },
    letter: { width: 215.9, height: 279.4 },
    legal: { width: 215.9, height: 355.6 },
  };

  const dim = dimensions[format] || dimensions.a4;

  if (orientation === 'landscape') {
    return { width: dim.height, height: dim.width };
  }

  return dim;
}

/**
 * Downloads an HTML element as a PDF file
 * @param elementId - The ID of the HTML element to convert to PDF
 * @param options - PDF generation options
 */
export async function downloadAsPDF(
  elementId: string,
  options: PDFOptions
): Promise<void> {
  const opts = { ...defaultOptions, ...options };
  const { filename, orientation, format, quality, scale, margins, onStart, onComplete, onError } = opts;

  try {
    onStart?.();

    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    // Store original styles
    const originalStyles = {
      position: element.style.position,
      left: element.style.left,
      top: element.style.top,
      width: element.style.width,
      maxWidth: element.style.maxWidth,
      margin: element.style.margin,
      padding: element.style.padding,
      boxShadow: element.style.boxShadow,
      border: element.style.border,
    };

    // Temporarily adjust element for capture
    element.style.position = 'relative';
    element.style.left = '0';
    element.style.top = '0';
    element.style.boxShadow = 'none';
    element.style.border = 'none';

    // Get page dimensions
    const pageDim = getPageDimensions(format, orientation);
    const contentWidth = pageDim.width - margins[1] - margins[3];
    const contentHeight = pageDim.height - margins[0] - margins[2];

    // Capture the element as canvas
    const canvas = await html2canvas(element, {
      scale: scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    // Restore original styles
    Object.assign(element.style, originalStyles);

    // Calculate dimensions to fit content on page
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Create PDF
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: format,
    });

    // If content is taller than one page, we need multiple pages
    let heightLeft = imgHeight;
    let position = margins[0];
    let pageNumber = 1;

    // Add first page
    const imgData = canvas.toDataURL('image/jpeg', quality);

    if (imgHeight <= contentHeight) {
      // Content fits on one page
      pdf.addImage(imgData, 'JPEG', margins[3], margins[0], imgWidth, imgHeight);
    } else {
      // Content needs multiple pages
      while (heightLeft > 0) {
        if (pageNumber > 1) {
          pdf.addPage();
        }

        // Calculate the portion of the image to show on this page
        const sourceY = (pageNumber - 1) * (contentHeight / imgHeight) * canvas.height;
        const sourceHeight = Math.min(
          (contentHeight / imgHeight) * canvas.height,
          canvas.height - sourceY
        );

        // Create a temporary canvas for this page's portion
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sourceHeight;

        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            canvas,
            0, sourceY,
            canvas.width, sourceHeight,
            0, 0,
            canvas.width, sourceHeight
          );
        }

        const pageImgData = pageCanvas.toDataURL('image/jpeg', quality);
        const pageImgHeight = (sourceHeight * imgWidth) / canvas.width;

        pdf.addImage(pageImgData, 'JPEG', margins[3], margins[0], imgWidth, pageImgHeight);

        heightLeft -= contentHeight;
        pageNumber++;
      }
    }

    // Download the PDF
    pdf.save(`${filename}.pdf`);

    onComplete?.();
  } catch (error) {
    const err = error instanceof Error ? error : new Error('Failed to generate PDF');
    onError?.(err);
    throw err;
  }
}

/**
 * Generates a PDF blob from an HTML element (useful for email attachments)
 * @param elementId - The ID of the HTML element to convert to PDF
 * @param options - PDF generation options
 * @returns Promise<Blob> - The PDF as a Blob
 */
export async function generatePDFBlob(
  elementId: string,
  options: Omit<PDFOptions, 'filename'>
): Promise<Blob> {
  const opts = { ...defaultOptions, ...options };
  const { orientation, format, quality, scale, margins, onStart, onComplete, onError } = opts;

  try {
    onStart?.();

    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID "${elementId}" not found`);
    }

    // Store and adjust styles (same as downloadAsPDF)
    const originalStyles = {
      position: element.style.position,
      left: element.style.left,
      top: element.style.top,
      boxShadow: element.style.boxShadow,
      border: element.style.border,
    };

    element.style.position = 'relative';
    element.style.left = '0';
    element.style.top = '0';
    element.style.boxShadow = 'none';
    element.style.border = 'none';

    const pageDim = getPageDimensions(format, orientation);
    const contentWidth = pageDim.width - margins[1] - margins[3];
    const contentHeight = pageDim.height - margins[0] - margins[2];

    const canvas = await html2canvas(element, {
      scale: scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    Object.assign(element.style, originalStyles);

    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: format,
    });

    const imgData = canvas.toDataURL('image/jpeg', quality);

    if (imgHeight <= contentHeight) {
      pdf.addImage(imgData, 'JPEG', margins[3], margins[0], imgWidth, imgHeight);
    } else {
      let heightLeft = imgHeight;
      let pageNumber = 1;

      while (heightLeft > 0) {
        if (pageNumber > 1) {
          pdf.addPage();
        }

        const sourceY = (pageNumber - 1) * (contentHeight / imgHeight) * canvas.height;
        const sourceHeight = Math.min(
          (contentHeight / imgHeight) * canvas.height,
          canvas.height - sourceY
        );

        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sourceHeight;

        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            canvas,
            0, sourceY,
            canvas.width, sourceHeight,
            0, 0,
            canvas.width, sourceHeight
          );
        }

        const pageImgData = pageCanvas.toDataURL('image/jpeg', quality);
        const pageImgHeight = (sourceHeight * imgWidth) / canvas.width;

        pdf.addImage(pageImgData, 'JPEG', margins[3], margins[0], imgWidth, pageImgHeight);

        heightLeft -= contentHeight;
        pageNumber++;
      }
    }

    onComplete?.();
    return pdf.output('blob');
  } catch (error) {
    const err = error instanceof Error ? error : new Error('Failed to generate PDF');
    onError?.(err);
    throw err;
  }
}

/**
 * Helper function to generate a clean filename from various inputs
 * @param parts - Array of strings to join into a filename
 * @returns Clean filename string
 */
export function generateFilename(...parts: (string | number | undefined | null)[]): string {
  return parts
    .filter((part): part is string | number => part != null && part !== '')
    .map(part => String(part).trim())
    .join('_')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}
