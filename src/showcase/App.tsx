import { AvailabilityGrid, Clock, Countdown, DateTimePicker, DigitalClock, DurationInput, EventCalendar, Gantt, RelativeTime, Stopwatch, Timer, WeekStrip, type CalEvent } from '../ds';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Accordion, AreaChart, BarChart, BoxPlot, BubbleChart, BulletChart, CalendarHeatmap, CandlestickChart, DonutChart, FunnelChart, Gauge, Heatmap, Histogram, LineChart, PieChart, RadarChart, RadialProgress, RankList, ScatterChart, SegmentedBar, Sparkline, StatTile, Treemap, WaterfallChart, Alert, AnimatedNumber, Avatar, AvatarGroup, Badge, Breadcrumb, Button, ButtonGroup, Calendar, Card, Checkbox, Chip, Choice, ChoiceList, Combobox, CommandPalette, ContinueBar,
  DateField, DatePicker, DateRangePicker, Divider, Drawer, Dropzone, EmptyState, FeedbackBar, Field, Icon, IconButton, Input, Kbd, MasteryBar, Menu, Modal, NumberInput, OTPInput,
  PasswordInput, PathMap, PathNode, PathSection, Pagination, Popover, Progress, Radio, RadioGroup, SearchInput, Segmented, Select, Skeleton, Slider, Spinner, Stat, Stepper, Switch, Table, Tabs,
  Tag, TagInput, Textarea, TimeField, Ticks, Timeline, ToastProvider, ToggleButton, Tooltip, TopBar, UmlautBar, useToast, type DateRange, type Tone, type TickState,
} from '../ds';

const ACCENTS: Array<[Tone, number]> = [['rose', 5], ['red', 22], ['clay', 40], ['orange', 55], ['amber', 72], ['yellow', 95], ['olive', 112], ['lime', 130], ['green', 148], ['jade', 172], ['teal', 192], ['cyan', 210], ['sky', 224], ['azure', 236], ['blue', 259], ['indigo', 272], ['violet', 286], ['plum', 322], ['magenta', 345], ['slate', 255]];
const SECTIONS = ['Foundations', 'Buttons', 'Inputs', 'Selects', 'Date & time', 'Calendar & time', 'Choice controls', 'Sliders', 'Feedback', 'Overlays', 'Navigation', 'Data display', 'Charts', 'Path', 'In context'];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-');

function Section({ n, title, note, children }: { n: number; title: string; note?: string; children: ReactNode }) {
  return <section className="sc-sec" id={slug(title)} data-sec><header><span className="n">{String(n).padStart(2, '0')}</span><h2>{title}</h2>{note && <span className="note">{note}</span>}</header>{children}</section>;
}
const Demo = ({ label, children, className }: { label?: string; children: ReactNode; className?: string }) => <div className={'sc-demo ' + (className ?? '')}>{label && <span className="v-label">{label}</span>}{children}</div>;
const Row = ({ children }: { children: ReactNode }) => <div className="sc-row">{children}</div>;

export function App() {
  const [accent, setAccent] = useState<Tone>('cyan');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [cmd, setCmd] = useState(false);
  const [on, setOn] = useState(SECTIONS[0]);
  useEffect(() => { document.documentElement.dataset.accent = accent; }, [accent]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((c) => !c); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setOn(SECTIONS.find((s) => slug(s) === e.target.id)!)), { rootMargin: '-80px 0px -70% 0px' });
    document.querySelectorAll('[data-sec]').forEach((s) => io.observe(s)); return () => io.disconnect();
  }, []);
  return (
    <ToastProvider>
      <TopBar brand="Vellum" sub="design system" items={['Components', 'Tokens', 'Motion']} active="Components"
        right={<div className="sc-theme">
          <Tooltip label="Command palette" shortcut="⌘K"><IconButton icon="command" label="Command palette" onClick={() => setCmd(true)} /></Tooltip>
          <Segmented size="sm" value={theme} onChange={setTheme} aria-label="Theme" options={[{ value: 'light', label: <Icon name="sun" size={14} /> }, { value: 'dark', label: <Icon name="moon" size={14} /> }]} />
        </div>} />
      <div className="sc">
        <aside className="sc-side">{SECTIONS.map((s, i) => <a key={s} href={'#' + slug(s)} data-on={on === s || undefined}><span>{String(i + 1).padStart(2, '0')}</span>{s}</a>)}</aside>
        <main className="sc-main">
          <div className="sc-hero">
            <h1>Ink on paper, <em>one accent</em> at a time.</h1>
            <p>Vellum is a square, hairline-ruled React component system. Twenty accents share one lightness and chroma — pick any and every control re-tints, in light or dark.</p>
          </div>
          <Foundations accent={accent} setAccent={setAccent} />
          <Buttons /><Inputs /><Selects /><DateTime /><TimeSec /><Choices /><Sliders /><Feedback /><Overlays openCmd={() => setCmd(true)} /><Navigation /><Data /><ChartsSec /><PathSec /><Context />
          <div className="sc-foot">Vellum · React 18 · zero runtime dependencies · all motion respects prefers-reduced-motion</div>
        </main>
      </div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} commands={[
        ...ACCENTS.map(([a]) => ({ id: a, label: `Accent: ${a}`, group: 'Accent', icon: 'sparkle' as const, run: () => setAccent(a) })),
        { id: 'l', label: 'Light theme', group: 'Theme', icon: 'sun', run: () => setTheme('light') }, { id: 'd', label: 'Dark theme', group: 'Theme', icon: 'moon', run: () => setTheme('dark') },
      ]} />
    </ToastProvider>
  );
}

