"use client";

import { Button } from "@/components/ui/button";
import { CLAVE_APERTURA } from "@/lib/marca/apertura";

/** Borra la marca del día y recarga, para volver a ver la apertura (en la muestra se omite con reducir movimiento). */
export function RepetirApertura() {
  return (
    <Button
      variant="secondary"
      onClick={() => {
        try {
          localStorage.removeItem(CLAVE_APERTURA);
        } catch {
          // sin almacenamiento: se recarga igual
        }
        window.location.reload();
      }}
    >
      Repetir la apertura
    </Button>
  );
}
