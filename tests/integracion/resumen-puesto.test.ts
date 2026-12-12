import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resumenPuesto } from "@/lib/tiendas/datos";
import { borrarUsuarioPrueba, clienteAdmin, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import {
  borrarCodigosDeTienda, borrarVivosDeTienda, crearTiendaPrueba, crearTransmisionPrueba, lanzarPrueba, reclamarPrueba,
} from "../helpers/tiendas-prueba";

describe("resumenPuesto", () => {
  let mica: UsuarioPrueba;
  let caro: UsuarioPrueba;
  let luz: UsuarioPrueba;
  let tienda: { id: string; handle: string };

  beforeAll(async () => {
    [mica, caro, luz] = await Promise.all([
      crearUsuarioPrueba({ nombre: "Mica Resumen" }),
      crearUsuarioPrueba({ nombre: "Caro Resumen" }),
      crearUsuarioPrueba({ nombre: "Luz Resumen" }),
    ]);
    tienda = await crearTiendaPrueba(mica, { conProducto: true });
    await crearTransmisionPrueba(tienda.id);
    const { data, error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    const vivo = data as string;
    const admin = clienteAdmin();
    const rojo = await lanzarPrueba(mica.cliente, vivo, "rojo");
    const ganoCaro = await reclamarPrueba(caro.id, rojo.id, "Caro R.");
    const pagado = await admin.from("orders").update({ status: "pagado" }).eq("id", ganoCaro.pedido as string);
    if (pagado.error) throw pagado.error;
    const seguir = await caro.cliente.from("follows").insert({ user_id: caro.id, store_id: tienda.id });
    if (seguir.error) throw seguir.error;
  }, 60_000);

  afterAll(async () => {
    if (tienda) {
      await borrarCodigosDeTienda(tienda.id);
      await borrarVivosDeTienda(tienda.id);
    }
    await Promise.all([mica, caro, luz].filter(Boolean).map((u) => borrarUsuarioPrueba(u.id)));
  }, 60_000);

  it("cuenta productos, prendas vendidas y pagos para revisar, y las seguidoras reales", async () => {
    expect(await resumenPuesto(mica.cliente, tienda.id)).toEqual({
      seguidoras: 1, vendidas: 1, pagosParaRevisar: 0, productos: 1,
    });
  });

  it("suma como pagos para revisar los informados y los en revisión", async () => {
    const admin = clienteAdmin();
    const { data: pedido, error } = await admin.from("orders").select("id").eq("store_id", tienda.id).single();
    if (error) throw error;
    const actualizar = await admin.from("orders").update({ status: "pago_informado" }).eq("id", pedido.id);
    if (actualizar.error) throw actualizar.error;
    const r = await resumenPuesto(mica.cliente, tienda.id);
    expect(r.pagosParaRevisar).toBe(1);
    expect(r.vendidas).toBe(0);
    await admin.from("orders").update({ status: "en_revision" }).eq("id", pedido.id);
    expect((await resumenPuesto(mica.cliente, tienda.id)).pagosParaRevisar).toBe(1);
  });
});
