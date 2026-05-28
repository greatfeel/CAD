// Main app shell — host frame, panel header, nav rail, task list, content area.
const { useState, useEffect, useMemo, useRef, useCallback } = React;

// ─── shared helpers ────────────────────────────────────────────────────────
function confLevel(c, lowThr = 0.70) {
  if (c >= 0.85) return 'high';
  if (c >= lowThr) return 'mid';
  return 'low';
}
function confDot(c, lowThr) {
  const lvl = confLevel(c, lowThr);
  return <span className={`conf-dot conf-${lvl}`} />;
}
function ConfPill({ c, lowThr = 0.70 }) {
  const lvl = confLevel(c, lowThr);
  const cls = lvl === 'high' ? 'pill-good' : lvl === 'mid' ? 'pill-warn' : 'pill-bad';
  const lab = lvl === 'high' ? '高' : lvl === 'mid' ? '中' : '低';
  return (
    <span className={`pill ${cls} num`}>
      {(c * 100).toFixed(0)}%
      <span style={{ opacity: .7, fontSize: 10, marginLeft: 2 }}>{lab}</span>
    </span>
  );
}
window.confLevel = confLevel;
window.confDot = confDot;
window.ConfPill = ConfPill;

// ─── host gutter (suggests this panel is docked to right side of a parent app) ──
function HostGutter() {
  return (
    <div className="host-gutter">
      <div className="host-logo">CAD</div>
      <div className="host-ic" title="项目"><I.Layers /></div>
      <div className="host-ic" title="任务"><I.Inbox /></div>
      <div className="host-ic" title="知识库"><I.Drawing /></div>
      <div className="host-ic is-active" title="智能工艺生成控制台"><I.CheckCircle /></div>
      <div className="host-ic" title="设置"><I.Settings /></div>
      <div className="spacer" />
      <div className="host-ic" title="通知"><I.Bell /></div>
      <div className="host-avatar">郭</div>
    </div>
  );
}

// ─── top bar ───────────────────────────────────────────────────────────────
function TopBar({ view, task, onViewChange }) {
  const viewLabel = {
    process: '工艺工序审核',
    drawing: '图纸识别审核',
    dashboard: '准确率看板',
    feedback: '审核反馈记录',
    monitor: '模型性能监控',
    learning: '在线学习',
    versions: '版本管理',
  }[view];
  return (
    <div className="topbar">
      <div className="brand">
        <span className="brand-dot" />
        <span>智能工艺生成控制台</span>
      </div>
      <div className="crumb">
        <I.ChevronR className="ic-sm" />
        <span>默认</span>
        <span className="sep">/</span>
        <span className="cur">{viewLabel}</span>
        {task && (
          <>
            <span className="sep">/</span>
            <span className="cur">{task.productCode} · {task.partName}</span>
          </>
        )}
      </div>
      <div className="grow" />
      <div className="search">
        <I.Search className="ic-sm" />
        <input placeholder="搜索任务 / 产品编码 / 图号" />
        <kbd style={{ fontSize: 10, color: 'var(--ink-4)', background: 'var(--bg-3)', padding: '1px 5px', borderRadius: 3 }}>⌘K</kbd>
      </div>
      <button className="toolbtn"><I.Refresh className="ic-sm" />刷新</button>
      <button className="toolbtn"><I.Filter className="ic-sm" />筛选</button>
      <div className="user">
        <div className="av">郭</div>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
          <span style={{ fontSize: 12 }}>郭锐</span>
          <span style={{ fontSize: 10, color: 'var(--ink-3)' }}>工艺一组 · 审核员</span>
        </div>
      </div>
    </div>
  );
}

