import Swal from 'sweetalert2';

// Diálogos con el estilo de la app (usa las mismas clases .btn).
const baseClasses = {
    popup: 'dialog',
    title: 'dialog__title',
    htmlContainer: 'dialog__text',
    actions: 'dialog__actions',
    confirmButton: 'btn btn--primary',
    cancelButton: 'btn',
};

const dialog = Swal.mixin({
    // Sin esto SweetAlert pone `height: auto` al body y el lienzo se encoge.
    heightAuto: false,
    buttonsStyling: false,
    reverseButtons: true,
    customClass: baseClasses,
});

/** Pregunta de confirmación. Devuelve `true` si el usuario acepta. */
export const confirmDialog = async ({ title, text, confirmText = 'Continuar', danger = false }) => {
    const result = await dialog.fire({
        title,
        text,
        icon: 'warning',
        iconColor: danger ? '#dc2626' : '#eab308',
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: 'Cancelar',
        customClass: { ...baseClasses, confirmButton: danger ? 'btn btn--danger-solid' : 'btn btn--primary' },
    });
    return result.isConfirmed;
};

/** Aviso de error con un solo botón. */
export const errorDialog = (title, text) =>
    dialog.fire({ title, text, icon: 'error', iconColor: '#dc2626', confirmButtonText: 'Entendido' });

/** Notificación breve en la esquina, sin bloquear. */
export const toast = (title, icon = 'success') =>
    Swal.fire({
        toast: true,
        heightAuto: false,
        position: 'bottom-end',
        title,
        icon,
        timer: 2200,
        timerProgressBar: true,
        showConfirmButton: false,
        customClass: { popup: 'dialog-toast' },
    });
