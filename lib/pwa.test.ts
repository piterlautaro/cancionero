import { describe, expect, it } from "vitest";
import { getInstallMode, isIOSDevice, isMobileDevice } from "./pwa";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/126 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1";
const IPAD_OS = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36";

describe("isMobileDevice", () => {
  it("detecta smartphones y tabletas", () => {
    expect(isMobileDevice({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileDevice({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileDevice({ userAgent: IPAD_OS, maxTouchPoints: 5 })).toBe(true);
  });
  it("detecta tabletas Android (sin «Mobile» en el UA)", () => {
    expect(isMobileDevice({ userAgent: ANDROID_TABLET, maxTouchPoints: 5 })).toBe(true);
  });
  it("no marca escritorio ni Mac sin táctil", () => {
    expect(isMobileDevice({ userAgent: WINDOWS, maxTouchPoints: 0 })).toBe(false);
    expect(isMobileDevice({ userAgent: IPAD_OS, maxTouchPoints: 0 })).toBe(false);
    expect(isMobileDevice({ userAgent: WINDOWS, maxTouchPoints: 10 })).toBe(false);
  });
});

describe("isIOSDevice", () => {
  it("reconoce iPhone y iPadOS", () => {
    expect(isIOSDevice({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isIOSDevice({ userAgent: IPAD_OS, maxTouchPoints: 5 })).toBe(true);
    expect(isIOSDevice({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false);
  });
});

describe("getInstallMode", () => {
  it("usa el aviso nativo si existe; si no, guía manual por plataforma", () => {
    expect(getInstallMode({ userAgent: ANDROID, maxTouchPoints: 5 }, true)).toBe("prompt");
    expect(getInstallMode({ userAgent: IPHONE, maxTouchPoints: 5 }, false)).toBe("ios-manual");
    expect(getInstallMode({ userAgent: ANDROID, maxTouchPoints: 5 }, false)).toBe("manual");
  });
});
