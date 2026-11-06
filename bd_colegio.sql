create database colegio;
use colegio;
CREATE TABLE ciclo_escolar (
    id_ciclo    INT AUTO_INCREMENT,
    anio        INT          NOT NULL,
    descripcion VARCHAR(100),
    fecha_inicio DATE        NOT NULL,
    fecha_fin    DATE        NOT NULL,
    -- BOOLEAN (no ENUM) para seguir el mismo patrón de `estado` que el resto
    -- del sistema (roles, permisos, empleados, planillas, ...): TRUE = activo,
    -- FALSE = cerrado. Solo puede haber un ciclo activo a la vez; eso lo
    -- garantiza el backend (al activar/reabrir uno, cierra los demás), no una
    -- restricción de la tabla.
    estado       BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_ciclo PRIMARY KEY (id_ciclo),
    CONSTRAINT uq_anio  UNIQUE (anio)
);
select * from permisos;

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
    dpi           VARCHAR(20)  NOT NULL UNIQUE,
    nit           VARCHAR(20)  UNIQUE,
    direccion     VARCHAR(200) NOT NULL DEFAULT '',
    telefono      VARCHAR(20)  NOT NULL DEFAULT '',
    fecha_ingreso DATE NOT NULL,
    salario_base  DECIMAL(12,2) NOT NULL DEFAULT 0,
    -- BOOLEAN (no ENUM) para mantener el mismo tipo de "estado" que roles,
    -- permisos, usuarios y usuario_permiso (1 = activo, 0 = inactivo).
    estado        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_empleado       PRIMARY KEY (id_empleado),
    CONSTRAINT fk_emp_tipo       FOREIGN KEY (id_tipo)  REFERENCES tipos_empleado(id_tipo),
    CONSTRAINT fk_emp_cargo      FOREIGN KEY (id_cargo) REFERENCES cargos(id_cargo),
    -- Formato exigido en frontend/backend, reforzado aquí (ver sección
    -- "Empleados y Encargados: formato de teléfono/dpi/nit" más abajo).
    CONSTRAINT chk_empleado_telefono CHECK (telefono REGEXP '^[0-9]{8}$'),
    CONSTRAINT chk_empleado_dpi      CHECK (dpi REGEXP '^[0-9]{13}$'),
    CONSTRAINT chk_empleado_nit      CHECK (nit IS NULL OR nit REGEXP '^[0-9]+$')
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
-- Requerimiento 22: Salarios de empleados
CREATE TABLE planillas (
    id_planilla INT AUTO_INCREMENT,
    id_ciclo    INT    NOT NULL,
    mes         TINYINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    anio        INT    NOT NULL,
    fecha_pago  DATE   NOT NULL,
    CONSTRAINT pk_planilla   PRIMARY KEY (id_planilla),
    CONSTRAINT fk_plan_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT uq_planilla   UNIQUE (id_ciclo, mes, anio)
);

CREATE TABLE detalle_planilla (
    id_detalle      INT AUTO_INCREMENT,
    id_planilla     INT          NOT NULL,
    id_empleado     INT          NOT NULL,
    salario_base    DECIMAL(12,2) NOT NULL,
    adelantos       DECIMAL(12,2) NOT NULL DEFAULT 0,
    salario_liquido DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_det_planilla  PRIMARY KEY (id_detalle),
    CONSTRAINT fk_dp_planilla   FOREIGN KEY (id_planilla) REFERENCES planillas(id_planilla),
    CONSTRAINT fk_dp_empleado   FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
);

-- planillas ya existía sin `estado` (creada antes de decidir no eliminar
-- físicamente los registros); se agrega la columna aparte, igual que
-- roles/permisos/empleados, para poder anular una planilla sin borrarla.
ALTER TABLE planillas
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- Requerimiento 23: Gestión de adelantos
-- estado incluye 'anulado' como tercer estado del ciclo de vida (no un simple
-- activo/inactivo booleano): una vez anulado no es reversible, a diferencia
-- de 'descontado' que tampoco vuelve a 'pendiente' pero sí se alcanza de
-- forma natural cuando saldo_pendiente llega a 0.
CREATE TABLE adelantos (
    id_adelanto     INT AUTO_INCREMENT,
    id_empleado     INT          NOT NULL,
    id_ciclo        INT          NOT NULL,
    fecha           DATE         NOT NULL,
    monto_total     DECIMAL(12,2) NOT NULL,
    saldo_pendiente DECIMAL(12,2) NOT NULL,
    estado          ENUM('pendiente','descontado','anulado') NOT NULL DEFAULT 'pendiente',
    CONSTRAINT pk_adelanto      PRIMARY KEY (id_adelanto),
    CONSTRAINT fk_adel_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado),
    CONSTRAINT fk_adel_ciclo    FOREIGN KEY (id_ciclo)    REFERENCES ciclo_escolar(id_ciclo)
);

-- Mismo patrón que historial_precio_actividad/uniforme/libro, pero para anulaciones:
-- un adelanto anulado no vuelve a 'pendiente' (ver adelanto.service.ts), así que solo
-- existe como máximo una fila por adelanto (2026-09-29).
CREATE TABLE historial_anulaciones_adelantos (
    id_historial    INT AUTO_INCREMENT,
    id_adelanto     INT           NOT NULL,
    id_usuario      INT           NOT NULL,
    motivo          VARCHAR(500)  NOT NULL,
    fecha_anulacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_anulacion_adelanto PRIMARY KEY (id_historial),
    CONSTRAINT fk_haa_adelanto FOREIGN KEY (id_adelanto) REFERENCES adelantos(id_adelanto),
    CONSTRAINT fk_haa_usuario  FOREIGN KEY (id_usuario)  REFERENCES usuarios(id_usuario)
);

-- usuario_permiso ya existía sin `estado` (creada antes de decidir no
-- eliminar físicamente las excepciones); se agrega la columna aparte.
ALTER TABLE usuario_permiso
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;
    
-- Requerimiento 2: Gestión de estudiantes	
drop table alumnos;
CREATE TABLE alumnos (
    id_alumno        VARCHAR(20) NOT NULL,
    nombre           VARCHAR(100) NOT NULL,
    apellido         VARCHAR(100) NOT NULL,
    cui              VARCHAR(20)  UNIQUE,
    fecha_nacimiento DATE,
    genero           ENUM('M','F'),
    direccion        VARCHAR(150),
    estado           boolean  NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_alumno PRIMARY KEY (id_alumno)
);

-- Requerimiento 3: Gestión de padres o encargados
CREATE TABLE encargados (
    id_encargado INT AUTO_INCREMENT,
    nombre       VARCHAR(100) NOT NULL,
    apellido     VARCHAR(100) NOT NULL,
    telefono     VARCHAR(20),
    direccion       VARCHAR(150),
    CONSTRAINT pk_encargado PRIMARY KEY (id_encargado),
    -- Formato exigido en frontend/backend, reforzado aquí (ver sección
    -- "Empleados y Encargados: formato de teléfono/dpi/nit" más abajo).
    CONSTRAINT chk_encargado_telefono CHECK (telefono IS NULL OR telefono REGEXP '^[0-9]{8}$')
);
CREATE TABLE alumno_encargado (
    id_alumno    varchar(20) NOT NULL,
    id_encargado INT NOT NULL,
    CONSTRAINT pk_alumno_encargado PRIMARY KEY (id_alumno, id_encargado),
    CONSTRAINT fk_ae_alumno        FOREIGN KEY (id_alumno)    REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_ae_encargado     FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado)
);
insert into tipos_empleado (nombre) values ('ADMINISTRATIVO');
insert into cargos (nombre) values ('DOCENTE');


-- Requerimiento 9: Gestión de materias (catálogo maestro)
CREATE TABLE materias (
    id_materia INT AUTO_INCREMENT,
    nombre     VARCHAR(100) NOT NULL,
    estado           boolean  NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_materia PRIMARY KEY (id_materia),
    CONSTRAINT uq_materia UNIQUE (nombre)
);

-- Asignación de materia a grado (catálogo: qué materias ve cada grado)
CREATE TABLE materia_grado (
    id_materia INT NOT NULL,
    id_grado   INT NOT NULL,
    estado boolean not null default true,
    CONSTRAINT pk_materia_grado PRIMARY KEY (id_materia, id_grado),
    CONSTRAINT fk_mg_materia    FOREIGN KEY (id_materia) REFERENCES materias(id_materia),
    CONSTRAINT fk_mg_grado      FOREIGN KEY (id_grado)   REFERENCES grados(id_grado)
);

-- Requerimiento 13: Gestión de libros
CREATE TABLE libros (
    id_libro    INT AUTO_INCREMENT,
    nombre      VARCHAR(100)  NOT NULL,
    descripcion VARCHAR(200),
    monto       DECIMAL(12,2) NOT NULL DEFAULT 0,
    existencias INT           NOT NULL DEFAULT 0,
    estado           boolean  NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_libro PRIMARY KEY (id_libro)
);
ALTER TABLE libros ADD CONSTRAINT uq_libro UNIQUE (nombre);

-- ================================================
-- Auditoría de precio de libros (2026-08-24)
-- ================================================
-- Mismo patrón que historial_precio_uniforme/actividad: el monto vive directo
-- en `libros`. Paquetes (`paquetes`) todavía no tiene columna de monto propia
-- (se calculará a futuro a partir de los libros que lo componen), así que por
-- ahora no lleva bitácora propia; cuando se le agregue precio se decide aparte
-- si también necesita historial.
CREATE TABLE historial_precio_libro (
    id_historial       INT AUTO_INCREMENT,
    id_libro           INT           NOT NULL,
    id_usuario         INT           NOT NULL,
    monto_anterior     DECIMAL(12,2) NOT NULL,
    monto_nuevo        DECIMAL(12,2) NOT NULL,
    motivo             VARCHAR(500)  NOT NULL,
    fecha_modificacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_precio_libro PRIMARY KEY (id_historial),
    CONSTRAINT fk_hpl_libro   FOREIGN KEY (id_libro)   REFERENCES libros(id_libro),
    CONSTRAINT fk_hpl_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

-- Asignación de libros a grados (req. 13: buscar libros por grado académico)
CREATE TABLE libro_grado (
    id_libro INT NOT NULL,
    id_grado INT NOT NULL,
    CONSTRAINT pk_libro_grado PRIMARY KEY (id_libro, id_grado),
    CONSTRAINT fk_lg_libro    FOREIGN KEY (id_libro) REFERENCES libros(id_libro),
    CONSTRAINT fk_lg_grado    FOREIGN KEY (id_grado) REFERENCES grados(id_grado)
);
-- libro_grado: no se borra físicamente la vinculación, igual que tipo_empleado_cargo.
ALTER TABLE libro_grado ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- Requerimiento 14: Gestión de paquetes de libros
CREATE TABLE paquetes (
    id_paquete  INT AUTO_INCREMENT,
    id_grado    INT          NOT NULL,
    nombre      VARCHAR(100) NOT NULL,
    descripcion VARCHAR(200),
    estado      boolean      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_paquete   PRIMARY KEY (id_paquete),
    CONSTRAINT fk_paq_grado FOREIGN KEY (id_grado) REFERENCES grados(id_grado)
);
-- paquetes: el nombre es único dentro del mismo grado (no global), mismo criterio que
-- uq_grado (id_nivel, nombre) en la tabla grados.
ALTER TABLE paquetes ADD CONSTRAINT uq_paquete UNIQUE (id_grado, nombre);

CREATE TABLE paquete_libros (
    id_paquete INT NOT NULL,
    id_libro   INT NOT NULL,
    CONSTRAINT pk_paquete_libros PRIMARY KEY (id_paquete, id_libro),
    CONSTRAINT fk_pl_paquete     FOREIGN KEY (id_paquete) REFERENCES paquetes(id_paquete),
    CONSTRAINT fk_pl_libro       FOREIGN KEY (id_libro)   REFERENCES libros(id_libro)
);
-- paquete_libros: no se borra físicamente la vinculación, igual que tipo_empleado_cargo.
ALTER TABLE paquete_libros ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- estado: 'finalizada' no la pone a mano nadie -- el backend la sincroniza
-- solo (UPDATE ... WHERE estado='activa' AND fecha_fin < CURDATE()) antes de
-- cada SELECT de suspensiones, así que siempre queda correcta sin depender de
-- un cron ni del reloj del navegador de quien consulte. Ver migración
-- (2026-09-11) al final de este archivo para el detalle de por qué dejó de
-- ser boolean.
CREATE TABLE suspensiones (
    id_suspension INT AUTO_INCREMENT,
    id_alumno     VARCHAR(20)  NOT NULL,
    id_ciclo      INT NOT NULL,
    motivo        VARCHAR(200),
    fecha_inicio  DATE NOT NULL,
    fecha_fin     DATE NOT NULL,
    observaciones VARCHAR(255),
    estado        ENUM('activa','anulada','finalizada') NOT NULL DEFAULT 'activa',
    CONSTRAINT pk_suspension PRIMARY KEY (id_suspension),
    CONSTRAINT fk_susp_alumno FOREIGN KEY (id_alumno) REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_susp_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo)
);

CREATE TABLE tipo_documento (
    id_tipo_documento INT AUTO_INCREMENT,
    nombre       VARCHAR(100) NOT NULL,
    descripcion  VARCHAR(200),
    CONSTRAINT pk_documento PRIMARY KEY (id_documento)
);

CREATE TABLE recepcion_documentos (
    id_recepcion    INT AUTO_INCREMENT,
    id_alumno     varchar(20)  NOT NULL,
    id_tipo_documento  INT  NOT NULL,
    id_ciclo      INT  NOT NULL,
    fecha_recepcion DATE,
    estado        ENUM('pendiente','entregado','incompleto') NOT NULL DEFAULT 'pendiente',
    CONSTRAINT pk_entrega        PRIMARY KEY (id_entrega),
    CONSTRAINT fk_entrega_alumno FOREIGN KEY (id_alumno)    REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_entrega_doc    FOREIGN KEY (id_documento) REFERENCES documentos_entrega(id_documento),
    CONSTRAINT fk_entrega_ciclo  FOREIGN KEY (id_ciclo)     REFERENCES ciclo_escolar(id_ciclo)
);
-- Requerimiento 11: Gestión de actividades
CREATE TABLE actividades (
    id_actividad    INT AUTO_INCREMENT,
    id_ciclo        INT          NOT NULL,
    nombre          VARCHAR(100) NOT NULL,
    descripcion     VARCHAR(200),
    tipo            ENUM('académica','cultural','deportiva') NOT NULL DEFAULT 'académica',
    monto           DECIMAL(12,2) NOT NULL DEFAULT 0,
    fecha_actividad DATE,
    hora_inicio     TIME,
    CONSTRAINT pk_actividad   PRIMARY KEY (id_actividad),
    CONSTRAINT fk_activ_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo)
);
ALTER TABLE actividades ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- ================================================
-- Auditoría de precio de actividades (2026-08-24)
-- ================================================
-- Mismo patrón que historial_precio_uniforme: el monto vive directo en
-- `actividades`, se audita solo la edición, motivo obligatorio.
CREATE TABLE historial_precio_actividad (
    id_historial       INT AUTO_INCREMENT,
    id_actividad       INT           NOT NULL,
    id_usuario         INT           NOT NULL,
    monto_anterior     DECIMAL(12,2) NOT NULL,
    monto_nuevo        DECIMAL(12,2) NOT NULL,
    motivo             VARCHAR(500)  NOT NULL,
    fecha_modificacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_precio_actividad PRIMARY KEY (id_historial),
    CONSTRAINT fk_hpa_actividad FOREIGN KEY (id_actividad) REFERENCES actividades(id_actividad),
    CONSTRAINT fk_hpa_usuario   FOREIGN KEY (id_usuario)   REFERENCES usuarios(id_usuario)
);

-- Requerimiento 8: Gestión de grados (catálogo maestro, persiste entre años)
CREATE TABLE nivel_educativo (
    id_nivel      INT AUTO_INCREMENT,
    nombre        VARCHAR(50)   NOT NULL,
    monto_mensual DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT pk_nivel PRIMARY KEY (id_nivel)
);
ALTER TABLE nivel_educativo ADD COLUMN estado boolean NOT NULL DEFAULT TRUE;

-- ================================================
-- Auditoría de precio de mensualidad (2026-08-24)
-- ================================================
-- El monto de mensualidad no es por grado sino por nivel educativo
-- (nivel_educativo.monto_mensual), así que el historial referencia id_nivel.
-- Mismo patrón que el resto de bitácoras de precio: solo se audita edición,
-- motivo obligatorio, fecha_modificacion la manda el frontend.
CREATE TABLE historial_precio_mensualidad (
    id_historial       INT           AUTO_INCREMENT,
    id_nivel           INT           NOT NULL,
    id_usuario         INT           NOT NULL,
    monto_anterior     DECIMAL(10,2) NOT NULL,
    monto_nuevo        DECIMAL(10,2) NOT NULL,
    motivo             VARCHAR(500)  NOT NULL,
    fecha_modificacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_precio_mensualidad PRIMARY KEY (id_historial),
    CONSTRAINT fk_hpm_nivel   FOREIGN KEY (id_nivel)   REFERENCES nivel_educativo(id_nivel),
    CONSTRAINT fk_hpm_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);
CREATE TABLE grados (
    id_grado INT AUTO_INCREMENT,
    id_nivel INT          NOT NULL,
    nombre   VARCHAR(50)  NOT NULL,
    estado   ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
    CONSTRAINT pk_grado       PRIMARY KEY (id_grado),
    CONSTRAINT fk_grado_nivel FOREIGN KEY (id_nivel) REFERENCES nivel_educativo(id_nivel)
);
ALTER TABLE grados MODIFY COLUMN estado boolean NOT NULL DEFAULT TRUE;


-- Las secciones persisten pero se pueden activar/desactivar por año
CREATE TABLE secciones (
    id_seccion INT AUTO_INCREMENT,
    id_grado   INT         NOT NULL,
    nombre     VARCHAR(10) NOT NULL,   -- 'A', 'B', 'C'
    capacidad  INT         NOT NULL DEFAULT 30,
    estado     ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
    CONSTRAINT pk_seccion       PRIMARY KEY (id_seccion),
    CONSTRAINT fk_seccion_grado FOREIGN KEY (id_grado) REFERENCES grados(id_grado)
);
ALTER TABLE secciones MODIFY COLUMN estado boolean NOT NULL DEFAULT TRUE;
-- Requerimiento 10: Asignación de catedrático a materia/grado por ciclo
CREATE TABLE asignaciones_docente (
    id_asignacion INT AUTO_INCREMENT,
    id_empleado   INT NOT NULL,    -- catedrático
    id_materia    INT NOT NULL,
    id_grado      INT NOT NULL,
    id_ciclo      INT NOT NULL,
	estado        boolean NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_asignacion       PRIMARY KEY (id_asignacion),
    CONSTRAINT fk_asig_catedratico FOREIGN KEY (id_empleado) REFERENCES catedraticos(id_empleado),
    CONSTRAINT fk_asig_materia     FOREIGN KEY (id_materia)  REFERENCES materias(id_materia),
    CONSTRAINT fk_asig_grado       FOREIGN KEY (id_grado)    REFERENCES grados(id_grado),
    CONSTRAINT fk_asig_ciclo       FOREIGN KEY (id_ciclo)    REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT uq_asignacion       UNIQUE (id_empleado, id_materia, id_grado, id_ciclo)
);

-- Requerimiento: Módulos Asignaciones Docente y Horarios
-- Un grado tiene varias secciones (A, B, C...) y una asignación de catedrático
-- debe distinguir a cuál sección pertenece, no solo al grado. La tabla se creó
-- sin esa columna; se agrega aquí porque asignaciones_docente estaba vacía
-- (funcionalidad nueva, sin datos que migrar).
ALTER TABLE asignaciones_docente
    ADD COLUMN id_seccion INT NOT NULL AFTER id_grado;

ALTER TABLE asignaciones_docente
    ADD CONSTRAINT fk_asig_seccion FOREIGN KEY (id_seccion) REFERENCES secciones(id_seccion);

-- El UNIQUE original no incluía sección; sin esto dos catedráticos distintos
-- no podían tener la misma materia+grado en secciones diferentes.
ALTER TABLE asignaciones_docente
    DROP INDEX uq_asignacion,
    ADD CONSTRAINT uq_asignacion UNIQUE (id_empleado, id_materia, id_grado, id_seccion, id_ciclo);

-- Requerimiento 10: Gestión de horarios
CREATE TABLE horarios (
    id_horario    INT AUTO_INCREMENT,
    id_asignacion INT  NOT NULL,
    dia           ENUM('Lunes','Martes','Miércoles','Jueves','Viernes') NOT NULL,
    hora_inicio   TIME NOT NULL,
    hora_fin      TIME NOT NULL,
    estado        boolean NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_horario        PRIMARY KEY (id_horario),
    CONSTRAINT fk_hor_asignacion FOREIGN KEY (id_asignacion) REFERENCES asignaciones_docente(id_asignacion)
);

CREATE TABLE inscripciones (
    id_inscripcion    INT AUTO_INCREMENT,
    id_alumno         varchar(20)  NOT NULL,
    id_seccion        INT  NOT NULL,
    id_ciclo          INT  NOT NULL,
    fecha_inscripcion DATE NOT NULL,
    estado           boolean not null default true,
    CONSTRAINT pk_inscripcion         PRIMARY KEY (id_inscripcion),
    CONSTRAINT fk_inscripcion_alumno  FOREIGN KEY (id_alumno)  REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_inscripcion_seccion FOREIGN KEY (id_seccion) REFERENCES secciones(id_seccion),
    CONSTRAINT fk_inscripcion_ciclo   FOREIGN KEY (id_ciclo)   REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT uq_inscripcion UNIQUE (id_alumno, id_ciclo)   -- un alumno por ciclo
);

-- ================================================
-- Historial de traslados de sección (Inscripciones)
-- ================================================
-- Registro histórico puro: nunca se edita ni se desactiva, solo se acumula un
-- registro por cada traslado. Por eso no lleva columna `estado` (a diferencia
-- de suspensiones, donde el estado sí cambia). Reutiliza los permisos
-- INSCRIPCIONES.EDITAR/VER, no necesita permisos propios.
CREATE TABLE traslados_inscripcion (
    id_traslado        INT AUTO_INCREMENT,
    id_inscripcion     INT NOT NULL,
    id_seccion_origen  INT NOT NULL,
    id_seccion_destino INT NOT NULL,
    observacion        VARCHAR(255),
    fecha_traslado      DATE NOT NULL,
    CONSTRAINT pk_traslado PRIMARY KEY (id_traslado),
    CONSTRAINT fk_traslado_inscripcion  FOREIGN KEY (id_inscripcion)     REFERENCES inscripciones(id_inscripcion),
    CONSTRAINT fk_traslado_origen       FOREIGN KEY (id_seccion_origen)  REFERENCES secciones(id_seccion),
    CONSTRAINT fk_traslado_destino      FOREIGN KEY (id_seccion_destino) REFERENCES secciones(id_seccion)
);

-- Requerimiento 4: Control de calificaciones
CREATE TABLE calificaciones (
    id_calificacion INT AUTO_INCREMENT,
    id_inscripcion  INT           NOT NULL,
    id_materia      INT           NOT NULL,
    bimestre        TINYINT       NOT NULL CHECK (bimestre BETWEEN 1 AND 4),
    nota            DECIMAL(5,2)  NOT NULL CHECK (nota BETWEEN 0 AND 100),
    CONSTRAINT pk_calificacion       PRIMARY KEY (id_calificacion),
    CONSTRAINT fk_calif_inscripcion  FOREIGN KEY (id_inscripcion) REFERENCES inscripciones(id_inscripcion),
    CONSTRAINT fk_calif_materia      FOREIGN KEY (id_materia)     REFERENCES materias(id_materia),
    CONSTRAINT uq_calificacion       UNIQUE (id_inscripcion, id_materia, bimestre)
);

-- Requerimiento 18: Pago de uniformes

CREATE TABLE uniformes (
    id_uniforme INT AUTO_INCREMENT,
    nombre      VARCHAR(100)  NOT NULL,
    descripcion VARCHAR(200),
    monto       DECIMAL(12,2) NOT NULL DEFAULT 0,
    existencias INT           NOT NULL DEFAULT 0,
    estado      boolean not null default true,
    CONSTRAINT pk_uniforme PRIMARY KEY (id_uniforme)
);
ALTER TABLE uniformes ADD CONSTRAINT uq_uniforme UNIQUE (nombre);

-- ================================================
-- Auditoría de precio de uniformes (2026-08-24)
-- ================================================
-- Mismo patrón que historial_precio_inscripcion: solo se audita la EDICIÓN de
-- un uniforme ya existente (nunca la creación), motivo obligatorio,
-- fecha_modificacion la manda el frontend (fechaHoraLocalAhora()), no la BD.
-- A diferencia de precios_inscripcion, el monto vive directo en `uniformes`
-- (no hay tabla de precios aparte), así que el historial referencia
-- id_uniforme directamente.
CREATE TABLE historial_precio_uniforme (
    id_historial       INT AUTO_INCREMENT,
    id_uniforme        INT           NOT NULL,
    id_usuario         INT           NOT NULL,
    monto_anterior     DECIMAL(12,2) NOT NULL,
    monto_nuevo        DECIMAL(12,2) NOT NULL,
    motivo             VARCHAR(500)  NOT NULL,
    fecha_modificacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_precio_uniforme PRIMARY KEY (id_historial),
    CONSTRAINT fk_hpu_uniforme FOREIGN KEY (id_uniforme) REFERENCES uniformes(id_uniforme),
    CONSTRAINT fk_hpu_usuario  FOREIGN KEY (id_usuario)  REFERENCES usuarios(id_usuario)
);

CREATE TABLE pagos_uniformes (
    id_pago      INT AUTO_INCREMENT,
    id_encargado INT           NOT NULL,
    id_ciclo     INT           NOT NULL,
    fecha        DATE          NOT NULL,
    total        DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_pago_uniforme PRIMARY KEY (id_pago),
    CONSTRAINT fk_pu_encargado  FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado),
    CONSTRAINT fk_pu_ciclo      FOREIGN KEY (id_ciclo)     REFERENCES ciclo_escolar(id_ciclo)
);

