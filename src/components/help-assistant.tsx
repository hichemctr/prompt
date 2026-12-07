"use client";

import { useState } from "react";
import { Bug, Check, Copy, HelpCircle, Mail, MessageCircleQuestion, Send, Sparkles } from "lucide-react";
import { Sheet } from "./sheet";
import { useToast } from "./toast";
import { SUPPORT_EMAIL } from "@/lib/auth";
import { useSettings } from "@/lib/storage";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

const QUICK_QUESTIONS = [
  "Comment connecter ma clé API ?",
  "Différence entre mode Express et Guidé ?",
  "Comment sauvegarder mes prompts ?",
  "Je rencontre un bug",
];

const SYSTEM_HELP_PROMPT = `Tu es l'assistant d'aide intégré de l'application "Atelier de prompts".
Tu aides les utilisateurs en français, de façon claire, concise et bienveillante.
Fonctionnalités de l'application :
- Atelier : mode Express (idée simple transformée en prompt complet) et mode Guidé (rôle, objectif, contexte, ton, format, règles).
- Bibliothèque : recherche, filtres par catégories, favoris, copie en un clic, modification et suppression.
- Modèles : structures prêtes à l'emploi rechargeables dans l'Atelier.
- Réglages : configuration de la clé API (OpenAI, Gemini, OpenRouter), choix de la couleur d'accent, gestion du compte utilisateur (e-mail/téléphone + OTP, Google/Apple/Microsoft/GitHub) et export/import de sauvegarde JSON.
- Support & Bugs : pour tout bug technique ou problème persistant, l'utilisateur peut contacter le créateur à l'adresse ${SUPPORT_EMAIL} ou utiliser l'onglet "Signaler un bug" de cette fenêtre.`;

function offlineFaqReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("clé") || q.includes("api") || q.includes("connect")) {
    return "Allez dans l'onglet **Réglages**, choisissez votre fournisseur (OpenAI, Gemini ou OpenRouter), collez votre clé API puis appuyez sur **Tester la connexion**. Sans clé API, l'application fonctionne quand même en mode hors-ligne structuré !";
  }
  if (q.includes("express") || q.includes("guid")) {
    return "Le mode **Express** transforme une simple phrase en prompt complet. Le mode **Guidé** vous laisse préciser le rôle, le contexte, le ton, le format et les règles strictes pour un résultat sur mesure.";
  }
  if (q.includes("sauvegard") || q.includes("biblioth") || q.includes("export")) {
    return "Tous vos prompts sont enregistrés automatiquement sur votre appareil. Vous pouvez aussi exporter toute votre bibliothèque en fichier JSON depuis **Réglages → Mes données**.";
  }
  if (q.includes("bug") || q.includes("problème") || q.includes("contact") || q.includes("mail")) {
    return `Si vous rencontrez un bug ou un problème technique, passez sur l'onglet **Signaler un bug** juste au-dessus ou écrivez directement à **${SUPPORT_EMAIL}**.`;
  }
  return `Je fonctionne actuellement en mode FAQ hors-ligne (connectez une clé API dans **Réglages** pour des réponses IA personnalisées). Pour toute question technique ou bug, vous pouvez aussi écrire directement à **${SUPPORT_EMAIL}**.`;
}

