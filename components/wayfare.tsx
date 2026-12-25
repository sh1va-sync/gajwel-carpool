"use client";

import { GuidedTour } from "./wayfare/onboarding/guided-tour";
import { AppShell } from "./wayfare/shell/app-shell";
import { ScreenContent } from "./wayfare/shell/screen-content";
import { useWayfareController } from "./wayfare/use-wayfare-controller";

export default function Wayfare({ initialDate }: { initialDate: string }) {
  const controller = useWayfareController(initialDate);
  const { tour, pathname, loggedIn } = controller;
  return (
    <>
      <AppShell
        screen={controller.screen}
        locations={controller.locations}
        navActive={controller.navActive}
        unread={controller.unread}
        isRoot={controller.isRoot}
        title={controller.title}
        busy={controller.busy}
        back={controller.back}
        contentRef={controller.contentRef}
        formError={controller.formError}
        filters={controller.filters}
        setFilters={controller.setFilters}
        filterTime={controller.filterTime}
        setFilterTime={controller.setFilterTime}
        filterPrice={controller.filterPrice}
        setFilterPrice={controller.setFilterPrice}
        searchResults={controller.searchResults}
        toast={controller.toast}
        startTour={loggedIn ? tour.start : undefined}
      >
        <ScreenContent controller={controller} />
      </AppShell>
      {tour.active && (
        <GuidedTour index={tour.active.index} pathname={pathname} move={tour.move} finish={tour.finish} />
      )}
    </>
  );
}
