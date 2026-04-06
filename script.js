const API = "backend/";
let currentUser = null;

// LOGIN
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const res = await fetch(API + "login.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (data.success) {
    localStorage.setItem("user", JSON.stringify(data.user));
    if (data.user.role === "admin") {
      window.location.href = "admin.html";
    } else {
      window.location.href = "dashboard.html";
    }
  } else {
    document.getElementById("error-msg").textContent = data.message;
  }
}

// LOGOUT
function logout() {
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

// LOAD DASHBOARD
function loadDashboard() {
  currentUser = JSON.parse(localStorage.getItem("user"));
  if (!currentUser) { window.location.href = "index.html"; return; }

  document.getElementById("welcome-msg").textContent =
    `Welcome, ${currentUser.name} (${currentUser.role})`;

  if (currentUser.role !== "student") {
    document.getElementById("upload-section").classList.remove("hidden");
  }
  fetchResources();
}

// LOAD ADMIN PAGE
function loadAdmin() {
  currentUser = JSON.parse(localStorage.getItem("user"));
  if (!currentUser || currentUser.role !== "admin") {
    window.location.href = "index.html"; return;
  }
  document.getElementById("welcome-msg").textContent =
    `Welcome, ${currentUser.name}`;
  loadUsers();
}

// ADD USER
async function addUser() {
  const name       = document.getElementById("new-name").value;
  const email      = document.getElementById("new-email").value;
  const password   = document.getElementById("new-password").value;
  const role       = document.getElementById("new-role").value;
  const department = document.getElementById("new-department").value;

  if (!name || !email || !password || !department) {
    document.getElementById("add-msg").textContent = "Please fill all fields!";
    document.getElementById("add-msg").style.color = "red";
    return;
  }

  const res = await fetch(API + "add_user.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, role, department })
  });
  const data = await res.json();
  document.getElementById("add-msg").textContent = data.message;
  document.getElementById("add-msg").style.color = data.success ? "green" : "red";

  if (data.success) {
    document.getElementById("new-name").value = "";
    document.getElementById("new-email").value = "";
    document.getElementById("new-password").value = "";
    loadUsers();
  }
}

// LOAD USERS LIST
async function loadUsers() {
  const res = await fetch(API + "get_users.php");
  const data = await res.json();

  const list = document.getElementById("users-list");
  list.innerHTML = data.map(u => `
    <div class="resource-item">
      <div>
        <strong>${u.name}</strong><br>
        <small>${u.email} | ${u.role} | ${u.department}</small>
      </div>
      <div>
        ${u.id != 1 ?
          `<button onclick="deleteUser(${u.id})">🗑 Delete</button>` :
          `<span style="color:green;font-size:12px">Main Admin</span>`}
      </div>
    </div>
  `).join('');
}

// DELETE USER
async function deleteUser(id) {
  if (!confirm("Delete this user?")) return;
  const res = await fetch(API + "delete_user.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  alert(data.message);
  if (data.success) loadUsers();
}

// UPLOAD
async function uploadResource() {
  const formData = new FormData();
  formData.append("title", document.getElementById("title").value);
  formData.append("department", document.getElementById("department").value);
  formData.append("subject", document.getElementById("subject").value);
  formData.append("type", document.getElementById("type").value);
  formData.append("file", document.getElementById("file").files[0]);
  formData.append("user_id", currentUser.id);

  const res = await fetch(API + "upload.php", { method: "POST", body: formData });
  const data = await res.json();
  document.getElementById("upload-msg").textContent = data.message;
  if (data.success) fetchResources();
}

// FETCH RESOURCES
async function fetchResources() {
  const search = document.getElementById("search")?.value || "";
  const dept   = document.getElementById("filter-dept")?.value || "";
  const type   = document.getElementById("filter-type")?.value || "";

  const url = `${API}fetch.php?search=${search}&department=${dept}&type=${type}`;
  const res = await fetch(url);
  const data = await res.json();

  const list = document.getElementById("resource-list");
  if (!data.length) { list.innerHTML = "<p>No resources found.</p>"; return; }

  list.innerHTML = data.map(r => `
    <div class="resource-item">
      <div>
        <strong>${r.title}</strong><br>
        <small>${r.department} | ${r.subject} | ${r.type.replace("_"," ")}</small><br>
        <small>By: ${r.uploader} on ${new Date(r.uploaded_at).toLocaleDateString()}</small>
      </div>
      <div>
        <a href="${r.file_url}" target="_blank" download>⬇ Download</a>
        ${currentUser?.role === 'admin' ?
          `<button onclick="deleteResource(${r.id})">🗑 Delete</button>` : ''}
      </div>
    </div>
  `).join('');
}

// DELETE RESOURCE
async function deleteResource(id) {
  if (!confirm("Delete this resource?")) return;
  const res = await fetch(API + "delete.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (data.success) fetchResources();
}