import { describe, expect, it } from 'vitest';
import { textoAlumnoConCodigo, textoEncargadoConDpi, textoEncargadoDeCatalogo } from '@/utils/textoOpciones';

describe('Texto de los selectores de pagos', () => {
  it('muestra al estudiante con su nombre completo y su código', () => {
    const texto = textoAlumnoConCodigo({ id_alumno: 'P7583IET', nombre: 'Adriel Yael', apellido: 'Arévalo Castillo' });

    expect(texto).toBe('Adriel Yael Arévalo Castillo (P7583IET)');
  });

  it('muestra al encargado con su nombre completo y su DPI', () => {
    const texto = textoEncargadoConDpi({ dpi: '1234567891011', nombre: 'Adan Gonzalo', apellido: 'Arevalo Lopez' });

    expect(texto).toBe('Adan Gonzalo Arevalo Lopez (1234567891011)');
  });

  it('distingue a dos estudiantes con el mismo nombre por su código', () => {
    const a = textoAlumnoConCodigo({ id_alumno: 'EST-1', nombre: 'Juan', apellido: 'Pérez' });
    const b = textoAlumnoConCodigo({ id_alumno: 'EST-2', nombre: 'Juan', apellido: 'Pérez' });

    expect(a).not.toBe(b);
  });

  it('distingue a dos encargados con el mismo nombre por su DPI', () => {
    const a = textoEncargadoConDpi({ dpi: '1111111111111', nombre: 'María', apellido: 'Gómez' });
    const b = textoEncargadoConDpi({ dpi: '2222222222222', nombre: 'María', apellido: 'Gómez' });

    expect(a).not.toBe(b);
  });

  it('al elegir un encargado desde un estudiante usa el mismo texto (con DPI) que la lista', () => {
    const catalogo = [{ id_encargado: 7, dpi: '1234567891011', nombre: 'Adan Gonzalo', apellido: 'Arevalo Lopez' }];

    const texto = textoEncargadoDeCatalogo(catalogo, { id_encargado: 7, nombre: 'Adan Gonzalo', apellido: 'Arevalo Lopez' });

    expect(texto).toBe(textoEncargadoConDpi(catalogo[0]!));
  });

  it('si el encargado no está en el catálogo deja solo el nombre', () => {
    const texto = textoEncargadoDeCatalogo([], { id_encargado: 9, nombre: 'Ana', apellido: 'Díaz' });

    expect(texto).toBe('Ana Díaz');
  });
});
