// Public lesson discovery. The homepage remains usable from its embedded catalogue.
const AulaDiscovery = (() => {
  const owner = 'jinnamcyber', origin = 'https://jinnamcyber.github.io';
  const key = 'aula.public-catalogue.v3', interval = 10 * 60 * 1000;
  const skipped = /^(?:[._].*|src|source|templates?|assets?|scripts?|tests?|qa|backups?|versions?|drafts?|node_modules|vendor|fixtures|admin|turma|professor|solucoes)$/i;
  const legacy = new Set(AULA_EXISTING_INTERNAL);
  const seedUrls = new Set(AULA_SEED.filter(x=>!x.local).map(x=>x.url));
  const sources = new Map(AULA_SEED.filter(x=>!x.local).map(x=>[new URL(x.url).pathname.split('/')[1],x.group]));
  function store(value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  function read(){try{const value=JSON.parse(localStorage.getItem(key));if(value&&value.repos&&Array.isArray(value.direct))return value}catch{}return {repos:{},direct:[],checked:0}}
  function eligible(path, repo){
    if(!path||!(/\.html?$/i.test(path))||legacy.has(repo+'/'+path))return false;
    // The two workshop entry points lead to the complete lesson catalogue.
    if(repo === 'ai-comm-workshop-secondary' || (repo === 'aula' && path.startsWith('ai-workshop-secondary/')))return false;
    const parts=path.normalize('NFD').replace(/[\u0300-\u036f]/g,'').split('/');
    return !parts.some(part=>skipped.test(part)||/(?:^|[-_. ])(?:test|spec|backup|draft|template|solucoes|solucao|professor|answers?|teacher|admin)(?:$|[-_. ])/i.test(part)||/答案|教師版|草稿|備份/.test(part));
  }
  function groupFor(path,fallback){
    const rules=[[/sg3/i,'SG3 葡語'],[/sg1|(?:^|[^a-z])m1\b/i,'SG1 / M1 葡語'],[/sc1/i,'SC1 葡語'],[/sc2/i,'SC2R 寫作'],[/p4|timss|小四/i,'小學與遊戲']];
    return rules.find(([re])=>re.test(path))?.[1]||fallback||'其他課堂';
  }
  function urlFor(repo,path){
    const safe=path.split('/').map(encodeURIComponent).join('/');
    return origin+'/'+repo+'/'+safe.replace(/(^|\/)index\.html$/,'$1');
  }
  async function request(url,options={}){
    const r=await fetch(url,{...options,signal:AbortSignal.timeout(14000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    return r;
  }
  async function siteTitle(url){
    const r=await request(url);if(!/html/i.test(r.headers.get('content-type')||''))return null;
    const rd=r.body.getReader(), decoder=new TextDecoder();let head='';
    try{while(head.length<65536&&!/<\/title\s*>|<\/head\s*>/i.test(head)){
      const {done,value}=await rd.read();if(done)break;head+=decoder.decode(value,{stream:true});
    }}finally{rd.cancel().catch(()=>{})}
    const m=head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);if(!m)return null;
    const el=document.createElement('textarea');el.innerHTML=m[1].replace(/</g,'&lt;');
    return el.value.replace(/\s+/g,' ').trim().slice(0,180)||null;
  }
  async function pool(input,limit,fn){
    const result=new Array(input.length);let cursor=0;
    async function worker(){while(cursor<input.length){const i=cursor++;result[i]=await fn(input[i])}}
    await Promise.all(Array.from({length:Math.min(limit,input.length)},worker));return result;
  }
  function rows(cache){return [...cache.direct,...Object.values(cache.repos).flatMap(r=>r.items||[])].filter(x=>typeof x?.url==='string'&&x.url.startsWith(origin+'/')&&!seedUrls.has(x.url))}
  async function entries(repo,files,previous,group){
    const unique=new Map(),old=new Map(previous.map(x=>[x.url,x]));let retry=false;
    for(const file of files){
      if(!eligible(file.path,repo))continue;
      const url=urlFor(repo,file.path);
      if(seedUrls.has(url)||(repo==='aula'&&url===origin+'/aula/'))continue;
      unique.set(url,file);
    }
    const items=await pool([...unique],3,async ([url,file])=>{
      const saved=old.get(url);if(saved&&file.sha&&saved.sha===file.sha)return saved;
      try{
        const title=await siteTitle(url);if(!title)return null;
        return {url,title,desc:file.path.replace(/\/?index\.html$/i,'').replace(/\.html?$/i,'').replace(/[-_]/g,' ')||repo,group:groupFor(repo+'/'+file.path,group),sha:file.sha};
      }catch{retry=true;return saved||null}
    });
    return {items:items.filter(Boolean),retry};
  }
  async function listRepos(){
    const list=[];
    for(let page=1;;page++){
      const data=await (await request('https://api.github.com/users/'+owner+'/repos?per_page=100&page='+page)).json();
      list.push(...data);if(data.length<100)return list;
    }
  }
  async function sync(force=false){
    const cache=read();if(!force&&Date.now()-cache.checked<interval)return {items:rows(cache),partial:!!cache.partial};
    let partial=false;
    const direct=async()=>{
      try{
        const data=await (await request(origin+'/aula/aula-pages.json',{cache:'no-cache'})).json();
        const files=data.files.filter(x=>typeof x==='string').map(path=>({path:path.replace(/^\//,'')}));
        const update=await entries('aula',files,cache.direct);cache.direct=update.items;partial||=update.retry;
      }catch{partial=true}
    };
    const external=async()=>{
      try{
        const repos=(await listRepos()).filter(r=>!r.private&&r.has_pages&&r.name!=='aula'&&(sources.has(r.name)||r.topics?.includes('aula-material')));
        const current=new Set(repos.map(r=>r.name));for(const n of Object.keys(cache.repos))if(!current.has(n))delete cache.repos[n];
        await pool(repos,3,async r=>{
          const old=cache.repos[r.name];if(!force&&old?.stamp===r.pushed_at&&!old.retry)return;
          try{
            const api='https://api.github.com/repos/'+owner+'/'+r.name+'/git/trees/'+encodeURIComponent(r.default_branch)+'?recursive=1';
            const tree=await (await request(api)).json();if(tree.truncated)throw Error('Incomplete tree');
            const files=tree.tree.filter(x=>x.type==='blob'&&/\.html?$/i.test(x.path));
            // Also handle the common Pages source in /docs by testing the published path.
            const inDocs=files.some(f=>f.path==='docs/index.html')&&!files.some(f=>f.path==='index.html');
            const candidates=inDocs?files.filter(f=>f.path.startsWith('docs/')).map(f=>({...f,path:f.path.slice(5)})):files;
            const update=await entries(r.name,candidates,old?.items||[],sources.get(r.name));
            cache.repos[r.name]={stamp:r.pushed_at,...update};partial||=update.retry;
          }catch{partial=true}
        });
      }catch{partial=true}
    };
    await Promise.all([direct(),external()]);cache.checked=Date.now();cache.partial=partial;store(cache);
    return {items:rows(cache),partial};
  }
  return {cached:()=>rows(read()),sync};
})();
