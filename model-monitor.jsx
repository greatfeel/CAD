// Model performance monitoring dashboard — live-feel metrics for the inference service.

function ModelMonitor() {
  const D = window.SAMPLE_DATA;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 2000);
    return () => clearInterval(t);
  }, []);

  // synthesize "live" metrics that wiggle a little each tick
  const seed = tick * 0.6;
  const live = {
    qps: 14 + Math.sin(seed) * 2 + Math.random() * 1.2,
    latency: 1180 + Math.sin(seed * 1.2) * 80 + Math.random() * 40,
    accuracy: 0.873 + Math.sin(seed * 0.4) * 0.005,
    queueDepth: Math.max(0, Math.round(6 + Math.sin(seed * 0.7) * 4 + Math.random() * 2)),
    gpuUtil: 62 + Math.sin(seed * 0.9) * 12,
    gpuMem: 18.4 + Math.sin(seed * 0.5) * 1.2,
    errors: Math.max(0, Math.round(2 + Math.sin(seed) * 1.5)),
  };

  return (
    <>
      <div className="dashfilter">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-2)' }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--good)',
            boxShadow: '0 0 0 0 oklch(0.62 0.12 152 / 0.6)',
            animation: 'pulse 1.8s infinite',
          }} />
          <span style={{ fontWeight: 500 }}>实时</span>
          <span className="dim" style={{ fontSize: 11.5 }}>· 2 秒刷新一次</span>
        </div>
        <style>{`@keyframes pulse {
          0% { box-shadow: 0 0 0 0 oklch(0.62 0.12 152 / 0.5); }
          70% { box-shadow: 0 0 0 8px oklch(0.62 0.12 152 / 0); }
          100% { box-shadow: 0 0 0 0 oklch(0.62 0.12 152 / 0); }
        }`}</style>
        <div className="filt">
          <I.Box className="ic-sm" />
          <span>模型</span>
          <select className="sel" style={{ width: 'auto', border: 'none', background: 'transparent', padding: '0 4px' }}>
            <option>process-llm · v4.1 (当前)</option>
            <option>cad-vision · v3.2 (当前)</option>
          </select>
        </div>
        <div className="filt">
          <I.Calendar className="ic-sm" />
          <span className="mono">近 24 小时</span>
        </div>
        <div style={{ flex: 1 }} />
        <button className="btn is-sm"><I.Refresh className="ic-sm" />立即刷新</button>
        <button className="btn is-sm is-primary"><I.Bell className="ic-sm" />告警订阅</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: 'var(--bg-2)' }} className="scrollbar-thin">

        {/* live KPI strip */}
        <div className="kpi-row" style={{ marginBottom: 12 }}>
          <LiveKpi
            lab="实时准确率" val={`${(live.accuracy * 100).toFixed(1)}%`}
            delta={0.4} deltaText="过去 1 小时 +0.4pp"
            tone="good"
            spark={Array.from({ length: 30 }, (_, i) => 0.86 + Math.sin(i / 3 + tick * 0.1) * 0.02)}
          />
          <LiveKpi
            lab="请求量 (QPS)" val={live.qps.toFixed(1)}
            delta={1} deltaText="同比昨日 +12%"
            tone="accent"
            spark={Array.from({ length: 30 }, (_, i) => 12 + Math.sin(i / 2.5 + tick * 0.1) * 3 + i * 0.05)}
          />
          <LiveKpi
            lab="P95 延迟" val={`${live.latency.toFixed(0)} ms`}
            delta={-1} deltaText="较基线 -80ms"
            tone="purple"
            spark={Array.from({ length: 30 }, (_, i) => 1200 + Math.sin(i / 2 + tick * 0.1) * 100)}
          />
          <LiveKpi
            lab="待推理队列" val={live.queueDepth}
            delta={live.queueDepth > 8 ? 1 : -1}
            deltaText={live.queueDepth > 8 ? '高于阈值 (8)' : '低于阈值'}
            tone={live.queueDepth > 8 ? 'warn' : 'good'}
            spark={Array.from({ length: 30 }, (_, i) => Math.max(0, 6 + Math.sin(i / 2 + tick * 0.1) * 4))}
          />
        </div>

        {/* dual chart */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
          <LiveAccuracyChart tick={tick} />
          <ResourceUsage gpu={live.gpuUtil} mem={live.gpuMem} />
        </div>

        {/* model overview + alerts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12, marginBottom: 12 }}>
          <ModelOverview live={live} />
          <AlertFeed />
        </div>

        {/* request distribution */}
        <RequestBreakdown />
      </div>
    </>
  );
}

