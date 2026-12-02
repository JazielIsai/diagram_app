import { createContext, useContext } from 'react';

// Permite que los nodos personalizados registren un punto de "deshacer".
export const EditorContext = createContext({ snapshot: () => {}, addConnected: () => {} });

export const useEditor = () => useContext(EditorContext);