CREATE TABLE detalle_pago_uniforme (
    id_detalle      INT AUTO_INCREMENT,
    id_pago         INT           NOT NULL,
    id_uniforme     INT           NOT NULL,
    id_alumno       varchar(20)           NOT NULL,
    cantidad        INT           NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal        DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_det_uniforme PRIMARY KEY (id_detalle),
    CONSTRAINT fk_du_pago      FOREIGN KEY (id_pago)     REFERENCES pagos_uniformes(id_pago),
    CONSTRAINT fk_du_uniforme  FOREIGN KEY (id_uniforme) REFERENCES uniformes(id_uniforme),
    CONSTRAINT fk_du_alumno    FOREIGN KEY (id_alumno)   REFERENCES alumnos(id_alumno)
);

-- pagos_uniformes ya existía sin `estado`; se agrega la columna aparte, igual
-- que planillas/adelantos, para poder anular un pago sin eliminarlo. Es de una
-- sola vía (como adelantos.estado = 'anulado'): no hay endpoint de reactivación.
ALTER TABLE pagos_uniformes
    ADD COLUMN estado boolean not null default true;
-- Requerimiento 19: Pago de actividades
CREATE TABLE pagos_actividades (
    id_pago      INT AUTO_INCREMENT,
    id_encargado INT           NOT NULL,
    id_ciclo     INT           NOT NULL,
    fecha        DATE          NOT NULL,
    total        DECIMAL(12,2) NOT NULL,
    estado 		 boolean not null default true,
    CONSTRAINT pk_pago_actividad PRIMARY KEY (id_pago),
    CONSTRAINT fk_pa_encargado   FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado),
    CONSTRAINT fk_pa_ciclo       FOREIGN KEY (id_ciclo)     REFERENCES ciclo_escolar(id_ciclo)
);

CREATE TABLE detalle_pago_actividad (
    id_detalle      INT AUTO_INCREMENT,
    id_pago         INT           NOT NULL,
    id_actividad    INT           NOT NULL,
    id_alumno       varchar(20)           NOT NULL,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal        DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_det_actividad PRIMARY KEY (id_detalle),
    CONSTRAINT fk_da_pago       FOREIGN KEY (id_pago)      REFERENCES pagos_actividades(id_pago),
    CONSTRAINT fk_da_actividad  FOREIGN KEY (id_actividad) REFERENCES actividades(id_actividad),
    CONSTRAINT fk_da_alumno     FOREIGN KEY (id_alumno)    REFERENCES alumnos(id_alumno)
);

-- Requerimiento 15: Pago de inscripciones
CREATE TABLE pago_inscripciones (
    id_pago        INT AUTO_INCREMENT,
    id_inscripcion INT           NOT NULL,
    id_encargado   INT           NOT NULL,
    id_ciclo       INT           NOT NULL,
    fecha          DATE          NOT NULL,
    monto          DECIMAL(12,2) NOT NULL,
    descripcion    VARCHAR(100),
    CONSTRAINT pk_pago_inscripcion PRIMARY KEY (id_pago),
    CONSTRAINT fk_pi_inscripcion   FOREIGN KEY (id_inscripcion) REFERENCES inscripciones(id_inscripcion),
    CONSTRAINT fk_pi_encargado     FOREIGN KEY (id_encargado)   REFERENCES encargados(id_encargado),
    CONSTRAINT fk_pi_ciclo         FOREIGN KEY (id_ciclo)       REFERENCES ciclo_escolar(id_ciclo)
);

-- pago_inscripciones ya existía como pago simple (1 alumno, 1 inscripción,
-- monto/descripcion libres). Se migra a un modelo de cabecera + detalle
-- (igual que pagos_actividades/detalle_pago_actividad) para poder cobrar en
-- un mismo recibo a varios alumnos de un mismo encargado, y para poder
-- calcular el monto desde un catálogo de precios por grado en vez de
-- capturarlo a mano.
ALTER TABLE pago_inscripciones DROP FOREIGN KEY fk_pi_inscripcion;
ALTER TABLE pago_inscripciones DROP COLUMN id_inscripcion;
ALTER TABLE pago_inscripciones DROP COLUMN monto;
ALTER TABLE pago_inscripciones DROP COLUMN descripcion;
ALTER TABLE pago_inscripciones ADD COLUMN total DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE pago_inscripciones ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE detalle_pago_inscripciones (
    id_detalle INT AUTO_INCREMENT,
    id_pago    INT           NOT NULL,
    id_alumno  varchar(20)   NOT NULL,
    id_grado   INT           NOT NULL,
    monto_base DECIMAL(12,2) NOT NULL,
    descuento  DECIMAL(12,2) NOT NULL DEFAULT 0,
    subtotal   DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_detalle_pago_inscripcion PRIMARY KEY (id_detalle),
    CONSTRAINT fk_dpi_pago   FOREIGN KEY (id_pago)   REFERENCES pago_inscripciones(id_pago),
    CONSTRAINT fk_dpi_alumno FOREIGN KEY (id_alumno) REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_dpi_grado  FOREIGN KEY (id_grado)  REFERENCES grados(id_grado)
);
-- Sin UNIQUE(id_alumno, id_pago) ni UNIQUE(id_alumno) global a propósito: un
-- alumno puede tener un pago nuevo si el anterior fue anulado (estado=false).
-- El control de "ya tiene un pago activo para este ciclo" se hace a nivel de
-- service (existePagoActivoParaAlumnoYCiclo), igual que en pagoActividad.

-- Descuento adicional MANUAL por línea (ej. hermanos, caso especial): monto
-- libre decidido caso por caso por quien cobra, no una regla automática ni
-- configurable por ciclo. Se SUMA al descuento por pronto pago (`descuento`),
-- no lo reemplaza. motivo_descuento es obligatorio (a nivel de service) cuando
-- descuento_adicional > 0, para dejar constancia de por qué se otorgó.
ALTER TABLE detalle_pago_inscripciones ADD COLUMN descuento_adicional DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE detalle_pago_inscripciones ADD COLUMN motivo_descuento VARCHAR(200) NULL;

-- Catálogo de precios de inscripción por grado y ciclo (se cobra por
-- adelantado, antes de que el ciclo esté activo). Granular por grado (no por
-- nivel educativo) para no perder flexibilidad si a futuro un grado necesita
-- un precio distinto dentro del mismo nivel; el frontend puede ofrecer un
-- selector de conveniencia "aplicar a todo el nivel" que haga un PUT por
-- cada grado del nivel.
CREATE TABLE precios_inscripcion (
    id_precio_inscripcion INT AUTO_INCREMENT,
    id_grado  INT           NOT NULL,
    id_ciclo  INT           NOT NULL,
    monto     DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_precio_inscripcion PRIMARY KEY (id_precio_inscripcion),
    CONSTRAINT fk_precio_grado FOREIGN KEY (id_grado) REFERENCES grados(id_grado),
    CONSTRAINT fk_precio_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT uq_precio_inscripcion UNIQUE (id_grado, id_ciclo)
);

-- Activar/desactivar (no anular): a diferencia de los pagos, un precio no es un
-- hecho histórico sino una configuración vigente, así que debe poder
-- reactivarse (mismo patrón que grados/materias/uniformes/libros). Un precio
-- desactivado deja de estar disponible para registrar nuevos pagos de
-- inscripción de ese grado (pagoInscripcion.repository también filtra
-- estado=1 al buscar el monto), pero no afecta los pagos ya cobrados.
ALTER TABLE precios_inscripcion ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- Configuración de descuento por pronto pago, separada de ciclo_escolar (1:1
-- por ciclo) para no mezclar el calendario académico con una regla financiera
-- del módulo de pagos. Si un ciclo no tiene fila aquí, se asume "sin
-- descuento configurado" (fecha_limite NULL, monto_descuento 0).
CREATE TABLE descuento_inscripcion (
    id_ciclo        INT           NOT NULL,
    fecha_limite    DATE          NULL,
    monto_descuento DECIMAL(12,2) NOT NULL DEFAULT 0,
    CONSTRAINT pk_descuento_inscripcion PRIMARY KEY (id_ciclo),
    CONSTRAINT fk_di_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo)
);

-- ================================================
-- Auditoría de precios de inscripción y descuento por pronto pago (2026-08-22)
-- ================================================
-- Solo se audita la EDICIÓN de una configuración ya existente, nunca su
-- creación por primera vez (no tendría "valor anterior" que registrar).
-- fecha_modificacion NO lleva DEFAULT CURRENT_TIMESTAMP a propósito: la manda
-- el frontend (utils/fechaLocal.ts -> fechaHoraLocalAhora()), igual que el
-- resto de fechas del sistema (fechaLocalHoy() para fecha_traslado, fecha de
-- pagos, etc.) — la BD no genera fechas, las recibe de la app.
-- id_usuario sale de req.usuario.id_usuario (payload del JWT, ver
-- autenticacion.service.ts), disponible en todo request autenticado.

select * from historial_precio_inscripcion;
CREATE TABLE historial_precio_inscripcion (
    id_historial           INT AUTO_INCREMENT,
    id_precio_inscripcion  INT           NOT NULL,
    id_usuario             INT           NOT NULL,
    monto_anterior         DECIMAL(12,2) NOT NULL,
    monto_nuevo            DECIMAL(12,2) NOT NULL,
    motivo                 VARCHAR(500)  NOT NULL,
    fecha_modificacion     DATETIME      NOT NULL,
    CONSTRAINT pk_historial_precio PRIMARY KEY (id_historial),
    CONSTRAINT fk_hpi_precio  FOREIGN KEY (id_precio_inscripcion) REFERENCES precios_inscripcion(id_precio_inscripcion),
    CONSTRAINT fk_hpi_usuario FOREIGN KEY (id_usuario)             REFERENCES usuarios(id_usuario)
);

CREATE TABLE historial_descuento_inscripcion (
    id_historial          INT AUTO_INCREMENT,
    id_ciclo              INT           NOT NULL,
    id_usuario            INT           NOT NULL,
    fecha_limite_anterior DATE          NULL,
    monto_anterior        DECIMAL(12,2) NOT NULL,
    fecha_limite_nueva    DATE          NULL,
    monto_nuevo           DECIMAL(12,2) NOT NULL,
    motivo                VARCHAR(500)  NOT NULL,
    fecha_modificacion    DATETIME      NOT NULL,
    CONSTRAINT pk_historial_descuento PRIMARY KEY (id_historial),
    CONSTRAINT fk_hdi_ciclo   FOREIGN KEY (id_ciclo)   REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT fk_hdi_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);
select * from pagos_libros;
CREATE TABLE pagos_libros (
    id_pago_libro      INT AUTO_INCREMENT,
    id_encargado INT           NOT NULL,
    id_ciclo     INT           NOT NULL,
    fecha        DATE          NOT NULL,
    total        DECIMAL(12,2) NOT NULL,
    estado boolean not null default true,
    CONSTRAINT pk_pago_libro   PRIMARY KEY (id_pago_libro),
    CONSTRAINT fk_plib_encarg  FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado),
    CONSTRAINT fk_plib_ciclo   FOREIGN KEY (id_ciclo)     REFERENCES ciclo_escolar(id_ciclo)
);

-- ================================================
-- Requerimiento 16: Pago de libros — migración a cabecera + detalle (2026-08-24)
-- ================================================
-- pagos_libros existía como pago plano (1 alumno, 1 libro o 1 paquete por
-- fila), igual que pago_inscripciones antes de su migración. Se traslada al
-- mismo patrón cabecera + detalle que ya usan Pago-Inscripciones/Actividades/
-- Uniformes, para poder cobrar en un solo recibo varios libros/paquetes de
-- varios alumnos de un mismo encargado. Tabla vacía en producción (0 filas)
-- al momento de migrar, no hubo datos que trasladar.
ALTER TABLE pagos_libros DROP CHECK ck_plib_tipo;
ALTER TABLE pagos_libros DROP FOREIGN KEY fk_plib_alumno;
ALTER TABLE pagos_libros DROP FOREIGN KEY fk_plib_libro;
ALTER TABLE pagos_libros DROP FOREIGN KEY fk_plib_paquete;
ALTER TABLE pagos_libros DROP COLUMN id_alumno;
ALTER TABLE pagos_libros DROP COLUMN tipo;
ALTER TABLE pagos_libros DROP COLUMN id_libro;
ALTER TABLE pagos_libros DROP COLUMN id_paquete;
ALTER TABLE pagos_libros CHANGE COLUMN monto total DECIMAL(12,2) NOT NULL DEFAULT 0;

CREATE TABLE detalle_pago_libro (
    id_detalle      INT AUTO_INCREMENT,
    id_pago_libro         INT           NOT NULL,
    id_alumno       VARCHAR(20)   NOT NULL,
    tipo            ENUM('libro','paquete') NOT NULL,
    id_libro        INT,
    id_paquete      INT,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal        DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_detalle_pago_libro PRIMARY KEY (id_detalle),
    CONSTRAINT fk_dpli_pago    FOREIGN KEY (id_pago_libro)    REFERENCES pagos_libros(id_pago_libro),
    CONSTRAINT fk_dpli_alumno  FOREIGN KEY (id_alumno)  REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_dpli_libro   FOREIGN KEY (id_libro)   REFERENCES libros(id_libro),
    CONSTRAINT fk_dpli_paquete FOREIGN KEY (id_paquete) REFERENCES paquetes(id_paquete),
    CONSTRAINT ck_dpli_tipo CHECK (
        (tipo = 'libro'   AND id_libro   IS NOT NULL AND id_paquete IS NULL) OR
        (tipo = 'paquete' AND id_paquete IS NOT NULL AND id_libro   IS NULL)
    )
);

-- ================================================
-- Requerimiento 17: Pago de mensualidades (cabecera + detalle desde el inicio)
-- ================================================
-- Igual que Pago-Inscripciones/Actividades/Uniformes/Libros: un encargado
-- puede pagar en un solo recibo la mensualidad de varios hijos (o varios
-- meses) a la vez, así que se diseña directo como cabecera + detalle.
-- A diferencia del resto de módulos de pago (que usan `id_pago` genérico),
-- aquí la PK se llama explícitamente `id_pago_mensualidad` por pedido directo
-- del usuario.
CREATE TABLE pagos_mensualidades (
    id_pago_mensualidad INT AUTO_INCREMENT,
    id_encargado         INT           NOT NULL,
    id_ciclo             INT           NOT NULL,
    fecha                DATE          NOT NULL,
    total                DECIMAL(12,2) NOT NULL DEFAULT 0,
    estado               boolean not null default true,
    CONSTRAINT pk_pago_mensualidad PRIMARY KEY (id_pago_mensualidad),
    CONSTRAINT fk_pm_encargado     FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado),
    CONSTRAINT fk_pm_ciclo         FOREIGN KEY (id_ciclo)     REFERENCES ciclo_escolar(id_ciclo)
);

-- Detalle: una fila por alumno + mes pagado. id_alumno se guarda explícito
-- (igual que detalle_pago_inscripciones/detalle_pago_actividad) para no
-- depender solo del join con inscripciones; id_inscripcion también se guarda
-- porque es lo que amarra al alumno con su grado/ciclo, de donde se resuelve
-- el nivel educativo y su monto_mensual vigente al momento de cobrar. El
-- UNIQUE evita pagar dos veces el mismo mes de la misma inscripción (antes
-- esa validación vivía en la cabecera; ahora vive aquí porque la cabecera ya
-- no amarra 1 sola inscripción).
CREATE TABLE detalle_pago_mensualidad (
    id_detalle           INT AUTO_INCREMENT,
    id_pago_mensualidad  INT           NOT NULL,
    id_alumno            VARCHAR(20)   NOT NULL,
    id_inscripcion       INT           NOT NULL,
    mes                  TINYINT       NOT NULL CHECK (mes BETWEEN 1 AND 12),
    anio                 INT           NOT NULL,
    monto_pagado         DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_detalle_pago_mensualidad PRIMARY KEY (id_detalle),
    CONSTRAINT fk_dpm_pago        FOREIGN KEY (id_pago_mensualidad) REFERENCES pagos_mensualidades(id_pago_mensualidad),
    CONSTRAINT fk_dpm_alumno      FOREIGN KEY (id_alumno)           REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_dpm_inscripcion FOREIGN KEY (id_inscripcion)      REFERENCES inscripciones(id_inscripcion),
    CONSTRAINT uq_detalle_pago_mensualidad UNIQUE (id_inscripcion, mes, anio)
);
-- Requerimiento 20: Gestión de egresos
CREATE TABLE tipos_egreso (
    id_tipo_egreso INT AUTO_INCREMENT,
    nombre         VARCHAR(50) NOT NULL,
    estado boolean not null default true,
    CONSTRAINT pk_tipo_egreso PRIMARY KEY (id_tipo_egreso),
    CONSTRAINT uq_tipo_egreso UNIQUE (nombre)
);

CREATE TABLE egresos (
    id_egreso      INT AUTO_INCREMENT,
    id_tipo_egreso INT           NOT NULL,
    id_ciclo       INT           NOT NULL,
    fecha          DATE          NOT NULL,
    descripcion    VARCHAR(200),
    monto          DECIMAL(12,2) NOT NULL,
    estado boolean not null default true,
    CONSTRAINT pk_egreso      PRIMARY KEY (id_egreso),
    CONSTRAINT fk_egreso_tipo FOREIGN KEY (id_tipo_egreso) REFERENCES tipos_egreso(id_tipo_egreso),
    CONSTRAINT fk_egreso_ciclo FOREIGN KEY (id_ciclo)      REFERENCES ciclo_escolar(id_ciclo)
);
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

-- ================================================
-- Permisos: módulos Tipos-Egreso y Egresos
-- Nota: se usa 'Tipos-Egreso' con guion (no 'Tipos de Empleado' con espacio)
-- a propósito, para evitar la inconsistencia que existe en tipos-de-empleado
-- (permisosService.ts del frontend solo hace trim().toLowerCase(), no quita espacios).
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('TIPOS_EGRESO.VER', 'Tipos-Egreso', 'Ver', 'Ver_TiposEgreso', 'Permite ver el listado de tipos de egreso.'),
('TIPOS_EGRESO.CREAR', 'Tipos-Egreso', 'Crear', 'Crear_TiposEgreso', 'Permite crear tipos de egreso.'),
('TIPOS_EGRESO.EDITAR', 'Tipos-Egreso', 'Editar', 'Editar_TiposEgreso', 'Permite editar tipos de egreso.'),
('TIPOS_EGRESO.ACTIVAR', 'Tipos-Egreso', 'Activar', 'Activar_TiposEgreso', 'Permite activar tipos de egreso.'),
('TIPOS_EGRESO.DESACTIVAR', 'Tipos-Egreso', 'Desactivar', 'Desactivar_TiposEgreso', 'Permite desactivar tipos de egreso.'),
('EGRESOS.VER', 'Egresos', 'Ver', 'Ver_Egresos', 'Permite ver el listado de egresos.'),
('EGRESOS.CREAR', 'Egresos', 'Crear', 'Crear_Egresos', 'Permite crear egresos.'),
('EGRESOS.ANULAR', 'Egresos', 'Anular', 'Anular_Egresos', 'Permite anular egresos.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Tipos-Egreso', 'Egresos')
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

