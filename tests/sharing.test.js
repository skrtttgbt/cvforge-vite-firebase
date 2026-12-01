import test from 'node:test';
import assert from 'node:assert/strict';
import { filteredDraft, sharedLinks, validateTokenState, tokenViewerRequirements, tokenViewerError } from '../src/utils/sharing.js';

test('token setup requires only the configured viewer fields', () => {
  for (const [setup, required] of [
    [{}, {personnelName:false, companyName:false}],
    [{personnelName:'Recruiter'}, {personnelName:true, companyName:false}],
    [{companyName:'Company'}, {personnelName:false, companyName:true}],
    [{personnelName:'Recruiter', companyName:'Company'}, {personnelName:true, companyName:true}],
    [{personnelName:'  ', companyName:''}, {personnelName:false, companyName:false}],
  ]) {
    const requirements = tokenViewerRequirements(setup);
    assert.deepEqual(requirements, required);
    assert.equal(Boolean(tokenViewerError(requirements)), required.personnelName || required.companyName);
    assert.equal(tokenViewerError(requirements, {personnelName:'Recruiter', companyName:'Company'}), '');
    if (required.personnelName) assert.match(tokenViewerError(requirements, {personnelName:'  ', companyName:'Company'}), /Personnel name is required/);
    if (required.companyName) assert.match(tokenViewerError(requirements, {personnelName:'Recruiter', companyName:'  '}), /Company name is required/);
  }
  assert.equal(tokenViewerError({personnelName:true,companyName:false}, {personnelName:'Recruiter'}), '');
  assert.equal(tokenViewerError({personnelName:false,companyName:true}, {companyName:'Company'}), '');
  assert.match(tokenViewerError({personnelName:true}, {personnelName:'x'.repeat(201)}), /200 characters/);
  assert.match(tokenViewerError({companyName:true}, {companyName:123}), /Company name is required/);
});
test('viewer details must match configured personnel and company names', () => {
  const token = {personnelName:'Jane Doe', companyName:'Example Company'};
  const required = tokenViewerRequirements(token);
  assert.equal(tokenViewerError(required, token, token), '');
  assert.equal(tokenViewerError(required, {personnelName:'  JANE   doe ', companyName:'example  COMPANY '}, token), '');
  assert.match(tokenViewerError(required, {...token, personnelName:'John Doe'}, token), /Personnel name does not match/);
  assert.match(tokenViewerError(required, {...token, companyName:'Another Company'}, token), /Company name does not match/);
  assert.match(tokenViewerError(required, {...token, personnelName:'Jane'}, token), /does not match/);
  assert.match(tokenViewerError(required, {...token, companyName:'Example'}, token), /does not match/);
  for (const field of ['personnelName', 'companyName']) {
    const single = {[field]:token[field]};
    assert.equal(tokenViewerError(tokenViewerRequirements(single), single, single), '');
    assert.match(tokenViewerError(tokenViewerRequirements(single), {[field]:'Wrong name'}, single), /does not match/);
  }
  assert.equal(tokenViewerError(tokenViewerRequirements({}), {}, {}), '');
});

test('shared snapshots omit provider data and require approval/contact opt-in',()=>{
  const draft={status:'approved',rawProviderResponse:'private',resume:{fullName:'Alice',professionalSummary:'SQL',contact:{email:'a@example.com',phone:'123',location:'Manila',privateNote:'secret'}}};
  const share=filteredDraft(draft);
  assert.equal(share.rawProviderResponse,undefined);
  assert.deepEqual(share.resume.contact,{email:'',phone:'',location:''});
  assert.equal(filteredDraft(draft,{showEmail:true}).resume.contact.email,'a@example.com');
  assert.equal(filteredDraft(draft,{includeSections:[]}).resume.professionalSummary,'');
  assert.throws(()=>filteredDraft({...draft,status:'draft'}));
});
test('links require opt-in and safe protocols',()=>{
  const sources=[{name:'Portfolio',url:'https://example.com',status:'Connected'},{name:'GitHub',url:'https://github.com/private',status:'Disconnected'},{url:'javascript:alert(1)',status:'Connected'}];
  assert.deepEqual(sharedLinks(sources),[]);
  assert.equal(sharedLinks(sources,{showLinks:true}).length,1);
  assert.deepEqual(sharedLinks(sources,{showLinks:true,includeSections:[]}),[]);
});
test('token client validation rejects expired/revoked/legacy/exhausted/predictable state',()=>{
  const id='12345678-1234-4123-8123-123456789abc';
  const t={schemaVersion:2,token:id,sharedResourceId:id,active:true,status:'Active',expiresAt:{toMillis:()=>200},viewCount:0,maxViews:1};
  assert.equal(validateTokenState(t,100),true);
  for(const patch of [{schemaVersion:1},{token:'guessable'},{active:false},{status:'Revoked'},{viewCount:1},{maxViews:-1}]) assert.equal(validateTokenState({...t,...patch},100),false);
  assert.equal(validateTokenState(t,200),false);
  assert.equal(validateTokenState({...t,startsAt:{toMillis:()=>150}},100),false);
  assert.equal(validateTokenState({...t,startsAt:{toMillis:()=>100}},100),true);
  assert.equal(validateTokenState({...t,startsAt:{}},100),false);
  assert.equal(validateTokenState({...t,maxViews:0,viewCount:999},100),true);
});
