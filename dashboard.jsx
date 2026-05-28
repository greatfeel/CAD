// Accuracy dashboard — KPIs, trend line, by-process-type bars, engineer table,
// error-type distribution.

function Dashboard() {
  const D = window.SAMPLE_DATA;
  const [timeRange, setTimeRange] = useState('30d');
  const [processFilter, setProcessFilter] = useState('all');

  // KPI calculations
  const totalReviewed = D.byEngineer.reduce((s, e) => s + e.reviewed, 0);
  const totalApproved = D.byEngineer.reduce((s, e) => s + e.approved, 0);
  const accuracy = totalApproved / totalReviewed;
  const recent = D.trend.slice(-7);
  const recentAvg = recent.reduce((s, d) => s + d.accuracy, 0) / recent.length;
  const prevAvg = D.trend.slice(-14, -7).reduce((s, d) => s + d.accuracy, 0) / 7;
  const delta = recentAvg - prevAvg;
  const pending = D.queue.length;
  const avgMin = D.byEngineer.reduce((s, e) => s + e.avgMin, 0) / D.byEngineer.length;

  return (
    <>
      {/* filter bar */}
      <div className="dashfilter">
        <div className="seg">
          {[
            { v: '7d', l: '近 7 天' },
            { v: '30d', l: '近 30 天' },
            { v: '90d', l: '近 90 天' },
            { v: 'custom', l: '自定义' },
          ].map(o => (
            <button key={o.v} className={timeRange === o.v ? 'is-on' : ''}
                    onClick={() => setTimeRange(o.v)}>{o.l}</button>
          ))}
        </div>
        <div className="filt">
          <I.Calendar className="ic-sm" />
          <span className="mono">2026-04-28 — 2026-05-27</span>
        </div>
        <div className="filt">
          <I.Layers className="ic-sm" />
          <span>工艺类型</span>
          <select className="sel" value={processFilter} onChange={e => setProcessFilter(e.target.value)}
                  style={{ width: 'auto', border: 'none', background: 'transparent', padding: '0 4px', color: 'var(--ink)' }}>
            <option value="all">全部</option>
            {D.byProcessType.map(p => <option key={p.type} value={p.type}>{p.type}</option>)}
          </select>
        </div>
        <div className="filt">
          <I.Users className="ic-sm" />
          <span>工程师</span>
          <select className="sel" style={{ width: 'auto', border: 'none', background: 'transparent', padding: '0 4px', color: 'var(--ink)' }}>
            <option>全部</option>
            {D.byEngineer.map(e => <option key={e.name}>{e.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }} />
        <button className="btn is-sm"><I.Refresh className="ic-sm" />刷新</button>
        <button className="btn is-sm"><I.Download className="ic-sm" />导出报表</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: 'var(--bg-2)' }} className="scrollbar-thin">
        {/* KPIs */}
        <div className="kpi-row" style={{ marginBottom: 12 }}>
          <Kpi
            lab="工艺生成准确率"
            val={`${(accuracy * 100).toFixed(1)}%`}
            delta={delta}
            deltaText={`vs 上周 ${delta >= 0 ? '+' : ''}${(delta * 100).toFixed(1)}pp`}
            sparkline={D.trend.slice(-30).map(d => d.accuracy)}
            sparkColor="var(--good)"
          />
          <Kpi
            lab="累计审核任务"
            val={totalReviewed.toLocaleString()}
            delta={1}
            deltaText="本周 +186"
            sparkline={D.trend.slice(-30).map(d => d.reviewed)}
            sparkColor="var(--accent)"
          />
          <Kpi
            lab="待审核任务"
            val={pending}
            delta={-1}
            deltaText="较昨日 -3"
            sparkline={[28, 26, 24, 22, 20, 18, 15, 14, 12, 11, 9, 8, 7, 6]}
            sparkColor="oklch(0.55 0.13 78)"
          />
          <Kpi
            lab="平均处理时长"
            val={`${avgMin.toFixed(1)} min`}
            delta={-1}
            deltaText="较上周 -0.7 min"
            sparkline={[6.2, 6.0, 5.9, 5.8, 5.6, 5.7, 5.5, 5.4, 5.6, 5.3, 5.2, 5.0]}
            sparkColor="var(--purple)"
          />
        </div>

        {/* Charts row 1 */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
          <TrendChart data={D.trend} />
          <ErrorPie data={D.errorDistribution} />
        </div>

        {/* Charts row 2 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          <ProcessTypeChart data={D.byProcessType} />
          <ConfidenceDistribution />
        </div>

        {/* Engineer table */}
        <EngineerTable data={D.byEngineer} />
      </div>
    </>
  );
}

