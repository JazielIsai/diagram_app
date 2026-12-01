import Swal from 'sweetalert2';
import { DONATION_LINKS } from '../config';
import { errorDialog } from '../helpers/dialogs';
import { track } from '../helpers/analytics';

const linkProps = { target: '_blank', rel: 'noopener noreferrer' };

/** Lista de botones de donación (PayPal, Mercado Pago…) según lo configurado en .env. */
export const DonateOptions = () => (
    <div className="donate-options">
        {DONATION_LINKS.map((l) => (
            <a
                key={l.id}
                href={l.url}
                className={`btn btn--lg btn--block btn--${l.id}`}
                onClick={() => track('donate_click', l.id)}
                {...linkProps}
            >
                {l.label}
            </a>
        ))}
    </div>
);

const pendingDialog = () =>
    errorDialog(
        'Enlaces de donación pendientes',
        'Agrega REACT_APP_PAYPAL_URL y/o REACT_APP_MERCADOPAGO_URL en el archivo .env y reinicia la app.',
    );

// Construye el contenido del diálogo con nodos del DOM (sin HTML en texto).
const buildChooser = () => {
    const root = document.createElement('div');
    root.className = 'donate-chooser';
    const intro = document.createElement('p');
    intro.textContent = 'Elige cómo quieres donar. Cualquier monto ayuda a mantener la app gratis.';
    root.append(intro);
    DONATION_LINKS.forEach((l) => {
        const a = document.createElement('a');
        a.href = l.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = `btn btn--lg btn--block btn--${l.id}`;
        a.textContent = l.label;
        a.addEventListener('click', () => {
            track('donate_click', l.id);
            Swal.close();
        });
        const hint = document.createElement('small');
        hint.textContent = l.hint;
        root.append(a, hint);
    });
    return root;
};

/**
 * Botón "Apoyar". Con un solo método de pago abre el enlace directo;
 * con varios, muestra un diálogo para elegir.
 */
export const DonateButton = ({ className = 'btn btn--donate', children = '♥ Apoyar' }) => {
    if (DONATION_LINKS.length === 1) {
        return (
            <a
                className={className}
                href={DONATION_LINKS[0].url}
                onClick={() => track('donate_click', DONATION_LINKS[0].id)}
                {...linkProps}
            >
                {children}
            </a>
        );
    }

    const onClick = () => {
        if (DONATION_LINKS.length === 0) return pendingDialog();
        Swal.fire({
            heightAuto: false,
            title: 'Apoya el proyecto ♥',
            html: buildChooser(),
            showConfirmButton: false,
            showCloseButton: true,
            customClass: { popup: 'dialog', title: 'dialog__title', htmlContainer: 'dialog__text' },
        });
    };

    return (
        <button type="button" className={className} onClick={onClick}>
            {children}
        </button>
    );
};
