import { Link } from '../router';
import { REPO_URL } from '../config';

// Menú y pie de página compartidos por la página de inicio y la de privacidad.
// Los enlaces usan "/#seccion" para que funcionen desde cualquier página.

export const SiteNav = () => (
    <nav className="lnav">
        <div className="lcontainer lnav__inner">
            <Link to="/" className="lnav__brand">
                <img src="/favicon.svg" alt="" width="28" height="28" />
                Diagramas
            </Link>
            <div className="lnav__links">
                <a href="/#funciones">Funciones</a>
                <a href="/#plantillas">Plantillas</a>
                <a href="/#paquetes">Paquetes</a>
                <a href="/#solicitar">A medida</a>
                <Link to="/guia">Guía</Link>
                <a href="/#apoyar">Apoyar</a>
            </div>
            <Link to="/editor" className="btn btn--primary">Abrir editor</Link>
        </div>
    </nav>
);

export const SiteFooter = () => (
    <footer className="lfooter">
        <div className="lcontainer lfooter__inner">
            <span>© {new Date().getFullYear()} Diagramas</span>
            <div className="lnav__links">
                <Link to="/editor">Editor</Link>
                <Link to="/guia">Guía</Link>
                <a href="/#paquetes">Paquetes</a>
                <a href="/#solicitar">A medida</a>
                <a href="/#apoyar">Apoyar</a>
                <Link to="/privacidad">Privacidad</Link>
                {REPO_URL && (
                    <a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                )}
            </div>
        </div>
    </footer>
);
