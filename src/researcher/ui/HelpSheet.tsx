import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

function Term({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-3 py-2">
      <dt className="text-sm font-medium text-gray-950 dark:text-neutral-50">{name}</dt>
      <dd className="text-sm leading-relaxed text-gray-600 dark:text-neutral-300">{children}</dd>
    </div>
  );
}

function Block({ title, intro, children }: { title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <section className="border-t border-gray-100 py-5 first:border-t-0 first:pt-0 dark:border-neutral-800">
      <h3 className="text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-neutral-400">{title}</h3>
      {intro && <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-neutral-300">{intro}</p>}
      {children && <dl className="mt-1 divide-y divide-gray-50 dark:divide-neutral-900">{children}</dl>}
    </section>
  );
}

/** Plain-English guide to every term on the Researchers page. */
export function HelpSheet({ onClose }: { onClose: () => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  const close = useCallback(() => {
    setShown(false);
    setTimeout(onClose, 220);
  }, [onClose]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label="How to read this page">
      <button type="button" aria-label="Close guide" onClick={close} className={`absolute inset-0 cursor-default bg-gray-950/20 transition-opacity duration-200 dark:bg-black/40 ${shown ? "opacity-100" : "opacity-0"}`} />
      <div className={`relative flex h-full w-full max-w-[560px] flex-col bg-white shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none dark:bg-neutral-950 ${shown ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-gray-950 dark:text-neutral-50">How to read this page</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">What each lane, label and number means, and where it comes from.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-10">
          <Block title="The three views">
            <Term name="Activity">What changed on researchers&rsquo; profiles in the last 30 days: h-index rises, citation milestones, new institutions and topics, new papers, connections with investors, and who was just tracked. In this demo, everything except &ldquo;Tracked&rdquo; is sample data generated from each person&rsquo;s real numbers.</Term>
            <Term name="Discover">New researchers to review. Most are surfaced by our data provider, Evertrace, with why they surfaced (the Evertrace people in this demo are fictional). Use &ldquo;Add researcher&rdquo; to add someone you found yourself: search OpenAlex by name or paste an OpenAlex or ORCID link and the details fill in. Hit Track to move someone to the watchlist.</Term>
            <Term name="Watchlist">Everyone we follow: the ranked list, plus anyone tracked from Discover (marked &ldquo;Evertrace&rdquo; or &ldquo;Added&rdquo;, not ranked yet).</Term>
            <Term name="Added">When they joined the watchlist. For the ranked list, that&rsquo;s when the list was loaded into FirstSignal.</Term>
            <Term name="Updated">When anything on their profile last changed, going by the Activity feed (sample data in this demo). If nothing has changed, it&rsquo;s the date they were added.</Term>
          </Block>

          <Block
            title="What this list is"
            intro="AI researchers who have published from Singapore or Australia in the last two years: 500 per country. Their papers, citations and affiliations come from OpenAlex, an open database of research papers. Each person is placed in one lane and ranked against the others in that lane and country."
          />

          <Block title="Lanes" intro="Which group someone is ranked in. Each lane is ranked only against its own peers.">
            <Term name="Top builders">The 50 highest-ranked builders in each country. Builders are early- and mid-career researchers doing the hands-on work.</Term>
            <Term name="Builders">All other builders: early- and mid-career researchers, ranked after the top 50.</Term>
            <Term name="Industry labs">People whose local papers mostly (50% or more) come from a private company's AI lab, such as Sea AI Lab, Alibaba DAMO, ByteDance or Commonwealth Bank.</Term>
            <Term name="Gov labs">People whose local papers mostly come from a government lab, mainly A*STAR in Singapore and CSIRO Data61 in Australia.</Term>
            <Term name="Lab leads">Senior researchers (h-index 40 or more), typically the people who run a research group.</Term>
          </Block>

          <Block title="Rank">
            <Term name="#12 · Builders · SG">Their position within that lane and country, where 1 is best. It comes from a quality score that blends top-venue papers, citations last year, citations per career year, AI and LLM output, how often they lead papers, and h-index.</Term>
            <Term name="Not comparable">#5 in Industry labs and #5 in Top builders are different lists. Compare ranks only within the same lane and country.</Term>
          </Block>

          <Block title="Seniority" intro="Based on publishing history, not job title.">
            <Term name="Early career">Publishing for 5 years or less, with an h-index under 15.</Term>
            <Term name="Mid career">Everyone between early and senior.</Term>
            <Term name="Senior">An h-index of 40 or more.</Term>
          </Block>

          <Block title="Companies on their papers">
            <Term name="Possible startup">A small or unknown company listed as an affiliation on their recent papers. The strongest hint of a stealth company, but worth checking by hand.</Term>
            <Term name="Industry">A big company or frontier lab on their recent papers, such as Google or Amazon. A sign they work as an operator, not a founder.</Term>
          </Block>

          <Block title="Research numbers" intro="Local means a paper with an affiliation in Singapore or Australia. Most counts cover the last two years.">
            <Term name="Local papers">AI papers in the last two years with a local affiliation.</Term>
            <Term name="LLM papers">How many of those local papers are about large language models, matched on title keywords, so roughly right.</Term>
            <Term name="Top-venue papers">How many local papers appeared at top venues such as NeurIPS, ICML, ICLR, CVPR and ACL.</Term>
            <Term name="Led or supervised">Local papers where they were first author (did the work) or last author (usually the supervisor).</Term>
            <Term name="h-index">Their career h-index: h papers each cited at least h times. Can be inflated if two people's records were merged.</Term>
            <Term name="Total citations">Citations across their whole career.</Term>
            <Term name="Citations last year">Citations received in the last full year. Our main measure of momentum.</Term>
            <Term name="Publishing since">The earliest year we see them publishing. Capped at about 10 years back, so long careers show as roughly 10 years.</Term>
          </Block>

          <Block title="Where they are">
            <Term name="Institution">Their lab if they have one, otherwise the first local institution on their papers.</Term>
            <Term name="Latest institutions">Institutions on their most recent papers. Often mixes old and new affiliations.</Term>
            <Term name="Current country">Where OpenAlex last placed them. Lags 6 to 12 months, and is unreliable for people at private labs, which are often filed under the company's home country.</Term>
            <Term name="Topics">Their main research topics, as classified by OpenAlex. OpenAlex has no LLM topic (LLM papers mostly land under &ldquo;Topic Modeling&rdquo;), so searching &ldquo;LLM&rdquo; matches researchers the data marks as LLM-focused.</Term>
          </Block>

          <Block title="Flagged profiles" intro="Included in the list like everyone else. Their profile opens with a grey warning saying which issue applies.">
            <Term name="May be merged">1,000+ papers or an h-index over 150 usually means OpenAlex has combined several people into one profile.</Term>
            <Term name="Possible duplicate">Another row has the same name, institution and topics under a different ID. May be one person split in two.</Term>
          </Block>
        </div>
      </div>
    </div>
  );
}
