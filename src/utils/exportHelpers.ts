import { ExportAspectPreset } from '../types';

export interface ExportOptions {
  width: number;
  height: number;
  fileName: string;
  format: 'png' | 'jpg' | 'svg';
  backgroundColor: string;
  transparent?: boolean;
  scale?: number;
}

export interface AspectPresetOption {
  id: ExportAspectPreset;
  label: string;
  shortLabel: string;
  dimensionsLabel: string;
  getSize: (liveWidth: number, liveHeight: number) => { width: number; height: number };
}

export const EXPORT_ASPECT_PRESETS: AspectPresetOption[] = [
  {
    id: 'auto',
    label: 'Auto (Canvas)',
    shortLabel: 'Auto',
    dimensionsLabel: 'Matches preview',
    getSize: (w, h) => ({ width: Math.max(800, Math.round(w)), height: Math.max(450, Math.round(h)) }),
  },
  {
    id: '16:9',
    label: '16:9 Slide',
    shortLabel: '16:9',
    dimensionsLabel: '1600 × 900',
    getSize: () => ({ width: 1600, height: 900 }),
  },
  {
    id: '4:3',
    label: '4:3 Report',
    shortLabel: '4:3',
    dimensionsLabel: '1200 × 900',
    getSize: () => ({ width: 1200, height: 900 }),
  },
  {
    id: '1:1',
    label: '1:1 Social',
    shortLabel: '1:1',
    dimensionsLabel: '1080 × 1080',
    getSize: () => ({ width: 1080, height: 1080 }),
  },
  {
    id: '2:1',
    label: '2:1 Banner',
    shortLabel: '2:1',
    dimensionsLabel: '1200 × 600',
    getSize: () => ({ width: 1200, height: 600 }),
  },
];

function prepareSerializedSVG(
  svgElementId: string,
  options: { width: number; height: number; backgroundColor: string; transparent?: boolean }
): { svgString: string; width: number; height: number } {
  const svgElement = document.getElementById(svgElementId);
  if (!svgElement) {
    throw new Error(`SVG element with id "${svgElementId}" not found.`);
  }

  const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clonedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clonedSvg.setAttribute('width', options.width.toString());
  clonedSvg.setAttribute('height', options.height.toString());
  clonedSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // Remove interactive-only overlays if any were tagged
  clonedSvg.querySelectorAll('[data-export-ignore="true"]').forEach((el) => el.remove());

  // Inline background rectangle for standalone SVG and opaque exports
  const shouldIncludeBg = !options.transparent;
  if (shouldIncludeBg) {
    const viewBox = clonedSvg.getAttribute('viewBox') || `0 0 ${options.width} ${options.height}`;
    const [vx, vy, vw, vh] = viewBox.split(/[\s,]+/).map(Number);
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', String(Number.isFinite(vx) ? vx : 0));
    bgRect.setAttribute('y', String(Number.isFinite(vy) ? vy : 0));
    bgRect.setAttribute('width', String(Number.isFinite(vw) ? vw : options.width));
    bgRect.setAttribute('height', String(Number.isFinite(vh) ? vh : options.height));
    bgRect.setAttribute('fill', options.backgroundColor);
    clonedSvg.insertBefore(bgRect, clonedSvg.firstChild);
  }

  const serializer = new XMLSerializer();
  return {
    svgString: serializer.serializeToString(clonedSvg),
    width: options.width,
    height: options.height,
  };
}

function renderSVGToCanvas(
  svgString: string,
  width: number,
  height: number,
  backgroundColor: string,
  transparent: boolean,
  scale: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = window.URL.createObjectURL(svgBlob);
    const image = new Image();

    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        const context = canvas.getContext('2d');
        if (!context) {
          window.URL.revokeObjectURL(blobURL);
          throw new Error('Could not get 2D canvas context.');
        }

        context.scale(scale, scale);

        if (!transparent) {
          context.fillStyle = backgroundColor;
          context.fillRect(0, 0, width, height);
        }

        context.drawImage(image, 0, 0, width, height);
        window.URL.revokeObjectURL(blobURL);
        resolve(canvas);
      } catch (err) {
        window.URL.revokeObjectURL(blobURL);
        reject(err);
      }
    };

    image.onerror = () => {
      window.URL.revokeObjectURL(blobURL);
      reject(new Error('Image failed to load serialized SVG content.'));
    };

    image.src = blobURL;
  });
}

function triggerDownload(href: string, fileName: string) {
  const downloadLink = document.createElement('a');
  downloadLink.href = href;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
}

export async function exportSVGToImage(
  svgElementId: string,
  options: ExportOptions
): Promise<void> {
  const transparent = options.format === 'png' && Boolean(options.transparent);
  const { svgString, width, height } = prepareSerializedSVG(svgElementId, {
    width: options.width,
    height: options.height,
    backgroundColor: options.backgroundColor,
    transparent,
  });

  if (options.format === 'svg') {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = window.URL.createObjectURL(svgBlob);
    triggerDownload(url, `${options.fileName}.svg`);
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    return;
  }

  const scale = options.scale ?? 2;
  const canvas = await renderSVGToCanvas(
    svgString,
    width,
    height,
    options.backgroundColor,
    transparent,
    scale
  );

  const mimeType = options.format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = options.format === 'jpg' ? 0.95 : 1.0;
  const imgURL = canvas.toDataURL(mimeType, quality);
  triggerDownload(imgURL, `${options.fileName}.${options.format}`);
}

export async function copySVGToClipboard(
  svgElementId: string,
  options: { width: number; height: number; backgroundColor: string; transparent?: boolean; scale?: number }
): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    throw new Error('Clipboard image copy is not supported in this browser.');
  }

  const transparent = Boolean(options.transparent);
  const { svgString, width, height } = prepareSerializedSVG(svgElementId, {
    width: options.width,
    height: options.height,
    backgroundColor: options.backgroundColor,
    transparent,
  });

  const canvas = await renderSVGToCanvas(
    svgString,
    width,
    height,
    options.backgroundColor,
    transparent,
    options.scale ?? 2
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to encode PNG image for clipboard.'));
    }, 'image/png');
  });

  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