-- ================================================
-- Permisos: módulo Salarios (planillas)
-- ================================================
-- Sin Editar: el detalle generado no se edita en esta etapa (eso llega con
-- el módulo de Adelantos, que se implementa aparte).
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('SALARIOS.VER', 'Salarios', 'Ver', 'Ver_Salarios', 'Permite ver el listado de planillas y su detalle.'),
('SALARIOS.CREAR', 'Salarios', 'Crear', 'Crear_Salarios', 'Permite generar una nueva planilla mensual.'),
('SALARIOS.ACTIVAR', 'Salarios', 'Activar', 'Activar_Salarios', 'Permite reactivar una planilla anulada.'),
('SALARIOS.DESACTIVAR', 'Salarios', 'Desactivar', 'Desactivar_Salarios', 'Permite anular una planilla.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Salarios'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Ciclo Escolar
-- ================================================
-- Cerrar/Reabrir en vez de Activar/Desactivar: es el vocabulario de negocio
-- correcto para un ciclo escolar (se cierra al terminar el año), aunque
-- técnicamente sea el mismo mecanismo de `estado` que el resto del sistema.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('CICLO_ESCOLAR.VER', 'Ciclo Escolar', 'Ver', 'Ver_CicloEscolar', 'Permite ver el listado de ciclos escolares.'),
('CICLO_ESCOLAR.CREAR', 'Ciclo Escolar', 'Crear', 'Crear_CicloEscolar', 'Permite crear ciclos escolares.'),
('CICLO_ESCOLAR.EDITAR', 'Ciclo Escolar', 'Editar', 'Editar_CicloEscolar', 'Permite editar ciclos escolares.'),
('CICLO_ESCOLAR.CERRAR', 'Ciclo Escolar', 'Cerrar', 'Cerrar_CicloEscolar', 'Permite cerrar un ciclo escolar.'),
('CICLO_ESCOLAR.REABRIR', 'Ciclo Escolar', 'Reabrir', 'Reabrir_CicloEscolar', 'Permite reabrir un ciclo escolar cerrado.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Ciclo Escolar'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Adelantos
-- ================================================
-- Sin Activar/Reabrir: anular un adelanto no es reversible (a diferencia de
-- desactivar/activar en el resto del sistema).
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ADELANTOS.VER', 'Adelantos', 'Ver', 'Ver_Adelantos', 'Permite ver el listado de adelantos.'),
('ADELANTOS.CREAR', 'Adelantos', 'Crear', 'Crear_Adelantos', 'Permite crear un adelanto para un empleado.'),
('ADELANTOS.EDITAR', 'Adelantos', 'Editar', 'Editar_Adelantos', 'Permite editar un adelanto sin abonos aplicados.'),
('ADELANTOS.ANULAR', 'Adelantos', 'Anular', 'Anular_Adelantos', 'Permite anular un adelanto.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Adelantos'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Empleados: dirección y teléfono
-- ================================================
ALTER TABLE empleados
    ADD COLUMN direccion VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN telefono  VARCHAR(20)  NOT NULL DEFAULT '';

-- ================================================
-- Empleados: dpi y fecha_ingreso obligatorios, nit único
-- ================================================
-- Se verificó primero que no hubiera NITs ni DPIs duplicados, y que ningún
-- empleado tuviera dpi o fecha_ingreso nulos/vacíos (si hubiera quedado
-- alguno, estos ALTER no se aplican hasta corregir el dato a mano).
-- El índice UNIQUE de dpi ya existía desde el CREATE TABLE original (nombre
-- de índice `dpi`); MODIFY COLUMN no lo toca, solo agrega NOT NULL.
ALTER TABLE empleados
    ADD CONSTRAINT uq_empleado_nit UNIQUE (nit);
ALTER TABLE empleados
    MODIFY COLUMN dpi VARCHAR(20) NOT NULL;
ALTER TABLE empleados
    MODIFY COLUMN fecha_ingreso DATE NOT NULL;

-- ================================================
-- Permisos: módulo Alumnos
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ALUMNOS.VER', 'Alumnos', 'Ver', 'Ver_Alumnos', 'Permite ver el listado de alumnos.'),
('ALUMNOS.CREAR', 'Alumnos', 'Crear', 'Crear_Alumnos', 'Permite crear alumnos.'),
('ALUMNOS.EDITAR', 'Alumnos', 'Editar', 'Editar_Alumnos', 'Permite editar alumnos.'),
('ALUMNOS.ACTIVAR', 'Alumnos', 'Activar', 'Activar_Alumnos', 'Permite activar alumnos.'),
('ALUMNOS.DESACTIVAR', 'Alumnos', 'Desactivar', 'Desactivar_Alumnos', 'Permite desactivar alumnos.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Alumnos'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Encargados: columna estado
-- ================================================
-- encargados ya existía sin `estado` (creada antes de decidir no eliminar
-- físicamente los registros); se agrega la columna aparte, igual que se hizo
-- con catedraticos/permisos/usuario_permiso.
ALTER TABLE encargados
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- ================================================
-- Permisos: módulo Encargados
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ENCARGADOS.VER', 'Encargados', 'Ver', 'Ver_Encargados', 'Permite ver el listado de encargados.'),
('ENCARGADOS.CREAR', 'Encargados', 'Crear', 'Crear_Encargados', 'Permite crear encargados.'),
('ENCARGADOS.EDITAR', 'Encargados', 'Editar', 'Editar_Encargados', 'Permite editar encargados.'),
('ENCARGADOS.ACTIVAR', 'Encargados', 'Activar', 'Activar_Encargados', 'Permite activar encargados.'),
('ENCARGADOS.DESACTIVAR', 'Encargados', 'Desactivar', 'Desactivar_Encargados', 'Permite desactivar encargados.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Encargados'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Vínculo Alumno-Encargado: estado e índice
-- ================================================
-- alumno_encargado ya existía sin `estado`; se agrega aparte, igual que
-- catedraticos/encargados. El vínculo nunca se borra físicamente, solo se
-- desactiva (estado = 0) y puede reactivarse (ON DUPLICATE KEY UPDATE).
ALTER TABLE alumno_encargado
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- La PK compuesta (id_alumno, id_encargado) ya resuelve "encargados de este
-- alumno" (WHERE id_alumno = ?). "Alumnos de este encargado"
-- (WHERE id_encargado = ?) y el GROUP_CONCAT agregado en encargados sí
-- necesitan un índice cuya columna líder sea id_encargado, pero NO hace falta
-- crearlo: InnoDB ya generó uno implícito (fk_ae_encargado) al definir la
-- FOREIGN KEY sobre id_encargado en el CREATE TABLE original. Un
-- CREATE INDEX adicional aquí sería un duplicado exacto sin beneficio.

-- ================================================
-- Permisos: vínculo Alumno-Encargado
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ALUMNOS.GESTIONAR.ENCARGADOS', 'Alumnos', 'Gestionar encargados', 'Gestionar_Encargados_Alumno', 'Permite vincular y desvincular encargados de un alumno.'),
('ENCARGADOS.GESTIONAR.ALUMNOS', 'Encargados', 'Gestionar alumnos', 'Gestionar_Alumnos_Encargado', 'Permite vincular y desvincular alumnos de un encargado.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.codigo in ('ALUMNOS.GESTIONAR.ENCARGADOS', 'ENCARGADOS.GESTIONAR.ALUMNOS')
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Materias
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('MATERIAS.VER', 'Materias', 'Ver', 'Ver_Materias', 'Permite ver el listado de materias.'),
('MATERIAS.CREAR', 'Materias', 'Crear', 'Crear_Materias', 'Permite crear materias.'),
('MATERIAS.EDITAR', 'Materias', 'Editar', 'Editar_Materias', 'Permite editar materias.'),
('MATERIAS.ACTIVAR', 'Materias', 'Activar', 'Activar_Materias', 'Permite activar materias.'),
('MATERIAS.DESACTIVAR', 'Materias', 'Desactivar', 'Desactivar_Materias', 'Permite desactivar materias.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Materias'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Libros
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('LIBROS.VER', 'Libros', 'Ver', 'Ver_Libros', 'Permite ver el listado de libros.'),
('LIBROS.CREAR', 'Libros', 'Crear', 'Crear_Libros', 'Permite crear libros.'),
('LIBROS.EDITAR', 'Libros', 'Editar', 'Editar_Libros', 'Permite editar libros.'),
('LIBROS.ACTIVAR', 'Libros', 'Activar', 'Activar_Libros', 'Permite activar libros.'),
('LIBROS.DESACTIVAR', 'Libros', 'Desactivar', 'Desactivar_Libros', 'Permite desactivar libros.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Libros'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Uniformes (Requerimiento 18: catálogo de precios de uniformes)
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('UNIFORMES.VER', 'Uniformes', 'Ver', 'Ver_Uniformes', 'Permite ver el listado de uniformes.'),
('UNIFORMES.CREAR', 'Uniformes', 'Crear', 'Crear_Uniformes', 'Permite crear uniformes.'),
('UNIFORMES.EDITAR', 'Uniformes', 'Editar', 'Editar_Uniformes', 'Permite editar uniformes.'),
('UNIFORMES.ACTIVAR', 'Uniformes', 'Activar', 'Activar_Uniformes', 'Permite activar uniformes.'),
('UNIFORMES.DESACTIVAR', 'Uniformes', 'Desactivar', 'Desactivar_Uniformes', 'Permite desactivar uniformes.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Uniformes'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Pago Uniformes (registro de pagos de uniformes por encargado)
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PAGO_UNIFORMES.VER', 'Pago Uniformes', 'Ver', 'Ver_PagoUniformes', 'Permite ver el listado de pagos de uniformes.'),
('PAGO_UNIFORMES.CREAR', 'Pago Uniformes', 'Crear', 'Crear_PagoUniformes', 'Permite registrar pagos de uniformes.'),
('PAGO_UNIFORMES.ANULAR', 'Pago Uniformes', 'Anular', 'Anular_PagoUniformes', 'Permite anular pagos de uniformes.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Pago Uniformes'
where r.nombre = 'ADMINISTRADOR';

-- Libros: permiso dedicado para la vinculación con grados (libro_grado).
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('LIBROS.GESTIONAR.GRADOS', 'Libros', 'Gestionar grados', 'GestionarGrados_Libros',
 'Permite ver y vincular los grados de un libro.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso from roles r
join permisos p on p.codigo = 'LIBROS.GESTIONAR.GRADOS'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Paquetes
-- ================================================
-- Catálogo CRUD completo + permiso dedicado para la vinculación con libros
-- (paquete_libros), mismo criterio que LIBROS.GESTIONAR.GRADOS.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PAQUETES.VER', 'Paquetes', 'Ver', 'Ver_Paquetes', 'Permite ver el listado de paquetes de libros.'),
('PAQUETES.CREAR', 'Paquetes', 'Crear', 'Crear_Paquetes', 'Permite crear paquetes de libros.'),
('PAQUETES.EDITAR', 'Paquetes', 'Editar', 'Editar_Paquetes', 'Permite editar paquetes de libros.'),
('PAQUETES.ACTIVAR', 'Paquetes', 'Activar', 'Activar_Paquetes', 'Permite activar paquetes de libros.'),
('PAQUETES.DESACTIVAR', 'Paquetes', 'Desactivar', 'Desactivar_Paquetes', 'Permite desactivar paquetes de libros.'),
('PAQUETES.GESTIONAR.LIBROS', 'Paquetes', 'Gestionar libros', 'GestionarLibros_Paquetes',
 'Permite ver y vincular los libros de un paquete.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Paquetes'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Suspensiones
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('SUSPENSIONES.VER', 'Suspensiones', 'Ver', 'Ver_Suspensiones', 'Permite ver el listado de suspensiones.'),
('SUSPENSIONES.CREAR', 'Suspensiones', 'Crear', 'Crear_Suspensiones', 'Permite crear suspensiones.'),
('SUSPENSIONES.EDITAR', 'Suspensiones', 'Editar', 'Editar_Suspensiones', 'Permite editar suspensiones.'),
('SUSPENSIONES.ACTIVAR', 'Suspensiones', 'Activar', 'Activar_Suspensiones', 'Permite activar suspensiones.'),
('SUSPENSIONES.ANULAR', 'Suspensiones', 'Anular', 'Anular_Suspensiones', 'Permite anular suspensiones.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Suspensiones'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Documentación Académica: catálogo de Documentos y Entregas
-- ================================================
-- documentos_entrega pasa a manejar estado activo/inactivo igual que el
-- resto de catálogos maestros (materias, libros, etc.), en vez de
-- eliminarse físicamente.
ALTER TABLE documentos_entrega
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE documentos_entrega
    ADD CONSTRAINT uq_documento_entrega UNIQUE (nombre);

-- Evita que un mismo alumno tenga dos registros de entrega para el mismo
-- documento en el mismo ciclo: ese caso se edita, no se duplica.
ALTER TABLE entrega_documentos
    ADD CONSTRAINT uq_entrega_alumno_doc_ciclo UNIQUE (id_alumno, id_documento, id_ciclo);

-- ================================================
-- Permisos: módulos Documentos y Entregas de Documentos
-- ================================================
-- El módulo "Entregas de Documentos" no lleva ACTIVAR/DESACTIVAR porque su
-- estado es el enum pendiente/entregado/incompleto, no un booleano on/off.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('DOCUMENTOS.VER', 'Documentos', 'Ver', 'Ver_Documentos', 'Permite ver el listado de documentos.'),
('DOCUMENTOS.CREAR', 'Documentos', 'Crear', 'Crear_Documentos', 'Permite crear documentos.'),
('DOCUMENTOS.EDITAR', 'Documentos', 'Editar', 'Editar_Documentos', 'Permite editar documentos.'),
('DOCUMENTOS.ACTIVAR', 'Documentos', 'Activar', 'Activar_Documentos', 'Permite activar documentos.'),
('DOCUMENTOS.DESACTIVAR', 'Documentos', 'Desactivar', 'Desactivar_Documentos', 'Permite desactivar documentos.'),

('ENTREGAS_DOCUMENTOS.VER', 'Entregas de Documentos', 'Ver', 'Ver_EntregasDocumentos', 'Permite ver el listado de entregas de documentos.'),
('ENTREGAS_DOCUMENTOS.CREAR', 'Entregas de Documentos', 'Crear', 'Crear_EntregasDocumentos', 'Permite crear entregas de documentos.'),
('ENTREGAS_DOCUMENTOS.EDITAR', 'Entregas de Documentos', 'Editar', 'Editar_EntregasDocumentos', 'Permite editar entregas de documentos.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Documentos', 'Entregas de Documentos')
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Recepción de estudiantes: semanas de recepción y su detalle por catedrático
-- ================================================
-- recepcion_semanal (una fila por semana, ligada al ciclo escolar) y
-- detalle_recepcion (qué catedrático cubre qué turno esa semana) ya existían
-- creadas a mano en la BD real sin columna estado; se ajustaron para seguir
-- la regla del proyecto de nunca borrar físico (igual que
-- rol_permiso/usuario_permiso/tipo_empleado_cargo).
CREATE TABLE recepcion_semanal (
    id_recepcion INT AUTO_INCREMENT,
    id_ciclo INT NOT NULL,
    semana_inicio DATE NOT NULL,
    semana_fin DATE NOT NULL,
    estado TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT pk_recepcion_semanal PRIMARY KEY (id_recepcion),
    CONSTRAINT fk_recep_ciclo FOREIGN KEY (id_ciclo) REFERENCES ciclo_escolar(id_ciclo)
);

-- id_empleado referencia catedraticos (no empleados directo): solo un
-- catedrático puede quedar asignado a la recepción, no cualquier empleado.
-- uq_detalle_recepcion_empleado evita asignar dos veces al mismo catedrático
-- en la misma semana (para cambiarle el turno se edita esa fila, no se duplica).
CREATE TABLE detalle_recepcion (
    id_detalle INT AUTO_INCREMENT,
    id_recepcion INT NOT NULL,
    id_empleado INT NOT NULL,
    turno ENUM('entrada','salida','ambos') NOT NULL DEFAULT 'ambos',
    estado TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT pk_detalle_recepcion PRIMARY KEY (id_detalle),
    CONSTRAINT uq_detalle_recepcion_empleado UNIQUE (id_recepcion, id_empleado),
    CONSTRAINT fk_det_recep_recep FOREIGN KEY (id_recepcion) REFERENCES recepcion_semanal(id_recepcion),
    CONSTRAINT fk_det_recep_empleado FOREIGN KEY (id_empleado) REFERENCES catedraticos(id_empleado)
);

-- ================================================
-- Permisos: módulo Recepción
-- ================================================
-- GESTIONAR.CATEDRATICOS es un permiso dedicado (no reutiliza "Editar"),
-- mismo criterio que TIPOS_EMPLEADO.GESTIONAR.CARGOS: cubre la pantalla de
-- vinculación de catedráticos+turno dentro de una semana de recepción.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('RECEPCION.VER', 'Recepcion', 'Ver', 'Ver_Recepcion', 'Permite ver el listado de semanas de recepcion.'),
('RECEPCION.CREAR', 'Recepcion', 'Crear', 'Crear_Recepcion', 'Permite crear una semana de recepcion.'),
('RECEPCION.EDITAR', 'Recepcion', 'Editar', 'Editar_Recepcion', 'Permite editar una semana de recepcion.'),
('RECEPCION.ANULAR', 'Recepcion', 'Anular', 'Anular_Recepcion', 'Permite anular una semana de recepcion.'),
('RECEPCION.ACTIVAR', 'Recepcion', 'Activar', 'Activar_Recepcion', 'Permite activar una semana de recepcion.'),
('RECEPCION.GESTIONAR.CATEDRATICOS', 'Recepcion', 'Gestionar catedraticos', 'GestionarCatedraticos_Recepcion', 'Permite ver y asignar los catedraticos encargados de una semana de recepcion.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Recepcion'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Actividades
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ACTIVIDADES.VER', 'Actividades', 'Ver', 'Ver_Actividades', 'Permite ver el listado de actividades.'),
('ACTIVIDADES.CREAR', 'Actividades', 'Crear', 'Crear_Actividades', 'Permite crear actividades.'),
('ACTIVIDADES.EDITAR', 'Actividades', 'Editar', 'Editar_Actividades', 'Permite editar actividades.'),
('ACTIVIDADES.ACTIVAR', 'Actividades', 'Activar', 'Activar_Actividades', 'Permite activar actividades.'),
('ACTIVIDADES.ANULAR', 'Actividades', 'Anular', 'Anular_Actividades', 'Permite anular actividades.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Actividades'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Requerimiento: Gestión de Grados — estado boolean e índices únicos por
-- jerarquía (Nivel Educativo -> Grados -> Secciones)
-- ================================================
-- nivel_educativo no tenía columna estado; grados y secciones la tenían
-- como ENUM('activo','inactivo'). Se unifican a boolean + CASE WHEN al
-- leer, mismo patrón que materias/empleados/actividades.


-- Un grado "Primero" puede repetirse en dos niveles distintos (ej. Primero
-- Primaria / Primero Básico), pero no dos veces dentro del MISMO nivel.
ALTER TABLE grados ADD CONSTRAINT uq_grado_nivel_nombre UNIQUE (id_nivel, nombre);

-- Una sección "A" se repite en todos los grados, pero no dos veces dentro
-- del MISMO grado.
ALTER TABLE secciones ADD CONSTRAINT uq_seccion_grado_nombre UNIQUE (id_grado, nombre);

-- nivel_educativo sí es único de forma global (solo existen 3: Preprimaria,
-- Primaria, Básico).
ALTER TABLE nivel_educativo ADD CONSTRAINT uq_nivel_nombre UNIQUE (nombre);

-- ================================================
-- Permisos: módulos Nivel Educativo, Grados y Secciones
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('NIVEL_EDUCATIVO.VER', 'Nivel Educativo', 'Ver', 'Ver_NivelEducativo', 'Permite ver el listado de niveles educativos.'),
('NIVEL_EDUCATIVO.CREAR', 'Nivel Educativo', 'Crear', 'Crear_NivelEducativo', 'Permite crear niveles educativos.'),
('NIVEL_EDUCATIVO.EDITAR', 'Nivel Educativo', 'Editar', 'Editar_NivelEducativo', 'Permite editar niveles educativos.'),
('NIVEL_EDUCATIVO.ACTIVAR', 'Nivel Educativo', 'Activar', 'Activar_NivelEducativo', 'Permite activar niveles educativos.'),
('NIVEL_EDUCATIVO.DESACTIVAR', 'Nivel Educativo', 'Desactivar', 'Desactivar_NivelEducativo', 'Permite desactivar niveles educativos.'),

('GRADOS.VER', 'Grados', 'Ver', 'Ver_Grados', 'Permite ver el listado de grados.'),
('GRADOS.CREAR', 'Grados', 'Crear', 'Crear_Grados', 'Permite crear grados.'),
('GRADOS.EDITAR', 'Grados', 'Editar', 'Editar_Grados', 'Permite editar grados.'),
('GRADOS.ACTIVAR', 'Grados', 'Activar', 'Activar_Grados', 'Permite activar grados.'),
('GRADOS.DESACTIVAR', 'Grados', 'Desactivar', 'Desactivar_Grados', 'Permite desactivar grados.'),

('SECCIONES.VER', 'Secciones', 'Ver', 'Ver_Secciones', 'Permite ver el listado de secciones.'),
('SECCIONES.CREAR', 'Secciones', 'Crear', 'Crear_Secciones', 'Permite crear secciones.'),
('SECCIONES.EDITAR', 'Secciones', 'Editar', 'Editar_Secciones', 'Permite editar secciones.'),
('SECCIONES.ACTIVAR', 'Secciones', 'Activar', 'Activar_Secciones', 'Permite activar secciones.'),
('SECCIONES.DESACTIVAR', 'Secciones', 'Desactivar', 'Desactivar_Secciones', 'Permite desactivar secciones.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Nivel Educativo', 'Grados', 'Secciones')
where r.nombre = 'ADMINISTRADOR';

-- Grados: permiso dedicado para la vinculación con materias (materia_grado),
-- mismo criterio que LIBROS.GESTIONAR.GRADOS.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('GRADOS.GESTIONAR.MATERIAS', 'Grados', 'Gestionar materias', 'GestionarMaterias_Grados',
 'Permite ver y vincular las materias de un grado.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso from roles r
join permisos p on p.codigo = 'GRADOS.GESTIONAR.MATERIAS'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulos Asignaciones Docente y Horarios
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ASIGNACIONES_DOCENTE.VER', 'Asignaciones Docente', 'Ver', 'Ver_AsignacionesDocente', 'Permite ver el listado de asignaciones de catedráticos.'),
('ASIGNACIONES_DOCENTE.CREAR', 'Asignaciones Docente', 'Crear', 'Crear_AsignacionesDocente', 'Permite asignar un catedrático a una materia, grado y sección.'),
('ASIGNACIONES_DOCENTE.EDITAR', 'Asignaciones Docente', 'Editar', 'Editar_AsignacionesDocente', 'Permite editar una asignación de catedrático.'),
('ASIGNACIONES_DOCENTE.ACTIVAR', 'Asignaciones Docente', 'Activar', 'Activar_AsignacionesDocente', 'Permite activar una asignación de catedrático.'),
('ASIGNACIONES_DOCENTE.DESACTIVAR', 'Asignaciones Docente', 'Desactivar', 'Desactivar_AsignacionesDocente', 'Permite desactivar una asignación de catedrático.'),

('HORARIOS.VER', 'Horarios', 'Ver', 'Ver_Horarios', 'Permite ver el listado de horarios.'),
('HORARIOS.CREAR', 'Horarios', 'Crear', 'Crear_Horarios', 'Permite crear horarios.'),
('HORARIOS.EDITAR', 'Horarios', 'Editar', 'Editar_Horarios', 'Permite editar horarios.'),
('HORARIOS.ACTIVAR', 'Horarios', 'Activar', 'Activar_Horarios', 'Permite activar horarios.'),
('HORARIOS.DESACTIVAR', 'Horarios', 'Desactivar', 'Desactivar_Horarios', 'Permite desactivar horarios.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Asignaciones Docente', 'Horarios')
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Índices: pantalla de cátedras agrupadas por catedrático
-- ================================================

-- Índice para listar rápido las cátedras de un catedrático (nueva pantalla agrupada por catedrático)
ALTER TABLE asignaciones_docente ADD INDEX idx_asig_empleado_ciclo (id_empleado, id_ciclo);

-- Índice para resolver rápido "grados donde esta materia está activa" (asignación masiva de
-- una materia a todos los grados, ej. Inglés/Música dados por un solo catedrático)
ALTER TABLE materia_grado ADD INDEX idx_materia_grado_materia (id_materia, estado);

-- ================================================
-- Permisos: módulo Inscripciones
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('INSCRIPCIONES.VER', 'Inscripciones', 'Ver', 'Ver_Inscripciones', 'Permite ver el listado de inscripciones.'),
('INSCRIPCIONES.CREAR', 'Inscripciones', 'Crear', 'Crear_Inscripciones', 'Permite inscribir un alumno a una sección.'),
('INSCRIPCIONES.EDITAR', 'Inscripciones', 'Editar', 'Editar_Inscripciones', 'Permite cambiar de sección a un alumno inscrito.'),
('INSCRIPCIONES.ACTIVAR', 'Inscripciones', 'Activar', 'Activar_Inscripciones', 'Permite reactivar una inscripción dada de baja.'),
('INSCRIPCIONES.DESACTIVAR', 'Inscripciones', 'Desactivar', 'Desactivar_Inscripciones', 'Permite dar de baja una inscripción.');

-- Se otorgan al rol ADMINISTRADOR, igual que el resto de permisos del sistema.
insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Inscripciones'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Historial de traslados de sección (Inscripciones)
-- ================================================
-- Registro histórico puro: nunca se edita ni se desactiva, solo se acumula un
-- registro por cada traslado. Por eso no lleva columna `estado` (a diferencia
-- de suspensiones, donde el estado sí cambia). Reutiliza los permisos
-- INSCRIPCIONES.EDITAR/VER, no necesita permisos propios.
CREATE TABLE traslados_inscripcion (
    id_traslado        INT AUTO_INCREMENT,
    id_inscripcion     INT NOT NULL,
    id_seccion_origen  INT NOT NULL,
    id_seccion_destino INT NOT NULL,
    observacion        VARCHAR(255),
    fecha_traslado      DATE NOT NULL,
    CONSTRAINT pk_traslado PRIMARY KEY (id_traslado),
    CONSTRAINT fk_traslado_inscripcion  FOREIGN KEY (id_inscripcion)     REFERENCES inscripciones(id_inscripcion),
    CONSTRAINT fk_traslado_origen       FOREIGN KEY (id_seccion_origen)  REFERENCES secciones(id_seccion),
    CONSTRAINT fk_traslado_destino      FOREIGN KEY (id_seccion_destino) REFERENCES secciones(id_seccion)
);


-- Requerimiento 4 (ajuste): Gestión de calificaciones
-- ================================================
-- El CHECK original de `calificaciones.bimestre` limitaba a BETWEEN 1 AND 4,
-- amarrando en la BD el número de bimestres vigente. Se amplía a un techo
-- holgado (1 a 8): el número de bimestres VIGENTE (hoy 4) ya no lo controla
-- la BD, lo controla TOTAL_BIMESTRES en el backend (src/common/constantes.ts),
-- que valida el rango real y da un mensaje claro. Así, si el colegio pasa a
-- 5+ bimestres, solo se cambia la constante, sin migrar la BD.
-- Nota: el CHECK original no tenía nombre explícito, por lo que MySQL le
-- asignó el nombre autogenerado `calificaciones_chk_1` (el primer CHECK sin
-- nombre de la tabla); si al ejecutar esto MySQL reporta que ese nombre no
-- existe, verificar el nombre real con SHOW CREATE TABLE calificaciones.
ALTER TABLE calificaciones DROP CHECK calificaciones_chk_1;
ALTER TABLE calificaciones ADD CONSTRAINT chk_calificacion_bimestre CHECK (bimestre BETWEEN 1 AND 8);

-- ================================================
-- Permisos: módulo Calificaciones
-- ================================================
-- Un único permiso para guardar/actualizar notas (CALIFICACIONES.REGISTRAR)
-- porque el guardado es upsert (INSERT ... ON DUPLICATE KEY UPDATE), no hay
-- alta y edición separadas como en otros módulos.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('CALIFICACIONES.VER', 'Calificaciones', 'Ver', 'Ver_Calificaciones', 'Permite ver planillas y boletas de calificaciones.'),
('CALIFICACIONES.REGISTRAR', 'Calificaciones', 'Registrar', 'Registrar_Calificaciones', 'Permite guardar o actualizar notas de los alumnos.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Calificaciones'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulo Pago Actividades (Requerimiento 19: registro de pagos de actividades por encargado)
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PAGO_ACTIVIDADES.VER', 'Pago Actividades', 'Ver', 'Ver_PagoActividades', 'Permite ver el listado de pagos de actividades.'),
('PAGO_ACTIVIDADES.CREAR', 'Pago Actividades', 'Crear', 'Crear_PagoActividades', 'Permite registrar pagos de actividades.'),
('PAGO_ACTIVIDADES.ANULAR', 'Pago Actividades', 'Anular', 'Anular_PagoActividades', 'Permite anular pagos de actividades.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Pago Actividades'
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos: módulos Pago-Inscripciones y Precios-Inscripcion (Requerimiento 15: pago de inscripciones)
-- ================================================
-- A diferencia de los módulos migrados de espacio a guion más abajo, estos
-- permisos ya se crearon directamente con guion (convención ya establecida
-- para cuando este archivo se escribió).
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PAGO_INSCRIPCIONES.VER',    'Pago-Inscripciones', 'Ver',    'Ver_PagoInscripciones',    'Permite ver el listado de pagos de inscripción.'),
('PAGO_INSCRIPCIONES.CREAR',  'Pago-Inscripciones', 'Crear',  'Crear_PagoInscripciones',  'Permite registrar pagos de inscripción.'),
('PAGO_INSCRIPCIONES.ANULAR', 'Pago-Inscripciones', 'Anular', 'Anular_PagoInscripciones', 'Permite anular pagos de inscripción.'),
('PRECIOS_INSCRIPCION.VER',    'Precios-Inscripcion', 'Ver',    'Ver_PreciosInscripcion',    'Permite ver los precios y el descuento de inscripción por ciclo.'),
('PRECIOS_INSCRIPCION.EDITAR', 'Precios-Inscripcion', 'Editar', 'Editar_PreciosInscripcion', 'Permite configurar los precios y el descuento de inscripción por ciclo.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Pago-Inscripciones', 'Precios-Inscripcion')
where r.nombre = 'ADMINISTRADOR';

-- Agregado (2026-08-22): activar/desactivar precios de inscripción (ver ALTER
-- de precios_inscripcion.estado más arriba). Insert separado del bloque de
-- arriba porque ese ya se ejecutó antes; re-correrlo completo fallaría por
-- duplicados en rol_permiso.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PRECIOS_INSCRIPCION.ACTIVAR',    'Precios-Inscripcion', 'Activar',    'Activar_PreciosInscripcion',    'Permite reactivar un precio de inscripción desactivado.'),
('PRECIOS_INSCRIPCION.DESACTIVAR', 'Precios-Inscripcion', 'Desactivar', 'Desactivar_PreciosInscripcion', 'Permite desactivar un precio de inscripción.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Precios-Inscripcion' and p.accion in ('Activar', 'Desactivar')
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Migración (2026-08-20): espacio -> guion en modulo/accion de permisos
-- ================================================
-- Motivo: `modulo` y `accion` de la tabla `permisos` se comparan como texto
-- literal en el frontend (permisosService.puede/puedeModulo), repetido a mano
-- en cada pantalla que los usa. Los valores con espacio eran más propensos a
-- quedar escritos de forma distinta entre archivos (mayúscula, plural,
-- preposición) sin que nada lo detectara. Se decidió reemplazar el espacio
-- por guion en los 7 módulos y 10 pares módulo/acción que lo tenían,
-- manteniendo el resto de la palabra sin cambios (sin renombrar, sin tocar
-- mayúsculas). Los INSERT originales de arriba NO se modifican ni se borran:
-- siguen representando el estado real con el que se creó cada permiso. Los
-- UPDATE de abajo son los que se ejecutaron contra la base de datos en uso
-- para aplicar el cambio, ya confirmados (ver verificación al final).

-- --- Módulos (referencian su INSERT original de arriba) ---
UPDATE permisos SET modulo = 'Ciclo-Escolar' WHERE modulo = 'Ciclo Escolar';
-- Insertado originalmente en "Permisos: módulo Ciclo Escolar" (línea ~668).

UPDATE permisos SET modulo = 'Asignaciones-Docente' WHERE modulo = 'Asignaciones Docente';
-- Insertado originalmente en "Permisos: módulos Asignaciones Docente y Horarios" (línea ~1080).

UPDATE permisos SET modulo = 'Entregas-de-Documentos' WHERE modulo = 'Entregas de Documentos';
-- Insertado originalmente en "Permisos: módulos Documentos y Entregas de Documentos" (línea ~929, filas ENTREGAS_DOCUMENTOS.*).

UPDATE permisos SET modulo = 'Nivel-Educativo' WHERE modulo = 'Nivel Educativo';
-- Insertado originalmente en "Permisos: módulos Nivel Educativo, Grados y Secciones" (línea ~1041).

UPDATE permisos SET modulo = 'Tipos-de-Empleado' WHERE modulo = 'Tipos de Empleado';
-- Insertado originalmente en "Permisos: módulos Cargos, Tipos de Empleado y Empleados" (línea ~564).

UPDATE permisos SET modulo = 'Pago-Uniformes' WHERE modulo = 'Pago Uniformes';
-- Insertado originalmente en "Permisos: módulo Pago Uniformes" (línea ~849).

UPDATE permisos SET modulo = 'Pago-Actividades' WHERE modulo = 'Pago Actividades';
-- Insertado originalmente en "Permisos: módulo Pago Actividades" (línea ~1182).

-- --- Acciones que sí tenían INSERT documentado en este archivo ---
UPDATE permisos SET accion = 'Gestionar-cargos' WHERE codigo = 'TIPOS_EMPLEADO.GESTIONAR.CARGOS';
-- Insertado originalmente en "Vinculación many-to-many: Tipos de Empleado <-> Cargos" (línea ~617).

UPDATE permisos SET accion = 'Gestionar-encargados' WHERE codigo = 'ALUMNOS.GESTIONAR.ENCARGADOS';
-- Insertado originalmente en "Permisos: vínculo Alumno-Encargado" (línea ~785).

UPDATE permisos SET accion = 'Gestionar-alumnos' WHERE codigo = 'ENCARGADOS.GESTIONAR.ALUMNOS';
-- Insertado originalmente en "Permisos: vínculo Alumno-Encargado" (línea ~786).

UPDATE permisos SET accion = 'Gestionar-grados' WHERE codigo = 'LIBROS.GESTIONAR.GRADOS';
-- Insertado originalmente como comentario "Libros: permiso dedicado para la vinculación con grados" (línea ~861).

UPDATE permisos SET accion = 'Gestionar-libros' WHERE codigo = 'PAQUETES.GESTIONAR.LIBROS';
-- Insertado originalmente en "Permisos: módulo Paquetes" (línea ~875, última fila del INSERT).

UPDATE permisos SET accion = 'Gestionar-materias' WHERE codigo = 'GRADOS.GESTIONAR.MATERIAS';
-- Insertado originalmente como comentario "Grados: permiso dedicado para la vinculación con materias" (línea ~1068).

UPDATE permisos SET accion = 'Gestionar-catedraticos' WHERE codigo = 'RECEPCION.GESTIONAR.CATEDRATICOS';
-- Insertado originalmente en "Permisos: módulo Recepción" (línea ~987, última fila del INSERT).

-- --- Acciones sin INSERT documentado en este archivo ---
-- Los permisos de los módulos Usuarios, Roles y Permisos nunca se agregaron
-- a este archivo: se crearon directo en la base de datos en uso y el dump
-- nunca se actualizó (ver también la nota de ROLES.GESTIONAR.PERMISOS /
-- USUARIOS.GESTIONAR.PERMISOS más abajo, agregados como catálogo el
-- 2026-07-16). No se reconstruye aquí el INSERT faltante, solo se deja
-- constancia de que estos 3 UPDATE son la primera vez que este archivo
-- documenta su existencia.
UPDATE permisos SET accion = 'Cambiar-contraseña' WHERE codigo = 'USUARIOS.CAMBIAR.CONTRASENIA';
UPDATE permisos SET accion = 'Gestionar-permisos' WHERE codigo = 'USUARIOS.GESTIONAR.PERMISOS';
UPDATE permisos SET accion = 'Gestionar-permisos' WHERE codigo = 'ROLES.GESTIONAR.PERMISOS';

-- --- Verificación ---
-- Ejecutado el 2026-08-20 contra la base de datos en uso, dentro de una
-- transacción: 40 filas afectadas (30 por los 7 UPDATE de módulo + 10 por los
-- UPDATE de acción por código), confirmado con
-- `SELECT codigo, modulo, accion FROM permisos WHERE modulo LIKE '% %' OR accion LIKE '% %';`
-- devolviendo 0 filas antes de hacer COMMIT.

-- ================================================
-- Empleados y Encargados: formato de teléfono/dpi/nit (CHECK constraints)
-- ================================================
-- Nueva regla de negocio: teléfono de empleado y de encargado deben tener
-- exactamente 8 dígitos numéricos (antes se guardaba cualquier texto, incluso
-- con guion, ej. "5555-5555"); el NIT de empleado debe ser solo dígitos, sin
-- guion (antes el backend a veces quitaba el guion y a veces no, según el
-- caso, lo cual era inconsistente); el DPI ya se validaba en frontend/backend
-- como 13 dígitos pero no tenía respaldo a nivel de base de datos.
--
-- Las columnas se mantienen VARCHAR a propósito (no se cambian a INT/BIGINT):
-- son identificadores, no cantidades con las que se opera aritméticamente, y
-- un tipo numérico perdería ceros a la izquierda si algún día aparecen. La
-- integridad de formato/longitud se hace con CHECK (MySQL 8.0.16+ los aplica
-- de verdad, no solo los acepta y los ignora como en versiones viejas).
--
-- Antes de agregar el CHECK de empleados se verificó que ningún registro
-- existente lo violara: solo el empleado id_empleado=5 tenía telefono
-- '4444-4444' (con guion), se normalizó a '44444444'. DPI y NIT existentes ya
-- cumplían. Ningún encargado violaba la regla de teléfono.
UPDATE empleados SET telefono = '44444444' WHERE id_empleado = 5;

ALTER TABLE empleados
    ADD CONSTRAINT chk_empleado_telefono CHECK (telefono REGEXP '^[0-9]{8}$'),
    ADD CONSTRAINT chk_empleado_dpi CHECK (dpi REGEXP '^[0-9]{13}$'),
    ADD CONSTRAINT chk_empleado_nit CHECK (nit IS NULL OR nit REGEXP '^[0-9]+$');

ALTER TABLE encargados
    ADD CONSTRAINT chk_encargado_telefono CHECK (telefono IS NULL OR telefono REGEXP '^[0-9]{8}$');

-- --- Verificación ---
-- Ejecutado el 2026-08-22 contra la base de datos en uso. Se confirmó con
-- `SELECT CONSTRAINT_NAME, CHECK_CLAUSE FROM information_schema.CHECK_CONSTRAINTS
--  WHERE CONSTRAINT_SCHEMA='colegio' AND CONSTRAINT_NAME LIKE 'chk_%';` que los
-- 4 constraints quedaron activos, y se probó en una transacción con ROLLBACK
-- que un UPDATE con teléfono '5555-555' y con nit '123-456' los rechaza
-- (ERROR 3819, Check constraint violated).

-- ================================================
-- Permisos: módulo Pago-Libros (Requerimiento 16: pago de libros, migrado a
-- cabecera + detalle — ver ALTER/CREATE de pagos_libros/detalle_pago_libro
-- más arriba)
-- ================================================
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('PAGO_LIBROS.VER',    'Pago-Libros', 'Ver',    'Ver_PagoLibros',    'Permite ver el listado de pagos de libros.'),
('PAGO_LIBROS.CREAR',  'Pago-Libros', 'Crear',  'Crear_PagoLibros',  'Permite registrar pagos de libros.'),
('PAGO_LIBROS.ANULAR', 'Pago-Libros', 'Anular', 'Anular_PagoLibros', 'Permite anular pagos de libros.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso from roles r
join permisos p on p.modulo = 'Pago-Libros'
where r.nombre = 'ADMINISTRADOR';

-- --- Verificación ---
-- Ejecutado el 2026-08-26 contra la base de datos en uso. Se confirmó con
-- `SELECT p.codigo, p.modulo, p.accion, p.estado, r.nombre AS rol FROM permisos p
--  LEFT JOIN rol_permiso rp ON rp.id_permiso = p.id_permiso LEFT JOIN roles r
--  ON r.id_rol = rp.id_rol WHERE p.modulo = 'Pago-Libros' ORDER BY p.codigo;`
-- que las 3 filas quedaron con estado=1 y otorgadas al rol ADMINISTRADOR.

-- ================================================
-- Migración (2026-08-28): Documentación Académica — "entrega" pasa a ser
-- "recepción", y el catálogo "documentos_entrega" pasa a ser "tipo_documento"
-- ================================================
-- Motivo: el módulo registra la recepción de documentos que la escuela recibe
-- del alumno/encargado, no una entrega que la escuela hace; "entrega" describía
-- mal la operación real. De paso, "documentos_entrega" (catálogo de tipos de
-- documento) se renombra a "tipo_documento": las dos tablas originales tenían
-- casi el mismo nombre en orden invertido (documentos_entrega / entrega_documentos),
-- que era la causa de fondo de la confusión.
-- Los CREATE TABLE originales de arriba (línea ~290, "documentos_entrega" y
-- "entrega_documentos"), el ALTER de estado/UNIQUE (línea ~1253) y el INSERT de
-- permisos original (línea ~1267, "Permisos: módulos Documentos y Entregas de
-- Documentos") NO se modifican ni se borran: siguen representando el estado con
-- el que se crearon. Lo de abajo es lo que se ejecutó contra la base de datos en
-- uso para aplicar el rename, dentro de una transacción.

-- --- Tabla transaccional: entrega_documentos -> recepcion_documentos ---
ALTER TABLE entrega_documentos DROP FOREIGN KEY fk_entrega_alumno;
ALTER TABLE entrega_documentos DROP FOREIGN KEY fk_entrega_doc;
ALTER TABLE entrega_documentos DROP FOREIGN KEY fk_entrega_ciclo;

RENAME TABLE entrega_documentos TO recepcion_documentos;

ALTER TABLE recepcion_documentos
    RENAME INDEX uq_entrega_alumno_doc_ciclo TO uq_recepcion_alumno_tipo_ciclo;

ALTER TABLE recepcion_documentos
    CHANGE COLUMN id_entrega    id_recepcion      INT  NOT NULL AUTO_INCREMENT,
    CHANGE COLUMN id_documento  id_tipo_documento INT  NOT NULL,
    CHANGE COLUMN fecha_entrega fecha_recepcion   DATE NULL;

-- --- Tabla catálogo: documentos_entrega -> tipo_documento ---
RENAME TABLE documentos_entrega TO tipo_documento;

ALTER TABLE tipo_documento
    RENAME INDEX uq_documento_entrega TO uq_tipo_documento;

ALTER TABLE tipo_documento
    CHANGE COLUMN id_documento id_tipo_documento INT NOT NULL AUTO_INCREMENT;

-- --- Se recrean las FK de recepcion_documentos apuntando a los nombres nuevos ---
ALTER TABLE recepcion_documentos
    ADD CONSTRAINT fk_recepcion_alumno        FOREIGN KEY (id_alumno)         REFERENCES alumnos(id_alumno),
    ADD CONSTRAINT fk_recepcion_tipo_documento FOREIGN KEY (id_tipo_documento) REFERENCES tipo_documento(id_tipo_documento),
    ADD CONSTRAINT fk_recepcion_ciclo         FOREIGN KEY (id_ciclo)          REFERENCES ciclo_escolar(id_ciclo);

-- --- Permisos: se actualizan en el lugar (mismo id_permiso, para no romper
-- las filas ya existentes en rol_permiso) ---
UPDATE permisos SET codigo='TIPOS_DOCUMENTO.VER',        modulo='Tipos-de-Documento', nombre='Ver_TiposDocumento',        descripcion='Permite ver el listado de tipos de documento.'        WHERE codigo='DOCUMENTOS.VER';
UPDATE permisos SET codigo='TIPOS_DOCUMENTO.CREAR',      modulo='Tipos-de-Documento', nombre='Crear_TiposDocumento',      descripcion='Permite crear tipos de documento.'                    WHERE codigo='DOCUMENTOS.CREAR';
UPDATE permisos SET codigo='TIPOS_DOCUMENTO.EDITAR',     modulo='Tipos-de-Documento', nombre='Editar_TiposDocumento',     descripcion='Permite editar tipos de documento.'                   WHERE codigo='DOCUMENTOS.EDITAR';
UPDATE permisos SET codigo='TIPOS_DOCUMENTO.ACTIVAR',    modulo='Tipos-de-Documento', nombre='Activar_TiposDocumento',    descripcion='Permite activar tipos de documento.'                  WHERE codigo='DOCUMENTOS.ACTIVAR';
UPDATE permisos SET codigo='TIPOS_DOCUMENTO.DESACTIVAR', modulo='Tipos-de-Documento', nombre='Desactivar_TiposDocumento', descripcion='Permite desactivar tipos de documento.'               WHERE codigo='DOCUMENTOS.DESACTIVAR';

UPDATE permisos SET codigo='RECEPCION_DOCUMENTOS.VER',    modulo='Recepcion-de-Documentos', nombre='Ver_RecepcionDocumentos',    descripcion='Permite ver el listado de recepciones de documentos.' WHERE codigo='ENTREGAS_DOCUMENTOS.VER';
UPDATE permisos SET codigo='RECEPCION_DOCUMENTOS.CREAR',  modulo='Recepcion-de-Documentos', nombre='Crear_RecepcionDocumentos',  descripcion='Permite registrar recepciones de documentos.'         WHERE codigo='ENTREGAS_DOCUMENTOS.CREAR';
UPDATE permisos SET codigo='RECEPCION_DOCUMENTOS.EDITAR', modulo='Recepcion-de-Documentos', nombre='Editar_RecepcionDocumentos', descripcion='Permite editar recepciones de documentos.'            WHERE codigo='ENTREGAS_DOCUMENTOS.EDITAR';

-- --- Verificación ---
-- Ejecutado el 2026-08-28 contra la base de datos en uso, dentro de una
-- transacción: `SHOW CREATE TABLE tipo_documento;` y `SHOW CREATE TABLE
-- recepcion_documentos;` confirmaron nombres de tabla, columnas, índice único
-- y las 3 foreign keys ya apuntando a tipo_documento(id_tipo_documento); un
-- SELECT sobre `permisos` confirmó las 8 filas (5 TIPOS_DOCUMENTO.* + 3
-- RECEPCION_DOCUMENTOS.*) con el codigo/modulo/nombre/descripcion nuevos y el
-- mismo id_permiso de antes (rol_permiso no se tocó), antes de hacer COMMIT.

-- ================================================
-- Migración (2026-08-28): Recepción de Documentos — anular/activar registro,
-- y "entregado" pasa a llamarse "recibido" en el estado del trámite
-- ================================================
-- Motivo: se pidió poder anular una recepción registrada por error (alumno o
-- documento equivocado) y, si hace falta, activarla de nuevo — igual patrón
-- que activar/desactivar en el resto de catálogos. Esto es una dimensión
-- aparte del `estado` (pendiente/entregado/incompleto), que sigue midiendo el
-- avance del trámite: `activo` (boolean, TRUE = vigente) dice si el registro
-- cuenta o fue anulado. Se mantienen separados a propósito, para no perder el
-- estado del trámite al anular/activar y, sobre todo, porque el
-- UNIQUE(alumno, documento, ciclo) original no distinguía valores de un mismo
-- enum: si "anulado" fuera un cuarto valor de `estado`, una fila anulada
-- seguiría bloqueando para siempre volver a registrar esa misma combinación.
-- Con `activo` aparte, el UNIQUE se reconstruye sobre una columna generada
-- (`id_tipo_documento_activo`, NULL cuando activo=FALSE) para que solo exija
-- unicidad entre las filas vigentes; una anulada libera el lugar.
--
-- De paso, se corrigió el nombre del valor 'entregado' del enum `estado` a
-- 'recibido' (describe mejor que la escuela es quien recibe el documento, no
-- quien lo entrega — mismo motivo por el que el módulo ya se había renombrado
-- de "entrega" a "recepción" en la migración de arriba).
--
-- El CREATE TABLE original de entrega_documentos (línea ~297) y la migración
-- de rename de arriba (línea ~1702) NO se modifican ni se borran. Lo de abajo
-- es lo que se ejecutó contra la base de datos en uso, dentro de una
-- transacción.

-- --- activo: bandera de vigencia, separada de estado ---
-- uq_recepcion_alumno_tipo_ciclo era el único índice que arrancaba con
-- id_alumno, del que dependía fk_recepcion_alumno; se agrega un índice propio
-- antes de poder soltar ese unique para reconstruirlo.
ALTER TABLE recepcion_documentos ADD INDEX idx_recepcion_alumno (id_alumno);
ALTER TABLE recepcion_documentos DROP INDEX uq_recepcion_alumno_tipo_ciclo;

ALTER TABLE recepcion_documentos ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE recepcion_documentos
    ADD COLUMN id_tipo_documento_activo INT
        GENERATED ALWAYS AS (CASE WHEN activo THEN id_tipo_documento ELSE NULL END) VIRTUAL;

ALTER TABLE recepcion_documentos
    ADD CONSTRAINT uq_recepcion_alumno_tipo_ciclo UNIQUE (id_alumno, id_tipo_documento_activo, id_ciclo);

-- --- estado: 'entregado' -> 'recibido' (se agrega el valor nuevo, se migran
-- los datos existentes, y luego se quita el valor viejo) ---
ALTER TABLE recepcion_documentos
    MODIFY COLUMN estado ENUM('pendiente','entregado','incompleto','recibido') NOT NULL DEFAULT 'pendiente';
UPDATE recepcion_documentos SET estado = 'recibido' WHERE estado = 'entregado';
ALTER TABLE recepcion_documentos
    MODIFY COLUMN estado ENUM('pendiente','recibido','incompleto') NOT NULL DEFAULT 'pendiente';

-- --- Permisos: se agregan ANULAR/ACTIVAR al módulo ya existente ---
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('RECEPCION_DOCUMENTOS.ANULAR',  'Recepcion-de-Documentos', 'Anular',  'Anular_RecepcionDocumentos',  'Permite anular una recepcion de documento registrada por error.'),
('RECEPCION_DOCUMENTOS.ACTIVAR', 'Recepcion-de-Documentos', 'Activar', 'Activar_RecepcionDocumentos', 'Permite reactivar una recepcion de documento previamente anulada.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN ('RECEPCION_DOCUMENTOS.ANULAR', 'RECEPCION_DOCUMENTOS.ACTIVAR')
WHERE r.nombre = 'ADMINISTRADOR';

-- --- Verificación ---
-- Ejecutado el 2026-08-28 contra la base de datos en uso, dentro de una
-- transacción. `SHOW CREATE TABLE recepcion_documentos;` confirmó la columna
-- `activo`, la columna generada `id_tipo_documento_activo` y el UNIQUE
-- reconstruido sobre ella; `SELECT DISTINCT estado ...` confirmó que ya no
-- queda ningún 'entregado', solo 'recibido'/'pendiente'/'incompleto'. Se probó
-- además, en una segunda transacción con ROLLBACK: (1) anular una fila
-- (activo=0) y confirmar que se pudo insertar una nueva fila vigente con la
-- misma combinación alumno+documento+ciclo (el UNIQUE no bloqueó); (2) que
-- reactivar (activo=1) esa misma fila anulada mientras la nueva vigente sigue
-- existiendo choca con el UNIQUE (ER_DUP_ENTRY), como se esperaba. Se
-- confirmaron las 2 filas nuevas en `permisos` (RECEPCION_DOCUMENTOS.ANULAR y
-- .ACTIVAR) otorgadas al rol ADMINISTRADOR antes de hacer COMMIT.

-- ================================================
-- Migración (2026-08-28): tabla nueva entrega_documentos (el colegio ENTREGA
-- un documento al encargado, en vez de recibirlo)
-- ================================================
-- Motivo: el nombre `entrega_documentos` existió antes en esta base de datos
-- y fue renombrado a `recepcion_documentos` (ver migración de arriba,
-- "entrega" pasa a ser "recepción"). No hay colisión real -- aquella tabla
-- fue un RENAME TABLE, así que el nombre `entrega_documentos` está libre --
-- pero se deja explícito aquí que esta es una tabla NUEVA para un concepto
-- distinto, no la tabla vieja resucitada: `recepcion_documentos` registra
-- cuando el colegio RECIBE un documento del alumno/encargado (constancias de
-- inscripción externa, partidas, etc.); esta tabla registra el caso inverso,
-- cuando el colegio ENTREGA un documento (constancia, certificado, etc.) al
-- encargado, a nombre de un alumno, dejando constancia de qué empleado lo
-- entregó y a qué encargado. Comparte el catálogo `tipo_documento` con
-- recepción -- no se crea un catálogo aparte porque ambos módulos manejan el
-- mismo universo de tipos de documento (constancia, certificado, etc.), solo
-- que en sentido de flujo distinto.
-- Mismo patrón que `recepcion_documentos`: `activo` (boolean, vigencia del
-- registro) es independiente de `estado` (enum, progreso del trámite); la
-- columna virtual `id_tipo_documento_activo` es lo que permite que solo haya
-- UNA entrega activa por alumno+tipo_documento+ciclo, pero sí se puedan crear
-- registros nuevos si el anterior fue anulado.

CREATE TABLE entrega_documentos (
    id_entrega                 INT AUTO_INCREMENT,
    id_alumno                  VARCHAR(20) NOT NULL,
    id_tipo_documento          INT NOT NULL,
    id_ciclo                   INT NOT NULL,
    id_empleado                INT NOT NULL,
    id_encargado               INT NOT NULL,
    fecha_entrega               DATE NULL,
    estado                     ENUM('pendiente','entregado','incompleto') NOT NULL DEFAULT 'pendiente',
    activo                     BOOLEAN NOT NULL DEFAULT TRUE,
    id_tipo_documento_activo   INT GENERATED ALWAYS AS (CASE WHEN activo THEN id_tipo_documento ELSE NULL END) VIRTUAL,
    CONSTRAINT pk_entrega_documentos PRIMARY KEY (id_entrega),
    CONSTRAINT fk_entrega_alumno         FOREIGN KEY (id_alumno)         REFERENCES alumnos(id_alumno),
    CONSTRAINT fk_entrega_tipo_documento FOREIGN KEY (id_tipo_documento) REFERENCES tipo_documento(id_tipo_documento),
    CONSTRAINT fk_entrega_ciclo          FOREIGN KEY (id_ciclo)          REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT fk_entrega_empleado       FOREIGN KEY (id_empleado)       REFERENCES empleados(id_empleado),
    CONSTRAINT fk_entrega_encargado      FOREIGN KEY (id_encargado)      REFERENCES encargados(id_encargado),
    CONSTRAINT uq_entrega_alumno_tipo_ciclo UNIQUE (id_alumno, id_tipo_documento_activo, id_ciclo),
    INDEX idx_entrega_alumno (id_alumno)
);

-- --- Permisos: módulo nuevo "Entrega-Documentos" (sin "de" en medio, a
-- diferencia de "Recepcion-de-Documentos", por pedido explícito) ---
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('ENTREGA_DOCUMENTOS.VER',     'Entrega-Documentos', 'Ver',     'Ver_EntregaDocumentos',     'Permite ver el listado de entregas de documentos.'),
('ENTREGA_DOCUMENTOS.CREAR',   'Entrega-Documentos', 'Crear',   'Crear_EntregaDocumentos',   'Permite registrar una nueva entrega de documento.'),
('ENTREGA_DOCUMENTOS.EDITAR',  'Entrega-Documentos', 'Editar',  'Editar_EntregaDocumentos',  'Permite editar el estado/fecha de una entrega de documento.'),
('ENTREGA_DOCUMENTOS.ANULAR',  'Entrega-Documentos', 'Anular',  'Anular_EntregaDocumentos',  'Permite anular una entrega de documento registrada por error.'),
('ENTREGA_DOCUMENTOS.ACTIVAR', 'Entrega-Documentos', 'Activar', 'Activar_EntregaDocumentos', 'Permite reactivar una entrega de documento previamente anulada.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN (
  'ENTREGA_DOCUMENTOS.VER', 'ENTREGA_DOCUMENTOS.CREAR', 'ENTREGA_DOCUMENTOS.EDITAR',
  'ENTREGA_DOCUMENTOS.ANULAR', 'ENTREGA_DOCUMENTOS.ACTIVAR'
)
WHERE r.nombre = 'ADMINISTRADOR';

-- --- Verificación ---
-- Ejecutado el 2026-08-28 contra la base de datos en uso, dentro de una
-- transacción. Antes de crear la tabla se confirmó con `SHOW TABLES LIKE
-- 'entrega_documentos'` que el nombre estaba libre (0 filas). Tras el COMMIT,
-- `SHOW CREATE TABLE entrega_documentos;` devolvió:
--
-- CREATE TABLE `entrega_documentos` (
--   `id_entrega` int NOT NULL AUTO_INCREMENT,
--   `id_alumno` varchar(20) NOT NULL,
--   `id_tipo_documento` int NOT NULL,
--   `id_ciclo` int NOT NULL,
--   `id_empleado` int NOT NULL,
--   `id_encargado` int NOT NULL,
--   `fecha_entrega` date DEFAULT NULL,
--   `estado` enum('pendiente','entregado','incompleto') NOT NULL DEFAULT 'pendiente',
--   `activo` tinyint(1) NOT NULL DEFAULT '1',
--   `id_tipo_documento_activo` int GENERATED ALWAYS AS ((case when `activo` then `id_tipo_documento` else NULL end)) VIRTUAL,
--   PRIMARY KEY (`id_entrega`),
--   UNIQUE KEY `uq_entrega_alumno_tipo_ciclo` (`id_alumno`,`id_tipo_documento_activo`,`id_ciclo`),
--   KEY `fk_entrega_tipo_documento` (`id_tipo_documento`),
--   KEY `fk_entrega_ciclo` (`id_ciclo`),
--   KEY `fk_entrega_empleado` (`id_empleado`),
--   KEY `fk_entrega_encargado` (`id_encargado`),
--   KEY `idx_entrega_alumno` (`id_alumno`),
--   CONSTRAINT `fk_entrega_alumno` FOREIGN KEY (`id_alumno`) REFERENCES `alumnos` (`id_alumno`),
--   CONSTRAINT `fk_entrega_ciclo` FOREIGN KEY (`id_ciclo`) REFERENCES `ciclo_escolar` (`id_ciclo`),
--   CONSTRAINT `fk_entrega_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleados` (`id_empleado`),
--   CONSTRAINT `fk_entrega_encargado` FOREIGN KEY (`id_encargado`) REFERENCES `encargados` (`id_encargado`),
--   CONSTRAINT `fk_entrega_tipo_documento` FOREIGN KEY (`id_tipo_documento`) REFERENCES `tipo_documento` (`id_tipo_documento`)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
--
-- Un SELECT sobre `permisos` confirmó las 5 filas ENTREGA_DOCUMENTOS.* (VER,
-- CREAR, EDITAR, ANULAR, ACTIVAR) y un SELECT sobre `rol_permiso` (con JOIN a
-- `permisos` y `roles`) confirmó las 5 otorgadas al rol ADMINISTRADOR, antes
-- de hacer COMMIT.

-- ================================================
-- Permisos (2026-09-04): módulos Pago-Mensualidades y Control-Mensualidades
-- ================================================
-- Pago-Mensualidades: registrar/anular/ver el recibo de mensualidad (Prompt 1,
-- Tarea 1). Control-Mensualidades es un permiso separado porque es una
-- pantalla distinta en el menú (reporte de quién pagó/debe por grado y mes,
-- Tarea 3), mismo criterio ya usado para separar Precios-Inscripcion de
-- Pago-Inscripciones. La auditoría de precio de mensualidad (Tarea 4) no
-- suma permisos nuevos: reutiliza NIVEL_EDUCATIVO.EDITAR (motivo al cambiar
-- el monto) y NIVEL_EDUCATIVO.VER (ver el historial), igual que
-- Precios-Inscripcion reutiliza permisos existentes para su propia auditoría.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_MENSUALIDADES.VER',    'Pago-Mensualidades', 'Ver',    'Ver_PagoMensualidades',    'Permite ver el listado de pagos de mensualidades.'),
('PAGO_MENSUALIDADES.CREAR',  'Pago-Mensualidades', 'Crear',  'Crear_PagoMensualidades',  'Permite registrar pagos de mensualidades.'),
('PAGO_MENSUALIDADES.ANULAR', 'Pago-Mensualidades', 'Anular', 'Anular_PagoMensualidades', 'Permite anular pagos de mensualidades.'),
('CONTROL_MENSUALIDADES.VER', 'Control-Mensualidades', 'Ver', 'Ver_ControlMensualidades', 'Permite ver el control de mensualidades pagadas y pendientes por grado.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN (
  'PAGO_MENSUALIDADES.VER', 'PAGO_MENSUALIDADES.CREAR', 'PAGO_MENSUALIDADES.ANULAR',
  'CONTROL_MENSUALIDADES.VER'
)
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-10): módulo Pago-Uniformes (reporte de ingresos)
-- ================================================
-- Reporte PDF de ingresos por venta de uniformes (GET
-- /pagos-uniformes/reportes/ingresos). Reutiliza el módulo 'Pago-Uniformes'
-- ya existente (línea ~1210) y agrega la acción 'Reporte-Ingresos', separada
-- de 'Ver' porque es una operación distinta: genera un PDF agregado
-- (resumen por uniforme + detalle de pagos del rango/ciclo consultado), no
-- el listado/detalle de pagos individuales.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_UNIFORMES.REPORTE_INGRESOS', 'Pago-Uniformes', 'Reporte-Ingresos', 'ReporteIngresos_PagoUniformes',
 'Permite generar el reporte PDF de ingresos por venta de uniformes.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_UNIFORMES.REPORTE_INGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Migración (2026-09-11): suspensiones.estado pasa de boolean a un tercer
-- estado 'finalizada'
-- ================================================
-- Motivo: al llegar fecha_fin, una suspensión debía finalizar sola, sin que
-- nadie la anule a mano. Backend y frontend corren en la nube (reloj/zona
-- horaria de cada máquina puede variar), así que NO se decide en el frontend
-- ni con un cron -- se decidió que el backend sincronice `estado` a
-- 'finalizada' con un UPDATE (comparando fecha_fin contra CURDATE(), la
-- fecha del propio servidor de BD) justo antes de cada SELECT de
-- suspensiones (`obtenerSuspensiones`/`obtenerSuspensionPorId` en
-- suspension.repository.mysql.ts). Efecto: se auto-corrige solo cada vez que
-- se consulta el listado, sin depender de que alguien abra la pantalla justo
-- ese día ni de infraestructura nueva (el proyecto no tenía scheduler). Una
-- suspensión 'finalizada' es de solo lectura en el frontend (sin
-- editar/anular/activar), igual que ya era 'anulada'.
-- Un boolean no alcanza para 3 valores, así que la columna deja de ser
-- `boolean` y pasa a `ENUM('activa','anulada','finalizada')`, guardando el
-- string directamente (ya no hace falta el CASE WHEN 1/0 -> texto que usaban
-- las queries).
ALTER TABLE suspensiones ADD COLUMN estado_nuevo ENUM('activa','anulada','finalizada') NOT NULL DEFAULT 'activa';

UPDATE suspensiones SET estado_nuevo = CASE
  WHEN estado = 0 THEN 'anulada'
  WHEN fecha_fin < CURDATE() THEN 'finalizada'
  ELSE 'activa'
END;

ALTER TABLE suspensiones DROP COLUMN estado;
ALTER TABLE suspensiones CHANGE estado_nuevo estado ENUM('activa','anulada','finalizada') NOT NULL DEFAULT 'activa';

-- Índice para que el UPDATE de sincronización (WHERE estado='activa' AND
-- fecha_fin < CURDATE(), que corre antes de cada SELECT de suspensiones) use
-- una búsqueda indexada en vez de escanear toda la tabla.
CREATE INDEX idx_susp_estado_fecha ON suspensiones(estado, fecha_fin);

-- ================================================
-- Permisos (2026-09-11): módulo Reportes-Financieros (sección del menú)
-- ================================================
-- Nuevo apartado "Reportería" > "Reportes Financieros" (frontend:
-- src/views/gestionReportes/reportesFinancieros/). Este permiso NO reemplaza
-- ni duplica 'Pago-Uniformes'/'Reporte-Ingresos': es un permiso de dos capas.
-- 'Reportes-Financieros'.'Ver' controla si el usuario puede entrar a la
-- SECCIÓN del menú; 'Pago-Uniformes'.'Reporte-Ingresos' (ya existente, línea
-- ~2008) sigue controlando si esa tarjeta de reporte en particular se
-- muestra DENTRO de la sección. Se necesitan ambos para ver ese reporte
-- desde Reportería. A futuro, cada reporte financiero nuevo agrega su propio
-- permiso puntual sin tocar este.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('REPORTES_FINANCIEROS.VER', 'Reportes-Financieros', 'Ver', 'Ver_ReportesFinancieros',
 'Permite entrar al apartado de Reportería > Reportes Financieros.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'REPORTES_FINANCIEROS.VER'
WHERE r.nombre = 'ADMINISTRADOR';

-- Mismo criterio para los otros dos apartados de Reportería, aunque todavía no
-- tengan ningún reporte puntual adentro (quedan como pantalla "sin reportes
-- disponibles" hasta que se defina el primero de cada uno). Sin este permiso
-- el enlace del menú queda oculto para todos (puedeVerEnlace exige tener
-- algún permiso del módulo de la ruta), así que se crean ya para que el
-- apartado sea visible/navegable como el resto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('REPORTES_ACADEMICOS.VER', 'Reportes-Academicos', 'Ver', 'Ver_ReportesAcademicos',
 'Permite entrar al apartado de Reportería > Reportes Académicos.'),
('REPORTES_ADMINISTRATIVOS.VER', 'Reportes-Administrativos', 'Ver', 'Ver_ReportesAdministrativos',
 'Permite entrar al apartado de Reportería > Reportes Administrativos.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN ('REPORTES_ACADEMICOS.VER', 'REPORTES_ADMINISTRATIVOS.VER')
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-15): módulo Pago-Inscripciones (reporte de ingresos)
-- ================================================
-- Reporte PDF de ingresos por pagos de inscripción (GET
-- /pagos-inscripciones/reportes/ingresos), calcado del reporte de ingresos de
-- Pago-Uniformes (línea ~2008). Reutiliza el módulo 'Pago-Inscripciones' ya
-- existente (línea ~1567) y agrega la misma acción 'Reporte-Ingresos', por el
-- mismo motivo: es una operación distinta de 'Ver' (genera un PDF con el
-- detalle de los pagos del rango/ciclo consultado), no el listado/detalle de
-- pagos individuales.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_INSCRIPCIONES.REPORTE_INGRESOS', 'Pago-Inscripciones', 'Reporte-Ingresos', 'ReporteIngresos_PagoInscripciones',
 'Permite generar el reporte PDF de ingresos por pagos de inscripción.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_INSCRIPCIONES.REPORTE_INGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Pago-Libros (reporte de ingresos)
-- ================================================
-- Reporte PDF de ingresos por venta de libros y paquetes de libros (GET
-- /pagos-libros/reportes/ingresos), calcado del reporte de ingresos de
-- Pago-Uniformes (línea ~2008) y Pago-Inscripciones (línea ~2101). Reutiliza
-- el módulo 'Pago-Libros' ya existente y agrega la misma acción
-- 'Reporte-Ingresos', por el mismo motivo: es una operación distinta de
-- 'Ver' (genera un PDF con el detalle de libros y paquetes vendidos del
-- rango/ciclo consultado, agrupado por grado), no el listado/detalle de
-- pagos individuales.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_LIBROS.REPORTE_INGRESOS', 'Pago-Libros', 'Reporte-Ingresos', 'ReporteIngresos_PagoLibros',
 'Permite generar el reporte PDF de ingresos por venta de libros y paquetes de libros.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_LIBROS.REPORTE_INGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Pago-Actividades (reporte de ingresos)
-- ================================================
-- Reporte PDF de ingresos por actividades escolares (GET
-- /pagos-actividades/reportes/ingresos), calcado del reporte de ingresos de
-- Pago-Uniformes (línea ~2008), Pago-Inscripciones (línea ~2101) y Pago-Libros
-- (línea ~2121). Reutiliza el módulo 'Pago-Actividades' ya existente y agrega
-- la misma acción 'Reporte-Ingresos', por el mismo motivo: es una operación
-- distinta de 'Ver' (genera un PDF con el resumen general y el detalle de
-- ingresos por actividad del rango/ciclo consultado), no el listado/detalle
-- de pagos individuales.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_ACTIVIDADES.REPORTE_INGRESOS', 'Pago-Actividades', 'Reporte-Ingresos', 'ReporteIngresos_PagoActividades',
 'Permite generar el reporte PDF de ingresos por actividades escolares.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_ACTIVIDADES.REPORTE_INGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Pago-Mensualidades (reporte de ingresos)
-- ================================================
-- Reporte PDF de ingresos por mensualidades (GET
-- /pagos-mensualidades/reportes/ingresos), calcado del reporte de ingresos de
-- Pago-Uniformes (línea ~2008), Pago-Inscripciones (línea ~2101), Pago-Libros
-- (línea ~2121) y Pago-Actividades (línea ~2141). Reutiliza el módulo
-- 'Pago-Mensualidades' ya existente y agrega la misma acción
-- 'Reporte-Ingresos', por el mismo motivo: es una operación distinta de 'Ver'
-- (genera un PDF con el resumen general y el detalle de ingresos por grado
-- del rango/ciclo consultado), no el listado/detalle de pagos individuales.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_MENSUALIDADES.REPORTE_INGRESOS', 'Pago-Mensualidades', 'Reporte-Ingresos', 'ReporteIngresos_PagoMensualidades',
 'Permite generar el reporte PDF de ingresos por mensualidades.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_MENSUALIDADES.REPORTE_INGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Egresos (reporte de egresos)
-- ================================================
-- Reporte PDF de egresos (GET /egresos/reportes/periodo), calcado de los
-- reportes de ingresos de Pago-Uniformes (línea ~2008), Pago-Inscripciones
-- (línea ~2101), Pago-Libros (línea ~2121), Pago-Actividades (línea ~2141) y
-- Pago-Mensualidades (línea ~2161). Reutiliza el módulo 'Egresos' ya existente
-- y agrega la acción 'Reporte-Egresos' (no 'Reporte-Ingresos': este reporte es
-- de salidas de dinero, no de ingresos), por el mismo motivo que el resto: es
-- una operación distinta de 'Ver' (genera un PDF con el resumen general y el
-- detalle de egresos por tipo del rango/ciclo consultado), no el listado
-- individual de egresos.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('EGRESOS.REPORTE_EGRESOS', 'Egresos', 'Reporte-Egresos', 'ReporteEgresos_Egresos',
 'Permite generar el reporte PDF de egresos.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'EGRESOS.REPORTE_EGRESOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Adelantos (reporte de adelantos)
-- ================================================
-- Reporte PDF de adelantos salariales (GET /adelantos/reportes/periodo),
-- calcado de los reportes de ingresos/egresos de Pago-Uniformes (línea ~2008),
-- Pago-Inscripciones (línea ~2101), Pago-Libros (línea ~2121), Pago-Actividades
-- (línea ~2141), Pago-Mensualidades (línea ~2161) y Egresos (línea ~2181).
-- Reutiliza el módulo 'Adelantos' ya existente (línea ~1050) y agrega la acción
-- 'Reporte-Adelantos', por el mismo motivo que el resto: es una operación
-- distinta de 'Ver' (genera un PDF con el resumen general y el detalle de los
-- adelantos otorgados -pendientes o descontados- en el rango/ciclo
-- consultado), no el listado individual de adelantos.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('ADELANTOS.REPORTE_ADELANTOS', 'Adelantos', 'Reporte-Adelantos', 'ReporteAdelantos_Adelantos',
 'Permite generar el reporte PDF de adelantos salariales.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'ADELANTOS.REPORTE_ADELANTOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Salarios (reporte de salarios por periodo)
-- ================================================
-- Reporte PDF de salarios por periodo (GET /planillas/reportes/periodo),
-- calcado de los reportes de ingresos/egresos/adelantos de Pago-Uniformes
-- (línea ~2008), Pago-Inscripciones (línea ~2101), Pago-Libros (línea ~2121),
-- Pago-Actividades (línea ~2141), Pago-Mensualidades (línea ~2161), Egresos
-- (línea ~2181) y Adelantos (línea ~2201). Reutiliza el módulo 'Salarios' ya
-- existente (línea ~1012) y agrega la acción 'Reporte-Salarios', por el mismo
-- motivo que el resto: es una operación distinta de 'Ver' (genera un PDF con
-- el resumen general y el detalle de cada planilla -mes- que el usuario elija
-- dentro del ciclo consultado, separadas por mes; a diferencia de los demás
-- reportes financieros no filtra por rango de fechas, sino por los meses
-- puntuales que ya tienen planilla generada), no el listado/detalle de una
-- planilla individual.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('SALARIOS.REPORTE_SALARIOS', 'Salarios', 'Reporte-Salarios', 'ReporteSalarios_Salarios',
 'Permite generar el reporte PDF de salarios por periodo, separado por planilla mensual.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'SALARIOS.REPORTE_SALARIOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-16): módulo Calificaciones (reportes académicos)
-- ================================================
-- Reportes PDF de Reportería > Reportes Académicos: boleta de un alumno
-- (GET /calificaciones/reportes/boleta) y calificaciones de un grado/sección
-- completo (GET /calificaciones/reportes/grado). Reutiliza el módulo
-- 'Calificaciones' ya existente (línea ~1531, con 'Ver'/'Registrar') y agrega
-- dos acciones nuevas, una por cada reporte (mismo criterio que Egresos/
-- Adelantos/Salarios: generar un PDF es una operación distinta de 'Ver').
-- Solo se otorgan a ADMINISTRADOR por defecto, igual que 'Ver'/'Registrar':
-- un catedrático que deba generarlos se habilita manualmente desde Gestión
-- de Permisos, ya que el servicio acota los datos a sus propias secciones/
-- materias asignadas cuando el usuario no es ADMINISTRADOR.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('CALIFICACIONES.REPORTE_BOLETA', 'Calificaciones', 'Reporte-Boleta', 'ReporteBoleta_Calificaciones',
 'Permite generar el reporte PDF de la boleta de calificaciones de un alumno.'),
('CALIFICACIONES.REPORTE_GRADO', 'Calificaciones', 'Reporte-Grado', 'ReporteGrado_Calificaciones',
 'Permite generar el reporte PDF de calificaciones de un grado y sección completo.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN ('CALIFICACIONES.REPORTE_BOLETA', 'CALIFICACIONES.REPORTE_GRADO')
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Inscripciones (reporte de alumnos inscritos)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: alumnos inscritos de un grado,
-- ya sea de una sección puntual o de todas las secciones del grado a la vez
-- (GET /inscripciones/reportes/alumnos). Reutiliza el módulo 'Inscripciones' ya
-- existente (línea ~1481, con 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar') y
-- agrega la acción 'Reporte-Alumnos', mismo criterio que Calificaciones: generar
-- un PDF es una operación distinta de 'Ver'. Solo se otorga a ADMINISTRADOR por
-- defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('INSCRIPCIONES.REPORTE_ALUMNOS', 'Inscripciones', 'Reporte-Alumnos', 'ReporteAlumnos_Inscripciones',
 'Permite generar el reporte PDF de alumnos inscritos por grado y sección.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'INSCRIPCIONES.REPORTE_ALUMNOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Recepcion-de-Documentos (reporte de documentación)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: documentación entregada por alumno
-- en un rango de fechas de un ciclo escolar (GET /recepcion-documentos/reportes/periodo),
-- calcado del resto de reportes de rango de fechas (Pago-Uniformes, Egresos, etc.).
-- Reutiliza el módulo 'Recepcion-de-Documentos' ya existente (con 'Ver'/'Crear'/'Editar'/
-- 'Anular'/'Activar') y agrega la acción 'Reporte-Documentacion'. Solo se otorga a
-- ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('RECEPCION_DOCUMENTOS.REPORTE_DOCUMENTACION', 'Recepcion-de-Documentos', 'Reporte-Documentacion', 'ReporteDocumentacion_RecepcionDocumentos',
 'Permite generar el reporte PDF de documentación entregada por alumno en un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'RECEPCION_DOCUMENTOS.REPORTE_DOCUMENTACION'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Entrega-Documentos (reporte de entrega)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: documentación entregada AL alumno/
-- encargado (constancias, títulos, etc.) en un rango de fechas de un ciclo escolar
-- (GET /entrega-documentos/reportes/periodo), calcado del reporte de Recepción de
-- Documentos (línea ~2287). Reutiliza el módulo 'Entrega-Documentos' ya existente (con
-- 'Ver'/'Crear'/'Editar'/'Anular'/'Activar') y agrega la acción 'Reporte-Entrega'. Solo
-- se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('ENTREGA_DOCUMENTOS.REPORTE_ENTREGA', 'Entrega-Documentos', 'Reporte-Entrega', 'ReporteEntrega_EntregaDocumentos',
 'Permite generar el reporte PDF de documentación entregada al alumno/encargado en un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'ENTREGA_DOCUMENTOS.REPORTE_ENTREGA'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Suspensiones (reporte de suspensiones por periodo)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: suspensiones vigentes en un
-- rango de fechas (GET /suspensiones/reportes/periodo), calcado del reporte de
-- Egresos (línea ~2182: mismo módulo del CRUD, sin ciclo escolar porque
-- Suspensiones tampoco lo pide en ningún otro formulario del módulo). Reutiliza
-- el módulo 'Suspensiones' ya existente (con 'Ver'/'Crear'/'Editar'/'Activar'/
-- 'Anular') y agrega la acción 'Reporte-Suspensiones'. Solo se otorga a
-- ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('SUSPENSIONES.REPORTE_SUSPENSIONES', 'Suspensiones', 'Reporte-Suspensiones', 'ReporteSuspensiones_Suspensiones',
 'Permite generar el reporte PDF de suspensiones vigentes en un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'SUSPENSIONES.REPORTE_SUSPENSIONES'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Materias (reporte de materias disponibles)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: materias asignadas a un grado
-- puntual, o a todos los grados a la vez (GET /materias/reportes/disponibles), sin
-- rango de fechas (calcado de 'Reporte-Alumnos' de Inscripciones: un catálogo no
-- necesita fechaInicio/fechaFin, solo el filtro de grado). Reutiliza el módulo
-- 'Materias' ya existente (con 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar') y
-- agrega la acción 'Reporte-Disponibles'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('MATERIAS.REPORTE_DISPONIBLES', 'Materias', 'Reporte-Disponibles', 'ReporteDisponibles_Materias',
 'Permite generar el reporte PDF de materias disponibles por grado.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'MATERIAS.REPORTE_DISPONIBLES'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Horarios (reporte de horarios)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: cuadrícula semanal de horarios de
-- un grado (una sección puntual o todas a la vez, indicando el docente de cada curso)
-- o de un docente (indicando grado y sección de cada franja), acotado al ciclo escolar
-- activo (GET /horarios/reportes?tipo=grado|docente&...). Sin rango de fechas (calcado
-- de 'Reporte-Disponibles' de Materias). Reutiliza el módulo 'Horarios' ya existente
-- (con 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar') y agrega la acción
-- 'Reporte-Horarios'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('HORARIOS.REPORTE_HORARIOS', 'Horarios', 'Reporte-Horarios', 'ReporteHorarios_Horarios',
 'Permite generar el reporte de horarios filtrado por grado o por docente.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'HORARIOS.REPORTE_HORARIOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-18): módulo Actividades (reporte de actividades programadas)
-- ================================================
-- Reporte PDF de Reportería > Reportes Académicos: actividades programadas en un rango
-- de fechas de un ciclo escolar (GET /actividades/reportes/periodo), calcado en
-- estructura del reporte de Entrega de Documentación (select de Ciclo Escolar + fecha
-- desde/hasta, PDF landscape con resumen general + detalle). Reutiliza el módulo
-- 'Actividades' ya existente (con 'Ver'/'Crear'/'Editar'/'Activar'/'Anular') y agrega la
-- acción 'Reporte-Programadas'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('ACTIVIDADES.REPORTE_PROGRAMADAS', 'Actividades', 'Reporte-Programadas', 'ReporteProgramadas_Actividades',
 'Permite generar el reporte PDF de actividades programadas en un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'ACTIVIDADES.REPORTE_PROGRAMADAS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-18): módulo Empleados (reporte de colaboradores)
-- ================================================
-- Primer reporte de Reportería > Reportes Administrativos (antes vacío/placeholder):
-- listado de personal filtrado por Cargo o por Tipo de Empleado, con opción "todos"
-- por cada criterio (GET /empleados/reportes/colaboradores?criterio=cargo|tipo_empleado&...).
-- Cargo e id_tipo son columnas independientes de `empleados` (no una deriva de la otra);
-- la columna del criterio elegido puntual se omite en el PDF (ya está en el título de la
-- tabla) y solo se muestra cuando el filtro es "todos" (una sola tabla con ambas
-- columnas, actualizado 2026-09-17). Reutiliza el módulo 'Empleados' ya existente (con
-- 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar') y agrega la acción
-- 'Reporte-Colaboradores'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('EMPLEADOS.REPORTE_COLABORADORES', 'Empleados', 'Reporte-Colaboradores', 'ReporteColaboradores_Empleados',
 'Permite generar el reporte PDF de colaboradores filtrado por cargo o por tipo de empleado.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'EMPLEADOS.REPORTE_COLABORADORES'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-17): módulo Recepcion (reporte de catedráticos de recepción)
-- ================================================
-- Reporte PDF expuesto en Gestión de Recepción y en Reportería > Reportes
-- Administrativos (GET /recepciones/reportes/turnos?fechaInicio=&fechaFin=).
-- El modal solo pide fecha desde/hasta (igual que 'Reporte-Suspensiones'); el reporte
-- busca las semanas reales de recepcion_semanal (estado=1) que se traslapan con ese
-- rango y genera una tabla por cada semana encontrada (Catedrático + Turno), en vez de
-- cortar el rango mecánicamente cada 7 días. Reutiliza el módulo 'Recepcion' ya
-- existente (con 'Ver'/'Crear'/'Editar'/'Anular'/'Activar'/'Gestionar-catedraticos') y
-- agrega la acción 'Reporte-Turnos'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('RECEPCION.REPORTE_TURNOS', 'Recepcion', 'Reporte-Turnos', 'ReporteTurnos_Recepcion',
 'Permite generar el reporte PDF de catedráticos responsables de recepción estudiantil en un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'RECEPCION.REPORTE_TURNOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-18): módulo Encargados (reporte de encargados por grado/sección)
-- ================================================
-- Reporte PDF de Reportería > Reportes Administrativos (GET /encargados/reportes/
-- contactos?idGrado=&idSeccion=&fechaGeneracion=): datos de contacto de los encargados
-- (teléfono, dirección) y los alumnos que tienen a su cargo, filtrado por grado o
-- sección puntual (switch "todas las secciones", calcado de 'Reporte-Alumnos' de
-- Inscripciones). alumno_encargado es muchos a muchos (un encargado puede tener varios
-- alumnos hermanos, un alumno puede tener varios encargados); el query hace LEFT JOIN
-- desde inscripciones hacia alumno_encargado/encargados, así que un alumno sin ningún
-- encargado activo vinculado no se descarta: aparece aparte como "sin encargado
-- registrado" dentro de la tabla de su sección. La lógica vive en EncargadoRepository/
-- EncargadoService (no en Inscripcion*) porque el reporte pertenece a la entidad
-- Encargado, mismo criterio que 'Reporte-Colaboradores' de Empleados y 'Reporte-Turnos'
-- de Recepcion; por eso EncargadoService ahora también inyecta GradoRepository/
-- SeccionRepository/CicloEscolarRepository. Reutiliza el módulo 'Encargados' ya
-- existente (con 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar'/'Gestionar-alumnos') y
-- agrega la acción 'Reporte-Contactos'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('ENCARGADOS.REPORTE_CONTACTOS', 'Encargados', 'Reporte-Contactos', 'ReporteContactos_Encargados',
 'Permite generar el reporte PDF de encargados y sus alumnos a cargo, filtrado por grado o sección.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'ENCARGADOS.REPORTE_CONTACTOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-18): módulo Libros (reporte de inventario)
-- ================================================
-- Reporte PDF expuesto en Gestión de Libros y en Reportería > Reportes
-- Administrativos (GET /libros/reportes/inventario?fechaGeneracion=). Listado
-- completo sin filtros de fecha ni de otro tipo (el mismo listado de
-- LibroService.obtenerLibros()), con nombre/descripción/precio/existencias/estado de
-- cada libro y un resumen de totales (libros registrados, existencias, valor del
-- inventario). Reutiliza el módulo 'Libros' ya existente (con
-- 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar'/'Gestionar-grados') y agrega la acción
-- 'Reporte-Inventario'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('LIBROS.REPORTE_INVENTARIO', 'Libros', 'Reporte-Inventario', 'ReporteInventario_Libros',
 'Permite generar el reporte PDF del listado completo de libros registrados, con existencias y precio.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'LIBROS.REPORTE_INVENTARIO'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-18): módulo Paquetes (reporte de catálogo)
-- ================================================
-- Reporte PDF expuesto en Gestión de Paquetes y en Reportería > Reportes
-- Administrativos (GET /paquetes/reportes/catalogo?fechaGeneracion=). Listado
-- completo de paquetes (activos e inactivos) sin filtros de fecha, con el contenido de
-- libros de cada uno (una tabla por paquete, igual criterio que
-- reportesMateriasDisponibles). Reutiliza el módulo 'Paquetes' ya existente (con
-- 'Ver'/'Crear'/'Editar'/'Activar'/'Desactivar'/'Gestionar-libros') y agrega la acción
-- 'Reporte-Catalogo'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAQUETES.REPORTE_CATALOGO', 'Paquetes', 'Reporte-Catalogo', 'ReporteCatalogo_Paquetes',
 'Permite generar el reporte PDF del contenido de libros incluidos en cada paquete.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAQUETES.REPORTE_CATALOGO'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-22): módulo Pago-Mensualidades (reporte de solvencia por alumno)
-- ================================================
-- Reporte PDF expuesto en Control de Mensualidades y en Reportería > Reportes
-- Financieros (GET /pagos-mensualidades/reportes/solvencia?idAlumno=&idCiclo=&
-- fechaGeneracion=). Para UN alumno puntual y un ciclo escolar, muestra qué meses de
-- mensualidad tiene pagados y cuáles pendientes; el rango siempre es fijo de enero a
-- octubre (MESES_SOLVENCIA_MENSUALIDAD en pagoMensualidad.service.ts), sin importar la
-- fecha_fin real del ciclo, porque el colegio deja de recibir inscripciones nuevas en
-- octubre. Reutiliza el módulo 'Pago-Mensualidades' ya existente (con
-- 'Ver'/'Crear'/'Anular'/'Reporte-Ingresos', línea ~1985 y ~2161) y agrega la acción
-- 'Reporte-Solvencia', por el mismo motivo que el resto de reportes: es una operación
-- distinta de 'Ver' (genera un PDF), no el listado de recibos. Solo se otorga a
-- ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_MENSUALIDADES.REPORTE_SOLVENCIA', 'Pago-Mensualidades', 'Reporte-Solvencia', 'ReporteSolvencia_PagoMensualidades',
 'Permite generar el reporte PDF de solvencia de mensualidad (meses pagados y pendientes) de un alumno.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'PAGO_MENSUALIDADES.REPORTE_SOLVENCIA'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Permisos (2026-09-22): módulo Balance-Financiero (nuevo, sin CRUD)
-- ================================================
-- Reporte PDF expuesto únicamente en Reportería > Reportes Financieros (GET
-- /finanzas/reportes/balance-financiero?fechaInicio=&fechaFin=&idCiclo=&
-- fechaGeneracion=). Resumen de ingresos (mensualidades, inscripciones, uniformes,
-- venta de libros, actividades escolares) vs egresos (planilla/sueldos, egresos
-- operativos) de un rango de fechas dentro de un ciclo escolar. A diferencia del resto
-- de reportes financieros, no reutiliza el módulo de ninguna entidad existente: agrega
-- datos de 6 tablas sin relación entre sí (no hay una "gestión de balance" de la que
-- colgarse), así que se crea el módulo 'Balance-Financiero' con una única acción
-- 'Reporte'. Solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('BALANCE_FINANCIERO.REPORTE', 'Balance-Financiero', 'Reporte', 'Reporte_BalanceFinanciero',
 'Permite generar el reporte PDF de balance financiero (ingresos vs egresos) de un rango de fechas.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'BALANCE_FINANCIERO.REPORTE'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Migración (2026-09-24): actividades.estado pasa de boolean a un tercer
-- estado 'finalizada'
-- ================================================
-- Mismo motivo y mismo patrón que la migración de suspensiones.estado
-- (línea ~2017): al llegar fecha_actividad, una actividad debía finalizar
-- sola y dejar de ofrecerse en Pago de Actividades, sin que nadie la anule a
-- mano. El backend sincroniza `estado` a 'finalizada' con un UPDATE
-- (comparando fecha_actividad contra CURDATE(), la fecha del propio
-- servidor de BD) justo antes de cada SELECT de actividades
-- (`obtenerActividades`/`obtenerActividadPorId`/`obtenerActividadesParaReporte`
-- en actividad.repository.mysql.ts). Una actividad 'finalizada' es de solo
-- lectura en el frontend (sin editar/anular/activar), igual que ya era
-- 'anulada'; y al dejar de ser 'activa', el combo de Pago de Actividades
-- (que ya filtraba por estado === 'activa') deja de ofrecerla sola, sin
-- tocar ese filtro.
-- Un boolean no alcanza para 3 valores, así que la columna deja de ser
-- `boolean` y pasa a `ENUM('activa','anulada','finalizada')`, guardando el
-- string directamente (ya no hace falta el CASE WHEN 1/0 -> texto que usaban
-- las queries).
ALTER TABLE actividades ADD COLUMN estado_nuevo ENUM('activa','anulada','finalizada') NOT NULL DEFAULT 'activa';

UPDATE actividades SET estado_nuevo = CASE
  WHEN estado = 0 THEN 'anulada'
  ELSE 'activa'
END;

ALTER TABLE actividades DROP COLUMN estado;
ALTER TABLE actividades CHANGE estado_nuevo estado ENUM('activa','anulada','finalizada') NOT NULL DEFAULT 'activa';

-- Índice para que el UPDATE de sincronización (WHERE estado='activa' AND
-- fecha_actividad < CURDATE(), que corre antes de cada SELECT de
-- actividades) use una búsqueda indexada en vez de escanear toda la tabla.
CREATE INDEX idx_activ_estado_fecha ON actividades(estado, fecha_actividad);

-- ================================================
-- Migración (2026-09-24): adelantos.motivo
-- ================================================
-- La tabla `adelantos` (requerimiento 23, línea ~210) no guardaba el motivo por el
-- que se otorga el adelanto de salario. Se agrega como campo obligatorio para
-- registros nuevos; los 4 registros que ya existían al momento de la migración se
-- respaldan con un valor por defecto ('No especificado') para no violar NOT NULL.
-- El backend (adelanto.service.ts) exige `motivo` en crear/actualizar igual que
-- `monto_total`/`fecha`, y el frontend lo pide como campo obligatorio en los
-- modales de Crear/Editar Adelanto.
ALTER TABLE adelantos
    ADD COLUMN motivo VARCHAR(255) NOT NULL DEFAULT 'No especificado';

-- ================================================
-- Migración (2026-09-25): detalle_pago_inscripciones.descuento -> desc_pronto_pago
-- ================================================
-- Renombrado por claridad: `descuento` a secas se confundía con la columna hermana
-- `descuento_adicional` (línea ~708) aunque representan cosas distintas — este es el
-- descuento AUTOMÁTICO por pronto pago (calculado contra `descuento_inscripcion`,
-- línea ~740), el otro es manual. Mismo dato, mismo comportamiento, solo cambia el
-- nombre de la columna.
ALTER TABLE detalle_pago_inscripciones
    CHANGE descuento desc_pronto_pago DECIMAL(12,2) NOT NULL DEFAULT 0;

-- ================================================
-- Migración (2026-09-25): grado_seccion (capacidad y oferta de secciones
-- versionada por ciclo escolar)
-- ================================================
-- Motivo: secciones.id_grado y secciones.capacidad eran fijos para siempre y
-- compartidos por todos los ciclos escolares. Eso impedía tener un cupo distinto
-- por ciclo para la misma sección (ej. subir capacidad en 2027 sin afectar el
-- histórico de 2026), y ofrecer una sección solo en ciertos ciclos (una "C" nueva
-- no debía aparecer retroactivamente en años anteriores). Se detectó al activar
-- el ciclo 2027 e intentar inscribir sin haber vinculado secciones a ese ciclo.
--
-- Se introduce `grado_seccion` (grado + sección + ciclo + capacidad, módulo de
-- permisos propio "Asignacion-Secciones" con Ver/Crear/Editar/Activar/Desactivar,
-- pantalla GestionSeccionesDeGrados en el frontend); `secciones` pasa a ser un
-- catálogo puro de nombres (igual que materias/cargos). De paso se resuelve
-- `asignaciones_docente`, que tenía la inconsistencia contraria (guardaba
-- id_grado + id_seccion + id_ciclo como columnas redundantes en vez de derivarlas
-- por FK) — se colapsan a un solo id_grado_seccion.
--
-- IMPORTANTE: revisar cada bloque y los SELECT de verificación antes de continuar
-- con el siguiente (idealmente dentro de una transacción con respaldo previo de
-- la base real). Después de correr esto hay que recompilar y reiniciar el backend
-- (ver nota de la migración descuento -> desc_pronto_pago, arriba, para no repetir
-- el mismo olvido).

-- --- Paso 1: mapeo de deduplicación de secciones por nombre ---
-- Hoy puede haber varias filas con el mismo nombre ("B") para distintos grados,
-- porque secciones.id_grado ataba cada fila a un solo grado para siempre. Se arma
-- un mapeo id_seccion_viejo -> id_seccion_nuevo (el MIN(id_seccion) de cada
-- nombre) que se usa en los pasos siguientes; secciones NO se toca todavía (sigue
-- teniendo todas sus filas y su id_grado/capacidad originales — se necesitan
-- intactos para reconstruir el histórico real en el paso 2, antes de que nada
-- quede remapeado).
CREATE TABLE dedupe_seccion (
    id_seccion_viejo INT PRIMARY KEY,
    id_seccion_nuevo INT NOT NULL
);

INSERT INTO dedupe_seccion (id_seccion_viejo, id_seccion_nuevo)
SELECT s.id_seccion, canon.id_seccion_canonico
FROM secciones s
INNER JOIN (
    SELECT nombre, MIN(id_seccion) AS id_seccion_canonico
    FROM secciones
    GROUP BY nombre
) canon ON canon.nombre = s.nombre;

-- --- Paso 2: crear grado_seccion y reconstruir el histórico ---
CREATE TABLE grado_seccion (
    id_grado_seccion INT AUTO_INCREMENT,
    id_grado   INT NOT NULL,
    id_seccion INT NOT NULL,
    id_ciclo   INT NOT NULL,
    capacidad  INT NOT NULL DEFAULT 30,
    estado     boolean NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_grado_seccion PRIMARY KEY (id_grado_seccion),
    CONSTRAINT fk_gs_grado   FOREIGN KEY (id_grado)   REFERENCES grados(id_grado),
    CONSTRAINT fk_gs_seccion FOREIGN KEY (id_seccion) REFERENCES secciones(id_seccion),
    CONSTRAINT fk_gs_ciclo   FOREIGN KEY (id_ciclo)   REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT uq_grado_seccion UNIQUE (id_grado, id_seccion, id_ciclo)
);

-- No existe un historial real de "qué secciones ofrecía cada grado en cada
-- ciclo": se reconstruye a partir de la actividad ya registrada (inscripciones y
-- asignaciones_docente), usando el id_grado ORIGINAL de cada fila (el de
-- secciones para inscripciones —que aún no se ha tocado—, el propio de
-- asignaciones_docente) y el id_seccion ya traducido a su canónico. Dos grados
-- que comparten el nombre "B" generan dos filas distintas aquí (mismo
-- id_seccion canónico, distinto id_grado): es exactamente el modelo nuevo. Una
-- combinación grado+sección+ciclo sin ninguna actividad histórica no se inventa;
-- se agrega después a mano desde GestionSeccionesDeGrados si hace falta.
INSERT IGNORE INTO grado_seccion (id_grado, id_seccion, id_ciclo, capacidad, estado)
SELECT DISTINCT s.id_grado, d.id_seccion_nuevo, i.id_ciclo, s.capacidad, s.estado
FROM inscripciones i
INNER JOIN secciones s ON s.id_seccion = i.id_seccion
INNER JOIN dedupe_seccion d ON d.id_seccion_viejo = s.id_seccion;

INSERT IGNORE INTO grado_seccion (id_grado, id_seccion, id_ciclo, capacidad, estado)
SELECT DISTINCT s.id_grado, d.id_seccion_nuevo, a.id_ciclo, s.capacidad, s.estado
FROM asignaciones_docente a
INNER JOIN secciones s ON s.id_seccion = a.id_seccion
INNER JOIN dedupe_seccion d ON d.id_seccion_viejo = s.id_seccion;

-- --- Paso 3: inscripciones.id_seccion + id_ciclo -> id_grado_seccion ---
ALTER TABLE inscripciones ADD COLUMN id_grado_seccion INT NULL AFTER id_alumno;

UPDATE inscripciones i
INNER JOIN secciones s ON s.id_seccion = i.id_seccion
INNER JOIN dedupe_seccion d ON d.id_seccion_viejo = s.id_seccion
INNER JOIN grado_seccion gs
    ON gs.id_grado = s.id_grado AND gs.id_seccion = d.id_seccion_nuevo AND gs.id_ciclo = i.id_ciclo
SET i.id_grado_seccion = gs.id_grado_seccion;

-- Debe devolver 0. Si no, detenerse y revisar antes de continuar.
SELECT COUNT(*) AS inscripciones_sin_grado_seccion FROM inscripciones WHERE id_grado_seccion IS NULL;

ALTER TABLE inscripciones MODIFY COLUMN id_grado_seccion INT NOT NULL;
-- uq_inscripcion (id_alumno, id_ciclo) es hoy el único índice que sirve de soporte a
-- fk_inscripcion_alumno (id_alumno es su columna izquierda): hace falta darle un índice
-- propio antes de poder soltar uq_inscripcion, o MySQL rechaza el DROP INDEX
-- ("Cannot drop index 'uq_inscripcion': needed in a foreign key constraint").
ALTER TABLE inscripciones ADD INDEX idx_inscripcion_alumno (id_alumno);
ALTER TABLE inscripciones
    DROP FOREIGN KEY fk_inscripcion_seccion,
    DROP FOREIGN KEY fk_inscripcion_ciclo,
    DROP INDEX uq_inscripcion,
    DROP COLUMN id_seccion,
    DROP COLUMN id_ciclo;
ALTER TABLE inscripciones
    ADD CONSTRAINT fk_inscripcion_grado_seccion FOREIGN KEY (id_grado_seccion) REFERENCES grado_seccion(id_grado_seccion);
-- El UNIQUE (id_alumno, id_ciclo) ya no se puede expresar en la BD (el ciclo vive
-- dos saltos de FK más allá, vía grado_seccion): queda como trade-off aceptado.
-- La protección de "un alumno, una inscripción activa por ciclo" sigue existiendo
-- a nivel de aplicación (inscripcion.service.ts ya la valida antes de crear).

-- --- Paso 4: asignaciones_docente.id_grado + id_seccion + id_ciclo -> id_grado_seccion ---
ALTER TABLE asignaciones_docente ADD COLUMN id_grado_seccion INT NULL AFTER id_materia;

-- Usa el id_grado PROPIO de asignaciones_docente (no el de secciones): es la
-- fuente más directa y no depende de que la fila de secciones siga intacta.
UPDATE asignaciones_docente a
INNER JOIN dedupe_seccion d ON d.id_seccion_viejo = a.id_seccion
INNER JOIN grado_seccion gs
    ON gs.id_grado = a.id_grado AND gs.id_seccion = d.id_seccion_nuevo AND gs.id_ciclo = a.id_ciclo
SET a.id_grado_seccion = gs.id_grado_seccion;

-- Debe devolver 0. Si no, detenerse y revisar antes de continuar.
SELECT COUNT(*) AS asignaciones_sin_grado_seccion FROM asignaciones_docente WHERE id_grado_seccion IS NULL;

ALTER TABLE asignaciones_docente MODIFY COLUMN id_grado_seccion INT NOT NULL;
-- Mismo problema que en inscripciones: uq_asignacion (id_empleado, id_materia, id_grado,
-- id_seccion, id_ciclo) e idx_asig_empleado_ciclo (id_empleado, id_ciclo, línea ~1471) son
-- hoy los únicos índices con id_empleado como columna izquierda, y sostienen a
-- fk_asig_catedratico. Ambos se caen al soltar id_grado/id_seccion/id_ciclo, así que
-- hace falta un índice propio para id_empleado antes.
ALTER TABLE asignaciones_docente ADD INDEX idx_asig_empleado (id_empleado);
ALTER TABLE asignaciones_docente
    DROP FOREIGN KEY fk_asig_grado,
    DROP FOREIGN KEY fk_asig_seccion,
    DROP FOREIGN KEY fk_asig_ciclo,
    DROP INDEX uq_asignacion,
    DROP INDEX idx_asig_empleado_ciclo,
    DROP COLUMN id_grado,
    DROP COLUMN id_seccion,
    DROP COLUMN id_ciclo;
ALTER TABLE asignaciones_docente
    ADD CONSTRAINT fk_asig_grado_seccion FOREIGN KEY (id_grado_seccion) REFERENCES grado_seccion(id_grado_seccion),
    ADD CONSTRAINT uq_asignacion UNIQUE (id_empleado, id_materia, id_grado_seccion);

-- --- Paso 5: traslados_inscripcion.id_seccion_origen/destino -> id_grado_seccion_origen/destino ---
-- Asunción confirmada con los datos reales: un traslado nunca cambia de grado
-- (solo de sección dentro del mismo grado), así que el grado de cada tramo se
-- toma del grado de la inscripción asociada (ya resuelto en el paso 3). Requiere
-- que el paso 3 ya haya corrido.
ALTER TABLE traslados_inscripcion
    ADD COLUMN id_grado_seccion_origen INT NULL AFTER id_seccion_origen,
    ADD COLUMN id_grado_seccion_destino INT NULL AFTER id_seccion_destino;

UPDATE traslados_inscripcion t
INNER JOIN inscripciones i ON i.id_inscripcion = t.id_inscripcion
INNER JOIN grado_seccion gsi ON gsi.id_grado_seccion = i.id_grado_seccion
INNER JOIN dedupe_seccion do_ ON do_.id_seccion_viejo = t.id_seccion_origen
INNER JOIN dedupe_seccion dd ON dd.id_seccion_viejo = t.id_seccion_destino
INNER JOIN grado_seccion gso
    ON gso.id_grado = gsi.id_grado AND gso.id_seccion = do_.id_seccion_nuevo AND gso.id_ciclo = gsi.id_ciclo
INNER JOIN grado_seccion gsd
    ON gsd.id_grado = gsi.id_grado AND gsd.id_seccion = dd.id_seccion_nuevo AND gsd.id_ciclo = gsi.id_ciclo
SET t.id_grado_seccion_origen = gso.id_grado_seccion,
    t.id_grado_seccion_destino = gsd.id_grado_seccion;

-- Debe devolver 0. Si no, detenerse y revisar antes de continuar.
SELECT COUNT(*) AS traslados_sin_grado_seccion
FROM traslados_inscripcion
WHERE id_grado_seccion_origen IS NULL OR id_grado_seccion_destino IS NULL;

ALTER TABLE traslados_inscripcion
    MODIFY COLUMN id_grado_seccion_origen INT NOT NULL,
    MODIFY COLUMN id_grado_seccion_destino INT NOT NULL;
ALTER TABLE traslados_inscripcion
    DROP FOREIGN KEY fk_traslado_origen,
    DROP FOREIGN KEY fk_traslado_destino,
    DROP COLUMN id_seccion_origen,
    DROP COLUMN id_seccion_destino;
ALTER TABLE traslados_inscripcion
    ADD CONSTRAINT fk_traslado_gs_origen  FOREIGN KEY (id_grado_seccion_origen)  REFERENCES grado_seccion(id_grado_seccion),
    ADD CONSTRAINT fk_traslado_gs_destino FOREIGN KEY (id_grado_seccion_destino) REFERENCES grado_seccion(id_grado_seccion);

-- --- Paso 6: secciones pierde id_grado y capacidad, queda como catálogo puro ---
-- A esta altura ninguna otra tabla referencia ya un id_seccion "duplicado" (todas
-- migraron a grado_seccion, que solo usa los canónicos vía dedupe_seccion): es
-- seguro borrar las filas repetidas por nombre.
DELETE s FROM secciones s
INNER JOIN dedupe_seccion d ON d.id_seccion_viejo = s.id_seccion
WHERE s.id_seccion <> d.id_seccion_nuevo;

ALTER TABLE secciones
    DROP INDEX uq_seccion_grado_nombre,
    DROP FOREIGN KEY fk_seccion_grado,
    DROP COLUMN id_grado,
    DROP COLUMN capacidad;
ALTER TABLE secciones ADD CONSTRAINT uq_seccion_nombre UNIQUE (nombre);

-- --- Paso 7: limpieza ---
DROP TABLE dedupe_seccion;

-- --- Paso 8: permisos del módulo nuevo "Asignacion-Secciones" ---
-- Mismo criterio de 5 acciones estándar que Secciones/Grados/Materias (línea
-- ~1420), NO el patrón "Gestionar-x" de las vinculaciones simples: esta pantalla
-- es su propio módulo (GestionSeccionesDeGrados en el frontend), con Crear/
-- Editar/Activar/Desactivar propios, no una vinculación colgada de Grados.
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('ASIGNACION_SECCIONES.VER', 'Asignacion-Secciones', 'Ver', 'Ver_AsignacionSecciones',
 'Permite ver las secciones vinculadas a cada grado, por ciclo escolar.'),
('ASIGNACION_SECCIONES.CREAR', 'Asignacion-Secciones', 'Crear', 'Crear_AsignacionSecciones',
 'Permite vincular una sección a un grado en un ciclo, con su capacidad.'),
('ASIGNACION_SECCIONES.EDITAR', 'Asignacion-Secciones', 'Editar', 'Editar_AsignacionSecciones',
 'Permite editar la capacidad de una sección ya vinculada a un grado.'),
('ASIGNACION_SECCIONES.ACTIVAR', 'Asignacion-Secciones', 'Activar', 'Activar_AsignacionSecciones',
 'Permite reactivar una sección vinculada a un grado.'),
('ASIGNACION_SECCIONES.DESACTIVAR', 'Asignacion-Secciones', 'Desactivar', 'Desactivar_AsignacionSecciones',
 'Permite desactivar una sección vinculada a un grado.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Asignacion-Secciones'
where r.nombre = 'ADMINISTRADOR';

-- Ejecutado el 2026-09-26 contra la base real. Antes del paso 1 se respaldaron
-- secciones/inscripciones/asignaciones_docente/traslados_inscripcion completas en
-- tablas secciones_backup_20260926 / inscripciones_backup_20260926 /
-- asignaciones_docente_backup_20260926 / traslados_inscripcion_backup_20260926 (CREATE
-- TABLE ... AS SELECT * FROM ...). Quedaron esas 4 tablas en la base real; se pueden
-- borrar (DROP TABLE) una vez confirmado que todo el sistema quedó funcionando bien.

-- planillas guardaba id_ciclo (año escolar) Y anio (número puro) por separado,
-- ambos representando el mismo año: redundante. Se elimina `anio`; el año a
-- mostrar se obtiene con JOIN a ciclo_escolar por id_ciclo, mismo patrón que
-- egresos/pagos_actividades/pagos_uniformes/pagos_libros/pagos_mensualidades/
-- pago_inscripciones. MySQL reduce automáticamente el índice uq_planilla de
-- (id_ciclo, mes, anio) a (id_ciclo, mes) al soltar la columna.
ALTER TABLE planillas DROP COLUMN anio;

-- ================================================
-- Permisos (2026-09-30): módulo Dashboard (nuevo, sin CRUD)
-- ================================================
-- Pantalla de inicio con indicadores generales del colegio (estudiantes activos,
-- docentes activos, ingresos/egresos del mes, gráfico de ingresos vs egresos por mes,
-- alumnos por nivel, morosidad del mes calendario anterior, pagos de hoy y actividades
-- próximas). Igual que Balance-Financiero, no reutiliza el módulo de ninguna entidad
-- existente (agrega datos de varias tablas sin relación entre sí), así que se crea el
-- módulo 'Dashboard' con una única acción 'Ver'. Incluye cifras financieras del colegio,
-- así que -mismo criterio que Balance-Financiero- solo se otorga a ADMINISTRADOR por defecto.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('DASHBOARD.VER', 'Dashboard', 'Ver', 'Ver_Dashboard',
 'Permite ver el dashboard con indicadores generales del colegio (estudiantes, docentes, ingresos y egresos del mes, morosidad, actividades próximas).');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'DASHBOARD.VER'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- cargo_catedratico (2026-10-02): qué cargos cuentan como catedrático
-- ================================================
-- Antes, catedraticoController/catedratico.repository.mysql.ts descubrían quién podía
-- ser catedrático con `WHERE LOWER(cargos.nombre) LIKE '%catedr%'`: si el administrador
-- renombraba el cargo (p.ej. "Catedrático" -> "Docente"), dejaba de aparecer en Gestión
-- de Catedráticos sin ningún aviso. Esta tabla saca esa decisión del texto del cargo:
-- es un vínculo por id_cargo (como tipo_empleado_cargo), así que renombrar el cargo ya
-- no afecta nada. Se gestiona desde Gestión de Cargos (botón "Cargos de Catedrático",
-- rutas literales /cargos/catedraticos* en CargoController, antes de /:id) y la usa
-- EmpleadoService para marcar/desmarcar automáticamente en catedraticos al crear un
-- empleado o al cambiarle el cargo (ver sincronizarCatedraticoPorCambioDeCargo).
CREATE TABLE cargo_catedratico (
    id_cargo INT NOT NULL,
    estado   BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_cargo_catedratico PRIMARY KEY (id_cargo),
    CONSTRAINT fk_cc_cargo FOREIGN KEY (id_cargo) REFERENCES cargos(id_cargo)
);

-- Migración de datos: preserva el comportamiento actual vinculando de una vez los
-- cargos que hoy coinciden con el LIKE que se está reemplazando. Después de esto, el
-- LIKE no se vuelve a usar en ningún lado; cualquier cargo nuevo de docencia se vincula
-- a mano desde Gestión de Cargos.
INSERT INTO cargo_catedratico (id_cargo)
SELECT id_cargo FROM cargos WHERE LOWER(nombre) LIKE '%catedr%';

-- No se crea un permiso nuevo: vincular/desvincular un cargo de catedrático se gestiona
-- con el mismo criterio que GRADOS.GESTIONAR.MATERIAS y TIPOS_EMPLEADO.GESTIONAR.CARGOS
-- (una sola acción "gestionar" cubre ver + vincular + desvincular del sub-recurso).
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('CARGOS.GESTIONAR.CATEDRATICOS', 'Cargos', 'Gestionar-catedraticos', 'GestionarCatedraticos_Cargos',
 'Permite ver, vincular y desvincular los cargos que cuentan como catedrático.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo = 'CARGOS.GESTIONAR.CATEDRATICOS'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Migración (2026-10-03): recepcion_semanal.estado pasa de boolean a un
-- tercer estado 'finalizado', mismo criterio que suspensiones.estado (línea
-- ~2030)
-- ================================================
-- Motivo: al llegar semana_fin, la semana de recepción debía finalizar sola,
-- sin que nadie la anule a mano. Mismo razonamiento que en suspensiones: no
-- se decide en el frontend ni con un cron (backend/frontend corren en la
-- nube, reloj de cada máquina puede variar) -- el backend sincroniza
-- `estado` a 'finalizado' con un UPDATE (comparando semana_fin contra
-- CURDATE(), la fecha del propio servidor de BD) justo antes de cada SELECT
-- de recepciones (`obtenerRecepcionesPorCiclo`/`obtenerRecepcionPorId`/
-- `obtenerTurnosParaReporte` en recepcion.repository.mysql.ts). Una semana
-- 'finalizada' queda de solo lectura en el frontend (sin editar/anular/
-- activar), igual que una suspensión 'finalizada'.
-- Un boolean no alcanza para 3 valores: la columna deja de ser `TINYINT(1)` y
-- pasa a `ENUM('activo','anulado','finalizado')`, guardando el string
-- directamente (ya no hace falta el CASE WHEN 1/0 -> texto que usaban las
-- queries). Se mantiene 'activo' (no 'activa') porque ya era el valor que
-- exponía la API para este módulo (`CASE WHEN rs.estado = 1 THEN 'activo'`);
-- 'inactivo' pasa a llamarse 'anulado' para que sea igual de explícito que
-- en suspensiones (el badge del frontend ya decía "ANULADA").
ALTER TABLE recepcion_semanal ADD COLUMN estado_nuevo ENUM('activo','anulado','finalizado') NOT NULL DEFAULT 'activo';

UPDATE recepcion_semanal SET estado_nuevo = CASE
  WHEN estado = 0 THEN 'anulado'
  WHEN semana_fin < CURDATE() THEN 'finalizado'
  ELSE 'activo'
END;

ALTER TABLE recepcion_semanal DROP COLUMN estado;
ALTER TABLE recepcion_semanal CHANGE estado_nuevo estado ENUM('activo','anulado','finalizado') NOT NULL DEFAULT 'activo';

-- Índice para que el UPDATE de sincronización (WHERE estado='activo' AND
-- semana_fin < CURDATE(), que corre antes de cada SELECT de recepciones) use
-- una búsqueda indexada en vez de escanear toda la tabla (mismo criterio que
-- idx_susp_estado_fecha).
CREATE INDEX idx_recep_estado_fecha ON recepcion_semanal(estado, semana_fin);

-- ================================================
-- Migración (2026-10-03): se elimina el permiso RECEPCION.ACTIVAR
-- ================================================
-- Motivo: a diferencia de una entidad reactivable (un empleado, un precio
-- vigente), anular una semana de recepción es corregir un error de captura,
-- no dar de baja algo temporal -- si se anuló por error, es igual de simple
-- crear otra semana con las fechas correctas (y ya queda con la validación
-- de traslape agregada en RecepcionService). Se decide que anular quede
-- definitivo, igual que en Egresos (crear/anular, sin reactivar). El
-- endpoint PATCH /recepciones/:id/estado (que aceptaba activo=true/false) se
-- reemplazó por PATCH /recepciones/:id/anular, que ya no acepta reactivar.
-- Se borran primero las filas que referencian el permiso (rol_permiso y
-- usuario_permiso) antes de borrar la fila de permisos, por las FK.
DELETE rp FROM rol_permiso rp
JOIN permisos p ON p.id_permiso = rp.id_permiso
WHERE p.codigo = 'RECEPCION.ACTIVAR';

DELETE up FROM usuario_permiso up
JOIN permisos p ON p.id_permiso = up.id_permiso
WHERE p.codigo = 'RECEPCION.ACTIVAR';

DELETE FROM permisos WHERE codigo = 'RECEPCION.ACTIVAR';

-- ================================================
-- Migración (2026-10-03): número de comprobante en pagos_mensualidades
-- ================================================
-- El colegio entrega al encargado un comprobante físico prenumerado por cada
-- pago de mensualidad; se guarda ese número para poder conciliarlo después.
-- Solo dígitos (se conserva como texto para no perder ceros a la izquierda,
-- igual que dpi/nit) y no puede repetirse dentro del mismo ciclo escolar (sí
-- puede repetirse entre ciclos distintos, por lo que el UNIQUE es compuesto
-- con id_ciclo).
ALTER TABLE pagos_mensualidades ADD COLUMN numero_comprobante VARCHAR(10) NULL AFTER id_ciclo;

-- Pagos ya existentes no tienen comprobante capturado: se les asigna uno
-- temporal único (a partir de su propio id) para poder dejar la columna
-- NOT NULL sin violar la unicidad.
UPDATE pagos_mensualidades SET numero_comprobante = LPAD(id_pago_mensualidad, 10, '0')
WHERE numero_comprobante IS NULL;

ALTER TABLE pagos_mensualidades MODIFY COLUMN numero_comprobante VARCHAR(10) NOT NULL;

ALTER TABLE pagos_mensualidades
    ADD CONSTRAINT chk_pm_comprobante CHECK (numero_comprobante REGEXP '^[0-9]{1,10}$'),
    ADD CONSTRAINT uq_comprobante_por_ciclo UNIQUE (numero_comprobante, id_ciclo);

-- ================================================
-- detalle_pago_mensualidad: se elimina la columna `anio` (2026-10-04)
-- ================================================
-- Igual que en `planillas`, `anio` repetía el año del ciclo: el colegio trabaja
-- cada ciclo dentro de un solo año calendario (ej. 2026-01-01 a 2026-11-30), así
-- que el año de cada mes pagado siempre es ciclo_escolar.anio y ya se obtiene
-- con JOIN vía pagos_mensualidades.id_ciclo. El UNIQUE pasa de
-- (id_inscripcion, mes, anio) a (id_inscripcion, mes): una inscripción pertenece
-- a un solo ciclo, por lo que es equivalente.
-- Antes de ejecutarlo se verificó contra la base real: los 2 ciclos existentes
-- tenían fecha_inicio y fecha_fin dentro de su `anio`, las 3 filas del detalle
-- tenían anio = ciclo_escolar.anio y no había duplicados por (id_inscripcion, mes).
-- Ejecutado el 2026-10-04 contra la base real.
-- La validación que impide crear ciclos que crucen de año vive en el backend
-- (cicloEscolar.service), no en la tabla.
ALTER TABLE detalle_pago_mensualidad
    ADD CONSTRAINT uq_detalle_pago_mensualidad_mes UNIQUE (id_inscripcion, mes),
    DROP INDEX uq_detalle_pago_mensualidad,
    DROP COLUMN anio;

-- ================================================
-- Migración (2026-10-04): número de comprobante en pago_inscripciones
-- ================================================
-- Igual que en pagos_mensualidades: el colegio entrega un comprobante físico
-- prenumerado por cada pago de inscripción; se guarda ese número para poder
-- conciliarlo. Solo dígitos (texto para no perder ceros a la izquierda) y no
-- puede repetirse dentro del mismo ciclo escolar (UNIQUE compuesto con id_ciclo).
-- Ejecutado el 2026-10-04 contra la base real.
ALTER TABLE pago_inscripciones ADD COLUMN numero_comprobante VARCHAR(10) NULL AFTER id_ciclo;

-- Pagos ya existentes no tienen comprobante capturado: se les asigna uno
-- temporal único (a partir de su propio id) para poder dejar la columna NOT NULL.
UPDATE pago_inscripciones SET numero_comprobante = LPAD(id_pago, 10, '0')
WHERE numero_comprobante IS NULL;

ALTER TABLE pago_inscripciones MODIFY COLUMN numero_comprobante VARCHAR(10) NOT NULL;

ALTER TABLE pago_inscripciones
    ADD CONSTRAINT chk_pi_comprobante CHECK (numero_comprobante REGEXP '^[0-9]{1,10}$'),
    ADD CONSTRAINT uq_comprobante_inscripcion_por_ciclo UNIQUE (numero_comprobante, id_ciclo);

-- ================================================
-- Migración (2026-10-06): anulación de ciclos escolares + año inmutable
-- ================================================
-- Motivo: el año de un ciclo ya no se puede editar (el backend lo rechaza) para no
-- alterar la trazabilidad de pagos/planillas/etc. que lo muestran vía JOIN. Si un
-- ciclo se creó con datos equivocados se ANULA (acción irreversible, solo
-- ADMINISTRADOR) y se crea otro. Un ciclo solo se puede anular si no tiene
-- información vigente ligada (lo valida el backend, cicloEscolar.service).
--
-- 1) `estado` pasa de BOOLEAN a ENUM('activo','cerrado','anulado'): 'anulado' es un
--    tercer estado terminal (mismo criterio que adelantos/recepcion_semanal). Se
--    pasa primero por VARCHAR para convertir 1/0 sin perder el valor.
ALTER TABLE ciclo_escolar MODIFY COLUMN estado VARCHAR(10) NOT NULL DEFAULT '1';
UPDATE ciclo_escolar SET estado = CASE estado WHEN '1' THEN 'activo' ELSE 'cerrado' END;
ALTER TABLE ciclo_escolar
    MODIFY COLUMN estado ENUM('activo','cerrado','anulado') NOT NULL DEFAULT 'activo';

-- 2) Si se anula un ciclo (ej. 2028 creado por error) debe poder crearse después el
--    2028 real, así que el año ya no es UNIQUE en la tabla: la unicidad entre ciclos
--    NO anulados la valida el backend. Queda un índice normal para buscar por año.
ALTER TABLE ciclo_escolar
    DROP INDEX uq_anio,
    ADD INDEX idx_ciclo_anio (anio);

-- 3) Bitácora de anulaciones, mismo patrón que historial_anulaciones_adelantos: un
--    ciclo anulado no se reactiva, así que hay como máximo una fila por ciclo.
CREATE TABLE historial_anulaciones_ciclos (
    id_historial    INT AUTO_INCREMENT,
    id_ciclo        INT           NOT NULL,
    id_usuario      INT           NOT NULL,
    motivo          VARCHAR(500)  NOT NULL,
    fecha_anulacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_anulacion_ciclo PRIMARY KEY (id_historial),
    CONSTRAINT fk_hac_ciclo   FOREIGN KEY (id_ciclo)   REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT fk_hac_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

-- 3b) Bitácora de cambios de la fecha de fin del ciclo (único campo de fechas editable:
--    la de inicio se mantiene para no distorsionar los meses que cubre el ciclo,
--    mesesDelCiclo). Cada cambio exige motivo; el backend no deja mover la fecha de fin
--    antes de movimientos ya capturados. A diferencia de historial_precio_*, la fecha y
--    hora del cambio (y la de historial_anulaciones_ciclos) las sella el servidor con
--    NOW() al insertar, no el cliente, para que la bitácora no se pueda alterar desde
--    el navegador. Aplicado el 2026-10-06 por separado del resto de esta migración.
CREATE TABLE historial_fecha_fin_ciclos (
    id_historial       INT AUTO_INCREMENT,
    id_ciclo           INT           NOT NULL,
    id_usuario         INT           NOT NULL,
    fecha_fin_anterior DATE          NOT NULL,
    fecha_fin_nueva    DATE          NOT NULL,
    motivo             VARCHAR(500)  NOT NULL,
    fecha_modificacion DATETIME      NOT NULL,
    CONSTRAINT pk_historial_fecha_fin_ciclo PRIMARY KEY (id_historial),
    CONSTRAINT fk_hffc_ciclo   FOREIGN KEY (id_ciclo)   REFERENCES ciclo_escolar(id_ciclo),
    CONSTRAINT fk_hffc_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

-- 4) Permiso nuevo, solo para el rol ADMINISTRADOR (igual que el resto de permisos).
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('CICLO_ESCOLAR.ANULAR', 'Ciclo-Escolar', 'Anular', 'Anular_CicloEscolar',
 'Permite anular un ciclo escolar creado por error (solo si no tiene información vigente).');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM roles r
JOIN permisos p ON p.codigo = 'CICLO_ESCOLAR.ANULAR'
WHERE r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Migración (2026-10-06): índices para agilizar el Dashboard
-- ================================================
-- El Dashboard (obtenerIngresosEgresosPorMes / obtenerResumenDeMes) filtra y agrupa
-- por id_ciclo + estado y por fecha. Solo existía el índice de la FK (id_ciclo); estos
-- índices compuestos cubren el filtro completo. La columna se llama `fecha` en ambas
-- tablas (no fecha_pago/fecha_egreso). Ejecutado el 2026-10-06 contra la base real.
ALTER TABLE pagos_mensualidades ADD INDEX idx_pm_ciclo_estado_fecha (id_ciclo, estado, fecha);
ALTER TABLE egresos             ADD INDEX idx_egreso_ciclo_estado_fecha (id_ciclo, estado, fecha);

-- Mismos índices compuestos para el resto de tablas de pago que lee el Dashboard
-- (inscripciones, uniformes, libros, actividades). Ejecutado el 2026-10-06 contra la base real.
ALTER TABLE pago_inscripciones ADD INDEX idx_pi_ciclo_estado_fecha  (id_ciclo, estado, fecha);
ALTER TABLE pagos_uniformes    ADD INDEX idx_pu_ciclo_estado_fecha  (id_ciclo, estado, fecha);
ALTER TABLE pagos_libros       ADD INDEX idx_pl_ciclo_estado_fecha  (id_ciclo, estado, fecha);
ALTER TABLE pagos_actividades  ADD INDEX idx_pa_ciclo_estado_fecha  (id_ciclo, estado, fecha);

-- ================================================
-- Migración (2026-10-07): anulación de pagos de mensualidad con motivo y mes liberado
-- ================================================
-- Al anular un pago de mensualidad se exige el motivo (bitácora) y el mes vuelve a
-- quedar pendiente para el alumno. Las consultas ya trataban el mes como pendiente
-- (filtran por pagos_mensualidades.estado = 1), pero cobrarlo de nuevo fallaba porque
-- la línea del pago anulado seguía ocupando UNIQUE (id_inscripcion, mes).
--
-- 1) Bitácora de anulaciones, mismo patrón que historial_anulaciones_ciclos: un pago
--    anulado no se reactiva, así que hay como máximo una fila por pago. La fecha y hora
--    la sella el servidor con NOW() al insertar, no el cliente.
CREATE TABLE historial_anulaciones_mensualidades (
    id_historial        INT AUTO_INCREMENT,
    id_pago_mensualidad INT           NOT NULL,
    id_usuario          INT           NOT NULL,
    motivo              VARCHAR(500)  NOT NULL,
    fecha_anulacion     DATETIME      NOT NULL,
    CONSTRAINT pk_historial_anulacion_mensualidad PRIMARY KEY (id_historial),
    CONSTRAINT fk_ham_pago    FOREIGN KEY (id_pago_mensualidad) REFERENCES pagos_mensualidades(id_pago_mensualidad),
    CONSTRAINT fk_ham_usuario FOREIGN KEY (id_usuario)          REFERENCES usuarios(id_usuario)
);

-- 2) `estado` en el detalle, igual que en la cabecera (BOOLEAN = TINYINT(1)). La fuente
--    de verdad sigue siendo pagos_mensualidades.estado: esta columna solo existe para
--    sostener el índice único del paso 4, y el backend la actualiza en la misma
--    transacción que la cabecera y la bitácora (pagoMensualidad.repository.mysql.ts).
ALTER TABLE detalle_pago_mensualidad
    ADD COLUMN estado BOOLEAN NOT NULL DEFAULT TRUE;

-- Las líneas de pagos que YA estaban anulados se marcan como anuladas.
UPDATE detalle_pago_mensualidad d
INNER JOIN pagos_mensualidades p ON p.id_pago_mensualidad = d.id_pago_mensualidad
SET d.estado = FALSE
WHERE p.estado = FALSE;

-- 3) Columna calculada: 1 si la línea está vigente, NULL si está anulada. MySQL no
--    considera iguales los NULL en un índice único, por eso un mes anulado se puede
--    cobrar de nuevo (y anular varias veces), pero nunca puede haber dos pagos VIGENTES
--    del mismo mes. No se usa 0 para las anuladas: dos anulaciones del mismo mes
--    quedarían como (inscripción, mes, 0) repetido y el índice rechazaría la segunda.
ALTER TABLE detalle_pago_mensualidad
    ADD COLUMN vigente_para_unicidad TINYINT
        GENERATED ALWAYS AS (IF(estado = 1, 1, NULL)) VIRTUAL;

-- 4) Se reemplaza el índice único viejo (id_inscripcion, mes) por uno que ignora las
--    líneas anuladas.(índice sobre columna virtual).
ALTER TABLE detalle_pago_mensualidad
    DROP INDEX uq_detalle_pago_mensualidad_mes,
    ADD CONSTRAINT uq_detalle_pago_mensualidad_vigente
        UNIQUE (id_inscripcion, mes, vigente_para_unicidad);



-- ====================================================================
-- Tallas de uniformes (2026-10-21)
-- ====================================================================
-- MIGRACIÓN PARA RAILWAY. Hacer respaldo de la base ANTES de ejecutarla y
-- desplegar el backend nuevo DESPUÉS (el backend anterior lee uniformes.existencias,
-- que este bloque elimina).
--
-- Modelo: `uniformes` queda solo como catálogo (nombre, descripción, precio).
-- `tallas` es otro catálogo. `uniforme_talla` es la tabla puente que lleva las
-- existencias de cada talla de cada uniforme (módulo "Existencias de uniformes").
-- El detalle de pago apunta a uniforme_talla en vez de a uniformes.
--
-- Regla de negocio (la aplica el backend, no la BD): una talla o una fila de
-- uniforme_talla que ya tuvo ventas no se puede desactivar, y una talla con
-- ventas tampoco se puede renombrar.

-- 1) Catálogo de tallas
CREATE TABLE tallas (
    id_talla INT AUTO_INCREMENT,
    nombre   VARCHAR(8)  NOT NULL,
    estado   BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_talla PRIMARY KEY (id_talla),
    CONSTRAINT uq_talla_nombre UNIQUE (nombre)
);

INSERT INTO tallas (nombre) VALUES
('Única'), ('4'), ('6'), ('8'), ('10'), ('12'), ('14'), ('16'), ('S'), ('M'), ('L'), ('XL');

-- 2) Existencias por uniforme y talla
CREATE TABLE uniforme_talla (
    id_uniforme_talla INT AUTO_INCREMENT,
    id_uniforme       INT     NOT NULL,
    id_talla          INT     NOT NULL,
    existencias       INT     NOT NULL DEFAULT 0,
    estado            BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_uniforme_talla PRIMARY KEY (id_uniforme_talla),
    CONSTRAINT uq_uniforme_talla UNIQUE (id_uniforme, id_talla),
    CONSTRAINT ck_uniforme_talla_existencias CHECK (existencias >= 0),
    CONSTRAINT fk_ut_uniforme FOREIGN KEY (id_uniforme) REFERENCES uniformes(id_uniforme),
    CONSTRAINT fk_ut_talla    FOREIGN KEY (id_talla)    REFERENCES tallas(id_talla)
);

-- 3) Datos existentes: cada uniforme pasa a la talla 'Única' con sus existencias actuales
--    (el usuario las corrige después desde el módulo Existencias de uniformes).
INSERT INTO uniforme_talla (id_uniforme, id_talla, existencias)
SELECT u.id_uniforme, (SELECT id_talla FROM tallas WHERE nombre = 'Única'), u.existencias
FROM uniformes u;

-- 4) detalle_pago_uniforme apunta a uniforme_talla. Los pagos ya registrados se
--    enlazan a la fila 'Única' de su uniforme.
ALTER TABLE detalle_pago_uniforme ADD COLUMN id_uniforme_talla INT NULL;

-- El WHERE sobre la llave primaria (siempre verdadero) es para que el UPDATE corra
-- también con el modo seguro de Workbench activo (error 1175).
UPDATE detalle_pago_uniforme d
INNER JOIN uniforme_talla ut ON ut.id_uniforme = d.id_uniforme
SET d.id_uniforme_talla = ut.id_uniforme_talla
WHERE d.id_detalle > 0;

ALTER TABLE detalle_pago_uniforme
    MODIFY id_uniforme_talla INT NOT NULL,
    ADD CONSTRAINT fk_du_uniforme_talla FOREIGN KEY (id_uniforme_talla) REFERENCES uniforme_talla(id_uniforme_talla),
    DROP FOREIGN KEY fk_du_uniforme,
    DROP COLUMN id_uniforme;

-- 5) Las existencias ya viven en uniforme_talla
ALTER TABLE uniformes DROP COLUMN existencias;

-- 6) Permisos: 'Tallas' y 'Existencias-Uniformes' (con guion, igual que 'Pago-Uniformes')
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('TALLAS.VER', 'Tallas', 'Ver', 'Ver_Tallas', 'Permite ver el listado de tallas.'),
('TALLAS.CREAR', 'Tallas', 'Crear', 'Crear_Tallas', 'Permite crear tallas.'),
('TALLAS.EDITAR', 'Tallas', 'Editar', 'Editar_Tallas', 'Permite editar tallas.'),
('TALLAS.ACTIVAR', 'Tallas', 'Activar', 'Activar_Tallas', 'Permite activar tallas.'),
('TALLAS.DESACTIVAR', 'Tallas', 'Desactivar', 'Desactivar_Tallas', 'Permite desactivar tallas.'),
('EXISTENCIAS_UNIFORMES.VER', 'Existencias-Uniformes', 'Ver', 'Ver_ExistenciasUniformes', 'Permite ver las existencias de uniformes por talla.'),
('EXISTENCIAS_UNIFORMES.CREAR', 'Existencias-Uniformes', 'Crear', 'Crear_ExistenciasUniformes', 'Permite registrar existencias de un uniforme en una talla.'),
('EXISTENCIAS_UNIFORMES.EDITAR', 'Existencias-Uniformes', 'Editar', 'Editar_ExistenciasUniformes', 'Permite editar las existencias de un uniforme en una talla.'),
('EXISTENCIAS_UNIFORMES.ACTIVAR', 'Existencias-Uniformes', 'Activar', 'Activar_ExistenciasUniformes', 'Permite activar existencias de uniformes por talla.'),
('EXISTENCIAS_UNIFORMES.DESACTIVAR', 'Existencias-Uniformes', 'Desactivar', 'Desactivar_ExistenciasUniformes', 'Permite desactivar existencias de uniformes por talla.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo in ('Tallas', 'Existencias-Uniformes')
where r.nombre = 'ADMINISTRADOR';

-- ================================================
-- Editoriales de libros (2026-10-23)
-- ================================================
-- Catálogo auxiliar de libros, mismo patrón que tallas: CRUD + estado activo/inactivo.
-- Cada libro debe tener una editorial (obligatoria). Los libros que ya existían reciben
-- la editorial 'sin editorial' para poder dejar la columna en NOT NULL.


-- 1) Catálogo de editoriales
CREATE TABLE editorial_libro (
    id_editorial INT AUTO_INCREMENT,
    nombre       VARCHAR(100) NOT NULL,
    estado       BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_editorial_libro PRIMARY KEY (id_editorial),
    CONSTRAINT uq_editorial_libro_nombre UNIQUE (nombre)
);

-- 2) Editorial por defecto para los libros ya registrados (el backend guarda el
--    nombre en minúsculas, por eso se inserta así)
INSERT INTO editorial_libro (nombre) VALUES ('sin editorial');

-- 3) Vínculo libro -> editorial: se agrega NULL, se rellena y recién entonces NOT NULL
ALTER TABLE libros ADD COLUMN id_editorial INT NULL;
UPDATE libros
   SET id_editorial = (SELECT id_editorial FROM editorial_libro WHERE nombre = 'sin editorial')
 WHERE id_libro > 0 AND id_editorial IS NULL;  -- id_libro > 0: el modo seguro de Workbench exige una columna llave
ALTER TABLE libros
    MODIFY COLUMN id_editorial INT NOT NULL,
    ADD CONSTRAINT fk_libro_editorial FOREIGN KEY (id_editorial) REFERENCES editorial_libro(id_editorial);

-- 4) Permisos: módulo 'Editoriales' (asignados a ADMINISTRADOR)
insert into permisos (codigo, modulo, accion, nombre, descripcion) values
('EDITORIALES.VER', 'Editoriales', 'Ver', 'Ver_Editoriales', 'Permite ver el listado de editoriales de libros.'),
('EDITORIALES.CREAR', 'Editoriales', 'Crear', 'Crear_Editoriales', 'Permite crear editoriales de libros.'),
('EDITORIALES.EDITAR', 'Editoriales', 'Editar', 'Editar_Editoriales', 'Permite editar editoriales de libros.'),
('EDITORIALES.ACTIVAR', 'Editoriales', 'Activar', 'Activar_Editoriales', 'Permite activar editoriales de libros.'),
('EDITORIALES.DESACTIVAR', 'Editoriales', 'Desactivar', 'Desactivar_Editoriales', 'Permite desactivar editoriales de libros.');

insert into rol_permiso (id_rol, id_permiso)
select r.id_rol, p.id_permiso
from roles r
join permisos p on p.modulo = 'Editoriales'
where r.nombre = 'ADMINISTRADOR';


-- ================================================
-- Encargados: DPI obligatorio y único (evita encargados duplicados)
-- ================================================
-- Los encargados que ya existían no tienen DPI, así que la columna se agrega
-- primero como NULL, se les asigna un DPI provisional único y recién entonces
-- pasa a NOT NULL + UNIQUE. Los DPI provisionales deben corregirse después
-- desde Gestión de Encargados > Editar.
-- El DPI provisional es '29' + 11 dígitos calculados como (id_encargado * 7368787)
-- módulo 10^11. 7368787 no es divisible entre 2 ni 5, así que la multiplicación es
-- una biyección módulo 10^11: dos ids distintos nunca generan el mismo DPI y los
-- dígitos salen variados (no solo ceros).

-- 1) Se agrega como NULL para poder rellenar los encargados ya existentes
ALTER TABLE encargados ADD COLUMN dpi VARCHAR(20) NULL;

-- 2) DPI provisional único de 13 dígitos para los que ya existían
UPDATE encargados
   SET dpi = CONCAT('29', LPAD((id_encargado * 7368787) MOD 100000000000, 11, '0'))
 WHERE id_encargado > 0 AND dpi IS NULL;  -- id_encargado > 0: el modo seguro de Workbench exige una columna llave

-- 3) Se vuelve obligatoria, única y con formato de 13 dígitos (igual que empleados)
ALTER TABLE encargados
    MODIFY COLUMN dpi VARCHAR(20) NOT NULL,
    ADD CONSTRAINT uq_encargado_dpi UNIQUE (dpi),
    ADD CONSTRAINT chk_encargado_dpi CHECK (dpi REGEXP '^[0-9]{13}$');


-- ================================================
-- Empleados: NIT alfanumérico de hasta 13 caracteres
-- ================================================
-- Cambio de regla: el NIT de empleado ya no es solo dígitos. Ahora puede llevar
-- letras y números (ej. NITs que terminan en K), sin guiones ni espacios, con un
-- máximo de 13 caracteres. La columna sigue siendo VARCHAR(20) UNIQUE (no se
-- reduce para no arriesgar datos); el límite de 13 lo impone el CHECK.
-- Antes de aplicarlo se debe verificar que ningún NIT existente supere 13
-- caracteres (si alguno lo hiciera, el ADD CONSTRAINT falla hasta corregirlo):
--   SELECT id_empleado, nit FROM empleados WHERE nit IS NOT NULL AND CHAR_LENGTH(nit) > 13;
ALTER TABLE empleados DROP CHECK chk_empleado_nit;
ALTER TABLE empleados
    ADD CONSTRAINT chk_empleado_nit CHECK (nit IS NULL OR nit REGEXP '^[A-Za-z0-9]{1,13}$');


-- ================================================
-- Recepción de Documentos: encargado que entrega (id_encargado obligatorio)
-- ================================================
-- Igual que en entrega_documentos, cada recepción registra qué encargado del
-- alumno entregó los documentos. Las recepciones que ya existían no tienen
-- encargado, así que la columna se agrega primero como NULL, se rellena con el
-- encargado activo vinculado al alumno (si tiene varios, el de menor
-- id_encargado) y recién entonces pasa a NOT NULL con su FOREIGN KEY.

-- 0) Verificación previa: alumnos con recepciones pero SIN encargado activo
--    vinculado. Si devuelve filas, vincularles un encargado (Gestión de Alumnos >
--    Encargados) ANTES de continuar; si no, el paso 3 falla.
SELECT DISTINCT r.id_alumno
  FROM recepcion_documentos r
 WHERE NOT EXISTS (SELECT 1 FROM alumno_encargado ae
                    WHERE ae.id_alumno = r.id_alumno AND ae.estado = 1);

-- 1) Se agrega como NULL para poder rellenar las recepciones ya existentes
ALTER TABLE recepcion_documentos ADD COLUMN id_encargado INT NULL;

-- 2) Cada recepción existente toma el encargado activo de su alumno
UPDATE recepcion_documentos r
   SET r.id_encargado = (SELECT MIN(ae.id_encargado) FROM alumno_encargado ae
                          WHERE ae.id_alumno = r.id_alumno AND ae.estado = 1)
 WHERE r.id_recepcion > 0 AND r.id_encargado IS NULL;  -- id_recepcion > 0: el modo seguro de Workbench exige una columna llave

-- 3) Se vuelve obligatoria y se liga a encargados
ALTER TABLE recepcion_documentos
    MODIFY COLUMN id_encargado INT NOT NULL,
    ADD CONSTRAINT fk_recepcion_encargado FOREIGN KEY (id_encargado) REFERENCES encargados(id_encargado);


-- ================================================
-- Bitácora de auditoría única (2026-10-24)
-- ================================================
-- Unifica en UNA sola tabla las 10 bitácoras que existían por separado
-- (historial_precio_*, historial_descuento_inscripcion, historial_anulaciones_* y
-- historial_fecha_fin_ciclos) y sirve de bitácora general para todo el CRUD.
--
-- Reglas:
--   * creado_en lo sella la BD (DEFAULT CURRENT_TIMESTAMP); NUNCA lo manda el frontend.
--   * El backend inserta la fila dentro de la MISMA transacción que la operación principal:
--     si la operación falla no se audita, y si la auditoría falla se revierte el cambio.
--   * id_usuario sale del JWT; direccion_ip y dispositivo, de la petición HTTP.
--   * registro_id es el id del registro afectado (VARCHAR porque alumnos usa id texto).
--   * descripcion_resumen es texto ya armado por el backend en el momento del cambio
--     (ej. 'Juan Pérez - Matemáticas - 1ro Básico - Bimestre 2'); queda fijo aunque
--     después se renombre el alumno, la materia o el grado.
--   * datos_anteriores / datos_nuevos guardan SOLO los campos que cambiaron en un UPDATE
--     (en un INSERT, datos_nuevos lleva los campos del registro creado).
--   * motivo es obligatorio en cambios críticos (notas, anulaciones, cambios de precio);
--     opcional en el resto.
--
-- Orden de ejecución: 1) crear tabla, 2) migrar, 3) verificar conteos, 4) permiso,
-- 5) desplegar el backend/frontend nuevos, 6) recién entonces eliminar las tablas viejas.

-- 1) Tabla
CREATE TABLE bitacora (
    id_bitacora         BIGINT        AUTO_INCREMENT,
    id_usuario          INT           NOT NULL,
    tabla_afectada      VARCHAR(60)   NOT NULL,
    registro_id         VARCHAR(50)   NOT NULL,
    descripcion_resumen VARCHAR(255)  NULL,
    proceso             VARCHAR(60)   NOT NULL,
    accion              ENUM('INSERT','UPDATE','DELETE','ANULACION') NOT NULL,
    motivo              VARCHAR(500)  NULL,
    datos_anteriores    JSON          NULL,
    datos_nuevos        JSON          NULL,
    direccion_ip        VARCHAR(45)   NULL,
    dispositivo         VARCHAR(255)  NULL,
    creado_en           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_bitacora PRIMARY KEY (id_bitacora),
    CONSTRAINT fk_bitacora_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
    INDEX idx_bitacora_registro      (tabla_afectada, registro_id),
    INDEX idx_bitacora_proceso_fecha (proceso, creado_en),
    INDEX idx_bitacora_usuario_fecha (id_usuario, creado_en),
    INDEX idx_bitacora_creado_en     (creado_en)
);

-- 1.1) (bitacora_auditoria / id_auditoria):
--      como está vacía, lo más limpio es borrarla y volver a crearla con el CREATE de arriba.
--      Antes verificar que de verdad esté vacía (debe devolver 0); el permiso BITACORA.VER
--      no se ve afectado porque no depende de la tabla.

-- SELECT COUNT(*) FROM bitacora_auditoria;
 -- DROP TABLE bitacora_auditoria;
--   (ejecutar ahora el CREATE TABLE bitacora de arriba)

-- 2) Migración de las bitácoras existentes. Se conserva la fecha original en creado_en.
--    direccion_ip y dispositivo quedan NULL: nunca se guardaron en las tablas viejas.
--    En las anulaciones, datos_anteriores queda NULL porque el estado previo no se guardaba.
--    Ejecutar UNA sola vez (si se repite, duplica filas).
START TRANSACTION;

-- 2.1) Precio de libros
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'libros', h.id_libro, l.nombre, 'Libros', 'UPDATE', h.motivo,
       JSON_OBJECT('monto', h.monto_anterior), JSON_OBJECT('monto', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_precio_libro h
LEFT JOIN libros l ON l.id_libro = h.id_libro;

-- 2.2) Precio de actividades
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'actividades', h.id_actividad,
       CONCAT(a.nombre, ' - Ciclo ', c.anio), 'Actividades', 'UPDATE', h.motivo,
       JSON_OBJECT('monto', h.monto_anterior), JSON_OBJECT('monto', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_precio_actividad h
LEFT JOIN actividades a ON a.id_actividad = h.id_actividad
LEFT JOIN ciclo_escolar c ON c.id_ciclo = a.id_ciclo;

-- 2.3) Precio de uniformes
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'uniformes', h.id_uniforme, u.nombre, 'Uniformes', 'UPDATE', h.motivo,
       JSON_OBJECT('monto', h.monto_anterior), JSON_OBJECT('monto', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_precio_uniforme h
LEFT JOIN uniformes u ON u.id_uniforme = h.id_uniforme;

-- 2.4) Precio de inscripción (por grado y ciclo)
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'precios_inscripcion', h.id_precio_inscripcion,
       CONCAT('Inscripción ', g.nombre, ' - Ciclo ', c.anio),
       'Precios de Inscripción', 'UPDATE', h.motivo,
       JSON_OBJECT('monto', h.monto_anterior), JSON_OBJECT('monto', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_precio_inscripcion h
LEFT JOIN precios_inscripcion p ON p.id_precio_inscripcion = h.id_precio_inscripcion
LEFT JOIN grados g ON g.id_grado = p.id_grado
LEFT JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo;

-- 2.5) Precio de mensualidad (vive en el nivel educativo)
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'nivel_educativo', h.id_nivel,
       CONCAT('Mensualidad - Nivel ', n.nombre), 'Niveles Educativos', 'UPDATE', h.motivo,
       JSON_OBJECT('monto_mensual', h.monto_anterior), JSON_OBJECT('monto_mensual', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_precio_mensualidad h
LEFT JOIN nivel_educativo n ON n.id_nivel = h.id_nivel;

-- 2.6) Descuento de inscripción (la llave es el ciclo)
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'descuento_inscripcion', h.id_ciclo,
       CONCAT('Descuento de inscripción - Ciclo ', c.anio),
       'Descuento de Inscripción', 'UPDATE', h.motivo,
       JSON_OBJECT('fecha_limite', h.fecha_limite_anterior, 'monto_descuento', h.monto_anterior),
       JSON_OBJECT('fecha_limite', h.fecha_limite_nueva,    'monto_descuento', h.monto_nuevo),
       h.fecha_modificacion
FROM historial_descuento_inscripcion h
LEFT JOIN ciclo_escolar c ON c.id_ciclo = h.id_ciclo;

-- 2.7) Anulación de adelantos
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'adelantos', h.id_adelanto,
       CONCAT('Adelanto de ', e.nombre, ' ', e.apellido, ' - Q', a.monto_total),
       'Adelantos', 'ANULACION', h.motivo,
       NULL, JSON_OBJECT('estado', 'anulado'), h.fecha_anulacion
FROM historial_anulaciones_adelantos h
LEFT JOIN adelantos a ON a.id_adelanto = h.id_adelanto
LEFT JOIN empleados e ON e.id_empleado = a.id_empleado;

-- 2.8) Anulación de ciclos escolares
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'ciclo_escolar', h.id_ciclo, CONCAT('Ciclo ', c.anio),
       'Ciclo Escolar', 'ANULACION', h.motivo,
       NULL, JSON_OBJECT('estado', 'anulado'), h.fecha_anulacion
FROM historial_anulaciones_ciclos h
LEFT JOIN ciclo_escolar c ON c.id_ciclo = h.id_ciclo;

-- 2.9) Cambios de la fecha de fin del ciclo
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'ciclo_escolar', h.id_ciclo, CONCAT('Ciclo ', c.anio),
       'Ciclo Escolar', 'UPDATE', h.motivo,
       JSON_OBJECT('fecha_fin', h.fecha_fin_anterior),
       JSON_OBJECT('fecha_fin', h.fecha_fin_nueva),
       h.fecha_modificacion
FROM historial_fecha_fin_ciclos h
LEFT JOIN ciclo_escolar c ON c.id_ciclo = h.id_ciclo;

-- 2.10) Anulación de pagos de mensualidad
INSERT INTO bitacora
  (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
   datos_anteriores, datos_nuevos, creado_en)
SELECT h.id_usuario, 'pagos_mensualidades', h.id_pago_mensualidad,
       CONCAT('Pago de mensualidad No. ', h.id_pago_mensualidad, ' - Ciclo ', c.anio),
       'Pagos de Mensualidades', 'ANULACION', h.motivo,
       NULL, JSON_OBJECT('estado', 'anulado'), h.fecha_anulacion
FROM historial_anulaciones_mensualidades h
LEFT JOIN pagos_mensualidades p ON p.id_pago_mensualidad = h.id_pago_mensualidad
LEFT JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo;

COMMIT;

-- 3) Verificación: cada pareja de números debe coincidir antes de continuar.
SELECT 'libros' AS origen,
       (SELECT COUNT(*) FROM historial_precio_libro) AS en_tabla_vieja,
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'libros' AND accion = 'UPDATE') AS en_bitacora
UNION ALL SELECT 'actividades',
       (SELECT COUNT(*) FROM historial_precio_actividad),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'actividades' AND accion = 'UPDATE')
UNION ALL SELECT 'uniformes',
       (SELECT COUNT(*) FROM historial_precio_uniforme),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'uniformes' AND accion = 'UPDATE')
