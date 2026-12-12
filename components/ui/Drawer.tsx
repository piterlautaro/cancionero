"use client";

import { Dialog, type DialogProps } from "./Dialog";

export type DrawerProps = DialogProps;

/** Panel lateral anclado a la derecha. Sin lógica de negocio. */
export function Drawer(props: DrawerProps) {
  return <Dialog variant="drawer" {...props} />;
}
