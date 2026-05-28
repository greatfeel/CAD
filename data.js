// Sample data extracted from sample.xlsx (图纸识别 + 工艺工序)
// Plus mocked queue, history, dashboard data.

window.SAMPLE_DATA = (() => {

  const drawings = [
    {
      taskId: 'T-2026-0527-014',
      productCode: 'SC12',
      sourcePdf: '法兰、盘、套类/SC12（法兰铸件）.pdf',
      partName: '连接法兰',
      drawingNo: '103DMB6000II-03-011',
      material: 'ZG1Cr13',
      qty: 1,
      scale: '1:1.5',
      designer: '王雅林',
      keyDims: '最大外廓约φ240×150；主要直径/止口：φ215、φ195、φ190+0.05/0、φ160-0.32/-0.38、φ125±0.02、φ115±0.07、φ110±0.07、φ105；轴向/台阶：133±0.05、45.5、28.5、22.5、20、15、C12、C2.5、R5',
      techReq: '铸件不得存在气孔、砂眼及表面明显凹凸等缺陷；机加工前时效处理',
      confidence: 0.78,
      fieldConfidence: {
        partName: 0.92, drawingNo: 0.95, material: 0.88,
        qty: 0.99, scale: 0.97, designer: 0.84,
        keyDims: 0.62, techReq: 0.71,
      },
      submittedAt: '2026-05-27 14:21',
      submitter: 'AI · cad-vision v3.2',
    },
    {
      taskId: 'T-2026-0527-015',
      productCode: 'SC13',
      sourcePdf: '法兰、盘、套类/SC13（法兰盘铸件）.pdf',
      partName: '料斗法兰盘',
      drawingNo: '103GZY3600-06-05-001',
      material: '304',
      qty: 1,
      scale: '1:3.5',
      designer: '付程波',
      keyDims: '最大外径φ378，局部视图轴向长度50；主要直径：φ356-0.055/-0.085、φ342、φ321、φ300、φ296+0.03/0、φ258+0.03/0、φ248.2、φ241；局部尺寸：22.7、16、10.2、3.5、0.7、R5；角度：12.5°、68°',
      techReq: '锐角R0.5倒钝',
      confidence: 0.82,
      fieldConfidence: {
        partName: 0.94, drawingNo: 0.93, material: 0.97,
        qty: 0.99, scale: 0.96, designer: 0.88,
        keyDims: 0.68, techReq: 0.79,
      },
      submittedAt: '2026-05-27 15:02',
      submitter: 'AI · cad-vision v3.2',
    },
    {
      taskId: 'T-2026-0527-016',
      productCode: 'SC14',
      sourcePdf: '法兰、盘、套类/SC14（套筒）.pdf',
      partName: '耐磨套',
      drawingNo: '201ZHM650-11-006',
      material: '3Cr13',
      qty: 2,
      scale: '1:1',
      designer: '左军超',
      keyDims: '总长68；外径φ70-0.030/-0.076；内孔φ64.7+0.03/0、φ60+0.03/0；端部/槽尺寸：10、3.1、5、20；孔/螺纹：2-M6；倒角：1×72°',
      techReq: '未注倒角0.5×45°，未注圆角R0.5，锐角倒钝；热处理：淬火45-50HRC',
      confidence: 0.88,
      fieldConfidence: {
        partName: 0.96, drawingNo: 0.94, material: 0.95,
        qty: 0.93, scale: 0.99, designer: 0.91,
        keyDims: 0.81, techReq: 0.84,
      },
      submittedAt: '2026-05-27 15:48',
      submitter: 'AI · cad-vision v3.2',
    },
  ];

  // Process operations: full set for SC12, abbreviated for SC13/SC14
  const processes = {
    SC12: {
      routeType: '铸件机加工',
      operations: [
        { code: '010', name: '外协铸造',     content: 'ZG1Cr13按连接法兰图铸造毛坯，清砂、去浇冒口，预留机加工余量', minutes: 0,  matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.68, mark: '是' },
        { code: '020', name: '时效处理',     content: '按技术要求在机加工前进行时效处理，消除铸造应力',                minutes: 0,  matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.76, mark: '否' },
        { code: '030', name: '粗车',         content: '装夹找正，粗车两端面、外圆、内孔、台阶和止口，留精加工余量',     minutes: 75, matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.74, mark: '否' },
        { code: '040', name: '精车/镗',      content: '精车止口、内外圆及密封面，保证φ125±0.02、φ160修正尺寸、φ190+0.05/0等关键尺寸与Ra3.2/1.6', minutes: 68, matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.72, mark: '是' },
        { code: '050', name: '加工中心/钻攻', content: '按圆周孔系钻扩8-φ17、6-φ12.5，攻M30×3、M10×1.0及M8/M10相关孔位，保证均布角度和基准A要求', minutes: 58, matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.62, mark: '是' },
        { code: '060', name: '去毛刺清洗',   content: '去除孔口、槽口和加工边毛刺，清洗并做短期防锈',                  minutes: 12, matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.86, mark: '否' },
        { code: '070', name: '终检',         content: '按图检尺寸、0.015基准A、0.025基准B、粗糙度及铸件外观缺陷',     minutes: 18, matCode: 'MAT-ZG1Cr13-CAST', matName: 'ZG1Cr13铸钢件毛坯', spec: '铸件毛坯，最大外廓约φ240×150，机加工余量另计', mat: 'ZG1Cr13', unit: '件', qty: 1, conf: 0.81, mark: '否' },
      ],
    },
    SC13: {
      routeType: '铸件机加工',
      operations: [
        { code: '010', name: '外协铸造',     content: '304不锈钢按图铸造毛坯，清砂、去浇冒口，预留机加工余量',         minutes: 0,  matCode: 'MAT-304-CAST', matName: '304铸件毛坯', spec: 'φ378最大外径，机加工余量另计', mat: '304', unit: '件', qty: 1, conf: 0.79, mark: '否' },
        { code: '020', name: '粗车',         content: '装夹找正，粗车端面、外圆及内孔，留余量',                       minutes: 82, matCode: 'MAT-304-CAST', matName: '304铸件毛坯', spec: 'φ378最大外径，机加工余量另计', mat: '304', unit: '件', qty: 1, conf: 0.83, mark: '否' },
        { code: '030', name: '精车',         content: '精车止口φ356-0.055/-0.085、φ296+0.03/0等关键尺寸，控制Ra1.6',  minutes: 64, matCode: 'MAT-304-CAST', matName: '304铸件毛坯', spec: 'φ378最大外径，机加工余量另计', mat: '304', unit: '件', qty: 1, conf: 0.74, mark: '是' },
        { code: '040', name: '钳工',         content: '锐角R0.5倒钝，去毛刺',                                       minutes: 15, matCode: 'MAT-304-CAST', matName: '304铸件毛坯', spec: 'φ378最大外径，机加工余量另计', mat: '304', unit: '件', qty: 1, conf: 0.88, mark: '否' },
        { code: '050', name: '终检',         content: '按图检验各关键直径、轴向尺寸及Ra粗糙度',                       minutes: 20, matCode: 'MAT-304-CAST', matName: '304铸件毛坯', spec: 'φ378最大外径，机加工余量另计', mat: '304', unit: '件', qty: 1, conf: 0.85, mark: '否' },
      ],
    },
    SC14: {
      routeType: '棒料机加工',
      operations: [
        { code: '010', name: '下料',         content: '3Cr13棒料按总长68+加工余量切断',                               minutes: 8,  matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.91, mark: '否' },
        { code: '020', name: '粗车',         content: '粗车外圆φ70及两端面，留余量',                                 minutes: 22, matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.84, mark: '否' },
        { code: '030', name: '精车',         content: '精车外径φ70-0.030/-0.076、内孔φ64.7+0.03/0及倒角1×72°',       minutes: 28, matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.79, mark: '是' },
        { code: '040', name: '钻攻',         content: '钻2-M6底孔并攻丝',                                            minutes: 10, matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.86, mark: '否' },
        { code: '050', name: '热处理',       content: '淬火45-50HRC',                                                minutes: 0,  matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.83, mark: '否' },
        { code: '060', name: '终检',         content: '检验硬度、外径、内孔及倒角',                                   minutes: 12, matCode: 'MAT-3Cr13-BAR', matName: '3Cr13棒料', spec: 'φ75×72', mat: '3Cr13', unit: '件', qty: 1, conf: 0.88, mark: '否' },
      ],
    },
  };

  // Review queue (left rail task list)
  const queue = [
    { id: 'T-0527-014', kind: 'process',  productCode: 'SC12', partName: '连接法兰',   confidence: 0.72, opCount: 7, submittedAt: '2026-05-27 14:21', designer: '王雅林', priority: 'high' },
    { id: 'T-0527-015', kind: 'process',  productCode: 'SC13', partName: '料斗法兰盘', confidence: 0.81, opCount: 5, submittedAt: '2026-05-27 15:02', designer: '付程波', priority: 'normal' },
    { id: 'T-0527-016', kind: 'process',  productCode: 'SC14', partName: '耐磨套',     confidence: 0.85, opCount: 6, submittedAt: '2026-05-27 15:48', designer: '左军超', priority: 'normal' },
    { id: 'T-0527-021', kind: 'drawing',  productCode: 'SC12', partName: '连接法兰',   confidence: 0.78, opCount: 11, submittedAt: '2026-05-27 14:14', designer: '王雅林', priority: 'high' },
    { id: 'T-0527-022', kind: 'drawing',  productCode: 'SC13', partName: '料斗法兰盘', confidence: 0.82, opCount: 11, submittedAt: '2026-05-27 14:58', designer: '付程波', priority: 'normal' },
    { id: 'T-0527-023', kind: 'drawing',  productCode: 'SC14', partName: '耐磨套',     confidence: 0.88, opCount: 11, submittedAt: '2026-05-27 15:41', designer: '左军超', priority: 'low' },
  ];

  // Completed (history)
  const completed = [
    { id: 'T-0527-009', kind: 'process',  productCode: 'SC09', partName: '支撑环',     confidence: 0.91, status: 'approved',   reviewer: '郭锐',   when: '今天 11:42' },
    { id: 'T-0527-008', kind: 'drawing',  productCode: 'SC09', partName: '支撑环',     confidence: 0.93, status: 'approved',   reviewer: '郭锐',   when: '今天 11:30' },
    { id: 'T-0527-006', kind: 'process',  productCode: 'SC08', partName: '法兰盖',     confidence: 0.66, status: 'rejected',   reviewer: '李楠',   when: '今天 10:18' },
    { id: 'T-0527-005', kind: 'drawing',  productCode: 'SC08', partName: '法兰盖',     confidence: 0.84, status: 'approved',   reviewer: '李楠',   when: '今天 10:02' },
    { id: 'T-0526-082', kind: 'process',  productCode: 'SC07', partName: '导向套',     confidence: 0.78, status: 'amended',    reviewer: '郭锐',   when: '昨天 17:35' },
  ];

  // Error type taxonomy for feedback labels
  const errorTypes = [
    { code: 'E01', label: '工序遗漏',     hint: '应有但未生成的工序'        },
    { code: 'E02', label: '工序冗余',     hint: '不应出现的多余工序'        },
    { code: 'E03', label: '工序顺序错误', hint: '工序排序不符合工艺逻辑'    },
    { code: 'E04', label: '加工内容错误', hint: '加工内容描述与图纸不符'    },
    { code: 'E05', label: '工时估算偏差', hint: '工时与基准库相差较大'      },
    { code: 'E06', label: '材料/规格错误', hint: '主料、毛坯规格识别错误'   },
    { code: 'E07', label: '尺寸识别错误', hint: 'OCR尺寸数值或公差错误'    },
    { code: 'E08', label: '技术要求遗漏', hint: '热处理、表面处理等遗漏'    },
    { code: 'E09', label: '编码错误',     hint: '产品编码/图号/工序编码错误'},
    { code: 'E10', label: '字段格式问题', hint: '单位、计量、格式不规范'    },
  ];

  // Dashboard: 30-day accuracy trend
  const trend = (() => {
    const days = 30;
    const arr = [];
    let base = 0.74;
    for (let i = 0; i < days; i++) {
      base += (Math.sin(i / 3.2) * 0.012) + (Math.random() - 0.5) * 0.018;
      base = Math.max(0.66, Math.min(0.94, base));
      const d = new Date('2026-04-28');
      d.setDate(d.getDate() + i);
      arr.push({
        date: `${d.getMonth() + 1}/${d.getDate()}`,
        accuracy: +(base).toFixed(3),
        reviewed: 18 + Math.round(Math.random() * 14),
      });
    }
    // Force a positive recent trend
    for (let i = arr.length - 5; i < arr.length; i++) {
      arr[i].accuracy = +(arr[i].accuracy + 0.04).toFixed(3);
    }
    return arr;
  })();

  const byProcessType = [
    { type: '铸件机加工',    total: 312, accurate: 244, accuracy: 0.78 },
    { type: '棒料机加工',    total: 268, accurate: 230, accuracy: 0.86 },
    { type: '焊接结构件',    total: 154, accurate: 108, accuracy: 0.70 },
    { type: '钣金/折弯',     total: 196, accurate: 167, accuracy: 0.85 },
    { type: '注塑',          total: 88,  accurate: 78,  accuracy: 0.89 },
    { type: '装配/紧固',     total: 142, accurate: 119, accuracy: 0.84 },
  ];

  const byEngineer = [
    { name: '郭锐', dept: '工艺一组', reviewed: 218, approved: 184, rejected: 23, amended: 11, avgMin: 4.8 },
    { name: '李楠', dept: '工艺一组', reviewed: 196, approved: 158, rejected: 24, amended: 14, avgMin: 5.6 },
    { name: '陈昊', dept: '工艺二组', reviewed: 174, approved: 142, rejected: 18, amended: 14, avgMin: 6.1 },
    { name: '王雅林', dept: '工艺二组', reviewed: 162, approved: 137, rejected: 16, amended: 9, avgMin: 5.2 },
    { name: '付程波', dept: '工艺三组', reviewed: 148, approved: 119, rejected: 19, amended: 10, avgMin: 6.4 },
  ];

  const errorDistribution = [
    { code: 'E04', label: '加工内容错误', count: 84 },
    { code: 'E07', label: '尺寸识别错误', count: 72 },
    { code: 'E05', label: '工时估算偏差', count: 61 },
    { code: 'E01', label: '工序遗漏',     count: 44 },
    { code: 'E03', label: '工序顺序错误', count: 31 },
    { code: 'E08', label: '技术要求遗漏', count: 28 },
    { code: 'E06', label: '材料/规格错误', count: 22 },
    { code: 'E09', label: '编码错误',     count: 14 },
  ];

  return { drawings, processes, queue, completed, errorTypes, trend, byProcessType, byEngineer, errorDistribution };
})();