UNION ALL SELECT 'precios_inscripcion',
       (SELECT COUNT(*) FROM historial_precio_inscripcion),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'precios_inscripcion' AND accion = 'UPDATE')
UNION ALL SELECT 'nivel_educativo (mensualidad)',
       (SELECT COUNT(*) FROM historial_precio_mensualidad),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'nivel_educativo' AND accion = 'UPDATE')
UNION ALL SELECT 'descuento_inscripcion',
       (SELECT COUNT(*) FROM historial_descuento_inscripcion),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'descuento_inscripcion' AND accion = 'UPDATE')
UNION ALL SELECT 'adelantos (anulación)',
       (SELECT COUNT(*) FROM historial_anulaciones_adelantos),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'adelantos' AND accion = 'ANULACION')
UNION ALL SELECT 'ciclos (anulación)',
       (SELECT COUNT(*) FROM historial_anulaciones_ciclos),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'ciclo_escolar' AND accion = 'ANULACION')
UNION ALL SELECT 'ciclos (fecha de fin)',
       (SELECT COUNT(*) FROM historial_fecha_fin_ciclos),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'ciclo_escolar' AND accion = 'UPDATE')
UNION ALL SELECT 'mensualidades (anulación)',
       (SELECT COUNT(*) FROM historial_anulaciones_mensualidades),
       (SELECT COUNT(*) FROM bitacora WHERE tabla_afectada = 'pagos_mensualidades' AND accion = 'ANULACION');

