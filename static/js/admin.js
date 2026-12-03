import { api } from "./api.js";
import { bindModalShell, closeModal, esc, openModal, showToast } from "./components/ui.js";

const adminState = {
  user: api.getStoredUser(),
  section: "overview",
  dashboard: null,
  members: [],
  trainers: [],
  classes: [],
  plans: [],
  bookings: [],
  enquiries: [],
  sidebarOpen: false,
};

document.addEventListener("DOMContentLoaded", async () => {
  bindModalShell();
  await bootAdmin();
});

async function bootAdmin() {
  if (!adminState.user || adminState.user.role !== "admin") {
    renderAdminLogin();
    return;
  }
  try {
    await refreshAllAdminData();
    renderAdminShell();
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      api.clearSession();
      adminState.user = null;
      renderAdminLogin("Please sign in with an administrator account.");
    } else {
      showToast(err.message, "error");
    }
  }
}

async function refreshAllAdminData() {
  const [dashboard, members, trainers, classes, plans, bookings, enquiries] = await Promise.all([
    api.get("/api/admin/dashboard"),
    api.get("/api/admin/members"),
    api.get("/api/trainers"),
    api.get("/api/classes"),
    api.get("/api/plans"),
    api.get("/api/admin/bookings"),
    api.get("/api/admin/enquiries"),
  ]);
  adminState.dashboard = dashboard;
  adminState.members = members;
  adminState.trainers = trainers;
  adminState.classes = classes;
  adminState.plans = plans;
  adminState.bookings = bookings;
  adminState.enquiries = enquiries;
}

