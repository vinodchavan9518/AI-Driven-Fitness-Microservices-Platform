import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const day = (n = 0) => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA')
const blank = () => ({ type: 'Running', date: day(), duration: 30, calories: 250, notes: '' })
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))
  .map(b => b.toString(16).padStart(2, '0')).join('')
const PAGES = ['Dashboard', 'Workout Plan', '30-Day Plan', 'Nutrition', 'Workouts', 'AI Insights', 'Progress', 'Notifications', 'Goals', 'Profile']

async function api(path, options) {
  const r = await fetch('/api' + path, options)
  if (!r.ok) throw new Error(r.status)
  const t = await r.text()
  return t ? JSON.parse(t) : null
}

const PLANS = {
  Beginner: [['Full Body Workout', 'Strength', 30, 200, 'Push-ups'], ['Easy Walk', 'Walking', 30, 120, 'Steps']],
  Intermediate: [['Fat Loss Plan', 'HIIT', 30, 300, 'Burpees'], ['Muscle Gain Plan', 'Strength', 45, 320, 'Squats']],
  Advanced: [['Power HIIT', 'HIIT', 40, 450, 'Burpees'], ['Long Run', 'Running', 60, 600, 'Laps']]
}

function Tracker({ plan: [name, type, minutes, kcal, move], onBack, onFinish }) {
  const [sec, setSec] = useState(0)
  const [reps, setReps] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setSec(x => x + 1), 1000)
    return () => clearInterval(t)
  }, [paused])
  const two = n => String(n).padStart(2, '0')
  const burned = Math.round(sec / 60 * kcal / minutes)
  return (
    <section className="card center">
      <div className="row"><button className="link" onClick={onBack}>← Back</button><b>{name}</b></div>
      <div className="timer">{two(Math.floor(sec / 3600))}:{two(Math.floor(sec / 60) % 60)}:{two(sec % 60)}</div>
      <h3>{move}: {reps} reps</h3>
      <p>About {burned} kcal (estimate)</p>
      <button onClick={() => setReps(reps + 1)}>+1 Rep</button>{' '}
      <button onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>{' '}
      <button onClick={() => onFinish({ type, date: day(), duration: Math.max(1, Math.round(sec / 60)), calories: burned, notes: `${name}, ${reps} reps` })}>Finish and save</button>
    </section>
  )
}

const HELP = {
  Dashboard: 'Your week at a glance: calories, workouts, time and streak.',
  'Workout Plan': 'Pick a level, press Start Workout, then Finish and save.',
  '30-Day Plan': 'Set your wake-up time and tick each day you finish.',
  Nutrition: 'Add each meal to track today’s calories.',
  Workouts: 'Add a workout by hand or delete an old one.',
  'AI Insights': 'Get a tip about your latest workout.',
  Goals: 'See how close you are to your weekly goals.',
  Progress: 'Track your weight and BMI.',
  Notifications: 'Reminders for today.',
  Profile: 'Set your goal and height.'
}

function Nutrition({ email }) {
  const key = 'fitai-meals-' + email
  const [meals, setMeals] = useState(() => read(key, []))
  const [name, setName] = useState('')
  const [kcal, setKcal] = useState('')
  const keep = next => { write(key, next); setMeals(next) }
  const today = meals.filter(m => m.date === day())
  const total = today.reduce((a, m) => a + m.kcal, 0)
  const addMeal = e => {
    e.preventDefault()
    keep([...meals, { id: Date.now(), name, kcal: +kcal, date: day() }])
    setName(''); setKcal('')
  }
  return (
    <>
      <img className="food" src={import.meta.env.BASE_URL + "food.jpg"} alt="Oats, eggs, chicken, banana and protein shake" />
      <section className="card center">
        <h3>Today’s calories eaten</h3>
        <div className="timer">{total}</div>
        <progress value={total} max="2000" /><small>of 2000 kcal (example target)</small>
      </section>
      <form className="card" onSubmit={addMeal}>
        <label>Meal<input required value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Calories<input type="number" min="0" max="5000" required value={kcal} onChange={e => setKcal(e.target.value)} /></label>
        <button>Add Meal</button>
      </form>
      <section className="card">
        <h3>Meal log</h3>
        {today.length === 0 && <p>No meals yet today.</p>}
        {today.map(m => (
          <div className="row line" key={m.id}><b>{m.name}</b><span>{m.kcal} kcal <button className="plain" onClick={() => keep(meals.filter(x => x.id !== m.id))}>Delete</button></span></div>
        ))}
      </section>
    </>
  )
}

