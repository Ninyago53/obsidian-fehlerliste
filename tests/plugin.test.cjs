const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');

function fixture() {
  const files = new Map(); const writes = []; const saves = [];
  const app = {
    vault: {
      getAbstractFileByPath: p => files.get(p),
      getMarkdownFiles: () => [...files.values()].filter(f => f.extension === 'md'),
      async createFolder(p) { assert(!files.has(p)); files.set(p, {path:p, children:[]}); },
      async create(p, content) { assert(!files.has(p)); const file={path:p, extension:path.extname(p).slice(1),content}; files.set(p,file);writes.push(p);return file; }
    },
    fileManager: {async processFrontMatter(file, callback) { callback(file.frontmatter); }},
    metadataCache: {getFileCache:file=>({frontmatter:file.frontmatter})},
    workspace: {getLeaf:()=>({openFile:async()=>{}}),getLeavesOfType:()=>[]}
  };
  class Plugin {constructor(app){this.app=app;}async saveData(data){saves.push(JSON.parse(JSON.stringify(data)));}}
  const context=vm.createContext({
    module:{exports:{}},require(name){assert.equal(name,'obsidian');return {Plugin,Modal:class {},Menu:class {},TFile:class {},Notice:class {},normalizePath:p=>p};},
    setTimeout,clearTimeout,Date,console
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT,'main.js'),'utf8'),context);
  const plugin = new context.module.exports(app);
  plugin.settings={subjectColors:{},removedSubjects:[],removedOptions:{klausur:[],status:[]}};
  return {files,writes,saves,app,plugin,context};
}

test('first-run setup creates an empty working database and matches starter sources',async()=>{
  const {plugin,files,context}=fixture();
  const created=await plugin.setupVault({open:false});
  assert.equal(created.length,3);
  assert(files.has('Fehlerliste-Notion/Einträge'));
  assert(![...files.keys()].some(p=>p.startsWith('Fehlerliste-Notion/Einträge/')));
  const embedded=vm.runInContext('SETUP_FILES',context);
  for(const [name,content] of Object.entries(embedded)) {
    assert.equal(content,fs.readFileSync(path.join(ROOT,'starter',name),'utf8'));
    assert.equal(files.get(name).content,content);
  }
});

test('setup is idempotent and preserves an existing database verbatim',async()=>{
  const {plugin,files,writes}=fixture();
  files.set('Fehlerliste-Notion',{path:'Fehlerliste-Notion',children:[]});
  files.set('Fehlerliste-Notion/Fehlerliste.base',{content:'my own filters and columns',extension:'base'});
  await plugin.setupVault({open:false});
  const count=writes.length;
  assert.equal(files.get('Fehlerliste-Notion/Fehlerliste.base').content,'my own filters and columns');
  assert.equal((await plugin.setupVault({open:false})).length,0);
  assert.equal(writes.length,count);
});

test('setup reports a file/folder name conflict without overwriting it',async()=>{
  const {plugin,files,writes}=fixture();
  files.set('Fehlerliste-Notion',{content:'keep me',extension:'md'});
  await assert.rejects(plugin.setupVault({open:false}),/bereits als Datei/);
  assert.equal(writes.length,0);assert.equal(files.get('Fehlerliste-Notion').content,'keep me');
});

test('new entries get the chosen day; existing dates and other folders are preserved',async()=>{
  const {plugin,files}=fixture();
  const f={path:'Fehlerliste-Notion/Einträge/new.md'.normalize('NFD'),extension:'md',frontmatter:{}};
  files.set(f.path,f);await plugin.fillNewEntryDate(f,'2026-10-24');
  assert.equal(f.frontmatter.Datum,'2026-10-24');
  await plugin.fillNewEntryDate(f,'2026-11-01');assert.equal(f.frontmatter.Datum,'2026-10-24');
  const outside={path:'Elsewhere/new.md',extension:'md',frontmatter:{}};files.set(outside.path,outside);
  await plugin.fillNewEntryDate(outside,'2026-10-24');assert.equal(outside.frontmatter.Datum,undefined);
});

test('subject removal persists, keeps colors and can be restored',async()=>{
  const {plugin,saves}=fixture();
  const color=JSON.stringify(plugin.subjectColor('Astronomie'));
  await plugin.setSubjectRemoved('Astronomie',true);
  assert(!plugin.subjects().includes('Astronomie'));assert(plugin.subjects(true).includes('Astronomie'));
  assert.equal(JSON.stringify(plugin.subjectColor('Astronomie')),color);
  const restored=fixture().plugin;restored.settings=saves.at(-1);
  assert(!restored.subjects().includes('Astronomie'));
  await restored.setSubjectRemoved('Astronomie',false);assert(restored.subjects().includes('Astronomie'));
  clearTimeout(plugin.colorSaveTimer);clearTimeout(restored.colorSaveTimer);
});

