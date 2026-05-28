// Process operations review — table with inline editing + per-row confidence
// + per-row error tagging + bulk approve/reject + diff vs. history baseline.

function ProcessView({ task, data, onApprove, onReject, status, lowThr }) {
  const D = window.SAMPLE_DATA;
  const drawing = D.drawings.find(d => d.productCode === task.productCode);

  // ── editable operations state ───────────────────────────────────────────
  const [rows, setRows] = useState(() =>
    data.operations.map(o => ({ ...o, _edits: {}, _tags: [], _excluded: false }))
  );
  const [routeType, setRouteType] = useState(data.routeType);
  const [headerEdited, setHeaderEdited] = useState(false);

  // overall error tags
  const [overallTags, setOverallTags] = useState([]);
  const [reviewerNote, setReviewerNote] = useState('');

  // selected operation id (for side panel detail)
  const [selOp, setSelOp] = useState(null);

  const updateCell = (idx, field, value) => {
    setRows(prev => prev.map((r, i) => {
      if (i !== idx) return r;
      const edits = { ...r._edits };
      if (value === r[field]) delete edits[field];
      else edits[field] = value;
      return { ...r, _edits: edits, [field]: value };
    }));
  };
  const insertOp = (afterIdx = null) => {
    setRows(prev => {
      const base = prev[0] || {};
      const insertAt = afterIdx == null ? prev.length : afterIdx + 1;
      const lastCode = parseInt((prev[insertAt - 1] || prev[prev.length - 1] || { code: '000' }).code, 10);
      const newCode = String(lastCode + 10).padStart(3, '0');
      const blank = {
        code: newCode, name: '新工序', content: '',
        minutes: 0,
        matCode: base.matCode || '', matName: base.matName || '',
        spec: base.spec || '', mat: base.mat || '',
        unit: base.unit || '件', qty: base.qty || 1,
        conf: 1, mark: '否',
        _edits: { code: newCode, name: '新工序' },
        _tags: [], _excluded: false, _isNew: true,
      };
      const out = [...prev];
      out.splice(insertAt, 0, blank);
      return out;
    });
    setSelOp(afterIdx == null ? rows.length : afterIdx + 1);
  };
  const toggleTag = (idx, code) => {
    setRows(prev => prev.map((r, i) => {
      if (i !== idx) return r;
      const has = r._tags.includes(code);
      return { ...r, _tags: has ? r._tags.filter(c => c !== code) : [...r._tags, code] };
    }));
  };
  const toggleExclude = (idx) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, _excluded: !r._excluded } : r));
  };

  // stats
  const editedCount = rows.filter(r => Object.keys(r._edits).length > 0).length;
  const flaggedCount = rows.filter(r => r._tags.length > 0).length;
  const excludedCount = rows.filter(r => r._excluded).length;
  const avgConf = rows.reduce((s, r) => s + r.conf, 0) / rows.length;
  const totalMin = rows.filter(r => !r._excluded).reduce((s, r) => s + Number(r.minutes || 0), 0);

  // ── view state ──────────────────────────────────────────────────────────
  const [showDiff, setShowDiff] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <>
      {/* detail header */}
      <div style={{
        padding: '12px 16px', borderBottom: '1px solid var(--line)',
        background: 'var(--surface)', display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="pill pill-process">工艺工序审核</span>
          <span style={{ fontWeight: 600, fontSize: 15 }}>
            {task.productCode} · {task.partName}
          </span>
          <span className="dim mono" style={{ fontSize: 11 }}>{task.id}</span>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="dim" style={{ fontSize: 11.5 }}>整体置信度</span>
          <ConfPill c={avgConf} lowThr={lowThr} />
        </div>
        <div style={{ width: 1, height: 18, background: 'var(--line)' }} />
        <button className={`btn is-sm ${showDiff ? 'is-primary' : ''}`}
                onClick={() => setShowDiff(!showDiff)}>
          <I.Diff className="ic-sm" />与历史对比
        </button>
        <button className={`btn is-sm ${showHistory ? 'is-primary' : ''}`}
                onClick={() => setShowHistory(!showHistory)}>
          <I.History className="ic-sm" />参考工艺
        </button>
        <div style={{ width: 1, height: 18, background: 'var(--line)' }} />
        <button className="btn is-sm"><I.Save className="ic-sm" />保存草稿</button>
        <button className="btn is-sm is-danger" onClick={() => onReject()}>
          <I.X className="ic-sm" />驳回
        </button>
        <button className="btn is-sm is-success" onClick={onApprove}>
          <I.CheckCircle className="ic-sm" />一键确认入库
        </button>
      </div>

      {/* status strip */}
      <ProcessStrip
        task={task} drawing={drawing}
        routeType={routeType}
        editedCount={editedCount}
        flaggedCount={flaggedCount}
        excludedCount={excludedCount}
        totalMin={totalMin}
        opCount={rows.filter(r => !r._excluded).length}
        avgConf={avgConf} lowThr={lowThr}
      />

      {/* split: table | right side */}
      <div className="split">
        <div className="main-scroll scrollbar-thin">
          {/* metadata bar */}
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="card-h">
              <I.Layers />
              <div className="title">工艺路线信息</div>
              <span className={`pill ${headerEdited ? 'pill-warn' : 'pill-neutral'}`}>
                {headerEdited ? '已编辑' : '同 AI 生成'}
              </span>
              <div className="grow" />
              <span className="dim" style={{ fontSize: 11.5 }}>来源</span>
              <span className="mono" style={{ fontSize: 11.5 }}>{drawing?.sourcePdf || '—'}</span>
            </div>
            <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 14 }}>
              <Field label="产品编码" value={task.productCode} mono lowConf={false} />
              <Field label="零件名称" value={drawing?.partName || task.partName} />
              <Field label="材质"     value={drawing?.material || '—'} mono />
              <Field label="工艺路线类型" editable value={routeType}
                     onChange={(v) => { setRouteType(v); setHeaderEdited(v !== data.routeType); }} />
            </div>
          </div>

          {/* operations table */}
          <div className="card">
            <div className="card-h">
              <I.Inbox />
              <div className="title">工序明细</div>
              <span className="num dim" style={{ fontSize: 11.5 }}>
                共 {rows.length} 道 · 已编辑 <b style={{ color: 'oklch(0.45 0.12 78)' }}>{editedCount}</b> · 已标错 <b style={{ color: 'var(--bad)' }}>{flaggedCount}</b>
              </span>
              <div className="grow" />
              <button className="btn is-sm" onClick={() => insertOp()}>
                <I.Plus className="ic-sm" />插入工序
              </button>
              <button className="btn is-sm">
                <I.Edit className="ic-sm" />展开编辑
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="t" style={{ minWidth: 980 }}>
                <thead>
                  <tr>
                    <th style={{ width: 48 }} />
                    <th style={{ width: 64 }}>工序</th>
                    <th style={{ width: 130 }}>名称</th>
                    <th>加工内容</th>
                    <th style={{ width: 90 }}>工时(min)</th>
                    <th style={{ width: 110 }}>主料编码</th>
                    <th style={{ width: 80 }}>置信度</th>
                    <th style={{ width: 64 }}>复核</th>
                    <th style={{ width: 110 }}>错误类型</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const isSel = selOp === idx;
                    const isFlagged = r._tags.length > 0;
                    const isEdited = Object.keys(r._edits).length > 0;
                    const isNew = r._isNew;
                    const isLow = r.conf < lowThr;
                    return (
                      <React.Fragment key={`${r.code}-${idx}`}>
                        <tr className={isFlagged ? 'is-flagged' : ''}
                            onClick={() => setSelOp(isSel ? null : idx)}
                            style={{
                              opacity: r._excluded ? 0.45 : 1,
                              textDecoration: r._excluded ? 'line-through' : 'none',
                              cursor: 'default',
                              background: isNew ? 'oklch(0.985 0.040 152 / 0.4)' : undefined,
                            }}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span className="dim" style={{ fontSize: 11 }}>{idx + 1}</span>
                              {isNew
                                ? <span className="pill pill-good" style={{ padding: '0 5px', fontSize: 10 }}>新增</span>
                                : isEdited && <I.Edit className="ic-sm" style={{ color: 'oklch(0.55 0.12 78)' }} />}
                            </div>
                          </td>
                          <td className="mono"><EditCell value={r.code} onChange={v => updateCell(idx, 'code', v)} /></td>
                          <td><EditCell value={r.name} onChange={v => updateCell(idx, 'name', v)} bold /></td>
                          <td>
                            <EditCell multi value={r.content}
                                      onChange={v => updateCell(idx, 'content', v)} />
                            {showDiff && idx === 4 && (
                              <div style={{
                                marginTop: 6, padding: 6, background: 'oklch(0.97 0.020 230)',
                                borderRadius: 4, fontSize: 11, color: 'var(--ink-3)',
                                borderLeft: '2px solid var(--accent)',
                              }}>
                                <span className="dim">历史基准:</span> 钻扩 8-φ17、6-φ14；攻 M30×3 / M10×1.0 / M8×1.25
                              </div>
                            )}
                          </td>
                          <td>
                            <EditCell value={r.minutes} onChange={v => updateCell(idx, 'minutes', v)} mono num />
                          </td>
                          <td>
                            <EditCell value={r.matCode} onChange={v => updateCell(idx, 'matCode', v)} mono small />
                          </td>
                          <td>
                            <ConfPill c={r.conf} lowThr={lowThr} />
                          </td>
                          <td>
                            <button className="btn is-sm" style={{ padding: '2px 8px' }}
                                    onClick={(e) => { e.stopPropagation(); toggleExclude(idx); }}>
                              {r._excluded ? <I.Plus className="ic-sm" /> : <I.Minus className="ic-sm" />}
                              {r._excluded ? '恢复' : '删除'}
                            </button>
                          </td>
                          <td>
                            {r._tags.length === 0 ? (
                              <button className="btn is-sm is-ghost"
                                      onClick={(e) => { e.stopPropagation(); setSelOp(idx); }}>
                                <I.Tag className="ic-sm" />标注
                              </button>
                            ) : (
                              <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                                {r._tags.map(t => (
                                  <span key={t} className="pill pill-bad mono">{t}</span>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                        {isSel && (
                          <tr>
                            <td colSpan={9} style={{ background: 'var(--bg-2)', padding: 14 }}>
                              <OpDetailExpand
                                row={r} idx={idx}
                                onTagToggle={code => toggleTag(idx, code)}
                                onClose={() => setSelOp(null)}
                                onUpdate={(field, val) => updateCell(idx, field, val)}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4} style={{ padding: 10, background: 'var(--bg-2)', fontWeight: 500 }}>
                      合计
                    </td>
                    <td className="mono" style={{ padding: 10, background: 'var(--bg-2)', fontWeight: 600 }}>
                      {totalMin}
                    </td>
                    <td colSpan={4} style={{ padding: 10, background: 'var(--bg-2)' }}>
                      <span className="dim" style={{ fontSize: 11 }}>
                        {rows.filter(r => !r._excluded).length} 道有效工序 · 含 {excludedCount > 0 ? `${excludedCount} 道已剔除` : '无剔除'}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Reference / history compare */}
          {showHistory && (
            <div className="card" style={{ marginTop: 12 }}>
              <div className="card-h">
                <I.History />
                <div className="title">历史相似工艺 · 用于参考</div>
                <div className="sub">最相似 Top 3，按零件特征向量匹配</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0 }}>
                {[
                  { code: 'SC09', part: '支撑环', mat: 'ZG1Cr13', ops: 7, sim: 0.94 },
                  { code: 'SC03', part: '法兰盘', mat: 'ZG1Cr13', ops: 8, sim: 0.91 },
                  { code: 'SC11', part: '连接座', mat: '304',     ops: 7, sim: 0.86 },
                ].map((h, i) => (
                  <div key={h.code} style={{
                    padding: 14, borderRight: i < 2 ? '1px solid var(--line)' : 'none',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <span className="mono" style={{ fontWeight: 600 }}>{h.code}</span>
                      <span className="dim">{h.part}</span>
                      <div style={{ flex: 1 }} />
                      <span className="pill pill-good num">相似 {(h.sim * 100).toFixed(0)}%</span>
                    </div>
                    <div className="dim" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
                      {h.mat} · {h.ops} 道工序 · 已入库
                    </div>
                    <button className="btn is-sm" style={{ marginTop: 8 }}>
                      <I.ArrowR className="ic-sm" />应用该路线模板
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT side panel */}
        <ProcessSidePanel
          overallTags={overallTags} setOverallTags={setOverallTags}
          reviewerNote={reviewerNote} setReviewerNote={setReviewerNote}
          rows={rows} status={status}
          onApprove={onApprove} onReject={onReject}
        />
      </div>
    </>
  );
}

// ─── small components ──────────────────────────────────────────────────────

function Field({ label, value, mono, editable, onChange, lowConf }) {
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        {lowConf && <span className="conf"><I.Alert className="ic-sm" style={{ color: 'var(--bad)' }} /></span>}
      </label>
      {editable ? (
        <input className="input" value={value} onChange={e => onChange(e.target.value)} />
      ) : (
        <div className={mono ? 'mono' : ''} style={{
          padding: '5px 0', color: 'var(--ink)', fontSize: 13,
        }}>{value}</div>
      )}
    </div>
  );
}

function EditCell({ value, onChange, mono, multi, num, bold, small }) {
  const [val, setVal] = useState(String(value));
  const [edited, setEdited] = useState(false);
  useEffect(() => { setVal(String(value)); }, [value]);
  const handle = (v) => {
    setVal(v);
    setEdited(v !== String(value));
    onChange && onChange(num ? Number(v) || 0 : v);
  };
  const cls = `cell-edit ${edited ? 'is-edited' : ''}`;
  const style = {
    fontFamily: mono ? '"JetBrains Mono", monospace' : 'inherit',
    fontWeight: bold ? 500 : 400,
    fontSize: small ? 11.5 : 12.5,
  };
  return (
    <div className={cls} style={style} onClick={e => e.stopPropagation()}>
      {multi ? (
        <textarea rows={Math.max(1, Math.min(4, Math.ceil(val.length / 60)))}
                  value={val} onChange={e => handle(e.target.value)} />
      ) : (
        <input value={val} onChange={e => handle(e.target.value)} />
      )}
    </div>
  );
}

function ProcessStrip({ task, drawing, routeType, editedCount, flaggedCount, excludedCount, totalMin, opCount, avgConf, lowThr }) {
  const items = [
    { lab: '工艺路线类型', val: routeType, tone: 'neutral' },
    { lab: '工序数',       val: opCount, tone: 'neutral', mono: true },
    { lab: '合计工时',     val: `${totalMin} min`, tone: 'neutral', mono: true },
    { lab: '已编辑',       val: editedCount, tone: editedCount > 0 ? 'warn' : 'neutral', mono: true },
    { lab: '已标错',       val: flaggedCount, tone: flaggedCount > 0 ? 'bad' : 'neutral', mono: true },
    { lab: '设计者',       val: drawing?.designer || '—' },
    { lab: 'AI 模型',      val: 'process-llm v4.1', mono: true, dim: true },
    { lab: '生成时间',     val: '2026-05-27 14:18', mono: true, dim: true },
  ];
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 0,
      padding: '0 16px', height: 44,
      background: 'oklch(0.985 0.005 230)',
      borderBottom: '1px solid var(--line)',
      overflowX: 'auto',
    }}>
      {items.map((it, i) => (
        <React.Fragment key={it.lab}>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, padding: '0 14px' }}>
            <span className="dim" style={{ fontSize: 10.5, letterSpacing: '.02em' }}>{it.lab}</span>
            <span style={{
              fontSize: 13, fontWeight: 500,
              fontFamily: it.mono ? '"JetBrains Mono", monospace' : 'inherit',
              color: it.tone === 'warn' ? 'oklch(0.50 0.13 78)'
                   : it.tone === 'bad'  ? 'var(--bad)'
                   : it.dim             ? 'var(--ink-3)'
                                        : 'var(--ink)',
            }}>{it.val}</span>
          </div>
          {i < items.length - 1 && <div style={{ width: 1, height: 22, background: 'var(--line)' }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function OpDetailExpand({ row, idx, onTagToggle, onClose, onUpdate }) {
  const ETs = window.SAMPLE_DATA.errorTypes;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <div>
        <div style={{ fontWeight: 500, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <I.Edit className="ic-sm" />详细编辑 · {row.code} {row.name}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="field">
            <label><span>主料名称</span></label>
            <input className="input" value={row.matName} onChange={e => onUpdate('matName', e.target.value)} />
          </div>
          <div className="field">
            <label><span>型号规格</span></label>
            <input className="input" value={row.spec} onChange={e => onUpdate('spec', e.target.value)} />
          </div>
          <div className="field">
            <label><span>材质</span></label>
            <input className="input mono" value={row.mat} onChange={e => onUpdate('mat', e.target.value)} />
          </div>
          <div className="field">
            <label><span>计量单位</span></label>
            <input className="input" value={row.unit} onChange={e => onUpdate('unit', e.target.value)} />
          </div>
          <div className="field">
            <label><span>主料定额</span></label>
            <input className="input mono" value={row.qty} onChange={e => onUpdate('qty', e.target.value)} />
          </div>
          <div className="field">
            <label><span>复核标记</span></label>
            <select className="sel" value={row.mark} onChange={e => onUpdate('mark', e.target.value)}>
              <option>是</option><option>否</option>
            </select>
          </div>
        </div>
      </div>
      <div>
        <div style={{ fontWeight: 500, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <I.Tag className="ic-sm" />标注错误类型（多选）
          <div style={{ flex: 1 }} />
          <button className="btn is-sm is-ghost" onClick={onClose}>收起</button>
        </div>
        <div className="tag-group">
          {ETs.map(et => {
            const on = row._tags.includes(et.code);
            return (
              <span key={et.code} className={`tag-chip ${on ? 'is-on' : ''}`}
                    onClick={() => onTagToggle(et.code)} title={et.hint}>
                <span className="tag-code">{et.code}</span>{et.label}
              </span>
            );
          })}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label><span>反馈说明（可选）</span></label>
          <textarea className="ta" placeholder="对该工序生成结果的补充说明，将随反馈样本一起进入模型迭代池…" rows={3} />
        </div>
      </div>
    </div>
  );
}

function ProcessSidePanel({ overallTags, setOverallTags, reviewerNote, setReviewerNote, rows, status, onApprove, onReject }) {
  const ETs = window.SAMPLE_DATA.errorTypes;
  const toggleTag = (code) => setOverallTags(prev => prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]);

  const flagged = rows.filter(r => r._tags.length > 0);
  const lowConf = rows.filter(r => r.conf < 0.7);

  return (
    <div className="side-pane scrollbar-thin">
      <div className="card">
        <div className="card-h">
          <I.Alert />
          <div className="title">审核摘要</div>
        </div>
        <div style={{ padding: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Stat lab="低置信工序" val={lowConf.length} hint={`${rows.length} 道工序中`} tone={lowConf.length > 0 ? 'bad' : 'good'} />
          <Stat lab="已标错工序" val={flagged.length} hint={`${rows.length} 道工序中`} tone={flagged.length > 0 ? 'warn' : 'good'} />
          <Stat lab="已编辑字段" val={rows.reduce((s, r) => s + Object.keys(r._edits).length, 0)} hint="累计" tone="neutral" />
          <Stat lab="标签累计" val={rows.reduce((s, r) => s + r._tags.length, 0)} hint="样本数" tone="neutral" />
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <I.Tag />
          <div className="title">整体错误类型</div>
          <div className="sub">用于反馈与模型迭代</div>
        </div>
        <div style={{ padding: 12 }}>
          <div className="tag-group">
            {ETs.map(et => {
              const on = overallTags.includes(et.code);
              return (
                <span key={et.code} className={`tag-chip ${on ? 'is-on' : ''}`}
                      onClick={() => toggleTag(et.code)} title={et.hint}>
                  <span className="tag-code">{et.code}</span>{et.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <I.Edit />
          <div className="title">审核意见</div>
        </div>
        <div style={{ padding: 12 }}>
          <textarea className="ta" rows={4}
                    value={reviewerNote}
                    onChange={e => setReviewerNote(e.target.value)}
                    placeholder="可填写审核意见，将随本次审核记录归档…" />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn is-lg is-danger" style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onReject()}>
          <I.XCircle className="ic-sm" />驳回并反馈
        </button>
        <button className="btn is-lg is-success" style={{ flex: 1.6, justifyContent: 'center' }}
                onClick={onApprove}>
          <I.CheckCircle className="ic-sm" />确认入库
        </button>
      </div>

      <div style={{ padding: 10, background: 'var(--bg-2)', borderRadius: 8, fontSize: 11.5, color: 'var(--ink-3)', display: 'flex', gap: 8 }}>
        <I.Info className="ic-sm" style={{ marginTop: 2, flexShrink: 0 }} />
        <span>审核通过后，工序路线将自动同步至历史数据集，并参与下一轮模型微调；驳回的反馈样本将进入 <b style={{ color: 'var(--ink-2)' }}>模型迭代池</b>。</span>
      </div>
    </div>
  );
}

function Stat({ lab, val, hint, tone }) {
  const colors = {
    good: 'var(--good)', warn: 'oklch(0.50 0.13 78)', bad: 'var(--bad)', neutral: 'var(--ink)',
  };
  return (
    <div style={{
      padding: '10px 12px', background: 'var(--bg-2)', border: '1px solid var(--line)',
      borderRadius: 6,
    }}>
      <div className="dim" style={{ fontSize: 11 }}>{lab}</div>
      <div className="num" style={{ fontSize: 22, fontWeight: 600, color: colors[tone] }}>{val}</div>
      <div className="dim2" style={{ fontSize: 10.5 }}>{hint}</div>
    </div>
  );
}

Object.assign(window, { ProcessView });
