const loginPanel = document.querySelector("#loginPanel");
const dashboardPanel = document.querySelector("#dashboardPanel");
const loginForm = document.querySelector("#loginForm");
const loginMessage = document.querySelector("#loginMessage");

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Kuna hitilafu. Jaribu tena.");
  return data;
}

function showLogin(message = "") {
  dashboardPanel.hidden = true;
  loginPanel.hidden = false;
  loginMessage.textContent = message;
}

async function showDashboard() {
  const data = await api("/api/admin/overview");
  loginPanel.hidden = true;
  dashboardPanel.hidden = false;
  document.querySelector("#welcomeText").textContent = "Umeingia kama " + data.username + ".";
  document.querySelector("#toolList").innerHTML = data.availableTools
    .map(name => '<div class="admin-tool-item">' + name + '<span>Inapatikana</span></div>')
    .join("");
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = loginForm.querySelector("button");
  button.disabled = true;
  loginMessage.textContent = "Inaingia...";
  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        username: document.querySelector("#username").value.trim(),
        password: document.querySelector("#password").value
      })
    });
    document.querySelector("#password").value = "";
    await showDashboard();
  } catch (error) {
    loginMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#logoutButton").addEventListener("click", async () => {
  try { await api("/api/admin/logout", { method: "POST", body: "{}" }); }
  finally { showLogin("Umetoka kwenye dashboard."); }
});

(async () => {
  try { await showDashboard(); }
  catch { showLogin(); }
})();
