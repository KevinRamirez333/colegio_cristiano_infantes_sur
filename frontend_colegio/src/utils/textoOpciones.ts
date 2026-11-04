// Texto con el que se muestra y se busca a una persona en los selectores de pagos. Incluye
// el código (estudiante) o el DPI (encargado) para distinguir a personas con el mismo
// nombre: el buscador resuelve la opción elegida por coincidencia exacta de este texto.
interface PersonaConNombre {
  nombre: string;
  apellido: string;
}

// Ej.: "Adriel Yael Arévalo Castillo (P7583IET)"
export function textoAlumnoConCodigo(alumno: PersonaConNombre & { id_alumno: string }): string {
  return `${alumno.nombre} ${alumno.apellido} (${alumno.id_alumno})`;
}

// Ej.: "Adan Gonzalo Arevalo Lopez (1234567891011)"
export function textoEncargadoConDpi(encargado: PersonaConNombre & { dpi: string }): string {
  return `${encargado.nombre} ${encargado.apellido} (${encargado.dpi})`;
}

// Los encargados que llegan de un estudiante (GET /alumnos/:id/encargados) no traen el DPI;
// se busca el mismo encargado en el catálogo para que su texto coincida exactamente con el
// de la lista y el buscador lo reconozca. Si no está en el catálogo se deja solo el nombre.
export function textoEncargadoDeCatalogo(
  catalogo: (PersonaConNombre & { id_encargado: number; dpi: string })[],
  encargado: PersonaConNombre & { id_encargado: number },
): string {
  const completo = catalogo.find((e) => e.id_encargado === encargado.id_encargado);
  return completo ? textoEncargadoConDpi(completo) : `${encargado.nombre} ${encargado.apellido}`;
}