// each pose: head [x, y] and body lines
const HOWTO = [
  ['Squat', 'Feet shoulder-width apart. Push hips back, chest up, heels down, then stand.',
    [[60, 18], 'M60 26V65L48 112M60 65L72 112M60 38L90 45'], [[68, 38], 'M64 46L46 80L76 82L68 112M62 52L100 52']],
  ['Push-up', 'Hands under shoulders, body straight. Lower your chest, then push up.',
    [[98, 62], 'M90 68L14 108M84 72L86 110'], [[100, 90], 'M91 93L14 108M84 95L68 88L86 110']],
  ['Lunge', 'Step forward and bend both knees. Keep your back upright, then push back.',
    [[60, 18], 'M60 26V65L55 112M60 65L66 112'], [[60, 32], 'M60 40V76L86 78V112M60 76L44 102L20 112']]
]

function HowTo() {
  return (
    <>
      <h3>How to do it</h3>
      {HOWTO.map(([name, text, ...poses]) => (
        <section className="card" key={name}>
          <b>{name}</b>
          <div className="poses">
            {poses.map(([[x, y], d], i) => (
              <figure key={i}>
                <svg viewBox="0 0 120 120" role="img" aria-label={`${name} step ${i + 1}`}>
                  <circle cx={x} cy={y} r="8" /><path d={d} /><path d="M5 116H115" />
                </svg>
                <figcaption>{i ? '2. Lower' : '1. Start'}</figcaption>
              </figure>
            ))}
          </div>
          <p>{text}</p>
        </section>
      ))}
    </>
  )
}

const WEEK = [['Run/walk', 'Jog 1 min, walk 2 min, repeat'], ['Full body', 'Squats, push-ups, lunges: 3 rounds'],
  ['Brisk walk', 'Walk at a fast, comfortable pace'], ['Core', 'Plank and crunches: 3 rounds'],
  ['Run/walk', 'Jog 2 min, walk 2 min, repeat'], ['Full body', 'Squats, push-ups, lunges: 3 rounds'], ['Rest', 'Light stretching only']]
const STEPS = [[0, 'Wake up and drink water'], [10, 'Warm up'], [20, 'Today’s workout'], [50, 'Cool down and stretch'], [60, 'Breakfast']]

function MonthPlan({ email }) {
  const key = 'fitai-month-' + email
  const [plan, setPlan] = useState(() => read(key, { wake: '06:00', done: [], own: [] }))
  const [item, setItem] = useState('')
  const keep = change => { const next = { ...plan, ...change }; write(key, next); setPlan(next) }
  const time = add => {
    const [h, m] = plan.wake.split(':').map(Number)
    const t = (h * 60 + m + add) % 1440
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
  }
  const toggle = d => keep({ done: plan.done.includes(d) ? plan.done.filter(x => x !== d) : [...plan.done, d] })
  return (
    <>
      <section className="card">
        <label>Wake-up time<input type="time" value={plan.wake} onChange={e => e.target.value && keep({ wake: e.target.value })} /></label>
        <h3>Morning schedule</h3>
        {STEPS.map(([add, t]) => <div className="row line" key={t}><span>{t}</span><b>{time(add)}</b></div>)}
      </section>
      <form className="card" onSubmit={e => { e.preventDefault(); keep({ own: [...plan.own, item] }); setItem('') }}>
        <label>Add to my list<input required value={item} onChange={e => setItem(e.target.value)} /></label>
        <button>Add</button>
        {plan.own.map((t, i) => <div className="row line" key={i}>{t}<button type="button" className="plain" onClick={() => keep({ own: plan.own.filter((_, j) => j !== i) })}>Delete</button></div>)}
      </form>
      <section className="card">
        <h3>30 days: {plan.done.length} done</h3>
        <progress value={plan.done.length} max="30" />
        {Array.from({ length: 30 }, (_, i) => (
          <label className="day" key={i}>
            <input type="checkbox" checked={plan.done.includes(i)} onChange={() => toggle(i)} />
            <span><b>Day {i + 1}: {WEEK[i % 7][0]}</b><br />{WEEK[i % 7][1]}</span>
          </label>
        ))}
      </section>
    </>
  )
}

