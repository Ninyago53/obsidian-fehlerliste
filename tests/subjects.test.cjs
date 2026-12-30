const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const MAIN=require('node:path').join(__dirname,'..','main.js');
function fx({entries=[],base='',failSave=false}={}){
  const saves=[],notices=[];class TFile{constructor(p,c,fm){this.path=p;this.extension=p.split('.').pop();this.content=c;this.fm=fm;this.stat={ctime:1}}}
  const files=new Map();const add=(p,c,fm)=>files.set(p,new TFile(p,c,fm));
  entries.forEach((f,i)=>add(`Fehlerliste-Notion/Einträge/${i}.md`,'x',{Fach:[f]}));
  add('Fehlerliste-Notion/Fehlerliste.base',base);
  const app={vault:{getAbstractFileByPath:p=>files.get(p),getMarkdownFiles:()=>[...files.values()].filter(f=>f.extension==='md'),
    cachedRead:async f=>f.content,read:async f=>f.content,modify:async(f,c)=>{f.content=c},process:async(f,fn)=>{f.content=fn(f.content)},
    create:async(p,c)=>{add(p,c,{});return files.get(p)},createFolder:async p=>files.set(p,{path:p,children:[]})},
    fileManager:{trashFile:async f=>files.delete(f.path),processFrontMatter:async(f,fn)=>{fn(f.fm)}},
    metadataCache:{getFileCache:f=>({frontmatter:f.fm}),getFrontmatterPropertyValuesForKey:k=>k==='Fach'?['Allgemein','Physik','Chemie']:['mid','leicht']},
    workspace:{getLeavesOfType:()=>[]}};
  class Plugin{constructor(a){this.app=a;this.cl=[]}register(f){this.cl.push(f)}async saveData(d){if(p.fail)throw Error('disk');saves.push(JSON.parse(JSON.stringify(d)))}}
  const ctx=vm.createContext({module:{exports:{}},require:()=>({Plugin,Modal:class{},TFile,Notice:class{constructor(m){notices.push(m)}},normalizePath:x=>x,parseYaml:JSON.parse,stringifyYaml:JSON.stringify}),setTimeout,clearTimeout,Date,console,document:{querySelectorAll:()=>[]},performance,window:{matchMedia:()=>({matches:true})}});
  vm.runInContext(fs.readFileSync(MAIN,'utf8'),ctx);const p=new ctx.module.exports(app);
  p.settings={subjectColors:{Junk:['a','b','c'],Physik:['a','b','c']},removedSubjects:['Junk'],deletedSubjects:[],addedSubjects:[],removedOptions:{klausur:[],status:[]}};p.hiddenSubjects=new Set();p.undoStack=[];
  return {p,files,saves,notices,app};}
const rule=n=>`!list(note.Fach).contains(${JSON.stringify(n)})`;
test('unused subject is purged incl. color, stays gone after restart',async()=>{const {p,saves}=fx();await p.deleteSubject('Junk');
  assert(!p.subjects(true).includes('Junk'));const s=saves.at(-1);assert(!('Junk' in s.subjectColors));assert(!s.removedSubjects.includes('Junk'));
  const q=fx().p;q.settings=s;assert(!q.subjects(true).includes('Junk'));});
test('built-in subject stays gone',async()=>{const {p}=fx();const n=p.subjects(true).find(x=>x!=='Junk'&&x!=='Physik');await p.deleteSubject(n);assert(!p.subjects(true).includes(n));});
test('used subject: entry and color untouched, gone from lists; re-adding restores',async()=>{const {p,files}=fx({entries:['Physik']});assert.equal(p.subjectEntryCount('Physik'),1);await p.deleteSubject('Physik');
  assert.equal(files.get('Fehlerliste-Notion/Einträge/0.md').fm.Fach[0],'Physik');assert(p.settings.subjectColors.Physik);assert(!p.subjects(true).includes('Physik'));assert(!p.usedSubjects().includes('Physik'));
  await p.addSubject('Physik');assert(p.usedSubjects().includes('Physik'));});
test('failed save rolls back',async()=>{const {p}=fx();p.fail=true;await assert.rejects(p.deleteSubject('Junk'));assert(p.settings.removedSubjects.includes('Junk'));assert(p.settings.subjectColors.Junk);assert(!p.settings.deletedSubjects.includes('Junk'));});
test('typing previews do not register subjects',()=>{const {p}=fx();p.subjectColor('Halb',false);assert(!('Halb' in p.settings.subjectColors));});
test('suggestions drop deleted/hidden/removed values and unload restores original',()=>{const {p,app}=fx();const o=app.metadataCache.getFrontmatterPropertyValuesForKey;p.settings.deletedSubjects=['Allgemein'];p.hiddenSubjects=new Set(['Chemie']);p.settings.removedOptions.status=['leicht'];p.settings.addedSubjects=['Neu'];p.filterPropertySuggestions();
  assert.equal(app.metadataCache.getFrontmatterPropertyValuesForKey('Fach').join(),'Physik,Neu');assert.equal(app.metadataCache.getFrontmatterPropertyValuesForKey('Status').join(),'mid');p.cl.forEach(f=>f());assert.equal(app.metadataCache.getFrontmatterPropertyValuesForKey,o);});
