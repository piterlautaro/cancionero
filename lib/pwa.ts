/** Lógica pura de la instalación como PWA (sin React ni `window`: todo llega por parámetros). */

export type DeviceInfo = {
  userAgent: string;
  /** `navigator.maxTouchPoints` (iPadOS se presenta como «Macintosh» y solo se distingue por el táctil). */
  maxTouchPoints: number;
};

/** `BeforeInstallPromptEvent` (Chromium) no está en los tipos de DOM. */
export type InstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const IOS_UA = /iPhone|iPad|iPod/i;
const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle/i;

/** iPhone, iPad (incluido iPadOS, que se identifica como Mac con pantalla táctil) o iPod. */
export function isIOSDevice({ userAgent, maxTouchPoints }: DeviceInfo): boolean {
  if (IOS_UA.test(userAgent)) return true;
  return /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
}

/** Smartphone o tableta (no portátiles ni escritorio). */
export function isMobileDevice(device: DeviceInfo): boolean {
  return isIOSDevice(device) || MOBILE_UA.test(device.userAgent);
}

/** Cómo se puede instalar en este dispositivo ahora mismo. */
export type InstallMode = "prompt" | "ios-manual" | "manual";

export function getInstallMode(device: DeviceInfo, hasPrompt: boolean): InstallMode {
  if (hasPrompt) return "prompt";
  return isIOSDevice(device) ? "ios-manual" : "manual";
}
