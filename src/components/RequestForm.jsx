import { useRef, useState } from 'react';
import { TEMPLATE_NICHES } from '../helpers/templates';

export const RequestForm = ({ draft }) => {
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const openedAt = useRef(Date.now());

    const submit = async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setStatus('');

        const form = event.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        try {
            const response = await fetch('/api/contact.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.message || 'No se pudo enviar la solicitud. Inténtalo de nuevo más tarde.');
            }
            form.reset();
            setStatus('Tu solicitud se envió. Te responderemos por correo.');
        } catch (error) {
            setStatus(error.message || 'No se pudo enviar la solicitud.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="request-form" onSubmit={submit}>
            <input type="text" name="website" className="request-form__trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />
            <input type="hidden" name="openedAt" value={openedAt.current} />
            <div className="request-form__row">
                <label>¿Qué necesitas?
                    <select name="service" defaultValue={draft?.service ?? 'adaptacion'} required>
                        <option value="adaptacion">Adaptar una plantilla</option>
                        <option value="paquete-educacion">Consultar paquete de Educación</option>
                        <option value="paquete-negocios">Consultar paquete de Negocios</option>
                        <option value="diagrama-medida">Crear un diagrama a medida</option>
                    </select>
                </label>
                <label>Nicho
                    <select name="niche" defaultValue={draft?.niche ?? ''} required>
                        <option value="" disabled>Elige un nicho</option>
                        {TEMPLATE_NICHES.map((niche) => <option value={niche.id} key={niche.id}>{niche.label}</option>)}
                    </select>
                </label>
            </div>
            <div className="request-form__row">
                <label>Tu nombre
                    <input name="name" type="text" maxLength="80" required autoComplete="name" />
                </label>
                <label>Tu correo
                    <input name="email" type="email" maxLength="160" required autoComplete="email" />
                </label>
            </div>
            <label>Plantilla de referencia (opcional)
                <input name="template" type="text" maxLength="100" defaultValue={draft?.template ?? ''} />
            </label>
            <label>Cuéntanos qué necesitas
                <textarea name="details" minLength="20" maxLength="3000" rows="5" required placeholder="Tema o proceso, público, cantidad de diagramas y fecha en que lo necesitas" />
            </label>
            <p className="request-form__notice">Usaremos estos datos solo para responder tu solicitud. No escribas datos médicos personales ni información confidencial.</p>
            <button className="btn btn--primary btn--lg" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
            <p className="request-form__status" role="status" aria-live="polite">{status}</p>
        </form>
    );
};