// ─── nav rail ──────────────────────────────────────────────────────────────
function NavRail({ view, setView, counts }) {
  const items = [
    { id: 'drawing',   icon: <I.Drawing />,  label: '图纸识别审核',  badge: counts.drawing, group: 'review' },
    { id: 'process',   icon: <I.Inbox />,    label: '工艺工序审核',  badge: counts.process, group: 'review' },
    { id: 'dashboard', icon: <I.Chart />,    label: '准确率看板',    badge: 0, group: 'review' },
    { id: 'feedback',  icon: <I.Feedback />, label: '审核反馈记录',  badge: 0, group: 'review' },
    { id: 'sep', sep: true },
    { id: 'monitor',   icon: <I.Pulse />,    label: '模型性能监控',  badge: 0, group: 'model' },
    { id: 'learning',  icon: <I.Loop />,     label: '在线学习',      badge: 0, group: 'model' },
    { id: 'versions',  icon: <I.Branch />,   label: '版本管理',      badge: 0, group: 'model' },
  ];
  return (
    <div className="col-nav">
      {items.map(it => it.sep
        ? <div key={it.id} style={{ width: 24, height: 1, background: 'var(--line)', margin: '6px 0' }} />
        : (
          <div key={it.id}
               className={`navbtn ${view === it.id ? 'is-active' : ''}`}
               onClick={() => setView(it.id)}>
            {it.icon}
            {it.badge > 0 && <span className="badge num">{it.badge}</span>}
            <span className="lab">{it.label}</span>
          </div>
        )
      )}
      <div style={{ flex: 1 }} />
      <div className="navbtn"><I.Settings /><span className="lab">设置</span></div>
    </div>
  );
}

