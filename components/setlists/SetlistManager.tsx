"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { addSong, changeEntryKey, moveEntry, removeEntry } from "@/lib/setlists";
import { sharedSetlistPath } from "@/lib/setlist-share";
import { usePreferences } from "@/lib/stores/preferences";
import { useSetlists } from "@/lib/stores/setlists";
import { AddSongModal } from "./AddSongModal";
import { CreateSetlistModal } from "./CreateSetlistModal";
import { DeleteSetlistModal } from "./DeleteSetlistModal";
import { ShareSetlistModal } from "./ShareSetlistModal";
import { SetlistHeaderCard } from "./SetlistHeaderCard";
import { SetlistSongList } from "./SetlistSongList";
import type { SetlistSongInfo } from "./SetlistSongRow";
import { SetlistTabs, setlistTabId } from "./SetlistTabs";

const PANEL_ID = "setlist-panel";
const NEW_LIST_BUTTON_ID = "setlist-new-button";
const ADD_SONG_BUTTON_ID = "setlist-add-song-button";

/** Contenedor de `/setlists`: cabecera, pestañas y alta de listas. El detalle de la lista seleccionada va en el panel. */
export function SetlistManager({ songs }: { songs: readonly SetlistSongInfo[] }) {
  const [{ setlists, activeId, selectedId }, actions] = useSetlists();
  const [prefs] = usePreferences();
  const songsById = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
  const [creating, setCreating] = useState(false);
  const [addingSongs, setAddingSongs] = useState(false);
  const [sharing, setSharing] = useState(false);
  // La confirmación de borrado queda ligada al id de la lista que se quiso borrar al abrirla, no a la
  // selección vigente (que puede cambiar desde otra pestaña mientras el diálogo está abierto).
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const selected = setlists.find((s) => s.id === selectedId) ?? null;
  const toDelete = deletingId === null ? null : (setlists.find((s) => s.id === deletingId) ?? null);

  // Al crear la primera lista el botón que abrió el modal (el del estado vacío) desaparece y `Dialog` no
  // tiene dónde devolver el foco: se lleva a la pestaña nueva cuando el modal ya está cerrado.
  const focusTabAfterCreate = useRef<string | null>(null);
  useEffect(() => {
    const id = focusTabAfterCreate.current;
    if (id === null || creating) return;
    const tab = document.getElementById(setlistTabId(id));
    if (!tab) return;
    focusTabAfterCreate.current = null;
    tab.focus();
  }, [setlists, creating]);

  const focusAfterDelete = useRef(false);
  // Si la lista a borrar desaparece (p. ej. se borró en otra pestaña) la intención caduca: hay que pedir el borrado
  // de nuevo, y el foco se recoloca porque el botón que abrió el diálogo puede haber desaparecido con ella.
  useEffect(() => {
    if (deletingId !== null && toDelete === null) {
      focusAfterDelete.current = true;
      setDeletingId(null);
    }
  }, [deletingId, toDelete]);
  // Al cerrar el selector de canciones el foco vuelve al botón que lo abrió; si era el del estado vacío (que
  // desaparece al agregar la primera canción) el foco se lleva al botón de la cabecera de la lista.
  const focusAfterAddSongs = useRef(false);
  useEffect(() => {
    if (addingSongs || !focusAfterAddSongs.current) return;
    focusAfterAddSongs.current = false;
    const active = document.activeElement;
    if (active === null || active === document.body) document.getElementById(ADD_SONG_BUTTON_ID)?.focus();
  }, [addingSongs, setlists]);

  // Al eliminar, el botón que abrió la confirmación puede dejar de existir (si era la última lista): el foco
  // pasa a la pestaña que queda seleccionada o, sin listas, al botón «Nueva lista».
  useEffect(() => {
    if (!focusAfterDelete.current || deletingId !== null) return;
    focusAfterDelete.current = false;
    const target = selectedId !== null ? document.getElementById(setlistTabId(selectedId)) : null;
    (target ?? document.getElementById(NEW_LIST_BUTTON_ID))?.focus();
  }, [setlists, selectedId, deletingId]);

  return (
    <div className="space-y-6">
      <section aria-label="Mis listas de servicio" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Setlists</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Organiza el orden y el tono de cada canción para el servicio
            </p>
          </div>
          <Button id={NEW_LIST_BUTTON_ID} onClick={() => setCreating(true)} className="shrink-0" aria-haspopup="dialog">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Nueva lista
          </Button>
        </div>

        {setlists.length > 0 && (
          <SetlistTabs
            items={setlists.map((s) => ({ id: s.id, name: s.name, count: s.entries.length }))}
            selectedId={selectedId}
            activeId={activeId}
            onSelect={actions.select}
            panelId={PANEL_ID}
          />
        )}
      </section>

      {selected ? (
        <section
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={setlistTabId(selected.id)}
          className="space-y-6"
        >
          <SetlistHeaderCard
            name={selected.name}
            songCount={selected.entries.length}
            active={selected.id === activeId}
            onActivate={() => actions.setActive(selected.id)}
            onDelete={() => setDeletingId(selected.id)}
            onShare={() => setSharing(true)}
          />
          <SetlistSongList
            entries={selected.entries}
            songs={songsById}
            notation={prefs.notation}
            accidentals={prefs.accidentals}
            // Las operaciones buscan la entrada por id en el momento de aplicarse, no por el índice pintado.
            onMove={(songId, dir) =>
              actions.update(selected.id, (l) => {
                const from = l.entries.findIndex((e) => e.songId === songId);
                return from === -1 ? l : moveEntry(l, from, from + dir);
              })
            }
            onKeyChange={(songId, key) => actions.update(selected.id, (l) => changeEntryKey(l, songId, key))}
            onRemove={(songId) => actions.update(selected.id, (l) => removeEntry(l, songId))}
            onAddSong={() => setAddingSongs(true)}
            addButtonId={ADD_SONG_BUTTON_ID}
          />
        </section>
      ) : setlists.length > 0 ? (
        // Hay listas pero ninguna seleccionada (selección vacía restaurada): no es un repertorio vacío.
        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Selecciona una lista para ver sus canciones.
        </p>
      ) : (
        <div className="py-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Aún no tienes setlists</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Crea el primero para ordenar las canciones del servicio.
            </p>
          </div>
          <Button onClick={() => setCreating(true)}>Crear mi primer setlist</Button>
        </div>
      )}

      <ShareSetlistModal
        open={sharing && selected !== null}
        onClose={() => setSharing(false)}
        name={selected?.name ?? ""}
        url={sharing && selected ? `${window.location.origin}${sharedSetlistPath(selected)}` : ""}
      />

      <DeleteSetlistModal
        open={toDelete !== null}
        onClose={() => setDeletingId(null)}
        name={toDelete?.name ?? ""}
        songCount={toDelete?.entries.length ?? 0}
        onConfirm={() => {
          if (toDelete) {
            focusAfterDelete.current = true;
            actions.remove(toDelete.id);
          }
          setDeletingId(null);
        }}
      />

      <AddSongModal
        open={addingSongs && selected !== null}
        onClose={() => {
          focusAfterAddSongs.current = true;
          setAddingSongs(false);
        }}
        setlistName={selected?.name ?? ""}
        songs={songs}
        inListIds={new Set(selected?.entries.map((e) => e.songId))}
        notation={prefs.notation}
        onAdd={(songId) => {
          // La entrada nace en el tono original de la canción; `addSong` ignora las que el setlist ya tiene.
          if (selected) {
            actions.update(selected.id, (l) => addSong(l, songId, songsById.get(songId)?.key ?? ""));
          }
        }}
      />

      <CreateSetlistModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(name, makeActive) => {
          const hadNone = setlists.length === 0;
          const created = actions.create(name, makeActive);
          if (hadNone) focusTabAfterCreate.current = created.id;
          setCreating(false);
        }}
      />
    </div>
  );
}
