"use client";

import { Button, Modal } from "@/components/ui";
import { songCountLabel } from "@/lib/setlist-format";

export type DeleteSetlistModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  name: string;
  songCount: number;
};

/** Confirmación de borrado de un setlist (acción que no se puede deshacer). Sin acceso a stores. */
export function DeleteSetlistModal({ open, onClose, onConfirm, name, songCount }: DeleteSetlistModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Eliminar setlist"
      description={`Se eliminará «${name}» con ${songCountLabel(songCount)}. Esta acción no se puede deshacer.`}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Eliminar
          </Button>
        </div>
      }
    />
  );
}