export function HelpAssistant() {
  const [settings] = useSettings();
  const notify = useToast();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "bug">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Bonjour ! Je suis l'assistant de l'Atelier. Posez-moi une question sur l'application ou signalez un problème.",
    },
  ]);

  // Bug form state
  const [bugType, setBugType] = useState("Bug technique");
  const [bugDesc, setBugDesc] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);

  const apiKey = settings.keys[settings.provider]?.trim() ?? "";
  const model = settings.models[settings.provider]?.trim() ?? "";

  async function sendQuestion(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { id: "u_" + Date.now(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    if (!apiKey) {
      setMessages((prev) => [
        ...prev,
        { id: "a_" + (Date.now() + 1), role: "assistant", text: offlineFaqReply(text) },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: settings.provider,
          model,
          apiKey,
          system: SYSTEM_HELP_PROMPT,
          user: text,
        }),
      });
      const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
      const reply = res.ok && data?.text ? data.text.trim() : offlineFaqReply(text);
      setMessages((prev) => [...prev, { id: "a_" + Date.now(), role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [...prev, { id: "a_" + Date.now(), role: "assistant", text: offlineFaqReply(text) }]);
    } finally {
      setLoading(false);
    }
  }

  async function copySupportEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      notify("Adresse e-mail copiée !");
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      notify("Copie impossible, sélectionnez l'adresse manuellement.", "error");
    }
  }

  function handleSendBug(e: React.FormEvent) {
    e.preventDefault();
    if (!bugDesc.trim()) {
      notify("Décrivez brièvement le problème rencontré.", "error");
      return;
    }
    const subject = encodeURIComponent(`[Atelier de prompts] ${bugType}`);
    const body = encodeURIComponent(`Type : ${bugType}\n\nDescription :\n${bugDesc.trim()}\n`);
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    notify("Ouverture de votre messagerie vers le support…");
    setBugDesc("");
  }

  return (
    <>
      {/* Bouton flottant discret accessible partout */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir l'assistance IA et le support"
        className="fixed bottom-24 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-zinc-900/90 text-[var(--accent)] shadow-xl shadow-black/50 backdrop-blur-xl transition hover:scale-105 active:scale-95 md:bottom-6 md:right-6"
      >
        <MessageCircleQuestion className="h-5 w-5" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Aide & Support">
        <div className="space-y-4">
          {/* Onglets Chat IA / Signaler un bug */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-zinc-950/70 p-1">
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={`flex min-h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition ${
                tab === "chat" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Assistant IA
            </button>
            <button
              type="button"
              onClick={() => setTab("bug")}
              className={`flex min-h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition ${
                tab === "bug" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <Bug className="h-3.5 w-3.5" /> Signaler un bug
            </button>
          </div>

          {tab === "chat" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[var(--accent)]/50 hover:text-zinc-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950/60 p-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "ml-8 bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "mr-6 border border-white/10 bg-zinc-900 text-zinc-200"
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                {loading && (
                  <div className="mr-6 rounded-2xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-xs text-zinc-400">
                    L&apos;assistant réfléchit…
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Posez votre question…"
                  className="field min-h-12 flex-1"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="btn-primary min-h-12 px-4"
                  aria-label="Envoyer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              <p className="text-center text-xs text-zinc-500">
                Un bug persistant ? Contactez{" "}
                <button
                  type="button"
                  onClick={() => setTab("bug")}
                  className="font-medium text-[var(--accent)] hover:underline"
                >
                  {SUPPORT_EMAIL}
                </button>
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs font-medium text-zinc-400">Contact direct support</p>
                <p className="mt-1 break-all font-mono text-sm font-semibold text-zinc-100">{SUPPORT_EMAIL}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => void copySupportEmail()} className="btn-ghost min-h-10 flex-1 text-xs">
                    {copiedEmail ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedEmail ? "Copié" : "Copier l'e-mail"}
                  </button>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Signalement de problème sur l'application")}`}
                    className="btn-primary min-h-10 flex-1 text-xs"
                  >
                    <Mail className="h-3.5 w-3.5" /> Ouvrir Mail
                  </a>
                </div>
              </div>

              <form onSubmit={handleSendBug} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">Type de problème</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Bug technique", "Connexion", "Suggestion"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setBugType(item)}
                        className={`rounded-xl border py-2 text-xs font-semibold transition ${
                          bugType === item
                            ? "border-[var(--accent)] bg-[var(--accent)]/15 text-zinc-50"
                            : "border-white/10 bg-white/[0.03] text-zinc-400"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">Description</label>
                  <textarea
                    rows={4}
                    value={bugDesc}
                    onChange={(e) => setBugDesc(e.target.value)}
                    placeholder="Expliquez ce qui s'est passé ou l'amélioration souhaitée…"
                    className="field w-full py-3"
                  />
                </div>

                <button type="submit" className="btn-primary min-h-12 w-full">
                  <HelpCircle className="h-4 w-4" /> Envoyer le signalement
                </button>
              </form>
            </div>
          )}
        </div>
      </Sheet>
    </>
  );
}