const TIPS = {
  'Stay fit': ['Mix 3 strength and 2 cardio days.', 'Fill half your plate with vegetables and fruit.'],
  'Lose weight': ['Add brisk walks between strength days.', 'Choose water over sugary drinks and include protein.'],
  'Build muscle': ['Train strength 3 days and rest between them.', 'Include protein in every meal, such as eggs, dal or paneer.']
}

function Body({ email, view }) {
  const key = 'fitai-body-' + email
  const [body, setBody] = useState(() => read(key, { height: '', goal: 'Stay fit', weights: [] }))
  const [weight, setWeight] = useState('')
  const keep = change => { const next = { ...body, ...change }; write(key, next); setBody(next) }
  const last = body.weights.at(-1)
  const bmi = last && body.height ? (last.kg / (body.height / 100) ** 2).toFixed(1) : null
  if (view === 'Suggestions') return (
    <section className="card ai"><h3>For your goal: {body.goal}</h3>
      <p><b>Workout:</b> {TIPS[body.goal][0]}</p><p><b>Diet:</b> {TIPS[body.goal][1]}</p>
      <small>General tips. Change your goal in Profile.</small></section>
  )
  if (view === 'Profile') return (
    <section className="card">
      <label>Fitness goal<select value={body.goal} onChange={e => keep({ goal: e.target.value })}>
        {Object.keys(TIPS).map(g => <option key={g}>{g}</option>)}</select></label>
      <label>Height (cm)<input type="number" value={body.height} onChange={e => keep({ height: e.target.value })} /></label>
    </section>
  )
  return (
    <>
      <form className="card" onSubmit={e => { e.preventDefault(); keep({ weights: [...body.weights.filter(w => w.date !== day()), { date: day(), kg: +weight }] }); setWeight('') }}>
        <label>Today’s weight (kg)<input type="number" step="0.1" min="20" max="300" required value={weight} onChange={e => setWeight(e.target.value)} /></label>
        <button>Save weight</button>
      </form>
      <section className="card">
        <h3>BMI: {bmi || 'add height in Profile and save your weight'}</h3>
        {body.weights.slice(-14).map(w => <div className="row line" key={w.date}><span>{w.date}</span><b>{w.kg} kg</b></div>)}
      </section>
    </>
  )
}

function Watch() {
  const [bpm, setBpm] = useState(null)
  const [status, setStatus] = useState('Not connected')
  const connect = async all => {
    if (!navigator.bluetooth) return setStatus('Use Chrome or Edge on a device with Bluetooth.')
    try {
      const device = await navigator.bluetooth.requestDevice(all ? { acceptAllDevices: true, optionalServices: ['heart_rate'] } : { filters: [{ services: ['heart_rate'] }] })
      device.addEventListener('gattserverdisconnected', () => { setBpm(null); setStatus('Disconnected') })
      setStatus('Connecting…')
      const server = await device.gatt.connect()
      const service = await server.getPrimaryService('heart_rate')
      const c = await service.getCharacteristic('heart_rate_measurement')
      c.addEventListener('characteristicvaluechanged', e => {
        const v = e.target.value
        setBpm(v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1))
      })
      await c.startNotifications()
      setStatus('Connected to ' + (device.name || 'watch'))
    } catch {
      setStatus('Could not connect. Check the steps below and try again.')
    }
  }
  return (
    <section className="card">
      <h3>❤️ Watch heart rate: {bpm ? bpm + ' bpm' : '--'}</h3>
      <button onClick={() => connect(false)}>Connect Watch</button>{' '}<button onClick={() => connect(true)}>Scan All Devices</button> <small>{status}</small>
      <ol>
        <li>Turn on Bluetooth on your PC.</li>
        <li>On your watch, turn on “broadcast heart rate” (if it has this).</li>
        <li>Click Connect Watch, choose your watch and click Pair.</li>
      </ol>
    </section>
  )
}

