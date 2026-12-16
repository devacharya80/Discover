import { useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/axios";
import { useGlobalContext } from "../context/GlobalContext";
type Source = { title: string; url: string; excerpt: string };
export default function Research({ people = false }: { people?: boolean }) {
  const { companyId } = useParams();
  const { user } = useGlobalContext();
  const [links, set] = useState<Source[]>([]);
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  async function lookup() {
    wait(true);
    say("");
    set([]);
    try {
      const r = await api.post<{ data: Source[] }>("/company/" + companyId + "/research", {
        topic: people ? "people" : "company",
      });
      set(r.data.data);
      if (!r.data.data.length) say("No public sources found.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="my-5 border-t border-slate-200 pt-4">
      <h3 className="font-semibold">{people ? "Public leadership information" : "Company research"}</h3>
      <p className="my-2 text-sm text-slate-600">
        Tavily searches public sources by company and city. Check each source for a matching employer.
        Results are unverified.
      </p>
      {user ? (
        <button className="primary" disabled={busy} onClick={lookup}>
          {busy ? "Searching..." : people ? "Find leadership pages" : "Search company sources"}
        </button>
      ) : (
        <p>Sign in to search the web.</p>
      )}
      <p role="status">{message}</p>
      {links.map((l, i) => (
        <article className="row" key={i}>
          <a href={l.url} target="_blank" rel="noopener noreferrer">
            {l.title}
          </a>
          <small>{new URL(l.url).hostname}</small>
          <p>{l.excerpt}</p>
        </article>
      ))}
    </section>
  );
}
