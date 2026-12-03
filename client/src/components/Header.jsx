import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FileText, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from '../context/SessionContext.jsx';

export default function Header() {
  const { session, resetSession } = useSession();
  const navigate = useNavigate();

  const handleNew = () => {
    if (session && session.messages.length > 1 && !window.confirm('Start a new resume? Your current chat will be cleared.')) return;
    resetSession();
    navigate('/');
    toast.success('Started fresh');
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="ResumeAI home">
          <span className="brand-logo"><FileText size={18} /></span>
          <span className="brand-name">Resume<span>AI</span></span>
        </Link>
        <nav className="nav">
          <NavLink to="/" end className="nav-link">Home</NavLink>
          {session && <NavLink to="/builder" className="nav-link">Builder</NavLink>}
          {session && (
            <button className="btn btn-ghost btn-sm" onClick={handleNew}>
              <RotateCcw size={15} /> <span className="hide-sm">New resume</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
