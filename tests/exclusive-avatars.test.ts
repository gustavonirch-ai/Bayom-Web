import test from 'node:test';
import assert from 'node:assert/strict';
import { BAYOM_AVATARS, EXCLUSIVE_AVATARS, canChooseExclusiveAvatars, getAvatarById, DUCK_AVATAR_ID, DUCK_RANKING_VIDEO } from '../src/data/avatars';

test('exclusive avatars are separate from the public catalog and retain assigned names',()=>{
  assert.equal(BAYOM_AVATARS.length,50);
  assert.deepEqual(EXCLUSIVE_AVATARS.map(a=>a.name),['Minions','Aranha','palhaçinho','patinho amarelinho']);
  for(const a of EXCLUSIVE_AVATARS){assert.equal(BAYOM_AVATARS.some(p=>p.id===a.id),false);assert.equal(getAvatarById(a.id).name,a.name);}
  assert.equal(DUCK_AVATAR_ID,'exclusive-patinho');
  assert.equal(DUCK_RANKING_VIDEO,'/videos/patinho-amarelinho.mp4');
});
test('only the verified reserved account with server grant can choose exclusive avatars',()=>{
  assert.equal(canChooseExclusiveAvatars({email:'GUSTAVONIRCH@gmail.com',emailVerified:true,canUploadCustomAvatar:true}),true);
  for(const u of [null,{email:'other@example.com',emailVerified:true,canUploadCustomAvatar:true},{email:'gustavonirch@gmail.com',emailVerified:false,canUploadCustomAvatar:true},{email:'gustavonirch@gmail.com',emailVerified:true,canUploadCustomAvatar:false}])assert.equal(!!canChooseExclusiveAvatars(u),false);
});