test('hidden subjects load; broken base file does not throw',async()=>{const {p,files}=fx({base:JSON.stringify({filters:{and:[rule('Chemie')]}})});await p.loadHiddenSubjects();assert(p.hiddenSubjects.has('Chemie'));files.get('Fehlerliste-Notion/Fehlerliste.base').content='{kaputt';await p.loadHiddenSubjects();assert(p.hiddenSubjects.has('Chemie'));});
test('deleting an unused hidden subject also removes its filter rule',async()=>{const {p,files}=fx({base:JSON.stringify({filters:{and:[rule('Junk'),'x']},views:[]})});await p.loadHiddenSubjects();await p.deleteSubject('Junk');assert.equal(files.get('Fehlerliste-Notion/Fehlerliste.base').content,'{"filters":{"and":["x"]},"views":[]}');});
test('undo: delete, create, option',async()=>{const {p,files,notices}=fx();
  files.set('Fehlerliste-Notion/Einträge',{});p.undoStack=[{type:'delete',path:'Fehlerliste-Notion/Einträge/w.md',content:'c'}];await p.undoLast();assert.equal(files.get('Fehlerliste-Notion/Einträge/w.md').content,'c');
  p.undoStack=[{type:'create',path:'Fehlerliste-Notion/Einträge/w.md'}];await p.undoLast();assert(!files.has('Fehlerliste-Notion/Einträge/w.md'));
  await p.setOptionRemoved('fach','Physik',true);p.undoStack=[{type:'option',key:'fach',value:'Physik'}];await p.undoLast();assert(!p.isSubjectRemoved('Physik'));assert(!notices.some(n=>/fehlgeschlagen/.test(n)),notices.join());});
