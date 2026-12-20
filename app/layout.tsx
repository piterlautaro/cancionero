import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { Inter, JetBrains_Mono } from "next/font/google";
import { THEME_KEY } from "@/lib/keys";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Cancionero — Repertorio y Ensayos",
  applicationName: "Listado de Alabanzas",
  appleWebApp: { capable: true, title: "Listado de Alabanzas", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
};

// Único script global permitido: aplica el tema antes de pintar. Acepta el JSON que escribe
// lib/storage ("dark") y el valor plano heredado (dark) para conservar la preferencia previa.
const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==='dark'||t==='"dark"')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-amber-500/20 transition-colors duration-200">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
