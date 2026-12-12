import { describe, expect, it } from "vitest";
import { mensajesVisibles } from "./visibles";

type M = { id: string; estado: "ok" | "pendiente" | "error" };
const ok = (id: string): M => ({ id, estado: "ok" });
const ids = (lista: M[]) => lista.map((m) => m.id);

describe("mensajesVisibles", () => {
  it("con pocos mensajes, se ven todos", () => {
    expect(ids(mensajesVisibles([ok("a"), ok("b")], 3))).toEqual(["a", "b"]);
  });
  it("se ven los 3 más nuevos, en orden", () => {
    expect(ids(mensajesVisibles([ok("a"), ok("b"), ok("c"), ok("d"), ok("e")], 3))).toEqual(["c", "d", "e"]);
  });
  it("el propio que falló no se pierde aunque lleguen 3 más nuevos", () => {
    const lista = [ok("a"), { id: "fallo", estado: "error" as const }, ok("b"), ok("c"), ok("d")];
    expect(ids(mensajesVisibles(lista, 3))).toEqual(["fallo", "c", "d"]);
  });
  it("el que se está enviando tampoco", () => {
    const lista = [{ id: "envio", estado: "pendiente" as const }, ok("a"), ok("b"), ok("c")];
    expect(ids(mensajesVisibles(lista, 3))).toEqual(["envio", "b", "c"]);
  });
  it("si hay más pendientes o fallidos que lugar, se ven todos ellos", () => {
    const lista = [
      { id: "e1", estado: "error" as const }, ok("a"),
      { id: "e2", estado: "error" as const }, { id: "p1", estado: "pendiente" as const },
      { id: "p2", estado: "pendiente" as const }, ok("b"),
    ];
    expect(ids(mensajesVisibles(lista, 3))).toEqual(["e1", "e2", "p1", "p2"]);
  });
  it("lista vacía", () => {
    expect(mensajesVisibles([], 3)).toEqual([]);
  });
});
