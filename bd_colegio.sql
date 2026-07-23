create database colegio;
use colegio;

-- Tipo general del empleado
CREATE TABLE tipos_empleado (
    id_tipo  INT AUTO_INCREMENT,
    nombre   VARCHAR(50) NOT NULL,   -- Administrativo | Docente | Operativo
    estado   BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_tipo_empleado PRIMARY KEY (id_tipo),
    CONSTRAINT uq_tipo_empleado UNIQUE (nombre)
);

-- Cargo específico del empleado
CREATE TABLE cargos (
    id_cargo INT AUTO_INCREMENT,
    nombre   VARCHAR(50) NOT NULL,   -- Director | Subdirector | Secretario | Contador | Docente | Conserje | Guardián | Piloto …
    estado   BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_cargo PRIMARY KEY (id_cargo),
    CONSTRAINT uq_cargo UNIQUE (nombre)
);


-- Requerimiento 21: Gestión de personal
CREATE TABLE empleados (
    id_empleado   INT AUTO_INCREMENT,
    id_tipo       INT          NOT NULL,    -- FK → tipos_empleado
    id_cargo      INT          NOT NULL,    -- FK → cargos
    nombre        VARCHAR(100) NOT NULL,
    apellido      VARCHAR(100) NOT NULL,
    dpi           VARCHAR(20)  UNIQUE,
    nit           VARCHAR(20),
    fecha_ingreso DATE,
    salario_base  DECIMAL(12,2) NOT NULL DEFAULT 0,
    -- BOOLEAN (no ENUM) para mantener el mismo tipo de "estado" que roles,
    -- permisos, usuarios y usuario_permiso (1 = activo, 0 = inactivo).
    estado        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_empleado       PRIMARY KEY (id_empleado),
    CONSTRAINT fk_emp_tipo       FOREIGN KEY (id_tipo)  REFERENCES tipos_empleado(id_tipo),
    CONSTRAINT fk_emp_cargo      FOREIGN KEY (id_cargo) REFERENCES cargos(id_cargo)
);
-- Tabla auxiliar: sello que identifica a un empleado como catedrático
-- Patrón: herencia por tabla auxiliar.  Solo los empleados de tipo 'Docente'
-- deben tener registro aquí.  Permite que asignaciones y recepción referencien
-- exclusivamente a docentes sin aceptar por error a personal operativo.
-- Si en el futuro los docentes necesitan atributos propios (título, especialidad)
-- se agregan aquí sin afectar la tabla empleados.


CREATE TABLE catedraticos (
    id_empleado INT NOT NULL,
    CONSTRAINT pk_catedratico  PRIMARY KEY (id_empleado),
    CONSTRAINT fk_cat_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
);

-- catedraticos ya existía sin `estado` (creada antes de decidir no eliminar
-- físicamente la marca de catedrático); se agrega la columna aparte, igual
-- que permisos/usuario_permiso.
ALTER TABLE catedraticos
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE roles (
    id_rol      INT AUTO_INCREMENT,
    nombre      VARCHAR(50)  NOT NULL unique,
    descripcion VARCHAR(150),
    estado      BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_rol PRIMARY KEY (id_rol)
);


CREATE TABLE usuarios (
    id_usuario    INT AUTO_INCREMENT,
    id_empleado   INT          NOT NULL,
    nombre_usuario      VARCHAR(50)  NOT NULL UNIQUE,
    email VARCHAR(255),
    password_hash VARCHAR(255) NOT NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_usuario      PRIMARY KEY (id_usuario),
    CONSTRAINT fk_usu_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado),
    CONSTRAINT uq_usu_empleado UNIQUE (id_empleado)   -- un empleado → un usuario
);

