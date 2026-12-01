import React from 'react';
import {getAvatarById} from '../data/avatars';
export const AvatarIllustration:React.FC<{avatarId?:string|null;customDataUrl?:string|null;size?:number;className?:string}>=({avatarId,customDataUrl,size=64,className=''})=>{
 if(!avatarId&&!customDataUrl)return <div aria-label="Nenhum avatar selecionado" className={'rounded-xl border border-[#14251E]/20 bg-[#F5F5EB] '+className} style={{width:size,height:size}}/>;
 const avatar=getAvatarById(avatarId);
 const custom=customDataUrl&&/^data:image\/(jpeg|png|webp);base64,/.test(customDataUrl);
 return <img src={custom?customDataUrl:avatar.imageUrl} alt={custom?'Foto personalizada':avatar.name} width={size} height={size} className={'rounded-xl object-cover '+className} style={{width:size,height:size}}/>;
};