function LiveKpi({ lab, val, delta, deltaText, tone, spark }) {
  const colors = {
    good: 'var(--good)',
    bad: 'var(--bad)',
    warn: 'oklch(0.62 0.13 78)',
    accent: 'var(--accent)',
    purple: 'var(--purple)',
  };
  const c = colors[tone];
  const min = Math.min(...spark), max = Math.max(...spark);
  const range = max - min || 1;
  const w = 220, h = 32;
  const step = w / (spark.length - 1);
  const path = spark.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(h - ((v - min) / range) * h).toFixed(1)}`).join(' ');
  return (
    <div className="kpi">
      <div className="lab" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          width: 6, height: 6, borderRadius: '50%', background: c,
          boxShadow: `0 0 6px ${c}`,
        }} />
        {lab}
      </div>
      <div className="val num" style={{ color: 'var(--ink)' }}>{val}</div>
      <div className={`delta ${delta >= 0 ? 'up' : 'dn'}`}>
        {delta >= 0 ? <I.ArrowUp className="ic-sm" /> : <I.ArrowDown className="ic-sm" />}
        {deltaText}
      </div>
      <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" width="100%">
        <path d={`${path} L ${w} ${h} L 0 ${h} Z`} fill={c} opacity={0.10} />
        <path d={path} stroke={c} fill="none" strokeWidth={1.5} strokeLinecap="round" />
      </svg>
    </div>
  );
}

function LiveAccuracyChart({ tick }) {
  // 60-point rolling series
  const data = useMemo(() => {
    const arr = [];
    const N = 60;
    for (let i = 0; i < N; i++) {
      arr.push({
        t: i,
        acc: 0.86 + Math.sin(i / 5) * 0.015 + (Math.random() - 0.5) * 0.008,
        qps: 12 + Math.sin(i / 3) * 3 + Math.random() * 1.2,
      });
    }
    return arr;
  // recompute every tick so it scrolls
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const w = 760, h = 240, padL = 40, padR = 50, padT = 14, padB = 30;
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const x = (i) => padL + (i / (data.length - 1)) * innerW;

  // accuracy: left axis [0.80, 0.95]
  const yA = (v) => padT + (1 - (v - 0.80) / 0.15) * innerH;
  // qps: right axis [0, 25]
  const yQ = (v) => padT + (1 - v / 25) * innerH;

  const accPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${yA(d.acc).toFixed(1)}`).join(' ');
  const qpsBars = data.map((d, i) => {
    const bx = x(i) - innerW / data.length / 2 + 1;
    const bw = innerW / data.length - 2;
    const by = yQ(d.qps);
    const bh = (h - padB) - by;
    return <rect key={i} x={bx} y={by} width={bw} height={bh} fill="oklch(0.55 0.12 230)" opacity={0.18} />;
  });

  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">准确率 & 吞吐量 · 实时</div>
        <div className="sub">每分钟采样 · 滚动 60 分钟</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 10, fontSize: 11.5, color: 'var(--ink-3)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 2, background: 'var(--accent)' }} />准确率
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 8, background: 'oklch(0.55 0.12 230)', opacity: .3 }} />QPS
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 240 }}>
        {[0.80, 0.85, 0.90, 0.95].map(g => (
          <g key={g}>
            <line x1={padL} x2={w - padR} y1={yA(g)} y2={yA(g)} stroke="var(--line)" />
            <text x={padL - 6} y={yA(g) + 3} textAnchor="end" fontSize="10" fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
              {(g * 100).toFixed(0)}%
            </text>
          </g>
        ))}
        {/* right axis labels */}
        {[0, 10, 20].map(g => (
          <text key={g} x={w - padR + 6} y={yQ(g) + 3} fontSize="10" fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">{g}</text>
        ))}
        {qpsBars}
        <path d={accPath} stroke="var(--accent)" fill="none" strokeWidth={2} strokeLinecap="round" />
        <circle cx={x(data.length - 1)} cy={yA(data[data.length - 1].acc)} r={4}
                fill="#fff" stroke="var(--accent)" strokeWidth={2}>
          <animate attributeName="r" values="4;6;4" dur="1.6s" repeatCount="indefinite" />
        </circle>
        {/* x labels */}
        {[-60, -45, -30, -15, 0].map((m, i) => (
          <text key={m} x={padL + (i / 4) * innerW} y={h - 12} textAnchor="middle"
                fontSize="10" fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
            {m === 0 ? 'now' : `${m}m`}
          </text>
        ))}
      </svg>
    </div>
  );
}

