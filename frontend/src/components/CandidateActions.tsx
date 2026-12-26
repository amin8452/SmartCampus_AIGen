import { EquivalencePanel, InterviewPanel } from "./AcademicActions";
import { useEffect, useState } from "react";
import { request } from "../api/client";
type Form = { id: number; nom: string };
type Case = {
  id: number;
  statut: string;
  formation?: Form;
  equivalences?: { id: number }[];
  eligibility?: string;
  testScore?: number|null;
  testThreshold?: number|null;
  rendezVous?: { id: number; dateHeure: string; statut?: string }[];
};
type Slot = { id: number; dateHeure: string };
function AppointmentNotification({id}:{id:number}) {
  const [status,setStatus]=useState<string>("Vérification…");
  const reload=()=>void request<{status:string}>("/admissions/rendez-vous/"+id+"/notification",{auth:"jwt"})
    .then(x=>setStatus(({PENDING:"En file d’attente",RETRY:"Nouvelle tentative prévue",SENT:"Acceptée par SMTP",FAILED:"Échec – contactez le responsable",NOT_QUEUED:"Non planifiée"} as Record<string,string>)[x.status]??"Inconnu"))
    .catch(()=>setStatus("Statut indisponible"));
  useEffect(()=>{reload()},[id]);
  return <p>Notification e-mail : {status} <button type="button" onClick={reload}>Actualiser</button></p>;
}
type Preview = { recap: unknown; confirmationToken: string };
type Orientation = {
  status: string;
  question?: string;
  recommendations?: {
    formationId: number;
    formation: string;
    etablissement: string;
    eligibility: string;
    matched: string[];
    tarifs: { libelle: string; montant: string }[];
    prerequis: string[];
    conditions: { id: number; description: string }[];
  }[];
};
export function CandidateActions({
  profileOnly = false,
}: {
  profileOnly?: boolean;
}) {
  const [forms, setForms] = useState<Form[]>([]),
    [cases, setCases] = useState<Case[]>([]),
    [choice, setChoice] = useState(""),
    [slots, setSlots] = useState<{ id: number; items: Slot[] } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
      diplome: "",
      niveau: "",
      domaine: "",
      objectifs: "",
    }),
    [orientation, setOrientation] = useState<Orientation | null>(null);
  const refresh = async () => {
    const [f, c] = await Promise.all([
      request<{ data: Form[] }>("/formations?limit=100"),
      request<Case[]>("/admissions/preinscriptions", { auth: "jwt" }),
    ]);
    setForms(f.data);
    setCases(c);
  };
  useEffect(() => {
    let active = true;
    void request<{
      diplome?: string;
      niveauEtude?: string;
      domaine?: string;
      objectifs?: string;
    }>("/admissions/profile", { auth: "jwt" })
      .then(
        (x) =>
          active &&
          setProfile({
            diplome: x.diplome || "",
            niveau: x.niveauEtude || "",
            domaine: x.domaine || "",
            objectifs: x.objectifs || "",
          }),
      )
      .catch((e) => setMessage(String(e)))
      .finally(() => {
        if (active) setLoading(false);
      });
    if (!profileOnly) void refresh().catch((e) => setMessage(String(e)));
    return () => {
      active = false;
    };
  }, [profileOnly]);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function prepare(body: Record<string, unknown>) {
    await run(async () =>
      setPreview(
        await request<Preview>("/admissions/agent/preview", {
          auth: "jwt",
          method: "POST",
          body,
        }),
      ),
    );
  }
  return (
    <section className="sc-panel sc-academic">
      <h2 className="sc-panel-heading">Profil académique</h2>
      <h3>
        Renseignez vos informations et confirmez leur enregistrement avant la
        soumission.
      </h3>
      {Object.entries(profile).map(([key, value]) => (
        <label key={key} className="block">
          {
            {
              diplome: "Diplôme",
              niveau: "Niveau",
              domaine: "Domaine",
              objectifs: "Objectifs",
            }[key]
          }
          <input
            disabled={loading}
            value={value}
            onChange={(e) => {
              const next = e.target.value;
              setProfile((old) => ({ ...old, [key]: next }));
            }}
          />
        </label>
      ))}
      <button
        className="sc-primary-action"
        disabled={busy || Object.values(profile).some((v) => !v.trim())}
        onClick={() =>
          void run(async () => {
            await request("/admissions/profile", {
              method: "PATCH",
              auth: "jwt",
              body: { ...profile, confirmed: true },
            });
            setMessage("Profil enregistré.");
          })
        }
      >
        Confirmer et enregistrer mon profil
      </button>
      {message && <p role="status">{message}</p>}
      {!profileOnly && (
        <>
          <button
            disabled={busy}
            className="sc-outline-btn"
            onClick={() =>
              void run(async () =>
                setOrientation(
                  await request<Orientation>("/agent/orientation", {
                    method: "POST",
                    body: profile,
                  }),
                ),
              )
            }
          >
            Comparer les parcours
          </button>
          {orientation && (
            <div>
              <p>{orientation.question || orientation.status}</p>
              {orientation.recommendations?.map((f) => (
                <article key={f.formationId}>
                  <strong>
                    {f.formation} — {f.etablissement}
                  </strong>
                  <p>Intérêts communs — {f.matched.join(", ")}</p>
                  <p>{f.eligibility}</p>
                  {f.tarifs.map((t, i) => (
                    <p key={i}>
                      {t.libelle} — {t.montant}
                    </p>
                  ))}
                  <p>{f.prerequis.join(" · ")}</p>
                  <ul>
                    {f.conditions.map((c) => (
                      <li key={c.id}>{c.description}</li>
                    ))}
                  </ul>
                  <button onClick={() => setChoice(String(f.formationId))}>
                    Sélectionner
                  </button>
                </article>
              ))}
            </div>
          )}
          <h3>Préinscription — démarches guidées</h3>
          <p>1. Enregistrez le profil ci-dessus. 2. Sélectionnez une formation et préparez le brouillon. 3. Vérifiez le récapitulatif, puis confirmez. 4. Soumettez le dossier, passez le test préalable, puis, si vous êtes éligible, proposez un créneau. Le responsable doit confirmer avant la convocation.</p>
          <label>
            Formation
            <select value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="">Sélectionner</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nom}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={!choice || busy}
            className="sc-primary-action"
            onClick={() =>
              void prepare({ action: "draft", formationId: Number(choice) })
            }
          >
            Préparer le brouillon
          </button>
          {cases.map((c) => (
            <article key={c.id} className="sc-panel sc-academic">
              <strong>
                #{c.id} — {c.formation?.nom} · {c.statut}
              </strong>
              {c.statut === "BROUILLON" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void prepare({ action: "submit", preinscriptionId: c.id })
                  }
                >
                  Préparer la soumission
                </button>
              )}
              {["SOUMISE", "EN_COURS", "ACCEPTEE"].includes(c.statut) && <><p>Éligibilité au test : {({NON_COMMENCE:"Test non commencé",EN_COURS:"Test en cours",A_EXAMINER:"Revue du responsable attendue",ELIGIBLE:"Éligible à l’entretien final",NON_ELIGIBLE:"Non éligible"} as Record<string,string>)[c.eligibility||""] || "Non déterminée"}{c.testScore!=null && ` (${c.testScore}/100 ; seuil ${c.testThreshold}/100)`}</p><InterviewPanel id={c.id} onUpdate={refresh}/></>}
              {["SOUMISE", "EN_COURS", "ACCEPTEE"].includes(c.statut) && c.eligibility === "ELIGIBLE" && !c.rendezVous?.some(r => ["CONFIRME", "PLANIFIE"].includes(r.statut || "")) && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void run(async () =>
                      setSlots({
                        id: c.id,
                        items: await request<Slot[]>(
                          "/admissions/preinscriptions/" + c.id + "/slots",
                          { auth: "jwt" },
                        ),
                      }),
                    )
                  }
                >
                  Proposer un créneau d’entretien final
                </button>
              )}
              {slots?.id === c.id && c.eligibility === "ELIGIBLE" && !c.rendezVous?.some(r=>["PLANIFIE","CONFIRME"].includes(r.statut||"")) && (
                <div>
                  {slots.items.map((s, index) => (
                    <button
                      key={s.id}
                      disabled={busy}
                      onClick={() =>
                        void prepare({
                          action: "reserve",
                          preinscriptionId: c.id,
                          slotId: s.id,
                        })
                      }
                    >
                      {index===0 ? "Premier créneau disponible — " : ""}{new Date(s.dateHeure).toLocaleString("fr-FR", { timeZone: "Africa/Tunis" })}
                    </button>
                  ))}
                  {!slots.items.length && <p>Aucun créneau disponible.</p>}
                </div>
              )}
              {c.rendezVous?.map((r) => (
                <div key={r.id}>
                  Rendez-vous — {new Date(r.dateHeure).toLocaleString("fr-FR", { timeZone: "Africa/Tunis" })} (Tunis)
                  {r.statut === "CONFIRME" && <AppointmentNotification id={r.id} />}
                  {r.statut === "PLANIFIE" && <p>En attente de confirmation du responsable. Aucune convocation envoyée.</p>}
                  {r.statut === "CONFIRME" && <p>Entretien final en présentiel confirmé.</p>}
                  {r.statut === "ANNULE" && <p>Créneau refusé ou annulé.</p>}
                </div>
              ))}
              <EquivalencePanel
                caseId={c.id}
                ids={c.equivalences?.map((x) => x.id) || []}
                refresh={refresh}
              />
            </article>
          ))}
          {preview && (
            <div role="status">
              <h3>Vérifiez avant de confirmer</h3>
              <pre className="whitespace-pre-wrap">
                {Object.entries(preview.recap as Record<string, unknown>)
                  .map(([key, v]) => `${key} : ${key === "dateHeure" && typeof v === "string" ? new Date(v).toLocaleString("fr-FR", { timeZone: "Africa/Tunis" }) + " (Tunis)" : typeof v === "object" && v ? (v as Form).nom : String(v)}`)
                  .join("\n")}
              </pre>
              <button
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await request("/admissions/agent/confirm", {
                      method: "POST",
                      auth: "jwt",
                      body: {
                        confirmationToken: preview.confirmationToken,
                        confirmed: true,
                      },
                    });
                    setPreview(null);
                    setSlots(null);
                    await refresh();
                    setMessage("Opération enregistrée.");
                  })
                }
              >
                Confirmer
              </button>
              <button onClick={() => setPreview(null)}>Annuler</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
