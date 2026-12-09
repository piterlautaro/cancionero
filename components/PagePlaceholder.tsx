export function PagePlaceholder({ title, source }: { title: string; source: string }) {
  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold">{title}</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">Pendiente de migrar desde {source}</p>
    </div>
  );
}