CREATE TABLE usuario_rol (
    id_usuario INT NOT NULL,
    id_rol     INT NOT NULL,
    CONSTRAINT pk_usuario_rol PRIMARY KEY (id_usuario, id_rol),
    CONSTRAINT fk_ur_usuario  FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
    CONSTRAINT fk_ur_rol      FOREIGN KEY (id_rol)     REFERENCES roles(id_rol)
);
CREATE TABLE permisos (
    id_permiso INT AUTO_INCREMENT,
    codigo VARCHAR(50) NOT NULL,
    modulo VARCHAR(50) NOT NULL,
    accion VARCHAR(50) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255),

    CONSTRAINT pk_permiso PRIMARY KEY (id_permiso),
    CONSTRAINT uq_permiso_codigo UNIQUE (codigo)
);
-- ================================================
-- Permisos: modulo + accion únicos
-- ================================================
-- El control de acceso del frontend (permisos.service.ts) verifica el permiso
-- efectivo de un usuario por la pareja (modulo, accion), no por `codigo`
-- (ese es solo una etiqueta legible para la pantalla de gestión de permisos).
-- Sin esta restricción, dos permisos con distinto `codigo` pero el mismo
-- (modulo, accion) otorgarían exactamente el mismo acceso funcional, lo cual
-- sería una duplicación confusa e involuntaria. Se agrega para que la base
-- de datos rechace esa situación desde el origen.
ALTER TABLE permisos
    ADD CONSTRAINT uq_permiso_modulo_accion UNIQUE (modulo, accion);
    
CREATE TABLE rol_permiso (
    id_rol INT NOT NULL,
    id_permiso INT NOT NULL,

    CONSTRAINT pk_rol_permiso PRIMARY KEY(id_rol,id_permiso),

    CONSTRAINT fk_rp_rol
        FOREIGN KEY(id_rol)
        REFERENCES roles(id_rol),

    CONSTRAINT fk_rp_permiso
        FOREIGN KEY(id_permiso)
        REFERENCES permisos(id_permiso)
);
-- ================================================
-- Módulo de Permisos: estado y excepciones por usuario
-- ================================================

-- Los permisos ahora pueden activarse/desactivarse sin eliminarse físicamente
ALTER TABLE permisos
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;
-- Excepciones individuales de permisos por usuario. `permitido` indica qué
-- otorga la excepción (conceder o revocar un permiso puntual); `estado`
-- indica si la excepción está vigente o no (no se elimina físicamente,
-- se desactiva, igual que roles/usuarios/permisos).
CREATE TABLE usuario_permiso (
    id_usuario INT NOT NULL,
    id_permiso INT NOT NULL,
    permitido  BOOLEAN NOT NULL DEFAULT TRUE,
    estado     BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT pk_usuario_permiso PRIMARY KEY (id_usuario, id_permiso),

    CONSTRAINT fk_up_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),

    CONSTRAINT fk_up_permiso
        FOREIGN KEY (id_permiso) REFERENCES permisos(id_permiso)
);

-- usuario_permiso ya existía sin `estado` (creada antes de decidir no
-- eliminar físicamente las excepciones); se agrega la columna aparte.
ALTER TABLE usuario_permiso
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;


insert into tipos_empleado (nombre) values ('ADMINISTRATIVO');
insert into cargos (nombre) values ('DOCENTE');

-- ================================================
-- Permisos: módulos Cargos, Tipos de Empleado y Empleados
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('CARGOS.VER', 'Cargos', 'Ver', 'Ver_Cargos', 'Permite ver el listado de cargos.'),
('CARGOS.CREAR', 'Cargos', 'Crear', 'Crear_Cargos', 'Permite crear cargos.'),
('CARGOS.EDITAR', 'Cargos', 'Editar', 'Editar_Cargos', 'Permite editar cargos.'),
('CARGOS.ACTIVAR', 'Cargos', 'Activar', 'Activar_Cargos', 'Permite activar cargos.'),
('CARGOS.DESACTIVAR', 'Cargos', 'Desactivar', 'Desactivar_Cargos', 'Permite desactivar cargos.'),