/* ---------------------------------------------------------------------- 1 */
function Foundations({ accent, setAccent }: { accent: Tone; setAccent: (t: Tone) => void }) {
  const [go, setGo] = useState(false);
  const eases: Array<[string, string]> = [['--ease · default', 'cubic-bezier(.2,.8,.2,1)'], ['--ease-in-out · travel', 'cubic-bezier(.65,0,.35,1)'], ['--ease-spring · pop', 'cubic-bezier(.34,1.56,.64,1)'], ['linear', 'linear']];
  return (
    <Section n={1} title="Foundations" note="oklch(.60 .066 h) · same lightness + chroma, twenty hues">
      <Demo label="Accent — click to retheme everything on this page">
        <div className="sc-swatches">{ACCENTS.map(([a, h]) => (
          <button key={a} type="button" data-accent={a} aria-pressed={accent === a} className="sc-sw" onClick={() => setAccent(a)}><div className="chips"><i /><i /><i /><i /></div><div className="meta">{a}<span>{h}°</span></div></button>
        ))}</div>
      </Demo>
      <div className="sc-grid g2" style={{ marginTop: 24 }}>
        <Demo label="Neutrals"><div className="sc-neutral">{[['paper', 'var(--paper)'], ['50', 'var(--g-50)'], ['100', 'var(--g-100)'], ['200', 'var(--g-200)'], ['300', 'var(--g-300)'], ['400', 'var(--g-400)'], ['500', 'var(--g-500)'], ['600', 'var(--g-600)'], ['800', 'var(--g-800)'], ['ink', 'var(--ink)']].map(([n, c], i) => <div key={n} style={{ background: c, color: i > 5 ? 'var(--paper)' : 'var(--ink)' }}>{n}</div>)}</div>
          <span className="v-label" style={{ display: 'block', margin: '18px 0 10px' }}>Semantic — same brightness, fixed hue</span>
          <Row><Tag tone="green" dot>correct</Tag><Tag tone="red" dot>wrong</Tag><Tag tone="warn" dot>warning</Tag><Tag tone="accent" dot>current</Tag><Tag dot>neutral</Tag></Row>
        </Demo>
        <Demo label="Type">
          <div className="sc-prompt">die Zunahme</div><div className="sc-sent" style={{ marginBottom: 8 }}>Die Mieten sind deutlich gestiegen.</div>
          <div className="sc-kv"><span className="k">SERIF</span><span>Source Serif 4 — the language being learned</span></div>
          <div className="sc-kv"><span className="k">SANS</span><span>IBM Plex Sans — interface &amp; meanings</span></div>
          <div className="sc-kv"><span className="k">MONO</span><span className="v-mono" style={{ fontSize: 13 }}>IBM Plex Mono — labels, numbers, 0.82 s</span></div>
        </Demo>
      </div>
      <Demo label="Motion — press to compare curves" className="">
        <div style={{ marginTop: 6 }}><Button size="sm" icon="play" onClick={() => { setGo(false); requestAnimationFrame(() => requestAnimationFrame(() => setGo(true))); }}>Play</Button></div>
        <div style={{ marginTop: 12 }}>{eases.map(([n, c]) => <div key={n} className="sc-ease" data-go={go || undefined} style={{ ['--c' as any]: c }}><b>{n}</b><i /></div>)}</div>
      </Demo>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 2 */
function Buttons() {
  const [load, setLoad] = useState(false);
  const [p, setP] = useState(true);
  return (
    <Section n={2} title="Buttons" note="hover: fills sweep, primary + accent lift 1px">
      <div className="sc-grid g2">
        <Demo label="Variants"><Row><Button variant="primary">Continue</Button><Button variant="accent">Start set</Button><Button>Retake</Button><Button variant="soft">Soft</Button><Button variant="ghost">Back</Button><Button variant="danger">Reset</Button><Button variant="link">Link style</Button><Button disabled>Locked</Button></Row>
          <span className="v-label">Sizes</span><Row><Button size="xs">Tiny</Button><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg" variant="accent">Large</Button></Row>
          <span className="v-label">Icons &amp; keys</span><Row><Button variant="primary" icon="play">Start</Button><Button iconRight="arrowRight" variant="accent">Next</Button><Button icon="download">Export</Button><Button variant="primary" kbd="⏎">Check</Button></Row></Demo>
        <Demo label="Tones — outline, soft, ghost take any accent"><Row>{(['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'indigo', 'violet', 'magenta', 'slate'] as Tone[]).map((t) => <Button key={t} tone={t} size="sm">{t}</Button>)}</Row>
          <Row><div style={{ height: 10 }} /></Row><Row>{(['rose', 'olive', 'teal', 'violet'] as Tone[]).map((t) => <Button key={t} tone={t} variant="soft" size="sm">{t}</Button>)}{(['rose', 'olive', 'teal', 'violet'] as Tone[]).map((t) => <Button key={t} tone={t} variant="accent" size="sm">{t}</Button>)}</Row>
          <span className="v-label">States</span><Row><Button variant="primary" loading={load} onClick={() => { setLoad(true); setTimeout(() => setLoad(false), 1800); }}>{load ? 'Saving' : 'Click to load'}</Button><Button loading>Loading</Button><Button variant="accent" loading>Loading</Button></Row>
          <span className="v-label">Icon buttons</span><Row><IconButton icon="settings" label="Settings" /><IconButton icon="bell" label="Alerts" variant="outline" /><IconButton icon="heart" label="Like" variant="outline" active={p} onClick={() => setP(!p)} /><IconButton icon="trash" label="Delete" variant="danger" /><IconButton icon="plus" label="Add" variant="accent" /></Row>
          <span className="v-label">Group</span><ButtonGroup><Button>Day</Button><Button>Week</Button><Button>Month</Button></ButtonGroup></Demo>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 3 */
function Inputs() {
  const ref = useRef<HTMLInputElement>(null);
  const [v, setV] = useState('die Zunahme'); const [email, setEmail] = useState('anna@');
  const [tags, setTags] = useState(['Verben', 'B1']); const [otp, setOtp] = useState('');
  const bad = !/^\S+@\S+\.\S+$/.test(email);
  return (
    <Section n={3} title="Inputs" note="hover tints the border, focus adds an even halo">
      <div className="sc-grid g2">
        <Demo className="sc-stack">
          <Field label="Text" hint="Hint text sits under the field."><Input placeholder="Deutsch…" /></Field>
          <Field label="Email" required error={bad ? 'Enter a valid address' : undefined}><Input value={email} onChange={(e) => setEmail(e.target.value)} status={bad ? 'bad' : 'ok'} leading="mail" clearable onClear={() => setEmail('')} /></Field>
          <Field label="Prefix / suffix"><Input prefix="https://" suffix=".com" placeholder="vellum" /></Field>
          <Field label="Loading"><Input loading defaultValue="Checking…" /></Field>
          <Field label="Disabled"><Input disabled defaultValue="Not editable" /></Field>
          <Field label="Sizes"><div className="sc-stack" style={{ gap: 8 }}><Input size="sm" placeholder="Small" /><Input placeholder="Medium" /><Input size="lg" placeholder="Large" /></div></Field>
        </Demo>
        <Demo className="sc-stack">
          <Field label="Answer — serif, for typing German"><Input answer ref={ref} value={v} onChange={(e) => setV(e.target.value)} /><UmlautBar target={ref} /></Field>
          <Field label="Answer states"><div className="sc-stack" style={{ gap: 8 }}><Input answer size="sm" status="ok" defaultValue="die Zunahme" /><Input answer size="sm" status="bad" defaultValue="der Zunahme" /></div></Field>
          <Field label="Password" hint="Strength meter fills as you type"><PasswordInput meter placeholder="Password" /></Field>
          <Field label="Search"><SearchInput /></Field>
          <Field label="Number — hold the buttons"><NumberInput defaultValue={20} min={0} max={100} step={5} suffix="words" /></Field>
          <Field label="Tags — Enter or comma"><TagInput value={tags} onChange={setTags} placeholder="Add topic…" /></Field>
          <Field label="Code"><OTPInput length={6} value={otp} onChange={setOtp} status={otp.length === 6 ? 'ok' : undefined} /></Field>
        </Demo>
      </div>
      <div className="sc-grid g2" style={{ marginTop: 24 }}>
        <Field label="Textarea · autosize" counter="0 / 200"><Textarea autosize placeholder="Write a sentence using zunehmen…" /></Field>
        <Field label="Dropzone"><Dropzone accept=".csv,.txt" hint="CSV or TXT · or click to browse" /></Field>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 4 */
const WORDS = [
  { value: 'zunehmen', label: 'zunehmen', hint: 'verb', group: 'Verben' }, { value: 'abnehmen', label: 'abnehmen', hint: 'verb', group: 'Verben' }, { value: 'wachsen', label: 'wachsen', hint: 'verb', group: 'Verben' }, { value: 'sinken', label: 'sinken', hint: 'verb', group: 'Verben', disabled: true },
  { value: 'zunahme', label: 'die Zunahme', hint: 'noun', group: 'Nomen' }, { value: 'rueckgang', label: 'der Rückgang', hint: 'noun', group: 'Nomen' }, { value: 'anstieg', label: 'der Anstieg', hint: 'noun', group: 'Nomen' }, { value: 'wachstum', label: 'das Wachstum', hint: 'noun', group: 'Nomen' },
];
function Selects() {
  return (
    <Section n={4} title="Selects" note="keyboard: ↑ ↓ Home End Enter Esc · type to jump">
      <div className="sc-grid g3">
        <Field label="Select"><Select options={WORDS} defaultValue="zunahme" /></Field>
        <Field label="Multi-select"><Select multiple options={WORDS} defaultValue={['zunehmen', 'wachsen']} maxChips={2} /></Field>
        <Field label="Combobox · filter as you type"><Combobox options={WORDS} placeholder="Search words…" /></Field>
        <Field label="Small"><Select size="sm" options={WORDS} placeholder="Choose…" /></Field>
        <Field label="Invalid" error="Pick one"><Select status="bad" options={WORDS} placeholder="Choose…" /></Field>
        <Field label="Disabled"><Select disabled options={WORDS} defaultValue="wachsen" /></Field>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 5 */
function DateTime() {
  const [d, setD] = useState<Date | null>(new Date(2026, 10, 24));
  const [r, setR] = useState<DateRange>({ from: new Date(2026, 11, 3), to: new Date(2026, 11, 9) });
  const [sel, setSel] = useState<Date | null>(null);
  return (
    <Section n={5} title="Date & time" note="native inputs restyled via ::-webkit-datetime-edit-* · custom pickers for everything else">
      <div className="sc-grid g2">
        <Demo className="sc-stack">
          <Field label="Native date — restyled shadow parts" hint="Click a segment: it becomes a solid accent block."><DateField type="date" defaultValue="2026-12-01" /></Field>
          <Field label="Native time"><DateField type="time" defaultValue="14:30" /></Field>
          <Field label="Native datetime-local"><DateField type="datetime-local" defaultValue="2026-12-01T09:15" /></Field>
          <Field label="Native month"><DateField type="month" defaultValue="2026-12" /></Field>
        </Demo>
        <Demo className="sc-stack">
          <Field label="Date picker — type, paste, or pick" hint="Try “24.11.2026”, “2026-11-24” or “3 Dec 2026”."><DatePicker value={d} onChange={setD} /></Field>
          <Field label="Range picker · presets"><DateRangePicker value={r} onChange={setR} /></Field>
          <Field label="Time field — type digits, ↑↓, ←→"><Row><TimeField defaultValue="09:30" /><TimeField hour12 defaultValue="16:45" /></Row></Field>
          <Field label="Invalid"><DatePicker status="bad" placeholder="dd mmm yyyy" /></Field>
        </Demo>
      </div>
      <div className="sc-grid g2" style={{ marginTop: 24, alignItems: 'start' }}>
        <Demo label="Inline calendar"><div style={{ border: 'var(--line)', display: 'inline-block' }}><Calendar value={sel} onSelect={setSel} marked={(x) => x.getDate() % 7 === 0} weekNumbers /></div></Demo>
        <Demo label="Inline range · two months"><div style={{ border: 'var(--line)', display: 'inline-block' }}><RangeInline /></div></Demo>
      </div>
    </Section>
  );
}
function RangeInline() {
  const [r, setR] = useState<DateRange>({ from: null, to: null }); const [h, setH] = useState<Date | null>(null);
  return <Calendar months={2} range={r} hoverDay={r.from && !r.to ? h : null} onHoverDay={setH} showToday={false} onSelect={(x) => setR(!r.from || r.to ? { from: x, to: null } : x < r.from ? { from: x, to: r.from } : { from: r.from, to: x })} />;
}

/* ---------------------------------------------------------------------- 6 */
function Choices() {
  const [a, setA] = useState(false); const [kids, setKids] = useState([true, false, true]);
  const [ch, setCh] = useState<number | null>(null);
  const all = kids.every(Boolean), some = kids.some(Boolean);
  const [view, setView] = useState('week'); const [f, setF] = useState(['Verben']);
  return (
    <Section n={7} title="Choice controls">
      <div className="sc-grid g3">
        <Demo className="sc-stack"><span className="v-label">Checkbox</span>
          <Checkbox label="Accept terms" checked={a} onChange={(e) => setA(e.target.checked)} />
          <Checkbox label="Select all" indeterminate={some && !all} checked={all} onChange={() => setKids(kids.map(() => !all))} />
          <div className="sc-stack" style={{ paddingLeft: 28, gap: 8 }}>{['Verben', 'Nomen', 'Adjektive'].map((l, i) => <Checkbox key={l} size="sm" label={l} checked={kids[i]} onChange={() => setKids(kids.map((k, j) => (j === i ? !k : k)))} />)}</div>
          <Checkbox label="With description" description="Secondary text sits underneath" defaultChecked tone="violet" /><Checkbox label="Disabled" disabled /><Checkbox label="Disabled on" disabled defaultChecked /></Demo>
        <Demo className="sc-stack"><span className="v-label">Radio</span>
          <RadioGroup defaultValue="b" label="Level"><Radio value="a" label="A2" /><Radio value="b" label="B1" description="TestDaF minimum" /><Radio value="c" label="B2" /><Radio value="d" label="C1" disabled /></RadioGroup>
          <span className="v-label" style={{ marginTop: 12 }}>Row · tone</span>
          <RadioGroup defaultValue="x" direction="row" tone="rose"><Radio value="x" label="Rose" /><Radio value="y" label="Also" /></RadioGroup></Demo>
        <Demo className="sc-stack"><span className="v-label">Switch</span>
          <Switch label="Notifications" defaultChecked /><Switch label="Sound" description="Plays on correct answers" /><Switch size="sm" label="Small" defaultChecked tone="green" /><Switch size="lg" label="Large" defaultChecked tone="plum" /><Switch label="Disabled" disabled /><Switch labelLeft label="Label on the left" defaultChecked /></Demo>
      </div>
      <div className="sc-grid g2" style={{ marginTop: 24 }}>
        <Demo><span className="v-label">Answer rows — hover, select, reveal</span>
          <ChoiceList>{['der', 'die', 'das'].map((o, i) => <Choice key={o} keyHint={String(i + 1)} state={ch === null ? undefined : i === 0 ? 'ok' : ch === i ? 'bad' : 'dim'} onClick={() => ch === null && setCh(i)}>{o}</Choice>)}</ChoiceList>
          <div style={{ marginTop: 12, minHeight: 44 }}>{ch !== null && <><FeedbackBar ok={ch === 0}>{ch === 0 ? 'Correct' : <>Not quite — <b>der Rückgang</b></>}</FeedbackBar><div style={{ marginTop: 8 }}><Button size="xs" variant="ghost" onClick={() => setCh(null)}>Reset</Button></div></>}</div></Demo>
        <Demo className="sc-stack"><span className="v-label">Segmented · sliding indicator</span>
          <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]} />
          <Segmented size="sm" defaultValue="richtig" options={[{ value: 'richtig', label: 'richtig', tone: 'green' }, { value: 'falsch', label: 'falsch', tone: 'red' }, { value: 'nicht', label: 'nicht im Text' }]} />
          <span className="v-label">Chips &amp; toggles</span>
          <Row>{['Verben', 'Nomen', 'Adjektive', 'Präpositionen'].map((c) => <Chip key={c} selected={f.includes(c)} onClick={() => setF(f.includes(c) ? f.filter((x) => x !== c) : [...f, c])}>{c}</Chip>)}</Row>
          <Row><ToggleButton>Bold</ToggleButton><ToggleButton tone="violet" defaultPressed>Violet</ToggleButton></Row></Demo>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 7 */
function Sliders() {
  const [v, setV] = useState(40); const [rg, setRg] = useState<[number, number]>([20, 70]);
  return (
    <Section n={8} title="Sliders">
      <div className="sc-grid g2"><Demo><Slider value={v} onChange={setV} marks={[0, 25, 50, 75, 100].map((n) => ({ value: n, label: n }))} format={(n) => n + '%'} /><Slider defaultValue={6} min={0} max={10} step={1} tone="violet" marks={[0, 5, 10]} /></Demo>
        <Demo><Slider value={rg} onChange={setRg} tone="rose" format={(n) => '$' + n} /><Slider defaultValue={30} disabled /></Demo></div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 8 */
function Feedback() {
  const [n, setN] = useState(1240); const [al, setAl] = useState(true);
  const ticks: TickState[] = ['ok', 'ok', 'bad', 'ok', 'ok', 'ok', 'bad', 'ok', 'cur', undefined, undefined, undefined, undefined, undefined, undefined, undefined];
  return (
    <Section n={9} title="Feedback">
      <div className="sc-grid g2">
        <Demo className="sc-stack">
          <Alert title="Heads up">Review sessions are inserted after sets 3, 7 and 16.</Alert>
          <Alert tone="green" title="Set passed">94% — pass mark was 90%.</Alert>
          <Alert tone="red" title="Not saved" action={<Button size="xs" variant="danger">Retry</Button>}>The connection dropped.</Alert>
          {al && <Alert tone="warn" title="Dismissible" onClose={() => setAl(false)}>Click the cross.</Alert>}
          <FeedbackBar ok>Correct · 0.7 s</FeedbackBar><FeedbackBar ok={false}>Not quite — <b>die Zunahme</b></FeedbackBar>
        </Demo>
        <Demo className="sc-stack">
          <Progress value={62} label="Set progress" showValue /><Progress value={38} size="lg" tone="green" striped /><Progress indeterminate size="sm" /><Progress value={80} size="xs" tone="neutral" />
          <span className="v-label">Per-item ticks</span><Ticks items={ticks} />
          <span className="v-label">Mastery</span><MasteryBar legend parts={{ mastered: 18, solid: 22, familiar: 25, learning: 15, new: 20 }} />
          <span className="v-label">Spinners · skeleton</span><Row><Spinner size={20} /><Spinner size={20} tone="rose" /><Spinner size={20} tone="green" /><div style={{ flex: 1 }}><Skeleton height={12} /><Skeleton height={12} width="70%" style={{ marginTop: 8 }} /></div></Row>
          <Row><Stat label="XP" value={<AnimatedNumber value={n} />} delta={{ v: '12%', up: true }} /><Button size="sm" onClick={() => setN(n + 380)}>+380</Button></Row>
        </Demo>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------------- 9 */
function Overlays({ openCmd }: { openCmd: () => void }) {
  const [m, setM] = useState(false); const [dr, setDr] = useState(false); const toast = useToast();
  return (
    <Section n={10} title="Overlays" note="all exit with the same easing they enter with">
      <div className="sc-grid g2">
        <Demo><span className="v-label">Tooltip — hover or focus</span>
          <Row>{(['top', 'right', 'bottom', 'left'] as const).map((p) => <Tooltip key={p} label={`Placed ${p}`} placement={p}><Button size="sm">{p}</Button></Tooltip>)}<Tooltip label="Save changes" shortcut="⌘S"><IconButton icon="download" label="Save" variant="outline" /></Tooltip></Row>
          <span className="v-label">Popover &amp; menu</span>
          <Row>
            <Popover title="Filters" trigger={<Button iconRight="chevDown">Popover</Button>}><div className="sc-stack" style={{ gap: 10 }}><Checkbox label="Only due words" defaultChecked /><Checkbox label="Include leeches" /><Slider defaultValue={20} showValue={false} /></div></Popover>
            <Menu trigger={<Button variant="outline" iconRight="chevDown">Menu</Button>} items={[{ heading: 'Word' }, { label: 'Edit', icon: 'edit', shortcut: 'E' }, { label: 'Duplicate', icon: 'copy', shortcut: '⌘D' }, { label: 'Pinned', checked: true }, 'sep', { label: 'Delete', icon: 'trash', danger: true }, { label: 'Disabled', disabled: true }]} />
            <Button icon="command" onClick={openCmd} kbd="⌘K">Palette</Button></Row></Demo>
        <Demo><span className="v-label">Dialogs &amp; toasts</span>
          <Row><Button variant="primary" onClick={() => setM(true)}>Modal</Button><Button onClick={() => setDr(true)}>Drawer</Button>
            <Button tone="green" onClick={() => toast({ title: 'Set passed', description: '94% · 2 attempts', tone: 'green' })}>Success</Button>
            <Button tone="red" onClick={() => toast({ title: 'Something failed', description: 'Try again in a moment.', tone: 'red', action: { label: 'Undo', onClick: () => {} } })}>Error</Button>
            <Button tone="warn" onClick={() => toast({ title: 'Streak at risk', tone: 'warn' })}>Warn</Button><Button variant="soft" onClick={() => toast({ title: 'Plain info', description: 'Hover to pause the timer.' })}>Info</Button></Row></Demo>
      </div>
      <Modal open={m} onClose={() => setM(false)} title="Reset progress?" description="This clears every set in Veränderungen." footer={<><Button variant="ghost" onClick={() => setM(false)}>Cancel</Button><Button variant="danger" onClick={() => { setM(false); toast({ title: 'Progress reset', tone: 'red' }); }}>Reset</Button></>}>
        <Field label="Type RESET to confirm"><Input autoFocus placeholder="RESET" /></Field>
      </Modal>
      <Drawer open={dr} onClose={() => setDr(false)} title="Word record" footer={<Button variant="primary" onClick={() => setDr(false)}>Done</Button>}>
        <div className="sc-prompt">der Rückgang</div><p className="v-muted" style={{ marginBottom: 16 }}>decline, fall</p><MasteryBar parts={{ familiar: 1 }} /><Divider>Cards</Divider>
        <Table dense columns={[{ key: 'c', header: 'Card' }, { key: 'i', header: 'Interval', mono: true }]} rows={[{ id: 1, c: 'German → English', i: '7 sets' }, { id: 2, c: 'Article', i: '1 set' }]} />
      </Drawer>
    </Section>
  );
}

/* --------------------------------------------------------------------- 10 */
function Navigation() {
  const [pg, setPg] = useState(4); const [step, setStep] = useState(1);
  return (
    <Section n={11} title="Navigation">
      <div className="sc-grid g2">
        <Demo className="sc-stack">
          <Tabs items={[{ value: 'a', label: 'Overview', icon: 'home', panel: <p className="v-muted">Panels cross-fade up on change.</p> }, { value: 'b', label: 'Words', count: 160, panel: <p className="v-muted">160 words across 8 sets.</p> }, { value: 'c', label: 'History', panel: <p className="v-muted">Three attempts.</p> }, { value: 'd', label: 'Locked', disabled: true }]} />
          <Tabs variant="box" items={[{ value: 'a', label: 'Boxed', panel: 'Boxed tab panel.' }, { value: 'b', label: 'Variant', panel: 'Second panel.' }]} />
          <Breadcrumb items={[{ label: 'Veränderungen' }, { label: 'Set 1' }, { label: 'Zunahme und Abnahme' }]} />
          <Pagination page={pg} pages={12} onChange={setPg} />
        </Demo>
        <Demo className="sc-stack">
          <Stepper current={step} steps={[{ title: 'Warm-up', desc: 'due' }, { title: 'Introduce', desc: '20 words' }, { title: 'Test', desc: '90%' }]} />
          <Row><Button size="sm" onClick={() => setStep(Math.max(0, step - 1))}>Back</Button><Button size="sm" variant="primary" onClick={() => setStep(Math.min(3, step + 1))}>Next</Button></Row>
          <Accordion defaultOpen={['a']} items={[{ id: 'a', title: 'How are rechecks scheduled?', meta: '3 sets', content: 'Rechecks are inserted two sets after you pass, then widen.' }, { id: 'b', title: 'What counts as fast?', content: 'Average first key under one second.' }, { id: 'c', title: 'Leech drills', content: 'Words missed three times get their own drill.' }]} />
        </Demo>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------------- 11 */
function Data() {
  const rows = [{ id: 1, w: 'die Zunahme', m: 'increase', s: 98, st: 'mastered' }, { id: 2, w: 'der Rückgang', m: 'decline, fall', s: 71, st: 'familiar' }, { id: 3, w: 'wachsen', m: 'to grow', s: 64, st: 'learning' }, { id: 4, w: 'sinken', m: 'to sink', s: 42, st: 'new' }];
  return (
    <Section n={12} title="Data display">
      <div className="sc-grid g2">
        <Demo><Table selectable caption="Words · Set 1" missing={(r) => r.s < 50} columns={[{ key: 'w', header: 'Word', serif: true, sortBy: (r) => r.w }, { key: 'm', header: 'Meaning' }, { key: 's', header: 'Score', mono: true, sortBy: (r) => r.s, align: 'right' }, { key: 'st', header: 'Status', render: (r) => <Tag tone={r.s > 90 ? 'green' : r.s < 50 ? 'red' : 'accent'}>{r.st}</Tag> }]} rows={rows} /></Demo>
        <Demo className="sc-stack">
          <div className="sc-grid g3"><Stat label="Streak" value="6" hint="days" /><Stat label="Due" value="14" tone="rose" delta={{ v: '3', up: false }} /><Stat label="XP" value="1,240" delta={{ v: '8%', up: true }} /></div>
          <Row><Tag>noun · B1</Tag><Tag tone="accent">review</Tag><Tag tone="green">passed 94%</Tag><Tag tone="red">missed ×3</Tag><Tag solid>Round 2</Tag><Tag tone="violet" onRemove={() => {}}>removable</Tag><Kbd>⌘</Kbd><Kbd>K</Kbd></Row>
          <Row><Badge count={3}><IconButton icon="bell" label="Alerts" variant="outline" /></Badge><Badge dot tone="red"><IconButton icon="mail" label="Mail" variant="outline" /></Badge><AvatarGroup people={['Anna Weber', 'Ben Koch', 'Clara Roth', 'Dev Rao', 'Eli Park', 'Fay Lin']} /><Avatar name="Jo Ng" size={40} /></Row>
          <Timeline items={[{ time: '24 Nov', title: 'Set test failed', body: '84% — needs 90%', tone: 'red' }, { time: '24 Nov', title: 'Set test passed', body: '94% on attempt 2', tone: 'green' }, { time: '27 Nov', title: 'Recheck', body: '97%' }]} />
        </Demo>
      </div>
      <div style={{ marginTop: 24 }}><EmptyState title="Nothing due" action={<Button size="sm">Browse words</Button>}>You’re all caught up. New reviews appear after the next set.</EmptyState></div>
    </Section>
  );
}

/* --------------------------------------------------------------------- 12 */
function PathSec() {
  return (
    <Section n={14} title="Path" note="square nodes · filled = done · outline = current · hatched = review · dashed = locked">
      <div className="sc-grid" style={{ gridTemplateColumns: 'minmax(0,1fr) 300px', alignItems: 'start' }}>
        <Card style={{ padding: 0 }}><div style={{ padding: 16 }}>
          <ContinueBar title="Recheck · Zunahme und Abnahme" />
          <PathMap solidUntil={8}>
            <PathSection>Veränderungen · Set 1</PathSection>
            <PathNode state="done" title="Warm-up" sub="nothing due" offset={-80} /><PathNode state="done" title="Introduce" sub="20 new words" offset={-30} glyph="✓" /><PathNode state="done" title="Flashcards" sub="clean + fast" offset={30} /><PathNode state="done" title="Reading" sub="4/4" offset={70} />
            <PathNode state="done" boss title="Set test" sub="94% · 2 attempts" offset={-10} />
            <PathSection>Darstellen · Set 3</PathSection>
            <PathNode state="review" boss glyph="↻" title="Recheck · Set 1" sub="2 sets after passing" offset={30} />
            <PathNode state="cur" glyph="↺" title="Warm-up" sub="14 cards due" offset={70} />
            <PathNode state="lock" glyph="✦" title="Introduce" sub="20 new words" offset={20} /><PathNode state="lock" glyph="⌨" title="Flashcards" sub="clean + fast" offset={-40} /><PathNode state="lock" boss title="Set test" sub="90% to pass" offset={-80} />
          </PathMap>
        </div></Card>
        <Card soft title="Node states"><div className="sc-stack" style={{ gap: 14 }}>
          <PathNode state="done" title="Done" sub="accent fill" /><PathNode state="cur" glyph="⌨" title="Current" sub="2px + pulsing halo" /><PathNode state="review" glyph="↻" title="Review" sub="hatched" /><PathNode state="fail" title="Failed" sub="red tint" /><PathNode state="lock" glyph="✦" title="Locked" sub="dashed" /><PathNode state="open" boss glyph="★" title="Boss" sub="bigger · double frame" /></div></Card>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------------- 13 */
function Context() {
  const [i, setI] = useState(0); const [ans, setAns] = useState(''); const [res, setRes] = useState<null | boolean>(null); const ref = useRef<HTMLInputElement>(null);
  const check = () => { if (res !== null) { setRes(null); setAns(''); setI((n) => n + 1); ref.current?.focus(); return; } setRes(ans.trim().toLowerCase() === 'to increase'); };
  const items: TickState[] = Array.from({ length: 12 }, (_, k) => (k < i ? 'ok' : k === i ? 'cur' : undefined));
  return (
    <Section n={15} title="In context" note="a flashcard assembled from the parts above">
      <Card className="sc-phone" title="Flashcards" meta={`${Math.min(i + 1, 12)} / 12`} style={{ maxWidth: 520 }}>
        <Row><Tag solid>Round 2</Tag><span className="v-mono v-muted" style={{ fontSize: 12.5 }}>timer: word appears → first key</span></Row>
        <div style={{ margin: '12px 0 16px' }}><Ticks items={items} /></div>
        <div className="v-label">German → English</div><div className="sc-prompt">zunehmen</div><div className="v-muted">verb</div>
        <div style={{ marginTop: 14 }}><Input answer ref={ref} value={ans} status={res === null ? undefined : res ? 'ok' : 'bad'} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} placeholder="English…" /></div>
        {res !== null && <div style={{ marginTop: 12 }}><FeedbackBar ok={res}>{res ? 'Correct · 0.7 s' : <>Not quite — <b>to increase</b></>}</FeedbackBar></div>}
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span className="v-mono v-muted" style={{ fontSize: 12.5 }}>type “to increase”</span><Button variant="primary" iconRight="arrowRight" onClick={check}>{res === null ? 'Check' : 'Continue'}</Button></div>
      </Card>
    </Section>
  );
}

/* --------------------------------------------------------------- charts */
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function ChartsSec() {
  const r = rnd(42);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const grow = (a: number, b: number) => months.map((_, i) => Math.round(a + (b - a) * (i / 11) + (r() - 0.5) * 14));
  const lines = [{ name: 'Verben', data: grow(20, 180) }, { name: 'Nomen', data: grow(30, 240) }, { name: 'Adjektive', data: grow(10, 110) }];
  const cats = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = Object.fromEntries(Array.from({ length: 180 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); const v = r() < 0.28 ? 0 : Math.round(r() * 40); return [d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), v]; }));
  const times = Array.from({ length: 160 }, () => 0.4 + (r() + r() + r()) * 0.9);
  const scatter = (n: number, ox: number, oy: number) => Array.from({ length: n }, (_, i) => ({ x: ox + r() * 40, y: oy + r() * 40 + i * 0.4, r: 5 + r() * 40, label: 'word ' + (i + 1) }));
  const candles = Array.from({ length: 28 }, (_, i) => { const o = 100 + Math.sin(i / 3) * 12 + i * 0.6; const c = o + (r() - 0.45) * 10; return { label: 'D' + (i + 1), o, c, h: Math.max(o, c) + r() * 5, l: Math.min(o, c) - r() * 5 }; });
  return (
    <Section n={13} title="Charts" note="svg · zero dependencies · hover, legend toggle, table view on every chart">
      <div className="sc-grid g4">
        <StatTile label="Words learned" value="1,284" delta="12%" up trend={[3, 5, 4, 8, 9, 8, 12, 14, 13, 17, 19, 22]} hint="vs last month" />
        <StatTile label="Avg first key" value="0.82 s" delta="0.1 s" up={false} trend={[1.4, 1.3, 1.25, 1.1, 1.05, 0.98, 0.9, 0.88, 0.85, 0.82]} hint="lower is better" />
        <StatTile label="Misses" value="14" delta="3" up goodUp={false} trend={[5, 8, 4, 9, 6, 11, 10, 12, 9, 14]} hint="this week" />
        <div className="sc-stack"><span className="v-label">Bars as sparkline</span><Sparkline bars data={[4, 7, 3, 9, 12, 8, 15, 11]} width={160} height={40} /><span className="v-label">Segmented</span><SegmentedBar parts={[{ name: 'New', value: 40 }, { name: 'Learning', value: 90 }, { name: 'Known', value: 210 }]} /></div>
      </div>
      <div className="sc-grid g2" style={{ marginTop: 20 }}>
        <LineChart title="Words learned" subtitle="Cumulative, by word type" x={months} series={lines} smooth />
        <AreaChart title="Reviews per month" subtitle="Stacked area" x={months} series={lines} stacked />
        <BarChart title="Reviews per weekday" subtitle="Single series · values at the cap" categories={cats} series={[{ name: 'Reviews', data: [42, 58, 51, 64, 39, 22, 17] }]} />
        <BarChart title="Correct vs missed" subtitle="Grouped" categories={cats} series={[{ name: 'Correct', data: [38, 52, 47, 60, 33, 20, 15] }, { name: 'Missed', data: [4, 6, 4, 4, 6, 2, 2] }]} />
        <BarChart title="Time per format" subtitle="Stacked, minutes" categories={['Flashcards', 'Article', 'Plural', 'Cloze', 'Reading']} series={[{ name: 'Practice', data: [14, 6, 5, 9, 7] }, { name: 'Test', data: [6, 3, 4, 8, 5] }, { name: 'Review', data: [4, 2, 2, 3, 3] }]} orientation="horizontal" stacked />
        <BarChart title="Most missed words" subtitle="Horizontal lollipop" orientation="horizontal" lollipop categories={['die Abnahme', 'der Rückgang', 'wachsen', 'das Wachstum', 'zunehmen']} series={[{ name: 'Misses', data: [14, 11, 9, 6, 3] }]} />
        <Histogram title="Answer time" subtitle="Distribution, seconds" values={times} bins={12} name="Answers" />
        <WaterfallChart title="Words this month" subtitle="Net change" steps={[{ label: 'Start', value: 0, total: true }, ...[['New', 80], ['Relearned', 24], ['Forgot', -31], ['Merged', -9], ['Added', 40]].map(([label, value]) => ({ label: label as string, value: value as number })), { label: 'End', value: 0, total: true }].map((s, i) => (i === 0 ? { ...s, value: 100 } : s))} />
        <ScatterChart title="Time vs accuracy" subtitle="Each point is a word" xTitle="seconds" yTitle="accuracy %" series={[{ name: 'Verben', points: scatter(22, 1, 40) }, { name: 'Nomen', points: scatter(22, 2, 30) }]} />
        <BubbleChart title="Frequency × difficulty" subtitle="Bubble area = reviews" xTitle="frequency" yTitle="difficulty" series={[{ name: 'Verben', points: scatter(9, 5, 10) }, { name: 'Nomen', points: scatter(9, 20, 30) }, { name: 'Adj.', points: scatter(7, 40, 20) }]} />
        <PieChart title="Words by type" data={[{ name: 'Nomen', value: 240 }, { name: 'Verben', value: 180 }, { name: 'Adjektive', value: 110 }, { name: 'Adverbien', value: 52 }, { name: 'Other', value: 28 }]} />
        <DonutChart title="Mastery" subtitle="160 words in Set 1" center={<><b>160</b><span>words</span></>} data={[{ name: 'Mastered', value: 29 }, { name: 'Solid', value: 35 }, { name: 'Familiar', value: 40 }, { name: 'Learning', value: 24 }, { name: 'New', value: 32 }]} />
        <RadarChart title="Skill profile" subtitle="This month vs last" axes={['Articles', 'Plurals', 'Forms', 'Rektion', 'Synonyms', 'Reading']} series={[{ name: 'Now', data: [90, 74, 62, 70, 58, 85] }, { name: 'Last month', data: [70, 60, 45, 52, 50, 72] }]} max={100} />
        <Treemap title="Words per topic" data={[{ name: 'Grafiken', value: 160 }, { name: 'Veränderungen', value: 120 }, { name: 'Darstellen', value: 90 }, { name: 'Gesellschaft', value: 70 }, { name: 'Umwelt', value: 55 }, { name: 'Arbeit', value: 40 }, { name: 'Medien', value: 30 }, { name: 'Sonst', value: 18 }]} />
        <Heatmap title="When you practise" subtitle="Reviews by weekday and hour" rows={cats} cols={['6', '9', '12', '15', '18', '21']} values={cats.map(() => ['6', '9', '12', '15', '18', '21'].map(() => Math.round(r() * 60)))} />
        <CalendarHeatmap title="Daily activity" subtitle="Words reviewed, last 26 weeks" data={days} />
        <FunnelChart title="Path completion" subtitle="Learners reaching each node" stages={[{ name: 'Warm-up', value: 1000 }, { name: 'Introduce', value: 820 }, { name: 'Flashcards', value: 610 }, { name: 'Reading', value: 430 }, { name: 'Set test', value: 280 }]} />
        <CandlestickChart title="Daily score range" subtitle="Open · high · low · close, hollow = down" data={candles} />
        <BoxPlot title="Score spread by set" data={[1, 2, 3, 4, 5].map((n) => ({ label: 'Set ' + n, min: 40 + n * 2, q1: 55 + n * 3, med: 68 + n * 2, q3: 80 + n, max: 94 + (n % 3) }))} />
        <Card title="Gauges, rings & bullets">
          <div className="sc-row" style={{ gap: 28, alignItems: 'flex-end' }}>
            <Gauge value={72} label="health" bands={[{ to: 40, color: 'var(--red)' }, { to: 70, color: 'var(--warn)' }, { to: 100, color: 'var(--green)' }]} format={(n) => n + '%'} size={200} />
            <RadialProgress value={64} label="set 4" />
            <RadialProgress value={91} label="passed" color="var(--green)" size={96} stroke={8} />
          </div>
          <div className="sc-stack" style={{ marginTop: 22 }}><BulletChart label="Daily goal" value={32} target={40} ranges={[20, 40, 50]} /><BulletChart label="Streak" value={6} target={10} ranges={[4, 8, 12]} /></div>
        </Card>
        <Card title="Rank list &amp; segmented bar">
          <RankList items={[{ name: 'Grafiken', value: 94 }, { name: 'Veränderungen', value: 81 }, { name: 'Darstellen', value: 66 }, { name: 'Gesellschaft', value: 52 }, { name: 'Umwelt', value: 31 }]} format={(n) => n + '%'} />
          <div className="v-label" style={{ margin: '22px 0 10px' }}>Tall segmented bar</div>
          <SegmentedBar tall parts={[{ name: 'Verben', value: 46 }, { name: 'Nomen', value: 31 }, { name: 'Adjektive', value: 15 }, { name: 'Other', value: 8 }]} format={(n) => n + '%'} />
        </Card>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------- calendar & time */
function TimeSec() {
  const toast = useToast();
  const at = (off: number, h: number, m = 0, len = 1) => { const d = new Date(); d.setDate(d.getDate() + off); d.setHours(h, m, 0, 0); const e = new Date(d); e.setHours(h + Math.floor(len), m + (len % 1) * 60); return [d, e] as const; };
  const mk = (id: number, title: string, off: number, h: number, m: number, len: number, tone?: Tone, allDay?: boolean): CalEvent => { const [start, end] = at(off, h, m, len); return { id, title, start, end, tone, allDay }; };
  const events: CalEvent[] = [
    mk(1, 'Set 4 · warm-up', 0, 9, 0, 0.5), mk(2, 'Flashcards', 0, 9, 30, 1, 'green'), mk(3, 'Reading practice', 0, 14, 0, 1.5, 'violet'), mk(4, 'Recheck · Set 1', 1, 10, 0, 1, 'orange'),
    mk(5, 'Set test', 2, 11, 0, 1, 'red'), mk(6, 'TestDaF mock', 5, 9, 0, 3, 'blue'), mk(7, 'Tandem call', 3, 18, 30, 1, 'teal'), mk(8, 'Vocab sprint', 3, 8, 0, 0.5), mk(9, 'Rest day', 4, 0, 0, 0, 'neutral', true),
    mk(10, 'Leech drill', -2, 17, 0, 0.5, 'plum'), mk(11, 'Set 3 test', -4, 10, 0, 1, 'green'), mk(12, 'Grammar clinic', 8, 16, 0, 1, 'sky'), mk(13, 'Flashcards', 0, 20, 0, 0.5, 'green'),
  ].map((e) => ({ ...e, tone: e.tone === 'neutral' ? undefined : e.tone }));
  const d0 = new Date(); const dd = (o: number) => { const d = new Date(d0); d.setDate(d.getDate() + o); return d; };
  const target = useRef(new Date(Date.now() + 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 187)).current;
  const [dt, setDt] = useState<Date | null>(null); const [sel, setSel] = useState<Date>(new Date()); const [dur, setDur] = useState(5400);
  const [slots, setSlots] = useState(['0-9', '0-10', '1-9', '1-10', '2-14', '2-15', '3-18']);
  return (
    <Section n={6} title="Calendar & time" note="event calendar · week strip · timers · clocks · gantt · availability">
      <EventCalendar events={events} onEventClick={(e) => toast({ title: e.title, description: e.start.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) })} onCreate={(d) => toast({ title: 'Create event', description: d.toDateString(), tone: 'green' })} />
      <div className="sc-grid g2" style={{ marginTop: 24 }}>
        <Demo className="sc-stack"><span className="v-label">Week strip</span><WeekStrip value={sel} onChange={setSel} marked={(d) => d.getDate() % 3 === 0} />
          <span className="v-label">Date + time in one picker</span><DateTimePicker value={dt} onChange={setDt} />
          <span className="v-label">Duration</span><Row><DurationInput value={dur} onChange={setDur} /><span className="v-mono v-muted" style={{ fontSize: 12.5 }}>{dur} s</span></Row>
          <span className="v-label">Relative time</span><Row><RelativeTime date={new Date(Date.now() - 1000 * 60 * 4)} /><RelativeTime date={new Date(Date.now() - 1000 * 3600 * 5)} /><RelativeTime date={dd(-3)} /><RelativeTime date={dd(9)} /></Row></Demo>
        <Demo className="sc-stack"><span className="v-label">Countdown</span><Countdown to={target} label="TestDaF exam" /><div style={{ height: 6 }} />
          <span className="v-label">Timer</span><Timer seconds={25 * 60} /></Demo>
        <Demo><span className="v-label">Stopwatch</span><Stopwatch /></Demo>
        <Demo><span className="v-label">Clocks</span><Row><Clock size={150} label="Local" /><Clock size={150} timeZone="Asia/Tokyo" label="Tokyo" seconds={false} /><div className="sc-stack" style={{ gap: 18 }}><DigitalClock label="Berlin" timeZone="Europe/Berlin" /><DigitalClock label="New York" timeZone="America/New_York" seconds={false} hour12 /></div></Row></Demo>
      </div>
      <div className="sc-grid g2" style={{ marginTop: 24 }}>
        <Demo><span className="v-label">Gantt</span><Gantt tasks={[{ id: 'a', name: 'Set 1 · Zunahme', start: dd(-9), end: dd(-3), progress: 100, tone: 'green' }, { id: 'b', name: 'Set 2 · Anteile', start: dd(-5), end: dd(2), progress: 70 }, { id: 'c', name: 'Set 3 · Darstellen', start: dd(0), end: dd(8), progress: 25, tone: 'violet' }, { id: 'd', name: 'Mock exam', start: dd(7), end: dd(12), progress: 0, tone: 'orange' }]} /></Demo>
        <Demo><span className="v-label">Availability — drag to paint</span><AvailabilityGrid value={slots} onChange={setSlots} /></Demo>
      </div>
    </Section>
  );
}