function Kpi({ lab, val, delta, deltaText, sparkline, sparkColor }) {
  const min = Math.min(...sparkline), max = Math.max(...sparkline);
  const range = max - min || 1;
  const w = 220, h = 28;
  const step = w / (sparkline.length - 1);
  const path = sparkline.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(h - ((v - min) / range) * h).toFixed(1)}`).join(' ');
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;
  return (
    <div className="kpi">
      <div className="lab">{lab}</div>
      <div className="val num">{val}</div>
      <div className={`delta ${delta >= 0 ? 'up' : 'dn'}`}>
        {delta >= 0 ? <I.ArrowUp className="ic-sm" /> : <I.ArrowDown className="ic-sm" />}
        {deltaText}
      </div>
      <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" width="100%">
        <path d={area} fill={sparkColor} opacity={0.12} />
        <path d={path} stroke={sparkColor} fill="none" strokeWidth={1.5} strokeLinecap="round" />
      </svg>
    </div>
  );
}

function TrendChart({ data }) {
  const w = 760, h = 220, padL = 36, padR = 12, padT = 14, padB = 28;
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const minY = 0.6, maxY = 1.0;
  const x = (i) => padL + (i / (data.length - 1)) * innerW;
  const y = (v) => padT + (1 - (v - minY) / (maxY - minY)) * innerH;

  const accPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.accuracy).toFixed(1)}`).join(' ');
  const accArea = `${accPath} L ${x(data.length - 1).toFixed(1)} ${h - padB} L ${padL} ${h - padB} Z`;

  // Confidence intervals (mock)
  const upPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(Math.min(0.99, d.accuracy + 0.02)).toFixed(1)}`).join(' ');
  const downPath = data.slice().reverse().map((d, i) => {
    const realI = data.length - 1 - i;
    return `L ${x(realI).toFixed(1)} ${y(Math.max(0.6, d.accuracy - 0.02)).toFixed(1)}`;
  }).join(' ');
  const band = `${upPath} ${downPath} Z`;

  // Y gridlines
  const grid = [0.6, 0.7, 0.8, 0.9, 1.0];

  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">准确率趋势</div>
        <div className="sub">每日 AI 工艺生成审核通过率（30 天）</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 10, fontSize: 11.5, color: 'var(--ink-3)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 2, background: 'var(--accent)' }} />准确率
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 8, background: 'oklch(0.95 0.05 230)' }} />置信区间
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 220 }}>
        {/* gridlines */}
        {grid.map(g => (
          <g key={g}>
            <line x1={padL} x2={w - padR} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            <text x={padL - 6} y={y(g) + 3} textAnchor="end"
                  fontSize="10" fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
              {(g * 100).toFixed(0)}%
            </text>
          </g>
        ))}
        {/* x axis labels (sparse) */}
        {data.map((d, i) => (
          i % 5 === 0 ? (
            <text key={i} x={x(i)} y={h - padB + 14} textAnchor="middle"
                  fontSize="10" fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
              {d.date}
            </text>
          ) : null
        ))}
        {/* band */}
        <path d={band} fill="oklch(0.95 0.05 230)" opacity={0.6} />
        {/* area */}
        <path d={accArea} fill="var(--accent)" opacity={0.10} />
        {/* line */}
        <path d={accPath} stroke="var(--accent)" fill="none" strokeWidth={2} strokeLinecap="round" />
        {/* points */}
        {data.map((d, i) => (
          <circle key={i} cx={x(i)} cy={y(d.accuracy)} r={i === data.length - 1 ? 4 : 2}
                  fill="#fff" stroke="var(--accent)" strokeWidth={i === data.length - 1 ? 2 : 1.5} />
        ))}
        {/* target line */}
        <line x1={padL} x2={w - padR} y1={y(0.85)} y2={y(0.85)}
              stroke="var(--good)" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
        <text x={w - padR - 4} y={y(0.85) - 4} textAnchor="end" fontSize="10" fill="var(--good)">
          目标 85%
        </text>
      </svg>
    </div>
  );
}

function ErrorPie({ data }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  const colors = [
    'var(--bad)',
    'oklch(0.62 0.14 38)',
    'oklch(0.65 0.13 78)',
    'oklch(0.62 0.12 130)',
    'oklch(0.55 0.12 175)',
    'var(--accent)',
    'oklch(0.55 0.14 265)',
    'var(--purple)',
  ];
  let cum = 0;
  const slices = data.map((d, i) => {
    const start = cum / total;
    cum += d.count;
    const end = cum / total;
    return { ...d, start, end, color: colors[i % colors.length] };
  });

  const cx = 70, cy = 70, r = 60, inner = 36;
  const arc = (s, e) => {
    const a0 = s * Math.PI * 2 - Math.PI / 2;
    const a1 = e * Math.PI * 2 - Math.PI / 2;
    const large = (e - s) > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + inner * Math.cos(a1), y2 = cy + inner * Math.sin(a1);
    const x3 = cx + inner * Math.cos(a0), y3 = cy + inner * Math.sin(a0);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${inner} ${inner} 0 ${large} 0 ${x3} ${y3} Z`;
  };

  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">错误类型分布</div>
        <div className="sub">基于反馈数据 · 30 天</div>
      </div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <svg viewBox="0 0 140 140" width="140" height="140" style={{ flexShrink: 0 }}>
          {slices.map(s => <path key={s.code} d={arc(s.start, s.end)} fill={s.color} />)}
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--ink)" fontFamily="JetBrains Mono, monospace">
            {total}
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="var(--ink-3)">总反馈数</text>
        </svg>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          {slices.slice(0, 6).map(s => (
            <div key={s.code} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
              <span className="mono dim" style={{ fontSize: 10 }}>{s.code}</span>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</span>
              <span className="num" style={{ color: 'var(--ink-2)' }}>{s.count}</span>
              <span className="num dim" style={{ width: 40, textAlign: 'right' }}>{(s.count / total * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProcessTypeChart({ data }) {
  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">分工艺类型准确率</div>
        <div className="sub">按生成量从高到低</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {data.map(p => {
          const lvl = confLevel(p.accuracy);
          const color = lvl === 'high' ? 'var(--good)' : lvl === 'mid' ? 'oklch(0.65 0.13 78)' : 'var(--bad)';
          return (
            <div key={p.type} className="barrow">
              <span className="lab">{p.type}</span>
              <span className="bar-bg">
                <span className="bar-fg" style={{ width: `${p.accuracy * 100}%`, background: color }} />
              </span>
              <span className="val num">{(p.accuracy * 100).toFixed(0)}%</span>
              <span className="num dim" style={{ width: 60, textAlign: 'right', fontSize: 11 }}>{p.accurate}/{p.total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ConfidenceDistribution() {
  // Histogram of confidence values
  const buckets = [
    { range: '50-60', count: 12, color: 'var(--bad)' },
    { range: '60-70', count: 28, color: 'oklch(0.62 0.14 38)' },
    { range: '70-75', count: 64, color: 'oklch(0.65 0.14 60)' },
    { range: '75-80', count: 102, color: 'oklch(0.68 0.13 78)' },
    { range: '80-85', count: 184, color: 'oklch(0.66 0.12 130)' },
    { range: '85-90', count: 248, color: 'oklch(0.62 0.12 152)' },
    { range: '90-95', count: 186, color: 'var(--good)' },
    { range: '95-100', count: 84, color: 'oklch(0.55 0.12 152)' },
  ];
  const max = Math.max(...buckets.map(b => b.count));
  const w = 360, h = 140, padL = 28, padR = 8, padT = 8, padB = 24;
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const bw = innerW / buckets.length;
  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">置信度分布</div>
        <div className="sub">AI 生成任务的置信度分桶</div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%' }}>
        {[0, 0.25, 0.5, 0.75, 1].map(t => (
          <line key={t} x1={padL} x2={w - padR}
                y1={padT + innerH * (1 - t)} y2={padT + innerH * (1 - t)}
                stroke="var(--line)" />
        ))}
        {buckets.map((b, i) => {
          const bh = (b.count / max) * innerH;
          return (
            <g key={b.range}>
              <rect x={padL + i * bw + 3} y={padT + innerH - bh}
                    width={bw - 6} height={bh} fill={b.color} rx={2} />
              <text x={padL + i * bw + bw / 2} y={padT + innerH - bh - 4}
                    textAnchor="middle" fontSize="9" fill="var(--ink-3)"
                    fontFamily="JetBrains Mono, monospace">{b.count}</text>
              <text x={padL + i * bw + bw / 2} y={h - 6}
                    textAnchor="middle" fontSize="9" fill="var(--ink-3)"
                    fontFamily="JetBrains Mono, monospace">{b.range}</text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--ink-3)', justifyContent: 'space-between', paddingTop: 4 }}>
        <span><span className="conf-dot conf-low" /> 低 (&lt; 70%): 40</span>
        <span><span className="conf-dot conf-mid" /> 中 (70–85%): 350</span>
        <span><span className="conf-dot conf-high" /> 高 (≥ 85%): 518</span>
      </div>
    </div>
  );
}

function EngineerTable({ data }) {
  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">工程师维度</div>
        <div className="sub">审核工作量、通过率与处理速度</div>
        <div style={{ flex: 1 }} />
        <div className="seg" style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 6, padding: 2 }}>
          <button className="is-on" style={{ appearance: 'none', border: 0, background: 'var(--surface)', padding: '3px 10px', borderRadius: 4, fontSize: 11.5 }}>通过率</button>
          <button style={{ appearance: 'none', border: 0, background: 'transparent', padding: '3px 10px', borderRadius: 4, fontSize: 11.5, color: 'var(--ink-3)' }}>处理速度</button>
          <button style={{ appearance: 'none', border: 0, background: 'transparent', padding: '3px 10px', borderRadius: 4, fontSize: 11.5, color: 'var(--ink-3)' }}>反馈贡献</button>
        </div>
      </div>
      <table className="t">
        <thead>
          <tr>
            <th style={{ width: 32 }}>#</th>
            <th>工程师</th>
            <th>部门</th>
            <th style={{ width: 110 }}>已审核</th>
            <th style={{ width: 90 }}>通过</th>
            <th style={{ width: 90 }}>驳回</th>
            <th style={{ width: 90 }}>修改后入库</th>
            <th style={{ width: 110 }}>通过率</th>
            <th style={{ width: 110 }}>平均处理时长</th>
          </tr>
        </thead>
        <tbody>
          {data.map((e, i) => {
            const passRate = e.approved / e.reviewed;
            return (
              <tr key={e.name}>
                <td className="dim mono">{i + 1}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: '50%',
                      background: ['oklch(0.55 0.14 18)', 'oklch(0.55 0.14 220)', 'oklch(0.55 0.14 130)', 'oklch(0.55 0.14 290)', 'oklch(0.55 0.14 60)'][i],
                      display: 'grid', placeItems: 'center', color: '#fff', fontSize: 10, fontWeight: 600,
                    }}>{e.name.slice(0, 1)}</div>
                    <span style={{ fontWeight: 500 }}>{e.name}</span>
                  </div>
                </td>
                <td className="dim">{e.dept}</td>
                <td className="num">{e.reviewed}</td>
                <td className="num" style={{ color: 'var(--good)' }}>{e.approved}</td>
                <td className="num" style={{ color: 'var(--bad)' }}>{e.rejected}</td>
                <td className="num" style={{ color: 'oklch(0.55 0.12 78)' }}>{e.amended}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      flex: 1, height: 6, background: 'var(--bg-3)', borderRadius: 3, overflow: 'hidden',
                    }}>
                      <div style={{ width: `${passRate * 100}%`, height: '100%', background: 'var(--good)' }} />
                    </div>
                    <span className="num" style={{ width: 42, textAlign: 'right', fontWeight: 500 }}>{(passRate * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="num">{e.avgMin} min</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

Object.assign(window, { Dashboard });
