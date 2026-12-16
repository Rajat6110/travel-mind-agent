// Standalone preview of the intro film (intro.html). ?capture=1 disables autoplay so frames can be rendered exactly.
import { createRoot } from 'react-dom/client';
import Intro from './Intro.jsx';

const capture = new URLSearchParams(location.search).has('capture');
createRoot(document.getElementById('root')).render(<Intro autoplay={!capture} loop={!capture} />);
