import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { borrarUsuarioPrueba, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import { crearInvitacionPrueba, handleAleatorio, hacerAdmin } from "../helpers/tiendas-prueba";
import { canjearInvitacion } from "@/lib/tiendas/invitacion";

describe("canjearInvitacion: reintento después de un corte", () => {
  let admin: UsuarioPrueba;
  let feriante: UsuarioPrueba;
  let otra: UsuarioPrueba;
  let datos: { token: string; handle: string; name: string; category: string; zone: string; termsVersion: string };

  beforeAll(async () => {
    [admin, feriante, otra] = await Promise.all([
      crearUsuarioPrueba({ nombre: "Admin Reintento" }),
      crearUsuarioPrueba({ nombre: "Feriante Reintento" }),
      crearUsuarioPrueba({ nombre: "Otra Reintento" }),
    ]);
    await hacerAdmin(admin.id);
    datos = {
      token: await crearInvitacionPrueba(admin.id),
      handle: handleAleatorio("reint"),
      name: "Puesto Reintento",
      category: "Ropa",
      zone: "Centro",
      termsVersion: "2026-12-21",
    };
  });

  afterAll(async () => {
    await Promise.all([admin, feriante, otra].filter(Boolean).map((u) => borrarUsuarioPrueba(u.id)));
  });

  it("la misma feriante reintenta y recibe su puesto", async () => {
    const primero = await canjearInvitacion(feriante.cliente, datos);
    const segundo = await canjearInvitacion(feriante.cliente, datos);
    expect(primero.ok && segundo.ok && segundo.storeId === primero.storeId).toBe(true);
  });

  it("otra persona con la invitación ya usada sigue viendo que se usó", async () => {
    expect(await canjearInvitacion(otra.cliente, { ...datos, handle: handleAleatorio() }))
      .toEqual({ ok: false, codigo: "invitacion_usada" });
  });
});
