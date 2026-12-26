import { Footer } from "@/components/Footer";
import { earnsCommission } from "@/lib/shops";

export const metadata = { title: "Privacy – PickMyPhone", description: "What PickMyPhone saves when you use the quiz, and what stays in your browser." };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 text-2xl font-semibold">{children}</h2>;

export default function Privacy() {
  return (
    <>
      <article className="mx-auto max-w-2xl px-4 pt-10 leading-relaxed sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">Privacy</h1>
        <p className="mt-4 text-lg text-muted">You can use PickMyPhone without an account. We don&apos;t ask for your name, phone number or email.</p>
        <H>What we save</H>
        <p className="mt-3">Each time we work out your matches, our server saves your quiz answers, the note you typed if you wrote one, your deal breakers, the phones we suggested, and the time. We use this to improve the recommendations. It isn&apos;t linked to a name or an account, so please leave personal details out of the note.</p>
        <H>What stays in your browser</H>
        <p className="mt-3">Your answers, your comparison list and your light or dark theme are kept in your browser so they are there when you come back. Clearing this site&apos;s data in your browser removes them.</p>
        <H>Shared links</H>
        <p className="mt-3">When you share your results, your answers and note are inside the link itself. Anyone who has the link can see them.</p>
        <H>Shops</H>
        <p className="mt-3">Links to Amazon and Flipkart open those sites, which have their own privacy policies. {earnsCommission ? "They can tell that you came from PickMyPhone, and we may earn a commission if you buy." : "We don't earn anything from them."}</p>
      </article>
      <Footer />
    </>
  );
}
