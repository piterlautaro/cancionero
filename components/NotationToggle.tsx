"use client";

import { useState } from "react";

export function NotationToggle() {
  const [isLatin, setIsLatin] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setIsLatin((v) => !v)}
      title="Cambiar sistema de cifrado (Americano / Latino)"
      className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-400 dark:hover:border-amber-500 transition-colors"
    >
      {isLatin ? "Do · Re · Mi" : "C · D · E"}
    </button>
  );
}
