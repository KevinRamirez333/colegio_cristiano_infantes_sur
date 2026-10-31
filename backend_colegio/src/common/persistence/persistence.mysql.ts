import { createPool } from 'mysql2/promise';

const pool = createPool({
  host: process.env.db_mysql_host,
  user: process.env.db_mysql_user,
  password: process.env.db_mysql_password,
  database: process.env.db_mysql_database,
  port: Number(process.env.db_mysql_port) || 3306,
});

// El servidor (Render) trabaja en UTC; sin esto el CURRENT_TIMESTAMP de la bitácora se
// sellaría con 6 horas de adelanto. Guatemala no tiene horario de verano, por eso el
// desfase fijo '-06:00' es seguro.
pool.pool.on('connection', (conexion) => {
  conexion.query("SET time_zone = '-06:00'");
});

export default pool;
