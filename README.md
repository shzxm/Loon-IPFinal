# IPFinal 节点检测 · IPPure + ip-api.com

[一键安装](loon://import?plugin=https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.plugin) · [插件原始链接](https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.plugin) · [脚本](https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.js)

刷新原插件和脚本，在 Loon 节点检测菜单运行。两次请求均使用同一选定节点；未指定时会注明默认路由。

- 优先请求 `https://my.ippure.com/v1/info`（8 秒）。显示地区、ASN、运营商、原生/广播、住宅属性和 fraudScore。插件按低于 30、30 至不足 70、70 及以上分为低、中、高风险，非官方评级。非住宅不一定是机房。
- 网络失败、非 200、超时或报告无效时自动请求 `http://ip-api.com/json/`（13 秒）。显示地区、ISP、ASN、代理、机房和移动网络标记，不提供风险分。

所请求的服务可见节点出口 IP。备用接口使用明文 HTTP，传输内容可能被查看或修改，仅供参考。
