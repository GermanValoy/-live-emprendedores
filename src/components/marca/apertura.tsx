"use client";

import { useEffect, useState } from "react";
import { LogoTfl } from "@/components/marca/logo-tfl";
import { CLAVE_APERTURA, debeMostrarApertura, hoyEnTucuman } from "@/lib/marca/apertura";

const DURACION_MS = 1700;
const SALIDA_MS = 200;

/**
 * Apertura de la app: el logo se arma sobre fondo Berenjena, una vez por día (hora de Tucumán).
 * Decide en useEffect para que el servidor y el primer dibujo del cliente no muestren nada.
 */
export function Apertura() {
  const [fase, setFase] = useState<"no" | "entra" | "sale">("no");

  // Decide al montarse. Solo lee: la clave se guarda al terminar, así un doble montaje (StrictMode) no la anula.
  useEffect(() => {
    let corresponde = false;
    try {
      corresponde = debeMostrarApertura({
        guardado: localStorage.getItem(CLAVE_APERTURA),
        hoy: hoyEnTucuman(new Date()),
        webdriver: navigator.webdriver === true,
        reducirMovimiento: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    } catch {
      // Modo privado u otro bloqueo: mejor no mostrarla.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se decide recién en el cliente, a propósito
    if (corresponde) setFase("entra");
  }, []);

  // Cada fase tiene su propio temporizador, que se limpia al cambiar de fase (un toque cancela el de 1,7 s).
  useEffect(() => {
    if (fase === "entra") {
      const t = setTimeout(() => setFase("sale"), DURACION_MS);
      return () => clearTimeout(t);
    }
    if (fase === "sale") {
      try {
        localStorage.setItem(CLAVE_APERTURA, hoyEnTucuman(new Date()));
      } catch {
        // sin almacenamiento: no se puede recordar el día
      }
      const t = setTimeout(() => setFase("no"), SALIDA_MS);
      return () => clearTimeout(t);
    }
  }, [fase]);

  // Mientras se ve, el resto de la página queda inerte (sin Tab ni lector). La capa no puede serlo: recibe el toque.
  const visible = fase !== "no";
  useEffect(() => {
    if (!visible) return;
    const otros = Array.from(document.body.children).filter(
      (el) => el instanceof HTMLElement && el.dataset.testid !== "apertura" && !el.inert,
    ) as HTMLElement[];
    otros.forEach((el) => (el.inert = true));
    return () => otros.forEach((el) => (el.inert = false));
  }, [visible]);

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
