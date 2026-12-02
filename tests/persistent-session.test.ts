import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldRefreshSession } from '../src/lib/api';

test('startup restores a session even with no token in memory',()=>{
  assert.equal(shouldRefreshSession('/api/auth/me',false),true);
});
test('guest game routes never require an account refresh',()=>{
  for(const route of ['/api/sessions/lookup/123456','/api/sessions/join','/api/sessions/abc/public-state?token=guest','/api/sessions/abc/answers']){
    assert.equal(shouldRefreshSession(route,false),false);
  }
  assert.equal(shouldRefreshSession('/api/sessions/abc/answers',true),false);
  assert.equal(shouldRefreshSession('/api/sessions/abc/public-state?token=guest',true),false);
});
test('authenticated APIs can refresh but authentication mutations cannot recurse',()=>{
  assert.equal(shouldRefreshSession('/api/activities',true),true);
  assert.equal(shouldRefreshSession('/api/sessions/abc/control',true),true);
  for(const route of ['login','register','logout','refresh','reset-password'])assert.equal(shouldRefreshSession('/api/auth/'+route,true),false);
});
