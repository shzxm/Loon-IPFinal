# IPFinal 节点检测（实验版）

[一键安装](loon://import?plugin=https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.plugin) · [插件原始链接](https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.plugin) · [脚本](https://raw.githubusercontent.com/shzxm/Loon-IPFinal/main/IPFinal.js)

在 Loon 的节点检测菜单运行。通过所选节点 GET https://api.ipfinal.com/api/report ，IPFinal 将看到该节点的出口 IP。按返回信息显示地区、ASN、ISP、网络类型、风险标记和加权风险分。— 表示未知，并不代表安全。

字段依据网站前端整理。测试网络曾返回 HTTP 403，无法保证直连可用；遇到访问限制请在官网核验。不绕过验证，不向其他服务转发 IP。
