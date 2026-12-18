// Tapa direcciones de base de datos y los valores de claves en un texto.
export function ocultarSecretos(texto: string, secretos: string[] = []): string {
  let salida = texto.replace(/postgres(ql)?:\/\/\S+/g, "postgresql://[OCULTO]");
  for (const secreto of secretos) {
    if (secreto) salida = salida.split(secreto).join("[OCULTO]");
  }
  return salida;
}
