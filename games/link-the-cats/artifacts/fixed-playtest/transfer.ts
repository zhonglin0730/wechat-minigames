import {loadProgress,SAVE_KEY} from '../../src/platform/store.ts';

const status=document.querySelector<HTMLParagraphElement>('#status')!;
const move=document.querySelector<HTMLButtonElement>('#move')!;
const home=document.querySelector<HTMLAnchorElement>('#home')!;
const destination=new URL(document.body.dataset.destination!);
const incoming=location.hash.slice(1);
const maxTransferSize=96_000;

function encode(raw:string) {
  return btoa(Array.from(new TextEncoder().encode(raw),byte=>String.fromCharCode(byte)).join(''));
}
function decode(encoded:string) {
  if(!encoded||encoded.length>maxTransferSize)return null;
  return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded),char=>char.charCodeAt(0)));
}
function checked(raw:string|null) {
  return raw?loadProgress({read:()=>raw,write:()=>{}}):null;
}

try{
  if(location.origin===destination.origin){
    if(incoming)history.replaceState(null,'',location.pathname);
    const raw=decode(incoming);
    const result=checked(raw);
    const current=localStorage.getItem(SAVE_KEY);
    if(!raw||!result?.ok)status.textContent='没有可导入的进度。请在玩过旧版的浏览器中打开迁移入口。';
    else if(current===raw)status.textContent='这份进度已经在新地址上了。';
    else if(current)status.textContent='新地址已有进度，已保留。';
    else{
      status.textContent='找到旧试玩进度，已通关 '+result.progress.growth.cleared+' 关。';
      move.hidden=false;move.textContent='导入进度';
      move.onclick=()=>{
        try{
          if(localStorage.getItem(SAVE_KEY))status.textContent='新地址已有进度，已保留。';
          else{
            localStorage.setItem(SAVE_KEY,raw);
            location.replace(destination.href);
          }
          move.hidden=true;
        }catch{status.textContent='浏览器无法保存。请确认当前浏览器允许保存网站数据后再试。';}
      };
    }
  }else{
    const raw=localStorage.getItem(SAVE_KEY);
    const result=checked(raw);
    if(!raw||!result?.ok)status.textContent='当前浏览器里没有可迁移的旧进度。可直接打开固定试玩。';
    else{
      const encoded=encode(raw);
      if(encoded.length>maxTransferSize)status.textContent='旧进度太大，无法通过这个入口导入。';
      else{
        status.textContent='找到旧试玩进度，已通关 '+result.progress.growth.cleared+' 关。';
        move.hidden=false;move.textContent='带进度去新地址';
        move.onclick=()=>{
          const next=new URL('transfer',destination);
          next.hash=encoded;
          location.assign(next.href);
        };
      }
    }
  }
}catch{
  status.textContent='读取进度失败。请在玩过旧版的浏览器中重新打开迁移入口。';
}
home.href=destination.href;
