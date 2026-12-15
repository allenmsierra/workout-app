/* Standalone mode: replaces Claude's built-in storage with this browser's own database (IndexedDB). */
(function(){
  const mem = new Map(), subs = new Set();
  let idb = null, ready;
  const DB="workout-standalone", ST="kv";
  function open(){ return new Promise((res)=>{ try{
    const r=indexedDB.open(DB,1);
    r.onupgradeneeded=()=>r.result.createObjectStore(ST);
    r.onsuccess=()=>res(r.result); r.onerror=()=>res(null);
  }catch(e){res(null);} }); }
  async function load(){
    idb = await open();
    if (idb){
      await new Promise(res=>{ const tx=idb.transaction(ST,"readonly"), c=tx.objectStore(ST).openCursor();
        c.onsuccess=()=>{ const cur=c.result; if(cur){ mem.set(cur.key,cur.value); cur.continue(); } else res(); };
        c.onerror=()=>res(); });
    } else {
      try { const o=JSON.parse(localStorage.getItem("wk-standalone-db")||"{}"); for (const k in o) mem.set(k,o[k]); } catch(e){}
    }
    try { navigator.storage?.persist?.(); } catch(e){}
  }
  function persist(key, val, del){
    if (idb){ try{ const tx=idb.transaction(ST,"readwrite"); del?tx.objectStore(ST).delete(key):tx.objectStore(ST).put(val,key); }catch(e){} }
    else { try{ localStorage.setItem("wk-standalone-db", JSON.stringify(Object.fromEntries(mem))); }catch(e){} }
  }
  const notify = () => subs.forEach(f=>{ try{ f(); }catch(e){} });
  const clone = x => JSON.parse(JSON.stringify(x));
  function docRef(path){
    return {
      id: path.split("/").pop(),
      async set(d){ mem.set(path, clone(d)); persist(path, mem.get(path)); notify(); },
      async delete(){ mem.delete(path); persist(path,null,true); notify(); },
      async get(){ const has=mem.has(path); return {id:path.split("/").pop(), exists:has, data:()=>has?clone(mem.get(path)):undefined}; },
      onSnapshot(cb){ const run=()=>{ const has=mem.has(path); cb({id:path.split("/").pop(), exists:has, data:()=>has?clone(mem.get(path)):undefined}); }; subs.add(run); setTimeout(run,0); return ()=>subs.delete(run); }
    };
  }
  function collRef(name){
    const pre = name.replace(/\/$/,"")+"/";
    const snap = () => { const docs=[]; for (const [k,v] of mem) if (k.startsWith(pre) && !k.slice(pre.length).includes("/")) docs.push({id:k.slice(pre.length), exists:true, data:()=>clone(v)}); return {docs, size:docs.length, empty:!docs.length, forEach:f=>docs.forEach(f)}; };
    return {
      doc:id=>docRef(pre+id),
      async get(){ return snap(); },
      onSnapshot(cb){ const run=()=>cb(snap()); subs.add(run); setTimeout(run,0); return ()=>subs.delete(run); }
    };
  }
  const dbApi = { collection:collRef, doc:docRef };
  const userApi = { id:async()=>"local-user", can:async()=>true };
  const downloadsApi = { async save({filename,data}){
    const blob = new Blob([data]), a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=filename; document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }};
  ready = load();
  window.claude = {
    standalone:true,
    async use(name){ await ready;
      if (name==="db") return dbApi;
      if (name==="user") return userApi;
      if (name==="downloads") return downloadsApi;
      return null; // "sample" (Ask Claude) is not available outside Claude
    }
  };
})();
