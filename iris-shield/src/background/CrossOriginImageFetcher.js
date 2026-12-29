/**
 * Fetches cross-origin images from extension background context to bypass page canvas tainting.
 */
export class CrossOriginImageFetcher {
  static MAX_IMAGE_BYTES = 15 * 1024 * 1024;
  static CHUNK_SIZE = 0x8000;

  /**
   * Downloads an HTTP/HTTPS image URL and encodes it as a base64 data URL.
   * Enforces protocol, status, MIME type, and byte-size checks before encoding.
   */
  async fetchAsDataUrl(imageUrl) {
    const parsedUrl = this.parseAllowedUrl(imageUrl);
    const response = await fetch(parsedUrl.href, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`Afbeelding ophalen mislukt (${response.status})`);
    }

    const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (contentType && !contentType.startsWith('image/') && contentType !== 'application/octet-stream') {
      throw new Error(`Geen geldige afbeelding (${contentType})`);
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > CrossOriginImageFetcher.MAX_IMAGE_BYTES) {
      throw new Error('Afbeelding is leeg of te groot');
    }

    const mimeType = contentType.startsWith('image/') ? contentType : 'image/png';
    return `data:${mimeType};base64,${this.arrayBufferToBase64(buffer)}`;
  }

  /**
   * Validates that an image URL uses http or https before the service worker fetches it.
   * Throws an error for unsupported or unsafe URI schemes.
   */
  parseAllowedUrl(rawUrl) {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error(`Niet-ondersteund protocol: ${url.protocol}`);
    }
    return url;
  }

  /**
   * Converts an ArrayBuffer to a base64 string using bounded chunks to avoid stack overflow.
   * Pure encoding helper with no external side effects.
   */
  arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunks = [];
    for (let offset = 0; offset < bytes.length; offset += CrossOriginImageFetcher.CHUNK_SIZE) {
      const slice = bytes.subarray(offset, offset + CrossOriginImageFetcher.CHUNK_SIZE);
      chunks.push(String.fromCharCode(...slice));
    }
    return btoa(chunks.join(''));
  }
}
