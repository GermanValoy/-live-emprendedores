import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CAMPOS_VIVO } from "@/lib/vivos/tipos";
import { borrarUsuarioPrueba, clienteAnonimo, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import { borrarVivosDeTienda, crearTiendaPrueba, crearTransmisionPrueba } from "../helpers/tiendas-prueba";

/** Columnas internas de `live_sessions` que nadie lee desde el navegador. */
const OCULTAS = ["device_id", "ended_by", "signal_count", "signal_window_start"] as const;

describe("columnas del vivo", () => {
  let mica: UsuarioPrueba;
  let compradora: UsuarioPrueba;
  let tienda: { id: string; handle: string };
  let vivo: string;
  const dispositivo = crypto.randomUUID();

  const senal = () =>
    mica.cliente.rpc("senal_vivo", {
      p_vivo: vivo, p_device: dispositivo, p_fuera: false, p_silenciada: false, p_mirando: 0,
    });

  beforeAll(async () => {
    [mica, compradora] = await Promise.all([
      crearUsuarioPrueba({ nombre: "Mica Columnas" }),
      crearUsuarioPrueba({ nombre: "Compradora Columnas" }),
    ]);
    tienda = await crearTiendaPrueba(mica);
    await crearTransmisionPrueba(tienda.id);
    const { data, error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: dispositivo });
    if (error) throw error;
    vivo = data as string;
  });

  afterAll(async () => {
    if (tienda) await borrarVivosDeTienda(tienda.id);
    await Promise.all([mica, compradora].filter(Boolean).map((u) => borrarUsuarioPrueba(u.id)));
  });

  it("tiempo real: el cambio llega a un visitante sin las columnas internas", async () => {
    const visitante = clienteAnonimo();
    const recibidos: Record<string, unknown>[] = [];
    const canal = visitante.channel(`columnas-vivo-${vivo}`);
    await new Promise<void>((ok, mal) => {
      canal
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "live_sessions", filter: `id=eq.${vivo}` },
          (p) => recibidos.push(p.new as Record<string, unknown>))
        .subscribe((estado) => {
          if (estado === "SUBSCRIBED") ok();
          if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT") mal(new Error(estado));
        });
    });
    try {
      // Como en el chat: se manda una señal tras otra hasta que una llega (el canal tarda en escuchar).
      for (let i = 0; i < 6 && recibidos.length === 0; i++) {
        const { error } = await senal();
        if (error) throw error;
        const limite = Date.now() + 2500;
        while (recibidos.length === 0 && Date.now() < limite) await new Promise((r) => setTimeout(r, 100));
      }
      const recibido = recibidos[0];
      expect(recibido).toBeDefined();
      expect(recibido).not.toHaveProperty("device_id");
      expect(recibido).not.toHaveProperty("ended_by");
      expect(recibido).not.toHaveProperty("signal_count");
      expect(recibido).not.toHaveProperty("signal_window_start");
      expect(recibido).toHaveProperty("last_signal_at");
    } finally {
      await visitante.removeChannel(canal);
    }
  }, 40_000);

  it.each([
    ["un visitante", () => clienteAnonimo()],
    ["una compradora con sesión", () => compradora.cliente],
  ])("%s no lee las columnas internas, sí las públicas", async (_quien, cliente) => {
    for (const columna of OCULTAS) {
      const { error } = await cliente().from("live_sessions").select(columna).eq("id", vivo);
      expect(error, columna).not.toBeNull();
    }
    const { data, error } = await cliente().from("live_sessions").select(CAMPOS_VIVO).eq("id", vivo);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("vivo_es_de_este_celular: solo la dueña con el celular con que abrió", async () => {
    const pregunta = (u: UsuarioPrueba, device: string) =>
      u.cliente.rpc("vivo_es_de_este_celular", { p_vivo: vivo, p_device: device });
    expect(await pregunta(mica, dispositivo)).toMatchObject({ data: true, error: null });
    expect(await pregunta(mica, crypto.randomUUID())).toMatchObject({ data: false, error: null });
    expect(await pregunta(compradora, dispositivo)).toMatchObject({ data: false, error: null });
    const inexistente = await mica.cliente.rpc("vivo_es_de_este_celular", {
      p_vivo: crypto.randomUUID(), p_device: dispositivo,
    });
    expect(inexistente).toMatchObject({ data: false, error: null });
  });
});
