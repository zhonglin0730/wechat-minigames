// 两端共用现代无衬线字族与字重，系统按本机可用字体回退。
export const PAPER_FONT_FAMILY='"Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
// 游戏界面只使用一个中等字重；层级由字号、留白和颜色表达。
export const PAPER_FONT_WEIGHT=500;
export function paperFont(size:number,_weight=PAPER_FONT_WEIGHT){return `${PAPER_FONT_WEIGHT} ${size}px ${PAPER_FONT_FAMILY}`;}
