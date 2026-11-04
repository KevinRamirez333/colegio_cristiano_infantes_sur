import { describe, expect, it } from 'vitest';
import { InscripcionService } from '../../src/services/inscripcion.service';
import { fechaHoy } from '../../src/common/utils/fechaHoy';

// Resta días a una fecha 'YYYY-MM-DD' sin depender de la zona horaria de quien corre la prueba.
function haceDias(dias: number): string {
  const fecha = new Date(`${fechaHoy()}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() - dias);
  return fecha.toISOString().slice(0, 10);
}

const infoAutor = { id_usuario: 1 } as any;

describe('Asignación de estudiantes: la fecha admite hasta 3 días de atraso', () => {
  // La fecha se valida antes de consultar nada, por eso no hacen falta repositorios reales.
  const servicio = new InscripcionService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);

  it('rechaza una fecha futura', async () => {
    await expect(servicio.crearInscripcion('A001', 1, haceDias(-1), infoAutor, 'motivo')).rejects.toThrow(
      'La fecha de la asignación no puede ser futura',
    );
  });

  it('rechaza una fecha con más de 3 días de atraso', async () => {
    await expect(servicio.crearInscripcion('A001', 1, haceDias(4), infoAutor, 'motivo')).rejects.toThrow(
      'La fecha de la asignación no puede ser anterior a 3 días',
    );
  });

  it('exige el motivo cuando la fecha no es hoy', async () => {
    await expect(servicio.crearInscripcion('A001', 1, haceDias(2), infoAutor, '')).rejects.toThrow(
      'motivo para registrar la asignación',
    );
  });

  it('con la fecha de hoy no pide motivo y pasa a las demás validaciones', async () => {
    // Llega hasta consultar el ciclo escolar (que aquí no existe): la fecha ya no es el problema.
    await expect(servicio.crearInscripcion('A001', 1, fechaHoy(), infoAutor)).rejects.not.toThrow(
      /fecha de la asignación|motivo/,
    );
  });
});
