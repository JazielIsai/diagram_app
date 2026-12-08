# Publicar en diagrama.isai-dev.com

Son 4 pasos: crear los enlaces de donación, ponerlos en `.env`, generar el paquete y subirlo a Hostinger.

---

## 1. Crear los enlaces de donación

### PayPal (PayPal.me)

1. Entra a <https://www.paypal.com/paypalme> con tu cuenta de PayPal.
2. Pulsa **Crear tu enlace** (o **Get started**) y elige un nombre, por ejemplo `isaidev`.
3. Tu enlace quedará así: `https://paypal.me/isaidev`.

> Quien done podrá escribir el monto que quiera. Si quieres sugerir una cantidad, puedes usar
> `https://paypal.me/isaidev/50` (50 en tu moneda), pero es mejor dejarlo libre.

### Mercado Pago (Link de pago)

1. Abre la app o la web de Mercado Pago → **Cobrar** → **Link de pago**.
2. Ponle un título como *"Apoya Diagramas ♥"*.
3. Si te deja **que el cliente elija el monto**, actívalo. Si te pide un monto fijo,
   pon una cantidad pequeña (por ejemplo $50 MXN).
4. Copia el enlace que te da, algo como `https://mpago.la/xxxxxx` o `https://link.mercadopago.com.mx/...`.

> Las opciones exactas cambian según el país y la versión de la app. Lo único que necesitamos
> es **un enlace que se pueda abrir en el navegador**.

---

## 2. Poner los enlaces en `.env`

Abre el archivo `.env` en la raíz del proyecto y pega tus enlaces:

```bash
REACT_APP_PAYPAL_URL=https://paypal.me/isaidev
REACT_APP_MERCADOPAGO_URL=https://mpago.la/xxxxxx
```

- Si pones los dos, el botón **♥ Apoyar** deja elegir entre PayPal y Mercado Pago.
- Si pones solo uno, el botón abre ese directamente.
- Estos valores se incluyen al compilar: **si los cambias, vuelve a hacer el paso 3** (y reinicia `npm run dev` si lo tienes abierto).

---

## 3. Generar el paquete

```bash
npm run hostinger
```

Esto compila la app y crea **`diagrama-hostinger.zip`** en la raíz del proyecto.
Ya incluye el archivo `.htaccess`, necesario para que `/editor` funcione en Hostinger.

---

## 4. Subirlo a Hostinger

### Primera vez: crear el subdominio

1. Entra a **hPanel** → **Sitios web** → elige `isai-dev.com` → **Dominios** → **Subdominios**.
2. Crea el subdominio `diagrama`. Hostinger creará una carpeta para él, normalmente
   `public_html/diagrama` (anota la ruta que te muestre).

### Subir los archivos

1. En hPanel abre **Administrador de archivos** y entra a la carpeta del subdominio.
2. Si hay archivos de prueba (como `default.php` o `index.html` de Hostinger), bórralos.
3. Sube `diagrama-hostinger.zip`, haz clic derecho → **Extraer** y extráelo **en esa misma carpeta**
   (no en una subcarpeta). Debe quedar así:

   ```
   public_html/diagrama/
   ├── .htaccess
   ├── api/          ← estadísticas (PHP)
   ├── index.html
   ├── robots.txt
   ├── sitemap.xml
   └── assets/
   ```

4. Borra el `.zip` del servidor.

> `.htaccess` empieza con punto y a veces está oculto. Si no lo ves, activa
> **Mostrar archivos ocultos** en la configuración del administrador de archivos.

### Activar HTTPS (candado)

1. hPanel → **Seguridad** → **SSL** → instala el certificado gratuito para `diagrama.isai-dev.com`.
2. Cuando esté activo, activa **Forzar HTTPS** para ese dominio.

El SSL puede tardar unos minutos (a veces hasta unas horas) en activarse para un subdominio nuevo.

---

## Comprobar que todo funciona

- <https://diagrama.isai-dev.com> → página de inicio.
- <https://diagrama.isai-dev.com/editor> → el editor. **Recarga la página aquí**: si sale un 404,
  falta el `.htaccess` o quedó en otra carpeta.
- Botón **♥ Apoyar** → debe abrir PayPal / Mercado Pago.
- Formulario **A medida** → envía una solicitud de prueba y confirma que llegue a `code.isai.dev@gmail.com` (revisa también Spam).

