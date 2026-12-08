
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import "./App.css";

type ApplicationStatus =
  | "Saved"
  | "Applied"
  | "Assessment"
  | "Interview"
  | "Offer"
  | "Rejected"
  | "Withdrawn"
  | "No response";

type Application = {
  id: number;
  company: string;
  role: string;
  date: string;
  status: ApplicationStatus;
};

type FormData = {
  company: string;
  role: string;
  date: string;
  status: ApplicationStatus;
};

type Page = "Overview" | "Applications";
type SortOrder = "newest" | "oldest";

const STORAGE_KEY = "applytrack:applications";

const STATUSES: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
  "No response",
];

const DEFAULT_APPLICATIONS: Application[] = [
  { id: 1, company: "Notion", role: "Frontend Developer", date: "2026-11-02", status: "Interview" },
  { id: 2, company: "Razorpay", role: "React Developer", date: "2026-11-01", status: "Applied" },
  { id: 3, company: "Atlassian", role: "Software Engineer", date: "2026-10-30", status: "Assessment" },
  { id: 4, company: "Figma", role: "UI Engineer", date: "2026-10-28", status: "Saved" },
];

const EMPTY_FORM: FormData = {
  company: "",
  role: "",
  date: getTodayDate(),
  status: "Saved",
};

function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isApplication(value: unknown): value is Application {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "number" &&
    typeof item.company === "string" &&
    typeof item.role === "string" &&
    typeof item.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    STATUSES.includes(item.status as ApplicationStatus)
  );
}

function loadApplications(): Application[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) return DEFAULT_APPLICATIONS;

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return DEFAULT_APPLICATIONS;

    return parsed.filter(isApplication);
  } catch (error) {
    console.error("Could not load applications:", error);
    return DEFAULT_APPLICATIONS;
  }
}

