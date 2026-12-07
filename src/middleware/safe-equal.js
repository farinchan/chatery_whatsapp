const crypto = require('crypto');

/**
 * Compare two secrets without leaking, through timing, how many leading
 * characters matched. Both sides are hashed so the lengths are equal.
 * @param {unknown} provided - value sent by the client
 * @param {string} expected - configured secret
 * @returns {boolean}
 */
function safeEqual(provided, expected) {
    const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();
    return crypto.timingSafeEqual(digest(provided), digest(expected));
}

module.exports = safeEqual;