function ResourceUsage({ gpu, mem }) {
  return (
    <div className="chart-card">
      <div className="head">
        <div className="title">资源占用</div>
        <div className="sub">推理集群（2× A10）</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 0' }}>
        <Ring lab="GPU 利用率" val={gpu} unit="%" max={100} color="var(--accent)" />
        <Ring lab="显存占用"   val={mem} unit="GB / 24" max={24} color="var(--purple)" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, paddingTop: 4 }}>
          <Tile lab="CPU"     val="34%"     tone="good" />
          <Tile lab="网络入"   val="42MB/s"  tone="good" />
          <Tile lab="网络出"   val="28MB/s"  tone="good" />
          <Tile lab="磁盘 IO"  val="低"      tone="good" />
        </div>
      </div>
    </div>
  );
}

function Ring({ lab, val, unit, max, color }) {
  const pct = (val / max) * 100;
  const r = 22, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg viewBox="0 0 56 56" width="56" height="56">
        <circle cx={28} cy={28} r={r} stroke="var(--bg-3)" strokeWidth={5} fill="none" />
        <circle cx={28} cy={28} r={r} stroke={color} strokeWidth={5} fill="none"
                strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off}
                transform="rotate(-90 28 28)" />
        <text x={28} y={32} textAnchor="middle" fontSize="13" fontWeight="600"
              fill="var(--ink)" fontFamily="JetBrains Mono, monospace">
          {Math.round(pct)}%
        </text>
      </svg>
      <div style={{ flex: 1 }}>
        <div className="dim" style={{ fontSize: 11.5 }}>{lab}</div>
        <div className="num" style={{ fontSize: 14, fontWeight: 500 }}>{val.toFixed(1)} <span className="dim" style={{ fontSize: 11 }}>{unit}</span></div>
      </div>
    </div>
  );
}

function Tile({ lab, val, tone }) {
  const cmap = { good: 'var(--good)', warn: 'oklch(0.55 0.13 78)', bad: 'var(--bad)' };
  return (
    <div style={{ padding: 8, background: 'var(--bg-2)', borderRadius: 6, border: '1px solid var(--line)' }}>
      <div className="dim" style={{ fontSize: 10.5 }}>{lab}</div>
      <div className="num" style={{ fontSize: 13, fontWeight: 500, color: cmap[tone] }}>{val}</div>
    </div>
  );
}

