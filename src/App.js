import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { Editor } from './components/Editor';
import { Landing } from './components/Landing';
import { Privacy } from './components/Privacy';
import { usePath } from './router';
import { track } from './helpers/analytics';

function App() {
    const path = usePath();

    useEffect(() => {
        track('page_view');
    }, [path]);

    if (path.startsWith('/editor')) {
        return (
            <ReactFlowProvider>
                <Editor />
            </ReactFlowProvider>
        );
    }

    if (path.startsWith('/privacidad')) return <Privacy />;

    return <Landing />;
}

export default App;
