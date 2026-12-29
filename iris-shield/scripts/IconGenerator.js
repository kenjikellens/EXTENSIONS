import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Generates valid square RGBA PNG icon files representing a black iris emblem.
 */
export class IconGenerator {
  static CRC_TABLE = IconGenerator.buildCrcTable();

  /**
   * Builds a precomputed CRC-32 lookup table required by PNG chunk headers.
   * Pure static initializer used once when loading IconGenerator.
   */
  static buildCrcTable() {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  }

  /**
   * Generates icon PNGs for all specified pixel sizes into outputDir.
   * Creates parent directories automatically and writes real RGBA PNG files.
   */
  async generateIcons(outputDir, sizes = [16, 48, 128]) {
    await fs.mkdir(outputDir, { recursive: true });
    for (const size of sizes) {
      const pixels = this.drawEmblemPixels(size);
      const pngBuffer = this.encodePng(size, size, pixels);
      await fs.writeFile(path.join(outputDir, `icon-${size}.png`), pngBuffer);
    }
  }

  /**
   * Renders an eye-and-black-iris emblem into a flat RGBA Uint8Array for a given square dimension.
   * Uses smooth distance-based anti-aliasing for crisp edges at 16px, 48px, and 128px.
   */
  drawEmblemPixels(size) {
    const pixels = new Uint8Array(size * size * 4);
    const half = (size - 1) / 2;
    const outerRadius = size * 0.45;
    const scleraRadius = size * 0.31;
    const irisRadius = size * 0.19;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - half;
        const dy = y - half;
        const dist = Math.hypot(dx, dy);
        const idx = (y * size + x) * 4;

        if (dist > outerRadius + 0.8) {
          pixels[idx + 3] = 0;
          continue;
        }

        const alpha = Math.max(0, Math.min(1, outerRadius + 0.8 - dist));
        let r = 15;
        let g = 23;
        let b = 42;

        if (dist <= irisRadius) {
          r = 0;
          g = 0;
          b = 0;
        } else if (dist <= scleraRadius && Math.abs(dy) <= scleraRadius * 0.62) {
          r = 248;
          g = 250;
          b = 252;
        }

        pixels[idx] = r;
        pixels[idx + 1] = g;
        pixels[idx + 2] = b;
        pixels[idx + 3] = Math.round(alpha * 255);
      }
    }
    return pixels;
  }

  /**
   * Encodes raw RGBA pixels into a valid PNG binary buffer using Node zlib deflate compression.
   * Prepends filter-type 0 to each scanline and writes IHDR, IDAT, and IEND chunks.
   */
  encodePng(width, height, rgba) {
    const stride = width * 4;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
      const rowOffset = y * (stride + 1);
      raw[rowOffset] = 0;
      Buffer.from(rgba.buffer, y * stride, stride).copy(raw, rowOffset + 1);
    }

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;

    const compressed = zlib.deflateSync(raw);
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    return Buffer.concat([
      signature,
      this.createChunk('IHDR', ihdr),
      this.createChunk('IDAT', compressed),
      this.createChunk('IEND', Buffer.alloc(0)),
    ]);
  }

  /**
   * Wraps a PNG chunk type and payload with length prefix and CRC-32 checksum.
   * Pure binary formatting helper for encodePng.
   */
  createChunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);

    const crcInput = Buffer.concat([typeBuf, data]);
    let crc = 0xffffffff;
    for (const byte of crcInput) {
      crc = IconGenerator.CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    }
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);

    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }
}
