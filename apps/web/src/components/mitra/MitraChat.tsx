"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LANGUAGE_NAMES, usePublicLanguage } from "./PublicLanguageProvider";
import {
  isPublicLanguage,
  PUBLIC_LANGUAGES,
  type PublicLanguage,
} from "@/i18n/config";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  attachment?: string;
};

type BrowserSpeechRecognitionEvent = {
  results: SpeechRecognitionResultList;
};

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

type BrowserSpeechRecognitionConstructor =
  new () => BrowserSpeechRecognition;

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

type Translation = {
  open: string;
  title: string;
  subtitle: string;
  close: string;
  placeholder: string;
  send: string;
  upload: string;
  listening: string;
  voice: string;
  stopVoice: string;
  greeting: string;
  reply: string;
  accessibility: string;
  language: string;
};

const translations: Partial<Record<PublicLanguage, Translation>> = {
  en: {
    open: "Ask MITRA",
    title: "Ask MITRA",
    subtitle: "Engineering & technology assistant",
    close: "Close assistant",
    placeholder: "Describe your requirement...",
    send: "Send message",
    upload: "Attach file",
    listening: "Listening...",
    voice: "Voice input",
    stopVoice: "Stop listening",
    greeting:
      "Namaste! I’m MITRA. Tell me what you want to build, automate, monitor or improve. You can write in English or Nepali.",
    reply:
      "Thank you. I’ve recorded your requirement. MITRA can connect this conversation with our engineering and customer-management workflow.",
    accessibility: "Accessibility",
    language: "Language",
  },

  ne: {
    open: "MITRA लाई सोध्नुहोस्",
    title: "MITRA सहायक",
    subtitle: "इन्जिनियरिङ तथा प्रविधि सहायक",
    close: "सहायक बन्द गर्नुहोस्",
    placeholder: "आफ्नो आवश्यकता लेख्नुहोस्...",
    send: "सन्देश पठाउनुहोस्",
    upload: "फाइल संलग्न गर्नुहोस्",
    listening: "सुन्दैछ...",
    voice: "आवाजबाट लेख्नुहोस्",
    stopVoice: "सुन्न बन्द गर्नुहोस्",
    greeting:
      "नमस्ते! म MITRA हुँ। तपाईं के बनाउन, स्वचालित गर्न, अनुगमन गर्न वा सुधार गर्न चाहनुहुन्छ? नेपाली वा English मा लेख्न सक्नुहुन्छ।",
    reply:
      "धन्यवाद। तपाईंको आवश्यकता सुरक्षित गरिएको छ। MITRA ले यस संवादलाई हाम्रो इन्जिनियरिङ तथा ग्राहक व्यवस्थापन प्रक्रियासँग जोड्न सक्छ।",
    accessibility: "पहुँचयोग्यता",
    language: "भाषा",
  },

  de: {
    open: "MITRA fragen",
    title: "MITRA Assistent",
    subtitle: "Engineering- und Technologieassistent",
    close: "Assistent schließen",
    placeholder: "Beschreiben Sie Ihre Anforderung...",
    send: "Nachricht senden",
    upload: "Datei anhängen",
    listening: "Zuhören...",
    voice: "Spracheingabe",
    stopVoice: "Zuhören beenden",
    greeting:
      "Hallo! Ich bin MITRA. Beschreiben Sie, was Sie bauen oder verbessern möchten.",
    reply: "Danke. Ihre Anforderung wurde aufgenommen.",
    accessibility: "Barrierefreiheit",
    language: "Sprache",
  },

  ja: {
    open: "MITRAに相談",
    title: "MITRA アシスタント",
    subtitle: "エンジニアリング・テクノロジーアシスタント",
    close: "閉じる",
    placeholder: "要件を入力してください...",
    send: "送信",
    upload: "ファイルを添付",
    listening: "聞いています...",
    voice: "音声入力",
    stopVoice: "停止",
    greeting:
      "こんにちは。MITRAです。作りたいものや改善したいことを教えてください。",
    reply: "ありがとうございます。ご要件を記録しました。",
    accessibility: "アクセシビリティ",
    language: "言語",
  },

  zh: {
    open: "咨询 MITRA",
    title: "MITRA 助手",
    subtitle: "工程与技术助手",
    close: "关闭助手",
    placeholder: "描述您的需求...",
    send: "发送",
    upload: "附加文件",
    listening: "正在聆听...",
    voice: "语音输入",
    stopVoice: "停止聆听",
    greeting:
      "您好！我是 MITRA。请告诉我您想构建、自动化、监控或改进什么。",
    reply: "谢谢。您的需求已经记录。",
    accessibility: "无障碍",
    language: "语言",
  },

  fr: {
    open: "Demander à MITRA",
    title: "Assistant MITRA",
    subtitle: "Assistant ingénierie et technologie",
    close: "Fermer",
    placeholder: "Décrivez votre besoin...",
    send: "Envoyer",
    upload: "Joindre un fichier",
    listening: "Écoute...",
    voice: "Entrée vocale",
    stopVoice: "Arrêter",
    greeting:
      "Bonjour ! Je suis MITRA. Dites-moi ce que vous souhaitez construire ou améliorer.",
    reply: "Merci. Votre demande a été enregistrée.",
    accessibility: "Accessibilité",
    language: "Langue",
  },

  es: {
    open: "Preguntar a MITRA",
    title: "Asistente MITRA",
    subtitle: "Asistente de ingeniería y tecnología",
    close: "Cerrar",
    placeholder: "Describa su necesidad...",
    send: "Enviar",
    upload: "Adjuntar archivo",
    listening: "Escuchando...",
    voice: "Entrada de voz",
    stopVoice: "Detener",
    greeting:
      "¡Hola! Soy MITRA. Dígame qué desea construir, automatizar o mejorar.",
    reply: "Gracias. Hemos registrado su solicitud.",
    accessibility: "Accesibilidad",
    language: "Idioma",
  },

  hi: {
    open: "MITRA से पूछें",
    title: "MITRA सहायक",
    subtitle: "इंजीनियरिंग और टेक्नोलॉजी सहायक",
    close: "सहायक बंद करें",
    placeholder: "अपनी आवश्यकता लिखें...",
    send: "भेजें",
    upload: "फ़ाइल जोड़ें",
    listening: "सुन रहा है...",
    voice: "आवाज़ इनपुट",
    stopVoice: "सुनना बंद करें",
    greeting:
      "नमस्ते! मैं MITRA हूँ। बताइए आप क्या बनाना, स्वचालित करना या सुधारना चाहते हैं।",
    reply: "धन्यवाद। आपकी आवश्यकता दर्ज कर ली गई है।",
    accessibility: "सुलभता",
    language: "भाषा",
  },

  ko: {
    open: "MITRA에게 질문",
    title: "MITRA 도우미",
    subtitle: "엔지니어링 및 기술 도우미",
    close: "닫기",
    placeholder: "요구사항을 입력하세요...",
    send: "보내기",
    upload: "파일 첨부",
    listening: "듣는 중...",
    voice: "음성 입력",
    stopVoice: "중지",
    greeting:
      "안녕하세요. MITRA입니다. 만들거나 개선하고 싶은 것을 알려주세요.",
    reply: "감사합니다. 요구사항을 기록했습니다.",
    accessibility: "접근성",
    language: "언어",
  },

  it: {
    open: "Chiedi a MITRA",
    title: "Assistente MITRA",
    subtitle: "Assistente di ingegneria e tecnologia",
    close: "Chiudi",
    placeholder: "Descrivi la tua esigenza...",
    send: "Invia",
    upload: "Allega file",
    listening: "Ascolto...",
    voice: "Input vocale",
    stopVoice: "Ferma",
    greeting: "Ciao! Sono MITRA. Dimmi cosa vuoi costruire o migliorare.",
    reply: "Grazie. La tua richiesta è stata registrata.",
    accessibility: "Accessibilità",
    language: "Lingua",
  },

  pt: {
    open: "Perguntar ao MITRA",
    title: "Assistente MITRA",
    subtitle: "Assistente de engenharia e tecnologia",
    close: "Fechar",
    placeholder: "Descreva sua necessidade...",
    send: "Enviar",
    upload: "Anexar arquivo",
    listening: "Ouvindo...",
    voice: "Entrada de voz",
    stopVoice: "Parar",
    greeting: "Olá! Sou o MITRA. Diga o que deseja construir ou melhorar.",
    reply: "Obrigado. Sua solicitação foi registrada.",
    accessibility: "Acessibilidade",
    language: "Idioma",
  },

  ar: {
    open: "اسأل MITRA",
    title: "مساعد MITRA",
    subtitle: "مساعد الهندسة والتكنولوجيا",
    close: "إغلاق",
    placeholder: "صف متطلباتك...",
    send: "إرسال",
    upload: "إرفاق ملف",
    listening: "يستمع...",
    voice: "إدخال صوتي",
    stopVoice: "إيقاف",
    greeting: "مرحباً! أنا MITRA. أخبرني بما تريد بناءه أو تحسينه.",
    reply: "شكراً. تم تسجيل متطلباتك.",
    accessibility: "إمكانية الوصول",
    language: "اللغة",
  },
};

