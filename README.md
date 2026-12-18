# ORBI IT

Plataforma modular de gestión integral de tecnología.

## ETAPA 1 — implementada

- Proyecto React + Vite.
- Identidad visual dark mode.
- Navegación lateral responsive.
- Header principal.
- Dashboard conectado a `localStorage`.
- Tarjetas de resumen de tickets, activos, servicios y usuarios.
- Gráfico de tickets por categoría.
- Indicador de disponibilidad demostrativa.
- Tabla de tickets recientes.
- Actividad reciente.
- Placeholders navegables para los módulos posteriores.
- Adaptador de almacenamiento preparado para una futura integración con Supabase.

## ETAPA 2 — implementada

- IT Desk completo con alta, edición y eliminación confirmada.
- Estados, prioridades y categorías operativas.
- Asignación de técnicos y usuarios solicitantes.
- Asociación de tickets con activos del inventario.
- Búsqueda y filtros por estado, prioridad, categoría y técnico.
- Identificador único y fecha de creación.
- Fecha y tiempo de resolución.
- Comentarios e historial de intervenciones.
- Persistencia en `localStorage`.
- Métricas del módulo sincronizadas con el Dashboard.

## ETAPA 3 — implementada

- Inventario tecnológico con alta, edición y eliminación confirmada.
- Código patrimonial, serie, marca, modelo y especificaciones técnicas.
- Responsable, departamento, ubicación y fechas.
- Estados disponible, asignado, reparación, mantenimiento y baja.
- Búsqueda y filtros por tipo y estado.
- Ficha individual de cada activo.
- Historial de reparaciones con responsable y costo.
- Visualización de tickets asociados al activo.

## ETAPA 4 — implementada

- Monitoreo demostrativo de servidores, servicios, aplicaciones y red.
- Estados operativo, advertencia, caído y sin verificar.
- Comprobaciones manuales y historial de verificaciones.
- Registro de interrupciones.
- Centro de alertas.
- Última comprobación y tiempo de actividad demostrativo.
- Generación de tickets desde incidencias.
- Integración con IT Desk mediante `localStorage`.

## ETAPA 5 — implementada

- Administración de usuarios y técnicos.
- Roles Administrador, Supervisor, Técnico y Usuario solicitante.
- Permisos básicos de navegación según el rol activo.
- Ficha de usuarios con equipos y tickets asociados.
- Mantenimiento preventivo y registro de reparaciones.
- Asignación de responsables, fechas, prioridades y costos.
- Próximas tareas ordenadas por fecha.
- Cambio de estado y actualización del historial del activo al completar.

## ETAPA 6 — implementada

- Informes de tickets por categoría, técnico y período.
- Tiempo promedio de resolución.
- Indicadores de activos activos y en reparación.
- Servicios con interrupciones.
- Costo total y volumen de mantenimientos.
- Filtros por fecha.
- Exportación CSV de tickets, activos, mantenimiento y monitoreo.

## ETAPA 7 — preparada

- Adaptador de proveedor que detecta variables públicas de Supabase.
- Esquema inicial PostgreSQL para perfiles, activos, tickets, servicios y mantenimiento.
- Migración SQL con claves foráneas y estructura para RLS.
- Archivo `.env.example` sin credenciales privadas.
- Configuración de sistema para consultar el proveedor activo.
- Copia de seguridad y restauración JSON del `localStorage`.
- Persistencia local activa hasta configurar Supabase.

Estado: preparación técnica. Para conectar Supabase se deben crear el proyecto, ejecutar la migración y configurar las variables públicas.

## ETAPA 8 — revisión final

- Navegación validada en los ocho módulos.
- Construcción de producción verificada.
- Diseño responsive preparado para escritorio, tablet y celular.
- Datos locales limpiados después de las pruebas.
- Respaldos JSON probados.
- Exportaciones CSV probadas.
- Integraciones existentes confirmadas entre tickets, activos, monitoreo y mantenimiento.
- Variables privadas excluidas mediante `.gitignore`.
- SQL inicial preparado para PostgreSQL/Supabase.
- El modo local sigue activo hasta completar la configuración externa.

## Publicación en GitHub Pages

Cada push a `main` ejecuta el workflow de GitHub Actions, compila la aplicación y publica el resultado junto con las demos independientes.

- Aplicación integrada: <https://corderofb03-lang.github.io/OrbiIT/>
- IT Desk: <https://corderofb03-lang.github.io/OrbiIT/01_IT_Desk/>
- Inventario IT: <https://corderofb03-lang.github.io/OrbiIT/02_Inventario_IT/>
- Monitor IT: <https://corderofb03-lang.github.io/OrbiIT/03_Monitoreo_IT/>
- Gestión IT Integrada: <https://corderofb03-lang.github.io/OrbiIT/05_Gestion_IT_Integrado/>

Para conectar Supabase, copiar `.env.example` a `.env.local`, completar las variables públicas y ejecutar `supabase/migrations/001_initial.sql`. Las variables deben configurarse también en el entorno de compilación de GitHub Actions.

## Ejecutar

Desde esta carpeta:

```powershell
npm.cmd run dev -- --host 127.0.0.1
```

Abrir `http://127.0.0.1:5173/`.

## Compilar

```powershell
npm.cmd run build
```

La salida de producción se genera en `dist/`.

## Datos locales

La aplicación conserva compatibilidad con las claves existentes del sistema anterior:

- `itdesk_tickets`
- `assets`
- `it_monitor_services`

También utiliza:

- `orbi_people`
- `orbi_maintenance`
- `orbi_activity`

Los datos demostrativos no representan información real.