('TIPOS_EMPLEADO.VER', 'Tipos de Empleado', 'Ver', 'Ver_TiposEmpleado', 'Permite ver el listado de tipos de empleado.'),
('TIPOS_EMPLEADO.CREAR', 'Tipos de Empleado', 'Crear', 'Crear_TiposEmpleado', 'Permite crear tipos de empleado.'),
('TIPOS_EMPLEADO.EDITAR', 'Tipos de Empleado', 'Editar', 'Editar_TiposEmpleado', 'Permite editar tipos de empleado.'),
('TIPOS_EMPLEADO.ACTIVAR', 'Tipos de Empleado', 'Activar', 'Activar_TiposEmpleado', 'Permite activar tipos de empleado.'),
('TIPOS_EMPLEADO.DESACTIVAR', 'Tipos de Empleado', 'Desactivar', 'Desactivar_TiposEmpleado', 'Permite desactivar tipos de empleado.'),

('EMPLEADOS.VER', 'Empleados', 'Ver', 'Ver_Empleados', 'Permite ver el listado de empleados.'),
('EMPLEADOS.CREAR', 'Empleados', 'Crear', 'Crear_Empleados', 'Permite crear empleados.'),
('EMPLEADOS.EDITAR', 'Empleados', 'Editar', 'Editar_Empleados', 'Permite editar empleados.'),
('EMPLEADOS.ACTIVAR', 'Empleados', 'Activar', 'Activar_Empleados', 'Permite activar empleados.'),
('EMPLEADOS.DESACTIVAR', 'Empleados', 'Desactivar', 'Desactivar_Empleados', 'Permite desactivar empleados.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Cargos', 'Tipos de Empleado', 'Empleados')
where r.nombre = 'ADMINISTRADOR';
insert into empleados (id_tipo, id_cargo,nombre, apellido,dpi,nit,fecha_ingreso,salario_base) values
(1,1,'Kevin', 'Ramirez', '3209506460502', '111037338', '2026-06-29', '3500');


insert into empleados (id_tipo, id_cargo,nombre, apellido,dpi,nit,fecha_ingreso,salario_base) values
(1,1,'Jose', 'Lopez', '3209506460503', '111037339', '2026-07-09', '3500');
select * from empleados;
select * from usuarios;

select * from usuarios;

-- ================================================
-- Vinculación many-to-many: Tipos de Empleado <-> Cargos
-- ================================================
-- Igual que usuario_permiso, no se elimina físicamente el vínculo al
-- "quitar" un cargo desde el frontend: "quitar" solo pone estado = 0, y
-- se puede reactivar (INSERT ... ON DUPLICATE KEY UPDATE estado = 1) sin
-- volver a buscarlo.
CREATE TABLE tipo_empleado_cargo (
    id_tipo  INT NOT NULL,
    id_cargo INT NOT NULL,
    estado   BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT pk_tipo_empleado_cargo PRIMARY KEY (id_tipo, id_cargo),
    CONSTRAINT fk_tec_tipo  FOREIGN KEY (id_tipo)  REFERENCES tipos_empleado(id_tipo),
    CONSTRAINT fk_tec_cargo FOREIGN KEY (id_cargo) REFERENCES cargos(id_cargo)
);

INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('TIPOS_EMPLEADO.GESTIONAR.CARGOS', 'Tipos de Empleado', 'Gestionar cargos',
 'GestionarCargos_TiposEmpleado', 'Permite ver y vincular los cargos de un tipo de empleado.');

-- Se otorga al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso from roles r
join permisos p on p.codigo = 'TIPOS_EMPLEADO.GESTIONAR.CARGOS'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Catedraticos
-- ================================================
-- Sin Crear ni Editar: un catedrático no se crea directo, se marca/desmarca
-- desde su propio registro de empleado.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('CATEDRATICOS.VER', 'Catedraticos', 'Ver', 'Ver_Catedraticos', 'Permite ver el listado de catedráticos.'),
('CATEDRATICOS.ACTIVAR', 'Catedraticos', 'Activar', 'Activar_Catedraticos', 'Permite marcar a un empleado como catedrático.'),
('CATEDRATICOS.DESACTIVAR', 'Catedraticos', 'Desactivar', 'Desactivar_Catedraticos', 'Permite desmarcar a un empleado como catedrático.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Catedraticos'
where r.nombre = 'ADMINISTRADOR';






