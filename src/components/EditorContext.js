import { createContext, useContext } from 'react';

// Permite que los nodos personalizados registren un punto de "deshacer".
export const EditorContext = createContext({ snapshot: () => {} });

export const useEditor = () => useContext(EditorContext);
