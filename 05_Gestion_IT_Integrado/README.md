# Gestión IT Integrada

Panel central para administrar tickets de IT Desk, activos de Inventario IT y servicios de Monitor IT.

## Funcionalidades
- Crear, buscar, actualizar estados y eliminar tickets
- Registrar, buscar, actualizar estados y eliminar activos
- Agregar servicios, actualizar su estado y eliminarlos
- Resumen en vivo de tickets, activos y servicios
- Sincronización entre Gestión y las páginas individuales, incluso en otras pestañas del mismo navegador
- Conserva los registros antiguos de tareas y activos de Gestión convirtiéndolos al formato compartido en la primera apertura

## Cómo abrir
1. Iniciá Apache desde XAMPP.
2. Abrí `http://localhost/proyecto/Sistema_IT/05_Gestion_IT_Integrado/` en el navegador.
3. Usa el mismo origen y almacenamiento local de las otras aplicaciones del portfolio.

## Tecnologías
HTML, CSS y JavaScript puro. Las aplicaciones comparten datos con `localStorage` mediante `portfolio-data.js`. Deben abrirse desde el mismo origen `localhost`; al abrir los HTML directamente como archivos locales, el navegador separa su almacenamiento.

## Estado y alcance
Prototipo educativo para portfolio. No representa un sistema productivo ni utiliza datos de una empresa real. Antes de publicar, agregá capturas propias, pruebas y una descripción de lo que aprendiste.
