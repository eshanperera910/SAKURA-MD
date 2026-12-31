const numericObjectBytes = (data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const entries = Object.keys(data);
    if (!entries.length || !entries.every((key) => /^\\d+$/.test(key))) return null;
    entries.sort((a, b) => Number(a) - Number(b));
    const values = entries.map((key) => data[key]);
    if (!values.every((value) => Number.isInteger(value) && value >= 0 && value <= 255)) return null;
    return Buffer.from(values);
};

// Baileys 7 stores BufferJSON data as base64. Older Mongo documents may
// contain the same bytes as arrays or BSON objects with numeric keys.
const safeBufferReplacer = (BufferJSON) => (key, value) => {
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
        return { type: "Buffer", data: Buffer.from(value).toString("base64") };
    }
    if (value && value.type === "Buffer") {
        if (typeof value.data === "string") return value;
        const bytes = Array.isArray(value.data)
            ? Buffer.from(value.data)
            : numericObjectBytes(value.data);
        if (bytes) return { type: "Buffer", data: bytes.toString("base64") };
        // Preserve unknown legacy shapes rather than passing them to
        // Baileys' Buffer.from(object) path, which throws on BSON objects.
        return value;
    }
    return BufferJSON.replacer(key, value);
};

const safeBufferReviver = (BufferJSON) => (key, value) => {
    if (value && value.type === "Buffer") {
        if (typeof value.data === "string") return Buffer.from(value.data, "base64");
        if (Array.isArray(value.data)) return Buffer.from(value.data);
        const bytes = numericObjectBytes(value.data);
        if (bytes) return bytes;
    }
    if (value && value.buffer === true) {
        const raw = value.data ?? value.value;
        if (typeof raw === "string") return Buffer.from(raw, "base64");
        if (Array.isArray(raw)) return Buffer.from(raw);
        const bytes = numericObjectBytes(raw);
        if (bytes) return bytes;
    }
    return BufferJSON.reviver(key, value);
};

const cloneWithBufferJSON = (value, BufferJSON) => {
    if (value === undefined) return undefined;
    return JSON.parse(
        JSON.stringify(value, safeBufferReplacer(BufferJSON)),
        safeBufferReviver(BufferJSON)
    );
};

const toMongoJSON = (value, BufferJSON) =>
    JSON.parse(JSON.stringify(value, safeBufferReplacer(BufferJSON)));

let baileysPromise;
function loadBaileys() {
    if (!baileysPromise) baileysPromise = import("@itsliaaa/baileys");
    return baileysPromise;
}

function createMongoAuthState({ Session, number, appId, creds, keys = {}, BufferJSON, proto, sessionVersion = null, deferPersistence = false }) {
    const keyStore = cloneWithBufferJSON(keys || {}, BufferJSON) || {};
    let saveQueue = Promise.resolve();
    // Track key-store writes separately: Baileys may still have an async
    // Signal-key write in flight when a connection event asks us to save.
    const pendingKeyWrites = new Set();
    let activeSessionVersion = sessionVersion || null;
    // QR jobs start with a temporary job ID; once linked, persist under the real WhatsApp number.
    let activeSessionNumber = number;
    let persistenceEnabled = !deferPersistence;

    const persist = (extra = {}) => {
        if (!persistenceEnabled) return Promise.resolve();
        const snapshot = toMongoJSON(keyStore, BufferJSON);
        const ownership = activeSessionVersion
            ? { sessionVersion: activeSessionVersion }
            : { $or: [{ sessionVersion: { $exists: false } }, { sessionVersion: null }] };
        saveQueue = saveQueue.catch(() => {}).then(async () => {
            const result = await Session.updateOne(
                { number: activeSessionNumber, APP_ID: String(appId), ...ownership },
                { $set: { keys: snapshot, ...extra } },
                { upsert: false }
            );
            if (result.matchedCount === 0) throw new Error(`Stale WhatsApp socket blocked from overwriting session ${number}`);
            return result;
        });
        return saveQueue;
    };

    const state = {
        creds,
        keys: {
            get: async (type, ids) => {
                const result = {};
                for (const id of ids) {
                    const value = keyStore[type]?.[id];
                    if (value !== undefined) {
                        const restored = cloneWithBufferJSON(value, BufferJSON);
                        result[id] = type === "app-state-sync-key" && proto?.Message?.AppStateSyncKeyData
                            ? proto.Message.AppStateSyncKeyData.create(restored)
                            : restored;
                    }
                }
                return result;
            },
            set: async (data) => {
                for (const [type, entries] of Object.entries(data || {})) {
                    if (!keyStore[type]) keyStore[type] = {};
                    for (const [id, value] of Object.entries(entries || {})) {
                        if (value == null) delete keyStore[type][id];
                        else keyStore[type][id] = cloneWithBufferJSON(value, BufferJSON);
                    }
                    if (Object.keys(keyStore[type]).length === 0) delete keyStore[type];
                }
                const write = persist();
                pendingKeyWrites.add(write);
                try {
                    await write;
                } finally {
                    pendingKeyWrites.delete(write);
                }
            },
        },
    };

    const flush = async () => {
        // Repeat because a key write can be queued while another is flushing.
        while (pendingKeyWrites.size) {
            await Promise.all([...pendingKeyWrites]);
        }
        await saveQueue;
        await persist({ creds: toMongoJSON(creds, BufferJSON) });
        await saveQueue;
    };

    return {
        state,
        claimSession: (version) => {
            if (!version) throw new Error("A session ownership token is required.");
            activeSessionVersion = version;
            persistenceEnabled = true;
        },
        setSessionNumber: (linkedNumber) => {
            if (!linkedNumber) throw new Error("A linked WhatsApp number is required.");
            activeSessionNumber = String(linkedNumber);
        },
        saveCreds: flush,
        saveAll: flush,
        getKeys: async () => {
            await flush();
            return toMongoJSON(keyStore, BufferJSON);
        },
    };
}

module.exports = { createMongoAuthState, loadBaileys };
