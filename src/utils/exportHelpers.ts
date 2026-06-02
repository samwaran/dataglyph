export interface ExportOptions {
  width: number;
  height: number;
  fileName: string;
  format: 'png' | 'jpg';
  backgroundColor: string; // Theme bg
}

export function exportSVGToImage(
  svgElementId: string,
  options: ExportOptions
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const svgElement = document.getElementById(svgElementId);
      if (!svgElement) {
        throw new Error(`SVG element with id "${svgElementId}" not found.`);
      }

      // Clone SVG to adjust attributes without affecting the DOM
      const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
      
      // Inline crucial SVG style dimensions for clean rendering
      clonedSvg.setAttribute('width', options.width.toString());
      clonedSvg.setAttribute('height', options.height.toString());

      // Serialize SVG
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(clonedSvg);
      
      // Create data URL
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = window.URL.createObjectURL(svgBlob);

      // Create Image element
      const image = new Image();
      image.onload = () => {
        try {
          // Set canvas size (highly scaled for crisp quality, e.g. 2x)
          const scale = 2; 
          const canvas = document.createElement('canvas');
          canvas.width = options.width * scale;
          canvas.height = options.height * scale;
          const context = canvas.getContext('2d');

          if (!context) {
            throw new Error('Could not get 2D canvas context.');
          }

          // Enable high-fidelity scaling
          context.scale(scale, scale);

          // For JPEG, or to ensure pristine theme bg, fill background color
          context.fillStyle = options.backgroundColor;
          context.fillRect(0, 0, options.width, options.height);

          // Draw SVG image onto canvas
          context.drawImage(image, 0, 0, options.width, options.height);

          // Create direct file download data URL
          const mimeType = options.format === 'jpg' ? 'image/jpeg' : 'image/png';
          const quality = options.format === 'jpg' ? 0.95 : 1.0;
          const imgURL = canvas.toDataURL(mimeType, quality);

          // Trigger browser file download
          const downloadLink = document.createElement('a');
          downloadLink.href = imgURL;
          downloadLink.download = `${options.fileName}.${options.format}`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);

          // Cleanup blob URL
          window.URL.revokeObjectURL(blobURL);
          resolve();
        } catch (err) {
          reject(err);
        }
      };

      image.onerror = (err) => {
        reject(new Error('Image failed to load serialized SVG content.'));
      };

      image.src = blobURL;
    } catch (err) {
      reject(err);
    }
  });
}
