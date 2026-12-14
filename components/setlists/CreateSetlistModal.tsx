"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { Button, Modal } from "@/components/ui";
import { defaultSetlistName, normalizeListName } from "@/lib/setlist-format";

export type CreateSetlistModalProps = {
  open: boolean;
  onClose: () => void;
  /** Recibe el nombre ya recortado y si hay que marcar la lista como activa. */
  onCreate: (name: string, makeActive: boolean) => void;
};

/** Modal «Crear nuevo setlist»: nombre y opción de dejarlo activo en el Modo Atril. Sin acceso a stores. */
export function CreateSetlistModal({ open, onClose, onCreate }: CreateSetlistModalProps) {
  // `null`: el usuario aún no escribió y el campo muestra el nombre por defecto (próximo domingo, hora de Chile).
  const [typed, setDraft] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- se recalcula cada vez que se abre el modal
  const suggested = useMemo(() => defaultSetlistName(), [open]);
  const draft = typed ?? suggested;
  const [makeActive, setMakeActive] = useState(true);
  const formId = useId();
  const inputId = `${formId}-name`;
  const name = normalizeListName(draft);

  const reset = () => {
    setDraft(null);
    setMakeActive(true);
  };
  const close = () => {
    reset();
    onClose();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name === null) return;
    onCreate(name, makeActive);
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Crear nuevo setlist"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={name === null}>
            Crear lista
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor={inputId} className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Nombre del servicio o ensayo
          </label>
          <input
            id={inputId}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ej. Servicio Domingo PM, Santa Cena..."
            autoComplete="off"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-500"
          />
        </div>
        <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={makeActive}
            onChange={(e) => setMakeActive(e.target.checked)}
            className="w-4 h-4 rounded accent-amber-500"
          />
          <span>Marcar como setlist activo inmediatamente</span>
        </label>
      </form>
    </Modal>
  );
}
