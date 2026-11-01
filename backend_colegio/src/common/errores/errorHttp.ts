// Error de negocio que ya sabe con qué código HTTP debe responderse. Los servicios lanzan las
// subclases (ErrorValidacion, ErrorNoEncontrado, ErrorConflicto) y responderError() las traduce.
// El mensaje está escrito para el usuario, igual que en los `new Error(...)` normales.
export class ErrorHttp extends Error {
  constructor(
    mensaje: string,
    // `public readonly` crea el atributo this.estado y lo llena con el valor recibido;
    // readonly evita que se cambie después de crear el error.
    public readonly estado: number,
  ) {
    // super(...) llama al constructor de la clase padre (Error) y le pasa el mensaje, que así
    // queda disponible como this.message. Es obligatorio llamarlo antes de usar `this`.
    super(mensaje);
    // new.target es la clase con la que se creó el error (ej. ErrorNoEncontrado), no ErrorHttp.
    // Así el nombre del error aparece correcto en los logs en vez de decir siempre "Error".
    this.name = new.target.name;
  }
}
