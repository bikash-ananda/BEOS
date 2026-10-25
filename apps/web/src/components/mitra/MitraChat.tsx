"use client";

import {
  ChangeEvent,
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { ThumbsDown, ThumbsUp, Volume2, X } from "lucide-react";
import { usePublicLanguage } from "./PublicLanguageProvider";
import type { PublicLanguage } from "@/i18n/config";

type Source = { id: string; title: string };
type Feedback = "helpful" | "not-helpful";
type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachment?: { name: string; preview: string };
  answerId?: string;
  sources?: Source[];
  feedback?: Feedback;
};

type BrowserSpeechRecognitionEvent = { results: SpeechRecognitionResultList };
type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

const copy = {
  en: { thinking: "Thinking…", offline: "I can’t reach the assistant right now. Please email or WhatsApp our team.", source: "Sources", helpful: "Helpful", notHelpful: "Not helpful", feedback: "Thanks for the feedback.", read: "Read answer aloud", imageError: "Choose a PNG, JPEG, or WebP image smaller than 4 MB." },
  ne: { thinking: "सोच्दैछु…", offline: "अहिले सहायक उपलब्ध छैन। कृपया इमेल वा WhatsApp गर्नुहोस्।", source: "स्रोतहरू", helpful: "उपयोगी", notHelpful: "उपयोगी भएन", feedback: "प्रतिक्रियाका लागि धन्यवाद।", read: "जवाफ ठूलो स्वरमा पढ्नुहोस्", imageError: "४ MB भन्दा सानो PNG, JPEG वा WebP छवि छान्नुहोस्।" },
  zh: { thinking: "正在思考…", offline: "助手暂时无法连接。请通过电子邮件或 WhatsApp 联系我们。", source: "资料来源", helpful: "有帮助", notHelpful: "没有帮助", feedback: "感谢您的反馈。", read: "朗读回答", imageError: "请选择小于 4 MB 的 PNG、JPEG 或 WebP 图片。" },
  ja: { thinking: "回答を作成中…", offline: "現在アシスタントに接続できません。メールまたは WhatsApp でご連絡ください。", source: "参照資料", helpful: "役に立った", notHelpful: "役に立たなかった", feedback: "フィードバックありがとうございます。", read: "回答を読み上げる", imageError: "4 MB 未満の PNG、JPEG、または WebP 画像を選択してください。" },
  de: { thinking: "Denke nach…", offline: "Der Assistent ist gerade nicht erreichbar. Bitte schreiben Sie uns oder nutzen Sie WhatsApp.", source: "Quellen", helpful: "Hilfreich", notHelpful: "Nicht hilfreich", feedback: "Danke für Ihr Feedback.", read: "Antwort vorlesen", imageError: "Wählen Sie ein PNG-, JPEG- oder WebP-Bild unter 4 MB." },
  fr: { thinking: "Réflexion…", offline: "L’assistant est momentanément indisponible. Écrivez-nous ou contactez-nous sur WhatsApp.", source: "Sources", helpful: "Utile", notHelpful: "Pas utile", feedback: "Merci pour votre retour.", read: "Lire la réponse à voix haute", imageError: "Choisissez une image PNG, JPEG ou WebP de moins de 4 Mo." },
  es: { thinking: "Pensando…", offline: "El asistente no está disponible ahora. Escríbanos o contáctenos por WhatsApp.", source: "Fuentes", helpful: "Útil", notHelpful: "No es útil", feedback: "Gracias por sus comentarios.", read: "Leer respuesta en voz alta", imageError: "Elija una imagen PNG, JPEG o WebP de menos de 4 MB." },
  it: { thinking: "Sto pensando…", offline: "L’assistente non è raggiungibile ora. Scrivici o contattaci su WhatsApp.", source: "Fonti", helpful: "Utile", notHelpful: "Non utile", feedback: "Grazie per il feedback.", read: "Leggi la risposta ad alta voce", imageError: "Scegli un'immagine PNG, JPEG o WebP inferiore a 4 MB." },
  pt: { thinking: "Pensando…", offline: "O assistente está indisponível agora. Envie um e-mail ou fale conosco pelo WhatsApp.", source: "Fontes", helpful: "Útil", notHelpful: "Não é útil", feedback: "Obrigado pelo feedback.", read: "Ler resposta em voz alta", imageError: "Escolha uma imagem PNG, JPEG ou WebP com menos de 4 MB." },
} satisfies Partial<Record<PublicLanguage, { thinking: string; offline: string; source: string; helpful: string; notHelpful: string; feedback: string; read: string; imageError: string }>>;

