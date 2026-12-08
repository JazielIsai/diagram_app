import Swal from 'sweetalert2';
import { MAX_COMFORTABLE_LENGTH } from '../helpers/share';

const copy = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
};

/** Ventana para compartir el enlace del diagrama: copiar, o usar el menú de compartir del celular. */
export const showShareDialog = (url) => {
    const root = document.createElement('div');
    root.className = 'share-dialog';

    const intro = document.createElement('p');
    intro.textContent =
        'Cualquier persona con este enlace podrá ver y editar una copia de tu diagrama. Si después haces cambios, vuelve a compartir para enviar la versión nueva.';

    const input = document.createElement('input');
    input.className = 'share-dialog__input';
    input.readOnly = true;
    input.value = url;
    input.setAttribute('aria-label', 'Enlace para compartir');
    input.addEventListener('focus', () => input.select());

    const note = document.createElement('small');
    note.textContent = '🔒 El diagrama viaja dentro del enlace: no se guarda en ningún servidor.';

    root.append(intro, input, note);

    if (url.length > MAX_COMFORTABLE_LENGTH) {
        const warn = document.createElement('p');
        warn.className = 'share-dialog__warn';
        warn.textContent =
            'Tu diagrama es muy grande y el enlace es largo: algunas apps podrían cortarlo. Si no abre bien, usa «Guardar archivo» y envía el .json.';
        root.append(warn);
    }

    const canNativeShare = typeof navigator.share === 'function';

    return Swal.fire({
        heightAuto: false,
        title: 'Compartir diagrama',
        html: root,
        showDenyButton: canNativeShare,
        showCancelButton: true,
        confirmButtonText: '📋 Copiar enlace',
        denyButtonText: '↗ Compartir…',
        cancelButtonText: 'Cerrar',
        reverseButtons: true,
        buttonsStyling: false,
        customClass: {
            popup: 'dialog dialog--wide',
            title: 'dialog__title',
            htmlContainer: 'dialog__text',
            actions: 'dialog__actions',
            confirmButton: 'btn btn--primary',
            denyButton: 'btn',
            cancelButton: 'btn',
        },
        didOpen: () => input.select(),
        preConfirm: async () => {
            if (!(await copy(url))) {
                input.focus();
                input.select();
                Swal.showValidationMessage('No se pudo copiar automáticamente: selecciona el enlace y cópialo.');
                return false;
            }
            return true;
        },
    }).then(async (r) => {
        if (r.isDenied) {
            try {
                await navigator.share({ title: 'Diagrama', text: 'Mira mi diagrama:', url });
            } catch {
                // el usuario canceló el menú de compartir
            }
        }
        return r;
    });
};
