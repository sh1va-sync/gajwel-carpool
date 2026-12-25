import { ArrowLeft, CheckCircle2, CircleHelp, MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { nav } from "../shared/model";
import { SearchFilters } from "../search/search-filters";
import { Logo } from "../shared/ui";
import type { WayfareController } from "../use-wayfare-controller";

type ShellProps = Pick<WayfareController,
  "screen" | "locations" | "navActive" | "unread" | "isRoot" | "title" |
  "busy" | "back" | "contentRef" | "formError" | "filters" | "setFilters" |
  "filterTime" | "setFilterTime" | "filterPrice" | "setFilterPrice" |
  "searchResults" | "toast"
> & { children: ReactNode; startTour?: () => void };

const helpLinkClass = "flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold hover:bg-white/15 lg:hover:bg-zinc-100";

export function AppShell({
  screen, locations, navActive, unread, isRoot, title, busy, back,
  contentRef, formError, filters, setFilters, filterTime, setFilterTime,
  filterPrice, setFilterPrice, searchResults, toast, startTour, children,
}: ShellProps) {
  const pageTitle = title[screen] || "Carpool";
  const wide = screen === "find" || screen === "ride" || screen === "my-rides";

  return (
    <div className="min-h-dvh bg-zinc-100 text-zinc-950 lg:pl-60">
      <a className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:bg-white focus:p-3" href="#main-content">
        Skip to content
      </a>
      <datalist id="ride-locations">
        {locations.map((location) => <option key={location} value={location} />)}
      </datalist>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#121b2b] px-4 py-6 text-white lg:flex">
        <div className="px-2"><Logo /></div>
        <nav className="mt-9 grid gap-1" aria-label="Main navigation">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href} href={href} aria-current={navActive(href) ? "page" : undefined}
              className="flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-semibold text-zinc-300 hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white"
            >
              <Icon size={19} />
              {label}
              {href === "/alerts" && unread > 0 && (
                <span className="ml-auto rounded-sm bg-amber-400 px-1.5 text-xs font-bold text-zinc-950" aria-label={`${unread} unread notifications`}>
                  {Math.min(99, unread)}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2 border-t border-white/15 px-2 pt-5 text-sm text-zinc-300">
          <MapPin size={17} /> Gajwel, Telangana
        </div>
      </aside>

      <header className="relative z-20 border-b border-white/10 bg-[#121b2b] pt-[env(safe-area-inset-top)] text-white lg:border-zinc-300 lg:bg-white lg:pt-0 lg:text-zinc-950">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
          {screen === "find" ? (
            <>
              <div className="lg:hidden"><Logo /></div>
              <span className="hidden text-sm font-semibold lg:inline">{pageTitle}</span>
            </>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              {(!isRoot || screen === "my-rides") && (
                <button type="button" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-md hover:bg-white/15 lg:hover:bg-zinc-100" aria-label="Go back" onClick={back}>
                  <ArrowLeft size={21} />
                </button>
              )}
              <span className="truncate text-sm font-semibold">{pageTitle}</span>
            </div>
          )}
          {busy && <span className={screen === "find" ? "sr-only" : "shrink-0 text-xs"} role="status">Working…</span>}
          {screen === "find" && (
            startTour ? (
              <button type="button" onClick={startTour} className={helpLinkClass}>
                <CircleHelp size={18} className="text-amber-400 lg:text-amber-800" aria-hidden="true" /> How to use
              </button>
            ) : (
              <Link href="/help" className={helpLinkClass}>
                <CircleHelp size={18} className="text-amber-400 lg:text-amber-800" aria-hidden="true" /> How to use
              </Link>
            )
          )}
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        ref={contentRef}
        className={`mx-auto grid min-w-0 content-start gap-4 px-4 pt-5 sm:gap-6 sm:px-8 sm:pt-8 ${wide ? "max-w-6xl" : "max-w-3xl"} ${isRoot ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10" : "pb-[max(1rem,env(safe-area-inset-bottom))]"}`}
      >
        {formError && (
          <div className="rounded-md border border-red-800 bg-white px-4 py-3 text-sm font-semibold text-red-800" role="alert">
            {formError}
          </div>
        )}
        {children}
      </main>

      {isRoot && (
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-zinc-300 bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main navigation">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              href={href} key={href}
              className="group flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 border-t-2 border-transparent px-1 text-zinc-600 hover:text-zinc-950 aria-[current=page]:border-[#121b2b] aria-[current=page]:text-[#121b2b]"
              aria-current={navActive(href) ? "page" : undefined}
            >
              <span className={`relative grid h-7 w-10 place-items-center ${href === "/offer" ? "rounded-md bg-amber-400 text-[#121b2b]" : ""}`}>
                <Icon size={20} />
                {href === "/alerts" && unread > 0 && (
                  <span className="absolute top-0 right-1 size-2.5 rounded-full border border-white bg-amber-600" aria-label={`${unread} unread notifications`} />
                )}
              </span>
              <span className="truncate text-[11px] leading-tight font-semibold">{label}</span>
            </Link>
          ))}
        </nav>
      )}

      <SearchFilters {...{ filters, setFilters, filterTime, setFilterTime, filterPrice, setFilterPrice, searchResults }} />
      {toast && (
        <div className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 z-40 flex items-center gap-3 rounded-md bg-[#121b2b] p-4 text-sm font-semibold text-white shadow-lg sm:left-auto lg:bottom-5" role="status">
          <CheckCircle2 size={19} className="shrink-0 text-amber-400" /> {toast}
        </div>
      )}
    </div>
  );
}
