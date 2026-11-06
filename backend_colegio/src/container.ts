import { createContainer, InjectionMode } from 'awilix';
import { scopePerRequest } from 'awilix-express';
import express = require('express');
import { asClass } from 'awilix';
import { UsuarioRepositoryMySQL } from './services/repositories/implements/mysql/usuario.repository.mysql';
import { UsuarioService } from './services/usuario.service';
import { AutenticacionService } from './services/autenticacion.service';
import { RolRepositoryMySQL } from './services/repositories/implements/mysql/rol.repository.mysql';
import { RolService } from './services/rol.service';
import { PermisoRepositoryMySQL } from './services/repositories/implements/mysql/permiso.repository.mysql';
import { PermisoService } from './services/permiso.service';
import { EmpleadoRepositoryMySQL } from './services/repositories/implements/mysql/empleado.repository.mysql';
import { EmpleadoService } from './services/empleado.service';
import { PersonalReporte } from './services/reportes/reportesAdministrativos/reportesPersonal/personal/personal.reporte';
import { TipoEmpleadoRepositoryMySQL } from './services/repositories/implements/mysql/tipoEmpleado.repository.mysql';
import { TipoEmpleadoService } from './services/tipoEmpleado.service';
import { CargoRepositoryMySQL } from './services/repositories/implements/mysql/cargo.repository.mysql';
import { CargoService } from './services/cargo.service';
import { CargoCatedraticoRepositoryMySQL } from './services/repositories/implements/mysql/cargoCatedratico.repository.mysql';
import { CargoCatedraticoService } from './services/cargoCatedratico.service';
import { CatedraticoRepositoryMySQL } from './services/repositories/implements/mysql/catedratico.repository.mysql';
import { CatedraticoService } from './services/catedratico.service';
import { PlanillaRepositoryMySQL } from './services/repositories/implements/mysql/planilla.repository.mysql';
import { PlanillaService } from './services/planilla.service';
import { SalariosReporte } from './services/reportes/reportesFinancieros/reportesSalarios/salarios/salarios.reporte';
import { CicloEscolarRepositoryMySQL } from './services/repositories/implements/mysql/cicloEscolar.repository.mysql';
import { CicloEscolarService } from './services/cicloEscolar.service';
import { AdelantoRepositoryMySQL } from './services/repositories/implements/mysql/adelanto.repository.mysql';
import { AdelantoService } from './services/adelanto.service';
import { AdelantosReporte } from './services/reportes/reportesFinancieros/reportesAdelantos/adelantos/adelantos.reporte';
import { AlumnoRepositoryMySQL } from './services/repositories/implements/mysql/alumno.repository.mysql';
import { AlumnoService } from './services/alumno.service';
import { EncargadoRepositoryMySQL } from './services/repositories/implements/mysql/encargado.repository.mysql';
import { EncargadoService } from './services/encargado.service';
import { EncargadosGradoReporte } from './services/reportes/reportesAdministrativos/reportesEncargados/encargadosGrado/encargadosGrado.reporte';
import { MateriaRepositoryMySQL } from './services/repositories/implements/mysql/materia.repository.mysql';
import { MateriaService } from './services/materia.service';
import { MateriasDisponiblesReporte } from './services/reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/materiasDisponibles.reporte';
import { LibroRepositoryMySQL } from './services/repositories/implements/mysql/libro.repository.mysql';
import { LibroService } from './services/libro.service';
import { InventarioLibrosReporte } from './services/reportes/reportesAdministrativos/reportesLibros/inventarioLibros/inventarioLibros.reporte';
import { SuspensionRepositoryMySQL } from './services/repositories/implements/mysql/suspension.repository.mysql';
import { SuspensionService } from './services/suspension.service';
import { SuspensionesPeriodoReporte } from './services/reportes/reportesAcademicos/reportesSuspensiones/suspensionesPeriodo/suspensionesPeriodo.reporte';
import { TipoDocumentoRepositoryMySQL } from './services/repositories/implements/mysql/tipoDocumento.repository.mysql';
import { TipoDocumentoService } from './services/tipoDocumento.service';
import { RecepcionDocumentoRepositoryMySQL } from './services/repositories/implements/mysql/recepcionDocumento.repository.mysql';
import { RecepcionDocumentoService } from './services/recepcionDocumento.service';
import { DocumentacionAlumnosReporte } from './services/reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/documentacionAlumnos.reporte';
import { EntregaDocumentoRepositoryMySQL } from './services/repositories/implements/mysql/entregaDocumento.repository.mysql';
import { EntregaDocumentoService } from './services/entregaDocumento.service';
import { EntregaAlumnosReporte } from './services/reportes/reportesAcademicos/reportesEntregaDocumentos/entregaAlumnos/entregaAlumnos.reporte';
import { RecepcionRepositoryMySQL } from './services/repositories/implements/mysql/recepcion.repository.mysql';
import { RecepcionService } from './services/recepcion.service';
import { TurnosRecepcionReporte } from './services/reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/turnosRecepcion.reporte';
import { ActividadRepositoryMySQL } from './services/repositories/implements/mysql/actividad.repository.mysql';
import { ActividadService } from './services/actividad.service';
import { ActividadesProgramadasReporte } from './services/reportes/reportesAcademicos/reportesActividades/actividadesProgramadas/actividadesProgramadas.reporte';
import { NivelEducativoRepositoryMySQL } from './services/repositories/implements/mysql/nivelEducativo.repository.mysql';
import { NivelEducativoService } from './services/nivelEducativo.service';
import { GradoRepositoryMySQL } from './services/repositories/implements/mysql/grado.repository.mysql';
import { GradoService } from './services/grado.service';
import { SeccionRepositoryMySQL } from './services/repositories/implements/mysql/seccion.repository.mysql';
import { SeccionService } from './services/seccion.service';
import { GradoSeccionRepositoryMySQL } from './services/repositories/implements/mysql/gradoSeccion.repository.mysql';
import { GradoSeccionService } from './services/gradoSeccion.service';
import { AsignacionDocenteRepositoryMySQL } from './services/repositories/implements/mysql/asignacionDocente.repository.mysql';
import { AsignacionDocenteService } from './services/asignacionDocente.service';
import { HorarioRepositoryMySQL } from './services/repositories/implements/mysql/horario.repository.mysql';
import { HorarioService } from './services/horario.service';
import { HorariosReporte } from './services/reportes/reportesAcademicos/reportesHorarios/horarios/horarios.reporte';
import { PaqueteRepositoryMySQL } from './services/repositories/implements/mysql/paquete.repository.mysql';
import { PaqueteService } from './services/paquete.service';
import { CatalogoPaquetesReporte } from './services/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/catalogoPaquetes.reporte';
import { InscripcionRepositoryMySQL } from './services/repositories/implements/mysql/inscripcion.repository.mysql';
import { InscripcionService } from './services/inscripcion.service';
import { AlumnosInscritosReporte } from './services/reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/alumnosInscritos.reporte';
import { CalificacionRepositoryMySQL } from './services/repositories/implements/mysql/calificacion.repository.mysql';
import { CalificacionService } from './services/calificacion.service';
import { BoletaAlumnoReporte } from './services/reportes/reportesAcademicos/reportesCalificaciones/boletaAlumno/boletaAlumno.reporte';
import { CalificacionesGradoReporte } from './services/reportes/reportesAcademicos/reportesCalificaciones/calificacionesGrado/calificacionesGrado.reporte';
import { UniformeRepositoryMySQL } from './services/repositories/implements/mysql/uniforme.repository.mysql';
import { UniformeService } from './services/uniforme.service';
import { TallaRepositoryMySQL } from './services/repositories/implements/mysql/talla.repository.mysql';
import { TallaService } from './services/talla.service';
import { EditorialRepositoryMySQL } from './services/repositories/implements/mysql/editorial.repository.mysql';
import { EditorialService } from './services/editorial.service';
import { ExistenciaUniformeRepositoryMySQL } from './services/repositories/implements/mysql/existenciaUniforme.repository.mysql';
import { ExistenciaUniformeService } from './services/existenciaUniforme.service';
import { PagoUniformeRepositoryMySQL } from './services/repositories/implements/mysql/pagoUniforme.repository.mysql';
import { PagoUniformeService } from './services/pagoUniforme.service';
import { BitacoraRepositoryMySQL } from './services/repositories/implements/mysql/bitacora.repository.mysql';
import { BitacoraService } from './services/bitacora.service';
import { IngresoVentaUniformeReporte } from './services/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/ingresoVentaUniforme.reporte';
import { ComprobanteUniformeReporte } from './services/reportes/reportesFinancieros/reportesPagoUniforme/comprobanteUniforme/comprobanteUniforme.reporte';
import { PagoActividadRepositoryMySQL } from './services/repositories/implements/mysql/pagoActividad.repository.mysql';
import { PagoActividadService } from './services/pagoActividad.service';
import { IngresoActividadReporte } from './services/reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/ingresoActividad.reporte';
import { ComprobanteActividadReporte } from './services/reportes/reportesFinancieros/reportesPagoActividad/comprobanteActividad/comprobanteActividad.reporte';
import { PagoInscripcionRepositoryMySQL } from './services/repositories/implements/mysql/pagoInscripcion.repository.mysql';
import { PagoInscripcionService } from './services/pagoInscripcion.service';
import { IngresoInscripcionReporte } from './services/reportes/reportesFinancieros/reportesPagoInscripcion/ingresoInscripcion/ingresoInscripcion.reporte';
import { ComprobanteInscripcionReporte } from './services/reportes/reportesFinancieros/reportesPagoInscripcion/comprobanteInscripcion/comprobanteInscripcion.reporte';
import { PrecioInscripcionRepositoryMySQL } from './services/repositories/implements/mysql/precioInscripcion.repository.mysql';
import { PrecioInscripcionService } from './services/precioInscripcion.service';
import { DescuentoInscripcionRepositoryMySQL } from './services/repositories/implements/mysql/descuentoInscripcion.repository.mysql';
import { DescuentoInscripcionService } from './services/descuentoInscripcion.service';
import { PagoLibroRepositoryMySQL } from './services/repositories/implements/mysql/pagoLibro.repository.mysql';
import { PagoLibroService } from './services/pagoLibro.service';
import { IngresoVentaLibroReporte } from './services/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/ingresoVentaLibro.reporte';
import { ComprobanteLibroReporte } from './services/reportes/reportesFinancieros/reportesPagoLibro/comprobanteLibro/comprobanteLibro.reporte';
import { PagoMensualidadRepositoryMySQL } from './services/repositories/implements/mysql/pagoMensualidad.repository.mysql';
import { PagoMensualidadService } from './services/pagoMensualidad.service';
import { IngresoMensualidadReporte } from './services/reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/ingresoMensualidad.reporte';
import { ComprobanteMensualidadReporte } from './services/reportes/reportesFinancieros/reportesPagoMensualidad/comprobanteMensualidad/comprobanteMensualidad.reporte';
import { SolvenciaMensualidadAlumnoReporte } from './services/reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/solvenciaMensualidadAlumno.reporte';
import { TipoEgresoRepositoryMySQL } from './services/repositories/implements/mysql/tipoEgreso.repository.mysql';
import { TipoEgresoService } from './services/tipoEgreso.service';
import { EgresoRepositoryMySQL } from './services/repositories/implements/mysql/egreso.repository.mysql';
import { EgresoService } from './services/egreso.service';
import { EgresosReporte } from './services/reportes/reportesFinancieros/reportesEgresos/egresos/egresos.reporte';
import { BalanceFinancieroRepositoryMySQL } from './services/repositories/implements/mysql/balanceFinanciero.repository.mysql';
import { BalanceFinancieroService } from './services/balanceFinanciero.service';
import { BalanceFinancieroReporte } from './services/reportes/reportesFinancieros/balanceFinanciero/balanceFinanciero.reporte';
import { DashboardRepositoryMySQL } from './services/repositories/implements/mysql/dashboard.repository.mysql';
import { DashboardService } from './services/dashboard.service';

