import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import { getDb } from "./index";
import { fallbeispieleScenarios } from "./schema";

export type Pathway = "ausbildung" | "anerkennung" | "chancenkarte" | "study";
export type MilestoneCategory = "language" | "documents" | "finances" | "embassy";

export type MilestoneTemplate = {
  pathway: Pathway;
  stepCode: string;
  title: string;
  category: MilestoneCategory;
};

export type ScenarioSeed = {
  title: string;
  category: "shift_handover" | "pflegeplanung" | "patient_intake" | "doctor_call";
  level: "B1" | "B2";
  promptDe: string;
  promptEnHint: string;
  modelAnswerDe: string;
  isFreePreview: boolean;
};

export const milestoneTemplates: MilestoneTemplate[] = [
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_language_b1",
    title: "Reach B1 German (Goethe, telc, or ÖSD)",
    category: "language",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_language_pflege",
    title: "Practice Pflege vocabulary for the training interview",
    category: "language",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_documents_certificates",
    title: "Prepare school certificates and a translated passport",
    category: "documents",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_documents_contract",
    title: "Secure a signed Ausbildung contract",
    category: "documents",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_finances_stipend",
    title: "Confirm the training stipend or blocked-account proof",
    category: "finances",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_finances_insurance",
    title: "Arrange health insurance for the training period",
    category: "finances",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_embassy_appointment",
    title: "Book the embassy appointment for the training visa",
    category: "embassy",
  },
  {
    pathway: "ausbildung",
    stepCode: "ausbildung_embassy_file",
    title: "Complete the visa file: contract, insurance, and funds",
    category: "embassy",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_language_b1",
    title: "Reach B1 German for the recognition file",
    category: "language",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_language_pflege",
    title: "Pass telc Deutsch B1·B2 Pflege",
    category: "language",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_documents_diploma",
    title: "Collect diploma, transcripts, and passport copies",
    category: "documents",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_documents_application",
    title: "Submit the application to the Anerkennung authority",
    category: "documents",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_finances_course",
    title: "Show funds for the Anpassungslehrgang or Kenntnisprüfung",
    category: "finances",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_finances_insurance",
    title: "Arrange German health insurance",
    category: "finances",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_embassy_appointment",
    title: "Book the visa appointment for recognition",
    category: "embassy",
  },
  {
    pathway: "anerkennung",
    stepCode: "anerkennung_embassy_contract",
    title: "Prepare the adaptation contract or job offer for the embassy",
    category: "embassy",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_language_german",
    title: "Document German at A1 or higher for opportunity-card points",
    category: "language",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_language_points",
    title: "Gather language certificates that add points",
    category: "language",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_documents_degree",
    title: "Prepare your degree, passport, and CV",
    category: "documents",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_documents_qualification",
    title: "Collect proof of your vocational qualification or degree",
    category: "documents",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_finances_subsistence",
    title: "Show subsistence funds for the opportunity card",
    category: "finances",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_finances_insurance",
    title: "Plan health-insurance cover for the job-search stay",
    category: "finances",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_embassy_appointment",
    title: "Book the Chancenkarte embassy appointment",
    category: "embassy",
  },
  {
    pathway: "chancenkarte",
    stepCode: "chancenkarte_embassy_biometrics",
    title: "Submit biometrics and the points evidence",
    category: "embassy",
  },
  {
    pathway: "study",
    stepCode: "study_language_admission",
    title: "Reach the language level named in the admission letter",
    category: "language",
  },
  {
    pathway: "study",
    stepCode: "study_language_exam",
    title: "Register for TestDaF, DSH, or telc if the university requires it",
    category: "language",
  },
  {
    pathway: "study",
    stepCode: "study_documents_admission",
    title: "Obtain the university admission letter",
    category: "documents",
  },
  {
    pathway: "study",
    stepCode: "study_documents_certificates",
    title: "Prepare certificates, passport, and translations",
    category: "documents",
  },
  {
    pathway: "study",
    stepCode: "study_finances_blocked_account",
    title: "Open a Sperrkonto for the required amount",
    category: "finances",
  },
  {
    pathway: "study",
    stepCode: "study_finances_insurance",
    title: "Arrange student health insurance",
    category: "finances",
  },
  {
    pathway: "study",
    stepCode: "study_embassy_appointment",
    title: "Book the student-visa appointment",
    category: "embassy",
  },
  {
    pathway: "study",
    stepCode: "study_embassy_file",
    title: "Submit the visa file: admission, funds, and insurance",
    category: "embassy",
  },
];

