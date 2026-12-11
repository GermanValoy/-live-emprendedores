/** Clave de localStorage donde se guarda el día (AAAA-MM-DD) en que ya se mostró la apertura. */
export const CLAVE_APERTURA = "tfl-apertura";

const ZONA = "America/Argentina/Tucuman";

/** Fecha de hoy como "AAAA-MM-DD" en la zona de Tucumán (el día cambia a medianoche de allá, no de UTC). */
export function hoyEnTucuman(ahora: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ahora);
  const dato = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${dato("year")}-${dato("month")}-${dato("day")}`;
}

/** La apertura sale una vez por día, y nunca con automatización ni si se pidió reducir el movimiento. */
export function debeMostrarApertura({
  guardado,
  hoy,
  webdriver,
  reducirMovimiento,
}: {
  guardado: string | null;
  hoy: string;
  webdriver: boolean;
  reducirMovimiento: boolean;
}): boolean {
  if (webdriver || reducirMovimiento) return false;
  return guardado !== hoy;
}
