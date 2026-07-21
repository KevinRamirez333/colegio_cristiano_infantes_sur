export interface AutenticacionServiceInterface {
  login(
    nombre_usuario: string,
    password: string,
  ): Promise<{ message: string; token: string } | null>;
}
