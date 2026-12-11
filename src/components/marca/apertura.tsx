"use client";

import { useEffect, useState } from "react";
import { LogoTfl } from "@/components/marca/logo-tfl";
import { CLAVE_APERTURA, debeMostrarApertura, hoyEnTucuman } from "@/lib/marca/apertura";

const DURACION_MS = 2000;
const SALIDA_MS = 200;

/**
 * Apertura de la app: el logo se arma sobre fondo Berenjena, una vez por día (hora de Tucumán).
 * Decide en useEffect para que el servidor y el primer dibujo del cliente no muestren nada.
 */
export function Apertura() {
  const [fase, setFase] = useState<"no" | "entra" | "sale">("no");

  useEffect(() => {
    let corresponde = false;
    try {
      const hoy = hoyEnTucuman(new Date());
      corresponde = debeMostrarApertura({
        guardado: localStorage.getItem(CLAVE_APERTURA),
        hoy,
        webdriver: navigator.webdriver === true,
        reducirMovimiento: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
      if (corresponde) localStorage.setItem(CLAVE_APERTURA, hoy);
    } catch {
      // Modo privado u otro bloqueo: mejor no mostrarla.
      corresponde = false;
    }
    if (!corresponde) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se decide recién en el cliente, a propósito
    setFase("entra");
    const t = setTimeout(() => setFase("sale"), DURACION_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (fase !== "sale") return;
    const t = setTimeout(() => setFase("no"), SALIDA_MS);
    return () => clearTimeout(t);
  }, [fase]);

  if (fase === "no") return null;

  return (
    <div
      data-testid="apertura"
      aria-hidden="true"
      onClick={() => setFase((f) => (f === "entra" ? "sale" : f))}
      className={`apertura fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#3A0E3F] ${fase === "sale" ? "apertura-sale" : ""}`}
    >
      <div
        className="pointer-events-none absolute size-[420px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(224,84,154,.28), transparent 62%)" }}
      />
      <LogoTfl tamano={170} conFondo={false} className="apertura-logo relative" />
      <div className="apertura-palabra relative mt-3.5 flex gap-[.25em] text-3xl font-extrabold tracking-tight text-[#f8eff4]">
        <span>tu</span>
        <span>feria</span>
        <span className="text-limon">live</span>
      </div>
    </div>
  );
}
