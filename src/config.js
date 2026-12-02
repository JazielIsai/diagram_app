// Configuración del sitio. Los valores vienen de `.env` (variables REACT_APP_*, ver vite.config.js).
// Ojo: se "hornean" al hacer `npm run build`; si los cambias, vuelve a compilar.

export const SITE_URL = 'https://diagrama.isai-dev.com';

// Enlaces de donación. Deja vacío el que no uses y su botón no aparecerá.
export const DONATION_LINKS = [
    {
        id: 'paypal',
        label: 'Donar con PayPal',
        hint: 'Tarjeta o saldo PayPal, desde cualquier país.',
        url: import.meta.env.REACT_APP_PAYPAL_URL || '',
    },
    {
        id: 'mercadopago',
        label: 'Donar con Mercado Pago',
        hint: 'Ideal si estás en México o Latinoamérica.',
        url: import.meta.env.REACT_APP_MERCADOPAGO_URL || '',
    },
].filter((l) => l.url);

// Opcional: repositorio público para que la gente deje una estrella o sugerencias.
export const REPO_URL = import.meta.env.REACT_APP_REPO_URL || '';
