import type { BrowserContext } from "@playwright/test";

/**
 * Con `npm run dev`, Next dibuja sus avisos abajo a la izquierda, justo encima del "+ Código" del estudio,
 * y Playwright no lo puede tocar. `devIndicators: false` (next.config.ts) saca el botón "N", pero no la
 * píldora de avisos ("1 Insight"): con la voz falsa (context.route) Chrome pide sin caché y Next avisa que
 * la página se dibujó sin caché. En la página publicada esos avisos no existen: en las pruebas se esconden.
 */
export async function ocultarAvisosDeNext(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const estilo = document.createElement("style");
    estilo.textContent = "nextjs-portal { display: none !important; }";
    document.addEventListener("DOMContentLoaded", () => document.head.append(estilo));
  });
}
