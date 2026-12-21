// La fecha de la versión vigente de la política de privacidad y los términos.
// Si cambia el texto, se cambia esta fecha: la muestran las dos páginas y se guarda cuando una feriante acepta.
export const VERSION_TERMINOS = "2026-12-21";

// La misma fecha, escrita para leer: "21 de diciembre de 2026". Al mediodía UTC para que ninguna zona horaria la corra de día.
export const ACTUALIZADO_EL = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(`${VERSION_TERMINOS}T12:00:00Z`));

// Responsable de los datos y casilla de contacto (pedidos de borrado, reclamos, consultas).
export const RESPONSABLE = "Augusto German Valoy";
export const EMAIL_CONTACTO = "tuferialive@gmail.com";

// Lo que se le dice a la feriante si intenta abrir su puesto sin tildar la casilla (lo usan la pantalla y el servidor).
export const ERROR_SIN_ACEPTAR = "Para abrir tu puesto tenés que aceptar los términos.";
