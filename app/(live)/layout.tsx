/**
 * Modo Atril: sin navbar ni navegación móvil globales. El encabezado (`LiveMinimalHeader`) lo renderiza
 * `LiveStage`, porque depende del setlist activo y de la canción actual.
 */
export default function LiveLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
