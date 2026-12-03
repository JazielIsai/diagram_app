import { useState } from 'react';
import '../landing.css';
import { Link } from '../router';
import { TEMPLATE_NICHES, TEMPLATES } from '../helpers/templates';
import { Thumbnail } from './TemplateGallery';
import { DonateButton, DonateOptions } from './DonateButton';
import { DONATION_LINKS, REPO_URL } from '../config';
import { SiteFooter, SiteNav } from './SiteLayout';
import { TemplatePreview } from './TemplatePreview';
import { RequestForm } from './RequestForm';

const PACKS = [
    {
        id: 'educacion',
        title: 'Colección para Educación',
        description: 'Mapas conceptuales, mapas mentales y planes que puedes adaptar a tus clases o tareas.',
        examples: ['conceptMap', 'mindMap', 'waterCycle', 'studyPlan'],
        service: 'paquete-educacion',
    },
    {
        id: 'negocios',
        title: 'Colección para Negocios',
        description: 'Organiza equipos, analiza ideas y explica procesos de atención o ventas.',
        examples: ['orgChart', 'foda', 'customerService', 'salesProcess'],
        service: 'paquete-negocios',
    },
];

const FEATURES = [
    { icon: '◆', title: 'Formas para todo', text: 'Procesos, decisiones, inicio/fin, conceptos y notas, en 8 colores.' },
    { icon: '↗', title: 'Conexiones con texto', text: 'Une ideas con frases como «formado por» o «Sí / No». Rectas, curvas o escalonadas.' },
    { icon: '▦', title: 'Plantillas listas', text: 'Mapas mentales, organigramas, FODA, PDCA y más para empezar en segundos.' },
    { icon: '✎', title: 'Escribe y se dibuja solo', text: 'Escribe una lista o un flujo con flechas y el diagrama se arma y se ordena automáticamente.' },
    { icon: '⤓', title: 'Exporta y comparte', text: 'Descarga tu diagrama en PNG o en PDF listo para imprimir, o guárdalo en .json para seguir después.' },
    { icon: '🔒', title: 'Privado y sin registro', text: 'Tus diagramas se guardan en tu navegador. Nada se sube a ningún servidor.' },
];

const STEPS = [
    { title: 'Elige una plantilla', text: 'O empieza con el lienzo en blanco.' },
    { title: 'Escribe o edita', text: 'Escribe tus ideas como lista, o usa los botones ＋ para agregar nodos conectados.' },
    { title: 'Descarga tu diagrama', text: 'En PNG para presentar, en PDF para imprimir o en .json para continuar.' },
];

const SUPPORT = [
    { title: 'Servidor y dominio', text: 'Mantener la app en línea, rápida y gratuita para todos.' },
    { title: 'Nuevas funciones', text: 'Modo oscuro, más formas, colaboración en tiempo real…' },
    { title: 'Sin anuncios', text: 'Tu apoyo evita llenar la app de publicidad o muros de pago.' },
];

