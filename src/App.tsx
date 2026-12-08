
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import "./App.css";

// ============================================
// TYPES
// ============================================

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
  jobUrl: string;
  location: string;
  salary: string;
  interviewDate: string;
  notes: string;
};

type FormData = Omit<Application, "id">;

type Page = "Overview" | "Applications" | "Calendar";

type SortOrder = "newest" | "oldest";

// ============================================
// CONSTANTS
// ============================================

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
  {
    id: 1,
    company: "Notion",
    role: "Frontend Developer",
    date: "2026-11-02",
    status: "Interview",
    jobUrl: "",
    location: "Remote",
    salary: "",
    interviewDate: "",
    notes: "Prepare React and JavaScript interview questions.",
  },
  {
    id: 2,
    company: "Razorpay",
    role: "React Developer",
    date: "2026-11-01",
    status: "Applied",
    jobUrl: "",
    location: "Bengaluru",
    salary: "",
    interviewDate: "",
    notes: "",
  },
  {
    id: 3,
    company: "Atlassian",
    role: "Software Engineer",
    date: "2026-10-30",
    status: "Assessment",
    jobUrl: "",
    location: "Remote",
    salary: "",
    interviewDate: "",
    notes: "",
  },
  {
    id: 4,
    company: "Figma",
    role: "UI Engineer",
    date: "2026-10-28",
    status: "Saved",
    jobUrl: "",
    location: "Remote",
    salary: "",
    interviewDate: "",
    notes: "",
  },
];

const EMPTY_FORM: FormData = {
  company: "",
  role: "",
  date: getTodayDate(),
  status: "Saved",
  jobUrl: "",
  location: "",
  salary: "",
  interviewDate: "",
  notes: "",
};

// ============================================
// DATE HELPERS
// ============================================

function getTodayDate(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  if (!date) return "Not specified";

  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getCalendarDays(
  year: number,
  month: number
): (string | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: (string | null)[] = Array(firstDay).fill(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const monthString = String(month + 1).padStart(2, "0");
    const dayString = String(day).padStart(2, "0");

    days.push(`${year}-${monthString}-${dayString}`);
  }

  return days;
}

// ============================================
// LOCAL STORAGE
// ============================================

function normalizeApplication(value: unknown): Application | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const item = value as Record<string, unknown>;

  if (
    typeof item.id !== "number" ||
    typeof item.company !== "string" ||
    typeof item.role !== "string" ||
    typeof item.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
    !STATUSES.includes(item.status as ApplicationStatus)
  ) {
    return null;
  }

  return {
    id: item.id,
    company: item.company,
    role: item.role,
    date: item.date,
    status: item.status as ApplicationStatus,
    jobUrl: typeof item.jobUrl === "string" ? item.jobUrl : "",
    location: typeof item.location === "string" ? item.location : "",
    salary: typeof item.salary === "string" ? item.salary : "",
    interviewDate:
      typeof item.interviewDate === "string" ? item.interviewDate : "",
    notes: typeof item.notes === "string" ? item.notes : "",
  };
}

function loadApplications(): Application[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return DEFAULT_APPLICATIONS;
    }

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return DEFAULT_APPLICATIONS;
    }

    return parsed
      .map(normalizeApplication)
      .filter((item): item is Application => item !== null);
  } catch (error) {
    console.error("Could not load applications:", error);
    return DEFAULT_APPLICATIONS;
  }
}

// ============================================
// MAIN APP
// ============================================