### Correo del formulario

El formulario usa `api/contact.php` y la función `mail()` de PHP para enviar las solicitudes a `code.isai.dev@gmail.com`.
En `public/api/config.php` configura `contact_from` con una dirección de tu dominio habilitada en Hostinger, por ejemplo una cuenta `no-reply@isai-dev.com`. No uses la dirección del visitante como remitente: aparece en `Reply-To` para que puedas contestarle.

Hostinger limita `mail()` y su entrega puede fallar o terminar en Spam. Si el servidor rechaza el envío, el formulario muestra un error. Antes de publicar el servicio, comprueba una solicitud real desde el sitio; si no llega, configura SMTP con una cuenta del dominio. En desarrollo con Vite no hay PHP, por lo que el envío se prueba en Hostinger.

Los paquetes de Educación y Negocios aparecen como **en preparación** hasta que tengas los archivos finales y enlaces de venta. El botón **Consultar paquete** envía una solicitud, no cobra al visitante.

## Estadísticas de visitas

Abre **<https://diagrama.isai-dev.com/api/stats.php>** y entra con la contraseña de
`public/api/config.php`. Verás visitantes, páginas vistas, quién usó el editor, imágenes descargadas,
plantillas más usadas, de dónde llegan, dispositivos y clics en donar (7, 30 o 90 días).

- Para **cambiar la contraseña**, edita `public/api/config.php` (local) y vuelve a generar el `.zip`,
  o edita `api/config.php` directamente en el administrador de archivos de Hostinger.
- `config.php` no se sube a git (está en `.gitignore`), pero **sí va dentro del .zip**.
- Los datos se guardan en `api/data/analytics.sqlite`, que nadie puede descargar desde el navegador.
- En desarrollo (`npm run dev`) no se registra nada; solo cuenta en el sitio publicado.
- Requiere PHP 8 con SQLite (viene activado por defecto en Hostinger).

## Actualizar la app más adelante

1. `npm run hostinger`
2. En el administrador de archivos, borra la carpeta `assets/` vieja (y `static/`, si existe de una versión anterior) y sube y extrae el nuevo `.zip`
   (reemplaza los archivos).
3. ⚠️ **Nunca borres la carpeta `api/data/`**: ahí están tus estadísticas y sus respaldos mensuales.

Los diagramas de tus usuarios **no se pierden** al actualizar: están guardados en su navegador.

## Mantenimiento

### Cada mes (5 minutos): respaldo de estadísticas

- El servidor guarda **solo** una copia de las estadísticas cada mes (`api/data/backups`, se conservan las
  últimas 12). Aun así, conviene tener una copia **fuera** del servidor.
- Entra al panel (`/api/stats.php`): si pasaron más de 30 días sin descargar un respaldo, verás un aviso.
- Presiona **Descargar respaldo** y guarda el archivo `.sqlite` en tu computadora o en Drive.
- Al final del panel, en **Respaldos**, puedes bajar cualquiera de las copias mensuales.

### Cada 2 o 3 meses (20 minutos): actualizar dependencias

```bash
git switch -c actualizar-dependencias
npm outdated                # qué hay nuevo
npm update                  # solo versiones compatibles (sin cambios grandes)
npm audit --omit=dev        # debe terminar en "found 0 vulnerabilities"
npm test                    # todas las pruebas deben pasar
npm run dev                 # prueba a mano: crear un diagrama, Descargar PNG/PDF/SVG, Compartir
npm run hostinger           # paquete nuevo para subir
```

Si todo funciona, sube la rama, fusiónala con un pull request y publica el `.zip`.

Notas:

- `html-to-image` está **fijado en 1.11.11 a propósito**: es la versión que recomienda React Flow para exportar
  imágenes. No la actualices a menos que la documentación de React Flow lo indique.
- Las actualizaciones **mayores** (por ejemplo React 19, Vite 8, `@xyflow/react` 13) pueden cambiar cómo funcionan
  las cosas: hazlas una por una, en su propia rama, y prueba bien antes de publicar.
- Si `npm audit` muestra un problema que `npm update` no corrige, revisa si lo resuelve una versión mayor de esa
  librería y pruébala igual que arriba.
