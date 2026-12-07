"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Sheet } from "./sheet";
import { useToast } from "./toast";
import { generateDemoOtp, useAuth, type AuthProvider } from "@/lib/auth";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthStep = "main" | "otp" | "forgot";
type AuthMode = "login" | "signup";
type ContactType = "email" | "phone";

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { signIn } = useAuth();
  const notify = useToast();

  const [step, setStep] = useState<AuthStep>("main");
  const [mode, setMode] = useState<AuthMode>("login");
  const [contactType, setContactType] = useState<ContactType>("email");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [expectedOtp, setExpectedOtp] = useState("");

  function resetAndClose() {
    setStep("main");
    setOtpInput("");
    setExpectedOtp("");
    onClose();
  }

  function handleOAuth(provider: Exclude<AuthProvider, "email" | "phone" | "guest">, label: string) {
    // Prêt pour Supabase / Firebase OAuth : branchez ici supabase.auth.signInWithOAuth({ provider })
    signIn({
      name: `Utilisateur ${label}`,
      contact: `compte.${provider}@atelier.app`,
      provider,
      verified: true,
    });
    notify(`Connecté avec ${label}`);
    resetAndClose();
  }

  function handleGuest() {
    signIn({
      name: "Invité",
      contact: "Mode local sans compte",
      provider: "guest",
      verified: false,
    });
    notify("Accès invité activé");
    resetAndClose();
  }

  function handleStartVerification(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = contact.trim();
    if (!cleaned) {
      notify(contactType === "email" ? "Entrez votre adresse e-mail." : "Entrez votre numéro de téléphone.", "error");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      notify("Entrez votre prénom ou pseudo.", "error");
      return;
    }
    if (password.trim().length < 6) {
      notify("Le mot de passe doit contenir au moins 6 caractères.", "error");
      return;
    }
    const code = generateDemoOtp();
    setExpectedOtp(code);
    setOtpInput("");
    setStep("otp");
    notify(`Code de vérification (démo) : ${code}`, "info");
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otpInput.trim() !== expectedOtp) {
      notify("Code incorrect. Vérifiez le code reçu.", "error");
      return;
    }
    const fallbackName = contact.includes("@") ? contact.split("@")[0] : "Utilisateur";
    signIn({
      name: name.trim() || fallbackName,
      contact: contact.trim(),
      provider: contactType,
      verified: true,
    });
    notify(mode === "signup" ? "Compte créé et vérifié !" : "Connexion réussie !");
    resetAndClose();
  }

  function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contact.trim()) {
      notify("Entrez votre e-mail ou numéro de téléphone.", "error");
      return;
    }
    notify("Lien / code de réinitialisation envoyé !");
    setStep("main");
  }

  return (
    <Sheet
      open={open}
      onClose={resetAndClose}
      title={
        step === "otp"
          ? "Vérification du compte"
          : step === "forgot"
            ? "Mot de passe oublié"
            : mode === "login"
              ? "Connexion"
              : "Créer un compte"
      }
    >
      {step === "main" && (
        <div className="space-y-5">
          {/* Bascule Connexion / Inscription */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-zinc-950/70 p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`min-h-10 rounded-xl text-sm font-semibold transition-colors ${
                mode === "login" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`min-h-10 rounded-xl text-sm font-semibold transition-colors ${
                mode === "signup" ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              S&apos;inscrire
            </button>
          </div>

          {/* Boutons OAuth */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleOAuth("google", "Google")}
              className="flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-zinc-100 transition hover:bg-white/[0.08]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.86-3c-.98.66-2.23 1.06-3.42 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              </svg>
              Google
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("apple", "Apple")}
              className="flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-zinc-100 transition hover:bg-white/[0.08]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
              </svg>
              Apple
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("microsoft", "Microsoft")}
              className="flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-zinc-100 transition hover:bg-white/[0.08]"
            >
              <svg className="h-4 w-4" viewBox="0 0 23 23" aria-hidden="true">
                <path fill="#f35325" d="M1 1h10v10H1z" />
                <path fill="#81bc06" d="M12 1h10v10H12z" />
                <path fill="#05a6f0" d="M1 12h10v10H1z" />
                <path fill="#ffba08" d="M12 12h10v10H12z" />
              </svg>
              Microsoft
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("github", "GitHub")}
              className="flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-zinc-100 transition hover:bg-white/[0.08]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.93c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.03 11.03 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.07.78 2.15v3.19c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
              </svg>
              GitHub
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span className="h-px flex-1 bg-white/10" />
            <span>ou avec e-mail / téléphone</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          {/* Choix E-mail ou Téléphone */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setContactType("email"); setContact(""); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                contactType === "email"
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-zinc-50"
                  : "border-white/10 bg-white/[0.03] text-zinc-400"
              }`}
            >
              <Mail className="h-3.5 w-3.5" /> E-mail
            </button>
            <button
              type="button"
              onClick={() => { setContactType("phone"); setContact(""); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                contactType === "phone"
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-zinc-50"
                  : "border-white/10 bg-white/[0.03] text-zinc-400"
              }`}
            >
              <Phone className="h-3.5 w-3.5" /> Téléphone (SMS)
            </button>
          </div>

          <form onSubmit={handleStartVerification} className="space-y-3.5">
            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">Prénom ou pseudo</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Hicham"
                  className="field min-h-12 w-full"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {contactType === "email" ? "Adresse e-mail" : "Numéro de téléphone"}
              </label>
              <input
                type={contactType === "email" ? "email" : "tel"}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={contactType === "email" ? "vous@exemple.com" : "+33 6 12 34 56 78"}
                className="field min-h-12 w-full"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">Mot de passe</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => setStep("forgot")}
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                )}
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                className="field min-h-12 w-full"
              />
            </div>

            <button type="submit" className="btn-primary min-h-12 w-full">
              <ShieldCheck className="h-4 w-4" />
              {mode === "signup" ? "Recevoir le code de vérification" : "Continuer et vérifier"}
            </button>
          </form>

          <button
            type="button"
            onClick={handleGuest}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-200"
          >
            <UserRound className="h-4 w-4" /> Continuer en tant qu&apos;invité
          </button>
        </div>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <button
            type="button"
            onClick={() => setStep("main")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour
          </button>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-zinc-300">
            Un code à 6 chiffres a été envoyé à <strong className="text-zinc-50">{contact}</strong>.
            <div className="mt-2 rounded-xl bg-[var(--accent)]/15 px-3 py-2 text-xs text-zinc-200">
              Mode démo actif (sans serveur SMS/e-mail) — code généré :{" "}
              <strong className="font-mono text-sm tracking-widest text-[var(--accent)]">{expectedOtp}</strong>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Code de vérification (6 chiffres)</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="field min-h-14 w-full text-center font-mono text-2xl tracking-[0.4em]"
              autoFocus
            />
          </div>

          <button type="submit" className="btn-primary min-h-12 w-full">
            <CheckCircle2 className="h-4 w-4" /> Valider le code
          </button>
        </form>
      )}

      {step === "forgot" && (
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <button
            type="button"
            onClick={() => setStep("main")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour
          </button>
          <p className="text-sm text-zinc-400">
            Entrez l&apos;adresse e-mail ou le numéro associé à votre compte pour recevoir un code de réinitialisation.
          </p>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="vous@exemple.com ou +33 6..."
            className="field min-h-12 w-full"
          />
          <button type="submit" className="btn-primary min-h-12 w-full">
            <KeyRound className="h-4 w-4" /> Envoyer le code
          </button>
        </form>
      )}
    </Sheet>
  );
}
