(() => {
  const title = 'IPFinal 代理检测';
  const escape = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let finished = false, timer;
  function end(htmlMessage) {
    if (finished) return;
    finished = true;
    if (timer != null) clearTimeout(timer);
    $done({title, htmlMessage});
  }
  function fail(reason) { end('<b>未取得检测报告</b><br>' + escape(reason)); }
  const node = $environment.params && $environment.params.node;
  if (!node) return fail('请从节点检测菜单运行');
  if (typeof setTimeout === 'function') timer = setTimeout(() => fail('请求超时'), 13000);
  try {
    $httpClient.get({url:'https://api.ipfinal.com/api/report', node, timeout:12,
      headers:{'x-client':'ip-risk-client', Accept:'application/json'}}, (err,res,body) => {
      const status = Number(res && (res.status || res.statusCode));
      if (status >= 400) return fail('HTTP ' + status + ([403,428].includes(status) ? ' · 访问受限，请在 IPFinal 官网核验' : ''));
      if (err || !body) return fail('网络异常或响应为空');
      try {
        const json = typeof body === 'string' ? JSON.parse(body) : body;
        const r = json.data || json;
        if (typeof r.ip !== 'string' || !r.ip) return fail('响应缺少出口 IP');
        const g = r.geo || {}, n = r.network || {}, risk = r.risk || {};
        const flags = [['proxy','代理'],['vpn','VPN'],['tor','Tor'],['hosting','机房'],['residential','住宅']]
          .filter(([k]) => [r,r.security,risk,n].some(o => o && (o[k] === true || o['is'+k[0].toUpperCase()+k.slice(1)] === true))).map(x=>x[1]);
        const text = v => typeof v === 'object' ? (v && (v.label || v.name || v.type)) : v;
        const join = a => a.map(text).filter(Boolean).join(' · ');
        const rows = [['位置',join([g.country,g.region,g.city])],['ASN / 组织',join([n.asn,n.asOrg])],['ISP',n.isp],['类型',join([r.ipType,n.usageType,...flags])],['加权风险分',risk.weightedRiskScore],['风险等级',risk.level || risk.scamalyticsLabel]];
        end('<h3>'+escape(r.ip)+'</h3>'+rows.map(([k,v])=>'<b>'+k+'</b>　'+escape(text(v) ?? '—')).join('<br>'));
      } catch (_) { fail('响应格式异常，可能需要网页验证'); }
    });
  } catch (_) { fail('无法发起请求'); }
})();
