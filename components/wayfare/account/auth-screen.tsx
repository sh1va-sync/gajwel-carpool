import { controlClass } from "../shared/styles";
import {
  ArrowRight,
  Lock,
  Mail,
  Phone
} from "lucide-react";
import Link from "next/link";
import {
  type FormEvent
} from "react";
import { Button, Field, Heading, Logo } from "../shared/ui";

import type { WayfareController } from "../use-wayfare-controller";

export function AuthScreen({
  screen,
  go,
  submitAuth,
  authName,
  authEmail,
  authPassword,
  authPhone,
  setAuthPassword,
  setAuthName,
  setAuthPhone,
  setAuthEmail,
  busy
}: Pick<WayfareController,
  "screen" |
  "go" |
  "submitAuth" |
  "authName" |
  "authEmail" |
  "authPassword" |
  "authPhone" |
  "setAuthPassword" |
  "setAuthName" |
  "setAuthPhone" |
  "setAuthEmail" |
  "busy"
>) {
  if (screen === "welcome")
    return (
      <>
        <div className="grid justify-items-start gap-3 rounded-lg bg-[#121b2b] p-5 text-white sm:p-8 [&_p]:text-zinc-300">
          <Logo />
          <h1>Built for the shared road.</h1>
          <p>Find a seat, offer a ride, and make every mile count.</p>
        </div>
        <Button onClick={() => go("/login")}>Log in</Button>
        <Button variant="outline" onClick={() => go("/signup")}>
          Create account
        </Button>
        <Button variant="soft" onClick={() => go("/")}>
          Explore rides
        </Button>
      </>
    );
  const isSignup = screen === "signup";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    submitAuth(isSignup);
  };
  return (
    <>
      <Heading
        title={isSignup ? "Create your account" : "Welcome back"}
        description={
          isSignup
            ? "Join the shared road."
            : "Log in to your Gajwel-MindSpace carpool account."
        }
      />
      <form className="grid min-w-0 content-start gap-4" onSubmit={submit}>
        {isSignup && (
          <Field label="Full name">
            <input
              className={controlClass}
              value={authName}
              onChange={(e) => setAuthName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              required
              maxLength={100}
            />
          </Field>
        )}
        <Field label="Email address">
          <div className="relative min-w-0 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-3.5 [&>svg]:left-3 [&>svg]:size-5 [&>svg]:text-zinc-500 [&>input]:pl-10">
            <Mail />
            <input
              className={controlClass}
              type="email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              maxLength={254}
            />
          </div>
        </Field>
        <Field label="Password">
          <div className="relative min-w-0 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-3.5 [&>svg]:left-3 [&>svg]:size-5 [&>svg]:text-zinc-500 [&>input]:pl-10">
            <Lock />
            <input
              className={controlClass}
              type="password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? 12 : 1}
              maxLength={128}
            />
          </div>
          {isSignup && <small>Use at least 12 characters.</small>}
        </Field>
        {isSignup && (
          <Field label="Phone number · optional">
            <div className="relative min-w-0 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-3.5 [&>svg]:left-3 [&>svg]:size-5 [&>svg]:text-zinc-500 [&>input]:pl-10">
              <Phone />
              <input
                className={controlClass}
                type="tel"
                value={authPhone}
                onChange={(e) => setAuthPhone(e.target.value)}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                maxLength={32}
              />
            </div>
          </Field>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Please wait..." : isSignup ? "Create account" : "Log in"}{" "}
          <ArrowRight size={17} />
        </Button>
      </form>
      <Link className="w-fit py-2 text-sm font-semibold text-zinc-800 underline underline-offset-4" href={isSignup ? "/login" : "/signup"}>
        {isSignup
          ? "Already have an account? Log in"
          : "New to Gajwel-MindSpace carpool? Sign up"}
      </Link>
    </>
  );
}
