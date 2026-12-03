import { useState } from 'react';
import { Download, Eye, FileSearch, Loader2, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from '../context/SessionContext.jsx';
import { completeness, isResumeEmpty } from '../lib/resumeModel.js';
import { getTemplate, TEMPLATE_LIST } from '../templates/index.js';
import ScaledPaper from './ScaledPaper.jsx';

export default function PreviewPanel() {
  const { session, updateSession, undo } = useSession();
  const [downloading, setDownloading] = useState(false);
  const { resume, templateId, lastChange, stage, history } = session;
  const pct = completeness(resume);
  const empty = isResumeEmpty(resume);
  const { Preview } = getTemplate(templateId);

  const download = async () => {
    if (empty) return toast.error('Chat with ResumeAI first – your resume is still empty.');
    if (!resume.personal.fullName) toast('Tip: tell ResumeAI your name so it appears on the PDF.', { icon: '💡' });
    setDownloading(true);
    try {
      const { downloadResumePdf } = await import('../lib/pdf.js');
      const fileName = await downloadResumePdf(resume, templateId);
      toast.success(`Downloaded ${fileName}`);
    } catch (e) {
      console.error(e);
      toast.error('Could not create the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleUndo = () => {
    undo();
    toast.success('Reverted the last change');
  };

  return (
    <section className="panel preview-panel" aria-label="Resume preview">
      <div className="panel-header">
        <div className="panel-title"><Eye size={18} /> Live preview</div>
        <div className="panel-actions">
          {TEMPLATE_LIST.length > 1 && (
            <select className="select" value={templateId} onChange={(e) => updateSession({ templateId: e.target.value })} aria-label="Template">
              {TEMPLATE_LIST.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
          <button className="btn btn-ghost btn-sm" onClick={handleUndo} disabled={!history?.length} title="Undo last change">
            <Undo2 size={15} /> <span className="hide-sm">Undo</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={download} disabled={downloading}>
            {downloading ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
            {downloading ? 'Preparing…' : 'Download PDF'}
          </button>
        </div>
      </div>

      <div className="progress-row">
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-bar" style={{ width: `${pct}%` }} />
        </div>
        <span className="progress-label">
          {stage === 'generated' ? `✨ Polished · ${getTemplate(templateId).name}` : `${pct}% complete`}
        </span>
      </div>

      <div className="preview-scroll">
        {empty ? (
          <div className="paper paper-empty">
            <FileSearch size={40} strokeWidth={1.5} />
            <h3>Your resume will appear here</h3>
            <p>As you chat, ResumeAI fills in each section live. Nothing is invented — only what you tell it.</p>
            <div className="skeleton">
              <span style={{ width: '45%' }} /><span style={{ width: '70%' }} />
              <span style={{ width: '30%', marginTop: 18 }} /><span /><span style={{ width: '85%' }} />
              <span style={{ width: '30%', marginTop: 18 }} /><span /><span style={{ width: '60%' }} />
            </div>
          </div>
        ) : (
          <ScaledPaper>
            <Preview resume={resume} highlight={lastChange && Date.now() - lastChange.at < 4000 ? lastChange : null} />
          </ScaledPaper>
        )}
      </div>
    </section>
  );
}