function ModelOverview({ live }) {
  return (
    <div className="chart-card">
      <div className="head">
        <I.Box />
        <div className="title">当前在线模型</div>
        <div className="sub">production endpoint</div>
        <div style={{ flex: 1 }} />
        <span className="pill pill-good"><I.CheckCircle className="ic-sm" />健康</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
        <Meta lab="模型" val="process-llm" mono />
        <Meta lab="版本" val="v4.1" mono tone="accent" />
        <Meta lab="部署时间" val="2026-05-21 09:30" mono />
        <Meta lab="累计推理" val="184,206" mono />
        <Meta lab="基础准确率" val="88.4%" mono tone="good" />
        <Meta lab="实时准确率" val={`${(live.accuracy * 100).toFixed(1)}%`} mono tone="good" />
        <Meta lab="今日请求" val="3,418" mono />
        <Meta lab="今日错误" val={`${live.errors}`} mono tone={live.errors > 5 ? 'warn' : 'good'} />
      </div>
      <div style={{ padding: 10, background: 'var(--accent-bg)', borderRadius: 6, fontSize: 12, color: 'oklch(0.40 0.10 230)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <I.Info className="ic-sm" style={{ marginTop: 2, flexShrink: 0 }} />
        <span>当前模型已集成 2026-05-21 之前 1,420 条人工反馈，下一轮 LoRA 微调预计于 <b className="mono">05-30 02:00</b> 自动触发。</span>
      </div>
    </div>
  );
}

function Meta({ lab, val, mono, tone }) {
  const cmap = { good: 'var(--good)', warn: 'oklch(0.55 0.13 78)', bad: 'var(--bad)', accent: 'var(--accent)' };
  return (
    <div style={{ padding: '8px 10px', background: 'var(--bg-2)', borderRadius: 6, border: '1px solid var(--line)' }}>
      <div className="dim" style={{ fontSize: 10.5, letterSpacing: '.02em' }}>{lab}</div>
      <div style={{
        fontSize: 14, fontWeight: 500, marginTop: 2,
        fontFamily: mono ? '"JetBrains Mono", monospace' : 'inherit',
        color: tone ? cmap[tone] : 'var(--ink)',
      }}>{val}</div>
    </div>
  );
}

function AlertFeed() {
  const alerts = [
    { lvl: 'warn', when: '12:48', text: 'SC 型号铸件类工艺准确率连续 3 小时低于 80%（当前 76.4%），建议人工抽样' },
    { lvl: 'info', when: '11:30', text: '反馈池新增 18 条标签为 E07（尺寸识别错误）' },
    { lvl: 'good', when: '10:22', text: 'LoRA 增量训练完成，验证集准确率 +0.6pp，已进入 5% 灰度' },
    { lvl: 'info', when: '09:45', text: 'cad-vision v3.2 GPU 显存占用峰值 22.1GB / 24GB' },
    { lvl: 'warn', when: '08:12', text: 'P95 延迟超阈值（1500ms > 1400ms）持续 5 分钟，已自动扩容 1 实例' },
  ];
  return (
    <div className="chart-card">
      <div className="head">
        <I.Bell />
        <div className="title">告警事件流</div>
        <div className="sub">近 24 小时</div>
        <div style={{ flex: 1 }} />
        <span className="dim num" style={{ fontSize: 11 }}>{alerts.length}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {alerts.map((a, i) => (
          <div key={i} style={{
            display: 'flex', gap: 10, padding: 10, borderRadius: 6,
            background: 'var(--bg-2)', borderLeft: `3px solid ${a.lvl === 'warn' ? 'var(--bad)' : a.lvl === 'good' ? 'var(--good)' : 'var(--accent)'}`,
          }}>
            <span className="num dim" style={{ width: 36, flexShrink: 0, fontSize: 11 }}>{a.when}</span>
            <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{a.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RequestBreakdown() {
  const segments = [
    { lab: '工艺工序生成', val: 1842, color: 'var(--accent)' },
    { lab: '图纸字段识别', val: 1124, color: 'var(--purple)' },
    { lab: '相似工艺检索', val: 312,  color: 'oklch(0.62 0.12 152)' },
    { lab: '工时估算',     val: 140,  color: 'oklch(0.65 0.13 78)' },
  ];
  const total = segments.reduce((s, x) => s + x.val, 0);
  return (
    <div className="chart-card">
      <div className="head">
        <I.Activity />
        <div className="title">请求分布</div>
        <div className="sub">今日 · 按接口</div>
        <div style={{ flex: 1 }} />
        <span className="num dim" style={{ fontSize: 11 }}>总计 {total.toLocaleString()}</span>
      </div>
      <div style={{ display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden', border: '1px solid var(--line)' }}>
        {segments.map(s => (
          <div key={s.lab} style={{ width: `${s.val / total * 100}%`, background: s.color }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {segments.map(s => (
          <div key={s.lab} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 12 }}>{s.lab}</span>
              <span className="num dim" style={{ fontSize: 11 }}>
                {s.val.toLocaleString()} <span style={{ opacity: .7 }}>· {(s.val / total * 100).toFixed(0)}%</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, { ModelMonitor });