-- 4) Permiso: solo el administrador ve la pantalla de Bitácora. Los modales de historial por
--    registro (precio, anulación, fecha de fin) siguen usando el permiso de su propio módulo.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('BITACORA.VER', 'Bitacora', 'Ver', 'Ver_Bitacora',
 'Permite consultar la bitácora de auditoría general del sistema.');

INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM roles r
JOIN permisos p ON p.codigo = 'BITACORA.VER'
WHERE r.nombre = 'ADMINISTRADOR';

-- 5) Desplegar el backend y el frontend nuevos (los modales de historial pasan a leer de
--    bitacora) y comprobar en pantalla que cada historial se sigue viendo igual.

-- 6) SOLO después de verificar los pasos 3 y 5, y con respaldo de la BD hecho, eliminar las
--    tablas viejas (se deja comentado a propósito):
 DROP TABLE historial_precio_libro;
 DROP TABLE historial_precio_actividad;
 DROP TABLE historial_precio_uniforme;
 DROP TABLE historial_precio_inscripcion;
 DROP TABLE historial_precio_mensualidad;
 DROP TABLE historial_descuento_inscripcion;
 DROP TABLE historial_anulaciones_adelantos;
 DROP TABLE historial_anulaciones_ciclos;
 DROP TABLE historial_fecha_fin_ciclos;
 DROP TABLE historial_anulaciones_mensualidades;
