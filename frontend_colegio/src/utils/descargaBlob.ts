/** Utilidades para descargar archivos (ej. reportes PDF) que el backend devuelve como
 *  blob (datos binarios en memoria, no una URL), usado por las pantallas que piden el
 *  reporte con api.get(..., { responseType: 'blob' }). */

// El backend manda el nombre del archivo en el header HTTP "Content-Disposition"
// (ej. `attachment; filename="reporte-uniformes-2026-01-01_a_2026-01-31.pdf"`).
// Axios entrega ese header completo como string; esta función saca solo el nombre
// de archivo de ahí. Si el header no viene, devuelve null y quien la llame debe
// usar un nombre por defecto.
export function extraerNombreArchivo(cabeceraDisposicion?: string | null): string | null {
  if (!cabeceraDisposicion) return null;
  const coincidencia = cabeceraDisposicion.match(/filename="?([^";]+)"?/i);
  return coincidencia?.[1]?.trim() || null;
}

// Limpia una parte de texto (ej. un nombre de grado o de docente) para usarla dentro de
// un nombre de archivo: quita tildes, cambia espacios por guiones y descarta cualquier
// carácter que no sea letra/número/guion. No fuerza minúsculas: quien la llame decide
// (un catálogo normalizado como grados ya viene en minúsculas; un nombre de persona
// como el de un docente se deja tal cual venga).
export function sanearParteNombreArchivo(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^A-Za-z0-9_-]/g, '');
}

// Un Blob es el archivo ya recibido en memoria, pero el navegador no puede
// "descargarlo" directo porque no tiene una URL. Este helper: crea una URL
// temporal apuntando a ese Blob, simula un clic en un <a download> invisible
// (eso fuerza la descarga en vez de navegar), y libera la URL temporal al final
// porque ya no se necesita.
export function descargarBlob(blob: Blob, nombreArchivo: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

// Cuando la petición usa responseType: 'blob', ese responseType aplica a TODA la
// respuesta, incluyendo los errores: si el backend responde 400 con JSON
// ({ message: '...' }), axios igual entrega error.response.data como Blob, no
// como el objeto ya parseado. Por eso err.response?.data?.message no funciona
// aquí. Esta función detecta ese caso, lee el Blob como texto y lo parsea a JSON
// para poder sacar el mensaje real; si algo falla (o el error no trae un Blob),
// devuelve el mensaje por defecto.
export async function obtenerMensajeErrorDeBlob(error: any, mensajePorDefecto: string): Promise<string> {
  const datos = error?.response?.data;
  if (datos instanceof Blob) {
    try {
      const texto = await datos.text();
      const json = JSON.parse(texto);
      return json.message ?? mensajePorDefecto;
    } catch {
      return mensajePorDefecto;
    }
  }
  return error?.response?.data?.message ?? mensajePorDefecto;
}
