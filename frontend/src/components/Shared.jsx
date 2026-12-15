import Icon from './Icon.jsx';
import { money, readableDate } from '../utils/format.js';

export function PageHeading({ label, title, description, children }) {
  return <div className="page-heading"><div><span className="eyebrow">{label}</span><h1>{title}</h1><p className="muted">{description}</p></div>{children}</div>;
}
export function Stat({ label, value, description, tone = '' }) {
  return <div className="stat"><span>{label}</span><strong className={tone}>{value}</strong><small>{description}</small></div>;
}
export function RecordList({ records, empty, onEdit, onToggle, onDelete, onDownload, busy }) {
  if (!records.length) return <div className="empty"><Icon name="check" /><p>{empty}</p></div>;
  return records.map(r => <article className="record" key={r.id}>
    <div className={`record-icon ${r.kind}`}><Icon name={r.kind === 'task' ? 'calendar' : 'wallet'} /></div>
    <div className="record-info"><strong className={r.done ? 'completed' : ''}>{r.title}</strong><small>{readableDate(r.date)} {r.time || r.category || ''}</small>{r.receipt && <button type="button" className="text-button receipt-link" disabled={busy} onClick={() => onDownload(r)} title={r.receipt.name}>Descargar comprobante</button>}</div>
    {r.kind === 'task' ? <button className={`icon-button ${r.done ? 'done' : ''}`} disabled={busy} onClick={() => onToggle(r)} aria-label={`${r.done ? 'Reabrir' : 'Completar'} actividad`}><Icon name="check" /></button> : <strong className={`amount ${r.kind}`}>{r.kind === 'income' ? '+' : '−'}{money(r.cents)}</strong>}
    <button className="icon-button" disabled={busy} onClick={() => onEdit(r)} aria-label="Editar"><Icon name="edit" /></button>
    <button className="icon-button" disabled={busy} onClick={() => onDelete(r)} aria-label="Eliminar"><Icon name="trash" /></button>
  </article>);
}
