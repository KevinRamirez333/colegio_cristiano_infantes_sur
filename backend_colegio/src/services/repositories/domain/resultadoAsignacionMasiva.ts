export interface OmitidaAsignacionMasiva {
  id_materia?: number;
  materia?: string;
  id_grado?: number;
  grado?: string;
  id_seccion?: number;
  seccion?: string;
  motivo: string;
}

export interface ResultadoAsignacionMasiva {
  creadas: number;
  omitidas: OmitidaAsignacionMasiva[];
}
