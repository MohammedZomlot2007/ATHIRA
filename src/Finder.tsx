import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, Share2, X } from "lucide-react";
import { questions, matchScent } from "./match";
import { editions } from "./collection";
import { ids } from "./flight";
import { picture } from "./Compare";

export const finderLabel = (ar: boolean) =>
  ar ? "اكتشف عطرك" : "Find your scent";
export function Finder({
  ar,
  places,
  close,
  open,
  paused,
}: {
  ar: boolean;
  places: string[];
  close: () => void;
  open: (index: number) => void;
  paused: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const [answers, set] = useState<number[]>([]);
  const [feedback, report] = useState(""),
    [manual, showText] = useState("");
  const pick = (en: string, arabic: string) => (ar ? arabic : en);
  const i = answers.length,
    step = questions[i],
    which = i === 3 ? matchScent(answers) : -1;
  const result = editions[which];
  const Back = ar ? ArrowRight : ArrowLeft;
  useLayoutEffect(() => {
    const d = dialog.current!,
      html = document.documentElement,
      old = html.style.overflow;
    d.showModal();
    html.style.overflow = "hidden";
    return () => {
      d.close();
      html.style.overflow = old;
    };
  }, []);
  useLayoutEffect(() => {
    dialog.current?.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
    report("");
    showText("");
  }, [i]);
  async function share() {
    const text = pick(
      "My ATHIRA fragrance is " + result.name + " — " + result.notes + ".",
      "عطري من أثيرة هو " + result.ar + " — " + result.arabic + ".",
    );
    const url = new URL(location.href);
    url.hash = ids[which];
    url.search = "";
    // Local and file previews never send a private path to the share sheet.
    const publicUrl =
      url.protocol === "https:" &&
      !/^(localhost|127\.|\[::1\])/.test(url.hostname);
    const data = {
      title: "ATHIRA",
      text,
      ...(publicUrl ? { url: url.href } : {}),
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const copy = text + (publicUrl ? " " + url.href : "");
    try {
      await navigator.clipboard.writeText(copy);
      report(pick("Result copied", "تم نسخ النتيجة"));
    } catch {
      showText(copy);
      report(pick("Select and copy your result", "حدّد النتيجة وانسخها"));
    }
  }
  return (
    <dialog
      ref={dialog}
      className="finder"
      onCancel={close}
      aria-label={finderLabel(ar)}
      data-still={paused}
    >
      <div className="finder-bar">
        <button
          type="button"
          disabled={!i}
          aria-label={pick("Back", "رجوع")}
          onClick={() => set(answers.slice(0, -1))}
        >
          <Back size={19} />
        </button>
        <span>{finderLabel(ar)}</span>
        <button
          type="button"
          onClick={close}
          aria-label={pick("Close", "إغلاق")}
        >
          <X size={21} />
        </button>
      </div>
      {step ? (
        <section className="questions" key={i}>
          <small dir="ltr">0{i + 1}　/　03</small>
          <h2 tabIndex={-1} ref={title}>
            {step.title[+ar]}
          </h2>
          <div className="choices">
            {step.order.map((n, j) => (
              <button
                type="button"
                key={n}
                onClick={() => set([...answers, n])}
                style={
                  {
                    "--hue": editions[n].ink,
                    "--delay": j * 0.042 + "s",
                  } as CSSProperties
                }
              >
                <img
                  alt=""
                  src={places[n]}
                  style={{
                    objectPosition: [
                      "74% 75%",
                      "87% 20%",
                      "15% 76%",
                      "91% 43%",
                      "84% 12%",
                    ][n],
                  }}
                />
                <span>{step.options[n][+ar]}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section
          className="match"
          style={
            {
              "--hue": result.ink,
              "--world": "url(" + places[which] + ")",
            } as CSSProperties
          }
        >
          <small>{pick("Your signature scent", "العطر الأقرب إليك")}</small>
          <h2 ref={title} tabIndex={-1}>
            {ar ? result.ar : result.name}
          </h2>
          <button
            type="button"
            className="match-view"
            onClick={() => open(which)}
            aria-label={pick("Explore the bottle", "استكشف الزجاجة")}
          >
            <img alt="" src={picture(which)} />
          </button>
          <p>{ar ? result.arabic : result.notes}</p>
          <div className="match-actions">
            <button onClick={() => set([])}>
              <RotateCcw size={16} />
              {pick("Try again", "جرّب مجددًا")}
            </button>
            <a href={"#" + ids[which]} onClick={close}>
              {pick("Enter the scene", "شاهد المشهد")}
            </a>
            <button onClick={share}>
              <Share2 size={16} />
              {pick("Share result", "شارك النتيجة")}
            </button>
          </div>
          <span role="status">{feedback}</span>
          {manual && (
            <textarea
              aria-label={pick("My result", "نتيجتي")}
              readOnly
              value={manual}
              onFocus={(e) => e.target.select()}
            />
          )}
        </section>
      )}
    </dialog>
  );
}
