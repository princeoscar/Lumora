import type { ReactNode } from "react";

import { LumoraLogo } from "@/components/branding/lumora-logo";

type AuthShellProps = {
  children: ReactNode;
  subtitle: string;
};

export function AuthShell({ children, subtitle }: AuthShellProps) {
  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-[#f8f6fa] lg:grid lg:min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative flex min-h-[300px] flex-col justify-between overflow-hidden px-7 py-7 sm:min-h-[360px] sm:px-12 sm:py-10 lg:min-h-dvh lg:px-14 lg:py-12 xl:px-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/lumora-auth-editorial.jpg')",
          }}
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#160b20]/65 via-[#190d27]/35 to-[#100817]/90"
        />

        <div className="relative z-10">
          <LumoraLogo size="lg" className="text-white" />
        </div>

        <div className="relative z-10 my-8 max-w-xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-[#e7c47b]">
            Meaningful connections
          </p>

          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
            Love deserves
            <span className="mt-2 block font-serif italic text-[#e7c47b]">
              intention.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-white/80 sm:text-base">
            {subtitle}
          </p>

          <div className="mt-8 flex items-center gap-3">
            <span className="h-px w-12 bg-[#e7c47b]" />
            <span className="text-xs tracking-wide text-white/70">
              Begin something beautiful.
            </span>
          </div>
        </div>

        <p className="relative z-10 text-xs tracking-wide text-white/60">
          Meaningful connections. Beautiful beginnings.
        </p>
      </section>

      <section className="flex min-w-0 items-center justify-center bg-[#f8f6fa] px-5 py-8 sm:px-10 sm:py-12 lg:min-h-dvh lg:px-12 lg:py-10 xl:px-16">
        <div className="w-full max-w-[420px] min-w-0">{children}</div>
      </section>
    </main>
  );
}
