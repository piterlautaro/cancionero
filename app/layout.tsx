import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { MobileNav } from "@/components/MobileNav";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Cancionero — Repertorio y Ensayos",
};

const themeScript = `try{if(localStorage.getItem('cancionero_theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-amber-500/20 transition-colors duration-200">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 pt-6 pb-24">{children}</main>
        <MobileNav />
      </body>
    </html>
  );
}