function App({ email, onLogout }) {
  const [page, setPage] = useState('Dashboard')
  const [level, setLevel] = useState('Beginner')
  const [active, setActive] = useState(null)
  const [list, setList] = useState([])
  const [local, setLocal] = useState(false)
  const key = 'fitai-workouts-' + email
  const keep = next => { write(key, next); setList(next) }
  const [form, setForm] = useState(blank)
  const [insight, setInsight] = useState('')
  const [error, setError] = useState('')

  const load = () => api('/workouts').then(d => { setList(d); setLocal(false) })
    .catch(() => { setList(read(key, [])); setLocal(true) })
  useEffect(() => { load() }, [])

  const fail = () => setError('Something went wrong. Check the backend.')
  const set = k => e => setForm({ ...form, [k]: e.target.value })
  const add = (w, done) => {
    setError('')
    if (local) {
      keep([{ ...w, id: Date.now(), duration: +w.duration, calories: +w.calories }, ...list].sort((a, b) => b.date.localeCompare(a.date)))
      return done()
    }
    api('/workouts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(w) })
      .then(() => { done(); load() }).catch(fail)
  }
  const save = e => { e.preventDefault(); add(form, () => setForm(blank())) }
  const remove = id => local ? keep(list.filter(w => w.id !== id))
    : api('/workouts/' + id, { method: 'DELETE' }).then(load).catch(fail)
  const ask = () => {
    setInsight('Thinking…')
    api('/insight').then(d => setInsight(d.text)).catch(() => setInsight('AI service is not running.'))
  }

  const week = list.filter(w => w.date >= day(6) && w.date <= day())
  const sum = k => week.reduce((a, w) => a + w[k], 0)
  const goals = [
    ['Workouts per week', week.length, 5],
    ['Calories burned', sum('calories'), 3000],
    ['Active minutes', sum('duration'), 300],
    ['Strength sessions', week.filter(w => w.type === 'Strength').length, 3]]
  let streak = 0
  while (list.some(w => w.date === day(streak))) streak++
  const pct = (v, g) => Math.min(100, Math.round(v / g * 100))
  const bars = [6, 5, 4, 3, 2, 1, 0].map(n => ({
    name: new Date(Date.now() - n * 864e5).toLocaleDateString('en-GB', { weekday: 'short' }),
    value: week.filter(w => w.date === day(n)).reduce((a, w) => a + w.calories, 0)
  }))
  const max = Math.max(1, ...bars.map(b => b.value))

  const table = (
    <section className="card scroll">
      <h3>Recent workouts</h3>
      <table>
        <thead><tr><th>Workout</th><th>Duration</th><th>Calories</th><th>Date</th><th></th></tr></thead>
        <tbody>
          {list.slice(0, page === 'Dashboard' ? 5 : 50).map(w => (
            <tr key={w.id}><td><b>{w.type}</b></td><td>{w.duration} min</td><td>{w.calories} kcal</td><td>{w.date}</td>
              <td>{page === 'Workouts' && <button className="plain" onClick={() => remove(w.id)}>Delete</button>}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  )
  const ai = (
    <section className="card ai">
      <h3>AI workout insights</h3>
      <p>{insight || 'Click the button to get the latest tip.'}</p>
      <button onClick={ask}>Get AI insight</button>
    </section>
  )

  return (
    <div className="shell">
      <nav>
        <div className="logo">🏋️ FitAI</div>
        {PAGES.map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => { setPage(p); setActive(null) }}>{p}</button>)}
        <button onClick={onLogout}>Logout</button>
      </nav>
      <main>
        <header className="card">
          <h2>{page === 'Dashboard' ? 'Welcome back, ' + email.split('@')[0] : page}</h2>
          <small className="help">{HELP[page]}</small>
          {local && <span className="tag">Saved in this browser (backend not running)</span>}
        </header>
        {error && <p className="error">{error}</p>}
        {page === 'Dashboard' && <>
          <div className="stats">
            {[['🔥', 'Calories burned', sum('calories')], ['🏋️', 'Workouts', week.length],
              ['🕒', 'Workout time', sum('duration') + ' min'], ['🏆', 'Streak days', streak]].map(([icon, n, v]) => (
              <div className="card" key={n}><em>{icon}</em><strong>{v}</strong>{n}</div>
            ))}
          </div>
          <Watch />
          <div className="three">
            <section className="card center">
              <h3>Your progress</h3>
              <div className="ring" style={{ '--p': pct(sum('calories'), 3000) + '%' }}><span><b>{pct(sum('calories'), 3000)}%</b>of calorie goal</span></div>
              <button onClick={() => setPage('Goals')}>View details</button>
            </section>
            <section className="card">
              <h3>Weekly activity (kcal)</h3>
              <div className="chart">
                {bars.map(b => <div key={b.name}><b>{b.value || ''}</b><i style={{ height: b.value / max * 100 }} />{b.name}</div>)}
              </div>
            </section>
            <section className="card ai">
              <h3>AI recommendation</h3>
              <p>{insight || 'Get a tip based on your latest workout.'}</p>
              <button onClick={ask}>Get AI insight</button>{' '}
              <button onClick={() => setPage('Workouts')}>Add workout</button>
            </section>
          </div>
          {table}
        </>}
        {page === 'Workout Plan' && (active
          ? <Tracker plan={active} onBack={() => setActive(null)} onFinish={w => add(w, () => { setActive(null); setPage('Workouts') })} />
          : <>
            <div className="row left">
              {Object.keys(PLANS).map(l => <button key={l} className={l === level ? '' : 'link'} onClick={() => setLevel(l)}>{l}</button>)}
            </div>
            {PLANS[level].map(plan => (
              <section className="card row" key={plan[0]}>
                <div><b>{plan[0]}</b><br /><small>{plan[2]} min | {plan[3]} kcal</small></div>
                <button onClick={() => setActive(plan)}>Start Workout</button>
              </section>
            ))}
            <HowTo />
          </>)}
        {page === '30-Day Plan' && <MonthPlan email={email} />}
        {page === 'Nutrition' && <Nutrition email={email} />}
        {page === 'Workouts' && <>
          <form className="card" onSubmit={save}>
            <label>Workout type<select value={form.type} onChange={set('type')}>
              {['Running', 'Cycling', 'Strength', 'Yoga', 'HIIT', 'Walking'].map(t => <option key={t}>{t}</option>)}
            </select></label>
            <label>Date<input type="date" required value={form.date} onChange={set('date')} /></label>
            <label>Duration (min)<input type="number" min="1" max="1440" required value={form.duration} onChange={set('duration')} /></label>
            <label>Calories burned<input type="number" min="0" max="10000" required value={form.calories} onChange={set('calories')} /></label>
            <label>Notes<input maxLength="200" value={form.notes} onChange={set('notes')} /></label>
            <button>Save workout</button>
          </form>
          {table}
        </>}
        {page === 'AI Insights' && <div className="two"><section className="card center"><img className="robot" src={import.meta.env.BASE_URL + "coach.jpg"} alt="AI coach robot" /><h3>Your AI Coach</h3></section>{ai}</div>}
        {page === 'Goals' && goals.map(([n, v, g]) => (
          <section className="card" key={n}>
            <div className="row"><b>{n}</b><span>{v} of {g}</span></div>
            <progress value={v} max={g} />
            <small>{pct(v, g)}% complete</small>
          </section>
        ))}
        {page === 'Progress' && <Body email={email} view="Progress" />}
        {page === 'AI Insights' && <Body email={email} view="Suggestions" />}
        {page === 'Notifications' && <section className="card">
          {!list.some(w => w.date === day()) && <p>🏋️ You have not saved a workout today.</p>}
          {streak > 0 && <p>🏆 You are on a {streak}-day streak.</p>}
          {week.length >= 5 && <p>⭐ Weekly workout goal reached.</p>}
          {list.some(w => w.date === day()) && <p>✅ Today’s workout is saved.</p>}
        </section>}
        {page === 'Profile' && <Body email={email} view="Profile" />}
        {page === 'Profile' && <section className="card"><p>{email}</p><button onClick={onLogout}>Sign out</button></section>}
      </main>
    </div>
  )
}

function Landing({ onStart }) {
  const go = id => document.getElementById(id).scrollIntoView({ behavior: 'smooth' })
  return (
    <div className="land">
      <header id="home">
        <b className="brand">🏋️ FitAI</b>
        <div className="links">
          {[['home', 'Home'], ['features', 'Features'], ['how', 'How to use'], ['about', 'About']].map(([id, t]) => (
            <button className="link" key={id} onClick={() => go(id)}>{t}</button>
          ))}
        </div>
        <button onClick={() => onStart(false)}>Login</button>
      </header>
      <section className="banner">
        <div>
          <h1>Smarter Fitness.<br /><span>Healthier You.</span></h1>
          <p>AI workout tips, ready-made plans and<br />progress tracking.</p>
          <button onClick={() => onStart(true)}>Get Started →</button>
          <button className="outline" onClick={() => go('features')}>Learn More</button>
        </div>
        <img src={import.meta.env.BASE_URL + "landing.jpg"} alt="Woman jogging and checking her watch" />
      </section>
      <section className="icons" id="features">
        {[['🤖', 'AI Coach'], ['📈', 'Track Progress'], ['🥗', 'Nutrition Log'], ['🎯', 'Weekly Goals']].map(([i, t]) => (
          <div key={t}><em>{i}</em>{t}</div>
        ))}
      </section>
      <section className="coach">
        <div>
          <h2>Meet your <span>AI Coach</span></h2>
          <p>Save a workout and get a short tip about it.</p>
          <button onClick={() => onStart(true)}>Try it</button>
        </div>
        <img className="robot" src="/coach.jpg" alt="AI coach robot" />
      </section>
      <h2 className="title" id="how">How to use FitAI</h2>
      <section className="features">
        {['Create your account', 'Choose a workout plan', 'Finish and save it', 'Check your dashboard'].map((t, i) => (
          <div className="card" key={t}><em>{i + 1}</em>{t}</div>
        ))}
      </section>
      <footer id="about">FitAI helps you record workouts and meals and see your weekly progress.</footer>
    </div>
  )
}

function Login({ onLogin, signup, onBack }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isNew, setIsNew] = useState(signup)
  const [message, setMessage] = useState('')
  const submit = async e => {
    e.preventDefault()
    const id = email.trim().toLowerCase()
    const users = read('fitai-users', {})
    const code = await hash(id + password)
    if (isNew) {
      if (users[id]) return setMessage('Account already exists. Sign in.')
      write('fitai-users', { ...users, [id]: code })
    } else if (users[id] !== code) return setMessage('Wrong email or password. New here? Create an account.')
    onLogin(id)
  }
  return (
    <div className="login">
      <div className="hero">
        <button className="link logo" onClick={onBack}>🏋️ FitAI</button>
        <img className="figure" src={import.meta.env.BASE_URL + "runner.jpg"} alt="Man running" />
      </div>
      <div className="panel">
        <form className="box" onSubmit={submit}>
          <h2>{isNew ? 'Create your account' : 'Welcome Back!'}</h2>
          <div className="tabs">
            {[false, true].map(v => <button type="button" key={String(v)} className={v === isNew ? 'on' : ''}
              onClick={() => { setIsNew(v); setMessage('') }}>{v ? 'Sign Up' : 'Login'}</button>)}
          </div>
          <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" required minLength="6" value={password} onChange={e => setPassword(e.target.value)} /></label>
          {message && <small className="error">{message}</small>}
          <button>{isNew ? 'Sign Up' : 'Login'}</button>
        </form>
      </div>
    </div>
  )
}

function Root() {
  const [email, setEmail] = useState('')
  const [signup, setSignup] = useState(null)
  if (email) return <App email={email} onLogout={() => { setEmail(''); setSignup(null) }} />
  if (signup === null) return <Landing onStart={setSignup} />
  return <Login onLogin={setEmail} signup={signup} onBack={() => setSignup(null)} />
}

createRoot(document.getElementById('root')).render(<Root />)
