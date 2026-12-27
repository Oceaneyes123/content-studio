"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Archive, AudioLines, BookOpen, CalendarDays, ChartNoAxesColumn, ChevronDown, CircleCheck, Clapperboard, Cpu, Film, Inbox, Layers, ListTodo, Menu, Moon, PanelLeftClose, PanelLeftOpen, Plus, Scissors, Search, Settings, Sun, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SearchSuggestions } from "./search-suggestions";
import { useShellState } from "./shell-state";

const workspace = [
  ["/", "Overview", Layers], ["/ideas", "Idea Inbox", Inbox], ["/productions", "Productions", Film],
  ["/analytics", "Analytics", ChartNoAxesColumn],
  ["/clipping", "Clipping Studio", Scissors],
  ["/resources/approvals", "Approvals", CircleCheck, "P1"], ["/resources/calendar", "Publishing Calendar", CalendarDays, "P5"],
] as const;
const resources = [
  ["/resources/skills", "Skills Library", BookOpen, "P1"], ["/engines", "Animation Engines", Cpu],
  ["/resources/voice", "Voice Studio", AudioLines, "P2"], ["/resources/assets", "Asset Library", Archive, "P5"],
] as const;
const system = [
  ["/resources/jobs", "Job Queue", ListTodo, "P4"], ["/activity", "Activity Logs", Activity], ["/settings", "Settings", Settings],
] as const;

type NavItem = readonly [string, string, typeof Layers, string?];

type ShellProps = { channels: { id: string; name: string; color: string }[]; children: ReactNode };

export function Shell(props: ShellProps) {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}><WorkspaceShell {...props} /></QueryClientProvider>;
}

function WorkspaceShell({ channels, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, channelsOpen, toggleSidebar, toggleChannels } = useShellState();
  const [mobilePath, setMobilePath] = useState("");
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const closeDrawer = () => drawer.current?.close();
  const showPalette = () => {
    closeDrawer();
    setQuery("");
    dialog.current?.showModal();
  };

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        drawer.current?.close();
        dialog.current?.showModal();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  function navItem([href, label, Icon, phase]: NavItem, exact = false) {
    return <Link prefetch={false} key={href} onClick={closeDrawer} href={href} title={label} aria-current={(exact ? pathname === href : active(href)) ? "page" : undefined}>
      <Icon size={16} aria-hidden /><span>{label}</span>{phase && <small className="nav-phase" title={`Available in ${phase}`}>{phase}</small>}
    </Link>;
  }

  const navigation = <nav aria-label="Main navigation" className="rail-nav">
    <div className="nav-group"><p>Workspace</p>{workspace.map((item) => navItem(item))}</div>
    <div className="nav-group">
      <button className="group-toggle" onClick={toggleChannels} aria-expanded={channelsOpen}>Channels <ChevronDown size={13} aria-hidden /></button>
      {navItem(["/channels", "All Channels", Layers], true)}
      {channelsOpen && <div className="channel-nav">{channels.map((channel) => <Link prefetch={false} key={channel.id} onClick={closeDrawer} href={`/channels/${channel.id}`} title={channel.name} aria-current={pathname === `/channels/${channel.id}` ? "page" : undefined}>
        <i style={{ backgroundColor: channel.color }} aria-hidden /><span>{channel.name}</span>
      </Link>)}</div>}
      {navItem(["/channels/new", "Add Channel", Plus])}
    </div>
    <div className="nav-group"><p>Resources</p>{resources.map((item) => navItem(item))}</div>
    <div className="nav-group"><p>System</p>{system.map((item) => navItem(item))}</div>
  </nav>;
  const current = [...workspace, ...resources, ...system].find(([href]) => active(href));
  const currentLabel = current?.[1] ?? (pathname.startsWith("/channels") ? "Channels" : "Search");
  const shortcuts = [
    ["/ideas/new", "Capture idea"], ["/productions/new", "Create production"],
    ["/clipping/campaigns/new", "New clipping campaign"], ["/clipping/sources/new", "Ingest source video"],
    ["/clipping/clips", "Open clip review queue"], ["/clipping/submissions", "Log campaign payout"],
    ...workspace.map(([href, label]) => [href, label]), ...resources.map(([href, label]) => [href, label]),
    ...channels.map(({ id, name }) => [`/channels/${id}`, name]),
  ].filter(([, label]) => label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 12);
  const brand = <Link href="/" onClick={closeDrawer} className="brand"><span className="brand-icon"><Clapperboard size={17} aria-hidden /></span><span>Content Studio</span></Link>;
  return <div className={`app-shell ${collapsed ? "rail-collapsed" : ""}`}>
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="rail"><div className="rail-brand">{brand}</div>
      {navigation}
      <div className="rail-footer"><span className="local-dot" /> <span>Local workspace</span></div>
    </aside>
    <dialog className="mobile-drawer" ref={drawer} onClick={(event) => { if (event.target === drawer.current) closeDrawer(); }} aria-label="Navigation">
      <div className="drawer-body" key={mobilePath}><div className="rail-brand">{brand}<button className="icon-button" onClick={closeDrawer} aria-label="Close menu"><X size={19} /></button></div>{navigation}</div>
    </dialog>
    <div className="app-main">
      <header className="topbar">
        <button className="icon-button desktop-toggle" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={toggleSidebar}>{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>
        <button className="icon-button mobile-toggle" aria-label="Open menu" onClick={() => { setMobilePath(pathname); drawer.current?.showModal(); }}><Menu size={20} /></button>
        <span className="topbar-location">{currentLabel}</span>
        <div className="topbar-tools">
          <button className="search-button" onClick={showPalette} aria-label="Open workspace search" aria-keyshortcuts="Control+K Meta+K"><Search size={15} aria-hidden /><span>Search</span><kbd>Ctrl K</kbd></button>
          <button className="icon-button theme-toggle" aria-label="Toggle theme" onClick={() => {
            const next = document.documentElement.dataset.theme !== "light";
            document.documentElement.dataset.theme = next ? "light" : "dark";
            localStorage.setItem("studio-theme", next ? "light" : "dark");
          }}><Sun size={17} className="theme-sun" /><Moon size={17} className="theme-moon" /></button>
        </div>
      </header>
      <main className="page" id="main" tabIndex={-1}>{children}</main>
    </div>
    <dialog className="palette" ref={dialog} aria-label="Command palette" onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="palette-body">
        <form className="palette-search" onSubmit={(event) => {
          event.preventDefault();
          if (!query.trim()) return;
          dialog.current?.close();
          router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        }}>
          <Search size={18} aria-hidden />
          <input type="search" aria-label="Search workspace" placeholder="Search pages and records" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
          <button type="submit" className="button" disabled={!query.trim()}>Search</button>
          <button type="button" className="icon-button" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={17} /></button>
        </form>
        <div className="palette-results">
          {shortcuts.map(([href, label]) => <Link href={href} key={href} onClick={() => dialog.current?.close()}>{label}</Link>)}
          <SearchSuggestions query={query} onSelect={() => dialog.current?.close()} />
        </div>
      </div>
    </dialog>
  </div>;
}
