const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const apiKeyAuth = require('../../src/middleware/apiKeyAuth');

describe('API key comparison', () => {
    afterEach(() => {
        mock.restoreAll();
        delete process.env.API_KEY;
    });

    const run = (key) => {
        const res = { statusCode: null, status(c) { this.statusCode = c; return this; }, json() { return this; } };
        let nexted = false;
        apiKeyAuth({ headers: { 'x-api-key': key } }, res, () => { nexted = true; });
        return { nexted, status: res.statusCode };
    };

    it('compares the key with crypto.timingSafeEqual, not ===', () => {
        process.env.API_KEY = 'secret-key-123';
        const spy = mock.method(crypto, 'timingSafeEqual');
        assert.equal(run('secret-key-124').status, 403);
        assert.ok(spy.mock.callCount() >= 1);
    });

    it('still accepts the right key and rejects keys of other lengths', () => {
        process.env.API_KEY = 'secret-key-123';
        assert.equal(run('secret-key-123').nexted, true);
        assert.equal(run('secret').status, 403);
        assert.equal(run('secret-key-123-and-more').status, 403);
    });
});