const BASE='Fehlerliste-Notion/Fehlerliste.base';
test('undoing a quick filter keeps later changes to the table',async()=>{
  const {p,files,notices}=fx({base:JSON.stringify({views:[{name:'Liste',filters:{and:['eigener','note.Fach.containsAny("Chemie")']}}]})});
  await p.setQuickFilter('Fach','Physik',true);
  const changed=JSON.parse(files.get(BASE).content);
  assert.deepEqual(changed.views[0].filters.and,['eigener','note.Fach.containsAny("Chemie", "Physik")']);
  changed.views[0].sort=['neu'];files.get(BASE).content=JSON.stringify(changed);
  await p.undoLast();
  assert.deepEqual(JSON.parse(files.get(BASE).content),{views:[{name:'Liste',filters:{and:['eigener','note.Fach.containsAny("Chemie")']},sort:['neu']}]});
  assert(notices.includes('Filter zurückgesetzt.'));
});
test('undoing a quick filter never writes to another view',async()=>{
  const {p,files,notices}=fx({base:JSON.stringify({views:[{name:'Liste'}]})});
  await p.setQuickFilter('Klausur','JA',true);
  const renamed=files.get(BASE).content.replace('Liste','Umbenannt');files.get(BASE).content=renamed;
  await p.undoLast();assert.equal(files.get(BASE).content,renamed);assert(notices.some(n=>/fehlgeschlagen/.test(n)));
});
test('undoing an image change keeps later edits and refuses to overwrite newer text',async()=>{
  const {p,files,notices}=fx({entries:['Physik']});const f=files.get('Fehlerliste-Notion/Einträge/0.md');
  const old='Text\n![[b.png|320]]',next='Text\n![[b.png|500]]';f.fm.Fehlerbeschreibung=old;
  const resize=()=>p.changeImage(f,'Fehlerbeschreibung','![[b.png|320]]','![[b.png|500]]',0);
  await resize();assert.equal(f.fm.Fehlerbeschreibung,next);
  f.content='später ergänzt';f.fm.Fach=['Chemie'];await p.undoLast();
  assert.equal(f.fm.Fehlerbeschreibung,old);assert.equal(f.content,'später ergänzt');assert.equal(f.fm.Fach[0],'Chemie');
  await resize();f.fm.Fehlerbeschreibung=next+'\nneu';await p.undoLast();
  assert.equal(f.fm.Fehlerbeschreibung,next+'\nneu');assert(notices.some(n=>/inzwischen geändert/.test(n)));
});
test('a failed settings save does not report the created entry as failed',async()=>{
  const {p,files,notices}=fx();p.fail=true;
  const created=await p.createEntry({Fehlerbeschreibung:'x',Fach:['Physik'],Klausur:['NEIN'],'Wo Fehler':'',Status:['mid'],Datum:'2026-10-24'});
  assert.equal(created.path,'Fehlerliste-Notion/Einträge/2026-10-24 – Fehler.md');assert(files.has(created.path));
  assert.equal(p.undoStack.length,1);assert(notices.some(n=>/Eintrag ist gespeichert/.test(n)));
});
const entry=fach=>({Fehlerbeschreibung:'x',Fach:[fach],Klausur:['NEIN'],'Wo Fehler':'',Status:['mid'],Datum:'2026-10-24'});
test('a new entry adds its subject to an active subject filter; one undo reverts both',async()=>{
  const base=JSON.stringify({views:[{name:'Liste',filters:{and:['eigener','note.Fach.containsAny("Chemie")']}}]});
  const {p,files}=fx({base});const filters=()=>JSON.parse(files.get(BASE).content).views[0].filters.and;
  const created=await p.createEntry(entry('Physik'));
  assert.deepEqual(filters(),['eigener','note.Fach.containsAny("Chemie", "Physik")']);
  assert.equal(p.undoStack.length,1);await p.undoLast();
  assert(!files.has(created.path));assert.equal(files.get(BASE).content,base);assert.equal(p.undoStack.length,0);
});
test('a new entry leaves the table alone without a subject filter or when already ticked',async()=>{
  for(const filters of [undefined,{and:['note.Klausur.containsAny("NEIN")']},{and:['note.Fach.containsAny("Physik")']}]){
    const base=JSON.stringify({views:[{name:'Liste',filters}]});const {p,files}=fx({base});
    await p.createEntry(entry('Physik'));assert.equal(files.get(BASE).content,base);
    await p.undoLast();assert.equal(files.get(BASE).content,base);
  }
});
// Five rows of 100 px, scrolled so that c and d are on screen.
function scrolled(next,{animate=true,heights={},pressed}={}){
  const {p}=fx();const files=Object.fromEntries([...'abcdeN'].map(name=>[name,{path:name}]));
  const els=Object.fromEntries([...'abcdeN'].map(name=>[name,{}]));if(pressed){p.pressedRow=els[pressed];p.pressedUntil=Infinity}
  const place=names=>{let top=0;const rows=[...names].map(name=>{const height=heights[name]||100,item={top,height,row:{entry:{file:files[name]},el:els[name]}};top+=height;return item});rows.offset=0;return [rows]};
  const table={scrollEl:{scrollTop:200,clientHeight:200}},state={};
  const large=heights;heights={};state.rowGeometry=place('abcde');const before=p.visibleRows(table,state);
  heights=large;state.rowGeometry=place(next);p.settleRows(table,state,before,200,animate);return table.scrollEl.scrollTop;
}
test('the list keeps showing the same entries when others change',()=>{
  assert.equal(scrolled('abcde'),200);
  assert.equal(scrolled('Nabcde'),300,'new entry above');
  assert.equal(scrolled('bcde'),100,'entry above removed');
  assert.equal(scrolled('abcNde'),200,'new entry between the visible ones');
  assert.equal(scrolled('abcde',{animate:false,heights:{a:150}}),250,'picture above finished loading');
  assert.equal(scrolled('abcde',{animate:false,heights:{c:180}}),200,'visible entry grows while typing');
  assert.equal(scrolled('abcde',{animate:false,heights:{c:180},pressed:'d'}),280,'clicked entry stays under the pointer');
});
test('narrow windows lower the widest columns together and keep saved widths',()=>{
  const {p}=fx();const names=['note.Fehlerbeschreibung','note.Fach','note.Klausur','note.Datum'];
  const saved=[500,170,100,120];const columnInfo=Object.fromEntries(names.map((name,i)=>[name,{customWidth:saved[i],getWidth(){return this.customWidth}}]));
  const state={intended:new Map(),applied:new Map()};
  p.clampColumns({data:{properties:names},columnInfo,scrollEl:{clientWidth:451},minColWidth:40,maxColWidth:300},state);
  const shown=names.map(name=>columnInfo[name].customWidth);
  assert.equal(shown[0],150);assert(shown.slice(1).every(width=>width>=98&&width<=101),shown.join());
  assert(shown.reduce((a,b)=>a+b)<=450);assert.deepEqual([...state.intended.values()],saved);
});
