import { createElement } from 'react';
import { getTemplate } from '../templates/index.js';
import { pdfFileName } from './resumeModel.js';

/** Build a real, text-based A4 PDF in the browser and download it as Name_Resume.pdf. */
export async function downloadResumePdf(resume, templateId) {
  const [{ pdf }, mod] = await Promise.all([import('@react-pdf/renderer'), getTemplate(templateId).loadPdf()]);
  const blob = await pdf(createElement(mod.default, { resume })).toBlob();
  const fileName = pdfFileName(resume);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000); // keep alive for slow mobile browsers
  return fileName;
}
