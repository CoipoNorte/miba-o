import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Bell, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, Droplets, Info, Menu, RotateCcw, Settings2, ShieldCheck, Sparkles, X } from 'lucide-react';

type Product = 'XINDER' | 'MICOPIROX';
type Routine = { startDate: string | null; completed: string[]; reminderTime: string; remindersEnabled: boolean; lastNotified: string | null };
const initialRoutine: Routine = { startDate: null, completed: [], reminderTime: '09:00', remindersEnabled: false, lastNotified: null };
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const monthFormatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const longFormatter = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
function iso(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function fromISO(value: string) { const [year, month, day] = value.split('-').map(Number); return new Date(year, month - 1, day); }
function addDays(date: Date, amount: number) { const next = new Date(date); next.setDate(next.getDate() + amount); return next; }
function dayDiff(first: Date, second: Date) { return Math.round((Date.UTC(first.getFullYear(), first.getMonth(), first.getDate()) - Date.UTC(second.getFullYear(), second.getMonth(), second.getDate())) / 86400000); }
function productFor(date: Date, startDate: string | null): Product | null {
  if (!startDate || dayDiff(date, fromISO(startDate)) < 0 || dayDiff(date, fromISO(startDate)) >= 56) return null;
  return [0, 2, 4, 6].includes(date.getDay()) ? 'XINDER' : 'MICOPIROX';
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mi-bano-rutina', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('settings');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function loadRoutine(): Promise<Routine> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readonly');
    const request = transaction.objectStore('settings').get('routine');
    request.onsuccess = () => resolve({ ...initialRoutine, ...(request.result || {}) });
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}
async function saveRoutine(routine: Routine): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');
    transaction.objectStore('settings').put(routine, 'routine');
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}
function downloadCalendar(startDate: string, time: string) {
  const start = fromISO(startDate);
  const [hour, minute] = time.split(':');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = Array.from({ length: 56 }, (_, index) => {
    const date = addDays(start, index);
    const product = productFor(date, startDate)!;
    const datePart = iso(date).replace(/-/g, '');
    return ['BEGIN:VEVENT', `UID:mibano-${datePart}@rutina`, `DTSTAMP:${stamp}`,
      `DTSTART:${datePart}T${hour}${minute}00`, 'DURATION:PT1H',
      `SUMMARY:Usar ${product}`, `DESCRIPTION:Rutina capilar Mi Baño - semana ${Math.floor(index / 7) + 1} de 8`,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:Hoy toca ${product}`, 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mi Bano//Rutina capilar//ES', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'mi-bano-tratamiento.ics'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [routine, setRoutine] = useState<Routine>(initialRoutine);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());
  const [selected, setSelected] = useState(iso(new Date()));
  const [month, setMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [modal, setModal] = useState<'start' | 'settings' | 'reset' | null>(null);
  const [startInput, setStartInput] = useState(iso(new Date()));
  const [mobileMenu, setMobileMenu] = useState(false);
  const today = iso(now);
  const previewStart = routine.startDate ?? today;
  const selectedDate = fromISO(selected);
  const selectedProduct = productFor(selectedDate, previewStart);
  const isSelectedDone = routine.completed.includes(selected);
  const elapsed = routine.startDate ? dayDiff(now, fromISO(routine.startDate)) : 0;
  const isFinished = routine.startDate !== null && elapsed >= 56;
  const week = Math.min(8, Math.max(1, Math.floor(elapsed / 7) + 1));
  const progress = Math.round((routine.completed.length / 56) * 100);
  const endDate = routine.startDate ? addDays(fromISO(routine.startDate), 55) : null;

  useEffect(() => {
    loadRoutine().then(data => { setRoutine(data); setLoaded(true); }).catch(() => {
      setError('No se pudo acceder a IndexedDB. Comprueba la configuración de tu navegador.'); setLoaded(true);
    });
  }, []);
  useEffect(() => {
    if (!loaded || error) return;
    saveRoutine(routine).catch(() => setError('No se pudieron guardar los cambios en este navegador.'));
  }, [routine, loaded, error]);
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    if (!loaded || !routine.remindersEnabled || !routine.startDate || !('Notification' in window) || Notification.permission !== 'granted') return;
    const product = productFor(now, routine.startDate);
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (product && currentTime >= routine.reminderTime && routine.lastNotified !== today) {
      new Notification('Tu rutina capilar de hoy', { body: `Hoy toca usar ${product}. Un paso más en tu tratamiento.` });
      setRoutine(previous => ({ ...previous, lastNotified: today }));
    }
  }, [now, loaded, routine, today]);
  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const count = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: count }, (_, index) => addDays(first, index - offset));
  }, [month]);
  const completedToday = routine.completed.includes(today);

  function startTreatment() {
    if (!startInput || startInput > today) return;
    setRoutine({ ...initialRoutine, startDate: startInput, reminderTime: routine.reminderTime, remindersEnabled: routine.remindersEnabled });
    setSelected(today); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setModal(null);
  }
  function toggleCompleted() {
    if (!routine.startDate || !selectedProduct || selected > today) return;
    setRoutine(previous => ({ ...previous, completed: isSelectedDone ? previous.completed.filter(day => day !== selected) : [...previous.completed, selected] }));
  }
  async function toggleReminders() {
    if (routine.remindersEnabled) { setRoutine(previous => ({ ...previous, remindersEnabled: false })); return; }
    if (!('Notification' in window)) { setError('Este navegador no admite notificaciones. Puedes exportar el calendario para recibir avisos.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') setRoutine(previous => ({ ...previous, remindersEnabled: true, lastNotified: today }));
    else setError('No se activaron las notificaciones. Revisa los permisos del navegador o exporta el calendario.');
  }
  function goToday() { setSelected(today); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setMobileMenu(false); }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <button className="brand" onClick={goToday}><span className="brand-mark"><Droplets size={22} strokeWidth={2.4} /></span><span>mi<span className="brand-accent">baño</span><span className="brand-dot">.</span></span></button>
      <div className="sidebar-content">
        <div className="nav-caption">MI ESPACIO</div>
        <button className="nav-item nav-active" onClick={goToday}><CalendarDays size={19} /> Mi calendario</button>
        <button className="nav-item" onClick={() => { setModal('settings'); setMobileMenu(false); }}><Bell size={19} /> Recordatorios</button>
        <div className="sidebar-divider" /><div className="nav-caption">MI TRATAMIENTO</div>
        <div className="sidebar-products">
          <div className="sidebar-product"><span className="product-dot xinder-dot" /><span>Xinder<small>Mar · Jue · Sáb · Dom</small></span></div>
          <div className="sidebar-product"><span className="product-dot micro-dot" /><span>Micopirox<small>Lun · Mié · Vie</small></span></div>
        </div>
      </div>
      <div className="sidebar-bottom"><div className="privacy-note"><ShieldCheck size={19} /><span>Tus datos se guardan solo en este dispositivo.</span></div><div className="sidebar-footer">Hecho para cuidar de ti <span>✳</span></div></div>
    </aside>
    {mobileMenu && <button className="mobile-backdrop" aria-label="Cerrar menú" onClick={() => setMobileMenu(false)} />}
    <main className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" aria-label="Abrir menú" onClick={() => setMobileMenu(true)}><Menu size={21} /></button><span>MI RUTINA CAPILAR</span><span className="topbar-slash">/</span><strong>Calendario</strong></div><button className="topbar-settings" onClick={() => setModal('settings')}><Settings2 size={18} /><span>Configuración</span></button></header>
      <div className="page-content">
        {error && <div className="error-banner" role="alert"><Info size={17} />{error}<button aria-label="Cerrar aviso" onClick={() => setError('')}><X size={17} /></button></div>}
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> TU ESPACIO DE CUIDADO</div><h1>Un día a la vez<span>.</span></h1><p>Tu tratamiento capilar, organizado para que solo tengas que cuidarte.</p></div><div className="heading-date"><CalendarDays size={17} /><span>{longFormatter.format(now)}</span></div></div>
        <section className="treatment-banner" aria-label="Estado del tratamiento"><div className="banner-copy"><div className="banner-eyebrow"><Sparkles size={15} /> {routine.startDate ? (isFinished ? 'TRATAMIENTO FINALIZADO' : `SEMANA ${week} DE 8`) : 'TU NUEVA RUTINA COMIENZA AQUÍ'}</div><h2>{routine.startDate ? (isFinished ? '¡Lo conseguiste!' : 'Vas por buen camino.') : 'Todo empieza con un primer paso.'}</h2><p>{routine.startDate ? (isFinished ? 'Ocho semanas de constancia. Tu cuidado merece celebrarse.' : `${routine.completed.length} de 56 cuidados realizados. Cada día suma.`) : 'Organiza tus lavados durante 8 semanas y sigue tu progreso día a día.'}</p>{routine.startDate ? <div className="banner-progress"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><span>{progress}% completado</span></div> : <button className="banner-button" onClick={() => { setStartInput(today); setModal('start'); }}>Iniciar tratamiento <ArrowRight size={17} /></button>}</div><div className="banner-art" aria-hidden="true"><div className="art-ring art-ring-one" /><div className="art-ring art-ring-two" /><div className="art-bottle art-bottle-back"><div className="bottle-cap" /><div className="bottle-body"><span>mi baño</span><i>MICOPIROX</i></div></div><div className="art-bottle art-bottle-front"><div className="bottle-cap" /><div className="bottle-body"><span>mi baño</span><i>XINDER</i><b>hair care</b></div></div></div></section>
        <div className="section-heading"><div><div className="eyebrow small-eyebrow">PLANIFICACIÓN SIMPLE</div><h2>Tu calendario</h2><p>{routine.startDate ? `Del ${fromISO(routine.startDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} al ${endDate?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Una vista previa de tus próximas 8 semanas.'}</p></div><button className="text-action" onClick={() => routine.startDate ? downloadCalendar(routine.startDate, routine.reminderTime) : setModal('start')}><Download size={17} /> Exportar calendario</button></div>
        <div className="dashboard-grid">
          <section className="calendar-panel" aria-label="Calendario del tratamiento"><div className="calendar-toolbar"><h3>{monthFormatter.format(month)}</h3><div className="calendar-controls"><button className="today-button" onClick={goToday}>Hoy</button><button aria-label="Mes anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={19} /></button><button aria-label="Mes siguiente" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={19} /></button></div></div><div className="calendar-grid">{weekdays.map(day => <div className="weekday" key={day}>{day}</div>)}{calendarDays.map(date => {
            const dateISO = iso(date); const product = productFor(date, previewStart); const done = routine.startDate && routine.completed.includes(dateISO); const outside = date.getMonth() !== month.getMonth();
            return <button key={dateISO} className={`calendar-day ${outside ? 'outside' : ''} ${selected === dateISO ? 'selected-day' : ''} ${today === dateISO ? 'current-day' : ''}`} onClick={() => { setSelected(dateISO); if (outside) setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); }} aria-label={`${longFormatter.format(date)}${product ? `, ${product}` : ''}${done ? ', completado' : ''}`}><span className="day-number">{date.getDate()}</span>{product && <span className={`day-product ${product === 'XINDER' ? 'xinder-label' : 'micro-label'} ${done ? 'done-label' : ''}`}>{done ? <Check size={11} strokeWidth={3} /> : <span className="tiny-dot" />}{product === 'XINDER' ? 'Xinder' : 'Micopirox'}</span>}</button>;
          })}</div><div className="calendar-legend"><span><i className="legend-dot xinder-dot" /> Xinder</span><span><i className="legend-dot micro-dot" /> Micopirox</span><span><CheckCircle2 size={15} /> Completado</span>{!routine.startDate && <em>Vista previa</em>}</div></section>
          <aside className="day-panel"><div className="day-panel-top"><span className="panel-kicker">DÍA SELECCIONADO</span><div className="date-big">{selectedDate.getDate()}<span>{selectedDate.toLocaleDateString('es-ES', { month: 'long' })}</span></div><p>{selectedDate.toLocaleDateString('es-ES', { weekday: 'long' })}</p></div><div className="day-panel-body">{selectedProduct ? <><span className="panel-kicker">TU CUIDADO DE ESTE DÍA</span><div className={`product-symbol ${selectedProduct === 'XINDER' ? 'symbol-xinder' : 'symbol-micro'}`}><Droplets size={24} strokeWidth={1.7} /></div><h3>{selectedProduct === 'XINDER' ? 'Xinder' : 'Micopirox'}</h3><p className="product-description">Es día de usar tu shampoo {selectedProduct === 'XINDER' ? 'Xinder' : 'Micopirox'}.</p>{routine.startDate ? (selected <= today ? <button className={`complete-button ${isSelectedDone ? 'is-complete' : ''}`} onClick={toggleCompleted}>{isSelectedDone ? <><CheckCircle2 size={18} /> Cuidado completado</> : <><Check size={18} /> Marcar como realizado</>}</button> : <div className="future-note"><Clock3 size={16} /> Podrás marcarlo cuando llegue el día.</div>) : <button className="complete-button" onClick={() => { setStartInput(today); setModal('start'); }}>Iniciar tratamiento <ArrowRight size={17} /></button>}</> : <><div className="rest-icon"><Sparkles size={24} /></div><h3>Sin cuidados</h3><p className="product-description">Este día queda fuera de las 8 semanas de tratamiento.</p></>}</div><div className="day-panel-bottom"><Info size={16} /><span>{routine.startDate ? (selected === today ? (completedToday ? '¡Buen trabajo! Hoy ya cumpliste con tu rutina.' : 'Un pequeño hábito hace una gran diferencia.') : 'Sigue tu rutina a tu propio ritmo.') : 'Inicia el tratamiento para guardar tu progreso.'}</span></div></aside>
        </div>
        <div className="bottom-row"><div><span className="bottom-icon"><Bell size={19} /></span><div><strong>Que no se te pase ningún día</strong><p>Activa los avisos o lleva tu rutina a tu calendario favorito.</p></div></div><button onClick={() => setModal('settings')}>Configurar recordatorios <ArrowRight size={17} /></button></div><footer>Mi baño <span>·</span> Un espacio para cuidar de ti, a tu manera.</footer>
      </div>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(null); }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" aria-label="Cerrar" onClick={() => setModal(null)}><X size={20} /></button>
      {modal === 'start' && <><div className="modal-icon"><CalendarDays size={24} /></div><h2 id="modal-title">Comienza tu tratamiento</h2><p>Elige el día en que empiezas. Organizaremos 8 semanas de cuidados, con un shampoo asignado cada día.</p><label className="field-label" htmlFor="start-date">Fecha de inicio</label><input id="start-date" className="field-input" type="date" max={today} value={startInput} onChange={event => setStartInput(event.target.value)} /><div className="modal-plan"><span><i className="legend-dot xinder-dot" /> Xinder <small>Mar, jue, sáb y dom</small></span><span><i className="legend-dot micro-dot" /> Micopirox <small>Lun, mié y vie</small></span></div><button className="modal-primary" disabled={!startInput || startInput > today} onClick={startTreatment}>Empezar mis 8 semanas <ArrowRight size={18} /></button></>}
      {modal === 'settings' && <><div className="modal-icon"><Bell size={24} /></div><h2 id="modal-title">Recordatorios</h2><p>Haz que tu rutina encaje contigo. Configura un aviso diario a la hora que prefieras.</p><label className="field-label" htmlFor="reminder-time">Hora del recordatorio</label><input id="reminder-time" className="field-input" type="time" value={routine.reminderTime} onChange={event => setRoutine(previous => ({ ...previous, reminderTime: event.target.value }))} /><div className="setting-toggle"><div><strong>Notificaciones del navegador</strong><span>Recibe un aviso cuando esta página esté abierta.</span></div><button className={`switch ${routine.remindersEnabled ? 'switch-on' : ''}`} role="switch" aria-checked={routine.remindersEnabled} aria-label="Activar notificaciones" onClick={toggleReminders}><span /></button></div><div className="settings-hint"><Info size={17} /><span>Para avisos incluso con la página cerrada, exporta el calendario e impórtalo en tu app de calendario.</span></div><button className="modal-primary" onClick={() => routine.startDate ? downloadCalendar(routine.startDate, routine.reminderTime) : (setModal('start'), setStartInput(today))}><Download size={18} /> Exportar calendario (.ics)</button>{routine.startDate && <button className="danger-link" onClick={() => setModal('reset')}><RotateCcw size={15} /> Reiniciar tratamiento</button>}</>}
      {modal === 'reset' && <><div className="modal-icon danger-icon"><RotateCcw size={24} /></div><h2 id="modal-title">¿Reiniciar tratamiento?</h2><p>Se eliminarán la fecha de inicio y todos los días marcados como realizados en este navegador. Esta acción no se puede deshacer.</p><div className="modal-actions"><button className="secondary-button" onClick={() => setModal('settings')}>Cancelar</button><button className="reset-button" onClick={() => { setRoutine({ ...initialRoutine, reminderTime: routine.reminderTime, remindersEnabled: routine.remindersEnabled }); setModal(null); }}>Sí, reiniciar</button></div></>}
    </div></div>}
  </div>;
}
