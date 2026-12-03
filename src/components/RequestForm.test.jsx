import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RequestForm } from './RequestForm';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it('envía el encargo y los datos de contacto al endpoint del sitio', async () => {
    const send = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', send);
    render(<RequestForm draft={{ service: 'paquete-educacion', niche: 'educacion', template: 'Mapa conceptual' }} />);

    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Tu correo'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('Cuéntanos qué necesitas'), { target: { value: 'Quiero un mapa para mi clase de ciencias.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => expect(send).toHaveBeenCalledOnce());
    expect(send.mock.calls[0][0]).toBe('/api/contact.php');
    const body = JSON.parse(send.mock.calls[0][1].body);
    expect(body).toMatchObject({
        service: 'paquete-educacion', niche: 'educacion', template: 'Mapa conceptual',
        name: 'Ana', email: 'ana@example.com', details: 'Quiero un mapa para mi clase de ciencias.',
    });
    expect(await screen.findByText('Tu solicitud se envió. Te responderemos por correo.')).toBeTruthy();
});

it('muestra el error del servidor cuando el correo no se puede enviar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ message: 'El correo del sitio no está configurado.' }),
    }));
    render(<RequestForm draft={{ niche: 'negocios' }} />);
    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Luis' } });
    fireEvent.change(screen.getByLabelText('Tu correo'), { target: { value: 'luis@example.com' } });
    fireEvent.change(screen.getByLabelText('Cuéntanos qué necesitas'), { target: { value: 'Necesito un proceso de ventas para mi negocio.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText('El correo del sitio no está configurado.')).toBeTruthy();
});
