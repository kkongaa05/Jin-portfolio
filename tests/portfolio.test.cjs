const {test}=require('node:test');
const assert=require('node:assert/strict');
const {publicDocument,validate,pathOK,imageUrl}=require('../lib/portfolio.cjs');
const value={profile:{avatar:'avatar',projects:[{id:'a',title:'A',cover:'a',gallery:[{key:'gallery'}]},{id:'b',title:'B',published:false,cover:'b',gallery:[]}]},images:{avatar:'images/avatar.png',a:'images/a.png',b:'images/b.png',gallery:'images/gallery.png',unused:'images/unused.png'}};
test('published snapshot excludes hidden projects and media without mutating admin data',()=>{const p=publicDocument(value);assert.deepEqual(p.profile.projects.map(x=>x.id),['a']);assert.deepEqual(Object.keys(p.images),['avatar','a','gallery']);assert.equal(value.profile.projects.length,2)});
test('empty public project list supported',()=>{const d=structuredClone(value);d.profile.projects.forEach(p=>p.published=false);assert.deepEqual(publicDocument(d).profile.projects,[]);assert.deepEqual(Object.keys(publicDocument(d).images),['avatar'])});
test('invalid media paths and duplicate project identifiers rejected',()=>{const d=structuredClone(value);d.images.a='javascript:alert(1)';assert.throws(()=>validate(d));assert.equal(pathOK('../x.png'),false);d.images.a='images/a.png';d.profile.projects[1].id='a';assert.throws(()=>validate(d))});
test('uploaded media resolves to authorization-checked proxy',()=>{const path='12345678-1234-1234-1234-123456789abc.webp';assert.ok(pathOK(path));assert.equal(imageUrl('storage:'+path),'/api/media?path='+path)});
