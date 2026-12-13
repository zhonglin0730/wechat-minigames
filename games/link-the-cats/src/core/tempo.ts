// Shared by the thread, ink, and the pitched paper sounds.
export const comboTier=(n:number)=>n>=30?4:n>=20?3:n>=10?2:n>=5?1:0;
export const revealTier=(n:number)=>n>=8?3:n>=5?2:n>=3?1:0;
