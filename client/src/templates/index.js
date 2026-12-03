// Template registry. To add a template: create a folder with a Preview (HTML) and a
// Pdf (react-pdf) component that both take { resume }, then register it here.
import ClassicPreview from './classic/ClassicPreview.jsx';

export const TEMPLATES = {
  classic: {
    id: 'classic',
    name: 'Classic ATS',
    description: 'Single column, clear headings — safest for applicant tracking systems.',
    Preview: ClassicPreview,
    loadPdf: () => import('./classic/ClassicPdf.jsx'), // lazy: react-pdf is only loaded on download
  },
};

export const DEFAULT_TEMPLATE = 'classic';
export const TEMPLATE_LIST = Object.values(TEMPLATES);
export const getTemplate = (id) => TEMPLATES[id] || TEMPLATES[DEFAULT_TEMPLATE];
