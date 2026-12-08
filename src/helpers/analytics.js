// Estadísticas anónimas propias (ver public/api/track.php).
// No usa cookies ni guarda datos personales: solo un ID aleatorio por navegador.

const ENDPOINT =
    import.meta.env.REACT_APP_ANALYTICS_URL ?? (import.meta.env.PROD ? '/api/track.php' : '');

const VISITOR_KEY = 'diagram-app:visitor';
const OPT_OUT_KEY = 'diagram-app:no-track';
let fallbackId = null;
let referrerSent = false;

/** ¿El usuario pidió no contar sus visitas en este navegador? */
export const isTrackingDisabled = () => {
    try {
        return localStorage.getItem(OPT_OUT_KEY) === '1';
    } catch {
        return false;
    }
};

export const setTrackingDisabled = (disabled) => {
    try {
        if (disabled) localStorage.setItem(OPT_OUT_KEY, '1');
        else localStorage.removeItem(OPT_OUT_KEY);
    } catch {
        // sin almacenamiento disponible: no hay nada que recordar
    }
};

const randomId = () =>
    window.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const visitorId = () => {
    try {
        let id = localStorage.getItem(VISITOR_KEY);
        if (!id) {
            id = randomId();
            localStorage.setItem(VISITOR_KEY, id);
        }
        return id;
    } catch {
        fallbackId ??= randomId();
        return fallbackId;
    }
};

/**
 * Registra un evento. Nunca lanza errores ni bloquea la interfaz.
 * @param {'page_view'|'template'|'new_diagram'|'export_png'|'export_pdf'|'export_svg'|'share_link'|'share_open'|'export_json'|'import_json'|'donate_click'|'text_diagram'|'auto_layout'} event
 * @param {string} [detail] p. ej. el nombre de la plantilla o el método de donación
 */
export const track = (event, detail) => {
    if (!ENDPOINT || navigator.doNotTrack === '1' || isTrackingDisabled()) return;

    const payload = { event, detail, path: window.location.pathname, visitor: visitorId() };
    // El sitio de origen (Google, Facebook…) solo tiene sentido en la primera página que se abre.
    if (event === 'page_view' && !referrerSent) {
        payload.referrer = document.referrer || undefined;
        referrerSent = true;
    }
    const body = JSON.stringify(payload);

    try {
        if (navigator.sendBeacon?.(ENDPOINT, body)) return;
    } catch {
        // sigue con fetch
    }
    fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {});
};
