import crypto from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/**
 * Generates a cryptographically random Base62 short code.
 * @param {number} length
 * @returns {string}
 */
export function generateShortCode(length = 7) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const index = crypto.randomInt(0, ALPHABET.length);
    code += ALPHABET[index];
  }
  return code;
}
