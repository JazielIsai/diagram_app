# Diagramas

Aplicación web para crear **diagramas de flujo, mapas conceptuales y workflows** directamente en el navegador.

## Funciones

- **Escribir como lista**: una idea por línea (con sangría) o un flujo con flechas (`A -> B : Sí`) y el diagrama se arma solo, con vista previa.
- **Ordenar automáticamente** de arriba hacia abajo o de izquierda a derecha.
- **Nodos conectados en un toque**: botones ＋ alrededor del nodo seleccionado, `Tab` (hijo), `Enter` (hermano) y `F2` (editar).
- 5 formas: Proceso, Decisión, Inicio/Fin, Concepto y Nota, con 8 colores.
- Crear nodos con doble clic en el lienzo, con los botones o arrastrándolos desde la barra.
- Editar el texto con doble clic; redimensionar los nodos seleccionados.
- Conectar arrastrando desde los puntos del borde; texto, tipo de línea, flecha, punteado y animación en cada conexión.
- Deshacer / rehacer, duplicar y borrar (con atajos de teclado).
- Galería con 23 plantillas editables organizadas por nicho: Educación, Proyectos, Negocios, Tecnología, Medicina, Arquitectura, Dibujo, Historia, Liderazgo, Cronogramas y Procesos y tareas.
- Vista previa de cada plantilla, fichas de colecciones para Educación y Negocios y formulario de solicitudes a medida por correo (requiere PHP en el servidor).
- Autoguardado en el navegador y guardar/abrir `.json`, con aviso cuando hay cambios sin guardar en archivo.
- **Descargar** en PNG, PDF (tamaño carta) o **SVG vectorial** editable en Figma, Illustrator, Inkscape o Canva.
- **Compartir por enlace**: el diagrama viaja comprimido dentro del enlace (después del `#`), sin guardarse en el servidor.
- **Copiar y pegar** nodos (también entre pestañas); pegar una lista de texto crea nodos.
- **Modo oscuro** en el editor (las descargas siempre salen con fondo blanco).

## Atajos

| Acción | Atajo |
| --- | --- |
| Deshacer / Rehacer | `Ctrl+Z` / `Ctrl+Shift+Z` (o `Ctrl+Y`) |
| Duplicar selección | `Ctrl+D` |
| Copiar / cortar / pegar | `Ctrl+C` / `Ctrl+X` / `Ctrl+V` |
| Nodo hijo / hermano conectado | `Tab` / `Enter` |
| Editar texto del nodo | `F2` o doble clic |
| Borrar | `Supr` / `Retroceso` |
| Selección múltiple | `Shift` + arrastrar |

## Páginas

- `/` — página de inicio (presentación, plantillas y sección para apoyar el proyecto).
- `/editor` — el editor. `/editor?plantilla=mindMap` abre directamente una plantilla.
- `/privacidad` — aviso de privacidad (con opción para no contar tus visitas).
- `/api/stats.php` — panel privado de estadísticas (con contraseña).

## Donaciones y publicación

Los botones de donación usan PayPal y Mercado Pago (`REACT_APP_PAYPAL_URL` y `REACT_APP_MERCADOPAGO_URL` en `.env`).
La guía completa para crear los enlaces y publicar en Hostinger está en **[DESPLIEGUE.md](DESPLIEGUE.md)**.

```bash
npm run hostinger   # genera diagrama-hostinger.zip listo para subir
```

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pruebas automáticas (Vitest)
npm run build      # compila en build/
npm run hostinger  # compila y genera diagrama-hostinger.zip
```

Hecho con React, [Vite](https://vite.dev) y [React Flow](https://reactflow.dev) (`@xyflow/react`).
Las estadísticas usan PHP 8 + SQLite (`public/api`).
