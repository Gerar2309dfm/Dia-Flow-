import { useEffect, useRef, useState } from 'react';
import { today } from '../utils/format.js';
export default function RecordEditor({ kind, record: r, onSave, onClose, busy }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [file, setFile] = useState(null);
  const task = kind === 'task';
  function submit(e) {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.currentTarget));
    b.kind = task ? 'task' : b.kind;
    if (task) b.done = r?.done || false;
    else {
      b.amount = Number(b.amount);
      delete b.receiptFile;
      if (removeReceipt) b.receipt = null;
    }
    onSave(b, r, file);
  }
  return <dialog ref={ref} className="editor" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}><form id="record-form" onSubmit={submit}><div className="panel-head"><h2>{r ? 'Editar' : 'Nuevo'} {task ? 'actividad' : 'movimiento'}</h2><button type="button" className="quiet" disabled={busy} onClick={onClose} aria-label="Cerrar">✕</button></div>{!task && <label>Tipo<select name="kind" defaultValue={kind}><option value="expense">Gasto</option><option value="income">Ingreso</option></select></label>}<label>Descripción<input name="title" required maxLength={120} defaultValue={r?.title || ''} placeholder="Ej. Compra de material" /></label><label>Fecha<input name="date" type="date" required defaultValue={r?.date || today()} /></label>{task ? <label>Hora (opcional)<input type="time" name="time" defaultValue={r?.time || ''} /></label> : <><label>Monto (MXN)<input name="amount" type="number" step="0.01" min="0.01" max="100000000" required defaultValue={r ? r.cents/100 : ''} /></label><label>Categoría<input name="category" maxLength={50} defaultValue={r?.category || ''} placeholder="General" /></label><div className="receipt-field"><label>Comprobante (opcional)<input name="receiptFile" type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" disabled={busy} onChange={e => { setFile(e.target.files?.[0] || null); setRemoveReceipt(false); }} /></label><small className="muted">PDF, JPG o PNG · Máximo 3 MB</small>{r?.receipt && !file && <div className="receipt-existing"><small>{removeReceipt ? 'Se quitará al guardar.' : r.receipt.name}</small><button type="button" className="text-button" disabled={busy} onClick={() => setRemoveReceipt(v => !v)}>{removeReceipt ? 'Conservar' : 'Quitar'}</button></div>}</div></>}<div className="form-actions"><button type="button" className="quiet" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" className="primary" disabled={busy}>Guardar</button></div></form></dialog>;
}
