// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Borrador, PanelCodigo } from "./panel-codigo";

const DE_VOZ: Borrador = { foto: null, precio: 800000, palabra: "ROJO", cantidad: 1, productoId: null, porVoz: true };

function armar(inicial: Borrador) {
  const alLanzar = vi.fn(async () => undefined);
  const alDescartarSolo = vi.fn();
  render(
    <PanelCodigo inicial={inicial} productos={[]} alLanzar={alLanzar} alCerrar={() => undefined} lanzarSoloMs={5000} alDescartarSolo={alDescartarSolo} />,
  );
  return { alLanzar, alDescartarSolo };
}

describe("PanelCodigo: el cartel de la voz se lanza solo", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("con precio y palabra, se lanza solo al terminar la cuenta", async () => {
    const { alLanzar, alDescartarSolo } = armar(DE_VOZ);
    expect(screen.getByRole("timer").textContent).toContain("Se lanza solo en 5");
    await act(async () => { vi.advanceTimersByTime(4900); });
    expect(alLanzar).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(alLanzar).toHaveBeenCalledWith({ ...DE_VOZ, palabra: "ROJO" });
    expect(alDescartarSolo).not.toHaveBeenCalled();
  });

  it("si falta el precio, no lanza: se descarta solo y dice qué faltó", async () => {
    const { alLanzar, alDescartarSolo } = armar({ ...DE_VOZ, precio: null });
    await act(async () => { vi.advanceTimersByTime(5100); });
    expect(alLanzar).not.toHaveBeenCalled();
    expect(alDescartarSolo).toHaveBeenCalledWith("faltó el precio");
  });

  it("si faltan el precio y la palabra, lo dice", async () => {
    const { alDescartarSolo } = armar({ ...DE_VOZ, precio: null, palabra: "" });
    await act(async () => { vi.advanceTimersByTime(5100); });
    expect(alDescartarSolo).toHaveBeenCalledWith("faltaron el precio y la palabra");
  });

  it("si la feriante toca el cartel, la cuenta se frena y lanza ella", async () => {
    const { alLanzar, alDescartarSolo } = armar(DE_VOZ);
    fireEvent.pointerDown(screen.getByLabelText("Precio"));
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(alLanzar).not.toHaveBeenCalled();
    expect(alDescartarSolo).not.toHaveBeenCalled();
    expect(screen.queryByRole("timer")).toBeNull();
  });

  it("si escribe en el cartel, también se frena", async () => {
    const { alLanzar } = armar(DE_VOZ);
    fireEvent.keyDown(screen.getByLabelText("Código"), { key: "A" });
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(alLanzar).not.toHaveBeenCalled();
  });

  it("el cartel de + Código (no viene de la voz) no cuenta", async () => {
    const { alLanzar, alDescartarSolo } = armar({ ...DE_VOZ, porVoz: false });
    expect(screen.queryByRole("timer")).toBeNull();
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(alLanzar).not.toHaveBeenCalled();
    expect(alDescartarSolo).not.toHaveBeenCalled();
  });

  it("si el lanzamiento automático falla, muestra el error y no vuelve a contar", async () => {
    const alLanzar = vi.fn(async () => { throw new Error("Sin conexión."); });
    render(<PanelCodigo inicial={DE_VOZ} productos={[]} alLanzar={alLanzar} alCerrar={() => undefined} lanzarSoloMs={5000} alDescartarSolo={vi.fn()} />);
    await act(async () => { vi.advanceTimersByTime(5100); });
    expect(screen.getByRole("alert").textContent).toBe("Sin conexión.");
    expect(screen.queryByRole("timer")).toBeNull();
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(alLanzar).toHaveBeenCalledTimes(1);
  });
});
