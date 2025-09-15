const API = 'http://localhost:3000';

// session storage
function setCurrentUser(user){ sessionStorage.setItem('currentUser', JSON.stringify(user)); }
function getCurrentUser(){ try{ return JSON.parse(sessionStorage.getItem('currentUser')); }catch{ return null; } }
function clearCurrentUser(){ sessionStorage.removeItem('currentUser'); }

// g.admin
function guardAdmin(){
  const u = getCurrentUser();
  if(!u || u.role !== 'admin' || !u.isActive){ 
    window.location.href = 'login.html'; 
  }
}

//  actv3
async function logActivity(userId, type, details){
  const body = { userId, type, details, timestamp: Date.now() };  ///timestamp: new Date().toISOString()
  await fetch(`${API}/activities`, {
    method:'POST',
    body: JSON.stringify(body)
  });
}

// login p.
async function login(email, password){
  const r = await fetch(`${API}/users?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`);
  const users = await r.json();
  if(!users.length) throw new Error('Incorrect email or password');
  const user = users[0];
  if(!user.isActive) throw new Error('The account has been stopped by the admin.');
  setCurrentUser(user);
  await logActivity(user.id,'login','please');
  return user;
}

//register p.
async function register({name,email,password}){
  const body = { name, email, password, role:'user', isActive:true };
  const r = await fetch(`${API}/users`,{
    method:'POST', 
    body: JSON.stringify(body)
  });
  if(!r.ok) throw new Error('The account could not be created');
  const user = await r.json();
  await logActivity(user.id,'register','please');
  return user;
}

//  Campaigns sorttt//serchh
async function fetchCampaignsList({q='', category='', sort='deadline_asc'}={}) {
  const r = await fetch(`${API}/campaigns?isApproved=true`);
  let data = await r.json();

  if(q){
    const firstLetter = q.trim().charAt(0).toLowerCase();
    data = data.filter(c => c.title && c.title.charAt(0).toLowerCase() === firstLetter);
  }
  if(category){
    data = data.filter(c => c.category === category);
  }
  if(sort){
    const [field,order] = sort.split('_');
    data.sort((a,b)=>{
      if(a[field] < b[field]) return order==='desc'? 1 : -1;
      if(a[field] > b[field]) return order==='desc'? -1 : 1;
      return 0;
    });
  }
  return data;
}
/////////my campain cardo desginooo
function renderCampaignCard(c){
  const img = c.image && c.image.length ? c.image : 'https://via.placeholder.com/600x400?text=Campaign';
  return `
    <div class="card">
      <img class="thumb" src="${img}" alt="${c.title}">
      <h3>${c.title}</h3>
      <div class="small">Goal: $${c.goal} • Deadline: ${c.deadline} • <span class="badge">${c.category||'general'}</span></div>
      <div class="actions" style="margin-top:8px">
        <a class="ghost" href="payment.html?campaignId=${c.id}">Open Payment</a>
      </div>
    </div>
  `;
}

//  Admin fetch
async function adminFetchUsers(){ const r = await fetch(`${API}/users`); return r.json(); }
async function adminFetchCampaigns(){ const r = await fetch(`${API}/campaigns`); return r.json(); }
// async function adminFetchPledges(){ const r = await fetch(`${API}/pledges`); return r.json(); }


async function setUserActive(id, isActive){
  await fetch(`${API}/users/${id}`, {
    method:'PATCH', 
    body: JSON.stringify({isActive})
  });
  await logActivity(getCurrentUser().id,'ban',`Change user status ${id} to ${isActive?'active':'banned'}`);
}
async function setUserRole(id, role){
  await fetch(`${API}/users/${id}`, {
    method:'PATCH', 
    body: JSON.stringify({role})
  });
  await logActivity(getCurrentUser().id,'role',`Change user Role ${id} to ${role}`);
}
async function approveCampaign(id, isApproved){
  await fetch(`${API}/campaigns/${id}`, {
    method:'PATCH', 
    body: JSON.stringify({isApproved})
  });
  await logActivity(getCurrentUser().id,'approve',`Change campain status ${id} to ${isApproved?'Approved':'rejected'}`);
}
async function deleteCampaign(id){
  await fetch(`${API}/campaigns/${id}`, {method:'DELETE'});
  await logActivity(getCurrentUser().id,'delete',`delete campain  ${id}`);
}

