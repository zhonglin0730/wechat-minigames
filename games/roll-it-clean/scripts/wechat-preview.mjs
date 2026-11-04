import ci from 'miniprogram-ci';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
async function main(){
 const appid=process.env.WECHAT_APPID,privateKeyPath=process.env.WECHAT_UPLOAD_KEY_PATH;
 if(!appid||!privateKeyPath)throw Error('缺少配置：请设置 WECHAT_APPID 和 WECHAT_UPLOAD_KEY_PATH（上传私钥文件路径）。miniprogram-ci 已加载，未执行预览或上传。');
 if(!existsSync(privateKeyPath))throw Error('WECHAT_UPLOAD_KEY_PATH 指向的私钥文件不存在。');
 if(!existsSync('dist-wechat/game.js'))throw Error('请先运行 npm run build:wechat。');
 const mode=process.argv[2]??'preview';if(!['preview','upload'].includes(mode))throw Error('用法：node scripts/wechat-preview.mjs [preview|upload]');
 const project=new ci.Project({appid,type:'miniGame',projectPath:resolve('dist-wechat'),privateKeyPath:resolve(privateKeyPath),ignores:['node_modules/**/*']});
 const options={project,version:process.env.WECHAT_VERSION??'0.1.0',desc:'卷个干净第一阶段原型',setting:{es6:true,minify:true},onProgressUpdate:console.log};
 if(mode==='preview'){mkdirSync('artifacts',{recursive:true});await ci.preview({...options,qrcodeFormat:'image',qrcodeOutputDest:resolve('artifacts/wechat-preview.jpg')});console.log('预览二维码：artifacts/wechat-preview.jpg');}
 else{await ci.upload(options);console.log('上传成功；请在微信公众平台将该开发版本选为体验版。');}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