function renderAdminLogin(errorMsg = "") {
  const root = document.getElementById("admin-root");
  root.innerHTML = `
    <div class="admin-login-gate">
      <div class="admin-login-box">
        <a href="/" class="brand" style="margin-bottom:18px;">
          <span class="brand-mark">FZ</span>
          <span>FIT<span class="accent">ZONE</span></span>
        </a>
        <span class="eyebrow orange">Club Administration</span>
        <h1 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:8px;">Admin Command Center</h1>
        <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:20px;">
          Manage members, memberships, trainers, class schedules, bookings, and club enquiries.
        </p>

        ${errorMsg ? `<div class="alert alert-error">${esc(errorMsg)}</div>` : ""}

        <form id="admin-login-form">
          <div class="form-group">
            <label for="adm-email">Admin Email</label>
            <input id="adm-email" type="email" class="form-control" placeholder="admin@fitzone.club" required />
          </div>
          <div class="form-group">
            <label for="adm-password">Password</label>
            <input id="adm-password" type="password" class="form-control" placeholder="••••••••" required />
          </div>
          <button type="submit" id="adm-login-btn" class="btn btn-primary btn-lg" style="width:100%;">Sign In to Admin Portal</button>
        </form>

        <div style="margin-top:16px;padding:14px;border-radius:var(--radius-md);background:rgba(255,255,255,0.04);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">DEMO ADMIN CREDENTIALS</div>
            <div style="font-size:0.82rem;color:var(--text-secondary);">admin@fitzone.club / Admin@123</div>
          </div>
          <button type="button" id="fill-adm-demo" class="btn btn-outline btn-sm">Auto-Fill</button>
        </div>

        <div style="text-align:center;margin-top:18px;">
          <a href="/" class="btn btn-ghost btn-sm">← Back to FITZONE Website</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById("fill-adm-demo")?.addEventListener("click", () => {
    document.getElementById("adm-email").value = "admin@fitzone.club";
    document.getElementById("adm-password").value = "Admin@123";
  });

  document.getElementById("admin-login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("adm-login-btn");
    btn.disabled = true;
    btn.textContent = "Authenticating...";
    try {
      const res = await api.post("/api/auth/login", {
        email: document.getElementById("adm-email").value.trim(),
        password: document.getElementById("adm-password").value,
      });
      if (res.user.role !== "admin") {
        renderAdminLogin("This account does not have administrator privileges.");
        return;
      }
      api.setSession(res.access_token, res.user);
      adminState.user = res.user;
      await refreshAllAdminData();
      renderAdminShell();
      showToast("Signed in to FITZONE Admin Dashboard.");
    } catch (err) {
      renderAdminLogin(err.message);
    }
  });
}

function renderAdminShell() {
  const root = document.getElementById("admin-root");
  const navItems = [
    { id: "overview", label: "Dashboard Overview", badge: "" },
    { id: "members", label: "Memberships", badge: adminState.members.length },
    { id: "trainers", label: "Trainers", badge: adminState.trainers.length },
    { id: "schedule", label: "Class Schedule", badge: adminState.classes.length },
    { id: "bookings", label: "Bookings", badge: adminState.bookings.length },
    { id: "enquiries", label: "Contact Enquiries", badge: adminState.enquiries.filter((e) => e.status === "new").length || "" },
  ];

  root.innerHTML = `
    <div class="admin-mobile-bar">
      <a href="/" class="brand" style="font-size:1.15rem;">
        <span class="brand-mark" style="width:32px;height:32px;font-size:0.9rem;">FZ</span>
        <span>FIT<span class="accent">ZONE</span> Admin</span>
      </a>
      <button id="admin-mobile-toggle" class="btn btn-outline btn-sm" type="button">Menu</button>
    </div>

    <div class="admin-shell">
      <aside class="admin-sidebar ${adminState.sidebarOpen ? "open" : ""}" id="admin-sidebar">
        <div>
          <a href="/" class="brand">
            <span class="brand-mark">FZ</span>
            <span>FIT<span class="accent">ZONE</span></span>
          </a>
          <div style="font-size:0.75rem;color:var(--accent-lime);margin-top:6px;font-weight:700;letter-spacing:0.08em;">ADMIN COMMAND CENTER</div>

          <nav class="admin-nav">
            ${navItems
              .map(
                (item) => `
              <button class="admin-nav-btn ${adminState.section === item.id ? "active" : ""}" data-nav="${item.id}" type="button">
                <span>${esc(item.label)}</span>
                ${item.badge !== "" ? `<span class="cert-chip">${esc(item.badge)}</span>` : ""}
              </button>`
              )
              .join("")}
          </nav>
        </div>

        <div style="display:grid;gap:10px;padding-top:16px;border-top:1px solid var(--border-subtle);">
          <div style="font-size:0.84rem;">
            <strong style="display:block;">${esc(adminState.user.full_name)}</strong>
            <span style="color:var(--text-muted);font-size:0.78rem;">${esc(adminState.user.email)}</span>
          </div>
          <a href="/" class="btn btn-outline btn-sm">← Public Website</a>
          <button id="admin-logout-btn" class="btn btn-danger btn-sm" type="button">Sign Out</button>
        </div>
      </aside>

      <main class="admin-main">
        <div class="admin-topbar">
          <div>
            <h1 style="font-family:var(--font-display);font-size:1.9rem;">${esc(
              navItems.find((n) => n.id === adminState.section)?.label || "Overview"
            )}</h1>
            <p style="color:var(--text-secondary);font-size:0.88rem;">Real-time club operations, member retention, and schedule telemetry.</p>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <button id="admin-refresh-btn" class="btn btn-outline btn-sm" type="button">↻ Refresh Data</button>
            <a href="/" class="btn btn-primary btn-sm">View Live Site ↗</a>
          </div>
        </div>

        <div id="admin-content"></div>
      </main>
    </div>
  `;

  document.getElementById("admin-mobile-toggle")?.addEventListener("click", () => {
    adminState.sidebarOpen = !adminState.sidebarOpen;
    document.getElementById("admin-sidebar")?.classList.toggle("open", adminState.sidebarOpen);
  });

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      adminState.section = btn.dataset.nav;
      adminState.sidebarOpen = false;
      renderAdminShell();
    });
  });

  document.getElementById("admin-logout-btn")?.addEventListener("click", () => {
    api.clearSession();
    adminState.user = null;
    renderAdminLogin();
  });

  document.getElementById("admin-refresh-btn")?.addEventListener("click", async () => {
    await refreshAllAdminData();
    renderAdminShell();
    showToast("Dashboard refreshed.");
  });

  renderActiveSection();
}

function renderActiveSection() {
  const container = document.getElementById("admin-content");
  if (!container) return;

  switch (adminState.section) {
    case "overview":
      renderOverview(container);
      break;
    case "members":
      renderMembersSection(container);
      break;
    case "trainers":
      renderTrainersSection(container);
      break;
    case "schedule":
      renderScheduleSection(container);
      break;
    case "bookings":
      renderBookingsSection(container);
      break;
    case "enquiries":
      renderEnquiriesSection(container);
      break;
  }
}

function renderOverview(container) {
  const { metrics, todays_classes, recent_registrations, charts } = adminState.dashboard;

  // Growth SVG Chart
  const growth = charts.monthly_growth || [];
  const maxRev = Math.max(...growth.map((g) => g.revenue), 1);
  const svgW = 420;
  const svgH = 160;
  const pts = growth
    .map((g, i) => {
      const x = 30 + (i * (svgW - 60)) / Math.max(1, growth.length - 1);
      const y = svgH - 28 - ((g.revenue / maxRev) * (svgH - 48));
      return { x, y, ...g };
    });
  const polyline = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `${pts[0]?.x || 30},${svgH - 28} ${polyline} ${pts[pts.length - 1]?.x || 390},${svgH - 28}`;

  // Weekly Occupancy bars
  const occBars = (charts.weekly_occupancy || [])
    .map(
      (d) => `
      <div class="bar-col" title="${esc(d.full_day)}: ${d.booked}/${d.capacity} seats (${d.occupancy_pct}%)">
        <span style="font-size:0.72rem;color:var(--text-secondary);font-weight:700;">${d.occupancy_pct}%</span>
        <div class="bar-fill ${d.occupancy_pct >= 75 ? "high" : ""}" style="height:${Math.max(12, d.occupancy_pct)}%;"></div>
        <span style="font-size:0.74rem;color:var(--text-muted);">${esc(d.day)}</span>
      </div>`
    )
    .join("");

  // Donut Chart for Membership Distribution
  const dist = charts.membership_distribution || [];
  const totalDist = Math.max(1, dist.reduce((acc, d) => acc + d.count, 0));
  const palette = { Basic: "#38bdf8", Premium: "#ff5a1f", Elite: "#a3e635", Inactive: "#64748b" };
  let offset = 0;
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const donutSegments = dist
    .map((d) => {
      const len = (d.count / totalDist) * circ;
      const seg = `<circle cx="70" cy="70" r="${radius}" fill="none" stroke="${palette[d.label] || "#94a3b8"}" stroke-width="18" stroke-dasharray="${len} ${circ}" stroke-dashoffset="-${offset}" />`;
      offset += len;
      return seg;
    })
    .join("");

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">Total Members</span>
        <div class="kpi-value">${esc(metrics.total_members)}</div>
        <span class="kpi-sub">Club roster + active demo members</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Active Memberships</span>
        <div class="kpi-value" style="color:var(--accent-lime);">${esc(metrics.active_memberships)}</div>
        <span class="kpi-sub">Est. $${esc(metrics.monthly_recurring_revenue)}/mo recurring</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Total Trainers</span>
        <div class="kpi-value" style="color:var(--accent-orange);">${esc(metrics.total_trainers)}</div>
        <span class="kpi-sub">Certified performance coaches</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Today's Classes (${esc(metrics.today_name)})</span>
        <div class="kpi-value">${esc(metrics.todays_classes_count)}</div>
        <span class="kpi-sub">Live on club schedule</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Confirmed Class Bookings</span>
        <div class="kpi-value" style="color:var(--accent-lime);">${esc(metrics.total_confirmed_bookings)}</div>
        <span class="kpi-sub">Active member reservations</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Open Contact Enquiries</span>
        <div class="kpi-value" style="color:#38bdf8;">${esc(metrics.open_enquiries)}</div>
        <span class="kpi-sub">Awaiting or in follow-up</span>
      </div>
    </div>

    <div class="charts-grid">
      <div class="panel-card" style="margin-bottom:0;">
        <div class="panel-header"><h3>Monthly Club Revenue Trend</h3><span class="cert-chip">6 Months</span></div>
        <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;height:auto;overflow:visible;">
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ff5a1f" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#ff5a1f" stop-opacity="0.0" />
            </linearGradient>
          </defs>
          <polygon points="${area}" fill="url(#revGrad)" />
          <polyline points="${polyline}" fill="none" stroke="#ff5a1f" stroke-width="3" stroke-linecap="round" />
          ${pts
            .map(
              (p) => `
            <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#a3e635" stroke="#07080b" stroke-width="2" />
            <text x="${p.x}" y="${svgH - 8}" text-anchor="middle" fill="#8b93a7" font-size="11">${esc(p.month)}</text>
            <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="#e2e8f0" font-size="10">$${Math.round(p.revenue / 1000)}k</text>`
            )
            .join("")}
        </svg>
      </div>

      <div class="panel-card" style="margin-bottom:0;">
        <div class="panel-header"><h3>Weekly Class Occupancy</h3><span class="cert-chip">% Filled</span></div>
        <div class="bar-chart">${occBars}</div>
      </div>

      <div class="panel-card" style="margin-bottom:0;">
        <div class="panel-header"><h3>Plan Breakdown</h3></div>
        <div class="donut-wrap">
          <svg width="140" height="140" viewBox="0 0 140 140">
            <g transform="rotate(-90 70 70)">${donutSegments}</g>
            <text x="70" y="74" text-anchor="middle" fill="#f5f7fa" font-size="18" font-weight="800">${esc(metrics.total_members)}</text>
          </svg>
          <div class="legend-list">
            ${dist
              .map(
                (d) => `
              <div class="legend-item">
                <span><span class="legend-dot" style="background:${palette[d.label] || "#94a3b8"};"></span>${esc(d.label)}</span>
                <strong>${esc(d.count)}</strong>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:24px;">
      <div class="panel-card" style="margin-bottom:0;">
        <div class="panel-header"><h3>Today's Classes (${esc(metrics.today_name)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Time</th><th>Trainer</th><th>Seats</th></tr></thead>
            <tbody>
              ${
                todays_classes.length
                  ? todays_classes
                      .map(
                        (c) => `
                    <tr>
                      <td><strong>${esc(c.title)}</strong><br><small style="color:var(--text-muted);">${esc(c.room)}</small></td>
                      <td>${esc(c.start_time)}</td>
                      <td>${esc(c.trainer_name)}</td>
                      <td><strong>${esc(c.booked_count)}/${esc(c.capacity)}</strong></td>
                    </tr>`
                      )
                      .join("")
                  : `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No classes scheduled today.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card" style="margin-bottom:0;">
        <div class="panel-header"><h3>Recent Member Registrations</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Member</th><th>Plan</th><th>Status</th></tr></thead>
            <tbody>
              ${recent_registrations
                .map(
                  (m) => `
                <tr>
                  <td><strong>${esc(m.full_name)}</strong><br><small style="color:var(--text-muted);">${esc(m.email)}</small></td>
                  <td>${m.membership_plan ? esc(m.membership_plan.name) : "None"}</td>
                  <td><span class="status-badge status-${esc(m.membership_status)}">${esc(m.membership_status)}</span></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderMembersSection(container) {
  container.innerHTML = `
    <div class="panel-card">
      <div class="panel-header">
        <h3>Membership Management (${adminState.members.length} Members)</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Goal</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            ${adminState.members
              .map(
                (m) => `
              <tr>
                <td><strong>${esc(m.full_name)}</strong><br><small style="color:var(--text-muted);">${esc(m.email)} · ${esc(m.phone || "No phone")}</small></td>
                <td>${esc(m.goal)}</td>
                <td>${m.membership_plan ? `${esc(m.membership_plan.name)} (${esc(m.membership_plan.billing_cycle)})` : "Unassigned"}</td>
                <td><span class="status-badge status-${esc(m.membership_status)}">${esc(m.membership_status)}</span></td>
                <td><button class="btn btn-outline btn-sm edit-member-btn" data-id="${m.id}">Edit Plan</button></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll(".edit-member-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = adminState.members.find((x) => x.id === Number(btn.dataset.id));
      if (!m) return;
      openModal(`
        <div>
          <span class="eyebrow orange">Update Membership</span>
          <h2 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:14px;">${esc(m.full_name)}</h2>
          <form id="adm-edit-member-form">
            <div class="form-group">
              <label>Assigned Plan</label>
              <select id="adm-mem-plan" class="form-control">
                <option value="">No Plan</option>
                ${adminState.plans
                  .map(
                    (p) =>
                      `<option value="${p.id}" ${m.membership_plan_id === p.id ? "selected" : ""}>${esc(p.name)} (${esc(p.billing_cycle)}) — $${esc(p.price)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label>Membership Status</label>
              <select id="adm-mem-status" class="form-control">
                ${["active", "pending", "inactive", "cancelled"]
                  .map((s) => `<option value="${s}" ${m.membership_status === s ? "selected" : ""}>${s}</option>`)
                  .join("")}
              </select>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Save Membership</button>
          </form>
        </div>
      `);

      document.getElementById("adm-edit-member-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const planVal = document.getElementById("adm-mem-plan").value;
        try {
          await api.patch(`/api/admin/members/${m.id}/membership`, {
            membership_plan_id: planVal ? Number(planVal) : null,
            membership_status: document.getElementById("adm-mem-status").value,
          });
          closeModal();
          await refreshAllAdminData();
          renderAdminShell();
          showToast("Membership updated.");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  });
}

function renderTrainersSection(container) {
  container.innerHTML = `
    <div class="panel-card">
      <div class="panel-header">
        <h3>Trainer Management</h3>
        <button id="add-trainer-btn" class="btn btn-primary btn-sm">+ Add Trainer</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Trainer</th>
              <th>Specialization</th>
              <th>Exp</th>
              <th>Certifications</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${adminState.trainers
              .map(
                (t) => `
              <tr>
                <td>
                  <div style="display:flex;align-items:center;gap:10px;">
                    <img src="${esc(t.image_url)}" alt="${esc(t.name)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;" />
                    <div><strong>${esc(t.name)}</strong><br><small style="color:var(--text-muted);">${esc(t.role)}</small></div>
                  </div>
                </td>
                <td>${esc(t.specialization)}</td>
                <td>${esc(t.experience_years)} yrs</td>
                <td>${(t.certifications || []).map((c) => `<span class="cert-chip">${esc(c)}</span>`).join(" ")}</td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm edit-trainer-btn" data-id="${t.id}">Edit</button>
                    <button class="btn btn-danger btn-sm del-trainer-btn" data-id="${t.id}">Delete</button>
                  </div>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-trainer-btn")?.addEventListener("click", () => openTrainerFormModal());
  container.querySelectorAll(".edit-trainer-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = adminState.trainers.find((x) => x.id === Number(btn.dataset.id));
      if (t) openTrainerFormModal(t);
    });
  });
  container.querySelectorAll(".del-trainer-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api.del(`/api/admin/trainers/${btn.dataset.id}`);
        await refreshAllAdminData();
        renderAdminShell();
        showToast("Trainer removed.");
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}

function openTrainerFormModal(trainer = null) {
  const isEdit = Boolean(trainer);
  openModal(`
    <div>
      <span class="eyebrow orange">${isEdit ? "Edit Trainer" : "Add New Trainer"}</span>
      <h2 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:14px;">${isEdit ? esc(trainer.name) : "New Certified Coach"}</h2>
      <form id="adm-trainer-form">
        <div class="form-grid">
          <div class="form-group"><label>Full Name</label><input id="tr-name" class="form-control" value="${esc(trainer?.name || "")}" required /></div>
          <div class="form-group"><label>Role Title</label><input id="tr-role" class="form-control" value="${esc(trainer?.role || "")}" required /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label>Specialization</label><input id="tr-spec" class="form-control" value="${esc(trainer?.specialization || "")}" required /></div>
          <div class="form-group"><label>Experience (Years)</label><input id="tr-exp" type="number" min="1" max="45" class="form-control" value="${esc(trainer?.experience_years || 5)}" required /></div>
        </div>
        <div class="form-group"><label>Certifications (comma separated)</label><input id="tr-certs" class="form-control" value="${esc((trainer?.certifications || []).join(", "))}" /></div>
        <div class="form-group"><label>Bio</label><textarea id="tr-bio" rows="3" class="form-control" required minlength="10">${esc(trainer?.bio || "")}</textarea></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">${isEdit ? "Update Trainer" : "Create Trainer"}</button>
      </form>
    </div>
  `);

  document.getElementById("adm-trainer-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById("tr-name").value.trim(),
      role: document.getElementById("tr-role").value.trim(),
      specialization: document.getElementById("tr-spec").value.trim(),
      experience_years: Number(document.getElementById("tr-exp").value),
      certifications: document
        .getElementById("tr-certs")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      bio: document.getElementById("tr-bio").value.trim(),
    };
    try {
      if (isEdit) {
        await api.put(`/api/admin/trainers/${trainer.id}`, payload);
      } else {
        await api.post("/api/admin/trainers", { ...payload, image_url: "/static/images/trainer-1.jpg" });
      }
      closeModal();
      await refreshAllAdminData();
      renderAdminShell();
      showToast(isEdit ? "Trainer updated." : "New trainer added.");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

function renderScheduleSection(container) {
  container.innerHTML = `
    <div class="panel-card">
      <div class="panel-header">
        <h3>Weekly Class Schedule Management</h3>
        <button id="add-class-btn" class="btn btn-primary btn-sm">+ Add Class</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Day &amp; Time</th>
              <th>Class</th>
              <th>Trainer</th>
              <th>Room</th>
              <th>Seats</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${adminState.classes
              .map(
                (c) => `
              <tr>
                <td><strong>${esc(c.day_of_week)}</strong><br><small style="color:var(--text-muted);">${esc(c.start_time)} – ${esc(c.end_time)}</small></td>
                <td><strong>${esc(c.title)}</strong><br><small style="color:var(--text-muted);">${esc(c.intensity)}</small></td>
                <td>${esc(c.trainer_name)}</td>
                <td>${esc(c.room)}</td>
                <td><strong>${esc(c.booked_count)} / ${esc(c.capacity)}</strong></td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm edit-class-btn" data-id="${c.id}">Edit</button>
                    <button class="btn btn-danger btn-sm del-class-btn" data-id="${c.id}">Delete</button>
                  </div>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-class-btn")?.addEventListener("click", () => openClassFormModal());
  container.querySelectorAll(".edit-class-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = adminState.classes.find((x) => x.id === Number(btn.dataset.id));
      if (c) openClassFormModal(c);
    });
  });
  container.querySelectorAll(".del-class-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api.del(`/api/admin/classes/${btn.dataset.id}`);
        await refreshAllAdminData();
        renderAdminShell();
        showToast("Class removed from schedule.");
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}

function openClassFormModal(gymClass = null) {
  const isEdit = Boolean(gymClass);
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  openModal(`
    <div>
      <span class="eyebrow orange">${isEdit ? "Edit Class" : "Add Weekly Class"}</span>
      <h2 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:14px;">${isEdit ? esc(gymClass.title) : "Schedule New Class"}</h2>
      <form id="adm-class-form">
        <div class="form-group"><label>Class Title</label><input id="cls-title" class="form-control" value="${esc(gymClass?.title || "")}" required /></div>
        <div class="form-grid">
          <div class="form-group">
            <label>Day of Week</label>
            <select id="cls-day" class="form-control">
              ${days.map((d) => `<option value="${d}" ${gymClass?.day_of_week === d ? "selected" : ""}>${d}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Assigned Trainer</label>
            <select id="cls-trainer" class="form-control">
              ${adminState.trainers
                .map((t) => `<option value="${t.id}" ${gymClass?.trainer_id === t.id ? "selected" : ""}>${esc(t.name)}</option>`)
                .join("")}
            </select>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label>Start Time</label><input id="cls-start" class="form-control" value="${esc(gymClass?.start_time || "06:00 PM")}" required /></div>
          <div class="form-group"><label>End Time</label><input id="cls-end" class="form-control" value="${esc(gymClass?.end_time || "07:00 PM")}" required /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label>Studio / Room</label><input id="cls-room" class="form-control" value="${esc(gymClass?.room || "Main Turf Arena")}" required /></div>
          <div class="form-group"><label>Capacity (Seats)</label><input id="cls-cap" type="number" min="1" max="100" class="form-control" value="${esc(gymClass?.capacity || 16)}" required /></div>
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;">${isEdit ? "Update Class" : "Add to Schedule"}</button>
      </form>
    </div>
  `);

  document.getElementById("adm-class-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById("cls-title").value.trim(),
      day_of_week: document.getElementById("cls-day").value,
      trainer_id: Number(document.getElementById("cls-trainer").value),
      start_time: document.getElementById("cls-start").value.trim(),
      end_time: document.getElementById("cls-end").value.trim(),
      room: document.getElementById("cls-room").value.trim(),
      capacity: Number(document.getElementById("cls-cap").value),
    };
    try {
      if (isEdit) {
        await api.put(`/api/admin/classes/${gymClass.id}`, payload);
      } else {
        await api.post("/api/admin/classes", payload);
      }
      closeModal();
      await refreshAllAdminData();
      renderAdminShell();
      showToast(isEdit ? "Class updated." : "Class added to schedule.");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

function renderBookingsSection(container) {
  container.innerHTML = `
    <div class="panel-card">
      <div class="panel-header"><h3>Booking Management (${adminState.bookings.length})</h3></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Member</th>
              <th>Class</th>
              <th>Schedule</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${adminState.bookings
              .map(
                (b) => `
              <tr>
                <td><strong>${esc(b.booking_reference)}</strong></td>
                <td>${esc(b.member_name)}<br><small style="color:var(--text-muted);">${esc(b.member_email)}</small></td>
                <td>${esc(b.class_title)}<br><small style="color:var(--text-muted);">${esc(b.trainer_name)}</small></td>
                <td>${esc(b.day_of_week)} · ${esc(b.start_time)}</td>
                <td><span class="status-badge status-${esc(b.status)}">${esc(b.status)}</span></td>
                <td>
                  ${
                    b.status === "confirmed"
                      ? `<button class="btn btn-danger btn-sm adm-booking-toggle" data-id="${b.id}" data-next="cancelled">Cancel</button>`
                      : `<button class="btn btn-lime btn-sm adm-booking-toggle" data-id="${b.id}" data-next="confirmed">Restore</button>`
                  }
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll(".adm-booking-toggle").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api.patch(`/api/admin/bookings/${btn.dataset.id}`, { status: btn.dataset.next });
        await refreshAllAdminData();
        renderAdminShell();
        showToast(`Booking ${btn.dataset.next}.`);
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}

function renderEnquiriesSection(container) {
  container.innerHTML = `
    <div class="panel-card">
      <div class="panel-header"><h3>Contact Enquiry Management (${adminState.enquiries.length})</h3></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Lead</th>
              <th>Interest</th>
              <th>Message</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            ${adminState.enquiries
              .map(
                (e) => `
              <tr>
                <td><strong>${esc(e.name)}</strong><br><small style="color:var(--text-muted);">${esc(e.email)} · ${esc(e.phone || "No phone")}</small></td>
                <td>${esc(e.interest)}</td>
                <td style="max-width:340px;">${esc(e.message)}</td>
                <td><span class="status-badge status-${esc(e.status)}">${esc(e.status)}</span></td>
                <td>
                  <select class="form-control adm-enq-select" data-id="${e.id}" style="padding:6px 10px;min-width:125px;">
                    ${["new", "contacted", "resolved"]
                      .map((s) => `<option value="${s}" ${e.status === s ? "selected" : ""}>${s}</option>`)
                      .join("")}
                  </select>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll(".adm-enq-select").forEach((sel) => {
    sel.addEventListener("change", async () => {
      try {
        await api.patch(`/api/admin/enquiries/${sel.dataset.id}`, { status: sel.value });
        await refreshAllAdminData();
        renderAdminShell();
        showToast(`Enquiry updated to ${sel.value}.`);
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}
