import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Persistent JSON-backed store for shortened URL records.
 */
export class JsonUrlStore {
  constructor(filePath) {
    this.filePath = filePath;
    this._writeQueue = Promise.resolve();
  }

  async init() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const content = await fs.readFile(this.filePath, 'utf8');
      if (!content.trim()) {
        await this._writeData({ urls: [] });
        return;
      }
      const parsed = JSON.parse(content);
      if (!parsed || !Array.isArray(parsed.urls)) {
        throw new Error('Invalid JSON store format: expected { "urls": [] }');
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        await this._writeData({ urls: [] });
        return;
      }
      throw error;
    }
  }

  async _readData() {
    try {
      const content = await fs.readFile(this.filePath, 'utf8');
      if (!content.trim()) {
        return { urls: [] };
      }
      const parsed = JSON.parse(content);
      return Array.isArray(parsed?.urls) ? parsed : { urls: [] };
    } catch (error) {
      if (error.code === 'ENOENT') {
        await this.init();
        return { urls: [] };
      }
      throw error;
    }
  }

  async _writeData(data) {
    const serialized = `${JSON.stringify(data, null, 2)}\n`;
    await fs.writeFile(this.filePath, serialized, 'utf8');
  }

  /**
   * Executes a mutating operation sequentially to prevent concurrent write races.
   */
  _enqueue(task) {
    const run = this._writeQueue.then(task, task);
    this._writeQueue = run.catch(() => {});
    return run;
  }

  async getAll() {
    const data = await this._readData();
    return [...data.urls].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async findByCode(code) {
    const data = await this._readData();
    return data.urls.find((entry) => entry.code === code) ?? null;
  }

  async createEntry({ originalUrl, generateCode, buildShortUrl }) {
    return this._enqueue(async () => {
      const data = await this._readData();
      const existingCodes = new Set(data.urls.map((entry) => entry.code));

      let code = '';
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const candidate = generateCode();
        if (!existingCodes.has(candidate)) {
          code = candidate;
          break;
        }
      }

      if (!code) {
        throw new Error('Unable to generate a unique short code. Please try again.');
      }

      const record = {
        id: crypto.randomUUID(),
        code,
        originalUrl,
        shortUrl: buildShortUrl(code),
        createdAt: new Date().toISOString(),
      };

      data.urls.unshift(record);
      await this._writeData(data);
      return record;
    });
  }
}
