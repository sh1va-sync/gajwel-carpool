import { ArrowRight, CarFront, ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { buttonClass, buttonVariants } from "../shared/styles";
import { Card, Heading } from "../shared/ui";

const stepListClass = "grid list-decimal gap-3 pl-5 text-sm leading-relaxed text-zinc-700 marker:font-semibold marker:text-zinc-950 [&_strong]:text-zinc-950";
const inlineLinkClass = "font-semibold text-zinc-950 underline decoration-zinc-500 underline-offset-2 hover:decoration-zinc-950";

const commonQuestions = [
  {
    question: "What if I can't find a ride?",
    answer: "Check your date and seat count. Try a nearby pickup or drop-off point, or reset your filters to see more options.",
  },
  {
    question: "Where will I see booking updates?",
    answer: "Open Alerts for responses and cancellations. To see your current booking status, open My Trips.",
  },
  {
    question: "How do I cancel a request or booking?",
    answer: "Open My Trips, select Pending or Approved, then tap Cancel trip on the booking.",
  },
];

export function HelpScreen() {
  return (
    <>
      <Heading
        title="How to use the app"
        description="You can browse rides as a guest. Create an account or log in to request a seat or offer a ride."
      />

      <Card className="gap-4!">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Search size={19} aria-hidden="true" /> Find a ride
        </h2>
        <ol className={stepListClass}>
          <li>
            In <strong>Find</strong>, enter your starting point and destination, choose a date and
            seat count, then tap <strong>Search rides</strong>. Use <strong>Filters</strong> to narrow by time or price.
          </li>
          <li>
            Open a ride to check the stops, times, and price per seat. Tap <strong>Request seat</strong>,
            confirm where you’ll get in and out, and tap <strong>Send request</strong>.
          </li>
          <li>
            Track your request in <Link href="/trips" className={inlineLinkClass}>My Trips</Link>.
            {" "}<strong>Pending</strong> means the driver is still deciding. Once it’s <strong>Approved</strong>,
            you can call the driver to confirm pickup.
          </li>
        </ol>
        <Link href="/" className={`${buttonClass} ${buttonVariants.primary} sm:justify-self-start`}>
          Search rides <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Card>

      <Card className="gap-4!">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CarFront size={19} aria-hidden="true" /> Offer a ride
        </h2>
        <ol className={stepListClass}>
          <li>
            Tap <strong>Offer</strong>. Enter your starting point and destination,
            then add any stops where you can pick up passengers.
          </li>
          <li>
            Set the date and times. Add your vehicle, available seats, price per seat,
            and contact number. Review the details, then publish the ride.
          </li>
          <li>
            Go to <strong>Profile</strong> → <Link href="/my-rides" className={inlineLinkClass}>My rides</Link>.
            Open <strong>Review request</strong> to check the passenger’s stops and seat count before you approve or reject it.
          </li>
        </ol>
        <Link href="/offer" className={`${buttonClass} ${buttonVariants.outline} sm:justify-self-start`}>
          Offer a ride <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Card>

      <Card>
        <h2>Common questions</h2>
        <div className="divide-y divide-zinc-200">
          {commonQuestions.map(({ question, answer }) => (
            <details key={question} className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="shrink-0 group-open:rotate-180" size={17} aria-hidden="true" />
              </summary>
              <p className="pb-3 text-sm leading-relaxed text-zinc-700">{answer}</p>
            </details>
          ))}
        </div>
      </Card>
    </>
  );
}