function App() {
  const [applications, setApplications] = useState<Application[]>(
    loadApplications
  );

  const [activePage, setActivePage] = useState<Page>("Overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch (error) {
      console.error("Could not save applications:", error);
    }
  }, [applications]);

  const filteredApplications = applications
    .filter((application) => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        application.company.toLowerCase().includes(searchValue) ||
        application.role.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All statuses" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const comparison = a.date.localeCompare(b.date);
      return sortOrder === "newest" ? -comparison : comparison;
    });

  const inProgress = applications.filter((application) =>
    ["Applied", "Assessment", "Interview"].includes(application.status)
  ).length;

  const interviews = applications.filter(
    (application) => application.status === "Interview"
  ).length;

  const offers = applications.filter(
    (application) => application.status === "Offer"
  ).length;

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddModal() {
    setEditingId(null);
    setFormData({ ...EMPTY_FORM, date: getTodayDate() });
    setIsModalOpen(true);
  }

  function openEditModal(application: Application) {
    setEditingId(application.id);

    setFormData({
      company: application.company,
      role: application.role,
      date: application.date,
      status: application.status,
    });

    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ ...EMPTY_FORM, date: getTodayDate() });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const company = formData.company.trim();
    const role = formData.role.trim();

    if (!company || !role) return;

    if (editingId !== null) {
      setApplications((previous) =>
        previous.map((application) =>
          application.id === editingId
            ? { ...application, ...formData, company, role }
            : application
        )
      );
    } else {
      const newApplication: Application = {
        id: Date.now(),
        company,
        role,
        date: formData.date,
        status: formData.status,
      };

      setApplications((previous) => [newApplication, ...previous]);
    }

    closeModal();
  }

  function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    setApplications((previous) =>
      previous.filter((application) => application.id !== id)
    );
  }

  function renderStatus(status: ApplicationStatus) {
    const className = status.toLowerCase().replace(/\s+/g, "-");

    return (
      <span className={`status status-${className}`}>
        <span className="status-dot" />
        {status}
      </span>
    );
  }

  function renderApplicationsTable(items: Application[]) {
    if (items.length === 0) {
      return (
        <div className="empty-state">
          <strong>No applications found</strong>
          <span>
            Try changing your search or filters, or add a new application.
          </span>
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>COMPANY</th>
              <th>POSITION</th>
              <th>DATE ADDED</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {items.map((application) => (
              <tr key={application.id}>
                <td className="company-name">{application.company}</td>
                <td>{application.role}</td>
                <td>{formatDate(application.date)}</td>
                <td>{renderStatus(application.status)}</td>
                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="action-button"
                      onClick={() => openEditModal(application)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="action-button delete-action"
                      onClick={() => handleDelete(application.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">A</span>
          <span>applytrack</span>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav className="navigation">
          {(["Overview", "Applications"] as Page[]).map((page) => (
            <button
              key={page}
              type="button"
              className={`nav-item ${activePage === page ? "active" : ""}`}
              onClick={() => setActivePage(page)}
            >
              {page === "Overview" ? "▦" : "☷"}
              <span>{page}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">U</div>
          <div className="profile-details">
            <strong>Your workspace</strong>
            <span>Local account</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <button className="avatar" type="button" aria-label="User profile">
            U
          </button>
        </header>

        <section className="page-content">
          {activePage === "Overview" ? (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">YOUR JOB SEARCH</p>
                  <h1>Overview</h1>
                  <p className="subtitle">
                    Keep track of every opportunity, all in one place.
                  </p>
                </div>

                <button
                  className="primary-button"
                  type="button"
                  onClick={openAddModal}
                >
                  + Add application
                </button>
              </div>

              <div className="stats-grid">
                <StatCard
                  label="Total applications"
                  value={applications.length}
                  detail="Across all statuses"
                />
                <StatCard
                  label="In progress"
                  value={inProgress}
                  detail="Awaiting a response"
                />
                <StatCard
                  label="Interviews"
                  value={interviews}
                  detail="Opportunities in motion"
                />
                <StatCard
                  label="Offers"
                  value={offers}
                  detail="One step closer"
                />
              </div>

              <section className="applications-section">
                <div className="section-heading">
                  <div>
                    <h2>Recent applications</h2>
                    <p>Your latest job search activity.</p>
                  </div>

                  <button
                    className="text-button"
                    type="button"
                    onClick={() => setActivePage("Applications")}
                  >
                    View all →
                  </button>
                </div>

                {renderApplicationsTable(
                  [...applications]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 5)
                )}
              </section>
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">YOUR JOB SEARCH</p>
                  <h1>Applications</h1>
                  <p className="subtitle">
                    Manage and organise all your job applications.
                  </p>
                </div>

                <button
                  className="primary-button"
                  type="button"
                  onClick={openAddModal}
                >
                  + Add application
                </button>
              </div>

              <div className="applications-toolbar">
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search company or position..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option>All statuses</option>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Sort applications"
                  value={sortOrder}
                  onChange={(event) =>
                    setSortOrder(event.target.value as SortOrder)
                  }
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>

              <section className="applications-section">
                <div className="section-heading">
                  <div>
                    <h2>All applications</h2>
                    <p>
                      Showing {filteredApplications.length} of{" "}
                      {applications.length} applications
                    </p>
                  </div>
                </div>

                {renderApplicationsTable(filteredApplications)}
              </section>
            </>
          )}

          <p className="footer-note">
            Your application data is currently stored in this browser.
          </p>
        </section>
      </main>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  {editingId !== null ? "UPDATE OPPORTUNITY" : "NEW OPPORTUNITY"}
                </p>
                <h2 id="modal-title">
                  {editingId !== null ? "Edit application" : "Add application"}
                </h2>
                <p>Keep your job search information up to date.</p>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={closeModal}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="company">Company name</label>
              <input
                id="company"
                name="company"
                placeholder="e.g. Google"
                value={formData.company}
                onChange={handleChange}
                required
                autoFocus
              />

              <label htmlFor="role">Job role</label>
              <input
                id="role"
                name="role"
                placeholder="e.g. Frontend Developer"
                value={formData.role}
                onChange={handleChange}
                required
              />

              <label htmlFor="date">Application date</label>
              <input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
              />

              <label htmlFor="status">Application status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingId !== null ? "Save changes" : "Save application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="stat-card">
      <p>{label}</p>
      <h2>{value}</h2>
      <span>{detail}</span>
    </div>
  );
}

export default App;
