import { CicloEscolarRepository } from '../../services/repositories/cicloEscolar.repository';

// Varias pantallas (precios de inscripción, asignación de secciones, control de
// mensualidades) ya no le piden al frontend que elija o muestre el ciclo escolar:
// como solo puede haber un ciclo activo a la vez, si no llega un id_ciclo explícito
// se resuelve aquí mismo contra la BD, en vez de repetir esta misma consulta en
// cada controller/service.
export async function resolverIdCicloActivo(
  cicloEscolarRepository: CicloEscolarRepository,
  idCiclo?: number | null,
): Promise<number> {
  if (idCiclo) {
    return idCiclo;
  }
  const cicloActivo = await cicloEscolarRepository.obtenerCicloActivo();
  if (!cicloActivo) {
    throw new Error('No hay un ciclo escolar activo');
  }
  return cicloActivo.id_ciclo as number;
}
