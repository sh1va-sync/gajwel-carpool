import { controlClass } from "../shared/styles";
import {
  type FormEvent
} from "react";
import { api } from "../../../lib/client-api";
import {
  type Profile
} from "../../../lib/types";
import { PushSettings } from "./push-settings";
import { Button, Card, Field, Heading } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function SettingsScreen({
  mutate,
  profile,
  setToast,
  go,
  setProfile,
  busy
}: Pick<WayfareController,
  "mutate" |
  "profile" |
  "setToast" |
  "go" |
  "setProfile" |
  "busy"
>) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void mutate(
      () =>
        api<{ profile: Profile }>("profile", "PATCH", {
          name: profile.name,
          phone: profile.phone,
          notifications: profile.notifications,
        }),
      () => {
        setToast("Profile saved");
        go("/profile");
      },
    );
  };
  return (
    <>
      <Heading
        title="Settings"
        description="Update your profile and preferences."
      />
      <form onSubmit={submit} className="grid min-w-0 content-start gap-4">
        <Card>
          <h2>Personal details</h2>
          <Field label="Full name">
            <input
              className={controlClass}
              value={profile.name}
              autoComplete="name"
              required
              maxLength={100}
              onChange={(e) =>
                setProfile({ ...profile, name: e.target.value })
              }
            />
          </Field>
          <Field label="Email">
            <input className={controlClass} type="email" value={profile.email} readOnly />
            <small>Your email is your sign-in address.</small>
          </Field>
          <Field label="Phone">
            <input
              className={controlClass}
              type="tel"
              placeholder="+91 98765 43210"
              value={profile.phone}
              autoComplete="tel"
              maxLength={32}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
            />
          </Field>
        </Card>
        <Card>
          <h2>Notifications</h2>
          <label className="flex min-h-12 items-center justify-between gap-3 text-sm font-semibold [&>input]:size-5 [&>input]:shrink-0 [&>input]:accent-[#121b2b]">
            Ride updates
            <input
              type="checkbox"
              checked={profile.notifications}
              onChange={(e) =>
                setProfile({ ...profile, notifications: e.target.checked })
              }
            />
          </label>
          <small>Updates are available in your Alerts tab.</small>
        </Card>
        <Card>
          <PushSettings notifications={profile.notifications} />
        </Card>
        <Button disabled={busy || !profile.name.trim()} type="submit">
          {busy ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </>
  );
}