//  index P. initializers 
async function initIndex(){
  const q = document.getElementById('searchInput');
  const marwa = document.getElementById('categoryFilter');
  const sort = document.getElementById('sortSelect');
  const wrap = document.getElementById('campaignsContainer');

  async function refresh(){
    const data = await fetchCampaignsList({ q: q.value, category: marwa.value, sort: sort.value });
    wrap.innerHTML = `<div class="grid">${data.map(renderCampaignCard).join('')}</div>`;
  }

  if(q) q.addEventListener('input', refresh);
  if(marwa) marwa.addEventListener('change', refresh);
  if(sort) sort.addEventListener('change', refresh);

  await refresh();
}
////////login p. initalz...
async function initLogin(){
  const f = document.getElementById('loginForm');
  f.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const email = f.email.value.trim();
    const password = f.password.value.trim();
    try{
      const user = await login(email,password);
      alert(`Welcomeeeeeeeeee ${user.name}`);
      window.location.href = user.role==='admin' ? 'admin.html' : 'index.html';
    }catch(err){ alert(err.message); }
  });
}
///////////registerr p. inita.....
async function initRegister(){
  const f = document.getElementById('registerForm');
  f.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const name = f.name.value.trim();
    const email = f.email.value.trim();
    const password = f.password.value.trim();
    if(!name || !email || !password) return alert('Please fill in all fields.');
    try{
      const u = await register({name,email,password});
      alert('DONEE ,Now Login ');
      window.location.href = 'login.html';
    }catch(err){ alert(err.message); }
  });
}
///////////////////admin p. init.... a7m kslt akmelha
async function initAdmin(){
  guardAdmin();
  const usersBody = document.getElementById('usersTbody');
  const campsBody = document.getElementById('campsTbody');
  // const pledgesBody = document.getElementById('pledgesTbody');

  async function renderUsers(){
    const users = await adminFetchUsers();
    usersBody.innerHTML = users.map(u=>`
      <tr>
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge">${u.role}</span></td>
        <td>${u.isActive? 'Active':'Banned'}</td>
        <td class="actions">
          <button class="secondary" onclick="(async()=>{await setUserActive('${u.id}', ${!u.isActive}); location.reload();})()"> ${u.isActive?'Ban':'Unban'} </button>
          <button onclick="(async()=>{await setUserRole('${u.id}', 'admin'); location.reload();})()">Make Admin</button>
          <button class="ghost" onclick="(async()=>{await setUserRole('${u.id}', 'user'); location.reload();})()">Make User</button>
        </td>
      </tr>
    `).join('');
  }

  async function renderCampaigns(){
    const camps = await adminFetchCampaigns();
    campsBody.innerHTML = camps.map(c=>`
      <tr>
        <td>${c.id}</td>
        <td>${c.title}</td>
        <td>${c.creatorId}</td>
        <td>$${c.goal}</td>
        <td>${c.deadline}</td>
        <td>${c.category || '-'}</td>
        <td>${c.isApproved? 'Yes':'No'}</td>
        <td class="actions">
          <button onclick="(async()=>{await approveCampaign('${c.id}', true); location.reload();})()">Approve</button>
          <button class="secondary" onclick="(async()=>{await approveCampaign('${c.id}', false); location.reload();})()">Reject</button>
          <button class="warn" onclick="(async()=>{ if(confirm('Delete?')) { await deleteCampaign('${c.id}'); location.reload(); } })()">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  // async function renderPledges(){
  //   const pledges = await adminFetchPledges();
  //   pledgesBody.innerHTML = pledges.map(p=>`
  //     <tr>
  //       <td>${p.id}</td>
  //       <td>${p.userId}</td>
  //       <td>${p.campaignId}</td>
  //       <td>$${p.amount}</td>
  //     </tr>
  //   `).join('');
  // }

  renderUsers(); renderCampaigns(); 
  // renderPledges();

  //the logout btn notR
  document.getElementById('logoutBtn').onclick = async ()=>{
    const u = getCurrentUser();
    if(u) await logActivity(u.id,'logout','noww ');
    clearCurrentUser(); 
    window.location.href='login.html'; 
  }
}

//  History p.
async function initHistory(){
  const params = new URLSearchParams(location.search);
  let uid = params.get('userId');   
  const current = getCurrentUser();
  if(!uid && current) uid = current.id;

  if(!uid){ 
    document.getElementById('historyContainer').innerHTML = '<p>  Register please    </p>'; 
    return; 
  }

  const container = document.getElementById('historyContainer');

  const user = await (await fetch(`${API}/users/${uid}`)).json();
  const activities = await (await fetch(`${API}/activities?userId=${uid}&_sort=timestamp&_order=desc`)).json();
  const myCamps = await (await fetch(`${API}/campaigns?creatorId=${uid}`)).json();

  container.innerHTML = `
  <div class="history-card">
    <h3>User</h3>
    <div>
      <b>${user.name}</b> (${user.email}) • 
      Role: <span class="badge">${user.role}</span> • 
      ${user.isActive ? 'Active' : 'Banned'}
    </div>
  </div>

  <div class="history-card">
    <h3>Login & Activity</h3>
    ${
      activities.length 
        ? `<ul class="history-list">${activities.map(a =>
            `<li>[${new Date(a.timestamp).toLocaleString()}] ${a.type} — ${a.details}</li>`
          ).join('')}</ul>` 
        : '<div class="small">NO activities </div>'
    }
  </div>

  <div class="history-card">
    <h3>My Campaigns</h3>
    ${
      myCamps.length
        ? `<ul class="history-list">${myCamps.map(c =>
            `<li>${c.title} — Approved: ${c.isApproved ? 'Yes' : 'Pending'}</li>`
          ).join('')}</ul>`
        : '<div class="small">NO campains</div>'
    }
  </div>
`;
}

//  Create campaign page
async function initCreateCampaign() {
  const form = document.getElementById('createForm');
  const current = getCurrentUser();

  if (!current) {
    alert('You must log in first to create a campaign.');
    window.location.href = 'login.html';
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const goal = Number(document.getElementById('goal').value);
    const deadline = document.getElementById('deadline').value;
    const category = document.getElementById('category').value;
    const imageInput = document.getElementById('campImage');

// // Base64 string method letssssssssss tryyyyyyyyy
if (!imageInput.files.length) {
      alert('  heyyy choose an imaage plsss  ');
      return;
    }

    const file = imageInput.files[0];
    const reader = new FileReader();
    reader.onload = async () => {
      const image = reader.result; 

      const body = {
        title,
        description,
        goal,
        deadline,
        category,
        image,
        creatorId: current.id,
        isApproved: false
      };

      try {
        const res = await fetch(`${API}/campaigns`, {
          method: 'POST',
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('An error occurred while creating the campaign.');
        const camp = await res.json();
        await logActivity(current.id,'create_campaign',`Create a new campaign titled "${camp.title}"`);
        alert('Campaign created! Waiting for admin approval');
        window.location.href = 'index.html';
      } catch (err) {
        alert(err.message);
      }
    };
    reader.readAsDataURL(file);
  });
}


//  Update Campaign (Admin & Owner) 
async function initPatchCampaign(formId) {
  const form = document.getElementById(formId);
  if (!form) return;

  const current = getCurrentUser();
  if (!current) return alert('You must be logged in');

  form.addEventListener('submit', async e => {
    e.preventDefault();

    // Campaign ID 
    const campaignId = form.campaignId?.value || new URLSearchParams(location.search).get('campaignId');
    if (!campaignId) return alert('Campaign ID not found.');

    // Fetch current campaign
    const resCamp = await fetch(`${API}/campaigns/${campaignId}`);
    if (!resCamp.ok) return alert('Campaign not found.');
    const camp = await resCamp.json();

    // Ownership check (Admin bypasses)
    if (current.role !== 'admin' && current.id !== camp.creatorId) {
      return alert('You are not allowed to update this campaign.');
    }

    // Build payload dynamically
    const payload = {};
    if (form.title?.value) payload.title = form.title.value.trim();
    if (form.description?.value) payload.description = form.description.value.trim();
    if (form.goal?.value) payload.goal = Number(form.goal.value);
    if (form.deadline?.value) payload.deadline = form.deadline.value;

    // Image handling (Base64)
    if (form.image?.files.length) {
      const file = form.image.files[0];
      const reader = new FileReader();
      reader.onload = async () => {
        payload.image = reader.result;
        await sendPatch(campaignId, payload);
      };
      reader.readAsDataURL(file);
    } else {
      await sendPatch(campaignId, payload);
    }
  });

  //  Helper function to PATCH 
  async function sendPatch(id, payload) {
    if (Object.keys(payload).length === 0) return alert('No data to update.');

    try {
      const res = await fetch(`${API}/campaigns/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to update campaign.');

      await logActivity(current.id, 'update_campaign', `Updated campaign #${id}`);
      alert('Campaign updated successfully!');
      form.reset();
      window.location.href = 'index.html';
    } catch (err) {
      alert(err.message);
    }
  }
}




///////////////////////
document.addEventListener('DOMContentLoaded', ()=>{
  let page = document.body.dataset.page;  
  if(!page){
    const file = location.pathname.split('/').pop().replace('.html','');
    page = file || 'index';
  }

  const current = getCurrentUser();

  const adminLink = document.getElementById('adminLink');
  if (adminLink && current && current.role === 'admin' && current.isActive) {
    adminLink.style.display = 'inline-block';
  }

  if(page==='index') initIndex();
  if(page==='login') initLogin();
  if(page==='register') initRegister();
  if(page==='admin') initAdmin();
  if(page==='history') initHistory();
if(page==='campaign') {
  initCreateCampaign();
  initPatchCampaign('updateCampaignForm');
}});