export default (app: express.Application) => {
  const container = createContainer({
    injectionMode: 'CLASSIC',
  });
  container.register({
    usuarioRepository: asClass(UsuarioRepositoryMySQL).scoped(),
    rolRepository: asClass(RolRepositoryMySQL).scoped(),
    permisoRepository: asClass(PermisoRepositoryMySQL).scoped(),
    empleadoRepository: asClass(EmpleadoRepositoryMySQL).scoped(),
    tipoEmpleadoRepository: asClass(TipoEmpleadoRepositoryMySQL).scoped(),
    cargoRepository: asClass(CargoRepositoryMySQL).scoped(),
    cargoCatedraticoRepository: asClass(CargoCatedraticoRepositoryMySQL).scoped(),
    catedraticoRepository: asClass(CatedraticoRepositoryMySQL).scoped(),
    planillaRepository: asClass(PlanillaRepositoryMySQL).scoped(),
    cicloEscolarRepository: asClass(CicloEscolarRepositoryMySQL).scoped(),
    adelantoRepository: asClass(AdelantoRepositoryMySQL).scoped(),
    alumnoRepository: asClass(AlumnoRepositoryMySQL).scoped(),
    encargadoRepository: asClass(EncargadoRepositoryMySQL).scoped(),
    materiaRepository: asClass(MateriaRepositoryMySQL).scoped(),
    libroRepository: asClass(LibroRepositoryMySQL).scoped(),
    suspensionRepository: asClass(SuspensionRepositoryMySQL).scoped(),
    tipoDocumentoRepository: asClass(TipoDocumentoRepositoryMySQL).scoped(),
    recepcionDocumentoRepository: asClass(RecepcionDocumentoRepositoryMySQL).scoped(),
    entregaDocumentoRepository: asClass(EntregaDocumentoRepositoryMySQL).scoped(),
    recepcionRepository: asClass(RecepcionRepositoryMySQL).scoped(),
    actividadRepository: asClass(ActividadRepositoryMySQL).scoped(),
    nivelEducativoRepository: asClass(NivelEducativoRepositoryMySQL).scoped(),
    gradoRepository: asClass(GradoRepositoryMySQL).scoped(),
    seccionRepository: asClass(SeccionRepositoryMySQL).scoped(),
    gradoSeccionRepository: asClass(GradoSeccionRepositoryMySQL).scoped(),
    asignacionDocenteRepository: asClass(AsignacionDocenteRepositoryMySQL).scoped(),
    horarioRepository: asClass(HorarioRepositoryMySQL).scoped(),
    paqueteRepository: asClass(PaqueteRepositoryMySQL).scoped(),
    inscripcionRepository: asClass(InscripcionRepositoryMySQL).scoped(),
    calificacionRepository: asClass(CalificacionRepositoryMySQL).scoped(),
    uniformeRepository: asClass(UniformeRepositoryMySQL).scoped(),
    tallaRepository: asClass(TallaRepositoryMySQL).scoped(),
    bitacoraRepository: asClass(BitacoraRepositoryMySQL).scoped(),
    editorialRepository: asClass(EditorialRepositoryMySQL).scoped(),
    existenciaUniformeRepository: asClass(ExistenciaUniformeRepositoryMySQL).scoped(),
    pagoUniformeRepository: asClass(PagoUniformeRepositoryMySQL).scoped(),
    pagoActividadRepository: asClass(PagoActividadRepositoryMySQL).scoped(),
    pagoInscripcionRepository: asClass(PagoInscripcionRepositoryMySQL).scoped(),
    precioInscripcionRepository: asClass(PrecioInscripcionRepositoryMySQL).scoped(),
    descuentoInscripcionRepository: asClass(DescuentoInscripcionRepositoryMySQL).scoped(),
    pagoLibroRepository: asClass(PagoLibroRepositoryMySQL).scoped(),
    pagoMensualidadRepository: asClass(PagoMensualidadRepositoryMySQL).scoped(),
    tipoEgresoRepository: asClass(TipoEgresoRepositoryMySQL).scoped(),
    egresoRepository: asClass(EgresoRepositoryMySQL).scoped(),
    balanceFinancieroRepository: asClass(BalanceFinancieroRepositoryMySQL).scoped(),
    dashboardRepository: asClass(DashboardRepositoryMySQL).scoped(),

    usuarioService: asClass(UsuarioService).scoped(),
    autenticacionService: asClass(AutenticacionService).scoped(),
    rolService: asClass(RolService).scoped(),
    permisoService: asClass(PermisoService).scoped(),
    empleadoService: asClass(EmpleadoService).scoped(),
    personalReporte: asClass(PersonalReporte).scoped(),
    tipoEmpleadoService: asClass(TipoEmpleadoService).scoped(),
    cargoService: asClass(CargoService).scoped(),
    cargoCatedraticoService: asClass(CargoCatedraticoService).scoped(),
    catedraticoService: asClass(CatedraticoService).scoped(),
    planillaService: asClass(PlanillaService).scoped(),
    salariosReporte: asClass(SalariosReporte).scoped(),
    cicloEscolarService: asClass(CicloEscolarService).scoped(),
    adelantoService: asClass(AdelantoService).scoped(),
    adelantosReporte: asClass(AdelantosReporte).scoped(),
    alumnoService: asClass(AlumnoService).scoped(),
    encargadoService: asClass(EncargadoService).scoped(),
    encargadosGradoReporte: asClass(EncargadosGradoReporte).scoped(),
    materiaService: asClass(MateriaService).scoped(),
    materiasDisponiblesReporte: asClass(MateriasDisponiblesReporte).scoped(),
    libroService: asClass(LibroService).scoped(),
    inventarioLibrosReporte: asClass(InventarioLibrosReporte).scoped(),
    suspensionService: asClass(SuspensionService).scoped(),
    suspensionesPeriodoReporte: asClass(SuspensionesPeriodoReporte).scoped(),
    tipoDocumentoService: asClass(TipoDocumentoService).scoped(),
    recepcionDocumentoService: asClass(RecepcionDocumentoService).scoped(),
    documentacionAlumnosReporte: asClass(DocumentacionAlumnosReporte).scoped(),
    entregaDocumentoService: asClass(EntregaDocumentoService).scoped(),
    entregaAlumnosReporte: asClass(EntregaAlumnosReporte).scoped(),
    recepcionService: asClass(RecepcionService).scoped(),
    turnosRecepcionReporte: asClass(TurnosRecepcionReporte).scoped(),
    actividadService: asClass(ActividadService).scoped(),
    actividadesProgramadasReporte: asClass(ActividadesProgramadasReporte).scoped(),
    nivelEducativoService: asClass(NivelEducativoService).scoped(),
    gradoService: asClass(GradoService).scoped(),
    seccionService: asClass(SeccionService).scoped(),
    gradoSeccionService: asClass(GradoSeccionService).scoped(),
    asignacionDocenteService: asClass(AsignacionDocenteService).scoped(),
    horarioService: asClass(HorarioService).scoped(),
    horariosReporte: asClass(HorariosReporte).scoped(),
    paqueteService: asClass(PaqueteService).scoped(),
    catalogoPaquetesReporte: asClass(CatalogoPaquetesReporte).scoped(),
    inscripcionService: asClass(InscripcionService).scoped(),
    alumnosInscritosReporte: asClass(AlumnosInscritosReporte).scoped(),
    calificacionService: asClass(CalificacionService).scoped(),
    boletaAlumnoReporte: asClass(BoletaAlumnoReporte).scoped(),
    calificacionesGradoReporte: asClass(CalificacionesGradoReporte).scoped(),
    uniformeService: asClass(UniformeService).scoped(),
    tallaService: asClass(TallaService).scoped(),
    bitacoraService: asClass(BitacoraService).scoped(),
    editorialService: asClass(EditorialService).scoped(),
    existenciaUniformeService: asClass(ExistenciaUniformeService).scoped(),
    pagoUniformeService: asClass(PagoUniformeService).scoped(),
    ingresoVentaUniformeReporte: asClass(IngresoVentaUniformeReporte).scoped(),
    comprobanteUniformeReporte: asClass(ComprobanteUniformeReporte).scoped(),
    pagoActividadService: asClass(PagoActividadService).scoped(),
    ingresoActividadReporte: asClass(IngresoActividadReporte).scoped(),
    comprobanteActividadReporte: asClass(ComprobanteActividadReporte).scoped(),
    pagoInscripcionService: asClass(PagoInscripcionService).scoped(),
    ingresoInscripcionReporte: asClass(IngresoInscripcionReporte).scoped(),
    comprobanteInscripcionReporte: asClass(ComprobanteInscripcionReporte).scoped(),
    precioInscripcionService: asClass(PrecioInscripcionService).scoped(),
    descuentoInscripcionService: asClass(DescuentoInscripcionService).scoped(),
    pagoLibroService: asClass(PagoLibroService).scoped(),
    ingresoVentaLibroReporte: asClass(IngresoVentaLibroReporte).scoped(),
    comprobanteLibroReporte: asClass(ComprobanteLibroReporte).scoped(),
    pagoMensualidadService: asClass(PagoMensualidadService).scoped(),
    ingresoMensualidadReporte: asClass(IngresoMensualidadReporte).scoped(),
    comprobanteMensualidadReporte: asClass(ComprobanteMensualidadReporte).scoped(),
    solvenciaMensualidadAlumnoReporte: asClass(SolvenciaMensualidadAlumnoReporte).scoped(),
    tipoEgresoService: asClass(TipoEgresoService).scoped(),
    egresoService: asClass(EgresoService).scoped(),
    egresosReporte: asClass(EgresosReporte).scoped(),
    balanceFinancieroService: asClass(BalanceFinancieroService).scoped(),
    balanceFinancieroReporte: asClass(BalanceFinancieroReporte).scoped(),
    dashboardService: asClass(DashboardService).scoped(),
  });

  app.use(scopePerRequest(container));
};
