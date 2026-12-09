import assert from "node:assert/strict";
import {
  hasTrackedMetaEvent,
  markMetaEventTracked,
  trackMetaEvent,
} from "./meta-pixel";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

const storage = memoryStorage();
const calls: unknown[][] = [];
const fbq = ((...args: unknown[]) => {
  calls.push(args);
}) as typeof window.fbq & ((...args: unknown[]) => void);

assert.equal(hasTrackedMetaEvent("Contact", storage), false);
assert.equal(trackMetaEvent("Contact", { storage, fbq }), true);
assert.deepEqual(calls, [["track", "Contact"]]);
assert.equal(hasTrackedMetaEvent("Contact", storage), true);

assert.equal(trackMetaEvent("Contact", { storage, fbq }), false);
assert.equal(calls.length, 1);

assert.equal(trackMetaEvent("Lead", { storage, fbq }), true);
assert.deepEqual(calls[1], ["track", "Lead"]);
assert.equal(trackMetaEvent("Lead", { storage, fbq }), false);

assert.equal(trackMetaEvent("Contact", { storage, fbq: undefined }), false);

const empty = memoryStorage();
assert.equal(trackMetaEvent("Lead", { storage: empty, fbq: undefined }), false);
assert.equal(hasTrackedMetaEvent("Lead", empty), false);
markMetaEventTracked("Lead", empty);
assert.equal(hasTrackedMetaEvent("Lead", empty), true);

console.log("meta-pixel.test.ts: ok");