export const fallbeispiele: ScenarioSeed[] = [
  {
    title: "Frühdienst: leichte Rückenschmerzen",
    category: "shift_handover",
    level: "B1",
    isFreePreview: true,
    promptDe:
      "Sie übergeben den Frühdienst. Frau Müller, 74 Jahre, klagte heute Morgen über leichte Rückenschmerzen. Sie hat Paracetamol bekommen und liegt jetzt ruhig. Schreiben Sie eine kurze mündliche Übergabe (4–6 Sätze).",
    promptEnHint:
      "Give a short shift handover: who the patient is, the complaint, what you gave, and how she is now. Use polite, simple clinical German.",
    modelAnswerDe:
      "Guten Morgen. Ich übergebe Frau Müller, 74 Jahre. Sie klagte heute Morgen über leichte Rückenschmerzen. Ich habe ihr nach Anordnung Paracetamol gegeben. Jetzt liegt sie ruhig im Bett und die Schmerzen sind leichter. Bitte beobachten Sie sie im Frühdienst weiter und fragen Sie nach, ob die Schmerzen wieder stärker werden.",
  },
  {
    title: "Medikamentenübergabe bei Bluthochdruck",
    category: "shift_handover",
    level: "B1",
    isFreePreview: false,
    promptDe:
      "Herr Becker, 68 Jahre, hat um 7 Uhr einen Blutdruck von 165/95 mmHg. Die Morgenmedikation steht noch aus. Übergeben Sie den Spätdienst in 4–6 Sätzen.",
    promptEnHint:
      "State the vital sign, say the morning medication has not been given yet, and ask the next shift to give it and recheck the blood pressure.",
    modelAnswerDe:
      "Ich übergebe Herrn Becker, 68 Jahre. Um 7 Uhr hatte er einen Blutdruck von 165/95 mmHg. Die Morgenmedikation hat er noch nicht bekommen. Bitte geben Sie die Tabletten nach Anordnung und messen Sie den Blutdruck danach erneut. Er ist wach, ansprechbar und hat keine Schmerzen angegeben.",
  },
  {
    title: "Sturz in der Nacht",
    category: "shift_handover",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Frau Schulz, 81 Jahre, ist gegen 2 Uhr auf dem Weg zur Toilette gestürzt. Sie war kurz verwirrt, hat keine sichtbare Verletzung und wurde vom Nachtdienst Arzt gesehen. Schreiben Sie eine präzise Übergabe mit Risiko und weiterer Beobachtung.",
    promptEnHint:
      "Hand over a fall: time, what happened, medical review, current status, and the monitoring the next shift must continue.",
    modelAnswerDe:
      "Zur Übergabe: Frau Schulz, 81 Jahre, ist gegen 2 Uhr auf dem Weg zur Toilette gestürzt. Unmittelbar danach war sie kurzzeitig verwirrt, eine sichtbare Verletzung bestand nicht. Der ärztliche Hintergrund hat sie gesehen und keine akute Intervention angeordnet. Derzeit ist sie zeitlich und örtlich orientiert, klagt nicht über Schmerzen und liegt im Bett. Bitte führen Sie die Sturzprophylaxe konsequent fort, begleiten Sie Toilettengänge und kontrollieren Sie Vigilanz sowie Schmerzen im weiteren Verlauf.",
  },
  {
    title: "Postoperativer erster Tag",
    category: "shift_handover",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Herr Yilmaz, 59 Jahre, erster Tag nach einer Hüft-TEP. Die Redon-Drainage förderte über Nacht 80 ml, die Schmerzmittelgabe wirkt, er hat noch nicht mobilisiert. Formulieren Sie die Übergabe für die Frühschicht.",
    promptEnHint:
      "Include operation day, drain output, pain control, and that mobilisation has not started. Ask the next shift to continue checks.",
    modelAnswerDe:
      "Ich übergebe Herrn Yilmaz, 59 Jahre, erster postoperativer Tag nach Hüft-TEP. Die Redon-Drainage hat über Nacht etwa 80 ml gefördert, der Verband ist trocken. Die angeordnete Schmerzmedikation wirkt, er gibt die Schmerzen aktuell mit 3 von 10 an. Eine Mobilisation hat noch nicht stattgefunden. Bitte kontrollieren Sie Drainage, Verband und Schmerzen und mobilisieren Sie ihn nach ärztlicher Anordnung mit der Physiotherapie.",
  },
  {
    title: "Dekubitusprophylaxe bei Immobilität",
    category: "pflegeplanung",
    level: "B1",
    isFreePreview: true,
    promptDe:
      "Frau Klein, 86 Jahre, ist weitgehend bettlägerig und hat gefährdete Haut an der Ferse. Schreiben Sie ein kurzes Pflegeziel und zwei Maßnahmen auf Deutsch.",
    promptEnHint:
      "Write one care goal and two measures: pressure relief and skin inspection. Keep the German at B1.",
    modelAnswerDe:
      "Pflegeziel: Die Haut von Frau Klein bleibt intakt, besonders an der Ferse. Maßnahmen: Ich lagere sie alle zwei Stunden um und entlaste die Ferse mit einem Kissen. Zusätzlich prüfe ich die Haut bei jeder Lagerung auf Rötung und dokumentiere den Befund.",
  },
  {
    title: "Flüssigkeitsaufnahme dokumentieren",
    category: "pflegeplanung",
    level: "B1",
    isFreePreview: false,
    promptDe:
      "Herr Nowak trinkt zu wenig. Die Anordnung lautet: Trinkmenge beobachten, Ziel 1,5 Liter am Tag. Formulieren Sie das Pflegeproblem, das Ziel und eine Maßnahme.",
    promptEnHint:
      "Name the problem (low fluid intake), the 1.5 litre goal, and one practical measure such as offering drinks regularly.",
    modelAnswerDe:
      "Pflegeproblem: Herr Nowak trinkt zu wenig. Pflegeziel: Er trinkt bis zum Abend etwa 1,5 Liter. Maßnahme: Ich biete ihm jede Stunde ein Getränk an, stelle das Glas in seine Reichweite und dokumentiere die Trinkmenge.",
  },
  {
    title: "Schmerzassessment und Maßnahmenplan",
    category: "pflegeplanung",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Frau Adeyemi, 54 Jahre, hat nach einer Abdominal-OP starke Schmerzen, NRS 7. Schreiben Sie einen kurzen Pflegeplan: Assessment, Ziel und zwei Maßnahmen inklusive Evaluation.",
    promptEnHint:
      "Use a pain score, a realistic goal, medication plus a non-drug measure, and say when you will evaluate again.",
    modelAnswerDe:
      "Assessment: Frau Adeyemi gibt am ersten postoperativen Tag starke Wundschmerzen an, NRS 7, verstärkt bei Bewegung. Ziel: Die Schmerzstärke sinkt innerhalb von 30 Minuten auf höchstens NRS 3, sodass sie ruhen und später mobilisieren kann. Maßnahmen: Verabreichung des angeordneten Analgetikums, zusätzlich Lagerung mit entlasteter Bauchdecke und ruhige Atemanleitung. Evaluation: Erneute Schmerzeinschätzung nach 30 Minuten und Dokumentation von Wirkung und Nebenwirkungen.",
  },
  {
    title: "Sturzrisiko bei Demenz",
    category: "pflegeplanung",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Herr Hoffmann, 79 Jahre, mittelschwere Demenz, steht nachts allein auf und ist schon einmal gestürzt. Schreiben Sie einen Pflegeplan mit Risiko, Ziel und konkreten Maßnahmen für die Nacht.",
    promptEnHint:
      "Describe the night-time fall risk and measures that protect him without restraining him. Include observation and the environment.",
    modelAnswerDe:
      "Risiko: Herrn Hoffmann gefährdet seine mittelschwere Demenz in Kombination mit nächtlicher Unruhe vor einem erneuten Sturz. Ziel: Er bleibt in der Nacht verletzungsfrei und findet Orientierung zur Toilette. Maßnahmen: Nachtlicht und freie Laufwege, Toilettengang vor dem Schlafengehen und bei den Rundgängen, Griff in Reichweite sowie ein niedrig eingestelltes Bett mit Sturzmatte. Fixierung setze ich nicht ein. Ich beobachte ihn engmaschig und dokumentiere Unruhe, Aufstehen und jede Beinahe-Sturz-Situation.",
  },
  {
    title: "Stationäre Aufnahme: Kurzprofil",
    category: "patient_intake",
    level: "B1",
    isFreePreview: true,
    promptDe:
      "Eine neue Patientin kommt auf die Station: Frau Okonkwo, 62 Jahre, Einweisung wegen Luftnot. Stellen Sie fünf Aufnahmefragen auf Deutsch, die Sie ihr stellen würden. Schreiben Sie auch eine kurze Vorstellung von sich.",
    promptEnHint:
      "Introduce yourself and ask about the reason for admission, pain or breathlessness, allergies, medication, and how she feels right now. Use Sie.",
    modelAnswerDe:
      "Guten Tag, Frau Okonkwo. Ich bin Ihre Pflegefachperson und nehme Sie auf der Station auf. Was führt Sie heute ins Krankenhaus? Seit wann haben Sie Luftnot? Haben Sie Schmerzen, und wie stark sind sie? Haben Sie Allergien oder nehmen Sie regelmäßig Medikamente? Wie fühlen Sie sich im Moment?",
  },
  {
    title: "Allergien und Dauermedikation",
    category: "patient_intake",
    level: "B1",
    isFreePreview: false,
    promptDe:
      "Bei der Aufnahme sagt Herr Diallo, er vertrage Penicillin nicht und nehme morgens eine Tablette gegen den Blutdruck. Schreiben Sie, wie Sie das nachfragen und dokumentieren. 4–6 Sätze.",
    promptEnHint:
      "Confirm the allergy and the home medication, ask for the drug name, and state what you will write in the chart.",
    modelAnswerDe:
      "Herr Diallo, ich notiere: Sie vertragen Penicillin nicht. Welche Reaktion hatten Sie damals, zum Beispiel Hautausschlag oder Luftnot? Sie nehmen morgens eine Tablette gegen den Blutdruck. Wissen Sie den Namen und die Stärke? Ich dokumentiere die Allergie deutlich in der Akte und die Dauermedikation für den Arzt. Bitte sagen Sie uns sofort Bescheid, wenn Ihnen nach einem neuen Medikament unwohl wird.",
  },
  {
    title: "Entlassungsplanung nach Schlaganfall",
    category: "patient_intake",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Frau Berger, 71 Jahre, wird in drei Tagen nach einem leichten Schlaganfall entlassen. Sie lebt allein, die Tochter wohnt in einer anderen Stadt. Führen Sie ein kurzes Aufnahmegespräch zur sozialen Situation und formulieren Sie, was Sie an den Sozialdienst übergeben.",
    promptEnHint:
      "Ask about home, support, and worries. Then write a concise handover to the social worker. Do not promise services you cannot arrange yourself.",
    modelAnswerDe:
      "Frau Berger, ich möchte mit Ihnen besprechen, wie es nach der Entlassung zu Hause weitergeht. Sie leben allein, und Ihre Tochter wohnt nicht in der Nähe. Wer kann in den ersten Tagen einkaufen, kochen oder Sie zur Therapie begleiten? Gibt es eine Hausärztin und einen Pflegedienst, oder brauchen Sie dabei Unterstützung? Ich übergebe dem Sozialdienst: alleinlebend, Angehörige ortsfem, Entlassung in drei Tagen nach leichtem Schlaganfall, Bedarf an Klärung von Alltagshilfe und ambulanter Weiterversorgung. Die Entscheidung über konkrete Hilfen trifft der Sozialdienst gemeinsam mit Ihnen.",
  },
  {
    title: "Fieber an den Arzt melden",
    category: "doctor_call",
    level: "B1",
    isFreePreview: true,
    promptDe:
      "Rufen Sie den Arzt an. Herr Santos, 70 Jahre, Zimmer 12, hat 38,9 °C, der Blutdruck ist 120/70, er wirkt müde, hat aber keine Luftnot. Schreiben Sie den Anruf in 4–6 Sätzen.",
    promptEnHint:
      "Open with your name and ward, identify the patient, give temperature and blood pressure, and ask for an order. Stay calm and factual.",
    modelAnswerDe:
      "Guten Tag, hier ist die Pflege von Station 2. Es geht um Herrn Santos, 70 Jahre, Zimmer 12. Er hat Fieber von 38,9 Grad. Der Blutdruck ist 120 zu 70, er wirkt müde, hat aber keine Luftnot. Bitte kommen Sie vorbei oder sagen Sie mir, was ich geben soll.",
  },
  {
    title: "Niedriger Blutzucker",
    category: "doctor_call",
    level: "B1",
    isFreePreview: false,
    promptDe:
      "Frau Wagner, 66 Jahre, bekannter Diabetes, Blutzucker 58 mg/dl, sie schwitzt und ist noch ansprechbar. Schreiben Sie, was Sie dem Arzt am Telefon sagen.",
    promptEnHint:
      "Report the low value, the symptoms, that she is still responsive, and what you have already done or are ready to do.",
    modelAnswerDe:
      "Guten Tag, hier ist die Pflege. Frau Wagner, 66 Jahre, hat einen Blutzucker von 58 mg/dl. Sie schwitzt, ist aber wach und ansprechbar. Ich gebe ihr jetzt Traubenzucker nach Schema und messe danach erneut. Bitte sagen Sie mir, ob Sie noch etwas anordnen oder selbst kommen möchten.",
  },
  {
    title: "Akute Luftnot im Spätdienst",
    category: "doctor_call",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Herr Petrov, 77 Jahre, bekannt mit Herzinsuffizienz, wird im Spätdienst plötzlich kurzatmig. SpO2 86 % unter Raumluft, Atemfrequenz 28, Blutdruck 150/90, er sitzt aufrecht und hat feuchte Rasselgeräusche. Formulieren Sie einen dringenden Anruf beim ärztlichen Hintergrund.",
    promptEnHint:
      "Lead with urgency. Give identity, relevant history, the current numbers, and your immediate request. Use clinical German, not a casual chat.",
    modelAnswerDe:
      "Guten Abend, hier ist die Pflege der Station, ich brauche zeitnah den ärztlichen Hintergrund. Herr Petrov, 77 Jahre, bekannte Herzinsuffizienz, entwickelt akut Luftnot. Die Sättigung liegt bei 86 Prozent unter Raumluft, die Atemfrequenz bei 28, der Blutdruck bei 150 zu 90. Er sitzt aufrecht, die Atmung ist angestrengt, und bei der Auskultation höre ich feuchte Rasselgeräusche. Ich lagere ihn bereits mit erhöhtem Oberkörper und bitte um sofortige Anordnung zu Sauerstoff und weiterer Diagnostik beziehungsweise darum, dass Sie direkt kommen.",
  },
  {
    title: "SBAR an den ärztlichen Hintergrund",
    category: "doctor_call",
    level: "B2",
    isFreePreview: false,
    promptDe:
      "Nutzen Sie die SBAR-Struktur. Frau Nguyen, 45 Jahre, Tag 2 nach Appendektomie, klagt über zunehmende Bauchschmerzen, NRS 8, Puls 112, Blutdruck 95/60, Temperatur 38,4 °C, der Verband ist trocken. Sie wirkt blass und ängstlich. Bitten Sie um eine zeitnahe Beurteilung.",
    promptEnHint:
      "Structure the call as Situation, Background, Assessment, Recommendation. Include the vital signs and ask for an in-person review.",
    modelAnswerDe:
      "Situation: Hier ist die Pflege, ich melde Frau Nguyen, 45 Jahre, mit akuter Verschlechterung. Background: Sie ist am zweiten Tag nach Appendektomie, der Verband ist trocken, bisher war der Verlauf stabil. Assessment: Sie klagt über zunehmende Bauchschmerzen mit NRS 8, der Puls liegt bei 112, der Blutdruck bei 95 zu 60, die Temperatur bei 38,4 Grad. Sie ist blass, ängstlich und tachykard, eine Blutung nach außen sehe ich nicht. Recommendation: Ich bitte um eine zeitnahe persönliche Beurteilung und um Anordnung zu Monitoring, Schmerztherapie und weiterer Abklärung, bevor sich der Kreislauf weiter verschlechtert.",
  },
];

export async function seed(): Promise<{ inserted: number; skipped: number }> {
  try {
    loadEnvFile(".env.local");
  } catch {
    // Next.js loads env files for the app. The seed script reads .env.local itself.
  }

  const db = getDb();
  const existing = await db
    .select({ title: fallbeispieleScenarios.title })
    .from(fallbeispieleScenarios);
  const titles = new Set(existing.map((row) => row.title));
  const pending = fallbeispiele.filter((scenario) => !titles.has(scenario.title));

  if (pending.length > 0) {
    await db.insert(fallbeispieleScenarios).values(pending);
  }

  return { inserted: pending.length, skipped: fallbeispiele.length - pending.length };
}

function isSeedProcess(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return import.meta.url === pathToFileURL(entry).href;
}

if (isSeedProcess()) {
  seed()
    .then((result) => {
      console.log(
        `Seed complete. Inserted ${result.inserted} scenarios, skipped ${result.skipped}.`,
      );
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Seed failed";
      console.error(message);
      process.exitCode = 1;
    });
}
