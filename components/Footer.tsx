/** Pie de página de la app normal. No se monta en el Modo Atril (`(live)`). */
export function Footer() {
  return (
    <footer className="max-w-4xl mx-auto px-4 pt-4 pb-24 md:pb-8 text-center text-sm text-slate-500 dark:text-slate-400">
      <p>
        Desarrollado por{" "}
        <a
          href="https://www.piterlautaro.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200"
        >
          Piterlautaro
        </a>
      </p>
    </footer>
  );
}