-- ----------------------------------------------------
-- ELIMINACION DE PERMISOS.CREAR
-- ----------------------------------------------------
SELECT id_permiso, codigo FROM permisos WHERE modulo = 'permisos' AND accion = 'crear';
-- luego, con el id resultante
 DELETE FROM rol_permiso WHERE id_permiso = 13;
 DELETE FROM usuario_permiso WHERE id_permiso = 13;
 DELETE FROM permisos WHERE id_permiso = 13;


-- ----------------------------------------------------
-- ELIMINACION DE SALARIOS.ACTIVAR
-- ----------------------------------------------------
-- Una planilla anulada ya NO se puede reactivar (la anulación es definitiva), por eso el
-- permiso 'Activar' del módulo Salarios dejó de usarse. Se elimina usando el código y no un id
-- fijo; primero se quita de los roles y de las excepciones por usuario.
SELECT id_permiso, codigo FROM permisos WHERE codigo = 'SALARIOS.ACTIVAR';
DELETE FROM rol_permiso WHERE id_permiso = (SELECT id_permiso FROM permisos WHERE codigo = 'SALARIOS.ACTIVAR');
DELETE FROM usuario_permiso WHERE id_permiso = (SELECT id_permiso FROM permisos WHERE codigo = 'SALARIOS.ACTIVAR');
DELETE FROM permisos WHERE codigo = 'SALARIOS.ACTIVAR';

