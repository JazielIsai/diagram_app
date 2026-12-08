import '../landing.css';
import { Link } from '../router';
import { SiteFooter, SiteNav } from './SiteLayout';

const SECTIONS = [
    { id: 'empezar', title: '1. Empezar' },
    { id: 'escribir', title: '2. Escribir como lista' },
    { id: 'nodos', title: '3. Agregar y editar nodos' },
    { id: 'conectar', title: '4. Conectar ideas' },
    { id: 'estilo', title: '5. Colores, formas y orden' },
    { id: 'guardar', title: '6. Guardar y seguir después' },
    { id: 'descargar', title: '7. Descargar y compartir' },
    { id: 'celular', title: '8. En el celular' },
    { id: 'atajos', title: '9. Atajos de teclado' },
    { id: 'preguntas', title: '10. Preguntas frecuentes' },
];

const Shot = ({ src, alt, narrow }) => (
    <figure className={`guide__shot ${narrow ? 'guide__shot--narrow' : ''}`}>
        <img src={`/guia/${src}`} alt={alt} loading="lazy" />
        <figcaption>{alt}</figcaption>
    </figure>
);

const Kbd = ({ children }) => <kbd>{children}</kbd>;

export const Guide = () => (
    <div className="landing">
        <SiteNav />
        <div className="lcontainer guide">
            <aside className="guide__toc" aria-label="Contenido de la guía">
                <p className="guide__toc-title">Contenido</p>
                <ol>
                    {SECTIONS.map((s) => (
                        <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
                    ))}
                </ol>
                <Link to="/editor" className="btn btn--primary btn--block">Abrir el editor</Link>
            </aside>

            <main className="guide__content">
                <h1>Guía paso a paso</h1>
                <p className="guide__lead">
                    Aprende a crear diagramas de flujo, mapas conceptuales, mapas mentales y organigramas en pocos
                    minutos. No necesitas cuenta ni instalar nada.
                </p>

                <div className="guide__callout">
                    <strong>💾 Lo más importante:</strong> tu diagrama se guarda <b>solo en este navegador</b>. Para no
                    perderlo o seguir en otra computadora, usa <b>Guardar archivo</b> y, cuando quieras continuar,{' '}
                    <b>Abrir archivo</b>. <a href="#guardar">Ver cómo →</a>
                </div>

                <section id="empezar">
                    <h2>1. Empezar</h2>
                    <p>Entra a <Link to="/editor">el editor</Link>. Tienes tres formas de comenzar:</p>
                    <ol className="guide__steps">
                        <li><b>Escribir como lista</b>: escribes tus ideas y el diagrama se arma solo (lo más rápido).</li>
                        <li><b>Plantillas</b>: eliges un diagrama de ejemplo (flujo, mapa conceptual, organigrama, FODA…) y lo cambias a tu gusto.</li>
                        <li><b>Desde cero</b>: haz <b>doble clic</b> en cualquier parte del lienzo, o toca una forma de la barra de arriba. Para empezar un diagrama nuevo, elige <b>Plantillas → En blanco</b>.</li>
                    </ol>
                    <Shot src="01-empezar.jpg" alt="El editor vacío con los botones para empezar" />
                    <Shot src="02-plantillas.jpg" alt="La galería de plantillas" />
                </section>

                <section id="escribir">
                    <h2>2. Escribir como lista</h2>
                    <p>Presiona <b>✎ Escribir</b> en la barra. Escribe una idea por línea y mira el resultado a la derecha mientras escribes.</p>
                    <div className="guide__cols">
                        <div>
                            <h3>Mapa mental u organigrama</h3>
                            <p>Usa <b>sangría</b> (espacios o la tecla <Kbd>Tab</Kbd>) para poner una idea dentro de otra:</p>
                            <pre>{`Proyecto escolar
  Investigación
    Libros
    Internet
  Equipo
    Ana
    Luis`}</pre>
                        </div>
                        <div>
                            <h3>Diagrama de flujo</h3>
                            <p>Usa <b>flechas</b> <code>-&gt;</code>. Lo que va después de <code>:</code> se escribe sobre la conexión:</p>
                            <pre>{`Inicio -> Revisar tarea -> ¿Está completa?
¿Está completa? -> Entregar : Sí
¿Está completa? -> Corregir : No
Corregir -> Revisar tarea`}</pre>
                        </div>
                    </div>
                    <ul>
                        <li>Si una línea termina en <b>?</b>, se dibuja como <b>rombo de decisión</b>.</li>
                        <li>Si empieza con <b>Inicio</b> o <b>Fin</b>, se dibuja como forma de inicio/fin.</li>
                        <li>Puedes pegar listas con viñetas (<code>-</code>, <code>•</code>, <code>1.</code>) desde tus notas.</li>
                        <li>Presiona <b>Crear diagrama</b> para reemplazar lo que tienes, o <b>Agregar al diagrama</b> para sumarlo.</li>
                    </ul>
                    <Shot src="03-escribir.jpg" alt="La ventana Escribir como lista con la vista previa" />
                </section>

                <section id="nodos">
                    <h2>3. Agregar y editar nodos</h2>
                    <ol className="guide__steps">
                        <li><b>Editar el texto</b>: haz doble clic sobre un nodo, escribe y presiona <Kbd>Enter</Kbd>. (Para un salto de línea: <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd>.)</li>
                        <li><b>Agregar un nodo conectado</b>: haz clic en un nodo y usa los botones <b>＋</b> que aparecen a sus lados. El nodo nuevo ya viene conectado y listo para escribir.</li>
                        <li><b>Con el teclado</b>: con un nodo seleccionado, <Kbd>Tab</Kbd> crea un <b>hijo</b> y <Kbd>Enter</Kbd> un <b>hermano</b>. Así puedes escribir un mapa mental completo sin tocar el mouse.</li>
                        <li><b>Mover</b>: arrastra el nodo. <b>Cambiar tamaño</b>: arrastra las esquinas del nodo seleccionado.</li>
                        <li><b>Borrar</b>: selecciona y presiona <Kbd>Supr</Kbd> o <Kbd>⌫</Kbd>, o usa el botón <b>Borrar</b> del panel.</li>
                    </ol>
                    <Shot src="04-mas.jpg" alt="Botones ＋ alrededor del nodo seleccionado" narrow />
                </section>

                <section id="conectar">
                    <h2>4. Conectar ideas</h2>
                    <ol className="guide__steps">
                        <li>Pasa el mouse sobre un nodo: aparecen <b>puntos azules</b> en sus bordes.</li>
                        <li><b>Arrastra</b> desde un punto hasta otro nodo y suelta. ¡Listo, quedan conectados!</li>
                        <li>Para <b>escribir sobre la conexión</b> (por ejemplo «Sí», «No» o «es parte de»), haz doble clic en la línea.</li>
                        <li>En el panel de la derecha puedes cambiar el tipo de línea (escalonada, curva o recta), quitar la flecha o hacerla punteada.</li>
                    </ol>
                    <Shot src="06-conexion.jpg" alt="Una conexión seleccionada y sus opciones en el panel" />
                </section>

                <section id="estilo">
                    <h2>5. Colores, formas y orden</h2>
                    <ul>
                        <li>Selecciona un nodo para ver el <b>panel</b> de la derecha: ahí cambias el texto, la <b>forma</b> y el <b>color</b>.</li>
                        <li>Para cambiar varios a la vez, mantén <Kbd>Shift</Kbd> y arrastra para seleccionarlos.</li>
                        <li><b>⇣ Ordenar</b> acomoda todo automáticamente de arriba hacia abajo; <b>⇢</b> lo acomoda de izquierda a derecha.</li>
                        <li>¿Te equivocaste? <b>↶ Deshacer</b> (<Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd>) y <b>↷ Rehacer</b>.</li>
                        <li><b>Copiar y pegar</b>: <Kbd>Ctrl</Kbd> + <Kbd>C</Kbd> y <Kbd>Ctrl</Kbd> + <Kbd>V</Kbd> copian nodos con sus conexiones, incluso a otro diagrama abierto en otra pestaña. Si pegas una lista de texto, se convierte en nodos.</li>
                        <li><b>Modo oscuro</b>: el botón <b>☾</b> de la barra cambia el editor a colores oscuros (☀ para volver). Tus descargas siempre salen con fondo blanco.</li>
                        <li>Usa la rueda del mouse (o pellizca en el celular) para acercar y alejar.</li>
                    </ul>
                    <Shot src="05-panel.jpg" alt="Panel de un nodo: texto, forma y color" />
                </section>

                <section id="guardar" className="guide__important">
                    <h2>6. Guardar y seguir después</h2>
                    <p>Hay dos formas de guardar, y conviene entender la diferencia:</p>
                    <div className="guide__cols">
                        <div className="guide__box">
                            <h3>✓ Automático (en este navegador)</h3>
                            <p>Cada cambio se guarda solo. Si cierras la pestaña y vuelves en el mismo navegador, tu diagrama sigue ahí.</p>
                            <p className="guide__muted"><b>Se pierde</b> si borras el historial o los datos del navegador, si usas modo incógnito o si cambias de computadora o celular.</p>
                        </div>
                        <div className="guide__box guide__box--blue">
                            <h3>💾 Archivo .json (para siempre)</h3>
                            <p>Con <b>Guardar archivo</b> descargas tu diagrama a tu equipo. Puedes guardarlo en una memoria USB, en Drive o mandártelo por correo.</p>
                            <p className="guide__muted">Es la única forma de <b>seguir editando</b> en otra computadora o en otro momento sin riesgo.</p>
                        </div>
                    </div>

                    <h3>Para guardar tu trabajo</h3>
                    <ol className="guide__steps">
                        <li>Presiona <b>Guardar archivo</b> en la barra de arriba.</li>
                        <li>Se descarga un archivo con el nombre de tu diagrama, por ejemplo <code>proyecto-escolar-2026-12-01.json</code>.</li>
                        <li>Guárdalo donde lo encuentres fácil (Documentos, Drive, USB…).</li>
                    </ol>

                    <h3>Para seguir trabajando después</h3>
                    <ol className="guide__steps">
                        <li>Entra al <Link to="/editor">editor</Link> (desde cualquier computadora).</li>
                        <li>Presiona <b>Abrir archivo</b> y elige tu archivo <code>.json</code>.</li>
                        <li>¡Listo! Tu diagrama aparece tal como lo dejaste y puedes seguir editándolo.</li>
                    </ol>

                    <p>
                        <b>¿Cómo sé si ya guardé?</b> En una esquina del lienzo verás un indicador: con un{' '}
                        <span className="guide__dot" /> <b>punto naranja</b> («Guardado solo en este navegador») significa que
                        tienes cambios que todavía no están en un archivo. Cuando guardas, cambia a{' '}
                        <b>«✓ Guardado también en archivo»</b>. El botón <b>Guardar archivo</b> también muestra el punto naranja.
                    </p>
                    <Shot src="07-guardar.jpg" alt="El aviso para guardar el archivo y el punto naranja en «Guardar archivo»" />
                    <Shot src="08-como-se-guarda.jpg" alt="Explicación de cómo se guarda el diagrama" narrow />
                    <div className="guide__callout guide__callout--tip">
                        <strong>Consejo:</strong> guarda el archivo al terminar cada sesión de trabajo. Si vas a seguir
                        mañana en la escuela o en otra computadora, llévate el <code>.json</code>.
                    </div>
                </section>

                <section id="descargar">
                    <h2>7. Descargar y compartir</h2>
                    <h3>⤓ Descargar</h3>
                    <p>Presiona <b>⤓ Descargar</b> y elige el formato:</p>
                    <ul>
                        <li><b>Imagen PNG</b>: para pegar en presentaciones, documentos o mandar por WhatsApp.</li>
                        <li><b>PDF tamaño carta</b>: listo para <b>imprimir</b> o entregar. Se pone en horizontal o vertical según tu diagrama.</li>
                        <li><b>SVG vectorial</b>: se ve nítido a cualquier tamaño y se puede editar en <b>Figma, Illustrator, Inkscape o Canva</b> (formas, líneas y textos editables).</li>
                    </ul>
                    <p className="guide__muted">
                        Se descarga el diagrama completo, aunque no quepa en la pantalla. Ojo: PNG, PDF y SVG son para ver o
                        imprimir; para seguir editando en esta app, guarda también el archivo <code>.json</code>.
                    </p>
                    <Shot src="09-exportar.jpg" alt="El menú Descargar con PNG, PDF y SVG" narrow />

                    <h3>↗ Compartir por enlace</h3>
                    <ol className="guide__steps">
                        <li>Presiona <b>↗ Compartir</b> y luego <b>Copiar enlace</b> (en el celular también puedes usar <b>Compartir…</b>).</li>
                        <li>Pega el enlace en WhatsApp, correo o donde quieras.</li>
                        <li>Quien lo abra verá tu diagrama y podrá editar <b>su propia copia</b>: sus cambios no modifican el tuyo.</li>
                    </ol>
                    <p className="guide__muted">
                        El enlace es una «foto» del momento: si después cambias tu diagrama, vuelve a compartir. El diagrama
                        viaja dentro del enlace; no se guarda en ningún servidor.
                    </p>
                    <Shot src="11-compartir.jpg" alt="La ventana para copiar el enlace del diagrama" narrow />
                </section>

                <section id="celular">
                    <h2>8. En el celular</h2>
                    <ul>
                        <li><b>Toca dos veces</b> el lienzo para crear un nodo, o un nodo para editar su texto.</li>
                        <li>Toca un nodo y usa los <b>＋</b> para crear nodos conectados.</li>
                        <li>La barra de arriba se <b>desliza</b> hacia los lados: ahí están Guardar archivo, Descargar, Compartir y más.</li>
                        <li>Pellizca para acercar o alejar, y arrastra con un dedo para moverte.</li>
                        <li>Para trabajos largos, te recomendamos <b>✎ Escribir como lista</b>: es mucho más cómodo con el teclado del celular.</li>
                    </ul>
                    <Shot src="10-celular.jpg" alt="El editor en un celular" narrow />
                </section>

                <section id="atajos">
                    <h2>9. Atajos de teclado</h2>
                    <table className="guide__table">
                        <tbody>
                            <tr><td>Hijo conectado / hermano conectado</td><td><Kbd>Tab</Kbd> / <Kbd>Enter</Kbd></td></tr>
                            <tr><td>Editar el texto del nodo</td><td>doble clic o <Kbd>F2</Kbd></td></tr>
                            <tr><td>Salto de línea al escribir</td><td><Kbd>Shift</Kbd> + <Kbd>Enter</Kbd></td></tr>
                            <tr><td>Deshacer / Rehacer</td><td><Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd> / <Kbd>Ctrl</Kbd> + <Kbd>Shift</Kbd> + <Kbd>Z</Kbd></td></tr>
                            <tr><td>Duplicar selección</td><td><Kbd>Ctrl</Kbd> + <Kbd>D</Kbd></td></tr>
                            <tr><td>Copiar / cortar / pegar</td><td><Kbd>Ctrl</Kbd> + <Kbd>C</Kbd> / <Kbd>X</Kbd> / <Kbd>V</Kbd></td></tr>
                            <tr><td>Borrar</td><td><Kbd>Supr</Kbd> o <Kbd>⌫</Kbd></td></tr>
                            <tr><td>Seleccionar varios</td><td><Kbd>Shift</Kbd> + arrastrar</td></tr>
                            <tr><td>Crear diagrama desde la ventana Escribir</td><td><Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd></td></tr>
                        </tbody>
                    </table>
                    <p className="guide__muted">En Mac usa <Kbd>⌘</Kbd> en lugar de <Kbd>Ctrl</Kbd>.</p>
                </section>

                <section id="preguntas">
                    <h2>10. Preguntas frecuentes</h2>
                    <details>
                        <summary>¿Se pierde mi diagrama si cierro la página?</summary>
                        <p>No, mientras uses el mismo navegador y no borres sus datos. Aun así, guarda el archivo <code>.json</code> para estar seguro.</p>
                    </details>
                    <details>
                        <summary>¿Puedo seguir mi diagrama en otra computadora?</summary>
                        <p>Sí: en la primera, presiona <b>Guardar archivo</b>; lleva ese <code>.json</code> a la otra computadora y ábrelo con <b>Abrir archivo</b>.</p>
                    </details>
                    <details>
                        <summary>¿Cómo le paso mi diagrama a otra persona?</summary>
                        <p>Con <b>↗ Compartir</b> le mandas un enlace y abre una copia editable. También puedes enviarle el archivo <code>.json</code> para que lo abra con <b>Abrir archivo</b>.</p>
                    </details>
                    <details>
                        <summary>Abrí un PNG o PDF y no puedo editarlo, ¿por qué?</summary>
                        <p>Porque son imágenes para ver o imprimir. Solo el archivo <code>.json</code> se puede volver a abrir en el editor.</p>
                    </details>
                    <details>
                        <summary>¿Necesito crear una cuenta? ¿Cuesta algo?</summary>
                        <p>No. Es gratis y sin registro. Si te sirve, puedes <a href="/#apoyar">apoyar el proyecto</a> con una donación.</p>
                    </details>
                    <details>
                        <summary>¿Alguien más puede ver mis diagramas?</summary>
                        <p>No. Tus diagramas nunca se envían a nuestro servidor. Lee el <Link to="/privacidad">aviso de privacidad</Link>.</p>
                    </details>
                    <details>
                        <summary>Borré algo por error</summary>
                        <p>Presiona <b>↶ Deshacer</b> o <Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd> las veces que necesites.</p>
                    </details>
                </section>

                <div className="guide__end">
                    <h2>¿Listo para empezar?</h2>
                    <Link to="/editor" className="btn btn--primary btn--lg">Abrir el editor</Link>
                </div>
            </main>
        </div>
        <SiteFooter />
    </div>
);
