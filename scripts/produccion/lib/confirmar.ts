import { createInterface } from "node:readline/promises";

export function coincide(respuesta: string, esperado: string): boolean {
  return respuesta.trim() === esperado;
}

// Pregunta por consola y pide escribir la palabra exacta.
export async function confirmar(pregunta: string, esperado: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const respuesta = await rl.question(`${pregunta} `);
    return coincide(respuesta, esperado);
  } finally {
    rl.close();
  }
}