-- ----------------------------------------------------
-- PLANILLA_ADELANTO: descuento aplicado a cada adelanto en cada planilla
-- ----------------------------------------------------
-- detalle_planilla solo guarda el TOTAL descontado por empleado, y con eso no se puede saber a
-- qué adelanto se le descontó cuánto. Esta tabla guarda ese desglose para poder revertir los
-- descuentos al anular una planilla (solo se permite anular la última planilla activa del ciclo).
-- Las planillas generadas ANTES de esta tabla no tienen filas aquí: al anularlas no se revierte
-- nada y la bitácora lo indica. Correr este bloque ANTES de desplegar el backend nuevo.
CREATE TABLE planilla_adelanto (
    id_planilla_adelanto INT AUTO_INCREMENT,
    id_planilla          INT           NOT NULL,
    id_adelanto          INT           NOT NULL,
    monto_descontado     DECIMAL(12,2) NOT NULL CHECK (monto_descontado > 0),
    CONSTRAINT pk_planilla_adelanto PRIMARY KEY (id_planilla_adelanto),
    CONSTRAINT fk_pa_planilla FOREIGN KEY (id_planilla) REFERENCES planillas(id_planilla),
    CONSTRAINT fk_pa_adelanto FOREIGN KEY (id_adelanto) REFERENCES adelantos(id_adelanto),
    CONSTRAINT uq_planilla_adelanto UNIQUE (id_planilla, id_adelanto)
);

