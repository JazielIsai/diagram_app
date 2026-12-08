// Compartir por enlace: el diagrama viaja comprimido DENTRO del enlace, después del "#".
// Esa parte nunca se envía al servidor, así que no se guarda nada en ningún lado:
// quien abre el enlace recibe una copia para ver y editar.
import { serialize } from './storage';

const HASH_PREFIX = '#d=';
export const MAX_COMFORTABLE_LENGTH = 60000; // a partir de aquí algunas apps cortan enlaces

const hasCompression = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

const toBase64Url = (bytes) => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text) => {
    const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
};

const pipeThrough = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Diagrama → texto corto para el enlace. "z" = comprimido; "j" = sin comprimir (navegadores viejos). */
export const encodeDiagram = async (nodes, edges) => {
    const bytes = new TextEncoder().encode(JSON.stringify(serialize(nodes, edges)));
    if (hasCompression()) return `z${toBase64Url(await pipeThrough(bytes, new CompressionStream('deflate-raw')))}`;
    return `j${toBase64Url(bytes)}`;
};

/** Texto del enlace → { nodes, edges }. Lanza un error si el enlace está dañado. */
export const decodeDiagram = async (encoded) => {
    const kind = encoded[0];
    let bytes = fromBase64Url(encoded.slice(1));
    if (kind === 'z') {
        if (!hasCompression()) throw new Error('Tu navegador es muy antiguo para abrir este enlace.');
        bytes = await pipeThrough(bytes, new DecompressionStream('deflate-raw'));
    } else if (kind !== 'j') {
        throw new Error('El enlace no tiene un formato válido.');
    }
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) throw new Error('El enlace no contiene un diagrama.');
    return { nodes: data.nodes, edges: data.edges };
};

export const buildShareUrl = async (nodes, edges, origin = window.location.origin) =>
    `${origin}/editor${HASH_PREFIX}${await encodeDiagram(nodes, edges)}`;

/** Si la dirección trae un diagrama compartido, devuelve su texto codificado; si no, null. */
export const sharedFromHash = (hash = window.location.hash) =>
    hash.startsWith(HASH_PREFIX) && hash.length > HASH_PREFIX.length ? hash.slice(HASH_PREFIX.length) : null;
