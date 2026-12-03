import { useEffect } from 'react';
import { Link } from '../router';
import { TEMPLATE_NICHES } from '../helpers/templates';
import { Thumbnail } from './TemplateGallery';

export const TemplatePreview = ({ templateKey, template, onClose, onRequest }) => {
    useEffect(() => {
        if (!template) return undefined;
        const onKeyDown = (event) => event.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [template, onClose]);

    if (!template) return null;

    const niche = TEMPLATE_NICHES.find((item) => item.id === template.niche);
    return (
        <div className="modal preview-modal" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <div className="modal__dialog preview-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title">
                <div className="modal__header">
                    <h2 id="preview-title">{template.label}</h2>
                    <button type="button" className="btn" onClick={onClose} aria-label="Cerrar vista previa">✕</button>
                </div>
                <div className="preview-modal__body">
                    <p className="preview-modal__niche">{niche?.label}</p>
                    <Thumbnail nodes={template.nodes} edges={template.edges} showLabels />
                    <p>{template.description}</p>
                    <p>Puedes cambiar textos, colores, formas y conexiones. Después descárgalo en PNG o PDF, o guarda el archivo .json para seguir editándolo.</p>
                    <div className="preview-modal__actions">
                        <Link to={`/editor?plantilla=${templateKey}`} className="btn btn--primary" onClick={onClose}>Usar plantilla gratis</Link>
                        <button type="button" className="btn" onClick={() => { onClose(); onRequest(template); }}>Solicitar adaptación</button>
                    </div>
                    <p className="preview-modal__help">¿Primera vez? <Link to="/guia" onClick={onClose}>Lee la guía paso a paso</Link>.</p>
                </div>
            </div>
        </div>
    );
};