function App() {
  // Application data
  const [applications, setApplications] = useState<Application[]>(
    loadApplications
  );

  // Navigation
  const [activePage, setActivePage] = useState<Page>("Overview");

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  // Add and edit modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<FormData>({
    ...EMPTY_FORM,
    date: getTodayDate(),
  });

  // Application details modal
  const [selectedApplication, setSelectedApplication] =
    useState<Application | null>(null);

  // Calendar state
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();

    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedCalendarDate, setSelectedCalendarDate] =
    useState(getTodayDate);

  // ==========================================
  // SAVE DATA
  // ==========================================

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch (error) {
      console.error("Could not save applications:", error);
    }
  }, [applications]);

  // ==========================================
  // DASHBOARD CALCULATIONS
  // ==========================================

  const inProgress = applications.filter((application) =>
    ["Applied", "Assessment", "Interview"].includes(application.status)
  ).length;

  const interviews = applications.filter(
    (application) => application.status === "Interview"
  ).length;

  const offers = applications.filter(
    (application) => application.status === "Offer"
  ).length;

  // ==========================================
  // APPLICATION SEARCH AND FILTER
  // ==========================================

  const filteredApplications = applications
    .filter((application) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        application.company.toLowerCase().includes(query) ||
        application.role.toLowerCase().includes(query) ||
        application.location.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All statuses" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const comparison = a.date.localeCompare(b.date);

      return sortOrder === "newest" ? -comparison : comparison;
    });

  // ==========================================
  // INTERVIEW CALCULATIONS
  // ==========================================

  const today = getTodayDate();

  const applicationsWithInterviews = applications
    .filter((application) => application.interviewDate)
    .sort((a, b) =>
      a.interviewDate.localeCompare(b.interviewDate)
    );

  const upcomingInterviews = applicationsWithInterviews.filter(
    (application) => application.interviewDate >= today
  );

  const pastInterviews = applicationsWithInterviews.filter(
    (application) => application.interviewDate < today
  );

  const calendarDays = getCalendarDays(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth()
  );

  const interviewDates = new Set(
    applicationsWithInterviews.map(
      (application) => application.interviewDate
    )
  );

  const selectedDateInterviews = applicationsWithInterviews.filter(
    (application) =>
      application.interviewDate === selectedCalendarDate
  );

  const monthLabel = calendarMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // ==========================================
  // FORM HANDLERS
  // ==========================================

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddModal() {
    setEditingId(null);

    setFormData({
      ...EMPTY_FORM,
      date: getTodayDate(),
    });

    setIsFormOpen(true);
  }

  function openEditModal(application: Application) {
    setEditingId(application.id);

    setFormData({
      company: application.company,
      role: application.role,
      date: application.date,
      status: application.status,
      jobUrl: application.jobUrl,
      location: application.location,
      salary: application.salary,
      interviewDate: application.interviewDate,
      notes: application.notes,
    });

    setSelectedApplication(null);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);

    setFormData({
      ...EMPTY_FORM,
      date: getTodayDate(),
    });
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
            ? {
                ...formData,
                company,
                role,
                id: editingId,
              }
            : application
        )
      );
    } else {
      const newApplication: Application = {
        ...formData,
        company,
        role,
        id: Date.now(),
      };

      setApplications((previous) => [
        newApplication,
        ...previous,
      ]);
    }

    closeForm();
  }

  function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    setApplications((previous) =>
      previous.filter((application) => application.id !== id)
    );

    setSelectedApplication(null);
  }

  // ==========================================
  // STATUS DISPLAY
  // ==========================================

  function renderStatus(status: ApplicationStatus) {
    const className = status.toLowerCase().replace(/\s+/g, "-");

    return (
      <span className={`status status-${className}`}>
        <span className="status-dot" />
        {status}
      </span>
    );
  }

  // ==========================================
  // APPLICATION TABLE
  // ==========================================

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
                <td className="company-name">
                  {application.company}
                </td>

                <td>{application.role}</td>

                <td>{formatDate(application.date)}</td>

                <td>{renderStatus(application.status)}</td>

                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="action-button"
                      onClick={() =>
                        setSelectedApplication(application)
                      }
                    >
                      View
                    </button>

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

  // ==========================================
  // UPCOMING INTERVIEW ROW
  // ==========================================

  function renderInterviewRow(application: Application) {
    const interviewDate = new Date(
      `${application.interviewDate}T12:00:00`
    );

    return (
      <button
        key={application.id}
        type="button"
        className="interview-row"
        onClick={() => setSelectedApplication(application)}
      >
        <div className="interview-date">
          <strong>{interviewDate.getDate()}</strong>

          <span>
            {interviewDate.toLocaleDateString("en-US", {
              month: "short",
            })}
          </span>
        </div>

        <div className="interview-info">
          <strong>{application.company}</strong>
          <span>{application.role}</span>
        </div>

        <span className="interview-arrow">→</span>
      </button>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="app-layout">
      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">A</span>
          <span>applytrack</span>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav className="navigation">
          {(
            ["Overview", "Applications", "Calendar"] as Page[]
          ).map((page) => (
            <button
              key={page}
              type="button"
              className={`nav-item ${
                activePage === page ? "active" : ""
              }`}
              onClick={() => setActivePage(page)}
            >
              <span>
                {page === "Overview"
                  ? "▦"
                  : page === "Applications"
                    ? "☷"
                    : "▦"}
              </span>

              {page}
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

      {/* MAIN CONTENT */}

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <button
            className="avatar"
            type="button"
            aria-label="User profile"
          >
            U
          </button>
        </header>

        <section className="page-content">

          {/* =================================
              OVERVIEW PAGE
          ================================= */}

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

              {/* UPCOMING INTERVIEWS */}

              <section className="interviews-section">
                <div className="section-heading">
                  <div>
                    <h2>Upcoming interviews</h2>
                    <p>Your next scheduled interviews.</p>
                  </div>

                  <button
                    className="text-button"
                    type="button"
                    onClick={() => setActivePage("Calendar")}
                  >
                    View calendar →
                  </button>
                </div>

                {upcomingInterviews.length === 0 ? (
                  <div className="interview-empty">
                    No upcoming interviews scheduled.
                  </div>
                ) : (
                  <div className="interview-list">
                    {upcomingInterviews
                      .slice(0, 3)
                      .map(renderInterviewRow)}
                  </div>
                )}
              </section>

              {/* RECENT APPLICATIONS */}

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
                    .sort((a, b) =>
                      b.date.localeCompare(a.date)
                    )
                    .slice(0, 5)
                )}
              </section>
            </>

          ) : activePage === "Applications" ? (

            /* =================================
               APPLICATIONS PAGE
            ================================= */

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
                    placeholder="Search company, role or location..."
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                  />
                </div>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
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

          ) : (

            /* =================================
               CALENDAR PAGE
            ================================= */

            <section className="calendar-page">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">INTERVIEW SCHEDULE</p>
                  <h1>Interview calendar</h1>

                  <p className="subtitle">
                    Keep track of your upcoming interviews and past meetings.
                  </p>
                </div>
              </div>

              <div className="calendar-layout">

                {/* MONTHLY CALENDAR */}

                <div className="calendar-panel">
                  <div className="calendar-header">
                    <h2>{monthLabel}</h2>

                    <div className="calendar-navigation">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(
                            new Date(
                              calendarMonth.getFullYear(),
                              calendarMonth.getMonth() - 1,
                              1
                            )
                          )
                        }
                        aria-label="Previous month"
                      >
                        ←
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const current = new Date();

                          setCalendarMonth(
                            new Date(
                              current.getFullYear(),
                              current.getMonth(),
                              1
                            )
                          );

                          setSelectedCalendarDate(getTodayDate());
                        }}
                      >
                        Today
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(
                            new Date(
                              calendarMonth.getFullYear(),
                              calendarMonth.getMonth() + 1,
                              1
                            )
                          )
                        }
                        aria-label="Next month"
                      >
                        →
                      </button>
                    </div>
                  </div>

                  <div className="calendar-grid">
                    {[
                      "Sun",
                      "Mon",
                      "Tue",
                      "Wed",
                      "Thu",
                      "Fri",
                      "Sat",
                    ].map((day) => (
                      <div
                        key={day}
                        className="calendar-weekday"
                      >
                        {day}
                      </div>
                    ))}

                    {calendarDays.map((date, index) => {
                      if (!date) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="calendar-day empty-day"
                          />
                        );
                      }

                      const hasInterview =
                        interviewDates.has(date);

                      const isToday = date === today;

                      const isSelected =
                        date === selectedCalendarDate;

                      return (
                        <button
                          key={date}
                          type="button"
                          className={`calendar-day ${
                            isToday ? "today" : ""
                          } ${
                            isSelected ? "selected" : ""
                          } ${
                            hasInterview ? "has-interview" : ""
                          }`}
                          onClick={() =>
                            setSelectedCalendarDate(date)
                          }
                        >
                          <span>{Number(date.split("-")[2])}</span>

                          {hasInterview && (
                            <span className="calendar-dot" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="calendar-legend">
                    <span className="legend-dot" />
                    Scheduled interview
                  </div>
                </div>

                {/* SELECTED DATE */}

                <div className="calendar-side-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Selected date</h2>
                      <p>{formatDate(selectedCalendarDate)}</p>
                    </div>
                  </div>

                  {selectedDateInterviews.length === 0 ? (
                    <div className="interview-empty">
                      No interviews on this date.
                    </div>
                  ) : (
                    <div className="interview-list">
                      {selectedDateInterviews.map(
                        (application) => (
                          <button
                            key={application.id}
                            type="button"
                            className="interview-row"
                            onClick={() =>
                              setSelectedApplication(application)
                            }
                          >
                            <div className="interview-info">
                              <strong>{application.company}</strong>
                              <span>{application.role}</span>
                              <span>{application.status}</span>
                            </div>

                            <span className="interview-arrow">
                              →
                            </span>
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* UPCOMING INTERVIEWS */}

              <section className="interviews-section">
                <div className="section-heading">
                  <div>
                    <h2>Upcoming interviews</h2>
                    <p>
                      {upcomingInterviews.length} scheduled interviews
                    </p>
                  </div>
                </div>

                {upcomingInterviews.length === 0 ? (
                  <div className="interview-empty">
                    No upcoming interviews. Add an interview date to an application.
                  </div>
                ) : (
                  <div className="interview-list">
                    {upcomingInterviews.map(renderInterviewRow)}
                  </div>
                )}
              </section>

              {/* PAST INTERVIEWS */}

              <section className="interviews-section">
                <div className="section-heading">
                  <div>
                    <h2>Past interviews</h2>
                    <p>
                      {pastInterviews.length} recorded past interview dates
                    </p>
                  </div>
                </div>

                {pastInterviews.length === 0 ? (
                  <div className="interview-empty">
                    No past interviews recorded.
                  </div>
                ) : (
                  <div className="interview-list">
                    {[...pastInterviews]
                      .reverse()
                      .map(renderInterviewRow)}
                  </div>
                )}
              </section>
            </section>
          )}

          <p className="footer-note">
            Your application data is currently stored in this browser.
          </p>
        </section>
      </main>

      {/* ======================================
          ADD / EDIT APPLICATION MODAL
      ====================================== */}

      {isFormOpen && (
        <div
          className="modal-overlay"
          onClick={closeForm}
        >
          <div
            className="modal application-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  {editingId !== null
                    ? "UPDATE OPPORTUNITY"
                    : "NEW OPPORTUNITY"}
                </p>

                <h2 id="form-title">
                  {editingId !== null
                    ? "Edit application"
                    : "Add application"}
                </h2>

                <p>Keep your job search information up to date.</p>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={closeForm}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">

                <div className="form-field">
                  <label htmlFor="company">Company name *</label>

                  <input
                    id="company"
                    name="company"
                    placeholder="e.g. Google"
                    value={formData.company}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="role">Job role *</label>

                  <input
                    id="role"
                    name="role"
                    placeholder="e.g. Frontend Developer"
                    value={formData.role}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="date">Application date *</label>

                  <input
                    id="date"
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field">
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
                </div>

                <div className="form-field">
                  <label htmlFor="location">Job location</label>

                  <input
                    id="location"
                    name="location"
                    placeholder="e.g. Remote, Noida"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="salary">Salary / stipend</label>

                  <input
                    id="salary"
                    name="salary"
                    placeholder="e.g. ₹25,000/month"
                    value={formData.salary}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field full-width">
                  <label htmlFor="jobUrl">Job listing URL</label>

                  <input
                    id="jobUrl"
                    name="jobUrl"
                    type="url"
                    placeholder="https://company.com/careers/job"
                    value={formData.jobUrl}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field full-width">
                  <label htmlFor="interviewDate">
                    Interview date
                  </label>

                  <input
                    id="interviewDate"
                    name="interviewDate"
                    type="date"
                    value={formData.interviewDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field full-width">
                  <label htmlFor="notes">Notes</label>

                  <textarea
                    id="notes"
                    name="notes"
                    rows={3}
                    placeholder="Recruiter details, interview preparation, follow-up..."
                    value={formData.notes}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                >
                  {editingId !== null
                    ? "Save changes"
                    : "Save application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================
          APPLICATION DETAILS MODAL
      ====================================== */}

      {selectedApplication && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            className="modal details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">APPLICATION DETAILS</p>

                <h2 id="details-title">
                  {selectedApplication.company}
                </h2>

                <p>{selectedApplication.role}</p>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="details-status">
              {renderStatus(selectedApplication.status)}
            </div>

            <div className="details-grid">
              <DetailItem
                label="Application date"
                value={formatDate(selectedApplication.date)}
              />

              <DetailItem
                label="Location"
                value={selectedApplication.location}
              />

              <DetailItem
                label="Salary / stipend"
                value={selectedApplication.salary}
              />

              <DetailItem
                label="Interview date"
                value={
                  selectedApplication.interviewDate
                    ? formatDate(selectedApplication.interviewDate)
                    : ""
                }
              />
            </div>

            <div className="detail-block">
              <span>Job listing</span>

              {selectedApplication.jobUrl ? (
                <a
                  href={selectedApplication.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open job listing ↗
                </a>
              ) : (
                <p>Not provided</p>
              )}
            </div>

            <div className="detail-block">
              <span>Notes</span>

              <p>
                {selectedApplication.notes || "No notes added."}
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="cancel-button"
                type="button"
                onClick={() =>
                  handleDelete(selectedApplication.id)
                }
              >
                Delete
              </button>

              <button
                className="primary-button"
                type="button"
                onClick={() =>
                  openEditModal(selectedApplication)
                }
              >
                Edit application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// REUSABLE COMPONENTS
// ============================================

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

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{value || "Not specified"}</strong>
    </div>
  );
}

export default App;