-- ----------------------------------------------------
-- PLANILLAS: permitir volver a generar el mes de una planilla anulada
-- ----------------------------------------------------
-- El índice único (id_ciclo, mes) también contaba las planillas anuladas, y como una planilla
-- anulada no se borra, ese mes ya no se podía volver a generar. Se aplica el mismo patrón de
-- detalle_pago_mensualidad: columna calculada que vale 1 si la planilla está activa y NULL si
-- está anulada (NULL y no 0, porque dos anulaciones del mismo mes chocarían en el índice; MySQL
-- no considera iguales dos NULL en un índice único).
-- ANTES de correrlo, comprobar el nombre y las columnas reales del índice actual:
--   SHOW INDEX FROM planillas;
-- (según este archivo debería ser uq_planilla sobre id_ciclo y mes, después de quitar `anio`).
ALTER TABLE planillas
    ADD COLUMN vigente_para_unicidad TINYINT
        GENERATED ALWAYS AS (IF(estado = 1, 1, NULL)) VIRTUAL;

ALTER TABLE planillas
    DROP INDEX uq_planilla,
    ADD CONSTRAINT uq_planilla_vigente UNIQUE (id_ciclo, mes, vigente_para_unicidad);

-- ----------------------------------------------------
-- ELIMINACION DE SUSPENSIONES.ACTIVAR, ENTREGA_DOCUMENTOS.ACTIVAR Y RECEPCION_DOCUMENTOS.ACTIVAR
-- ----------------------------------------------------
-- Una suspensión, una entrega de documento o una recepción de documento anulada ya NO se puede
-- reactivar (la anulación es definitiva: si fue un error se crea un registro nuevo), por eso el
-- permiso 'Activar' de esos tres módulos dejó de usarse. Se eliminan usando el código y no un id
-- fijo; primero se quitan de los roles y de las excepciones por usuario.
-- Antes de borrar: debe devolver las 3 filas (si devuelve menos, el código ya no existe y no hay
-- nada que borrar de ese módulo).
SELECT id_permiso, codigo FROM permisos
WHERE codigo IN ('SUSPENSIONES.ACTIVAR', 'ENTREGA_DOCUMENTOS.ACTIVAR', 'RECEPCION_DOCUMENTOS.ACTIVAR');

DELETE FROM rol_permiso WHERE id_permiso IN (
    SELECT id_permiso FROM permisos
    WHERE codigo IN ('SUSPENSIONES.ACTIVAR', 'ENTREGA_DOCUMENTOS.ACTIVAR', 'RECEPCION_DOCUMENTOS.ACTIVAR')
);
DELETE FROM usuario_permiso WHERE id_permiso IN (
    SELECT id_permiso FROM permisos
    WHERE codigo IN ('SUSPENSIONES.ACTIVAR', 'ENTREGA_DOCUMENTOS.ACTIVAR', 'RECEPCION_DOCUMENTOS.ACTIVAR')
);
DELETE FROM permisos
WHERE codigo IN ('SUSPENSIONES.ACTIVAR', 'ENTREGA_DOCUMENTOS.ACTIVAR', 'RECEPCION_DOCUMENTOS.ACTIVAR');

-- Verificación: debe devolver 0 filas.
SELECT id_permiso, codigo FROM permisos
WHERE codigo IN ('SUSPENSIONES.ACTIVAR', 'ENTREGA_DOCUMENTOS.ACTIVAR', 'RECEPCION_DOCUMENTOS.ACTIVAR');



SELECT p.id_permiso, p.codigo, r.nombre AS rol
FROM permisos p
LEFT JOIN rol_permiso rp ON rp.id_permiso = p.id_permiso
LEFT JOIN roles r ON r.id_rol = rp.id_rol
WHERE p.codigo = 'RECEPCION.REPORTE_TURNOS';



-- ================================================
-- Pago de libros (2026-11-01): foto de los libros de un paquete al cobrarlo
-- ================================================
-- Al anular un pago, la reposición de existencias de una línea de paquete se hacía con la
-- composición VIGENTE del paquete, que puede haber cambiado desde el cobro (libro agregado,
-- quitado o desactivado). Esta tabla guarda los libros que realmente se descontaron al
-- cobrar cada línea de paquete; los libros sueltos no la necesitan (id_libro ya está en
-- detalle_pago_libro). Los pagos activos existentes se rellenan con la composición actual
-- (mejor aproximación: la original no se guardó).
CREATE TABLE detalle_pago_libro_paquete (
    id_detalle INT NOT NULL,
    id_libro   INT NOT NULL,
    CONSTRAINT pk_dplp PRIMARY KEY (id_detalle, id_libro),
    CONSTRAINT fk_dplp_detalle FOREIGN KEY (id_detalle) REFERENCES detalle_pago_libro(id_detalle),
    CONSTRAINT fk_dplp_libro   FOREIGN KEY (id_libro)   REFERENCES libros(id_libro)
);

INSERT INTO detalle_pago_libro_paquete (id_detalle, id_libro)
SELECT d.id_detalle, pl.id_libro
FROM detalle_pago_libro d
INNER JOIN pagos_libros p ON p.id_pago_libro = d.id_pago_libro
INNER JOIN paquete_libros pl ON pl.id_paquete = d.id_paquete AND pl.estado = 1
INNER JOIN libros l ON l.id_libro = pl.id_libro AND l.estado = 1
WHERE d.tipo = 'paquete' AND p.estado = 1;


drop table traslados_inscripcion_backup_20260926;

-- ================================================
-- Permisos (2026-11-05): comprobante de pago en PDF (módulos de pago de Financiero)
-- ================================================
-- Comprobante PDF de un solo pago, descargable desde la columna Acciones de cada listado
-- (GET /pagos-xxx/:id/comprobante). Reutiliza los módulos de pago ya existentes y agrega la
-- acción 'Comprobante-Pago', separada de 'Ver' y de 'Reporte-Ingresos': es una operación
-- distinta (un solo pago, no el reporte agregado por rango de fechas). Egresos queda fuera.
INSERT INTO permisos (codigo, modulo, accion, nombre, descripcion) VALUES
('PAGO_INSCRIPCIONES.COMPROBANTE_PAGO', 'Pago-Inscripciones', 'Comprobante-Pago', 'Comprobante_PagoInscripciones',
 'Permite descargar el comprobante PDF de un pago de inscripción.'),
('PAGO_MENSUALIDADES.COMPROBANTE_PAGO', 'Pago-Mensualidades', 'Comprobante-Pago', 'Comprobante_PagoMensualidades',
 'Permite descargar el comprobante PDF de un pago de mensualidad.'),
('PAGO_LIBROS.COMPROBANTE_PAGO', 'Pago-Libros', 'Comprobante-Pago', 'Comprobante_PagoLibros',
 'Permite descargar el comprobante PDF de un pago de libros.'),
('PAGO_UNIFORMES.COMPROBANTE_PAGO', 'Pago-Uniformes', 'Comprobante-Pago', 'Comprobante_PagoUniformes',
 'Permite descargar el comprobante PDF de un pago de uniformes.'),
('PAGO_ACTIVIDADES.COMPROBANTE_PAGO', 'Pago-Actividades', 'Comprobante-Pago', 'Comprobante_PagoActividades',
 'Permite descargar el comprobante PDF de un pago de actividades.');

-- Se otorgan al rol ADMINISTRADOR; los demás roles se activan desde la matriz de permisos.
INSERT INTO rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso FROM roles r
JOIN permisos p ON p.codigo IN (
  'PAGO_INSCRIPCIONES.COMPROBANTE_PAGO',
  'PAGO_MENSUALIDADES.COMPROBANTE_PAGO',
  'PAGO_LIBROS.COMPROBANTE_PAGO',
  'PAGO_UNIFORMES.COMPROBANTE_PAGO',
  'PAGO_ACTIVIDADES.COMPROBANTE_PAGO'
)
WHERE r.nombre = 'ADMINISTRADOR';
