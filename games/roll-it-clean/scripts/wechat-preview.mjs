import { uploadWechatGame } from '../../../shared/wechat-upload.mjs';

async function main() {
  const [mode = 'preview', ...flags] = process.argv.slice(2);
  if (!['preview', 'upload'].includes(mode) || flags.some(flag => flag !== '--dry-run')) {
    throw new Error('用法：node scripts/wechat-preview.mjs [preview|upload] [--dry-run]');
  }
  const preview = mode === 'preview';
  const version = process.env.WECHAT_VERSION ?? '0.1.0';
  const desc = process.env.WECHAT_DESC ?? (preview ? '卷个干净试玩预览' : '卷个干净第一阶段原型');
  if (!preview && !flags.includes('--dry-run') &&
      (!/^wx[0-9a-f]{16}$/i.test(process.env.WECHAT_APPID || '') || !process.env.WECHAT_UPLOAD_KEY_PATH)) {
    throw new Error('请设置真实 WECHAT_APPID 和仓库外的 WECHAT_UPLOAD_KEY_PATH。');
  }
  const result = await uploadWechatGame({
    projectDir: 'dist-wechat', title: '卷个干净', appid: process.env.WECHAT_APPID,
    mode: !preview || process.env.WECHAT_UPLOAD_KEY_PATH ? 'ci' : 'cli',
    preview, version, desc, dryRun: flags.includes('--dry-run'),
  });
  console.log(JSON.stringify(result, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