const speechLocales: Record<PublicLanguage, string> = {
  en: "en-US", ne: "ne-NP", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR",
  ru: "ru-RU", de: "de-DE", fr: "fr-FR", es: "es-ES", it: "it-IT",
  pt: "pt-PT", ar: "ar-SA", hi: "hi-IN",
};

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function MitraChat() {
  const [open, setOpen] = useState(false);
  const [launcherPosition, setLauncherPosition] = useState<{ left: number; top: number } | null>(null);
  const [launcherReady, setLauncherReady] = useState(false);
  const launcherDrag = useRef<{ pointerId: number; startX: number; startY: number; left: number; top: number; moved: boolean } | null>(null);
  const launcherMoved = useRef(false);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mitra-assistant-position");
      if (saved) {
        const position = JSON.parse(saved) as { left?: number; top?: number };
        if (typeof position.left === "number" && Number.isFinite(position.left) && typeof position.top === "number" && Number.isFinite(position.top)) {
          setLauncherPosition({ left: position.left, top: position.top });
        }
      }
    } catch { /* Ignore invalid saved position. */ }
    setLauncherReady(true);
  }, []);
  useEffect(() => {
    if (launcherReady && launcherPosition) {
      window.localStorage.setItem("mitra-assistant-position", JSON.stringify(launcherPosition));
    }
  }, [launcherPosition, launcherReady]);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [fontScale, setFontScale] = useState(1);
  const [isListening, setIsListening] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [attachment, setAttachment] = useState<{ file: File; preview: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [conversationId, setConversationId] = useState("");
  const { language, setLanguage, messages: publicMessages } = usePublicLanguage();
  const t = publicMessages.chat;
  const ui = { ...copy.en, ...copy[language as keyof typeof copy] };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const objectUrls = useRef(new Set<string>());

  useEffect(() => {
    setMessages((current) => {
      if (!current.length || (current.length === 1 && current[0].id === "greeting")) {
        return [{ id: "greeting", role: "assistant", text: t.greeting }];
      }
      return current;
    });
  }, [t.greeting]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (typeof list.scrollTo === "function") {
      list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, isSending]);

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!open) return;
    const WindowWithSpeech = window as SpeechRecognitionWindow;
    const SpeechRecognitionApi = WindowWithSpeech.SpeechRecognition ?? WindowWithSpeech.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) return;
    const recognition = new SpeechRecognitionApi();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = speechLocales[language];
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      setInput((current) => `${current} ${transcript}`.trim());
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [open, language]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 4 * 1024 * 1024) {
      setNotice(ui.imageError);
      return;
    }
    setNotice("");
    const preview = URL.createObjectURL(file);
    objectUrls.current.add(preview);
    setAttachment({ file, preview });
  };

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input.trim();
    if (isSending || (!value && !attachment)) return;
    const userMessage: Message = {
      id: newId(), role: "user", text: value || t.attachment,
      ...(attachment ? { attachment: { name: attachment.file.name, preview: attachment.preview } } : {}),
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setAttachment(null);
    setIsSending(true);
    setNotice("");

    const form = new FormData();
    form.append("message", value || "Please describe the attached image.");
    form.append("language", language);
    if (conversationId) form.append("conversationId", conversationId);
    if (attachment) form.append("image", attachment.file);
    try {
      const response = await fetch("/api/v1/public-chat", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(150_000),
      });
      const result = await response.json() as {
        answerId?: string;
        conversationId?: string;
        answer?: string;
        sources?: Source[];
        message?: string | string[];
      };
      if (!response.ok || !result.answer) throw new Error(ui.offline);
      if (result.conversationId) setConversationId(result.conversationId);
      setMessages((current) => [...current, {
        id: result.answerId ?? newId(),
        role: "assistant",
        text: result.answer!,
        answerId: result.answerId,
        sources: result.sources ?? [],
      }]);
    } catch {
      setMessages((current) => [...current, { id: newId(), role: "assistant", text: ui.offline }]);
    } finally {
      setIsSending(false);
    }
  }

  function toggleVoice() {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setNotice(t.unsupportedVoice);
      return;
    }
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.lang = speechLocales[language];
      recognition.start();
      setIsListening(true);
    }
  }

  async function sendFeedback(message: Message, helpful: boolean) {
    if (!message.answerId || !message.sources?.length) return;
    const feedback: Feedback = helpful ? "helpful" : "not-helpful";
    setMessages((current) => current.map((item) => item.id === message.id ? { ...item, feedback } : item));
    try {
      const response = await fetch("/api/v1/public-chat/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sourceIds: message.sources.map((source) => source.id), helpful }),
      });
      if (!response.ok) throw new Error("Feedback was not saved");
      setNotice(ui.feedback);
    } catch {
      setNotice(ui.offline);
    }
  }

  function speak(text: string) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocales[language];
    window.speechSynthesis.speak(utterance);
  }

  function clampLauncher(left: number, top: number, width = 180, height = 52) {
    return {
      left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
      top: Math.max(8, Math.min(top, window.innerHeight - height - 8)),
    };
  }

  function startLauncherDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    launcherDrag.current = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      left: launcherPosition?.left ?? rect.left, top: launcherPosition?.top ?? rect.top, moved: false,
    };
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function moveLauncher(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = launcherDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    setLauncherPosition(clampLauncher(drag.left + dx, drag.top + dy, event.currentTarget.offsetWidth, event.currentTarget.offsetHeight));
  }

  function endLauncherDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = launcherDrag.current;
    if (drag?.pointerId === event.pointerId && drag.moved) {
      launcherMoved.current = true;
      event.preventDefault();
    }
    launcherDrag.current = null;
  }

  const changeLanguage = (value: string) => {
    if (value in speechLocales) setLanguage(value as PublicLanguage);
  };

  const lastCustomerMessage = [...messages].reverse().find((message) => message.role === "user")?.text;
  const whatsappText = input.trim() || lastCustomerMessage || "Hello Mitra, I would like to speak with a team member.";
  const whatsappUrl = "https://wa.me/9779768004157?text=" + encodeURIComponent(whatsappText);

  return (
    <>
      <button
        type="button"
        onPointerDown={startLauncherDrag}
        onPointerMove={moveLauncher}
        onPointerUp={endLauncherDrag}
        onPointerCancel={endLauncherDrag}
        onKeyDown={(event) => {
          const offset = event.key === "ArrowLeft" ? [-16, 0] : event.key === "ArrowRight" ? [16, 0] : event.key === "ArrowUp" ? [0, -16] : event.key === "ArrowDown" ? [0, 16] : null;
          if (!offset) return;
          event.preventDefault();
          const rect = event.currentTarget.getBoundingClientRect();
          setLauncherPosition(clampLauncher((launcherPosition?.left ?? rect.left) + offset[0], (launcherPosition?.top ?? rect.top) + offset[1], rect.width, rect.height));
        }}
        onClick={() => {
          if (launcherMoved.current) { launcherMoved.current = false; return; }
          setOpen(true);
        }}
        style={launcherPosition ? { left: launcherPosition.left, top: launcherPosition.top, right: "auto", bottom: "auto", touchAction: "none" } : { touchAction: "none" }}
        className="fixed bottom-5 right-5 z-50 flex min-h-12 items-center gap-3 rounded-full bg-[#e55a2f] px-5 py-3 font-bold text-white shadow-2xl transition hover:-translate-y-1 hover:bg-[#f2764f]"
        aria-label={t.open}
        aria-describedby="mitra-assistant-drag-hint"
        title="Drag to move. Use arrow keys when focused."
      >
        <span aria-hidden="true">✦</span><span>{t.open}</span>
      </button>
      <span id="mitra-assistant-drag-hint" className="sr-only">Drag to move the Mitra Assistant button, or use the arrow keys.</span>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-end bg-black/35 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={t.title}>
          <section className="flex h-[min(760px,94vh)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl" style={{ fontSize: `${fontScale}em` }}>
            <header className="flex items-center justify-between bg-[#102b45] px-5 py-4 text-white">
              <div><div className="font-black">{t.title}</div><div className="text-xs text-slate-300">AI · {t.subtitle}</div></div>
              <div className="flex items-center gap-2">
                <a href={`/${language}/contact`} className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20">{publicMessages.nav.contact}</a>
                <a href={whatsappUrl} className="rounded-full bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800" target="_blank" rel="noreferrer">Continue with a person on WhatsApp</a>
                <button type="button" onClick={() => setOpen(false)} className="grid min-h-11 min-w-11 place-items-center rounded-full bg-white/10 text-xl" aria-label={t.close}>×</button>
              </div>
            </header>

            <div className="border-b border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="mitra-language" className="text-xs font-bold text-slate-600">{t.language}</label>
                <select id="mitra-language" value={language} onChange={(event) => changeLanguage(event.target.value)} className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm">
                  {Object.entries({ en: "English", ne: "नेपाली", zh: "中文", ja: "日本語", ko: "한국어", ru: "Русский", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", pt: "Português", ar: "العربية", hi: "हिन्दी" }).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
                <span className="ml-auto text-xs font-bold text-slate-500">{t.accessibility}</span>
                <button type="button" onClick={() => setFontScale((size) => Math.min(1.25, size + 0.05))} className="min-h-10 min-w-10 rounded-xl border border-slate-300 px-2 font-bold" aria-label={t.increaseText}>A+</button>
                <button type="button" onClick={() => setFontScale((size) => Math.max(0.9, size - 0.05))} className="min-h-10 min-w-10 rounded-xl border border-slate-300 px-2 font-bold" aria-label={t.decreaseText}>A−</button>
              </div>
            </div>

            <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto bg-[#f7f8fa] p-4" aria-live="polite">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-[#102b45] text-white" : "bg-white text-[#13283d] shadow-sm"}`}>
                    {message.attachment && <Image src={message.attachment.preview} alt={message.attachment.name} width={360} height={240} unoptimized className="mb-2 max-h-48 max-w-full rounded-xl object-contain" />}
                    <div className="whitespace-pre-wrap">{message.text}</div>
                    {message.role === "assistant" && message.text === ui.offline && (
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                        <a className="rounded-full bg-[#102b45] px-3 py-2 text-white" href="mailto:bikashengineering100@gmail.com">bikashengineering100@gmail.com</a>
                        <a className="rounded-full bg-emerald-700 px-3 py-2 text-white" href="https://wa.me/9779768004157" target="_blank" rel="noreferrer">WhatsApp</a>
                      </div>
                    )}
                    {message.role === "assistant" && <a href={whatsappUrl} className="mt-3 inline-flex min-h-10 items-center rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800" target="_blank" rel="noreferrer">Continue with a person on WhatsApp</a>}
                    {message.sources?.length ? (
                      <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-500">
                        <strong>{ui.source}:</strong> {message.sources.map((source) => source.title).join(" · ")}
                      </div>
                    ) : null}
                    {message.role === "assistant" && message.answerId && (
                      <div className="mt-2 flex items-center gap-1">
                        <button type="button" onClick={() => speak(message.text)} className="grid min-h-9 min-w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label={ui.read} title={ui.read}><Volume2 size={16} /></button>
                        {message.sources?.length ? (
                          <>
                            <button type="button" onClick={() => void sendFeedback(message, true)} disabled={Boolean(message.feedback)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-slate-500 hover:bg-slate-100 disabled:opacity-70" aria-label={ui.helpful} title={ui.helpful}><ThumbsUp size={15} />{message.feedback === "helpful" ? ui.feedback : ""}</button>
                            <button type="button" onClick={() => void sendFeedback(message, false)} disabled={Boolean(message.feedback)} className="grid min-h-9 min-w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50" aria-label={ui.notHelpful} title={ui.notHelpful}><ThumbsDown size={15} /></button>
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isSending && <div className="w-fit rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm" aria-label={ui.thinking}>{ui.thinking}</div>}
            </div>

            <form onSubmit={submitMessage} className="border-t border-slate-200 bg-white p-3">
              <div className="mb-2 flex gap-2">
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleFile} accept="image/png,image/jpeg,image/webp" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm font-semibold" aria-label={t.upload} title={t.upload}>📎</button>
                <button type="button" onClick={toggleVoice} className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${isListening ? "border-[#e55a2f] bg-[#e55a2f] text-white" : "border-slate-300"}`} aria-label={isListening ? t.stopVoice : t.voice} title={isListening ? t.stopVoice : t.voice}>{isListening ? "●" : "🎙"}</button>
                {attachment && <span className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-100 px-3 text-xs text-slate-700"><span className="max-w-36 truncate">{attachment.file.name}</span><button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment"><X size={14} /></button></span>}
              </div>
              <div className="flex gap-2">
                <label htmlFor="mitra-message" className="sr-only">{t.placeholder}</label>
                <textarea id="mitra-message" value={input} onChange={(event) => setInput(event.target.value)} placeholder={t.placeholder} rows={2} maxLength={4000} className="min-h-14 min-w-0 flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#e55a2f]" />
                <button type="submit" disabled={isSending || (!input.trim() && !attachment)} className="min-h-14 min-w-14 rounded-2xl bg-[#e55a2f] px-4 font-black text-white hover:bg-[#f2764f] disabled:cursor-not-allowed disabled:opacity-50" aria-label={t.send}>{isSending ? "…" : "→"}</button>
              </div>
              <p role="note" className="mt-2 text-center text-[11px] leading-4 text-slate-500">{t.privacyNotice}</p>
              {notice && <p role="status" className="mt-2 text-center text-xs text-slate-600">{notice}</p>}
              <div className="mt-2 text-center text-[11px] text-slate-500">{t.footer}</div><p className="mt-2 text-center text-[11px] leading-4 text-slate-500">AI assistant. Messages may be processed by a hosted AI provider. Do not share passwords, payment details, or confidential information. <a className="underline" href={`/${language}/privacy`}>Privacy</a></p>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

