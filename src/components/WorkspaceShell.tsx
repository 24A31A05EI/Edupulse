import { useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  ClipboardList,
  Compass,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type { DemoRole, EarlyWarningAlert, PageId, StudentRecord } from "../types/edupulse";

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

export function WorkspaceShell({
  activePage,
  onNavigate,
  demoRole,
  onChangeRole,
  alerts,
  students,
  openInterventionCount,
  onRunScan,
  onInspectStudent,
  children,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  demoRole: DemoRole;
  onChangeRole: (role: DemoRole) => void;
  alerts: EarlyWarningAlert[];
  students: StudentRecord[];
  openInterventionCount: number;
  onRunScan: () => void;
  onInspectStudent: (studentId: string) => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const pendingAlerts = alerts.filter(
    (a) => a.category !== "No Current Alert" && a.reviewStatus === "Pending Review"
  );
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const navItems: NavItem[] = [
    { id: "solution", label: "Pitch & User Journey", icon: BookOpen },
    { id: "dashboard", label: "Overview Dashboard", icon: LayoutDashboard },
    { id: "students", label: "Student Management", icon: Users },
    { id: "warnings", label: "Early Warning Detection", icon: AlertTriangle, badgeCount: pendingAlerts.length },
    { id: "insights", label: "Student Insights", icon: Compass },
    { id: "recommendations", label: "Support Recommendations", icon: Lightbulb },
    { id: "interventions", label: "Intervention Management", icon: ClipboardList, badgeCount: openInterventionCount },
    { id: "monitoring", label: "Progress Monitoring", icon: Activity },
    { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const pageTitles: Record<PageId, string> = {
    dashboard: "Overview Dashboard",
    students: "Student Management",
    warnings: "Early Warning Detection",
    insights: "Student Insights",
    recommendations: "Support Recommendations",
    interventions: "Intervention Management",
    monitoring: "Progress Monitoring",
    analytics: "Analytics & Reports",
    settings: "Settings",
    solution: "Pitch, Problem & User Journey",
  };

  const roleProfileMap: Record<DemoRole, { name: string; title: string; initials: string }> = {
    Administrator: { name: "Dr. Ananya Rao", title: "Demo Role · Administrator", initials: "AR" },
    "Faculty Mentor": { name: "Dr. Ananya Rao", title: "Demo Role · Faculty Mentor", initials: "AR" },
    "Student Support Staff": { name: "Meenakshi Sundaram", title: "Demo Role · Support Staff", initials: "MS" },
  };

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
    setNotifOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200 border-r border-slate-800">
      <div className="px-5 py-5 border-b border-slate-800">
        <button
          type="button"
          onClick={() => handleSelect("dashboard")}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
        >
          <span className="block font-display text-lg font-bold tracking-tight text-white">
            EduPulse
          </span>
          <span className="block text-xs text-slate-400 mt-0.5">
            From Early Signals to Timely Student Support
          </span>
        </button>
      </div>

      {/* Simulated Role Selector */}
      <div className="px-4 py-3 border-b border-slate-800">
        <label htmlFor="demo-role-select" className="block text-[11px] font-medium text-slate-400 mb-1.5">
          Simulated Demo Role
        </label>
        <select
          id="demo-role-select"
          value={demoRole}
          onChange={(e) => onChangeRole(e.target.value as DemoRole)}
          className="w-full px-2.5 py-1.5 text-xs bg-slate-900 text-slate-100 border border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Administrator">Administrator</option>
          <option value="Faculty Mentor">Faculty Mentor</option>
          <option value="Student Support Staff">Student Support Staff</option>
        </select>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-md transition-colors text-left ${
                active
                  ? "bg-blue-600/20 text-blue-300 font-semibold"
                  : "text-slate-300 hover:bg-slate-900 hover:text-white font-medium"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-400" : "text-slate-400"}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    active ? "text-blue-300" : "text-slate-400"
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3">
          {!avatarFailed && demoRole !== "Student Support Staff" ? (
            <img
              src="/src/assets/images/avatar_faculty_advisor_1797175309453.jpg"
              alt={roleProfileMap[demoRole].name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-blue-900 text-blue-200 flex items-center justify-center text-xs font-semibold shrink-0">
              {roleProfileMap[demoRole].initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{roleProfileMap[demoRole].name}</p>
            <p className="text-xs text-slate-400 truncate">{roleProfileMap[demoRole].title}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleSelect("dashboard")}
                className="text-slate-500 hover:text-slate-900 whitespace-nowrap"
              >
                EduPulse
              </button>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {pageTitles[activePage]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="View alert notifications"
              className="relative p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50"
            >
              <Bell className="w-4 h-4" />
              {pendingAlerts.length > 0 && (
                <span className="ml-1 text-xs font-mono tabular-nums font-semibold text-red-700">
                  {pendingAlerts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onRunScan}
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Generate Alerts
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    Pending Review Alerts ({pendingAlerts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {pendingAlerts.slice(0, 6).map((alert) => {
                    const st = studentMap.get(alert.studentId);
                    return (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onInspectStudent(alert.studentId);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            {st?.name ?? alert.studentId} ({alert.studentId})
                          </span>
                          <span className="text-red-700 font-medium">{alert.category}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{alert.explanation}</p>
                      </button>
                    );
                  })}
                  {pendingAlerts.length === 0 && (
                    <div className="p-4 text-xs text-slate-500 text-center">
                      No pending alerts require review.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
          {children}

          <footer className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-600 leading-relaxed">
              EduPulse identifies changes in available academic and engagement indicators to help authorized staff consider whether support may be needed. Alerts are not diagnoses or proof of a student&apos;s circumstances. Human review is essential.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
