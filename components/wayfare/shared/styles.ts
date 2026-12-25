export const panelClass = "min-w-0 rounded-lg border border-zinc-300 bg-white p-4 sm:p-5";

export const controlClass =
  "block min-h-12 w-full min-w-0 rounded-md border border-zinc-400 bg-white px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-500 [&[readonly]]:bg-zinc-100 focus-visible:border-[#121b2b]";

export const buttonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-3.5 py-2 text-center text-sm font-semibold motion-safe:transition-colors [&>svg]:shrink-0";

export const buttonVariants = {
  primary: "bg-amber-400 text-[#121b2b] hover:bg-amber-300",
  outline: "border border-zinc-400 bg-white text-[#121b2b] hover:bg-zinc-100",
  soft: "bg-zinc-200 text-[#121b2b] hover:bg-zinc-300",
  teal: "bg-[#121b2b] text-white hover:bg-slate-700",
  danger: "bg-red-800 text-white hover:bg-red-900",
};
