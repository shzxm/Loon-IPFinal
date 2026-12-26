(() => {
  const title = 'IPFinal 代理检测';
  const escape = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let finished = false, timer;
  function end(htmlMessage) {
    if (finished) return;
    finished = true;
    if (timer != null && typeof clearTimeout === 'function') clearTimeout(timer);
    $done({title, htmlMessage});
  }
  function fail(reason) { end('<b>未取得检测报告</b><br>' + escape(reason)); }
  const node = $environment.params && $environment.params.node;
  if (!node) return fail('请从节点检测菜单运行');
  if (typeof setTimeout === 'function') timer = setTimeout(() => fail('请求超时 · 未收到 HTTP 状态码'), 13000);
  try {
    $httpClient.get({url:'https://api.ipfinal.com/api/report', node, timeout:12,
      headers:{'x-client':'ip-risk-client', Accept:'application/json'}}, (err,res,body) => {
      const status = Number(res && (res.status || res.statusCode));
      const prefix = status ? 'HTTP ' + status + ' · ' : '未收到 HTTP 状态码 · ';
      const reportError = msg => fail(prefix + msg);
      try {
        const headers = res && res.headers || {};
        const key = Object.keys(headers).find(k => k.toLowerCase() === 'cf-mitigated');
        if (key && headers[key] === 'challenge') return reportError('Cloudflare 验证，请使用官网');
        const raw = body == null && res ? res.body : body;
        let json;
        if (typeof raw === 'string') {
          try { json = JSON.parse(raw); } catch (_) { /* HTML 或空响应 */ }
        } else json = raw;
        if (json && json.pow) return reportError('IPFinal 要求 PoW 验证，插件不执行验证，请使用官网');
        if (status && status !== 200) {
          const reasons = {403:'访问被拒绝',428:'未满足接口前置条件',429:'请求过于频繁'};
          return reportError(reasons[status] || (status >= 500 ? '服务端错误' : '接口未返回成功状态'));
        }
        if (err) return reportError('节点请求失败：' + String(err.message || err.error || err.code || err).slice(0,160));
        if (raw == null || (typeof raw === 'string' && !raw.trim())) return reportError('响应正文为空');
        if (!json || typeof json !== 'object') return reportError(/^\s*</.test(raw) ? '收到网页而非 JSON' : 'JSON 解析失败');
        const r = json.data || json;
        if (typeof r.ip !== 'string' || !r.ip) return reportError('响应缺少出口 IP');
        const g = r.geo || {}, n = r.network || {}, risk = r.risk || {};
        const flags = [['proxy','代理'],['vpn','VPN'],['tor','Tor'],['hosting','机房'],['residential','住宅']]
          .filter(([k]) => [r,r.security,risk,n].some(o => o && (o[k] === true || o['is'+k[0].toUpperCase()+k.slice(1)] === true))).map(x=>x[1]);
        const text = v => typeof v === 'object' ? (v && (v.label || v.name || v.type)) : v;
        const join = a => a.map(text).filter(Boolean).join(' · ');
        const rows = [['位置',join([g.country,g.region,g.city])],['ASN / 组织',join([n.asn,n.asOrg])],['ISP',n.isp],['类型',join([r.ipType,n.usageType,...flags])],['加权风险分',risk.weightedRiskScore],['风险等级',risk.level || risk.scamalyticsLabel]];
        end('<h3>'+escape(r.ip)+'</h3>'+rows.map(([k,v])=>'<b>'+k+'</b>　'+escape(text(v) ?? '—')).join('<br>'));
      } catch (_) { reportError('报告字段格式异常'); }
    });
  } catch (_) { fail('无法发起请求'); }
})();
