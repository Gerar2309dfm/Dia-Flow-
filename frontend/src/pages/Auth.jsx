import Icon, { Logo } from '../components/Icon.jsx';
export default function Auth({ mode, onSwitch, onSubmit, busy }) {
  const reg = mode === 'register';
  return <main className="auth-layout">
    <section className="auth-story"><div className="brand"><Logo /></div><div><span className="eyebrow">TU ESPACIO DE TRABAJO</span><h1>Tu día, en orden<span className="dot">.</span></h1><p>Menos tareas repetitivas. Más tiempo para lo importante.</p><div className="story-feature"><Icon name="tasks" /> Organiza actividades y pendientes</div><div className="story-feature"><Icon name="wallet" /> Lleva tus cuentas con claridad</div><div className="story-feature"><Icon name="spark" /> Registra con ayuda de tu asistente</div></div><small className="privacy">© DiaFlow 2026</small></section>
    <section className="auth-side"><div className="auth-card"><div className="brand mobile-brand"><Logo /></div><span className="eyebrow">BIENVENIDO</span><h2>{reg ? 'Crea tu cuenta' : 'Inicia sesión'}</h2><p className="muted">{reg ? 'Empieza a organizar tu jornada.' : 'Todo lo que necesitas para organizar tu trabajo.'}</p>
      <form key={mode} id="auth-form" onSubmit={onSubmit}>{reg && <label>Nombre<input name="name" required maxLength={80} autoComplete="name" placeholder="Tu nombre" /></label>}<label>Correo electrónico<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="tu@correo.com" /></label><label>Contraseña<input name="password" type="password" required minLength={10} maxLength={128} autoComplete={reg ? 'new-password' : 'current-password'} placeholder="Mínimo 10 caracteres" /></label><button className="primary" type="submit" disabled={busy}>{reg ? 'Crear cuenta' : 'Entrar'} <Icon name="arrow" /></button></form>
      <p className="auth-switch">{reg ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'} <button className="text-button" onClick={onSwitch} disabled={busy}>{reg ? 'Inicia sesión' : 'Regístrate'}</button></p></div></section>
  </main>;
}
