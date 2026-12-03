import { scanWithSentry } from '../../sentry-scan.mjs';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { analyzeExtension } from '../../risk-analysis.mjs';
import './styles.css';

const management = globalThis.chrome?.management;
const levels = ['high', 'medium', 'low'];
const levelNames = { high: 'High', medium: 'Medium', low: 'Low' };

function RiskBadge({ level }) {
  return <span className={`badge ${level}`}>{levelNames[level]}</span>;
}

function Permissions({ title, values }) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>
      {values?.length ? (
        <ul className="tags">{values.map(value => <li key={value}>{value}</li>)}</ul>
      ) : <p className="muted">None reported</p>}
    </section>
  );
}

function PermissionWarnings({ id }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    management.getPermissionWarningsById(id).then(
      warnings => { if (active) setResult({ warnings }); },
      error => { if (active) setResult({ error: error.message }); },
    );
    return () => { active = false; };
  }, [id]);

  return (
    <section className="detail-section">
      <h3>Chrome permission warnings</h3>
      {result?.warnings?.length ? (
        <ul className="factors">{result.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
      ) : <p className="muted">{result?.error || (result ? 'None reported' : 'Loading warnings…')}</p>}
    </section>
  );
}

function ExtensionDetails({ entry, scanVersion }) {
  const { info, analysis } = entry;

  return (
    <>
      <div className="detail-heading">
        <p className="muted">{info.type.replaceAll('_', ' ')} · {info.installType} install</p>
        <h2>{info.name}</h2>
        <p className="muted">Version {info.version} · {info.enabled ? 'Enabled' : 'Disabled'}</p>
        {info.description && <p>{info.description}</p>}
      </div>

      <section className="detail-section"><h3>Sentry ID check</h3><p>{entry.sentry}</p></section>
      <section className="risk-panel">
        <div className="risk-heading">
          <h3>Permission risk</h3>
          <RiskBadge level={analysis.riskLevel} />
        </div>
        <p className="score">{analysis.riskScore} <span>points</span></p>
        <ul className="factors">{analysis.riskFactors.map(factor => <li key={factor}>{factor}</li>)}</ul>
      </section>

      <Permissions title="API permissions" values={info.permissions} />
      <Permissions title="Host permissions" values={info.hostPermissions} />
      <PermissionWarnings key={scanVersion} id={info.id} />

      <section className="detail-section">
        <h3>Extension ID</h3>
        <code>{info.id}</code>
      </section>
      <details className="detail-section">
        <summary>Full Chrome API response</summary>
        <pre>{JSON.stringify(info, null, 2)}</pre>
      </details>
    </>
  );
}

function Dashboard() {
  const [entries, setEntries] = useState([]);
  const [scan, setScan] = useState({ loading: Boolean(management) });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('');
  const detailPanel = useRef(null);

  async function refresh() {
    setScan(previous => ({ ...previous, loading: true, error: '' }));
    try {
      const results = await scanWithSentry();
      const analyzed = results
        .map(({ info, sentry }) => ({ info, sentry, analysis: analyzeExtension(info) }))
        .sort((a, b) => b.analysis.riskScore - a.analysis.riskScore || a.info.name.localeCompare(b.info.name));
      setEntries(analyzed);
      setScan({ loading: false, time: new Date() });
    } catch (error) {
      setScan(previous => ({ ...previous, loading: false, error: error.message || 'Could not read installed items.' }));
    }
  }

  useEffect(() => {
    if (management) refresh();
  }, []);

  const term = query.trim().toLowerCase();
  const visible = entries.filter(({ info, analysis }) =>
    (filter === 'all' || analysis.riskLevel === filter) &&
    [info.name, info.id, info.type].some(value => value.toLowerCase().includes(term))
  );
  const selected = visible.find(({ info }) => info.id === selectedId) ?? visible[0];

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand-mark" aria-hidden="true">BB</span>
          <span className="brand">BB Web</span>
        </div>
      </header>

      <main>
        <div className="page-heading">
          <div>
            <h1>Extension overview</h1>
            <p>Review installed items and the permissions that contribute to their risk score.</p>
          </div>
          {management && (
            <button className="refresh" type="button" onClick={refresh} disabled={scan.loading}>
              {scan.loading ? 'Scanning…' : 'Refresh scan'}
            </button>
          )}
        </div>

        {management ? (
          <>
            <div className="stats" aria-label="Risk summary">
              <div className="stat"><span>Installed items</span><strong>{scan.time ? entries.length : '—'}</strong></div>
              {levels.map(level => (
                <div className="stat" key={level}>
                  <span><i className={`dot ${level}`} />{levelNames[level]} risk</span>
                  <strong>{scan.time ? entries.filter(entry => entry.analysis.riskLevel === level).length : '—'}</strong>
                </div>
              ))}
            </div>
            <p className="method">Scores reflect permission exposure. Chrome metadata alone cannot establish whether an extension is malicious.</p>
            {scan.error && <p className="notice error" role="alert">{scan.error}</p>}

            <div className="workspace">
              <section className="panel inventory" aria-labelledby="inventory-title">
                <div className="inventory-heading">
                  <h2 id="inventory-title">Installed inventory</h2>
                  <div className="controls">
                    <input type="search" value={query} onChange={event => setQuery(event.target.value)}
                      aria-label="Search installed items" placeholder="Search name, ID or type" />
                    <select value={filter} onChange={event => setFilter(event.target.value)} aria-label="Filter by risk">
                      <option value="all">All risk levels</option>
                      {levels.map(level => <option key={level} value={level}>{levelNames[level]} risk</option>)}
                    </select>
                  </div>
                </div>
                <p className="inventory-status" role="status">
                  {scan.loading ? 'Reading installed items…' :
                    scan.time ? `${visible.length} of ${entries.length} items · Scanned at ${scan.time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` :
                    'No scan results available'}
                </p>
                {visible.length ? (
                  <ul className="items">
                    {visible.map(({ info, analysis }) => (
                      <li key={info.id}>
                        <button type="button" className="item" aria-pressed={selected?.info.id === info.id}
                          aria-controls="extension-details" onClick={() => {
                            setSelectedId(info.id);
                            if (window.matchMedia('(max-width: 820px)').matches) detailPanel.current.focus();
                          }}>
                          <span className="item-label">
                            <strong>{info.name}</strong>
                            <span>{info.enabled ? 'Enabled' : 'Disabled'} · v{info.version}</span>
                          </span>
                          <RiskBadge level={analysis.riskLevel} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : scan.time && <p className="notice">{entries.length ? 'No items match the current filters.' : 'Chrome returned no installed items.'}</p>}
              </section>

              <section className="panel details" id="extension-details" aria-label="Selected item details" ref={detailPanel} tabIndex={-1}>
                {selected ? <ExtensionDetails key={selected.info.id} entry={selected} scanVersion={scan.time?.getTime()} />
                  : <p className="muted">Item details appear here when an item is available.</p>}
              </section>
            </div>
          </>
        ) : <p className="notice panel">Open <strong>BB Web</strong> from the BrowseBlock Chrome extension to view installed items.</p>}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<Dashboard />);
