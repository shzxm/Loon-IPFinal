(() => {
  const title = 'IPFinal · ipapi.is';
  const escape = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let finished = false, timer;
  function end(htmlMessage) {
    if (finished) return;
    finished = true;
    if (timer != null && typeof clearTimeout === 'function') clearTimeout(timer);
    $done({title, htmlMessage});
  }
  function fail(reason) { end('<b>未取得检测报告</b><br>' + escape(reason)); }
  const params = typeof $environment !== 'undefined' && $environment ? $environment.params : null;
  const node = typeof params === 'string' ? params : params && params.node;
  const opts = {url:'https://api.ipapi.is/', headers:{Accept:'application/json'}};
  if (typeof node === 'string' && node.trim()) opts.node = node;
  if (typeof setTimeout === 'function') timer = setTimeout(() => fail('请求超时 · 未收到 HTTP 状态码'), 13000);
  try {
    $httpClient.get(opts, (err,res,body) => {
      const status = (res && (Number(res.status) || Number(res.statusCode)));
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
        if (status && status !== 200) {
          const reasons = {403:'访问被拒绝',428:'未满足接口前置条件',429:'请求过于频繁'};
          return reportError(reasons[status] || (status >= 500 ? '服务端错误' : '接口未返回成功状态'));
        }
        if (err) return reportError('节点请求失败：' + String(err.message || err.error || err.code || err).slice(0,160));
        if (raw == null || (typeof raw === 'string' && !raw.trim())) return reportError('响应正文为空');
        if (!json || typeof json !== 'object') return reportError(/^\s*</.test(raw) ? '收到网页而非 JSON' : 'JSON 解析失败');
        if (json.error) return reportError(String(json.error).slice(0,160));
        const r = json, g = r.location || {}, a = r.asn || {}, c = r.company || {};
        if (typeof r.ip !== 'string' || !r.ip) return reportError('响应缺少出口 IP');
        const code = String(g.country_code || '').toUpperCase();
        const flag = /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...code.split('').map(ch => 127397 + ch.charCodeAt(0))) : '🌐';
        const join = values => values.filter(Boolean).join(' · ');
        const types = [];
        if (r.is_datacenter === true) types.push('机房');
        if (r.is_mobile === true) types.push('移动');
        if (r.is_residential === true || [c.type,a.type].includes('residential')) types.push('住宅');
        if (!types.length && [c.type,a.type].includes('isp')) types.push('ISP（住宅属性未知）');
        const rows = [
          ['地区',join([g.country || code,g.state || g.region,g.city])],
          ['ASN',join([a.asn && 'AS'+String(a.asn).replace(/^AS/i,''),a.org])],
          ['ISP / 公司',c.name || a.org], ['公司类型',c.type], ['网络性质',join(types) || a.type],
          ['机房',r.datacenter && r.datacenter.datacenter]
        ];
        const labels = {proxy:'代理',vpn:'VPN',tor:'Tor',abuser:'滥用',crawler:'爬虫',bogon:'保留地址',datacenter:'机房',mobile:'移动'};
        const groups = [[],[],[]];
        Object.keys(labels).forEach(k => {
          const v = r['is_'+k];
          groups[v === true ? 0 : v === false ? 1 : 2].push(labels[k]);
        });
        const tags = groups.map((items,i) => items.length ? ['🟠 已标记','⚪ 未标记','⚫ 未知'][i]+'　'+join(items) : '').filter(Boolean);
        end('<p style="text-align:center;font-family:-apple-system;font-size:large;font-weight:bold">'+flag+' '+escape(r.ip)+'</p>'+
          (opts.node ? '' : '未指定节点，显示默认路由出口<br>')+rows.map(([k,v])=>'<b>'+k+'</b>　'+escape(v || '—')).join('<br>')+
          '<br><br><b>网络与风险标记</b><br>'+tags.join('<br>'));
      } catch (_) { reportError('报告字段格式异常'); }
    });
  } catch (_) { fail('无法发起请求'); }
})();