export const Landing = () => {
    const hero = TEMPLATES.workflow;
    const [previewKey, setPreviewKey] = useState(null);
    const [requestDraft, setRequestDraft] = useState(null);
    const request = (draft) => {
        setRequestDraft({ ...draft, id: Date.now() });
        setTimeout(() => document.getElementById('solicitar')?.scrollIntoView({ behavior: 'smooth' }), 0);
    };

    return (
        <div className="landing">
            <SiteNav />

            <header className="hero lcontainer">
                <div className="hero__copy">
                    <span className="pill">Gratis · Sin registro · En español</span>
                    <h1>Diagramas, mapas conceptuales y flujos en minutos</h1>
                    <p>
                        Una herramienta sencilla para estudiantes, docentes y equipos. Abre el editor y empieza a
                        dibujar tus ideas: no necesitas cuenta ni instalar nada.
                    </p>
                    <div className="hero__actions">
                        <Link to="/editor" className="btn btn--primary btn--lg">Empezar a diagramar</Link>
                        <a href="#apoyar" className="btn btn--lg">♥ Apoyar el proyecto</a>
                    </div>
                </div>
                <div className="hero__visual" aria-hidden>
                    <div className="window">
                        <div className="window__bar"><span /><span /><span /></div>
                        <Thumbnail nodes={hero.nodes} edges={hero.edges} showLabels />
                    </div>
                </div>
            </header>

            <section id="funciones" className="lsection lcontainer">
                <h2>Todo lo que necesitas, nada que estorbe</h2>
                <div className="features">
                    {FEATURES.map((f) => (
                        <div key={f.title} className="feature">
                            <span className="feature__icon">{f.icon}</span>
                            <h3>{f.title}</h3>
                            <p>{f.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section id="plantillas" className="lsection lsection--alt">
                <div className="lcontainer">
                    <h2>Empieza con una plantilla</h2>
                    <p className="lsection__lead">Mira un ejemplo o abre la plantilla gratis en el editor.</p>
                    <nav className="niche-links" aria-label="Ir a un nicho">
                        {TEMPLATE_NICHES.map((niche) => (
                            <a key={niche.id} href={`#plantillas-${niche.id}`}>{niche.label}</a>
                        ))}
                    </nav>
                    {TEMPLATE_NICHES.map((niche) => (
                        <div className="lniche" id={`plantillas-${niche.id}`} key={niche.id}>
                            <div className="lniche__heading">
                                <h3>{niche.label}</h3>
                                <p>{niche.description}</p>
                            </div>
                            <div className="ltemplates">
                                {Object.entries(TEMPLATES).filter(([, t]) => t.niche === niche.id).map(([key, t]) => (
                                    <article key={key} className="gallery__card example-card">
                                        <button type="button" className="example-card__preview" onClick={() => setPreviewKey(key)} aria-label={`Ver ejemplo: ${t.label}`}>
                                            <Thumbnail nodes={t.nodes} edges={t.edges} />
                                        </button>
                                        <span className="gallery__name">{t.label}</span>
                                        <span className="gallery__desc">{t.description}</span>
                                        <div className="example-card__actions">
                                            <button type="button" onClick={() => setPreviewKey(key)}>Ver ejemplo</button>
                                            <Link to={`/editor?plantilla=${key}`}>Usar gratis →</Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section id="paquetes" className="lsection lcontainer packs-section">
                <h2>Colecciones por nicho</h2>
                <p className="lsection__lead">Explora las muestras gratuitas. Los paquetes especializados están en preparación; puedes decirnos cuáles necesitas.</p>
                <div className="packs-grid">
                    {PACKS.map((pack) => (
                        <article className="pack-card" key={pack.id}>
                            <span className="pack-card__status">En preparación</span>
                            <h3>{pack.title}</h3>
                            <p>{pack.description}</p>
                            <p className="pack-card__label">Muestras que ya puedes usar:</p>
                            <ul>
                                {pack.examples.map((key) => <li key={key}>{TEMPLATES[key].label}</li>)}
                            </ul>
                            <div className="pack-card__actions">
                                <a className="btn" href={`#plantillas-${pack.id}`}>Ver muestras</a>
                                <button type="button" className="btn btn--primary" onClick={() => request({ service: pack.service, niche: pack.id })}>Consultar paquete</button>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <section id="solicitar" className="lsection lsection--alt request-section">
                <div className="lcontainer request-section__inner">
                    <div>
                        <h2>¿Necesitas un diagrama a tu medida?</h2>
                        <p>Cuéntanos el tema o proceso, para quién es y cuándo lo necesitas. Te responderemos con una propuesta antes de empezar.</p>
                        <p>Podemos adaptar una plantilla o crear un diagrama nuevo. El editor seguirá siendo gratuito.</p>
                    </div>
                    <RequestForm key={requestDraft?.id ?? 'general'} draft={requestDraft} />
                </div>
            </section>

            <section className="lsection lcontainer">
                <h2>Así de fácil</h2>
                <ol className="steps">
                    {STEPS.map((s, i) => (
                        <li key={s.title} className="step">
                            <span className="step__num">{i + 1}</span>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </li>
                    ))}
                </ol>
                <div className="center">
                    <Link to="/editor" className="btn btn--primary btn--lg">Abrir el editor gratis</Link>
                    <p className="center__sub"><Link to="/guia">¿Primera vez? Lee la guía paso a paso →</Link></p>
                </div>
            </section>

            <section id="apoyar" className="lsection lsection--support">
                <div className="lcontainer support">
                    <div className="support__copy">
                        <h2>Apoya el proyecto</h2>
                        <p>
                            Diagramas es y seguirá siendo <b>gratis para todos</b>. Si te ha servido para una tarea, una
                            clase o tu trabajo, puedes ayudar a que siga creciendo con una donación del monto que quieras.
                        </p>
                        <ul className="support__list">
                            {SUPPORT.map((s) => (
                                <li key={s.title}><b>{s.title}.</b> {s.text}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="support__card">
                        <span className="support__heart" aria-hidden>♥</span>
                        <h3>Invítame un café</h3>
                        <p>Cualquier aporte, por pequeño que sea, hace la diferencia.</p>
                        {DONATION_LINKS.length > 0 ? (
                            <DonateOptions />
                        ) : (
                            <DonateButton className="btn btn--donate btn--lg btn--block">Donar ahora</DonateButton>
                        )}
                        <p className="support__alt">
                            ¿No puedes donar? También ayuda mucho <b>compartir la app</b> con tus compañeros
                            {REPO_URL && (
                                <> o <a href={REPO_URL} target="_blank" rel="noopener noreferrer">dejar una estrella en GitHub</a></>
                            )}
                            .
                        </p>
                    </div>
                </div>
            </section>

            <SiteFooter />
            <TemplatePreview
                templateKey={previewKey}
                template={previewKey ? TEMPLATES[previewKey] : null}
                onClose={() => setPreviewKey(null)}
                onRequest={(template) => request({ service: 'adaptacion', niche: template.niche, template: template.label })}
            />
        </div>
    );
};
