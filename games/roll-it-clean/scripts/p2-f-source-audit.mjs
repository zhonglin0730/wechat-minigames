import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import ts from 'typescript';
import {sha256} from './p1-17-evidence.mjs';

function files(root) {
  return readdirSync(root, {withFileTypes: true}).flatMap(entry => {
    const path = `${root}/${entry.name}`;
    return entry.isDirectory() ? files(path) : [path];
  });
}

export const LEGACY_PATTERNS = [
  ['旧固定价格字段', /price_paw_marks|cat_total_cost|decor_total_cost|total_catalog_cost/],
  ['旧收藏总价', /(?:850|1680|2530)(?:爪印|成本)|(?:总价|合计|全收藏|成本|消耗).{0,24}(?:850|1680|2530)|(?:cost|price)[^:\n]*[:=]\s*(?:850|1680|2530)/],
  ['旧通关与日收入', /daily_repeatable_free_income|"main_first_clear"\s*:\s*10|"chapter_clear"\s*:\s*40|70每日收入|日常合计70|基础爪印到账|通关币|首通\/章\/日奖|结算视频\+20爪印/],
  ['旧天数模型', /16天|14天|13天|第16天|第14天|第13天|10×min\(8d,120\)/],
  ['旧固定购猫', /爪印固定兑换|爪印确定兑换|确定爪印兑换|固定购猫|固定花80|六只兑换猫总价/],
  ['旧规格依赖文字', /`spec\.(?:json|txt)`/],
];

export function scanText(path, text) {
  return text.split('\n').flatMap((line, index) => LEGACY_PATTERNS.filter(([, pattern]) => pattern.test(line))
    .map(([rule]) => ({path, line: index + 1, rule, excerpt: line.trim().slice(0, 240)})));
}

