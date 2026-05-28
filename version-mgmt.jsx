// Model version management — show last 3 versions + current + canary,
// with metrics comparison and rollback.

function VersionMgmt() {
  // version list — index 0 is the live model. We keep last 3 history versions.
  const [versions, setVersions] = useState([
    {
      id: 'v4.1', tag: 'production', status: 'live',
      releasedAt: '2026-05-21 09:30', releaseBy: '系统自动',
      baseModel: 'process-llm', trainSamples: 14206,
      acc: 0.884, latency: 1180, qps: 14.2, p95: 1480,
      changes: '集成 2026-04-20 至 2026-05-18 期间 1,420 条反馈；重点优化 E07/E04 类错误',
      notes: '当前在线版本',
    },
    {
      id: 'v4.2-canary', tag: 'canary', status: 'canary',
      releasedAt: '2026-05-27 18:00', releaseBy: '系统自动 (LoRA)',
      baseModel: 'process-llm', trainSamples: 96,
      acc: 0.890, latency: 1212, qps: 0.7, p95: 1520,
      changes: '基于 v4.1 LoRA 增量微调；优先解决 E07 尺寸识别问题',
      notes: '灰度 5% 流量 · 24h 评估窗口剩余 8h',
    },
    {
      id: 'v4.0', tag: 'history', status: 'archived',
      releasedAt: '2026-05-08 14:12', releaseBy: '系统自动',
      baseModel: 'process-llm', trainSamples: 12780,
      acc: 0.878, latency: 1240, qps: 0, p95: 1560,
      changes: '集成 2026-04-08 至 2026-05-06 期间 1,180 条反馈',
      notes: '已归档，可回滚',
    },
    {
      id: 'v3.9', tag: 'history', status: 'archived',
      releasedAt: '2026-04-24 11:05', releaseBy: '人工触发 / 郭锐',
      baseModel: 'process-llm', trainSamples: 11600,
      acc: 0.862, latency: 1320, qps: 0, p95: 1640,
      changes: '全量微调，迁移基础模型至 Qwen2.5-32B-Instruct',
      notes: '已归档，可回滚',
    },
    {
      id: 'v3.8', tag: 'history', status: 'archived',
      releasedAt: '2026-04-09 16:40', releaseBy: '人工触发 / 郭锐',
      baseModel: 'process-llm', trainSamples: 10840,
      acc: 0.849, latency: 1380, qps: 0, p95: 1720,
      changes: '修复 E03 工序顺序错误专项；引入工艺规则约束解码',
      notes: '已归档，可回滚',
    },
  ]);

  const live = versions.find(v => v.status === 'live');
  const canary = versions.find(v => v.status === 'canary');
  const history = versions.filter(v => v.status === 'archived').slice(0, 3);

  const [selected, setSelected] = useState(['v4.1', 'v4.0']);
  const [compareOpen, setCompareOpen] = useState(true);
  const [rollbackTarget, setRollbackTarget] = useState(null);

  const toggleSelect = (id) => {
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  return (
    <>
      <div className="dashfilter">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <I.Branch />
          <span style={{ fontWeight: 500 }}>模型版本管理</span>
          <span className="dim" style={{ fontSize: 11.5 }}>· 保留最近 3 个历史版本可回滚</span>
        </div>
        <div style={{ flex: 1 }} />
        <div className="filt">
          <I.Box className="ic-sm" />
          <span>模型</span>
          <select className="sel" style={{ width: 'auto', border: 'none', background: 'transparent', padding: '0 4px' }}>
            <option>process-llm</option>
            <option>cad-vision</option>
          </select>
        </div>
        <button className="btn is-sm"><I.Download className="ic-sm" />导出版本清单</button>
        <button className="btn is-sm is-primary"><I.Plus className="ic-sm" />新建版本</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: 'var(--bg-2)' }} className="scrollbar-thin">

        {/* live + canary */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12, marginBottom: 12 }}>
          <VersionHero v={live} kind="live" onSelect={() => toggleSelect(live.id)} selected={selected.includes(live.id)} />
          {canary && <VersionHero v={canary} kind="canary" onSelect={() => toggleSelect(canary.id)} selected={selected.includes(canary.id)} />}
        </div>

        {/* history list */}
        <div className="chart-card" style={{ marginBottom: 12 }}>
          <div className="head">
            <I.History />
            <div className="title">历史版本</div>
            <div className="sub">最近 3 个可回滚</div>
            <div style={{ flex: 1 }} />
            <span className="dim num" style={{ fontSize: 11 }}>{history.length} / 3</span>
          </div>
          <table className="t">
            <thead>
              <tr>
                <th style={{ width: 32 }} />
                <th style={{ width: 110 }}>版本</th>
                <th style={{ width: 160 }}>发布时间</th>
                <th style={{ width: 130 }}>发布方</th>
                <th style={{ width: 100 }}>训练样本</th>
                <th style={{ width: 100 }}>准确率</th>
                <th style={{ width: 100 }}>P95 延迟</th>
                <th>说明</th>
                <th style={{ width: 180 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {history.map(v => {
                const isSel = selected.includes(v.id);
                return (
                  <tr key={v.id} style={{ background: isSel ? 'var(--accent-bg)' : undefined }}>
                    <td>
                      <input type="checkbox" checked={isSel} onChange={() => toggleSelect(v.id)} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <I.Box className="ic-sm" />
                        <span className="mono" style={{ fontWeight: 500 }}>{v.id}</span>
                      </div>
                    </td>
                    <td className="dim mono">{v.releasedAt}</td>
                    <td>{v.releaseBy}</td>
                    <td className="num">{v.trainSamples.toLocaleString()}</td>
                    <td><ConfPill c={v.acc} /></td>
                    <td className="num">{v.p95} ms</td>
                    <td style={{ fontSize: 12, color: 'var(--ink-2)' }}>{v.changes}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn is-sm"><I.Eye className="ic-sm" />详情</button>
                        <button className="btn is-sm is-primary"
                                onClick={() => setRollbackTarget(v)}>
                          <I.Rewind className="ic-sm" />回滚至此
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: 10, background: 'var(--bg-2)', borderRadius: 6, fontSize: 11.5, color: 'var(--ink-3)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <I.Info className="ic-sm" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>系统保留最近 <b style={{ color: 'var(--ink-2)' }}>3 个</b> 历史版本，更早版本将被自动清理；如需保留更早版本，请点击对应版本"详情 → 标记为长期保留"。</span>
          </div>
        </div>

        {/* timeline */}
        <Timeline versions={versions} marginBottom={12} />

        {/* compare */}
        {compareOpen && selected.length === 2 && (
          <CompareCard versions={versions} selected={selected} onClose={() => setCompareOpen(false)} />
        )}
      </div>

      {/* rollback modal */}
      {rollbackTarget && (
        <RollbackModal target={rollbackTarget} current={live}
                       onClose={() => setRollbackTarget(null)} />
      )}
    </>
  );
}

function VersionHero({ v, kind, onSelect, selected }) {
  const isLive = kind === 'live';
  return (
    <div className="chart-card" style={{
      borderColor: isLive ? 'oklch(0.80 0.10 152)' : 'oklch(0.80 0.10 60)',
      borderWidth: 1.5,
    }}>
      <div className="head">
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: isLive ? 'var(--good-bg)' : 'var(--warn-bg)',
          color: isLive ? 'var(--good)' : 'oklch(0.50 0.13 60)',
          display: 'grid', placeItems: 'center',
        }}>
          {isLive ? <I.Activity className="ic-lg" /> : <I.Zap className="ic-lg" />}
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>{v.id}</span>
            <span className={`pill ${isLive ? 'pill-good' : 'pill-warn'}`}>
              {isLive ? <I.Activity className="ic-sm" /> : <I.Zap className="ic-sm" />}
              {isLive ? '生产环境' : `灰度 ${v.qps > 0 ? '5%' : ''}`}
            </span>
          </div>
          <div className="dim" style={{ fontSize: 11.5 }}>{v.notes}</div>
        </div>
        <div style={{ flex: 1 }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--ink-3)' }}>
          <input type="checkbox" checked={selected} onChange={onSelect} />
          对比
        </label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        <Meta lab="准确率"    val={`${(v.acc * 100).toFixed(1)}%`} mono tone="good" />
        <Meta lab="P95 延迟"  val={`${v.p95} ms`} mono />
        <Meta lab="实时 QPS"  val={v.qps.toFixed(1)} mono tone="accent" />
        <Meta lab="训练样本"  val={v.trainSamples.toLocaleString()} mono />
      </div>
      <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.55, padding: 10, background: 'var(--bg-2)', borderRadius: 6 }}>
        <span className="dim" style={{ fontSize: 11 }}>本次更新</span><br />
        {v.changes}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {isLive ? (
          <>
            <button className="btn is-sm" style={{ flex: 1, justifyContent: 'center' }}><I.History className="ic-sm" />部署历史</button>
            <button className="btn is-sm" style={{ flex: 1, justifyContent: 'center' }}><I.Eye className="ic-sm" />API 文档</button>
          </>
        ) : (
          <>
            <button className="btn is-sm is-success" style={{ flex: 1, justifyContent: 'center' }}><I.CheckCircle className="ic-sm" />提前晋升</button>
            <button className="btn is-sm is-danger" style={{ flex: 1, justifyContent: 'center' }}><I.X className="ic-sm" />取消灰度</button>
          </>
        )}
      </div>
    </div>
  );
}

