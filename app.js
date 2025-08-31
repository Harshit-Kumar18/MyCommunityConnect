// Community Notice Board – static JS with localStorage + JSON seed support

const SKEY = 'community.board.v1';
const el = sel => document.querySelector(sel);
const els = sel => Array.from(document.querySelectorAll(sel));

// Load data: localStorage first, fallback to data/seed.json
async function loadData() {
  let saved = localStorage.getItem(SKEY);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  // fetch seed
  try {
    const res = await fetch('data/seed.json', {cache: 'no-store'});
    const json = await res.json();
    saveData(json);
    return json;
  } catch (e) {
    // minimal empty structure
    return { meta:{siteName:'Community Board', adminPin:'1234', lastUpdated:''}, announcements:[], events:[], market:[], contacts:[] };
  }
}
function saveData(d){ localStorage.setItem(SKEY, JSON.stringify(d)); }

function fmtDate(d){ return d ? new Date(d).toLocaleDateString() : ''; }
function byNewest(a,b){ return (b.date||b.postedOn||'').localeCompare(a.date||a.postedOn||''); }

function card(html){ const div = document.createElement('div'); div.className='card'; div.innerHTML = html; return div; }

function renderAnnouncements(data, q=''){
  const wrap = el('#tab-announcements'); wrap.innerHTML='';
  const items = data.announcements
    .slice()
    .sort((a,b)=> (b.pinned?1:0)-(a.pinned?1:0) || byNewest(a,b))
    .filter(it => (it.title+it.body).toLowerCase().includes(q));
  if (!items.length) wrap.append(card('<p class="muted">No announcements yet.</p>'));
  items.forEach(it => {
    const img = it.image ? `<img src="${it.image}" alt="">` : '';
    wrap.append(card(`
      ${it.pinned ? '<span class="badge">Pinned</span>' : ''}
      <h3>${it.title}</h3>
      <p>${it.body || ''}</p>
      ${img}
      <p class="muted">By ${it.author || 'Admin'} • ${fmtDate(it.date)}</p>
    `));
  });
}

function renderEvents(data, q=''){
  const wrap = el('#tab-events'); wrap.innerHTML='';
  const items = data.events.slice().sort(byNewest)
    .filter(it => (it.title+it.details+it.location).toLowerCase().includes(q));
  if (!items.length) wrap.append(card('<p class="muted">No events yet.</p>'));
  items.forEach(it => {
    const img = it.image ? `<img src="${it.image}" alt="">` : '';
    wrap.append(card(`
      <h3>${it.title}</h3>
      <p>${fmtDate(it.date)} ${it.time ? '• '+it.time : ''} ${it.location ? '• '+it.location : ''}</p>
      <p>${it.details || ''}</p>
      ${img}
      <p class="muted">${it.contact || ''}</p>
    `));
  });
}

function renderMarket(data, q=''){
  const wrap = el('#tab-market'); wrap.innerHTML='';
  const items = data.market.slice().sort(byNewest)
    .filter(it => (it.title+it.details+it.type).toLowerCase().includes(q));
  if (!items.length) wrap.append(card('<p class="muted">Nothing in the marketplace yet.</p>'));
  items.forEach(it => {
    const img = it.image ? `<img src="${it.image}" alt="">` : '';
    wrap.append(card(`
      <div class="row" style="justify-content:space-between">
        <h3>${it.title}</h3>
        <span class="badge">${(it.type||'').toUpperCase()}</span>
      </div>
      <p>${it.details || ''}</p>
      ${img}
      <p class="muted">${it.price ? it.price+' • ' : ''}${it.contact || ''} • Posted ${fmtDate(it.postedOn)}</p>
    `));
  });
}

function renderContacts(data, q=''){
  const wrap = el('#tab-contacts'); wrap.innerHTML='';
  const items = data.contacts.slice().filter(it => (it.name+it.phone+it.notes).toLowerCase().includes(q));
  if (!items.length) wrap.append(card('<p class="muted">No contacts saved yet.</p>'));
  items.forEach(it => {
    wrap.append(card(`
      <div class="row" style="justify-content:space-between">
        <h3>${it.name}</h3>
        <span class="badge">${it.phone}</span>
      </div>
      <p class="muted">${it.notes || ''}</p>
    `));
  });
}

// Tabs + search
function initPublic(data){
  el('#year').textContent = new Date().getFullYear();
  el('#siteName').textContent = data.meta?.siteName || 'Community Notice Board';
  el('#siteNameFoot').textContent = data.meta?.siteName || 'Community Notice Board';
  el('#lastUpdated').textContent = data.meta?.lastUpdated ? 'Updated '+new Date(data.meta.lastUpdated).toLocaleString() : '';
  const buttons = {
    announcements: el('#tabBtn-announcements'),
    events: el('#tabBtn-events'),
    market: el('#tabBtn-market'),
    contacts: el('#tabBtn-contacts'),
    about: el('#tabBtn-about')
  };
  Object.entries(buttons).forEach(([key, btn]) => {
    btn.addEventListener('click', () => {
      els('.tab-panel').forEach(p=>p.classList.remove('active'));
      el('#tab-'+key).classList.add('active');
      Object.values(buttons).forEach(b=>b.setAttribute('aria-selected','false'));
      btn.setAttribute('aria-selected','true');
    });
  });
  const search = el('#searchInput');
  const doRender = ()=>{
    const q = (search.value||'').toLowerCase().trim();
    renderAnnouncements(data,q); renderEvents(data,q); renderMarket(data,q); renderContacts(data,q);
  };
  search.addEventListener('input', doRender);
  doRender();
}

