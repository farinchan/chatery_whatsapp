const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const wsManager = require('../../src/services/websocket/WebSocketManager');
const MessageFormatter = require('../../src/services/whatsapp/MessageFormatter');
const WhatsAppSession = require('../../src/services/whatsapp/WhatsAppSession');

describe('WhatsAppSession messages.upsert batches', () => {
    afterEach(() => mock.restoreAll());

    const makeSession = () => {
        const session = Object.create(WhatsAppSession.prototype);
        session.sessionId = 'test';
        session.store = null;
        session._autoSaveMedia = async () => {};
        session.webhooks = [];
        session.sent = [];
        session._sendWebhook = (event, data) => session.sent.push([event, data.id]);
        mock.method(console, 'log', () => {});
        mock.method(wsManager, 'emitMessage', () => {});
        mock.method(wsManager, 'emitMessageSent', () => {});
        mock.method(MessageFormatter, 'formatMessage', (msg) => ({ id: msg.key.id }));
        return session;
    };

    const msg = (id, fromMe = false) => ({ key: { id, remoteJid: '1@s.whatsapp.net', fromMe } });

    it('processes every message in one notify batch, not only the first', async () => {
        const session = makeSession();
        await session._handleMessagesUpsert({
            type: 'notify',
            messages: [msg('a'), msg('b', true), msg('c')],
        });
        assert.deepEqual(session.sent, [['message', 'a'], ['message.sent', 'b'], ['message', 'c']]);
    });

    it('skips invalid entries without dropping the rest of the batch', async () => {
        const session = makeSession();
        await session._handleMessagesUpsert({ type: 'notify', messages: [{}, msg('b')] });
        assert.deepEqual(session.sent, [['message', 'b']]);
    });

    it('ignores non-notify batches', async () => {
        const session = makeSession();
        await session._handleMessagesUpsert({ type: 'append', messages: [msg('a')] });
        assert.deepEqual(session.sent, []);
    });
});
