import Icon from '../components/Icon.jsx';
import { PageHeading, Stat, RecordList } from '../components/Shared.jsx';
import { money, totals } from '../utils/format.js';
import { exportCsv } from '../utils/csv.js';
export default function Finances({ records, onNew, ...listProps }) {
  const rows = records.filter(r => r.kind !== 'task');
  const t = totals(rows);
  return <><PageHeading label="REGISTROS" title="Mis cuentas" description="Consulta tus ingresos y gastos registrados."><button className="primary" disabled={listProps.busy} onClick={() => onNew('expense')}><Icon name="plus" /> Nuevo movimiento</button></PageHeading><div className="stats three"><Stat label="Ingresos" value={money(t.income)} description="Todos los registros" tone="positive" /><Stat label="Gastos" value={money(t.expense)} description="Todos los registros" tone="negative" /><Stat label="Balance" value={money(t.income-t.expense)} description="Ingresos menos gastos" /></div><section className="panel"><div className="panel-head"><h2>Historial de movimientos</h2><button className="text-button" disabled={listProps.busy} onClick={() => exportCsv(records)}>Exportar CSV</button></div><RecordList records={rows} empty="Registra tu primer ingreso o gasto." {...listProps} /></section></>;
}