// Admin page
function initAdmin(data){
  const authPanel = document.querySelector('.auth');
  const adminPanels = el('#adminPanels');
  const loginBtn = el('#loginBtn');
  const pinInput = el('#pinInput');
  const authMsg = el('#authMsg');
  const adminSearch = el('#adminSearch');
  const adminList = el('#adminList');
  const form = el('#postForm');
  const resetBtn = el('#resetForm');
  const exportBtn = el('#exportBtn');
  const importFile = el('#importFile');
  const siteNameInput = el('#siteNameInput');
  const pinChange = el('#pinChange');
  const saveMeta = el('#saveMeta');

  siteNameInput.value = data.meta?.siteName || '';
  let authed = false;

  function requireAuth(){ if (!authed) { alert('Please login first'); throw new Error('noauth'); } }

  loginBtn.onclick = ()=>{
    if ((pinInput.value||'') === String(data.meta?.adminPin||'1234')) {
      authed = true;
      authMsg.textContent = 'Logged in.';
      authPanel.classList.add('hidden');
      adminPanels.classList.remove('hidden');
      renderAdminList();
    } else {
      authMsg.textContent = 'Incorrect PIN.';
    }
  };

  function allItems(){
    const tag = (section, item)=> ({section, ...item});
    return [
      ...data.announcements.map(x=>tag('announcements',x)),
      ...data.events.map(x=>tag('events',x)),
      ...data.market.map(x=>tag('market',x)),
      ...data.contacts.map(x=>tag('contacts',x)),
    ];
  }

  function renderAdminList(){
    const q = (adminSearch.value||'').toLowerCase().trim();
    const items = allItems().filter(it => (it.title||it.name||'').toLowerCase().includes(q) || (it.body||it.details||it.notes||'').toLowerCase().includes(q));
    adminList.innerHTML='';
    items.forEach(it => {
      const title = it.title || it.name;
      const id = it.id;
      const section = it.section;
      const row = document.createElement('div');
      row.className='item';
      row.innerHTML = `<div><div class="title">${title}</div><div class="muted">${section} • ${id}</div></div>
      <div class="row">
        <button class="btn outline" data-edit>Edit</button>
        <button class="btn" data-del>Delete</button>
      </div>`;
      row.querySelector('[data-edit]').onclick = ()=> loadIntoForm(section, id);
      row.querySelector('[data-del]').onclick = ()=> { requireAuth(); if(confirm('Delete this item?')){ deleteItem(section,id); renderAdminList(); }};
      adminList.append(row);
    });
  }
  adminSearch.addEventListener('input', renderAdminList);

  function loadIntoForm(section,id){
    requireAuth();
    const it = (data[section]||[]).find(x=>x.id===id);
    if (!it) return;
    form.section.value = section;
    form.marketType.value = it.type || '';
    form.title.value = it.title || it.name || '';
    form.body.value = it.body || it.details || it.notes || '';
    form.date.value = it.date || it.postedOn || '';
    form.time.value = it.time || '';
    form.location.value = it.location || '';
    form.price.value = it.price || '';
    form.contact.value = it.contact || '';
    form.image.value = it.image || '';
    form.pinned.checked = !!it.pinned;
    form.id.value = it.id;
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function upsert(section, obj){
    const list = data[section] || (data[section]=[]);
    const i = list.findIndex(x=>x.id===obj.id);
    if (i>=0) list[i] = obj; else list.unshift(obj);
  }

  function deleteItem(section,id){
    data[section] = (data[section]||[]).filter(x=>x.id!==id);
    data.meta.lastUpdated = new Date().toISOString();
    saveData(data);
  }

  form.onsubmit = (e)=>{
    e.preventDefault(); requireAuth();
    const f = new FormData(form);
    const section = f.get('section');
    const id = (f.get('id')||('id_'+Math.random().toString(36).slice(2,8)));
    const obj = { id };
    if (section==='announcements'){
      Object.assign(obj, {
        title: f.get('title'),
        body: f.get('body'),
        date: f.get('date'),
        author: 'Admin',
        image: f.get('image'),
        pinned: !!f.get('pinned')
      });
    } else if (section==='events'){
      Object.assign(obj, {
        title: f.get('title'),
        date: f.get('date'),
        time: f.get('time'),
        location: f.get('location'),
        details: f.get('body'),
        contact: f.get('contact'),
        image: f.get('image')
      });
    } else if (section==='market'){
      Object.assign(obj, {
        type: f.get('marketType')||'sell',
        title: f.get('title'),
        price: f.get('price'),
        details: f.get('body'),
        contact: f.get('contact'),
        image: f.get('image'),
        postedOn: f.get('date') || new Date().toISOString().slice(0,10)
      });
    } else if (section==='contacts'){
      Object.assign(obj, {
        name: f.get('title'),
        phone: f.get('contact'),
        notes: f.get('body')
      });
    }
    upsert(section, obj);
    data.meta.lastUpdated = new Date().toISOString();
    saveData(data);
    alert('Saved!');
    form.reset();
    renderAdminList();
  };

  resetBtn.onclick = ()=> form.reset();

  exportBtn.onclick = ()=>{
    requireAuth();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'community-data.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  };

  importFile.onchange = async (e)=>{
    requireAuth();
    const file = e.target.files[0]; if (!file) return;
    const text = await file.text();
    const json = JSON.parse(text);
    saveData(json);
    location.reload();
  };

  saveMeta.onclick = ()=>{
    requireAuth();
    data.meta.siteName = siteNameInput.value || 'Community Notice Board';
    if (pinChange.value) data.meta.adminPin = pinChange.value;
    data.meta.lastUpdated = new Date().toISOString();
    saveData(data);
    alert('Settings saved.');
  };
}

(async function(){
  const data = await loadData();
  if (location.pathname.endsWith('admin.html')) initAdmin(data);
  else initPublic(data);
})();