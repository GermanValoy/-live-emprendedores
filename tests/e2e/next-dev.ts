import type { BrowserContext } from "@playwright/test";

/**
 * Con `npm run dev`, Next dibuja sus avisos (el botón "N" y "1 Insight") abajo a la izquierda,
 * justo encima del botón "+ Código" del estudio, y Playwright no lo puede tocar.
 * En la página publicada esos avisos no existen: en las pruebas se esconden.
 */
export async function ocultarAvisosDeNext(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const estilo = document.createElement("style");
    estilo.textContent = "nextjs-portal { display: none !important; }";
    document.addEventListener("DOMContentLoaded", () => document.head.append(estilo));
  });
}
