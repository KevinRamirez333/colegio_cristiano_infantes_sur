// Único lugar del backend donde vive el número de bimestres vigente.
// El CHECK de la BD (calificaciones.bimestre) tiene un techo más holgado
// a propósito: si el colegio pasa a más bimestres, solo se cambia esta constante.
export const TOTAL_BIMESTRES = 4;
