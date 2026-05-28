// Drawing recognition review — PDF preview placeholder on left, field form on right.

function DrawingView({ task, data, onApprove, onReject, status, lowThr }) {
  const D = window.SAMPLE_DATA;
  const [rec, setRec] = useState({ ...data });
  const [edited, setEdited] = useState({});
  const [overallTags, setOverallTags] = useState([]);
  const [fieldTags, setFieldTags] = useState({}); // { fieldKey: ['E07', ...] }
  const [reviewerNote, setReviewerNote] = useState('');

  const set = (key, val) => {
    setRec(prev => ({ ...prev, [key]: val }));
    setEdited(prev => ({ ...prev, [key]: val !== data[key] }));
  };
  const tagField = (key, code) => {
    setFieldTags(prev => {
      const cur = prev[key] || [];
      return { ...prev, [key]: cur.includes(code) ? cur.filter(c => c !== code) : [...cur, code] };
    });
  };

  const fields = rec.fieldConfidence || {};
  const editedCount = Object.values(edited).filter(Boolean).length;
  const flaggedCount = Object.values(fieldTags).filter(arr => arr && arr.length).length;
  const lowCount = Object.values(fields).filter(c => c < lowThr).length;

  return (
    <>
      {/* header */}
      <div style={{
        padding: '12px 16px', borderBottom: '1px solid var(--line)',
        background: 'var(--surface)', display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="pill pill-drawing">图纸识别审核</span>
          <span style={{ fontWeight: 600, fontSize: 15 }}>
            {data.productCode} · {data.partName}
          </span>
          <span className="dim mono" style={{ fontSize: 11 }}>{task.id}</span>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="dim" style={{ fontSize: 11.5 }}>整体置信度</span>
          <ConfPill c={data.confidence} lowThr={lowThr} />
        </div>
        <div style={{ width: 1, height: 18, background: 'var(--line)' }} />
        <button className="btn is-sm"><I.Download className="ic-sm" />下载 PDF</button>
        <button className="btn is-sm"><I.Save className="ic-sm" />保存草稿</button>
        <button className="btn is-sm is-danger" onClick={() => onReject()}>
          <I.X className="ic-sm" />驳回
        </button>
        <button className="btn is-sm is-success" onClick={onApprove}>
          <I.CheckCircle className="ic-sm" />一键确认入库
        </button>
      </div>

      {/* status strip */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        padding: '0 16px', height: 44,
        background: 'oklch(0.985 0.005 295)',
        borderBottom: '1px solid var(--line)',
      }}>
        {[
          { lab: '来源文件',     val: data.sourcePdf, mono: true },
          { lab: '设计者',       val: data.designer },
          { lab: '低置信字段',   val: lowCount, mono: true, tone: lowCount > 0 ? 'bad' : 'good' },
          { lab: '已编辑字段',   val: editedCount, mono: true, tone: editedCount > 0 ? 'warn' : 'neutral' },
          { lab: '已标错字段',   val: flaggedCount, mono: true, tone: flaggedCount > 0 ? 'bad' : 'neutral' },
          { lab: 'AI 模型',      val: 'cad-vision v3.2', mono: true, dim: true },
          { lab: '提交时间',     val: data.submittedAt, mono: true, dim: true },
        ].map((it, i, arr) => (
          <React.Fragment key={it.lab}>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, padding: '0 14px', maxWidth: 320 }}>
              <span className="dim" style={{ fontSize: 10.5, letterSpacing: '.02em' }}>{it.lab}</span>
              <span style={{
                fontSize: 12.5, fontWeight: 500,
                fontFamily: it.mono ? '"JetBrains Mono", monospace' : 'inherit',
                color: it.tone === 'warn' ? 'oklch(0.50 0.13 78)'
                     : it.tone === 'bad'  ? 'var(--bad)'
                     : it.dim             ? 'var(--ink-3)'
                                          : 'var(--ink)',
                whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden',
              }}>{it.val}</span>
            </div>
            {i < arr.length - 1 && <div style={{ width: 1, height: 22, background: 'var(--line)' }} />}
          </React.Fragment>
        ))}
      </div>

      {/* split: pdf | fields */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 320px', minHeight: 0 }}>
        {/* PDF preview placeholder */}
        <div style={{ borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column', background: 'var(--bg-2)', overflow: 'hidden' }}>
          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)', background: 'var(--surface)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <I.Drawing className="ic-sm" />
            <span className="mono" style={{ fontSize: 11.5 }}>{data.sourcePdf}</span>
            <div style={{ flex: 1 }} />
            <span className="pill pill-neutral mono">1 / 1</span>
            <button className="btn is-sm is-ghost" title="缩小"><I.ZoomOut className="ic-sm" /></button>
            <button className="btn is-sm is-ghost" title="放大"><I.Zoom className="ic-sm" /></button>
            <button className="btn is-sm is-ghost" title="适应宽度"><I.Grid className="ic-sm" /></button>
            <button className="btn is-sm is-ghost" title="旋转"><I.RotateCw className="ic-sm" /></button>
          </div>
          <div style={{ flex: 1, padding: 16, minHeight: 0, position: 'relative' }}>
            <DrawingPreview part={data} />
          </div>
        </div>

        {/* Field form */}
        <div className="main-scroll scrollbar-thin" style={{ background: 'var(--bg)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card">
              <div className="card-h">
                <I.Info />
                <div className="title">基础字段</div>
                <div className="grow" />
                <span className="dim" style={{ fontSize: 11 }}>共 8 项 · 红框为低置信</span>
              </div>
              <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <FieldRow lab="产品编码" val={rec.productCode} conf={1} mono
                          onChange={v => set('productCode', v)}
                          edited={edited.productCode}
                          fieldTags={fieldTags.productCode || []}
                          onTag={c => tagField('productCode', c)} />
                <FieldRow lab="零件名称" val={rec.partName} conf={fields.partName} lowThr={lowThr}
                          onChange={v => set('partName', v)}
                          edited={edited.partName}
                          fieldTags={fieldTags.partName || []}
                          onTag={c => tagField('partName', c)} />
                <FieldRow lab="图号 / 编码" val={rec.drawingNo} conf={fields.drawingNo} mono lowThr={lowThr}
                          onChange={v => set('drawingNo', v)}
                          edited={edited.drawingNo}
                          fieldTags={fieldTags.drawingNo || []}
                          onTag={c => tagField('drawingNo', c)} />
                <FieldRow lab="材质" val={rec.material} conf={fields.material} mono lowThr={lowThr}
                          onChange={v => set('material', v)}
                          edited={edited.material}
                          fieldTags={fieldTags.material || []}
                          onTag={c => tagField('material', c)} />
                <FieldRow lab="数量" val={rec.qty} conf={fields.qty} mono lowThr={lowThr}
                          onChange={v => set('qty', v)}
                          edited={edited.qty}
                          fieldTags={fieldTags.qty || []}
                          onTag={c => tagField('qty', c)} />
                <FieldRow lab="比例" val={rec.scale} conf={fields.scale} mono lowThr={lowThr}
                          onChange={v => set('scale', v)}
                          edited={edited.scale}
                          fieldTags={fieldTags.scale || []}
                          onTag={c => tagField('scale', c)} />
                <FieldRow lab="设计者" val={rec.designer} conf={fields.designer} lowThr={lowThr}
                          onChange={v => set('designer', v)}
                          edited={edited.designer}
                          fieldTags={fieldTags.designer || []}
                          onTag={c => tagField('designer', c)} />
                <FieldRow lab="识别置信度" val={`${(data.confidence * 100).toFixed(0)}%`} conf={1} mono
                          readOnly />
              </div>
            </div>

            <div className="card">
              <div className="card-h">
                <I.Drawing />
                <div className="title">外形 / 关键尺寸</div>
                <div className="grow" />
                {fields.keyDims < lowThr && (
                  <span className="pill pill-bad">
                    <I.Alert className="ic-sm" />低置信 {(fields.keyDims * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div style={{ padding: 14 }}>
                <FieldArea val={rec.keyDims} conf={fields.keyDims} lowThr={lowThr}
                           onChange={v => set('keyDims', v)}
                           edited={edited.keyDims}
                           fieldTags={fieldTags.keyDims || []}
                           onTag={c => tagField('keyDims', c)} />
              </div>
            </div>

            <div className="card">
              <div className="card-h">
                <I.CheckCircle />
                <div className="title">技术要求</div>
                <div className="grow" />
                {fields.techReq < lowThr && (
                  <span className="pill pill-bad">
                    <I.Alert className="ic-sm" />低置信 {(fields.techReq * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div style={{ padding: 14 }}>
                <FieldArea val={rec.techReq} conf={fields.techReq} lowThr={lowThr}
                           onChange={v => set('techReq', v)}
                           edited={edited.techReq}
                           fieldTags={fieldTags.techReq || []}
                           onTag={c => tagField('techReq', c)} />
              </div>
            </div>
          </div>
        </div>

        {/* Right side panel */}
        <div className="side-pane scrollbar-thin" style={{ borderLeft: '1px solid var(--line)' }}>
          <div className="card">
            <div className="card-h">
              <I.Alert />
              <div className="title">审核摘要</div>
            </div>
            <div style={{ padding: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Stat lab="低置信字段" val={lowCount} hint="" tone={lowCount > 0 ? 'bad' : 'good'} />
              <Stat lab="已编辑字段" val={editedCount} hint="" tone={editedCount > 0 ? 'warn' : 'good'} />
              <Stat lab="已标错字段" val={flaggedCount} hint="" tone={flaggedCount > 0 ? 'bad' : 'neutral'} />
              <Stat lab="字段总数"   val={11} hint="" tone="neutral" />
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <I.Sparkle />
              <div className="title">AI 自检提示</div>
            </div>
            <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                fields.keyDims < lowThr && { type: 'warn', text: '关键尺寸字段置信度较低，存在多个并列尺寸，建议人工核对小数点与公差符号。' },
                fields.techReq < lowThr && { type: 'warn', text: '技术要求中"时效处理"位置在图纸右上角，OCR 截断风险较高。' },
                { type: 'info', text: '材质字段与历史数据集的标准化命名一致（ZG1Cr13）。' },
                { type: 'info', text: '检测到与 SC09 相似度 94%，可参考其工艺路线。' },
              ].filter(Boolean).map((t, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 8, padding: 8, borderRadius: 6,
                  background: t.type === 'warn' ? 'var(--warn-bg)' : 'var(--accent-bg)',
                  fontSize: 11.5, color: t.type === 'warn' ? 'oklch(0.42 0.13 78)' : 'oklch(0.40 0.10 230)',
                }}>
                  {t.type === 'warn' ? <I.Alert className="ic-sm" style={{ flexShrink: 0, marginTop: 1 }} /> : <I.Info className="ic-sm" style={{ flexShrink: 0, marginTop: 1 }} />}
                  <span style={{ lineHeight: 1.5 }}>{t.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <I.Tag />
              <div className="title">整体错误类型</div>
            </div>
            <div style={{ padding: 12 }}>
              <div className="tag-group">
                {D.errorTypes.filter(et => ['E06', 'E07', 'E08', 'E09', 'E10'].includes(et.code)).map(et => {
                  const on = overallTags.includes(et.code);
                  return (
                    <span key={et.code} className={`tag-chip ${on ? 'is-on' : ''}`}
                          onClick={() => setOverallTags(prev => on ? prev.filter(c => c !== et.code) : [...prev, et.code])}
                          title={et.hint}>
                      <span className="tag-code">{et.code}</span>{et.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn is-lg is-danger" style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => onReject()}>
              <I.XCircle className="ic-sm" />驳回
            </button>
            <button className="btn is-lg is-success" style={{ flex: 1.6, justifyContent: 'center' }}
                    onClick={onApprove}>
              <I.CheckCircle className="ic-sm" />确认入库
            </button>
          </div>

          <div style={{ padding: 10, background: 'var(--bg-2)', borderRadius: 8, fontSize: 11.5, color: 'var(--ink-3)', display: 'flex', gap: 8 }}>
            <I.Info className="ic-sm" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>通过后零件信息将自动同步至历史数据集 <b style={{ color: 'var(--ink-2)' }}>parts.master</b>，可作为后续工艺生成的检索源。</span>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── shared row components ────────────────────────────────────────────────

function FieldRow({ lab, val, conf, mono, lowThr = 0.7, readOnly, onChange, edited, fieldTags, onTag }) {
  const [showTag, setShowTag] = useState(false);
  const ETs = window.SAMPLE_DATA.errorTypes.filter(et => ['E06', 'E07', 'E08', 'E09', 'E10'].includes(et.code));
  const isLow = conf < lowThr && conf < 1;
  return (
    <div className="field">
      <label>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {confDot(conf, lowThr)}
          {lab}
          {edited && <I.Edit className="ic-sm" style={{ color: 'oklch(0.55 0.12 78)' }} />}
        </span>
        <span className="conf num">{conf < 1 ? `${(conf * 100).toFixed(0)}%` : ''}</span>
      </label>
      <div style={{ position: 'relative', display: 'flex', gap: 6 }}>
        <input className={`input ${mono ? 'mono' : ''} ${isLow ? 'is-low-conf' : ''} ${edited ? 'is-edited' : ''}`}
               value={val} readOnly={readOnly}
               onChange={e => onChange && onChange(e.target.value)} />
        {!readOnly && (
          <button className={`btn is-sm ${fieldTags && fieldTags.length ? 'is-danger' : 'is-ghost'}`}
                  title="标注字段错误"
                  style={{ padding: '5px 8px' }}
                  onClick={() => setShowTag(!showTag)}>
            <I.Tag className="ic-sm" />
            {fieldTags && fieldTags.length > 0 && <span className="num">{fieldTags.length}</span>}
          </button>
        )}
      </div>
      {showTag && (
        <div className="tag-group" style={{ marginTop: 4 }}>
          {ETs.map(et => {
            const on = fieldTags && fieldTags.includes(et.code);
            return (
              <span key={et.code} className={`tag-chip ${on ? 'is-on' : ''}`}
                    onClick={() => onTag(et.code)} title={et.hint}>
                <span className="tag-code">{et.code}</span>{et.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FieldArea({ val, conf, lowThr = 0.7, onChange, edited, fieldTags, onTag }) {
  const [showTag, setShowTag] = useState(false);
  const ETs = window.SAMPLE_DATA.errorTypes.filter(et => ['E06', 'E07', 'E08', 'E09', 'E10'].includes(et.code));
  const isLow = conf < lowThr;
  return (
    <div className="field">
      <div style={{ display: 'flex', gap: 6 }}>
        <textarea className={`ta ${isLow ? 'is-low-conf' : ''} ${edited ? 'is-edited' : ''}`}
                  value={val} rows={4}
                  onChange={e => onChange(e.target.value)} />
        <button className={`btn is-sm ${fieldTags && fieldTags.length ? 'is-danger' : ''}`}
                title="标注字段错误"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setShowTag(!showTag)}>
          <I.Tag className="ic-sm" />标注
          {fieldTags && fieldTags.length > 0 && <span className="num">{fieldTags.length}</span>}
        </button>
      </div>
      {showTag && (
        <div className="tag-group" style={{ marginTop: 8 }}>
          {ETs.map(et => {
            const on = fieldTags && fieldTags.includes(et.code);
            return (
              <span key={et.code} className={`tag-chip ${on ? 'is-on' : ''}`}
                    onClick={() => onTag(et.code)} title={et.hint}>
                <span className="tag-code">{et.code}</span>{et.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── PDF Drawing preview placeholder ───────────────────────────────────────
function DrawingPreview({ part }) {
  return (
    <div style={{
      position: 'relative', height: '100%',
      background: '#fdfdfb',
      border: '1px solid var(--line)', borderRadius: 6,
      display: 'flex', flexDirection: 'column',
      boxShadow: '0 1px 2px oklch(0 0 0 / .04)',
      overflow: 'hidden',
    }}>
      {/* drawing title block */}
      <div style={{
        padding: 12, borderBottom: '1px solid var(--line)',
        display: 'flex', alignItems: 'center', gap: 10, fontSize: 11,
      }}>
        <div style={{ fontWeight: 600, fontSize: 12 }}>{part.partName}</div>
        <span className="dim mono">{part.drawingNo}</span>
        <div style={{ flex: 1 }} />
        <span className="dim mono">比例 {part.scale}</span>
      </div>
      <div style={{
        flex: 1, position: 'relative',
        background:
          'repeating-linear-gradient(0deg, oklch(0.97 0.003 90) 0 1px, transparent 1px 32px),' +
          'repeating-linear-gradient(90deg, oklch(0.97 0.003 90) 0 1px, transparent 1px 32px)',
        display: 'grid', placeItems: 'center',
      }}>
        <div style={{
          width: '70%', maxWidth: 320, aspectRatio: '1 / 1', position: 'relative',
        }}>
          {/* outer circle */}
          <div style={{
            position: 'absolute', inset: '6%', border: '1.5px solid oklch(0.30 0.005 250)',
            borderRadius: '50%',
          }} />
          {/* inner circles */}
          <div style={{
            position: 'absolute', inset: '18%', border: '1px solid oklch(0.30 0.005 250)',
            borderRadius: '50%',
          }} />
          <div style={{
            position: 'absolute', inset: '32%', border: '1px solid oklch(0.30 0.005 250)',
            borderRadius: '50%',
          }} />
          <div style={{
            position: 'absolute', inset: '44%', border: '1px solid oklch(0.30 0.005 250)',
            borderRadius: '50%', background: '#fff',
          }} />
          {/* bolt holes */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <div key={deg} style={{
              position: 'absolute',
              left: '50%', top: '50%',
              transform: `rotate(${deg}deg) translateY(-38%)`,
              transformOrigin: '0 0',
            }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                border: '1px solid oklch(0.30 0.005 250)',
                background: '#fff', marginLeft: -7, marginTop: -7,
              }} />
            </div>
          ))}
          {/* center marker */}
          <div style={{
            position: 'absolute', left: '50%', top: '50%',
            width: 20, height: 1, background: 'oklch(0.40 0.10 28)', transform: 'translate(-50%,-50%)',
          }} />
          <div style={{
            position: 'absolute', left: '50%', top: '50%',
            width: 1, height: 20, background: 'oklch(0.40 0.10 28)', transform: 'translate(-50%,-50%)',
          }} />

          {/* OCR bounding boxes — to indicate AI recognition regions */}
          <BBox top="-6%" left="50%" t="50%" label="φ240" conf={0.92} />
          <BBox top="48%" left="-12%" t="-50%" label="φ215" conf={0.88} />
          <BBox top="48%" left="100%" t="-50%" label="φ160" conf={0.62} bad />
          <BBox top="100%" left="50%" t="-50%" label="133±0.05" conf={0.74} warn />
        </div>
      </div>
      {/* title block bottom */}
      <div style={{
        padding: '8px 12px', borderTop: '1px solid var(--line)', background: 'var(--bg-2)',
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, fontSize: 10.5,
      }}>
        <TitleCell lab="材质" val={part.material} mono />
        <TitleCell lab="设计" val={part.designer} />
        <TitleCell lab="数量" val={part.qty} mono />
        <TitleCell lab="图号" val={part.drawingNo.split('-').slice(-1)[0]} mono />
      </div>
    </div>
  );
}

function BBox({ top, left, t, label, conf, bad, warn }) {
  const color = bad ? 'var(--bad)' : warn ? 'oklch(0.55 0.13 78)' : 'var(--good)';
  const bg = bad ? 'var(--bad-bg)' : warn ? 'var(--warn-bg)' : 'var(--good-bg)';
  return (
    <div style={{
      position: 'absolute', top, left,
      transform: `translate(-50%, ${t})`,
      display: 'flex', alignItems: 'center', gap: 4,
      background: bg, color, padding: '1px 6px', borderRadius: 4,
      border: `1px solid ${color}`,
      fontSize: 10.5, fontFamily: '"JetBrains Mono", monospace',
      whiteSpace: 'nowrap', zIndex: 2,
    }}>
      {label}
      <span style={{ opacity: 0.7 }}>{(conf * 100).toFixed(0)}%</span>
    </div>
  );
}

function TitleCell({ lab, val, mono }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <span className="dim" style={{ fontSize: 9.5, letterSpacing: '.02em' }}>{lab}</span>
      <span style={{ fontFamily: mono ? '"JetBrains Mono", monospace' : 'inherit', fontWeight: 500 }}>{val}</span>
    </div>
  );
}

Object.assign(window, { DrawingView });
