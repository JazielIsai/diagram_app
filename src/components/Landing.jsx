import '../landing.css';
import { Link } from '../router';
import { TEMPLATES } from '../helpers/templates';
import { Thumbnail } from './TemplateGallery';
import { DonateButton, DonateOptions } from './DonateButton';
import { DONATION_LINKS, REPO_URL } from '../config';

const FEATURES = [
    { icon: '◆', title: 'Formas para todo', text: 'Procesos, decisiones, inicio/fin, conceptos y notas, en 8 colores.' },
    { icon: '↗', title: 'Conexiones con texto', text: 'Une ideas con frases como «formado por» o «Sí / No». Rectas, curvas o escalonadas.' },
    { icon: '▦', title: 'Plantillas listas', text: 'Mapas mentales, organigramas, FODA, PDCA y más para empezar en segundos.' },
    { icon: '↶', title: 'Deshacer sin miedo', text: 'Ctrl+Z y Ctrl+Shift+Z para cualquier cambio, incluso al cambiar de plantilla.' },
    { icon: '⤓', title: 'Exporta y comparte', text: 'Descarga tu diagrama como imagen PNG o guárdalo en .json para seguir después.' },
    { icon: '🔒', title: 'Privado y sin registro', text: 'Tus diagramas se guardan en tu navegador. Nada se sube a ningún servidor.' },
];

const STEPS = [
    { title: 'Elige una plantilla', text: 'O empieza con el lienzo en blanco.' },
    { title: 'Edita con doble clic', text: 'Escribe, conecta, cambia formas y colores.' },
    { title: 'Descarga tu diagrama', text: 'En PNG para presentar o en .json para continuar.' },
];

const SUPPORT = [
    { title: 'Servidor y dominio', text: 'Mantener la app en línea, rápida y gratuita para todos.' },
    { title: 'Nuevas funciones', text: 'Modo oscuro, más formas, colaboración en tiempo real…' },
    { title: 'Sin anuncios', text: 'Tu apoyo evita llenar la app de publicidad o muros de pago.' },
];

export const Landing = () => {
    const hero = TEMPLATES.workflow;

    return (
        <div className="landing">
            <nav className="lnav">
                <div className="lcontainer lnav__inner">
                    <Link to="/" className="lnav__brand">Diagramas</Link>
                    <div className="lnav__links">
                        <a href="#funciones">Funciones</a>
                        <a href="#plantillas">Plantillas</a>
                        <a href="#apoyar">Apoyar</a>
                    </div>
                    <Link to="/editor" className="btn btn--primary">Abrir editor</Link>
                </div>
            </nav>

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
                    <p className="lsection__lead">Haz clic en cualquiera para abrirla en el editor.</p>
                    <div className="ltemplates">
                        {Object.entries(TEMPLATES).map(([key, t]) => (
                            <Link key={key} to={`/editor?plantilla=${key}`} className="gallery__card">
                                <Thumbnail nodes={t.nodes} edges={t.edges} />
                                <span className="gallery__name">{t.label}</span>
                                <span className="gallery__desc">{t.description}</span>
                            </Link>
                        ))}
                    </div>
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

            <footer className="lfooter">
                <div className="lcontainer lfooter__inner">
                    <span>© {new Date().getFullYear()} Diagramas</span>
                    <div className="lnav__links">
                        <Link to="/editor">Editor</Link>
                        <a href="#apoyar">Apoyar</a>
                    </div>
                </div>
            </footer>
        </div>
    );
};
