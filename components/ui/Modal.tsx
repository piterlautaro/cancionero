"use client";

import { Dialog, type DialogProps } from "./Dialog";

export type ModalProps = DialogProps;

/** Diálogo centrado (hoja inferior en móvil). Sin lógica de negocio. */
export function Modal(props: ModalProps) {
  return <Dialog variant="modal" {...props} />;
}
