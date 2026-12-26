"use client";
import { ArrowRight } from "lucide-react";
import { Phone3D } from "./Phone3D";
import { MovingBorderLink } from "./ui/MovingBorder";

/** Opens the home page with a see-through 3D phone that stands for any phone, not a particular model. */
export function Hero() {
  return (
    <section className="relative isolate mx-auto -mt-16 max-w-[100rem] px-4 pb-14 pt-20 sm:px-6 xl:min-h-[min(100svh,56rem)] xl:pb-10">
      <h1 className="flex justify-center gap-[0.22em] whitespace-nowrap text-[clamp(3.4rem,15.2vw,8rem)] font-extrabold leading-none tracking-[-0.06em] xl:justify-between xl:pt-[14svh] xl:text-[min(11vw,11.5rem)]"><span>Your</span> <span>phone</span></h1>
      <div className="xl:absolute xl:inset-x-0 xl:bottom-6 xl:top-16">
        <Phone3D className="mx-auto -mt-7 h-[25rem] w-full max-w-md xl:mt-0 xl:h-full xl:max-w-lg" />
      </div>
      <div className="relative mx-auto mt-8 grid max-w-md gap-4 text-center xl:pointer-events-none xl:absolute xl:inset-x-6 xl:bottom-14 xl:mt-0 xl:max-w-6xl xl:grid-cols-[21.5rem_20rem] xl:items-end xl:justify-between xl:text-left">
        <p className="font-display text-2xl font-bold leading-tight sm:text-3xl">The phone you needed, without the research</p>
        <div className="xl:pointer-events-auto">
          <p className="text-muted">Answer a few plain questions. We score every phone against your answers and show you why each one fits.</p>
          <MovingBorderLink href="/quiz?new=1" className="mt-6">Find my phone <ArrowRight size={18} /></MovingBorderLink>
        </div>
      </div>
    </section>
  );
}
