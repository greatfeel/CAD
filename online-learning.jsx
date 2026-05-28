// Online learning — show feedback going through an optimization pipeline,
// with live tickers, per-stage queue depths, and toggleable error-type policies.

function OnlineLearning() {
  const D = window.SAMPLE_DATA;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 1800);
    return () => clearInterval(t);
  }, []);

  // pipeline stages w/ animated counters
  const stages = [
    { id: 'ingest',   lab: '反馈入池',    count: 142, icon: <I.Inbox />,     color: 'var(--accent)' },
    { id: 'clean',    lab: '清洗去重',    count: 128, icon: <I.Filter />,    color: 'oklch(0.55 0.12 175)' },
    { id: 'label',    lab: '类型标准化',  count: 116, icon: <I.Tag />,       color: 'oklch(0.62 0.13 130)' },
    { id: 'train',    lab: '增量训练',    count: 96,  icon: <I.Cpu />,       color: 'var(--purple)' },
    { id: 'eval',     lab: '验证集校验',  count: 84,  icon: <I.CheckCircle />, color: 'oklch(0.62 0.12 95)' },
    { id: 'canary',   lab: '灰度发布',    count: 5,   icon: <I.Zap />,       color: 'oklch(0.62 0.13 60)' },
    { id: 'online',   lab: '上线生效',    count: 0,   icon: <I.Activity />,  color: 'var(--good)' },
  ];

  // online learning policies (kept for compat but not rendered)
  const [policy, setPolicy] = useState({});

  // training run state
  const [running, setRunning] = useState(true);
  const epoch = 3 + (tick % 10) * 0.1;
  const loss = 0.184 - (tick % 30) * 0.0015;
  const valAcc = 0.873 + Math.sin(tick * 0.1) * 0.003;

  return (
    <>
      <div className="dashfilter">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: running ? 'var(--good)' : 'var(--ink-3)',
                         animation: running ? 'pulse 1.8s infinite' : 'none' }} />
          <span style={{ fontWeight: 500 }}>{running ? '在线学习启用中' : '已暂停'}</span>
          <span className="dim" style={{ fontSize: 11.5 }}>· 自动从人工反馈中持续学习</span>
        </div>
        <div style={{ flex: 1 }} />
        <button className="btn is-sm" onClick={() => setRunning(!running)}>
          {running ? <I.Pause className="ic-sm" /> : <I.Play className="ic-sm" />}
          {running ? '暂停学习' : '恢复学习'}
        </button>
        <button className="btn is-sm"><I.History className="ic-sm" />训练历史</button>
        <button className="btn is-sm is-primary"><I.Zap className="ic-sm" />立即触发训练</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: 'var(--bg-2)' }} className="scrollbar-thin">

        {/* pipeline */}
        <div className="chart-card" style={{ marginBottom: 12 }}>
          <div className="head">
            <I.Loop />
            <div className="title">优化流水线</div>
            <div className="sub">人工反馈 → 上线，端到端 ~6 小时</div>
            <div style={{ flex: 1 }} />
            <span className="dim num" style={{ fontSize: 11.5 }}>过去 24 小时累计样本 <b style={{ color: 'var(--ink)' }}>142</b> 条</span>
          </div>
          <div style={{ display: 'flex', gap: 0, alignItems: 'stretch', padding: '6px 0' }}>
            {stages.map((s, i) => (
              <React.Fragment key={s.id}>
                <Stage stage={s} tick={tick} />
                {i < stages.length - 1 && (
                  <div style={{
                    display: 'flex', alignItems: 'center', padding: '0 4px',
                    color: 'var(--ink-4)', position: 'relative',
                  }}>
                    <svg viewBox="0 0 40 8" width="40" height="8">
                      <defs>
                        <linearGradient id={`flow-${i}`} x1="0" x2="1">
                          <stop offset="0" stopColor={s.color} stopOpacity="0.8" />
                          <stop offset="1" stopColor={stages[i + 1].color} stopOpacity="0.8" />
                        </linearGradient>
                      </defs>
                      <path d="M 0 4 L 36 4" stroke={`url(#flow-${i})`} strokeWidth="1.5" strokeDasharray="3 2">
                        <animate attributeName="stroke-dashoffset" from="0" to="-10" dur="1.5s" repeatCount="indefinite" />
                      </path>
                      <path d="M 36 4 L 32 1 M 36 4 L 32 7" stroke={stages[i + 1].color} strokeWidth="1.5" fill="none" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* training run + queue */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12, marginBottom: 12 }}>
          <TrainingRun running={running} epoch={epoch} loss={loss} valAcc={valAcc} tick={tick} />
          <FeedbackQueue tick={tick} />
        </div>

        {/* by-error-type ingest stats */}
        <div style={{ marginBottom: 12 }}>
          <ByErrorTypeIngest data={D.errorDistribution} />
        </div>

        {/* recent feedback samples table */}
        <RecentFeedback />
      </div>
    </>
  );
}

function Stage({ stage, tick }) {
  return (
    <div style={{
      flex: 1, padding: 12, background: 'var(--bg-2)', borderRadius: 8,
      border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 6,
      minWidth: 0, position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: stage.color }}>
        {React.cloneElement(stage.icon, { className: 'ic-sm' })}
        <span style={{ fontSize: 11.5, color: 'var(--ink-2)', fontWeight: 500 }}>{stage.lab}</span>
      </div>
      <div className="num" style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
        {stage.count}
      </div>
      <div className="dim" style={{ fontSize: 10.5 }}>样本数</div>
      {/* shimmer track */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
        background: stage.color, opacity: 0.18,
      }}>
        <div style={{
          width: '30%', height: '100%', background: stage.color,
          transform: `translateX(${((tick * 12) % 280) - 30}%)`,
          transition: 'transform 1.4s linear',
        }} />
      </div>
    </div>
  );
}

