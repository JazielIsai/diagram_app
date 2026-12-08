import { useState } from 'react';
import '../landing.css';
import { Link } from '../router';
import { REPO_URL } from '../config';
import { isTrackingDisabled, setTrackingDisabled } from '../helpers/analytics';
import { SiteFooter, SiteNav } from './SiteLayout';

const UPDATED = '3 de diciembre de 2026';

const TrackingToggle = () => {
    const [disabled, setDisabled] = useState(isTrackingDisabled);
    const dnt = navigator.doNotTrack === '1';

    if (dnt) {
        return (
            <p className="privacy__status privacy__status--off">
                Tu navegador tiene activado <b>«No rastrear»</b>: no registramos ninguna estadística de tus visitas.
            </p>
        );
    }

    return (
        <label className="privacy__toggle">
            <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => {
                    setTrackingDisabled(e.target.checked);
                    setDisabled(e.target.checked);
                }}
            />
            <span>
                <b>No contar mis visitas en este navegador</b>
                <small>{disabled ? 'Listo: tus visitas ya no se registran.' : 'Tus visitas se cuentan de forma anónima.'}</small>
            </span>
        </label>
    );
};

export const Privacy = () => (
    <div className="landing">
        <SiteNav />
        <main className="lcontainer privacy">
            <h1>Aviso de privacidad</h1>
            <p className="privacy__lead">
                Diagramas está hecho para usarse sin cuentas, sin cookies y sin publicidad. Aquí te explicamos, sin
                letra pequeña, qué datos existen y dónde viven.
            </p>

            <section>
                <h2>Tus diagramas</h2>
                <ul>
                    <li>Se guardan <b>solo en tu navegador</b> (almacenamiento local). <b>Nunca se envían</b> a nuestro servidor.</li>
                    <li>Si borras los datos de tu navegador o usas otro dispositivo, no los verás. Usa <b>Guardar (.json)</b> para respaldarlos.</li>
                    <li>Las imágenes PNG, los PDF y los SVG que exportas se generan en tu propio equipo.</li>
                    <li>Si usas <b>Compartir</b>, el diagrama viaja <b>dentro del enlace</b> (después del «#»). Esa parte nunca se envía a nuestro servidor: solo la ve quien recibe el enlace.</li>
                </ul>
            </section>

            <section>
                <h2>Estadísticas anónimas</h2>
                <p>Para saber cuántas personas usan la app y qué mejorar, registramos:</p>
                <ul>
                    <li>Qué página se abrió y acciones generales: usar una plantilla, descargar una imagen o un PDF, guardar o abrir un archivo, hacer clic en donar.</li>
                    <li>Un <b>identificador aleatorio</b> creado en tu navegador (no está ligado a tu nombre ni a tu cuenta).</li>
                    <li>El tipo de dispositivo (móvil, tableta o escritorio).</li>
                    <li>Solo el dominio desde donde llegaste, por ejemplo «google.com».</li>
                </ul>
                <p><b>Las estadísticas no registran</b> tu dirección IP, nombre, correo, ubicación ni el contenido de tus diagramas. Estos datos solo los ve el administrador del sitio y no se venden ni se comparten.</p>
                <TrackingToggle />
                <p className="privacy__muted">También respetamos la opción «No rastrear» (Do Not Track) de tu navegador.</p>
            </section>

            <section>
                <h2>Solicitudes de diagramas</h2>
                <p>Si envías el formulario, recibimos por correo tu nombre, dirección de correo y la descripción que escribiste para responderte y preparar una propuesta. No incluyas información médica personal ni datos confidenciales. El mensaje pasa por el servicio de correo del alojamiento y llega a nuestro buzón; no lo añadimos a las estadísticas de visitas.</p>
            </section>

            <section>
                <h2>Donaciones</h2>
                <p>
                    Las donaciones se procesan directamente en <b>PayPal</b> o <b>Mercado Pago</b>. Nosotros no recibimos
                    ni guardamos datos de tu tarjeta o cuenta; aplica el aviso de privacidad de la plataforma que elijas.
                </p>
            </section>

            <section>
                <h2>Servidor</h2>
                <p>
                    Como cualquier sitio web, el proveedor de hosting puede registrar datos técnicos de las conexiones
                    (como la IP y el navegador) en sus registros de seguridad. Nosotros no usamos esos registros para
                    las estadísticas.
                </p>
            </section>

            {REPO_URL && (
                <section>
                    <h2>Contacto</h2>
                    <p>
                        ¿Dudas o sugerencias? Escríbenos abriendo un reporte en{' '}
                        <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">GitHub</a>.
                    </p>
                </section>
            )}

            <p className="privacy__muted">Última actualización: {UPDATED}.</p>
            <p><Link to="/editor" className="btn btn--primary btn--lg">Volver a diagramar</Link></p>
        </main>
        <SiteFooter />
    </div>
);
