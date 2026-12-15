import Icon from '../components/Icon.jsx';
import { PageHeading, RecordList } from '../components/Shared.jsx';
export default function Tasks({ records, onNew, ...listProps }) {
  const rows = records.filter(r => r.kind === 'task').sort((a,b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
  return <><PageHeading label="ORGANIZACIÓN" title="Mis actividades" description="Lleva tus pendientes y fechas en un solo lugar."><button className="primary" disabled={listProps.busy} onClick={() => onNew('task')}><Icon name="plus" /> Nueva actividad</button></PageHeading><section className="panel"><div className="panel-head"><h2>Pendientes y completadas</h2><span className="pill">{rows.filter(r => !r.done).length} pendientes</span></div><RecordList records={rows} empty="Crea tu primera actividad." {...listProps} /></section></>;
}
