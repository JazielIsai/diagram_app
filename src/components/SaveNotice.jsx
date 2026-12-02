import { useState } from 'react';
import Swal from 'sweetalert2';
import { Link } from '../router';

const HINT_KEY = 'diagram-app:save-hint-dismissed';

const readDismissed = () => {
    try {
        return localStorage.getItem(HINT_KEY) === '1';
    } catch {
        return false;
    }
};

/** Explicación de cómo se guarda el trabajo (se abre desde el indicador y desde el aviso). */
export const explainSaving = (onSaveFile) => {
    const root = document.createElement('div');
    root.className = 'save-explain';
    root.innerHTML = `
        <div class="save-explain__grid">
            <div class="save-explain__card">
                <strong>✓ Automático</strong>
                <span>Cada cambio se guarda solo <b>en este navegador</b>. Si cierras la pestaña y vuelves, aquí sigue.</span>
                <small>Se pierde si borras el historial o los datos del navegador, si usas modo incógnito o si cambias de computadora o celular.</small>
            </div>
            <div class="save-explain__card save-explain__card--file">
                <strong>💾 Archivo .json</strong>
                <span>Con <b>Guardar archivo</b> descargas tu diagrama a tu equipo. Es tuyo para siempre y puedes llevarlo a otra computadora.</span>
                <small>Para seguir trabajando: entra al editor, presiona <b>Abrir archivo</b> y elige ese .json.</small>
            </div>
        </div>
        <p class="save-explain__tip">Consejo: guarda el archivo al terminar cada sesión de trabajo. Para entregar o imprimir, usa <b>PNG</b> o <b>PDF</b> (esos no se pueden volver a editar).</p>`;

    return Swal.fire({
        heightAuto: false,
        title: '¿Cómo se guarda mi diagrama?',
        html: root,
        showCancelButton: Boolean(onSaveFile),
        confirmButtonText: onSaveFile ? '💾 Guardar archivo ahora' : 'Entendido',
        cancelButtonText: 'Entendido',
        reverseButtons: true,
        buttonsStyling: false,
        customClass: {
            popup: 'dialog dialog--wide',
            title: 'dialog__title',
            htmlContainer: 'dialog__text',
            actions: 'dialog__actions',
            confirmButton: 'btn btn--primary',
            cancelButton: 'btn',
        },
    }).then((r) => {
        if (r.isConfirmed && onSaveFile) onSaveFile();
    });
};

/**
 * Indicador permanente + aviso la primera vez que el diagrama tiene contenido.
 * - `unsaved`: hay cambios que todavía no están en un archivo .json.
 */
export const SaveNotice = ({ nodeCount, unsaved, onSaveFile }) => {
    const [dismissed, setDismissed] = useState(readDismissed);

    if (nodeCount === 0) return null;

    const dismiss = () => {
        try {
            localStorage.setItem(HINT_KEY, '1');
        } catch {
            // sin almacenamiento: el aviso volverá a salir la próxima vez
        }
        setDismissed(true);
    };

    const showBanner = !dismissed && unsaved && nodeCount >= 3;

    return (
        <div className="save-notice">
            {showBanner ? (
                <div className="save-banner" role="status">
                    <span className="save-banner__icon" aria-hidden>💾</span>
                    <p>
                        <b>Tu diagrama solo se guarda en este navegador.</b> Para no perderlo o seguir en otra
                        computadora, guárdalo como archivo y después ábrelo con <b>Abrir archivo</b>.
                    </p>
                    <div className="save-banner__actions">
                        <button className="btn btn--primary" onClick={onSaveFile}>Guardar archivo</button>
                        <button className="btn" onClick={() => explainSaving(onSaveFile)}>¿Cómo funciona?</button>
                        <button className="btn save-banner__close" onClick={dismiss} aria-label="Entendido, no volver a mostrar" title="Entendido, no volver a mostrar">✕</button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    className={`save-chip ${unsaved ? 'save-chip--unsaved' : ''}`}
                    onClick={() => explainSaving(unsaved ? onSaveFile : null)}
                    title="¿Cómo se guarda mi diagrama?"
                >
                    {unsaved ? (
                        <>
                            <span className="save-chip__dot" aria-hidden /> Guardado solo en este navegador
                        </>
                    ) : (
                        <>✓ Guardado también en archivo</>
                    )}
                    <span className="save-chip__info" aria-hidden>?</span>
                </button>
            )}
        </div>
    );
};

export const GuideLink = ({ className = 'btn', children = <>?<span className="btn__text btn__text--compact"> Guía</span></> }) => (
    <Link to="/guia" className={className} target="_blank" rel="noopener" title="Guía paso a paso (se abre en otra pestaña)">
        {children}
    </Link>
);
