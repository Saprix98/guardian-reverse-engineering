import { FormEvent, useEffect, useMemo, useState } from 'react';
import { DEFAULT_POPUP_STATE, PopupStorage } from './storage';
import { pingBackground, readRuntimeStatus, type PopupRuntimeStatus } from './runtime-api';
import type { PopupState, ProtectionSettings } from './types';
import './popup.css';

type View = 'dashboard' | 'sites' | 'crypto' | 'trusted' | 'settings';
const storage = new PopupStorage();

export function App() {
  const [view, setView] = useState<View>('dashboard');
  const [state, setState] = useState<PopupState>(DEFAULT_POPUP_STATE);
  const [runtime, setRuntime] = useState<PopupRuntimeStatus>({ connected: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([storage.load(), readRuntimeStatus(), pingBackground()])
      .then(([popupState, runtimeStatus, workerAlive]) => {
        setState(popupState);
        setRuntime({ ...runtimeStatus, connected: runtimeStatus.connected && workerAlive });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen />;

  return (
    <main className="popup-shell">
      <Header runtime={runtime} settings={state.settings} />
      <nav className="tabs" aria-label="Guardian sections">
        {(['dashboard', 'sites', 'crypto', 'trusted', 'settings'] as View[]).map(item => (
          <button key={item} className={view === item ? 'active' : ''} onClick={() => setView(item)}>
            {viewLabel(item)}
          </button>
        ))}
      </nav>
      <section className="content">
        {view === 'dashboard' && <Dashboard state={state} />}
        {view === 'sites' && <BlockedSites state={state} onChange={setState} />}
        {view === 'crypto' && <BlockedCrypto state={state} />}
        {view === 'trusted' && <TrustedSites state={state} onChange={setState} />}
        {view === 'settings' && <Settings state={state} onChange={setState} />}
      </section>
    </main>
  );
}

function Header({ runtime, settings }: { runtime: PopupRuntimeStatus; settings: ProtectionSettings }) {
  const enabled = settings.realTimeProtection;
  return (
    <header className={`hero ${enabled ? 'safe' : 'danger'}`}>
      <div>
        <h1>Guardian WebSafe</h1>
        <p>{enabled ? 'Your browsing is secure' : 'Protection Disabled'}</p>
      </div>
      <span className={`status-dot ${runtime.connected ? 'online' : 'offline'}`} title={runtime.connected ? 'Connected' : 'Disconnected'} />
    </header>
  );
}

function Dashboard({ state }: { state: PopupState }) {
  const now = Date.now();
  const today = state.blockedSites.filter(item => now - Date.parse(item.blockedAt) < 86_400_000).length;
  const week = state.blockedSites.filter(item => now - Date.parse(item.blockedAt) < 7 * 86_400_000).length;
  const month = state.blockedSites.filter(item => now - Date.parse(item.blockedAt) < 30 * 86_400_000).length;
  const categories = useMemo(() => Object.entries(state.blockedSites.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {})), [state.blockedSites]);

  return <>
    <div className="metric-grid">
      <Metric label="Total Blocked" value={state.blockedSites.length + state.blockedCryptoAddresses.length} />
      <Metric label="Blocked Today" value={today} />
      <Metric label="This Week" value={week} />
      <Metric label="This Month" value={month} />
    </div>
    <Card title="Threats by Category">
      {categories.length === 0 ? <Empty text="No threats detected recently. You're safe!" /> : categories.map(([name, count]) => <div className="row" key={name}><span>{name}</span><strong>{count}</strong></div>)}
    </Card>
    <Card title="Recent Blocked Sites">
      {state.blockedSites.slice(0, 4).map(site => <div className="list-item" key={site.id}><strong>{site.url}</strong><small>{site.reason}</small></div>)}
      {state.blockedSites.length === 0 && <Empty text="No threats detected recently. You're safe!" />}
    </Card>
  </>;
}

function BlockedSites({ state, onChange }: { state: PopupState; onChange: (state: PopupState) => void }) {
  const [query, setQuery] = useState('');
  const sites = state.blockedSites.filter(site => `${site.url} ${site.reason} ${site.category}`.toLowerCase().includes(query.toLowerCase()));
  async function trust(url: string) { onChange(await storage.addTrustedSite({ url, notes: 'Added from blocked sites' })); }
  return <Card title="Blocked Sites">
    <Search value={query} onChange={setQuery} placeholder="Search blocked sites..." />
    {sites.map(site => <div className="list-item action" key={site.id}><div><strong>{site.url}</strong><small>{site.reason}</small></div><button onClick={() => void trust(site.url)}>Add to whitelist</button></div>)}
    {sites.length === 0 && <Empty text="No sites match your search criteria" />}
  </Card>;
}

function BlockedCrypto({ state }: { state: PopupState }) {
  const [query, setQuery] = useState('');
  const addresses = state.blockedCryptoAddresses.filter(item => `${item.address} ${item.network} ${item.symbol ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  return <Card title="Blocked Crypto Addresses">
    <Search value={query} onChange={setQuery} placeholder="Search by address, network, symbol..." />
    {addresses.map(item => <div className="list-item" key={item.id}><strong className="mono">{item.address}</strong><small>{item.network} · {item.threatLevel} threat</small></div>)}
    {addresses.length === 0 && <Empty text="No malicious crypto addresses detected yet. Your transactions are safe!" />}
  </Card>;
}

function TrustedSites({ state, onChange }: { state: PopupState; onChange: (state: PopupState) => void }) {
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    try { const next = await storage.addTrustedSite({ url, notes }); onChange(next); setUrl(''); setNotes(''); setError(''); }
    catch { setError('Enter a valid website URL'); }
  }
  return <>
    <Card title="Trusted Sites">
      <p className="hint">Whitelisted sites will never be blocked, even if they're flagged as suspicious.</p>
      {state.trustedSites.map(site => <div className="list-item action" key={site.id}><div><strong>{site.url}</strong><small>{site.notes || `Added on ${new Date(site.addedAt).toLocaleDateString()}`}</small></div><button onClick={() => void storage.removeTrustedSite(site.id).then(onChange)}>Remove</button></div>)}
      {state.trustedSites.length === 0 && <Empty text="No whitelisted sites yet." />}
    </Card>
    <Card title="Add Trusted Site">
      <form onSubmit={event => void submit(event)} className="form">
        <input value={url} onChange={event => setUrl(event.target.value)} placeholder="Website URL" />
        <textarea value={notes} onChange={event => setNotes(event.target.value)} placeholder="Notes (optional)" />
        {error && <small className="error">{error}</small>}
        <button className="primary">Add to Whitelist</button>
      </form>
    </Card>
  </>;
}

function Settings({ state, onChange }: { state: PopupState; onChange: (state: PopupState) => void }) {
  async function toggle(key: keyof ProtectionSettings) {
    const next = { ...state.settings, [key]: !state.settings[key] };
    onChange(await storage.updateSettings(next));
  }
  const options: Array<[keyof ProtectionSettings, string, string]> = [
    ['realTimeProtection', 'Real-Time Protection', 'Monitor and block threats as you browse'],
    ['cryptoScamDetection', 'Crypto Scam Detection', 'Detect cryptocurrency scams and fake wallets'],
    ['phishingProtection', 'Phishing Protection', 'Block phishing sites and fake login pages'],
    ['malwareProtection', 'Malware Protection', 'Prevent malware downloads and infections'],
    ['autoBlockThreats', 'Auto-Block Threats', 'Automatically block detected threats'],
    ['notifications', 'Notifications', 'Get notified when threats are blocked'],
  ];
  return <Card title="Configure your protection preferences">
    {options.map(([key, label, description]) => <label className="setting" key={key}><div><strong>{label}</strong><small>{description}</small></div><input type="checkbox" checked={state.settings[key]} onChange={() => void toggle(key)} /></label>)}
    <div className="quick-actions"><button onClick={() => void storage.updateSettings(Object.fromEntries(Object.keys(state.settings).map(key => [key, true])) as unknown as ProtectionSettings).then(onChange)}>Enable All Protections</button><button onClick={() => void storage.updateSettings(Object.fromEntries(Object.keys(state.settings).map(key => [key, false])) as unknown as ProtectionSettings).then(onChange)}>Disable All Protections</button></div>
    <p className="version">Extension Version: 1.0.30</p>
  </Card>;
}

function LoadingScreen() { return <div className="loading"><div className="spinner"/><strong>Loading Security...</strong></div>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function Card({ title, children }: { title: string; children: React.ReactNode }) { return <section className="card"><h2>{title}</h2>{children}</section>; }
function Empty({ text }: { text: string }) { return <p className="empty">{text}</p>; }
function Search({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) { return <input className="search" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}/>; }
function viewLabel(view: View) { return ({ dashboard: 'Home', sites: 'Sites', crypto: 'Crypto', trusted: 'Trusted', settings: 'Settings' } as const)[view]; }