export function legacyScan() {
  const paths = [...files('src'), ...files('docs')].filter(path => /\.(ts|json|md|txt|html|docx)$/.test(path));
  const matches = [], scanned = [];
  for (const path of paths) {
    const bytes = readFileSync(path);
    const text = path.endsWith('.docx') ? execFileSync(process.env.PYTHON??(process.platform==='win32'?'python':'python3'), ['-X','utf8','-c',
      'import sys,zipfile,xml.etree.ElementTree as E\nr=E.fromstring(zipfile.ZipFile(sys.argv[1]).read("word/document.xml"))\nns={"w":"http://schemas.openxmlformats.org/wordprocessingml/2006/main"}\nprint("\\n".join("".join(p.itertext()) for p in r.findall(".//w:p",ns)))', path], {encoding: 'utf8', maxBuffer: 8 * 1024 * 1024}) : bytes.toString('utf8');
    scanned.push({path, sha256: sha256(bytes), textCoordinates: path.endsWith('.docx') ? '提取的段落号' : '行号'});
    matches.push(...scanText(path, text));
  }
  const explanatory = /\/(revision(?:\.json|\.txt|-v1\.1\.docx)|backlog\.md|gap-analysis-v1\.1\.md)$/;
  const runtimeHits = matches.filter(row => row.path.startsWith('src/') && !row.path.startsWith('src/analysis/'));
  const uncleared = [...new Set(matches.filter(row => row.path.startsWith('docs/') && !explanatory.test(row.path)).map(row => row.path))]
    .map(path => ({path, status: '未清理', reason: '历史文档仍含已废除经济内容；本片保留原文件与旧证据，当前审计不将其作为参数或供应预测。', hits: matches.filter(row => row.path === path)}));
  const sourceReferences = files('src').filter(path => path.endsWith('.ts')).flatMap(path => readFileSync(path, 'utf8').split('\n')
    .flatMap((text, i) => /(?:from|import\s*\(|readFile).*?(?:spec\.(?:json|txt)|gap-analysis\.md)/.test(text) ? [{path, line: i + 1, text}] : []));
  assert.deepEqual(runtimeHits, [], '运行源码仍有v1.0经济残留');
  assert.deepEqual(sourceReferences, [], '运行路径依赖旧经济文档');
  return {policy: '只读扫描src与docs的全部TS/JSON/Markdown/TXT/HTML及DOCX正文；DOCX行号为提取段落号。原始历史与旧证据不清改。',
    scanned, matches, runtimeHits, sourceReferences, uncleared,
    currentAuthorities: ['docs/commercial-v1/revision.json', 'docs/commercial-v1/backlog.md:184,225', 'docs/commercial-v1/design-principles.md'],
    limitations: '语义残留清单使用公开规则的关键词扫描与已知旧文档复核；不是任意表达的语义证明，也不读取仓库外账号。'};
}

export function resourceWriters() {
  const resources = new Set(['freeTickets', 'duplicateMarks']), writes = [];
  for (const path of files('src').filter(path => path.endsWith('.ts'))) {
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    function record(node, name, kind) {
      if (!resources.has(name)) return;
      const {line} = source.getLineAndCharacterOfPosition(node.getStart(source));
      writes.push({path, line: line + 1, resource: name, kind, code: node.getText(source), offline: path.startsWith('src/analysis/')});
    }
    function visit(node) {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && node.operatorToken.kind <= ts.SyntaxKind.LastAssignment && ts.isPropertyAccessExpression(node.left)) record(node, node.left.name.text, 'assignment');
      if ((ts.isPostfixUnaryExpression(node) || ts.isPrefixUnaryExpression(node)) && [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(node.operator) && ts.isPropertyAccessExpression(node.operand)) record(node, node.operand.name.text, 'increment');
      if (ts.isPropertyAssignment(node)) record(node, node.name.getText(source), 'object-field');
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  const allowed = ['src/core/cat-collection.ts', 'src/core/recruitment.ts', 'src/core/permanent-rewards.ts', 'src/core/daily.ts', 'src/render/product.ts'];
  assert(writes.filter(w => !w.offline).every(w => allowed.includes(w.path)), '出现未经审计的资源写入点');
  return {method: 'TypeScript AST枚举资源属性的赋值、自增/自减和对象字段；展示字段只读映射另标。结合源码范围原字节保护，防止出现额外经济来源。', writes,
    legalSources: [
      {resource: '券', source: '关3永久首通1券', contract: 'firstRecruitmentTicketGranted + permanent first-ticket回执，同一权益不会叠发', code: 'src/core/recruitment.ts；src/core/permanent-rewards.ts'},
      {resource: '券', source: '章完20/40/60/80/100/120各1券', contract: '[account,chapterId,chapter_first_clear_ticket]；样测不计120', code: 'src/core/permanent-rewards.ts'},
      {resource: '券', source: '每天两不同集合1券', contract: '[account,completionDay,daily_two_distinct_ticket]；首次接纳日开发桩', code: 'src/core/daily.ts；src/platform/day.ts'},
      {resource: '印', source: '实际抽到重复猫+1', contract: '同draw_request_id终态只授予一次；免费券/视频同池同保底', code: 'src/core/recruitment.ts'},
      {resource: '额外招募机会', source: '完整视频合同；当前默认not-integrated', contract: '不发券；rewarded才授猫或印；dismissed/unavailable无资源/保底变化；未接真实广告', code: 'src/core/recruitment-video.ts；src/render/product.ts'},
    ],
    consumptions: [{resource: '券', use: 'ticket来源的实际granted抽取消耗1；prepared/拒写/全拥有不扣'}, {resource: '印', use: '3印兑换一个已开放未拥有猫；同exchange_request_id只扣一次，保底不清零'}],
    excludedSources: ['分数、普通重复通关、精选专属奖励、分享、登录、签到、内购、装饰商城、赠猫/装饰均不产重复印', '迁移仅保留已知账本余额及补明确首通收据；未知旧币原样封存，不按1:1换印']};
}