function TrainingRun({ running, epoch, loss, valAcc, tick }) {
  // loss curve
  const points = Array.from({ length: 40 }, (_, i) => 0.35 - i * 0.005 + Math.sin(i / 3 + tick * 0.05) * 0.015);
  const w = 480, h = 160, padL = 36, padR = 8, padT = 10, padB = 24;
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const min = Math.min(...points), max = Math.max(...points);
  const range = max - min || 1;
  const path = points.map((v, i) =>
    `${i === 0 ? 'M' : 'L'} ${(padL + (i / (points.length - 1)) * innerW).toFixed(1)} ${(padT + (1 - (v - min) / range) * innerH).toFixed(1)}`
  ).join(' ');
  return (
    <div className="chart-card">
      <div className="head">
        <I.Cpu />
        <div className="title">当前训练任务</div>
        <div className="sub">LoRA 增量微调 · job#2026-0528-013</div>
        <div style={{ flex: 1 }} />
        {running
          ? <span className="pill pill-good"><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--good)', animation: 'pulse 1.8s infinite' }} />运行中</span>
          : <span className="pill pill-neutral"><I.Pause className="ic-sm" />已暂停</span>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        <Meta lab="基础模型"   val="process-llm v4.1" mono />
        <Meta lab="样本数"     val="96 / 96" mono />
        <Meta lab="当前 epoch" val={epoch.toFixed(1)} mono tone="accent" />
        <Meta lab="预计剩余"   val="≈ 42 min" mono />
        <Meta lab="训练损失"   val={loss.toFixed(4)} mono tone="good" />
        <Meta lab="验证集准确率" val={`${(valAcc * 100).toFixed(2)}%`} mono tone="good" />
        <Meta lab="基线对比"   val="+0.6pp" mono tone="good" />
        <Meta lab="LR"         val="2e-5" mono />
      </div>
      <div>
        <div className="dim" style={{ fontSize: 11, marginBottom: 4, display: 'flex', justifyContent: 'space-between' }}>
          <span>训练损失曲线</span>
          <span className="mono">{points[points.length - 1].toFixed(4)}</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 160 }}>
          {[0, 0.25, 0.5, 0.75, 1].map(t => (
            <line key={t} x1={padL} x2={w - padR}
                  y1={padT + innerH * t} y2={padT + innerH * t}
                  stroke="var(--line)" />
          ))}
          <path d={`${path} L ${w - padR} ${h - padB} L ${padL} ${h - padB} Z`}
                fill="var(--purple)" opacity={0.1} />
          <path d={path} stroke="var(--purple)" fill="none" strokeWidth={1.8} strokeLinecap="round" />
          <circle cx={padL + innerW} cy={padT + (1 - (points[points.length - 1] - min) / range) * innerH}
                  r={3.5} fill="#fff" stroke="var(--purple)" strokeWidth={2}>
            <animate attributeName="r" values="3.5;5.5;3.5" dur="1.6s" repeatCount="indefinite" />
          </circle>
        </svg>
      </div>
    </div>
  );
}

