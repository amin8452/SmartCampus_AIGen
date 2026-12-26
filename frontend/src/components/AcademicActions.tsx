import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { AdmissionCalendar, Status, statusLabel } from "./AdmissionCalendar";
import { dayKey, timeKey } from "./admission-calendar";
import "./responsable-review.css";
import { updateQcmChoices, isRecipeCandidate } from "./admission-ui";
import { ApiError, KEYS, request, storage, UNAUTHORIZED_EVENT } from "../api/client";

const api = <T,>(
  path: string,
  body?: unknown,
  method: "GET" | "POST" | "PATCH" = body === undefined ? "GET" : "POST",
) =>
  request<T>("/admissions/" + path, {
    body,
    method,
    auth: "jwt",
    timeoutMs: 180000,
  });
// Private evidence upload: do not JSON-serialize FormData. The browser sets the boundary.
async function uploadEvidence(path: string, data: FormData) {
  const base = import.meta.env.VITE_API_BASE_URL ?? '/api';
  const token = storage.get(KEYS.token);
  const response = await fetch(`${base}/admissions/${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: data,
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    const error = await response.json().catch(() => null);
    const message = Array.isArray(error?.message) ? error.message.join(', ') : error?.message;
    throw new ApiError(response.status, message || response.statusText);
  }
  return response.json();
}

async function downloadEvidence(id: number, f: FileRecord) {
  const base = import.meta.env.VITE_API_BASE_URL ?? '/api';
  const token = storage.get(KEYS.token);
  const res = await fetch(`${base}/admissions/equivalences/${id}/evidence/${f.id}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(res.status, "Téléchargement de la pièce impossible.");
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = f.filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Subject = {
  name: string;
  description: string;
  skills: string;
  hours: number | null;
  credits: number | null;
};
type TargetProgramme = { id: number; nom: string; annee: number | null; specialite: { nom: string }; _count: { programmeMatieres: number } };
type Report = {
  programme?: Omit<TargetProgramme, "_count">;
  limitation?: string;
  coverage: number | null;
  semanticUsed: boolean;
  missing: string[];
  matches: {
    target: string;
    match?: { name: string; score: number };
    reviewCandidate?: { name: string };
  }[];
};
type FileRecord = {
  id: number;
  filename: string;
  extractedText: string | null;
  extractionStatus: string;
};
type Dossier = {
  id: number;
  statut: string;
  preinscriptionId: number;
  diplomeSource?: string;
  etablissementSource?: string;
  subjects: Subject[];
  suggestions: Subject[];
  evidence: FileRecord[];
  report?: Report;
  decision?: string;
};
type Question = { id: number; prompt: string; difficulty: string; questionType?: "UNIQUE" | "MULTIPLE"; options?: string[] };
type Interview = {
  answered: number;
  total: number;
  next?: Question;
  report?: string;
  score?: number|null;
  threshold?: number;
  eligibility?: string;
};
const blank: Subject = {
  name: "",
  description: "",
  skills: "",
  hours: null,
  credits: null,
};
function useTask() {
  const [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  async function run(fn: () => Promise<void>, success = "") {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      setMsg(success);
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(false);
    }
  }
  return {
    run,
    busy,
    notice: <p role="status">{busy ? "Traitement en cours…" : msg}</p>,
  };
}
function Results({ d }: { d: Dossier }) {
  const r = d.report;
  return (
    <div>
      <strong>
        {d.statut} {d.decision}
      </strong>
      {r && (
        <div>
          {r.programme && <p>Programme évalué : {r.programme.specialite.nom} · {r.programme.nom} {r.programme.annee != null ? ` · année ${r.programme.annee}` : ""}</p>}
          <p>{r.limitation || "Estimation indicative, décision du responsable."}</p>
          <p>
            Correspondances indicatives —{" "}
            {r.coverage === null
              ? "Données insuffisantes"
              : Math.round(100 * r.coverage) + " %"}{" "}
            · {r.semanticUsed ? "Avec E5" : "Comparaison lexicale"}
          </p>
          <ul>
            {r.matches.map((x, i) => (
              <li key={i}>
                {x.target} —{" "}
                {x.match
                  ? x.match.name +
                    " (" +
                    Math.round(x.match.score * 100) +
                    " %)"
                  : "À vérifier"}
              </li>
            ))}
          </ul>
          <p>
            Matières sans correspondance confirmée —{" "}
            {r.missing.join(", ") || "Aucune"}
          </p>
        </div>
      )}
    </div>
  );
}
export function EquivalencePanel({
  caseId,
  ids,
  refresh,
}: {
  caseId: number;
  ids: number[];
  refresh: () => Promise<void>;
}) {
  const [d, setD] = useState<Dossier>(),
    [rows, setRows] = useState<Subject[]>([]),
    [degree, setDegree] = useState(""),
    [school, setSchool] = useState(""),
    [file, setFile] = useState<File>(),
    [programmes, setProgrammes] = useState<TargetProgramme[]>([]),
    [target, setTarget] = useState("");
  const { run, busy, notice } = useTask();
  async function load(id: number) {
    const [x, options] = await Promise.all([
      api<Dossier>("equivalences/" + id),
      api<TargetProgramme[]>("equivalences/" + id + "/programmes"),
    ]);
    setProgrammes(options);
    setTarget(old => options.some(p => String(p.id) === old) ? old : String(x.report?.programme?.id ?? ""));
    setD(x);
    setRows(x.subjects.length ? x.subjects : x.suggestions);
  }
  const path = "equivalences/" + d?.id;
  return (
    <details>
      <summary>Équivalences</summary>
      <fieldset disabled={busy}>
        {ids.map((id) => (
          <button key={id} onClick={() => void run(() => load(id))}>
            Dossier n° {id}
          </button>
        ))}
        <details open={!ids.length}>
          <summary>Nouvelle demande</summary>
          <label>
            Diplôme d’origine
            <input value={degree} onChange={(e) => setDegree(e.target.value)} />
          </label>
          <label>
            Établissement d’origine
            <input value={school} onChange={(e) => setSchool(e.target.value)} />
          </label>
          <button
            disabled={!degree.trim() || !school.trim()}
            onClick={() =>
              void run(async () => {
                const x = await api<Dossier>(
                  "preinscriptions/" + caseId + "/equivalences",
                  {
                    diplomeSource: degree,
                    etablissementSource: school,
                    confirmed: true,
                  },
                );
                await refresh();
                await load(x.id);
              })
            }
          >
            Confirmer la création
          </button>
        </details>
        {d && (
          <>
            <Results d={d} />
            {d.statut === "EN_ATTENTE" && (
              <>
                <label>
                  Relevé ou programme privé (PDF ou DOCX)
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={(e) => setFile(e.target.files?.[0])}
                  />
                </label>
                <p>
                  Une nouvelle pièce ou une correction nécessite de reconfirmer
                  les matières et remplace l’analyse précédente.
                </p>
                <button
                  disabled={!file}
                  onClick={() =>
                    void run(async () => {
                      if (!file) return;
                      const data = new FormData();
                      data.append("file", file);
                      await uploadEvidence(path + "/evidence", data);
                      await load(d.id);
                      setFile(undefined);
                    })
                  }
                >
                  Déposer et extraire
                </button>
                {d.evidence.map((f, i) => (
                  <details key={f.id}>
                    <summary>
                      {f.filename} · {f.extractionStatus}
                    </summary>
                    <button onClick={() => void run(() => downloadEvidence(d.id, f))}>Télécharger la pièce originale</button>
                    <textarea
                      aria-label="Texte extrait"
                      rows={7}
                      value={f.extractedText || ""}
                      onChange={(e) =>
                        setD({
                          ...d,
                          evidence: d.evidence.map((v, j) =>
                            i === j
                              ? { ...v, extractedText: e.target.value }
                              : v,
                          ),
                        })
                      }
                    />
                    <button
                      onClick={() =>
                        void run(async () => {
                          await api(
                            path + "/evidence/" + f.id,
                            { text: f.extractedText },
                            "PATCH",
                          );
                          await load(d.id);
                        })
                      }
                    >
                      Corriger et relire les suggestions
                    </button>
                  </details>
                ))}
                {d.evidence.length > 0 && (
                  <>
                    <p>
                      Vérifiez chaque matière. Laissez vides les valeurs
                      inconnues.
                    </p>
                    {rows.map((row, i) => (
                      <article key={i}>
                        {(
                          [
                            "name",
                            "description",
                            "skills",
                            "credits",
                            "hours",
                          ] as const
                        ).map((key, j) => (
                          <label key={key}>
                            {
                              [
                                "Matière",
                                "Contenu",
                                "Compétences",
                                "Crédits",
                                "Heures",
                              ][j]
                            }
                            <input
                              type={j > 2 ? "number" : "text"}
                              min={0}
                              step="any"
                              value={row[key] ?? ""}
                              onChange={(e) =>
                                setRows(
                                  rows.map((x, k) =>
                                    k === i
                                      ? {
                                          ...x,
                                          [key]:
                                            j > 2
                                              ? e.target.value === ""
                                                ? null
                                                : Number(e.target.value)
                                              : e.target.value,
                                        }
                                      : x,
                                  ),
                                )
                              }
                            />
                          </label>
                        ))}
                        <button
                          onClick={() =>
                            setRows(rows.filter((_, k) => k !== i))
                          }
                        >
                          Retirer cette ligne
                        </button>
                      </article>
                    ))}
                    <button onClick={() => setRows([...rows, blank])}>
                      Ajouter une matière
                    </button>
                    <button disabled={!rows.length || rows.some(r => !r.name.trim())} onClick={() => void run(async () => {
                      await api(path + "/subjects", { subjects: rows, confirmed: true }, "PATCH");
                      await load(d.id);
                    }, "Matières enregistrées.")}>Enregistrer les matières sans analyser</button>
                    <label>
                      Programme officiel à comparer (spécialité et année)
                      <select value={target} onChange={e => setTarget(e.target.value)}>
                        <option value="">Sélectionner un programme</option>
                        {programmes.map(p => <option key={p.id} value={p.id} disabled={!p._count.programmeMatieres}>
                          {p.specialite.nom} — {p.nom}{p.annee != null ? ` (année ${p.annee})` : ""} — {p._count.programmeMatieres} matières
                        </option>)}
                      </select>
                    </label>
                    {!programmes.some(p => p._count.programmeMatieres > 0) && <p>Aucun programme officiel détaillé disponible. Analyse impossible.</p>}
                    <button
                      disabled={
                        !target || !rows.length || rows.some((r) => !r.name.trim())
                      }
                      onClick={() =>
                        void run(async () => {
                          await api(
                            path + "/subjects",
                            { subjects: rows, confirmed: true },
                            "PATCH",
                          );
                          await load(d.id);
                          await api(path + "/analyse", { programmeId: Number(target) });
                          await load(d.id);
                        })
                      }
                    >
                      Confirmer les matières et analyser
                    </button>
                  </>
                )}
              </>
            )}
          </>
        )}
      </fieldset>
      {notice}
    </details>
  );
}
export function InterviewPanel({ id, onUpdate }: { id: number; onUpdate?: () => Promise<void> }) {
  const [x, setX] = useState<Interview>(),
    [answer, setAnswer] = useState(""), [choices, setChoices] = useState<number[]>([]);
  const { run, busy, notice } = useTask(),
    path = "preinscriptions/" + id + "/interview";
  const report = x?.report ? JSON.parse(x.report) : null;
  return (
    <details>
      <summary>Test préparatoire et rapport</summary>
      <p>Le test se déroule en ligne avant toute réservation. Les QCM sont corrigés automatiquement : toutes les bonnes réponses et aucune réponse erronée doivent être sélectionnées. Seul un résultat éligible permet de proposer un créneau.</p>
      <fieldset disabled={busy}>
        <button
          onClick={() =>
            void run(async () => {
              await api(path, { confirmed: true });
              setChoices([]); setAnswer("");
              setX(await api<Interview>(path));
              await onUpdate?.();
            })
          }
        >
          Commencer ou reprendre le test
        </button>
        {x && (
          <p>
            Progression {x.answered} / {x.total}
          </p>
        )}
        {x?.next && (
          <>
            <p><strong>{x.next.prompt}</strong> ({x.next.difficulty})</p>
            {x.next.questionType && x.next.options ? <div className="sc-qcm-options" role="group" aria-label={x.next.prompt} key={x.next.id}>
              <p>{x.next.questionType === "UNIQUE" ? "Une seule bonne réponse" : "Plusieurs bonnes réponses possibles — cochez toutes les propositions correctes."}</p>
              {x.next.options.map((option,i)=>{const multiple=x.next?.questionType==="MULTIPLE";const selected=choices.includes(i);return <label key={i} className={"sc-qcm-choice"+(selected?" sc-qcm-selected":"")}>
                <input type={multiple?"checkbox":"radio"} name={"qcm-"+id+"-"+x.next?.id+(multiple?"-"+i:"")} checked={selected} onChange={e=>{const checked=e.currentTarget.checked;setChoices(old=>updateQcmChoices(old,i,multiple,checked));}} />
                <span>{option}</span>
              </label>;})}
              <p className="sc-qcm-count" aria-live="polite">{choices.length} réponse(s) sélectionnée(s)</p>
            </div> : <label>Ancien test (réponse libre)<textarea value={answer} onChange={e=>setAnswer(e.target.value)} /></label>}
            <button
              disabled={x.next.questionType ? choices.length===0 : !answer.trim()}
              onClick={() =>
                void run(async () => {
                  await api(path + "/answer", {
                    questionId: x.next?.id,
                    ...(x.next?.questionType ? {selectedOptions:choices} : {answer}),
                  });
                  setAnswer(""); setChoices([]);
                  setX(await api<Interview>(path));
                  await onUpdate?.();
                })
              }
            >
              Valider ma réponse
            </button>
          </>
        )}
        {x?.eligibility && <p>Résultat : {x.eligibility} · seuil {x.threshold}/100</p>}
        {report && (
          <div>
            <p>
              Niveau —{" "}
              {x?.score != null ? x.score + "/100" : "Revue en attente"}
            </p>
            <p>{report.niveau ? `Niveau estimé : ${report.niveau}` : "Rapport examiné par le responsable"}</p>
            <p>Points forts — {Array.isArray(report.pointsForts) ? report.pointsForts.join(", ") || "À déterminer" : report.pointsForts || "À déterminer"}</p>
            {report.aExaminer != null && <p>Réponses exactes : {report.exact}/{report.total} · À examiner : {report.aExaminer}</p>}
            {report.limitation && <p>{report.limitation}</p>}
            {Array.isArray(report.evaluations) && <ul>{report.evaluations.map((item: { question: string; critere: string; evaluation: string; verification: string }, i: number) => <li key={i}>{item.question} — {item.evaluation === "CORRECT_EXACT" ? "Réponse correcte" : item.evaluation === "INCORRECT" ? "Réponse incorrecte" : "À examiner"} · {item.critere} · {item.verification}</li>)}</ul>}
            <p>
              À approfondir —{" "}
              {Array.isArray(report.difficultes)
                ? report.difficultes
                    .map((v: { critere: string }) => v.critere)
                    .join(", ") || "Aucun point signalé"
                : report.difficultes}
            </p>
          </div>
        )}
      </fieldset>
      {notice}
    </details>
  );
}
type Form = { id: number; nom: string };
type Case = {
  id: number;
  statut: string;
  formation: Form;
  candidat?: { user: { prenom: string; nom: string; email: string } };
  dateCreation?: string;
  testAdmission?: {id:number; score:number|null; seuilAdmission:number}|null;
  rendezVous: { id: number; dateHeure: string; statut:string; entretien?: { id: number } }[];
};
type BankQuestion = Question & { reference: string; criteria: string; active: boolean; correctOptions?:number[] };
function qcmFields(form:FormData){
  const questionType=String(form.get("questionType"));
  const options=Array.from({length:4},(_,i)=>String(form.get("option"+i)||"").trim());
  const raw=String(form.get("correctOptions")||"").trim();
  if(!/^[1-4](\s*,\s*[1-4])*$/.test(raw))throw new Error("Bonnes réponses : saisir les numéros 1 à 4 séparés par des virgules");
  return {questionType,options,correctOptions:raw.split(",").map(v=>Number(v.trim())-1)};
}
function QcmFields({q}:{q?:BankQuestion}){return <>
  <label>Type de QCM<select name="questionType" defaultValue={q?.questionType||"UNIQUE"}><option value="UNIQUE">Choix unique</option><option value="MULTIPLE">Choix multiple</option></select></label>
  {Array.from({length:4},(_,i)=><label key={i}>Proposition {i+1}<input name={"option"+i} defaultValue={q?.options?.[i]||""} required maxLength={500}/></label>)}
  <label>Numéros des bonnes réponses (ex. 1 ou 1,3)<input name="correctOptions" defaultValue={q?.correctOptions?.map(v=>v+1).join(",")||""} required/></label>
</>;}
type Review = {
  score?: number|null;
  seuilAdmission?:number;
  resultat?: string;
  commentaire?: string;
  progression: {
    prompt: string;
    reference: string;
    answer: string;
    options?: string[];
    questionType?: string;
    criteria: string;
    evaluation: string;
    reason: string;
    similarity?: number;
    toCheck?: string[];
  }[];
};
function displayAnswer(q: Review["progression"][number]) {
  if (!q.answer) return "En attente";
  if (!q.questionType || !q.options) return q.answer;
  try {const ids:unknown=JSON.parse(q.answer);return Array.isArray(ids)?ids.map(i=>q.options?.[Number(i)] ?? "Choix inconnu").join(" ; "):q.answer;} catch {return q.answer;}
}
function SkillsReport({raw}:{raw:string}){
  try {
    const r=JSON.parse(raw) as {niveau?:string;pointsForts?:unknown;difficultes?:unknown;limitation?:string;score?:number};
    const lines=(v:unknown):string[]=>Array.isArray(v)?v.map(x=>typeof x==='string'?x:typeof x==='object'&&x!==null?Object.values(x).filter(y=>typeof y==='string').join(' — '):String(x)):typeof v==='string'?[v]:[];
    const strengths=lines(r.pointsForts), gaps=lines(r.difficultes);
    return <div className="rv-skills"><div><h4>Points forts</h4>{strengths.length?<ul>{strengths.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>Non renseignés</p>}</div><div><h4>Compétences à approfondir</h4>{gaps.length?<ul>{gaps.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>Aucune difficulté renseignée</p>}</div>{r.niveau&&<p>Niveau : {r.niveau}</p>}{r.limitation&&<p className="rv-muted">{r.limitation}</p>}</div>;
  } catch {return <p className="rv-report">{raw}</p>;}
}
function candidateName(c?:Case){return c?.candidat?.user ? `${c.candidat.user.prenom} ${c.candidat.user.nom}` : c ? `Dossier n° ${c.id}` : "—";}
function testState(c:Case){return !c.testAdmission?"NON_COMMENCE":c.testAdmission.score==null?"A_EXAMINER":c.testAdmission.score>=c.testAdmission.seuilAdmission?"ELIGIBLE":"NON_ELIGIBLE";}
const reviewTitles:Record<string,string>={preinscriptions:"Préinscriptions", "resultats-tests":"Résultats des tests",entretiens:"Entretiens humains",equivalences:"Équivalences"};
const reviewDescriptions:Record<string,string>={preinscriptions:"Suivez les dossiers et leur progression jusqu’à l’entretien final.","resultats-tests":"Consultez les scores, les compétences et les banques de QCM par formation.",entretiens:"Organisez vos disponibilités et confirmez les rendez-vous en présentiel.",equivalences:"Examinez les justificatifs, les correspondances et les décisions académiques."};
function ReviewMetric({label,value,icon}:{label:string;value:number;icon:string}){return <div className="rv-metric"><span className="rv-metric-icon"><Icon name={icon} size={24}/></span><div><span>{label}</span><strong>{value}</strong></div></div>}
export function AcademicReview({section,formations}:{section:string;formations:Form[]}) {
  const [allCases,setCases]=useState<Case[]>([]),[files,setFiles]=useState<Dossier[]>([]),[selected,setSelected]=useState<{id:number;data:Review}>(),[bankFormation,setBankFormation]=useState(""),[bank,setBank]=useState<BankQuestion[]>([]),[ownSlots,setOwnSlots]=useState<{id:number;dateHeure:string;booked:boolean}[]>([]);
  const [search,setSearch]=useState(""),[formation,setFormation]=useState(""),[status,setStatus]=useState(""),[tab,setTab]=useState<"results"|"bank">("results"),[expanded,setExpanded]=useState<number>(),[ready,setReady]=useState(false);
  const {run,busy,notice}=useTask();
  async function refresh(){
    const result=await api<Case[]>("review/cases");setCases(result);
    if(section==="entretiens")setOwnSlots(await api<typeof ownSlots>("slots"));
    if(section==="resultats-tests"&&bankFormation)setBank(await api<BankQuestion[]>("questions?formationId="+bankFormation));
    if(section==="equivalences")setFiles(await api<Dossier[]>("review/equivalences"));
    setReady(true);
  }
  useEffect(()=>{void run(refresh);},[section]);
  // Hide only known generated recipe accounts on the results page; retain DB history.
  const cases=section==="resultats-tests"?allCases.filter(c=>!isRecipeCandidate(c.candidat?.user.email)):allCases;
  const findCase=(id:number)=>cases.find(c=>c.id===id);
  const matching=(c?:Case,extra="")=>(!formation||String(c?.formation.id)===formation)&&(!search||`${c?.id??""} ${candidateName(c)} ${c?.candidat?.user.email??""} ${c?.formation.nom??""} ${extra}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const visible=cases.filter(c=>matching(c)&&(!status||(section==="resultats-tests"?testState(c):c.statut)===status)).sort((a,b)=>b.id-a.id);
  const visibleFiles=files.filter(d=>matching(findCase(d.preinscriptionId),`${d.id} ${d.diplomeSource??""} ${d.etablissementSource??""}`)&&(!status||d.statut===status)).sort((a,b)=>b.id-a.id);
  const appointments=cases.flatMap(c=>c.rendezVous);
  const filters=section==="resultats-tests"?["NON_COMMENCE","A_EXAMINER","ELIGIBLE","NON_ELIGIBLE"]:section==="equivalences"?[...new Set(files.map(d=>d.statut))]:[...new Set(cases.map(c=>c.statut))];
  const showReview=(id:number)=>void run(async()=>{setSelected({id,data:await api<Review>("review/preinscriptions/"+id+"/interview")});});
  const decide=(id:number,yes:boolean)=>{if(window.confirm(yes?"Confirmer ce créneau et déclencher la convocation par email ?":"Refuser et libérer ce créneau ?"))void run(async()=>{await api("review/rendez-vous/"+id+(yes?"/confirm":"/reject"),{confirmed:true},"PATCH");await refresh();},yes?"Créneau confirmé, convocation mise en file.":"Créneau libéré.");};
  return <section className="sc-academic rv-workspace">
    <div className="rv-heading"><div><p className="rv-kicker">GESTION DES ADMISSIONS</p><h2>{reviewTitles[section]}</h2><p className="rv-muted">{reviewDescriptions[section]}</p></div><button type="button" className="sc-outline-btn" disabled={busy} onClick={()=>void run(refresh)}><Icon name="refresh"/> Actualiser</button></div>
    {notice}
    <fieldset disabled={busy}>
    <div className="rv-metrics">
    {section==="preinscriptions"?<><ReviewMetric label="Dossiers" value={cases.length} icon="folder_open"/><ReviewMetric label="Soumis" value={cases.filter(c=>c.statut==="SOUMISE").length} icon="assignment"/><ReviewMetric label="Tests éligibles" value={cases.filter(c=>testState(c)==="ELIGIBLE").length} icon="verified"/><ReviewMetric label="Entretiens confirmés" value={appointments.filter(r=>r.statut==="CONFIRME").length} icon="event_available"/></>:section==="resultats-tests"?<><ReviewMetric label="Tests commencés" value={cases.filter(c=>c.testAdmission).length} icon="quiz"/><ReviewMetric label="À examiner / en cours" value={cases.filter(c=>testState(c)==="A_EXAMINER").length} icon="pending_actions"/><ReviewMetric label="Éligibles" value={cases.filter(c=>testState(c)==="ELIGIBLE").length} icon="verified"/><ReviewMetric label="Non éligibles" value={cases.filter(c=>testState(c)==="NON_ELIGIBLE").length} icon="assignment_late"/></>:section==="equivalences"?<><ReviewMetric label="Demandes" value={files.length} icon="folder_open"/><ReviewMetric label="À examiner" value={files.filter(d=>d.statut==="EN_ATTENTE").length} icon="pending_actions"/><ReviewMetric label="Acceptées" value={files.filter(d=>d.statut==="ACCEPTEE").length} icon="check_circle"/><ReviewMetric label="Refusées" value={files.filter(d=>d.statut==="REFUSEE").length} icon="cancel"/></>:<><ReviewMetric label="Disponibilités futures" value={ownSlots.filter(s=>!s.booked).length} icon="event_available"/><ReviewMetric label="À confirmer (futurs)" value={appointments.filter(r=>r.statut==="PLANIFIE"&&new Date(r.dateHeure)>new Date()).length} icon="pending_actions"/><ReviewMetric label="Confirmés (futurs)" value={appointments.filter(r=>r.statut==="CONFIRME"&&new Date(r.dateHeure)>new Date()).length} icon="event"/><ReviewMetric label="Historique rendez-vous" value={appointments.length} icon="history"/></>}
    </div>
    {section==="entretiens"?<AdmissionCalendar slots={ownSlots} cases={cases} busy={busy} onCreate={date=>void run(async()=>{await api("slots",{dateHeure:new Date(date+"+01:00").toISOString()});await refresh();},"Créneau enregistré.")} onClose={id=>{if(window.confirm("Fermer ce créneau libre ?"))void run(async()=>{await api("slots/"+id+"/close",{confirmed:true},"PATCH");await refresh();},"Créneau fermé.");}} onDecision={decide}/>:<>
    {section==="resultats-tests"&&<div className="rv-tabs"><button type="button" aria-pressed={tab==="results"} onClick={()=>setTab("results")}><Icon name="assessment"/> Résultats</button><button type="button" aria-pressed={tab==="bank"} onClick={()=>{setSelected(undefined);setTab("bank")}}><Icon name="quiz"/> Banque de questions</button></div>}
    {section==="resultats-tests"&&tab==="bank"?<section className="rv-card rv-bank"><details className="rv-card"><summary>Ajouter manuellement un QCM</summary>            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget); const data = Object.fromEntries(form);
                void run(async () => {
                  await api("questions", {
                    ...data, ...qcmFields(form),
                    formationId: Number(data.formationId),
                  });
                  if (bankFormation === String(data.formationId)) setBank(await api<BankQuestion[]>("questions?formationId=" + bankFormation));
                }, "Question enregistrée.");
              }}
            >
              <label>
                Formation
                <select name="formationId" required>
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nom}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Difficulté
                <select name="difficulty">
                  <option>FACILE</option>
                  <option>MOYEN</option>
                  <option>DIFFICILE</option>
                </select>
              </label>
              <label>
                Question
                <input name="prompt" required />
              </label>
              <QcmFields />
              <label>
                Critères
                <input name="criteria" required />
              </label>
              <button>Ajouter à la banque</button>
            </form>
</details>            <h3>Banque de QCM par formation</h3>
            <label>Formation
              <select value={bankFormation} onChange={e => { setBankFormation(e.target.value); setBank([]); }}>
                <option value="">Sélectionner</option>
                {formations.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </label>
            <button disabled={!bankFormation} onClick={() => void run(async () => setBank(await api<BankQuestion[]>("questions?formationId=" + bankFormation)))}>Afficher les questions</button>
            <button type="button" disabled={!bankFormation} onClick={() => {if(window.confirm("Créer les propositions de questions à valider ?")) void run(async () => {
              await api("questions/propose",{formationId:Number(bankFormation),confirmed:true});
              setBank(await api<BankQuestion[]>("questions?formationId="+bankFormation));
            },"Propositions enregistrées, activez uniquement celles que vous validez.");}}>Proposer les QCM initiaux manquants</button>
            <p>Les banques initiales sont adaptées aux domaines du catalogue. Les nouvelles propositions restent inactives jusqu’à validation. Les banques sont réutilisées pour tous les candidats.</p>
            <div className="rv-bank-summary">{bank.length} question(s) · {bank.filter(q=>q.active).length} active(s) · {bank.filter(q=>q.questionType==="UNIQUE").length} choix unique · {bank.filter(q=>q.questionType==="MULTIPLE").length} choix multiple</div>
            {bank.map(q => <article className="rv-question" key={q.id}>
              <strong>{q.prompt} · {q.difficulty} · {q.active ? "Active" : "Désactivée"}</strong>
              <p>{q.questionType === "UNIQUE" ? "Choix unique" : q.questionType === "MULTIPLE" ? "Choix multiple" : "Ancienne question"}</p><ol>{q.options?.map((v,i)=><li key={i}>{v}{q.correctOptions?.includes(i)?" — correcte":""}</li>)}</ol><p>Référence : {q.reference}</p><p>Critères : {q.criteria}</p>
              {!q.active && <details><summary>Corriger la proposition avant validation</summary>
                <form onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);const fields=Object.fromEntries(form);void run(async()=>{
                  await api("questions/"+q.id,{...fields,...qcmFields(form),active:false,confirmed:true},"PATCH");
                  setBank(await api<BankQuestion[]>("questions?formationId="+bankFormation));
                },"Proposition corrigée.");}}>
                  <label>Question<textarea name="prompt" defaultValue={q.prompt} required /></label>
                  <QcmFields q={q}/>
                  <label>Critères<textarea name="criteria" defaultValue={q.criteria} required /></label>
                  <label>Difficulté<select name="difficulty" defaultValue={q.difficulty}><option>FACILE</option><option>MOYEN</option><option>DIFFICILE</option></select></label>
                  <button>Enregistrer la correction</button>
                </form>
              </details>}

              <button onClick={() => void run(async () => {
                await api("questions/" + q.id, { active: !q.active, confirmed: true }, "PATCH");
                setBank(await api<BankQuestion[]>("questions?formationId=" + bankFormation));
              })}>{q.active ? "Désactiver" : "Valider et activer"}</button>
            </article>)}
</section>:<section className="rv-card rv-list">
    <div className="rv-heading"><h3>{section==="equivalences"?"Demandes d’équivalence":section==="resultats-tests"?"Résultats par candidat":"Dossiers de préinscription"}</h3><span className="rv-muted">{section==="equivalences"?visibleFiles.length:visible.length} résultat(s)</span></div>
    <div className="rv-filters"><label>Rechercher<input type="search" placeholder="Nom, email, dossier, formation…" value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Formation<select value={formation} onChange={e=>setFormation(e.target.value)}><option value="">Toutes les formations</option>{formations.map(f=><option key={f.id} value={f.id}>{f.nom}</option>)}</select></label><label>Statut<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tous les statuts</option>{filters.map(s=><option key={s} value={s}>{statusLabel[s]||s}</option>)}</select></label><button type="button" className="sc-outline-btn" onClick={()=>{setSearch("");setFormation("");setStatus("")}}>Réinitialiser</button></div>
    {!ready?<p className="rv-muted">Chargement des dossiers…</p>:section==="equivalences"?<><div className="rv-table-scroll"><table className="rv-table"><thead><tr><th>Dossier</th><th>Candidat / formation</th><th>Couverture indicative</th><th>Statut</th><th>Action</th></tr></thead><tbody>{visibleFiles.map(d=><tr key={d.id}><td><strong>#{d.id}</strong><small>Préinscription #{d.preinscriptionId}</small></td><td>{candidateName(findCase(d.preinscriptionId))}<small>{findCase(d.preinscriptionId)?.formation.nom||"—"}</small></td><td>{d.report?.coverage==null?"—":Math.round(100*d.report.coverage)+" %"}</td><td><Status value={d.statut}/></td><td><button type="button" className="sc-outline-btn" onClick={()=>setExpanded(expanded===d.id?undefined:d.id)}>{expanded===d.id?"Fermer":"Examiner"}</button></td></tr>)}</tbody></table></div>{!visibleFiles.length&&<p className="rv-empty">Aucune demande ne correspond aux filtres.</p>}{visibleFiles.filter(d=>d.id===expanded).map(d=><section className="rv-detail" key={d.id}><div className="rv-heading"><h3>Équivalence #{d.id} · {candidateName(findCase(d.preinscriptionId))}</h3><button type="button" className="sc-outline-btn" onClick={()=>setExpanded(undefined)}>Fermer</button></div><p>{d.diplomeSource} {d.etablissementSource}</p><h4>Pièces justificatives ({d.evidence.length})</h4>                {d.evidence.map((f) => (
                  <details key={f.id}>
                    <summary>{f.filename}</summary>
                    <button onClick={() => void run(() => downloadEvidence(d.id, f))}>Télécharger la pièce originale</button>
                    <pre className="whitespace-pre-wrap">{f.extractedText}</pre>
                  </details>
                ))}
                {d.subjects.map((s, i) => (
                  <p key={i}>
                    {s.name} — {s.description} {s.skills} · {s.credits ?? "—"}{" "}
                    crédits · {s.hours ?? "—"} h
                  </p>
                ))}
                <Results d={d} />
                {d.statut === "EN_ATTENTE" && d.report?.coverage != null && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const data = Object.fromEntries(
                        new FormData(e.currentTarget),
                      );
                      if (window.confirm("Confirmer la décision finale ?"))
                        void run(async () => {
                          await api(
                            "equivalences/" + d.id + "/decision",
                            { ...data, confirmed: true },
                            "PATCH",
                          );
                          await refresh();
                        }, "Décision enregistrée.");
                    }}
                  >
                    <label>
                      Décision
                      <select name="statut" required defaultValue="">
                        <option value="">Choisir</option>
                        <option value="ACCEPTEE">Valider</option>
                        <option value="REFUSEE">Refuser</option>
                      </select>
                    </label>
                    <label>
                      Justification
                      <textarea required name="decision" />
                    </label>
                    <button>Enregistrer la décision</button>
                  </form>
                )}
</section>)}</>:<><div className="rv-table-scroll"><table className="rv-table"><thead><tr><th>Dossier / candidat</th><th>Formation</th>{section==="preinscriptions"?<><th>Soumission</th><th>Test</th><th>Entretien</th></>:<><th>Score</th><th>Éligibilité</th></>}<th>Action</th></tr></thead><tbody>{visible.map(c=><tr key={c.id}><td><strong>{candidateName(c)}</strong><small>#{c.id}{c.candidat?.user.email?` · ${c.candidat.user.email}`:""}</small></td><td>{c.formation.nom}</td>{section==="preinscriptions"?<><td><Status value={c.statut}/>{c.dateCreation&&<small>{dayKey(c.dateCreation)}</small>}</td><td><Status value={testState(c)}/></td><td>{c.rendezVous.filter(r=>r.statut!=="ANNULE").length?c.rendezVous.filter(r=>r.statut!=="ANNULE").map(r=><div key={r.id}><Status value={r.statut}/><small>{dayKey(r.dateHeure)} · {timeKey(r.dateHeure)}</small></div>):"—"}</td></>:<><td>{c.testAdmission?.score==null?"—":<div className="rv-score"><strong>{c.testAdmission.score}/100</strong><progress max={100} value={c.testAdmission.score}/><small>Seuil {c.testAdmission.seuilAdmission}</small></div>}</td><td><Status value={testState(c)}/></td></>}<td>{section==="preinscriptions"?<button type="button" className="sc-outline-btn" onClick={()=>setExpanded(expanded===c.id?undefined:c.id)}>{expanded===c.id?"Fermer":"Consulter"}</button>:<button type="button" className="sc-outline-btn" disabled={!c.testAdmission} onClick={()=>showReview(c.id)}>Examiner</button>}</td></tr>)}</tbody></table></div>{!visible.length&&<p className="rv-empty">Aucun dossier ne correspond aux filtres.</p>}{section==="preinscriptions"&&visible.filter(c=>c.id===expanded).map(c=><section key={c.id} className="rv-detail"><div className="rv-heading"><h3>Dossier #{c.id} · {candidateName(c)}</h3><button type="button" className="sc-outline-btn" onClick={()=>setExpanded(undefined)}>Fermer</button></div><p>{c.formation.nom} · <Status value={c.statut}/></p><p>Test préalable : <Status value={testState(c)}/></p><div className="rv-inline">{c.testAdmission&&<button type="button" className="sc-outline-btn" onClick={()=>showReview(c.id)}>Examiner le test</button>}<Link className="sc-outline-btn" to="/responsable/entretiens">Calendrier des entretiens</Link><Link className="sc-outline-btn" to="/responsable/equivalences">Équivalences</Link></div></section>)}</>}
    </section>}</>}
    {selected&&section!=="equivalences"&&section!=="entretiens"&&          <form className="rv-card rv-detail"
            key={selected.id}
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              if (window.confirm("Confirmer le rapport de compétences ?"))
                void run(async () => {
                  await api(
                    "review/preinscriptions/" + selected.id + "/interview",
                    { ...data, score: Number(data.score), confirmed: true },
                    "PATCH",
                  );
                  setSelected(undefined);
                  await refresh();
                }, "Rapport enregistré.");
            }}
          >
            <div className="rv-heading"><h3>Test préalable — dossier n° {selected.id}</h3><button type="button" className="sc-outline-btn" onClick={()=>setSelected(undefined)}>Fermer</button></div>
            <p>Seuil : {selected.data.seuilAdmission}/100. {selected.data.score!=null ? `Résultat final : ${selected.data.score}/100 (non modifiable)` : "Score final à renseigner après revue."}</p>
            {selected.data.resultat&&<SkillsReport raw={selected.data.resultat}/>}{selected.data.commentaire&&<p className="rv-report">{selected.data.commentaire}</p>}
            {selected.data.progression.map((q, i) => (
              <article className="rv-question" key={i}>
                <strong>{i+1}. {q.prompt}</strong><p>{q.evaluation || "Non évaluée"}</p>
                <p>Référence — {q.reference}</p>
                <p>Réponse — {displayAnswer(q)}</p>
                <p>Critères — {q.criteria}</p>
                <p>
                  {q.reason}{" "}
                  {q.similarity != null
                    ? "Similarité indicative " + q.similarity.toFixed(2)
                    : ""}
                </p>
                <p>À vérifier — {q.toCheck?.join(", ")}</p>
              </article>
            ))}
            {selected.data.score==null && <><label>
              Score sur 100
              <input name="score" type="number" required min={0} max={100} />
            </label>
            <label>
              Points forts
              <textarea name="pointsForts" required />
            </label>
            <label>
              Difficultés
              <textarea name="difficultes" required />
            </label>
            <label>
              Appréciation
              <textarea name="commentaire" required />
            </label>
            <button disabled={selected.data.score!=null || selected.data.progression.some((q) => !q.answer)}>
              Valider le rapport
            </button></>}
          </form>
}
    </fieldset></section>;
}
