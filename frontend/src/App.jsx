import { useEffect, useRef, useState } from 'react';
import { api, setToken } from './services/api.js';
import { encodeReceipt, downloadReceipt } from './utils/receipts.js';
import { editBody } from './utils/format.js';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Tasks from './pages/Tasks.jsx';
import Finances from './pages/Finances.jsx';
import Assistant from './pages/Assistant.jsx';
import Workspace from './layouts/Workspace.jsx';
import RecordEditor from './components/RecordEditor.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('home');
  const [records, setRecords] = useState([]);
  const [authMode, setAuthMode] = useState('login');
  const [assistantMode, setAssistantMode] = useState('local');
  const [proposal, setProposal] = useState(null);
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const busyRef = useRef(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    let active = true;
    api('/health').then(r => { if (active) setAssistantMode(r.assistant); }).catch(() => {});
    return () => { active = false; clearTimeout(toastTimer.current); };
  }, []);

  function notify(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 4200);
  }
  function logout() {
    setToken(''); setUser(null); setRecords([]); setView('home');
    setAuthMode('login'); setProposal(null); setEditor(null);
  }
  function reportError(e) {
    if (e.status === 401 && user) { logout(); notify('Tu sesión terminó. Vuelve a iniciar sesión.'); }
    else notify(e.message);
  }
  async function run(action) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try { await action(); } catch (e) { reportError(e); }
    finally { busyRef.current = false; setBusy(false); }
  }
  async function refresh() {
    const result = await api('/records');
    setRecords(result.records.sort((a,b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)));
  }
  function submitAuth(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const result = await api(`/auth/${authMode}`, { method: 'POST', body: data });
      setToken(result.token);
      try { await refresh(); } catch (e) { setToken(''); throw e; }
      setUser(result.user);
    });
  }
  function submitAssistant(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    run(async () => {
      setProposal(null);
      const result = await api('/assistant', { method: 'POST', body: data });
      setProposal(result); setAssistantMode(result.mode); form.reset();
    });
  }
  function saveRecord(body, record, file) {
    run(async () => {
      if (file) body.receipt = await encodeReceipt(file);
      await api(record ? `/records/${record.id}` : '/records', { method: record ? 'PATCH' : 'POST', body });
      setEditor(null); await refresh(); notify('Registro guardado.');
    });
  }
  const listProps = {
    busy,
    onDownload: record => run(async () => {
      downloadReceipt(await api(`/records/${record.id}/receipt`));
    }),
    onEdit: record => setEditor({ kind: record.kind, record }),
    onToggle: record => run(async () => {
      await api(`/records/${record.id}`, { method: 'PATCH', body: { ...editBody(record), done: !record.done } });
      await refresh();
    }),
    onDelete: record => {
      if (!busyRef.current && window.confirm('¿Eliminar este registro?')) run(async () => {
        await api(`/records/${record.id}`, { method: 'DELETE' }); await refresh();
      });
    },
  };
  const onNew = kind => setEditor({ kind });
  function confirmProposal() {
    if (!proposal) return;
    run(async () => {
      await api('/records/batch', { method: 'POST', body: { actions: proposal.actions } });
      setProposal(null); notify('Registros guardados correctamente.'); await refresh();
    });
  }
  return <>
    {user ? <Workspace user={user} view={view} onNavigate={setView} onLogout={logout} busy={busy}>
      {view === 'home' && <Dashboard user={user} records={records} onNew={onNew} onNavigate={setView} {...listProps} />}
      {view === 'tasks' && <Tasks records={records} onNew={onNew} {...listProps} />}
      {view === 'finances' && <Finances records={records} onNew={onNew} {...listProps} />}
      {view === 'assistant' && <Assistant mode={assistantMode} proposal={proposal} busy={busy} onSubmit={submitAssistant} onDiscard={() => setProposal(null)} onConfirm={confirmProposal} />}
    </Workspace> : <Auth mode={authMode} onSubmit={submitAuth} onSwitch={() => setAuthMode(m => m === 'login' ? 'register' : 'login')} busy={busy} />}
    {user && editor && <RecordEditor {...editor} busy={busy} onSave={saveRecord} onClose={() => setEditor(null)} />}
    <div id="toast" role="status" aria-live="polite" className={toast ? 'visible' : ''}>{toast}</div>
  </>;
}
