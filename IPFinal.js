(() => {
  const params = typeof $environment !== 'undefined' && $environment && $environment.params;
  const node = typeof params === 'string' ? params : params && params.node;
  const selected = typeof node === 'string' && node.trim();
  const urls = ['https://my.ippure.com/v1/info',
    'http://ip-api.com/json/?fields=status,message,country,countryCode,regionName,city,isp,org,as,mobile,proxy,hosting,query&lang=zh-CN'];
  const escape = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const join = values => values.filter(Boolean).join(' · ');
  const choice = (v,yes,no) => v === true ? yes : v === false ? no : '未知';
  function render(r, backup) {
    const ip = backup ? r.query : r.ip;
    if (backup && r.status !== 'success') throw Error(r.message || '查询失败');
    if (typeof ip !== 'string' || !ip.trim()) throw Error('缺少出口 IP');
    const code = String(r.countryCode || '').toUpperCase();
    const flag = /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...code.split('').map(ch => 127397 + ch.charCodeAt(0))) : '🌐';
    const rows = [['地区',join([r.country || code,r.region || r.regionName,r.city])]];
    if (backup) {
      rows.push(['ASN',r.as],['运营商',r.isp || r.org]);
      for (const [label,key] of [['代理','proxy'],['机房','hosting'],['移动网络','mobile']]) {
        rows.push([label,choice(r[key],'是','否')]);
      }
    } else {
      const score = r.fraudScore;
      const risk = !Number.isFinite(score) ? '未知' : score+' 分 · '+(score < 30 ? '低风险' : score < 70 ? '中风险' : '高风险');
      rows.push(['ASN',r.asn != null ? 'AS'+String(r.asn).replace(/^AS/i,'') : '—'],
        ['运营商',r.asOrganization],['IP 属性',join([choice(r.isBroadcast,'广播','原生'),choice(r.isResidential,'住宅','非住宅（可能为机房）')])],['风险评分',risk]);
    }
    return '<p style="text-align:center;font-family:-apple-system;font-size:large;font-weight:bold">'+flag+' '+escape(ip)+'</p>'+
      (selected ? '' : '未指定节点，显示默认路由出口<br>')+
      rows.map(([k,v])=>'<b>'+k+'</b>　'+escape(v || '—')).join('<br>');
  }
  const failures = [];
  function request(index) {
    const source = index ? 'ip-api.com（HTTP 备用）' : 'IPPure';
    const timeout = index ? 13 : 8;
    const opts = {url:urls[index],headers:{Accept:'application/json'},timeout};
    if (selected) opts.node = node;
    let settled = false, timer;
    function receive(err,res,body) {
      if (settled) return;
      settled = true;
      if (timer != null && typeof clearTimeout === 'function') clearTimeout(timer);
      let htmlMessage;
      try {
        const status = res && (Number(res.status) || Number(res.statusCode));
        if (status && status !== 200) throw Error('HTTP '+status);
        if (err) throw Error(String(err.message || err.error || err).slice(0,140));
        if (!status) throw Error('无 HTTP 状态码');
        const raw = body == null ? res.body : body;
        if (!raw) throw Error('响应为空');
        let data = raw;
        if (typeof raw === 'string') {
          try { data = JSON.parse(raw); } catch (_) { throw Error('HTTP 200 · 非 JSON 响应'); }
        }
        if (!data || typeof data !== 'object') throw Error('响应格式异常');
        htmlMessage = render(data,index);
      } catch (e) {
        failures.push(escape(source+'：'+String(e.message).slice(0,150)));
        if (!index) return request(1);
        return $done({title:'IPFinal · 检测失败',htmlMessage:failures.join('<br>')});
      }
      $done({title:'IPFinal · '+source,htmlMessage});
    }
    if (typeof setTimeout === 'function') timer = setTimeout(()=>receive('请求超时'),timeout*1000);
    try { $httpClient.get(opts,receive); } catch (e) { receive(e); }
  }
  request(0);
})();
