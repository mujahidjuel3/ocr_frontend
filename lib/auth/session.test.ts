import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { clearAccessToken, readAccessToken, safeReturnPath, writeAccessToken } from "./session.ts";

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalSessionStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");

function restoreDescriptor(name: "window" | "sessionStorage", descriptor: PropertyDescriptor | undefined): void {
  if (descriptor) Object.defineProperty(globalThis, name, descriptor);
  else Reflect.deleteProperty(globalThis, name);
}

afterEach(() => {
  restoreDescriptor("window", originalWindow);
  restoreDescriptor("sessionStorage", originalSessionStorage);
});

describe("safeReturnPath", () => {
  it("defaults and rejects open redirects", () => {
    assert.equal(safeReturnPath(null), "/dashboard");
    assert.equal(safeReturnPath(""), "/dashboard");
    assert.equal(safeReturnPath("//evil.example"), "/dashboard");
    assert.equal(safeReturnPath("https://evil.example"), "/dashboard");
    assert.equal(safeReturnPath("/login"), "/dashboard");
    assert.equal(safeReturnPath("/register?x=1"), "/dashboard");
  });

  it("keeps internal app paths", () => {
    assert.equal(safeReturnPath("/upload"), "/upload");
    assert.equal(safeReturnPath("/review"), "/review");
    assert.equal(safeReturnPath("/invoices?status=approved"), "/invoices?status=approved");
  });

  it("persists and clears the bearer token in sessionStorage", () => {
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });

    writeAccessToken("test-access-token");
    assert.equal(readAccessToken(), "test-access-token");
    clearAccessToken();
    assert.equal(readAccessToken(), "");
  });
});