function Timeline({ versions }) {
  // chronological — oldest first
  const sorted = [...versions].sort((a, b) => a.releasedAt.localeCompare(b.releasedAt));
  return (
    <div className="chart-card" style={{ marginBottom: 12 }}>
      <div className="head">
        <I.Clock />
        <div className="title">发布时间线</div>
        <div className="sub">近 6 周</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 10, fontSize: 11, color: 'var(--ink-3)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--good)' }} />生产</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'oklch(0.62 0.13 60)' }} />灰度</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ink-4)' }} />归档</span>
        </div>
      </div>
      <div style={{ position: 'relative', padding: '20px 0 8px' }}>
        <div style={{ position: 'absolute', left: 16, right: 16, top: '50%', height: 2, background: 'var(--line)' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
          {sorted.map((v, i) => {
            const color = v.status === 'live' ? 'var(--good)'
                        : v.status === 'canary' ? 'oklch(0.62 0.13 60)'
                        : 'var(--ink-4)';
            return (
              <div key={v.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, position: 'relative', flex: 1 }}>
                <span className="num dim" style={{ fontSize: 10.5, position: 'absolute', top: -6 }}>
                  {v.releasedAt.slice(5, 10)}
                </span>
                <div style={{
                  marginTop: 10,
                  width: v.status === 'live' ? 16 : 12,
                  height: v.status === 'live' ? 16 : 12,
                  borderRadius: '50%', background: '#fff',
                  border: `${v.status === 'live' ? 3 : 2}px solid ${color}`,
                  position: 'relative', zIndex: 1,
                }} />
                <span className="mono" style={{ fontSize: 11.5, fontWeight: v.status === 'live' ? 600 : 400, color: 'var(--ink)' }}>
                  {v.id}
                </span>
                <span className="num" style={{ fontSize: 10.5, color: color, fontWeight: 500 }}>
                  {(v.acc * 100).toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CompareCard({ versions, selected, onClose }) {
  const [a, b] = selected.map(id => versions.find(v => v.id === id));
  if (!a || !b) return null;

  const metrics = [
    { key: 'acc',          lab: '准确率',     fmt: v => `${(v * 100).toFixed(2)}%`, better: 'high' },
    { key: 'p95',          lab: 'P95 延迟',   fmt: v => `${v} ms`,                   better: 'low'  },
    { key: 'latency',      lab: '平均延迟',   fmt: v => `${v} ms`,                   better: 'low'  },
    { key: 'trainSamples', lab: '训练样本',   fmt: v => v.toLocaleString(),          better: null   },
  ];

  return (
    <div className="chart-card">
      <div className="head">
        <I.Diff />
        <div className="title">版本对比</div>
        <div className="sub">{a.id} vs {b.id}</div>
        <div style={{ flex: 1 }} />
        <button className="btn is-sm is-ghost" onClick={onClose}><I.X className="ic-sm" /></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 1fr', gap: 0, alignItems: 'stretch' }}>
        <CompareCol v={a} side="left" />
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: 'var(--ink-3)', fontSize: 10, padding: '0 8px',
        }}>
          <I.ArrowR style={{ color: 'var(--ink-4)' }} />
          <span style={{ marginTop: 4 }}>对比</span>
        </div>
        <CompareCol v={b} side="right" />
      </div>
      <table className="t">
        <thead>
          <tr>
            <th>指标</th>
            <th style={{ width: '30%' }}>{a.id}</th>
            <th style={{ width: 100, textAlign: 'center' }}>差异</th>
            <th style={{ width: '30%' }}>{b.id}</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map(m => {
            const va = a[m.key], vb = b[m.key];
            const diff = vb - va;
            const goodForB = (m.better === 'high' && diff > 0) || (m.better === 'low' && diff < 0);
            const goodForA = (m.better === 'high' && diff < 0) || (m.better === 'low' && diff > 0);
            return (
              <tr key={m.key}>
                <td style={{ color: 'var(--ink-3)' }}>{m.lab}</td>
                <td className="num" style={{ color: goodForA ? 'var(--good)' : 'var(--ink)', fontWeight: goodForA ? 600 : 400 }}>
                  {m.fmt(va)}
                </td>
                <td style={{ textAlign: 'center' }} className="num">
                  {m.better && (
                    <span className={`pill ${goodForB ? 'pill-good' : goodForA ? 'pill-bad' : 'pill-neutral'}`}>
                      {diff > 0 ? '+' : ''}{m.key === 'acc' ? `${(diff * 100).toFixed(2)}pp` : Math.round(diff)}
                    </span>
                  )}
                  {!m.better && <span className="dim">—</span>}
                </td>
                <td className="num" style={{ color: goodForB ? 'var(--good)' : 'var(--ink)', fontWeight: goodForB ? 600 : 400 }}>
                  {m.fmt(vb)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CompareCol({ v, side }) {
  return (
    <div style={{ padding: 12, background: 'var(--bg-2)', borderRadius: 6, border: '1px solid var(--line)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <I.Box className="ic-sm" />
        <span className="mono" style={{ fontWeight: 600, fontSize: 14 }}>{v.id}</span>
        {v.status === 'live' && <span className="pill pill-good">生产</span>}
        {v.status === 'canary' && <span className="pill pill-warn">灰度</span>}
        {v.status === 'archived' && <span className="pill pill-neutral">归档</span>}
      </div>
      <div className="dim mono" style={{ fontSize: 11, marginBottom: 4 }}>{v.releasedAt}</div>
      <div style={{ fontSize: 11.5, color: 'var(--ink-2)', lineHeight: 1.5 }}>{v.changes}</div>
    </div>
  );
}

function RollbackModal({ target, current, onClose }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'oklch(0.20 0.012 250 / 0.45)',
      zIndex: 100, display: 'grid', placeItems: 'center',
      animation: 'fadeIn .15s ease-out',
    }}>
      <style>{`@keyframes fadeIn { from { opacity:0 } to { opacity:1 } }`}</style>
      <div style={{
        background: 'var(--surface)', borderRadius: 12, boxShadow: '0 24px 60px oklch(0 0 0 / .3)',
        width: 520, overflow: 'hidden',
      }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <I.Rewind style={{ color: 'oklch(0.55 0.13 60)' }} />
          <div style={{ fontWeight: 600 }}>确认回滚到 {target.id}？</div>
          <div style={{ flex: 1 }} />
          <button className="btn is-sm is-ghost" onClick={onClose}><I.X className="ic-sm" /></button>
        </div>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{
            padding: 12, background: 'var(--warn-bg)', borderRadius: 6,
            fontSize: 12.5, color: 'oklch(0.40 0.13 78)', display: 'flex', gap: 10,
          }}>
            <I.Alert style={{ marginTop: 1, flexShrink: 0 }} />
            <span>回滚后线上模型将立即切换到 <b className="mono">{target.id}</b>，<b className="mono">{current.id}</b> 自动归档。在线学习产生的灰度版本会被自动取消。</span>
          </div>
          <table className="t" style={{ border: '1px solid var(--line)', borderRadius: 6, overflow: 'hidden' }}>
            <thead>
              <tr>
                <th>指标</th>
                <th>当前 {current.id}</th>
                <th>回滚至 {target.id}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="dim">准确率</td><td className="mono">{(current.acc * 100).toFixed(2)}%</td><td className="mono" style={{ color: target.acc < current.acc ? 'var(--bad)' : 'var(--good)' }}>{(target.acc * 100).toFixed(2)}% ({((target.acc - current.acc) * 100).toFixed(2)}pp)</td></tr>
              <tr><td className="dim">P95 延迟</td><td className="mono">{current.p95} ms</td><td className="mono">{target.p95} ms ({target.p95 - current.p95 > 0 ? '+' : ''}{target.p95 - current.p95})</td></tr>
              <tr><td className="dim">训练样本</td><td className="mono">{current.trainSamples.toLocaleString()}</td><td className="mono">{target.trainSamples.toLocaleString()}</td></tr>
            </tbody>
          </table>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" />
            <span>同时清空当前在线学习优化队列中的样本</span>
          </label>
        </div>
        <div style={{ padding: 12, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--bg-2)' }}>
          <button className="btn" onClick={onClose}>取消</button>
          <button className="btn is-danger" onClick={onClose}>
            <I.Rewind className="ic-sm" />确认回滚
          </button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { VersionMgmt });
