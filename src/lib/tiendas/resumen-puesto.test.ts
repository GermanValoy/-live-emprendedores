import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { resumenPuesto } from "./datos";

type Resultado = { count: number | null; error: Error | null };

/** Cliente falso: toda la cadena select/eq/in termina en una promesa con el resultado de esa tabla. */
function clienteFalso(porTabla: Record<string, Resultado>) {
  return {
    from(tabla: string) {
      const cadena: Record<string, unknown> = {};
      const resultado = Promise.resolve(porTabla[tabla]);
      for (const metodo of ["select", "eq", "in"]) cadena[metodo] = () => cadena;
      cadena.then = resultado.then.bind(resultado);
      return cadena;
    },
    rpc: async () => ({ data: 2, error: null }),
  } as unknown as SupabaseClient;
}

describe("resumenPuesto", () => {
  it("una cuenta que falla queda en null, no en 0", async () => {
    const cliente = clienteFalso({
      orders: { count: null, error: new Error("x") },
      products: { count: 3, error: null },
    });
    const r = await resumenPuesto(cliente, "tienda-1");
    expect(r).toEqual({ seguidoras: 2, vendidas: null, pagosParaRevisar: null, productos: 3 });
  });
});