test('math parser supports mixed text, multiple formulas and unclosed delimiters',()=>{
  const {context}=fixture();
  const parts=vm.runInContext('mathParts("Text $$x^2$$ und $$y$$.")',context);
  assert.equal(parts.filter(p=>'math'in p).length,2);assert.equal(parts[1].math,'x^2');
  assert.equal(vm.runInContext('mathParts("Unvollständig $$x").some(p=>\'math\'in p)',context),false);
});

test('asterisks between operands stay visible while bold text is still recognised',()=>{
  const {context}=fixture();
  const show=text=>{context.input=text;return vm.runInContext("formattedParts(input).map(p=>'bold'in p?'<'+p.bold+'>':p.text).join('')",context);};
  for(const text of ['2*3*4 = 24','x*y und z*w','x**2 + y**2','(a+b)*c*(d)','ä*ö*ü']) assert.equal(show(text),text);
  assert.equal(show('*fett* und **auch**, (*so*)'),'<fett> und <auch>, (<so>)');
  assert.equal(show('Fehler*liste* und 2*3*4 *fett*'),'Fehler<liste> und 2*3*4 <fett>');
});

test('a click in the preview finds the same place in the original text',()=>{
  const {context}=fixture();
  const text=value=>({nodeType:3,nodeName:'#text',nodeValue:value,childNodes:[]});
  const el=(name,cls,...childNodes)=>({nodeType:1,nodeName:name,childNodes,get lastChild(){return childNodes.at(-1)},classList:{contains:c=>c===cls},contains(n){return this===n||childNodes.some(c=>c===n||(c.contains&&c.contains(n)))}});
  const source='Es gilt $$x^2$$ also\n--dann *fett* => Ende\n![[b.png|320]]\nSchluss also';
  const [start,also,then,bold,end,last]=['Es gilt ',' also','dann ','fett',' ⇒ Ende','Schluss also'].map(text);
  const formula=el('MJX-CONTAINER',''),image=el('DIV','fln-image',el('IMG',''));
  const preview=el('DIV','',el('DIV','',start,formula,also),el('DIV','',el('SPAN','fln-line-marker',text('•')),then,el('STRONG','',bold),end),image,el('DIV','',last));
  const at=(node,offset)=>{Object.assign(context,{preview,source,node,offset});return source.slice(0,vm.runInContext('sourceOffset(preview,source,node,offset)',context));};
  assert.equal(at(start,3),'Es ');
  assert.equal(at(formula,0),'Es gilt $$x^2$$');
  assert.equal(at(also,1),'Es gilt $$x^2$$ ');
  assert(at(then,2).endsWith('\n--da'));assert(at(bold,1).endsWith('*f'));assert(at(end,3).endsWith('* => '));
  assert(at(image,0).endsWith('|320]]'));assert(at(last,8).endsWith('\nSchluss '));
});

test('the plus key adds an entry, with Shift it enlarges the text',()=>{
  const {context}=fixture();
  const press=(key,code,shiftKey=false)=>{context.event={key,code,shiftKey};return vm.runInContext('[isNewEntryKey(event),zoomStep(event)].join()',context);};
  assert.equal(press('+','BracketRight'),'true,10');
  assert.equal(press('+','NumpadAdd'),'true,10');
  assert.equal(press('=','Equal'),'true,10');
  assert.equal(press('*','BracketRight',true),'false,10');
  assert.equal(press('+','BracketRight',true),'false,10');
  assert.equal(press('+','Equal',true),'false,10');
  assert.equal(press('-','Slash'),'false,-10');
  assert.equal(press('*','NumpadMultiply'),'false,0');
  assert.equal(press('n','KeyN'),'false,0');
});

test('public desktop manifest, version files and plugin syntax are consistent',()=>{
  const manifest=require('../manifest.json'), pkg=require('../package.json'),versions=require('../versions.json');
  assert.equal(manifest.version,pkg.version);assert.equal(versions[manifest.version],manifest.minAppVersion);
  assert.equal(manifest.isDesktopOnly,true);
  execFileSync(process.execPath,['--check',path.join(ROOT,'main.js')]);
});

test('public source contains no private vault paths, personal settings or embedded entry text',()=>{
  const plugin=fs.readFileSync(path.join(ROOT,'main.js'),'utf8');
  assert(!plugin.includes('/Users/'));assert(!plugin.includes('OneDrive'));assert(!plugin.includes('CloudStorage'));
  assert(!plugin.includes('Partial Fraction Decomposition'));assert(!plugin.includes('Substitution falsch'));
  assert(!fs.existsSync(path.join(ROOT,'data.json')));
  assert(!fs.existsSync(path.join(ROOT,'.obsidian')));
});