export default function MitraChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { language, setLanguage, messages: publicMessages } = usePublicLanguage();
  const t = useMemo(
    () => ({
      ...(translations[language] ?? {}),
      ...publicMessages.chat,
    }),
    [language, publicMessages.chat],
  );
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 1, role: "assistant", text: publicMessages.chat.greeting },
  ]);
  const [fontScale, setFontScale] = useState(1);
  const [isListening, setIsListening] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    setMessages((current) => {
      if (current.length !== 1) return current;

      return [{ ...current[0], text: publicMessages.chat.greeting }];
    });
  }, [publicMessages.chat.greeting]);

  useEffect(() => {
    if (!open) return;

    const SpeechRecognitionApi =
      (window as SpeechRecognitionWindow).SpeechRecognition ??
      (window as SpeechRecognitionWindow).webkitSpeechRecognition;

    if (!SpeechRecognitionApi) return;

    const recognition = new SpeechRecognitionApi();

    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";

      setInput((current) => `${current} ${transcript}`.trim());

      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [open]);

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = input.trim();

    if (!value) return;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      text: value,
    };

    const assistantMessage: Message = {
      id: Date.now() + 1,
      role: "assistant",
      text: t.reply,
    };

    setMessages((current) => [...current, userMessage, assistantMessage]);

    setInput("");
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setMessages((current) => [
      ...current,
      {
        id: Date.now(),
        role: "user",
        text: `${publicMessages.chat.attachment}: ${file.name}`,
        attachment: file.name,
      },
    ]);

    event.target.value = "";
  }

  function toggleVoice() {
    const recognition = recognitionRef.current;

    if (!recognition) {
      window.alert(
        publicMessages.chat.unsupportedVoice,
      );
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
      return;
    }

    recognition.lang = {
      en: "en-US",
      ne: "ne-NP",
      zh: "zh-CN",
      ja: "ja-JP",
      ko: "ko-KR",
      ru: "ru-RU",
      de: "de-DE",
      fr: "fr-FR",
      es: "es-ES",
      it: "it-IT",
      pt: "pt-PT",
      ar: "ar-SA",
      hi: "hi-IN",
    }[language];

    recognition.start();
    setIsListening(true);
  }

  function changeLanguage(nextLanguage: PublicLanguage) {
    setLanguage(nextLanguage);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-50 flex min-h-12 items-center gap-3 rounded-full bg-[#e55a2f] px-5 py-3 font-bold text-white shadow-2xl transition hover:-translate-y-1 hover:bg-[#f2764f]"
        aria-label={t.open}
      >
        <span aria-hidden="true">✦</span>
        <span>{t.open}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-end bg-black/30 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
        >
          <section
            className="flex h-[min(720px,94vh)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            style={{ fontSize: `${fontScale}em` }}
          >
            <header className="flex items-center justify-between bg-[#102b45] px-5 py-4 text-white">
              <div>
                <div className="font-black">{t.title}</div>
                <div className="text-xs text-slate-300">{t.subtitle}</div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid min-h-11 min-w-11 place-items-center rounded-full bg-white/10 text-xl"
                aria-label={t.close}
              >
                ×
              </button>
            </header>

            <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs leading-5 text-amber-950">
              {t.preview}
            </p>

            <div className="border-b border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="mitra-language"
                  className="text-xs font-bold text-slate-600"
                >
                  {t.language}
                </label>

                <select
                  id="mitra-language"
                  value={language}
                  onChange={(event) => {
                    const selected = event.target.value;
                    if (isPublicLanguage(selected)) changeLanguage(selected);
                  }}
                  className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {PUBLIC_LANGUAGES.map((code) => (
                    <option key={code} value={code}>
                      {LANGUAGE_NAMES[code]}
                    </option>
                  ))}
                </select>

                <span className="ml-auto text-xs font-bold text-slate-500">
                  {t.accessibility}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setFontScale((current) =>
                      Math.min(1.25, current + 0.05)
                    )
                  }
                  className="min-h-10 min-w-10 rounded-xl border border-slate-300 px-2 font-bold"
                  aria-label={t.increaseText}
                >
                  A+
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFontScale((current) =>
                      Math.max(0.9, current - 0.05)
                    )
                  }
                  className="min-h-10 min-w-10 rounded-xl border border-slate-300 px-2 font-bold"
                  aria-label={t.decreaseText}
                >
                  A−
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-[#f7f8fa] p-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      message.role === "user"
                        ? "bg-[#102b45] text-white"
                        : "bg-white text-[#13283d] shadow-sm"
                    }`}
                  >
                    <div>{message.text}</div>

                    {message.attachment && (
                      <div className="mt-2 rounded-lg bg-black/10 px-2 py-1 text-xs">
                        📎 {message.attachment}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={submitMessage}
              className="border-t border-slate-200 bg-white p-3"
            >
              <div className="mb-2 flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFile}
                  accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.xls"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm font-semibold"
                  aria-label={t.upload}
                  title={t.upload}
                >
                  📎
                </button>

                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${
                    isListening
                      ? "border-[#e55a2f] bg-[#e55a2f] text-white"
                      : "border-slate-300"
                  }`}
                  aria-label={isListening ? t.stopVoice : t.voice}
                  title={isListening ? t.stopVoice : t.voice}
                >
                  {isListening ? "●" : "🎙"}
                </button>
              </div>

              <div className="flex gap-2">
                <label htmlFor="mitra-message" className="sr-only">
                  {t.placeholder}
                </label>

                <textarea
                  id="mitra-message"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={t.placeholder}
                  rows={2}
                  className="min-h-14 min-w-0 flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#e55a2f]"
                />

                <button
                  type="submit"
                  className="min-h-14 min-w-14 rounded-2xl bg-[#e55a2f] px-4 font-black text-white hover:bg-[#f2764f]"
                  aria-label={t.send}
                >
                  →
                </button>
              </div>

              <div className="mt-2 text-center text-[11px] text-slate-500">
                {t.footer}
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
