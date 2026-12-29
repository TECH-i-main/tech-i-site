import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

type TabType = "business" | "meetup";

const INQUIRY_OPTIONS = [
  { value: "Webシステム・アプリ開発", label: "Webシステム・アプリ開発" },
  {
    value: "ITコンサルティング・PMO支援",
    label: "ITコンサルティング・PMO支援",
  },
  { value: "モダンWebサイト・LP制作", label: "モダンWebサイト・LP制作" },
  {
    value: "業務効率化・自動化支援（DX）",
    label: "業務効率化・自動化支援（DX）",
  },
  { value: "その他", label: "その他・全体的なご相談" },
] as const;

declare global {
  interface Window {
    __techiSelectedInquiry?: string;
  }
}

export default function ContactForm() {
  const [activeTab, setActiveTab] = useState<TabType>("business");
  const [selectedInquiryType, setSelectedInquiryType] = useState<string>(
    INQUIRY_OPTIONS[0].value,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const businessTabRef = useRef<HTMLButtonElement>(null);
  const meetupTabRef = useRef<HTMLButtonElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  // Web3Formsのアクセスキー
  const WEB3FORMS_ACCESS_KEY = "b7546ad7-6951-4c2f-ad5b-208f5bd03bc9";

  // サービスカードからの相談クリック時に該当種別を自動選択
  useEffect(() => {
    const applyInquirySelection = (inquiryType?: string) => {
      if (!inquiryType) return;
      const isValid = INQUIRY_OPTIONS.some((opt) => opt.value === inquiryType);
      if (isValid) {
        setActiveTab("business");
        setSelectedInquiryType(inquiryType);
        setSubmitStatus("idle");
      }
    };

    if (window.__techiSelectedInquiry) {
      applyInquirySelection(window.__techiSelectedInquiry);
      delete window.__techiSelectedInquiry;
    }

    const handleSelectInquiry = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      applyInquirySelection(customEvent.detail);
      delete window.__techiSelectedInquiry;
    };

    window.addEventListener("tech-i:select-inquiry", handleSelectInquiry);
    return () => {
      window.removeEventListener("tech-i:select-inquiry", handleSelectInquiry);
    };
  }, []);

  // 送信完了時に見出しへフォーカス移動（キーボード・スクリーンリーダー配慮）
  useEffect(() => {
    if (submitStatus === "success") {
      successHeadingRef.current?.focus();
    }
  }, [submitStatus]);

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const nextTab: TabType = activeTab === "business" ? "meetup" : "business";
      setActiveTab(nextTab);
      (nextTab === "business" ? businessTabRef : meetupTabRef).current?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab("business");
      businessTabRef.current?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveTab("meetup");
      meetupTabRef.current?.focus();
    }
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitStatus("success");
      } else {
        console.error("Form submission error:", result);
        setSubmitStatus("error");
        setErrorMessage(
          result.message ||
            "送信に失敗しました。時間をおいて再度お試しください。",
        );
      }
    } catch (error) {
      console.error("Form submission error:", error);
      setSubmitStatus("error");
      setErrorMessage(
        "通信エラーが発生しました。ネットワーク環境をご確認ください。",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-8 sm:p-12 shadow-2xl text-center animate-fade-in"
      >
        <div
          className="w-20 h-20 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-6"
          aria-hidden="true"
        >
          <svg
            className="w-10 h-10"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M5 13l4 4L19 7"
            ></path>
          </svg>
        </div>
        <h3
          ref={successHeadingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-white mb-4 focus:outline-none"
        >
          送信が完了しました
        </h3>
        <p className="text-gray-300 mb-8 leading-relaxed">
          お問い合わせいただき、誠にありがとうございます。
          <br />
          通常1営業日（24時間）以内を目安に、担当者よりご返信いたします。
        </p>
        <button
          type="button"
          onClick={() => setSubmitStatus("idle")}
          className="min-h-12 px-8 py-3 bg-gray-800 text-white font-semibold rounded-lg hover:bg-gray-700 transition-colors"
        >
          フォームに戻る
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-6 sm:p-10 shadow-2xl">
      {/* タブ（WAI-ARIA tablist + 色以外の下線インジケーター付き） */}
      <div
        role="tablist"
        aria-label="お問い合わせ種別"
        className="grid grid-cols-2 p-1.5 gap-1.5 bg-black/60 rounded-xl mb-8 border border-gray-800"
      >
        <button
          ref={businessTabRef}
          id="tab-business"
          type="button"
          role="tab"
          aria-selected={activeTab === "business"}
          tabIndex={activeTab === "business" ? 0 : -1}
          onClick={() => setActiveTab("business")}
          onKeyDown={handleTabKeyDown}
          className={`relative min-h-12 px-3 py-3 text-sm sm:text-base font-semibold rounded-lg transition-colors duration-200 ${
            activeTab === "business"
              ? "bg-coral-700 text-white shadow-lg after:content-[''] after:absolute after:inset-x-4 after:bottom-1 after:h-0.5 after:bg-white after:rounded-full"
              : "text-gray-300 hover:text-white hover:bg-gray-800/70"
          }`}
        >
          お仕事のご相談・お見積り
        </button>
        <button
          ref={meetupTabRef}
          id="tab-meetup"
          type="button"
          role="tab"
          aria-selected={activeTab === "meetup"}
          tabIndex={activeTab === "meetup" ? 0 : -1}
          onClick={() => setActiveTab("meetup")}
          onKeyDown={handleTabKeyDown}
          className={`relative min-h-12 px-3 py-3 text-sm sm:text-base font-semibold rounded-lg transition-colors duration-200 ${
            activeTab === "meetup"
              ? "bg-blue-700 text-white shadow-lg after:content-[''] after:absolute after:inset-x-4 after:bottom-1 after:h-0.5 after:bg-white after:rounded-full"
              : "text-gray-300 hover:text-white hover:bg-gray-800/70"
          }`}
        >
          エンジニア交流会への参加
        </button>
      </div>

      {submitStatus === "error" && (
        <div
          role="alert"
          className="mb-6 p-4 bg-coral-950/80 border border-coral-500/60 rounded-lg text-coral-100 text-sm"
        >
          {errorMessage}
        </div>
      )}

      {/* お仕事相談フォーム */}
      {activeTab === "business" && (
        <div role="tabpanel" aria-labelledby="tab-business">
          <p className="mb-6 text-center text-sm text-gray-400">
            ※ SESの協業提案や、各種営業・セールスを目的としたお問い合わせは固くお断りいたします。
          </p>

          <form
            onSubmit={handleSubmit}
            aria-label="お仕事のご相談・お見積りフォーム"
            className="space-y-6 animate-fade-in"
          >
            <input
              type="hidden"
              name="access_key"
              value={WEB3FORMS_ACCESS_KEY}
            />
            {/* メールの件名（Web3Forms側の設定） */}
            <input
              type="hidden"
              name="subject"
              value="【TECH-i】HPからのお仕事のご相談"
            />
            <input
              type="hidden"
              name="from_name"
              value="TECH-i コーポレートサイト"
            />
            {/* スパムボット対策ハニーポット（Web3Forms公式対応） */}
            <input
              type="checkbox"
              name="botcheck"
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="b_name"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  お名前{" "}
                  <span className="text-coral-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  type="text"
                  id="b_name"
                  name="name"
                  required
                  autoComplete="name"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-coral-400 focus:ring-1 focus:ring-coral-400 transition-colors"
                  placeholder="山田 太郎"
                />
              </div>
              <div>
                <label
                  htmlFor="b_email"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  メールアドレス{" "}
                  <span className="text-coral-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  type="email"
                  id="b_email"
                  name="email"
                  required
                  autoComplete="email"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-coral-400 focus:ring-1 focus:ring-coral-400 transition-colors"
                  placeholder="taro@example.com"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="b_company"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                貴社名{" "}
                <span className="text-gray-400 text-xs">（任意）</span>
              </label>
              <input
                type="text"
                id="b_company"
                name="company"
                autoComplete="organization"
                className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-coral-400 focus:ring-1 focus:ring-coral-400 transition-colors"
                placeholder="株式会社〇〇"
              />
            </div>

            <div>
              <label
                htmlFor="b_type"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                ご相談の種類
              </label>
              <div className="relative">
                <select
                  id="b_type"
                  name="inquiry_type"
                  value={selectedInquiryType}
                  onChange={(e) => setSelectedInquiryType(e.target.value)}
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg pl-4 pr-11 py-3 text-white focus:outline-none focus:border-coral-400 focus:ring-1 focus:ring-coral-400 transition-colors appearance-none cursor-pointer"
                >
                  {INQUIRY_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      className="bg-gray-900 text-white"
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  ></path>
                </svg>
              </div>
            </div>

            <div>
              <label
                htmlFor="b_message"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                ご相談内容{" "}
                <span className="text-coral-400" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="b_message"
                name="message"
                required
                rows={5}
                className="w-full bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-coral-400 focus:ring-1 focus:ring-coral-400 transition-colors"
                placeholder="現在の課題やご希望の要件、予算感・納期目安など、お分かりになる範囲でご記入ください。"
              ></textarea>
            </div>

            <div className="pt-2 flex flex-col items-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-h-12 px-12 py-3.5 bg-coral-700 hover:bg-coral-600 text-white font-bold rounded-lg transition-colors duration-200 shadow-lg shadow-coral-950/50 inline-flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <span>{isSubmitting ? "送信中..." : "送信する"}</span>
                {!isSubmitting && (
                  <svg
                    className="w-5 h-5 ml-2 -mr-1 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    ></path>
                  </svg>
                )}
              </button>
              <p className="mt-4 text-xs text-gray-400 text-center">
                ※送信後、通常1営業日（24時間）以内を目安にご返信いたします。
              </p>
            </div>
          </form>
        </div>
      )}

      {/* エンジニア交流会フォーム */}
      {activeTab === "meetup" && (
        <div role="tabpanel" aria-labelledby="tab-meetup">
          <form
            onSubmit={handleSubmit}
            aria-label="エンジニア交流会 参加フォーム"
            className="space-y-6 animate-fade-in"
          >
            <input
              type="hidden"
              name="access_key"
              value={WEB3FORMS_ACCESS_KEY}
            />
            <input
              type="hidden"
              name="subject"
              value="【TECH-i】エンジニア交流会 参加希望"
            />
            <input type="hidden" name="from_name" value="TECH-i 交流会受付" />
            <input
              type="checkbox"
              name="botcheck"
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
            />

            <div className="p-4 bg-blue-950/50 border border-blue-700/50 rounded-lg mb-6">
              <p className="text-sm text-blue-100 leading-relaxed">
                情報交換や技術トークを目的に、不定期でエンジニア交流会（オンライン/オフライン）を開催しています。
                <br />
                フリーランス、企業所属問わず、お気軽にご連絡ください！
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="m_name"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  お名前 / ハンドルネーム{" "}
                  <span className="text-coral-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  type="text"
                  id="m_name"
                  name="name"
                  required
                  autoComplete="name"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
                  placeholder="やまだ"
                />
              </div>
              <div>
                <label
                  htmlFor="m_email"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  連絡用メールアドレス{" "}
                  <span className="text-coral-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  type="email"
                  id="m_email"
                  name="email"
                  required
                  autoComplete="email"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
                  placeholder="taro@example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="m_role"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  メインの役割・職種
                </label>
                <input
                  type="text"
                  id="m_role"
                  name="role"
                  autoComplete="organization-title"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
                  placeholder="例: バックエンドエンジニア"
                />
              </div>
              <div>
                <label
                  htmlFor="m_social"
                  className="block text-sm font-medium text-gray-200 mb-2"
                >
                  X(Twitter) / GitHub等{" "}
                  <span className="text-gray-400 text-xs">（任意）</span>
                </label>
                <input
                  type="text"
                  id="m_social"
                  name="social_url"
                  autoComplete="url"
                  className="w-full min-h-12 bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
                  placeholder="https://github.com/..."
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="m_message"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                メッセージ・興味のある技術等{" "}
                <span className="text-coral-400" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="m_message"
                name="message"
                required
                rows={4}
                className="w-full bg-black/60 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
                placeholder="自己紹介や、最近気になっている技術などをご自由にどうぞ！"
              ></textarea>
            </div>

            <div className="pt-2 flex flex-col items-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-h-12 px-12 py-3.5 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-lg transition-colors duration-200 shadow-lg shadow-blue-950/50 inline-flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <span>{isSubmitting ? "送信中..." : "参加希望を送信する"}</span>
                {!isSubmitting && (
                  <svg
                    className="w-5 h-5 ml-2 -mr-1 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    ></path>
                  </svg>
                )}
              </button>
              <p className="mt-4 text-xs text-gray-400 text-center">
                ※次回の開催日程が決まり次第、メールにてご案内いたします。
              </p>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
