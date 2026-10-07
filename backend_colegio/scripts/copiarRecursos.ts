// Copia los recursos estáticos (por ejemplo el logo de los reportes PDF) de src/assets a
// dist/assets. Se ejecuta al final de `npm run build`, porque el compilador (tsc) solo
// convierte los archivos .ts a .js y no copia imágenes: sin este paso, la carpeta dist
// (la que se ejecuta en Render) quedaría sin el logo.
import fs from 'fs';
import path from 'path';

const carpetaOrigen = path.join(__dirname, '..', 'src', 'assets');
const carpetaDestino = path.join(__dirname, '..', 'dist', 'assets');

fs.cpSync(carpetaOrigen, carpetaDestino, { recursive: true });
console.log('Recursos copiados a dist/assets');