// ─── task list ─────────────────────────────────────────────────────────────
function TaskList({ tasks, kind, selectedId, onSelect, statuses, lowThr }) {
  const [sortMode, setSortMode] = useState('conf'); // 'conf' | 'time' | 'priority'
  const [filterMode, setFilterMode] = useState('pending'); // 'pending' | 'all' | 'mine'

  const filtered = useMemo(() => {
    let arr = tasks.filter(t => t.kind === kind);
    if (filterMode === 'mine') arr = arr.filter(t => t.designer === '王雅林' || t.designer === '左军超');
    return arr;
  }, [tasks, kind, filterMode]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (sortMode === 'conf') arr.sort((a, b) => a.confidence - b.confidence);
    if (sortMode === 'time') arr.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
    if (sortMode === 'priority') arr.sort((a, b) => {
      const p = { high: 0, normal: 1, low: 2 };
      return p[a.priority] - p[b.priority];
    });
    return arr;
  }, [filtered, sortMode]);

  return (
    <div className="col-list">
      <div className="list-head">
        <div className="row">
          <div className="title">{kind === 'process' ? '工艺工序' : '图纸识别'} · 待审核</div>
          <span className="count num">{sorted.length}</span>
          <div className="grow" />
          <button className="btn is-sm is-ghost" title="排序"><I.Sort className="ic-sm" /></button>
        </div>
        <div className="row">
          <div className="seg">
            <button className={filterMode === 'pending' ? 'is-on' : ''}
                    onClick={() => setFilterMode('pending')}>待审核</button>
            <button className={filterMode === 'mine' ? 'is-on' : ''}
                    onClick={() => setFilterMode('mine')}>分给我</button>
            <button className={filterMode === 'all' ? 'is-on' : ''}
                    onClick={() => setFilterMode('all')}>全部</button>
          </div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <span className="dim" style={{ fontSize: 11 }}>排序:</span>
          {[
            { id: 'conf', lab: '置信度↑' },
            { id: 'time', lab: '提交时间' },
            { id: 'priority', lab: '优先级' },
          ].map(o => (
            <span key={o.id}
                  className={`filterchip ${sortMode === o.id ? 'is-on' : ''}`}
                  onClick={() => setSortMode(o.id)}>{o.lab}</span>
          ))}
        </div>
      </div>
      <div className="list-scroll scrollbar-thin">
        {sorted.map(t => {
          const status = statuses[t.id] || 'pending';
          return (
            <div key={t.id}
                 className={`task-item ${selectedId === t.id ? 'is-active' : ''}`}
                 onClick={() => onSelect(t.id)}>
              <div className="row1">
                <span className={`pill ${kind === 'process' ? 'pill-process' : 'pill-drawing'}`}>
                  {kind === 'process' ? '工艺' : '图纸'}
                </span>
                <span className="pcode mono">{t.productCode}</span>
                <span className="pname">{t.partName}</span>
                <div style={{ flex: 1 }} />
                {t.priority === 'high' && <I.Flag className="ic-sm" style={{ color: 'var(--bad)' }} />}
                {status === 'approved' && <I.CheckCircle className="ic-sm" style={{ color: 'var(--good)' }} />}
                {status === 'rejected' && <I.XCircle className="ic-sm" style={{ color: 'var(--bad)' }} />}
              </div>
              <div className="row2">
                <span>{confDot(t.confidence, lowThr)} <span className="num" style={{ marginLeft: 4 }}>{(t.confidence * 100).toFixed(0)}%</span></span>
                <span className="dot" />
                <span className="num">{t.opCount}{kind === 'process' ? '道工序' : '字段'}</span>
                <span className="dot" />
                <span>{t.designer}</span>
                <div style={{ flex: 1 }} />
                <span className="dim2 num">{t.submittedAt.slice(11)}</span>
              </div>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <div style={{ padding: '24px 14px', color: 'var(--ink-3)', textAlign: 'center', fontSize: 12 }}>
            没有匹配的任务
          </div>
        )}
      </div>

      <div style={{ padding: 12, borderTop: '1px solid var(--line)', display: 'flex', gap: 6 }}>
        <button className="btn is-sm" style={{ flex: 1 }}><I.Download className="ic-sm" />导出待办</button>
        <button className="btn is-sm" style={{ flex: 1 }}><I.Plus className="ic-sm" />批量分配</button>
      </div>
    </div>
  );
}

// ─── Empty / placeholder content ───────────────────────────────────────────
function EmptyDetail({ kind }) {
  return (
    <div style={{
      flex: 1, display: 'grid', placeItems: 'center', color: 'var(--ink-3)',
      background: 'var(--bg-2)'
    }}>
      <div style={{ textAlign: 'center', maxWidth: 280 }}>
        <I.Inbox style={{ width: 32, height: 32, margin: '0 auto 8px' }} />
        <div style={{ fontWeight: 500, color: 'var(--ink-2)', marginBottom: 4 }}>
          从左侧选择一个任务
        </div>
        <div style={{ fontSize: 12 }}>
          {kind === 'process'
            ? '工艺工序审核会比对 AI 生成的工艺路线与历史数据集，您可逐工序确认、修改或标注错误类型。'
            : '图纸识别审核展示零件的字段提取结果，您可逐字段对照 PDF 进行确认。'}
        </div>
      </div>
    </div>
  );
}

// ─── Feedback Center (history of submitted reviews + feedback) ────────────
function FeedbackCenter() {
  const D = window.SAMPLE_DATA;
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 20, background: 'var(--bg-2)' }} className="scrollbar-thin">
      <div className="card">
        <div className="card-h">
          <I.History />
          <div className="title">审核反馈记录</div>
          <div className="sub">用于追溯 · 模型反馈数据已自动归集</div>
          <div className="grow" />
        </div>
        <table className="t">
          <thead>
            <tr>
              <th style={{ width: 130 }}>任务编号</th>
              <th style={{ width: 80 }}>类型</th>
              <th style={{ width: 90 }}>产品编码</th>
              <th>零件名称</th>
              <th style={{ width: 100 }}>置信度</th>
              <th style={{ width: 100 }}>结果</th>
              <th style={{ width: 100 }}>审核人</th>
              <th style={{ width: 100 }}>时间</th>
              <th style={{ width: 60 }} />
            </tr>
          </thead>
          <tbody>
            {D.completed.map(r => (
              <tr key={r.id}>
                <td className="mono dim">{r.id}</td>
                <td>
                  <span className={`pill ${r.kind === 'process' ? 'pill-process' : 'pill-drawing'}`}>
                    {r.kind === 'process' ? '工艺' : '图纸'}
                  </span>
                </td>
                <td className="mono">{r.productCode}</td>
                <td>{r.partName}</td>
                <td><ConfPill c={r.confidence} /></td>
                <td>
                  {r.status === 'approved' && <span className="pill pill-good"><I.Check className="ic-sm" />通过入库</span>}
                  {r.status === 'rejected' && <span className="pill pill-bad"><I.X className="ic-sm" />驳回</span>}
                  {r.status === 'amended' && <span className="pill pill-warn"><I.Edit className="ic-sm" />修改后入库</span>}
                </td>
                <td>{r.reviewer}</td>
                <td className="dim num">{r.when}</td>
                <td><button className="btn is-sm is-ghost"><I.Eye className="ic-sm" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-h">
          <I.Sparkle />
          <div className="title">反馈样本明细 · 已汇入模型迭代池</div>
          <div className="sub">本周累计 142 条</div>
        </div>
        <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { code: 'E04', label: '加工内容错误', count: 32, sample: 'SC12 · 工序050 钻孔孔系数量错误（生成6-φ12.5，应为6-φ14）' },
            { code: 'E07', label: '尺寸识别错误', count: 28, sample: 'SC13 · φ356-0.055/-0.085 被识别为 φ336-0.055/-0.085' },
            { code: 'E05', label: '工时估算偏差', count: 22, sample: 'SC14 · 精车工时 28min → 实际 18min（偏差 56%）' },
            { code: 'E01', label: '工序遗漏',     count: 14, sample: 'SC13 · 缺失"去毛刺清洗"工序' },
          ].map(s => (
            <div key={s.code} style={{ padding: 12, background: 'var(--bg-2)', borderRadius: 8, border: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <span className="pill pill-bad mono">{s.code}</span>
                <span style={{ fontWeight: 500 }}>{s.label}</span>
                <div style={{ flex: 1 }} />
                <span className="num dim">{s.count} 条</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.55 }}>
                {s.sample}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────
function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div className="toast">
      <I.CheckCircle style={{ color: 'oklch(0.75 0.13 152)' }} />
      <span>{message}</span>
    </div>
  );
}
window.Toast = Toast;

// ─── App ──────────────────────────────────────────────────────────────────
function App() {
  const [t, setTweak] = useTweaks(window.TWEAK_DEFAULTS);
  const D = window.SAMPLE_DATA;

  const [view, setView] = useState(t.view);
  useEffect(() => setView(t.view), [t.view]);

  const processQueue = useMemo(() => D.queue.filter(q => q.kind === 'process'), []);
  const drawingQueue = useMemo(() => D.queue.filter(q => q.kind === 'drawing'), []);

  const [selectedProc, setSelectedProc] = useState(processQueue[0]?.id);
  const [selectedDraw, setSelectedDraw] = useState(drawingQueue[0]?.id);

  // Status map per task — gets updated when user approves/rejects
  const [statuses, setStatuses] = useState({});
  const setStatus = (id, s) => setStatuses(prev => ({ ...prev, [id]: s }));

  // Toast
  const [toast, setToast] = useState(null);

  // Resolve selected task object
  const selectedTask = useMemo(() => {
    if (view === 'process') return D.queue.find(t => t.id === selectedProc);
    if (view === 'drawing') return D.queue.find(t => t.id === selectedDraw);
    return null;
  }, [view, selectedProc, selectedDraw]);

  // Find matching detail data
  const detailData = useMemo(() => {
    if (!selectedTask) return null;
    if (view === 'process') {
      return D.processes[selectedTask.productCode];
    }
    if (view === 'drawing') {
      return D.drawings.find(d => d.productCode === selectedTask.productCode);
    }
    return null;
  }, [selectedTask, view]);

  // Apply accent override
  useEffect(() => {
    if (t.accent) document.documentElement.style.setProperty('--accent', t.accent);
  }, [t.accent]);

  const counts = {
    process: processQueue.filter(q => !statuses[q.id]).length,
    drawing: drawingQueue.filter(q => !statuses[q.id]).length,
  };

  const wideMain = view === 'dashboard' || view === 'feedback'
               || view === 'monitor' || view === 'learning' || view === 'versions';

  return (
    <div className="stage" data-screen-label="01 审核工作台">
      {t.showHostFrame && <HostGutter />}
      <div className={`panel ${wideMain ? 'wide-main' : ''}`}
           style={{ left: t.showHostFrame ? 64 : 0 }}>
        {t.showHostFrame && (
          <div className="host-handle" title="向左拖动以隐藏面板">
            <I.Sidebar className="ic-sm" />
          </div>
        )}
        <TopBar view={view} task={selectedTask} />
        <NavRail view={view} setView={(v) => { setView(v); setTweak('view', v); }} counts={counts} />

        {!wideMain && (
          view === 'process' ? (
            <TaskList
              tasks={D.queue}
              kind="process"
              selectedId={selectedProc}
              onSelect={setSelectedProc}
              statuses={statuses}
              lowThr={t.lowConfThreshold}
            />
          ) : (
            <TaskList
              tasks={D.queue}
              kind="drawing"
              selectedId={selectedDraw}
              onSelect={setSelectedDraw}
              statuses={statuses}
              lowThr={t.lowConfThreshold}
            />
          )
        )}

        <div className="col-main">
          {view === 'process' && (
            selectedTask && detailData
              ? <ProcessView task={selectedTask} data={detailData}
                             onApprove={() => { setStatus(selectedTask.id, 'approved'); setToast('已审核通过，工艺数据已同步至历史数据集'); }}
                             onReject={(reason) => { setStatus(selectedTask.id, 'rejected'); setToast('已驳回并提交反馈数据'); }}
                             status={statuses[selectedTask.id]}
                             lowThr={t.lowConfThreshold} />
              : <EmptyDetail kind="process" />
          )}
          {view === 'drawing' && (
            selectedTask && detailData
              ? <DrawingView task={selectedTask} data={detailData}
                             onApprove={() => { setStatus(selectedTask.id, 'approved'); setToast('零件信息已审核通过并同步至历史数据集'); }}
                             onReject={(reason) => { setStatus(selectedTask.id, 'rejected'); setToast('已驳回并提交反馈数据'); }}
                             status={statuses[selectedTask.id]}
                             lowThr={t.lowConfThreshold} />
              : <EmptyDetail kind="drawing" />
          )}
          {view === 'dashboard' && <Dashboard />}
          {view === 'feedback'  && <FeedbackCenter />}
          {view === 'monitor'   && <ModelMonitor />}
          {view === 'learning'  && <OnlineLearning />}
          {view === 'versions'  && <VersionMgmt />}
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />

      <TweaksPanel>
        <TweakSection label="视图" />
        <TweakSelect
          label="当前页面"
          value={t.view}
          options={[
            { value: 'drawing',   label: '图纸识别审核 · 审核' },
            { value: 'process',   label: '工艺工序审核 · 审核' },
            { value: 'dashboard', label: '准确率看板 · 审核' },
            { value: 'feedback',  label: '审核反馈记录 · 审核' },
            { value: 'monitor',   label: '模型性能监控 · 模型' },
            { value: 'learning',  label: '在线学习 · 模型' },
            { value: 'versions',  label: '版本管理 · 模型' },
          ]}
          onChange={(v) => setTweak('view', v)}
        />
        <TweakToggle
          label="显示左侧主应用导航"
          value={t.showHostFrame}
          onChange={(v) => setTweak('showHostFrame', v)}
        />

        <TweakSection label="阈值" />
        <TweakSlider
          label="低置信度阈值"
          value={Math.round(t.lowConfThreshold * 100)} min={50} max={90} step={1} unit="%"
          onChange={(v) => setTweak('lowConfThreshold', v / 100)}
        />

        <TweakSection label="主题" />
        <TweakColor
          label="强调色"
          value={t.accent}
          options={['#1f8aa8', '#2a6fdb', '#0f8a5b', '#7a5ae0', '#d97757']}
          onChange={(v) => setTweak('accent', v)}
        />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
