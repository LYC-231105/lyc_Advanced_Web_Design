/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 15:15:00 · gpt-6.2-astra · 提示词对照 —— 用 curl 在同一百炼空间复现三次实验。 */
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
require('../backend/db');
const {system, example, valid} = require('../backend/analysis');
const {LLM_MODEL, LLM_API_KEY, LLM_BASE_URL} = process.env;
const endpoint = new URL(LLM_BASE_URL);
if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.maas.aliyuncs.com')) throw Error('请配置百炼空间的 HTTPS 服务地址');
const review = '凉鞋款式很好看，但鞋底磨脚，走半小时就痛，希望改善舒适度。';
const draft = [{role:'system',content:'请分析评论情感，返回 JSON。'}, {role:'user',content:review}];
const improved = [{role:'system',content:system},{role:'user',content:'款式喜欢，可是等了好几天。'},
  {role:'assistant',content:JSON.stringify(example)},{role:'user',content:JSON.stringify({review})}];
function run(label, model, messages) {
  const body = {model, messages, temperature:0.1, stream:false, enable_thinking:false};
  const cfg = ['url = '+JSON.stringify(endpoint.href.replace(/\/$/,'')+'/chat/completions'),
    'header = '+JSON.stringify('Authorization: Bearer '+LLM_API_KEY),'header = "Content-Type: application/json"',
    'data-binary = '+JSON.stringify(JSON.stringify(body))].join('\n');
  const start = Date.now();
  const result = spawnSync(process.platform==='win32'?'curl.exe':'curl',
    ['--silent','--show-error','--max-time','60','--config','-','--write-out','\n%{http_code}'],
    {input:cfg,encoding:'utf8',windowsHide:true});
  if (result.status!==0) throw Error('curl 调用失败');
  const split = result.stdout.lastIndexOf('\n');
  const status = Number(result.stdout.slice(split+1));
  if (status!==200) throw Error(model+' 返回 HTTP '+status);
  const response = JSON.parse(result.stdout.slice(0,split));
  const raw = response.choices[0].message.content;
  let parsed;
  try {parsed=JSON.parse(raw);} catch {}
  return {label,model:response.model,status,elapsed:Date.now()-start,body,raw,valid:Boolean(valid(parsed))};
}
const rows = [run('初稿',LLM_MODEL,draft),run('优化稿',LLM_MODEL,improved),run('跨模型对照','qwen-plus',improved)];
fs.writeFileSync(path.join(__dirname,'../docs/llm/提示词对照.json'),JSON.stringify(rows,null,2)+'\n');
for (const r of rows) console.log(r.label,r.model,r.elapsed+' ms',r.valid,r.raw);
