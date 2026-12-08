type Dictionary = Record<string, Record<string, string>>;

const STORAGE_KEY = "tiamo-pastoor-ui-lang";

export default class I18n {
  private dictionary: Dictionary = {};
  public lang: string;
  public languages: string[] = [];

  constructor() {
    const source = document.getElementById("ui-translations");

    if (source?.textContent) {
      try {
        this.dictionary = JSON.parse(source.textContent) as Dictionary;
        this.languages = Object.keys(this.dictionary);
      } catch (error) {
        this.dictionary = {};
        this.languages = [];
      }
    }

    let saved = "";

    try {
      saved = window.localStorage.getItem(STORAGE_KEY) || "";
    } catch (error) {
      saved = "";
    }

    const initial = saved || document.documentElement.dataset.uiLang || "en";
    this.lang = this.dictionary[initial] ? initial : (this.languages[0] || "en");
    this.apply();

    document.querySelectorAll<HTMLElement>("[data-language-cycle]").forEach((button) => {
      button.addEventListener("click", () => this.cycle());
    });

    document.addEventListener("ui-theme-changed", () => this.apply());
  }

  public t(key: string): string {
    return this.dictionary[this.lang]?.[key] ?? this.dictionary.en?.[key] ?? key;
  }

  public cycle(): void {
    if (this.languages.length < 2) {
      return;
    }

    const index = this.languages.indexOf(this.lang);
    this.setLang(this.languages[(index + 1) % this.languages.length]);
  }

  public setLang(lang: string): void {
    if (!this.dictionary[lang] || lang === this.lang) {
      return;
    }

    this.lang = lang;

    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
      // Storage can be unavailable in private browsing; the switch still works.
    }

    this.apply();
    window.dispatchEvent(new CustomEvent("ui-language-changed", { detail: { lang } }));
  }

  private format(text: string): string {
    return text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  private apply(): void {
    document.documentElement.dataset.uiLang = this.lang;

    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;

      if (key) {
        element.textContent = this.t(key);
      }

      this.tagLanguage(element);
    });

    document.querySelectorAll<HTMLElement>("[data-i18n-html]").forEach((element) => {
      const key = element.dataset.i18nHtml;

      if (key) {
        element.innerHTML = this.format(this.t(key));
      }

      this.tagLanguage(element);
    });

    document.querySelectorAll<HTMLElement>("[data-i18n-placeholder]").forEach((element) => {
      const key = element.dataset.i18nPlaceholder;

      if (key) {
        element.setAttribute("placeholder", this.t(key));
      }

      this.tagLanguage(element);
    });

    document.querySelectorAll<HTMLElement>("[data-i18n-aria-label]").forEach((element) => {
      const key = element.dataset.i18nAriaLabel;

      if (key) {
        element.setAttribute("aria-label", this.t(key));
      }

      this.tagLanguage(element);
    });

    this.updateLanguageLabel();
  }

  private updateLanguageLabel(): void {
    const name = this.dictionary[this.lang]?.["lang." + this.lang] || this.lang.toUpperCase();
    const label = `${this.t("footer.language")}: ${name}`;

    document.querySelectorAll<HTMLElement>("[data-language-label]").forEach((element) => {
      element.textContent = label;
      this.tagLanguage(element);
    });
  }

  private tagLanguage(element: HTMLElement): void {
    if (this.lang === document.documentElement.lang) {
      element.removeAttribute("lang");
    } else {
      element.setAttribute("lang", this.lang);
    }
  }
}