function FeedbackQueue({ tick }) {
  const items = [
    { code: 'E07', when: '刚刚',     content: 'SC15 · φ258+0.03/0 → φ258+0.030/0' },
    { code: 'E04', when: '15 秒前',  content: 'SC14 · 工序030 增加倒角描述' },
    { code: 'E01', when: '32 秒前',  content: 'SC13 · 缺失"去毛刺"工序' },
    { code: 'E05', when: '1 分钟前', content: 'SC09 · 精车工时 32→22 min' },
    { code: 'E07', when: '2 分钟前', content: 'SC11 · φ110±0.07 → φ110±0.07 (确认)' },
    { code: 'E03', when: '4 分钟前', content: 'SC08 · 调整 050/060 顺序' },
  ];
  return (
    <div className="chart-card">
      <div className="head">
        <I.Pulse />
        <div className="title">实时反馈流</div>
        <div className="sub">人工修改 → 优化队列</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }} className="scrollbar-thin">
        {items.map((it, i) => (
          <div key={i} style={{
            padding: 9, background: i === 0 ? 'oklch(0.97 0.04 152 / 0.5)' : 'var(--bg-2)',
            borderRadius: 6,
            border: `1px solid ${i === 0 ? 'oklch(0.85 0.10 152)' : 'var(--line)'}`,
            display: 'flex', alignItems: 'center', gap: 8,
            transition: 'background .3s',
          }}>
            <span className="pill pill-bad mono" style={{ flexShrink: 0 }}>{it.code}</span>
            <span style={{ flex: 1, fontSize: 12, color: 'var(--ink-2)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {it.content}
            </span>
            <span className="num dim" style={{ fontSize: 10.5, flexShrink: 0 }}>{it.when}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PolicyCard({ policy, setPolicy }) {
  return (
    <div className="chart-card">
      <div className="head">
        <I.Settings />
        <div className="title">在线学习策略</div>
        <div className="sub">自动化触发条件</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        <Toggle lab="自动接收人工反馈"   sub="审核驳回与修改自动入池"
                value={policy.autoIngest} onChange={v => setPolicy({ ...policy, autoIngest: v })} />
        <Toggle lab="自动触发增量训练"   sub="样本数达到阈值后启动 LoRA 微调"
                value={policy.autoTrain} onChange={v => setPolicy({ ...policy, autoTrain: v })} />
        <Toggle lab="灰度异常自动回滚"   sub="灰度模型 24h 准确率低于上线版本 1pp 时回滚"
                value={policy.autoRollback} onChange={v => setPolicy({ ...policy, autoRollback: v })} />
        <PolicyRow lab="批次最小样本数" mono val={policy.minBatch} />
        <PolicyRow lab="灰度流量比例"   mono val={`${policy.canaryPct}%`} />
        <PolicyRow lab="灰度时长"       mono val="24 小时" />
        <PolicyRow lab="验证集准确率门槛" mono val="≥ 85%" />
      </div>
    </div>
  );
}

function Toggle({ lab, sub, value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line-2)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{lab}</div>
        <div className="dim" style={{ fontSize: 11 }}>{sub}</div>
      </div>
      <button onClick={() => onChange(!value)} style={{
        width: 34, height: 20, borderRadius: 10, border: 0,
        background: value ? 'var(--good)' : 'var(--ink-4)',
        position: 'relative', cursor: 'pointer', transition: 'background .15s',
      }}>
        <span style={{
          position: 'absolute', top: 2, left: value ? 16 : 2,
          width: 16, height: 16, borderRadius: '50%',
          background: '#fff', transition: 'left .15s',
          boxShadow: '0 1px 2px oklch(0 0 0 / .2)',
        }} />
      </button>
    </div>
  );
}

function PolicyRow({ lab, val, mono }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line-2)' }}>
      <span style={{ flex: 1, fontSize: 12.5, color: 'var(--ink-2)' }}>{lab}</span>
      <span style={{ fontFamily: mono ? '"JetBrains Mono", monospace' : 'inherit', fontWeight: 500, fontSize: 13 }}>{val}</span>
      <button className="btn is-sm is-ghost" style={{ padding: '2px 6px' }}><I.Edit className="ic-sm" /></button>
    </div>
  );
}

function ByErrorTypeIngest({ data }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  const ingest = data.map(d => ({ ...d, ingest: Math.round(d.count * (0.85 + Math.random() * 0.1)) }));
  const max = Math.max(...ingest.map(d => d.count));
  return (
    <div className="chart-card">
      <div className="head">
        <I.Tag />
        <div className="title">分错误类型 · 入池统计</div>
        <div className="sub">本周累计 {total} 条</div>
      </div>
      <table className="t" style={{ marginTop: -8 }}>
        <thead>
          <tr>
            <th style={{ width: 80 }}>错误类型</th>
            <th>分布</th>
            <th style={{ width: 70 }}>反馈</th>
            <th style={{ width: 80 }}>已入池</th>
            <th style={{ width: 70 }}>覆盖率</th>
          </tr>
        </thead>
        <tbody>
          {ingest.map(d => (
            <tr key={d.code}>
              <td>
                <span className="pill pill-bad mono">{d.code}</span>
              </td>
              <td style={{ paddingLeft: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ flex: 1, height: 5, background: 'var(--bg-3)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${d.count / max * 100}%`, height: '100%', background: 'var(--accent)' }} />
                  </div>
                </div>
                <span className="dim" style={{ fontSize: 11 }}>{d.label}</span>
              </td>
              <td className="num">{d.count}</td>
              <td className="num" style={{ color: 'var(--good)' }}>{d.ingest}</td>
              <td className="num">{(d.ingest / d.count * 100).toFixed(0)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecentFeedback() {
  const rows = [
    { id: 'F-0528-018', code: 'E07', src: 'SC15 · 字段 keyDims', who: '郭锐',   when: '14:32', stage: 'ingest', dlt: '+0.012' },
    { id: 'F-0528-017', code: 'E04', src: 'SC14 · 工序 030',      who: '李楠',   when: '14:18', stage: 'clean',  dlt: '+0.008' },
    { id: 'F-0528-016', code: 'E01', src: 'SC13 · 工序新增',      who: '陈昊',   when: '14:02', stage: 'label',  dlt: '+0.015' },
    { id: 'F-0528-015', code: 'E05', src: 'SC12 · 工序 050',      who: '王雅林', when: '13:48', stage: 'train',  dlt: '+0.004' },
    { id: 'F-0528-014', code: 'E08', src: 'SC11 · 技术要求',      who: '付程波', when: '13:35', stage: 'train',  dlt: '+0.011' },
    { id: 'F-0528-013', code: 'E07', src: 'SC10 · 字段 keyDims',  who: '郭锐',   when: '13:20', stage: 'eval',   dlt: '+0.009' },
    { id: 'F-0528-012', code: 'E04', src: 'SC09 · 工序 040',      who: '李楠',   when: '12:55', stage: 'canary', dlt: '+0.007' },
  ];
  const stageMap = {
    ingest: { lab: '反馈入池',   color: 'var(--accent)' },
    clean:  { lab: '清洗去重',   color: 'oklch(0.55 0.12 175)' },
    label:  { lab: '类型标准化', color: 'oklch(0.62 0.13 130)' },
    train:  { lab: '增量训练',   color: 'var(--purple)' },
    eval:   { lab: '验证集校验', color: 'oklch(0.62 0.12 95)' },
    canary: { lab: '灰度发布',   color: 'oklch(0.62 0.13 60)' },
  };
  return (
    <div className="chart-card">
      <div className="head">
        <I.Database />
        <div className="title">反馈样本明细</div>
        <div className="sub">实时同步</div>
        <div style={{ flex: 1 }} />
        <button className="btn is-sm"><I.Filter className="ic-sm" />筛选</button>
        <button className="btn is-sm"><I.Download className="ic-sm" />导出</button>
      </div>
      <table className="t">
        <thead>
          <tr>
            <th style={{ width: 120 }}>样本编号</th>
            <th style={{ width: 90 }}>错误类型</th>
            <th>来源</th>
            <th style={{ width: 90 }}>提交人</th>
            <th style={{ width: 80 }}>时间</th>
            <th style={{ width: 130 }}>当前阶段</th>
            <th style={{ width: 110 }}>预计贡献</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const s = stageMap[r.stage];
            return (
              <tr key={r.id}>
                <td className="mono dim">{r.id}</td>
                <td><span className="pill pill-bad mono">{r.code}</span></td>
                <td className="mono" style={{ fontSize: 12 }}>{r.src}</td>
                <td>{r.who}</td>
                <td className="dim num">{r.when}</td>
                <td>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 11.5, padding: '2px 8px', borderRadius: 10,
                    background: `${s.color.startsWith('var') ? 'var(--bg-2)' : s.color + '15'}`,
                    color: s.color, border: `1px solid ${s.color}30`,
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color }} />
                    {s.lab}
                  </span>
                </td>
                <td className="num" style={{ color: 'var(--good)' }}>{r.dlt} acc</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

Object.assign(window, { OnlineLearning });
