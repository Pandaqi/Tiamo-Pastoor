type SearchLabels = {
  loading: string;
  result: string;
  results: string;
  none: string;
  unavailable: string;
  languageEn: string;
  languageNl: string;
};

type PagefindData = {
  url: string;
  excerpt: string;
  meta: Record<string, string>;
  filters?: Record<string, string[]>;
};

type PagefindResult = {
  data: () => Promise<PagefindData>;
};

type PagefindModule = {
  options: (options: Record<string, unknown>) => Promise<void>;
  search: (
    term: string | null,
    options?: Record<string, unknown>,
  ) => Promise<{ results: PagefindResult[] }>;
};

const PAGE_SIZE_FALLBACK = 8;
const DEBOUNCE_MS = 250;

export default class Search {
  private root: HTMLElement | null;
  private form: HTMLFormElement | null = null;
  private input: HTMLInputElement | null = null;
  private status: HTMLElement | null = null;
  private resultsList: HTMLElement | null = null;
  private more: HTMLButtonElement | null = null;
  private filters: HTMLButtonElement[] = [];
  private pagefind: PagefindModule | null = null;
  private results: PagefindResult[] = [];
  private rendered = 0;
  private pageSize = PAGE_SIZE_FALLBACK;
  private excerptLength = 28;
  private language = "all";
  private query = "";
  private timer: number | undefined;
  private requestId = 0;
  private labels: SearchLabels = {
    loading: "Loading…",
    result: "result for",
    results: "results for",
    none: "No results found.",
    unavailable: "Search is unavailable right now.",
    languageEn: "English",
    languageNl: "Nederlands",
  };

  constructor() {
    this.root = document.querySelector<HTMLElement>("[data-search-page]");

    if (!this.root) {
      return;
    }

    this.labels = {
      loading: this.root.dataset.labelLoading || this.labels.loading,
      result: this.root.dataset.labelResult || this.labels.result,
      results: this.root.dataset.labelResults || this.labels.results,
      none: this.root.dataset.labelNone || this.labels.none,
      unavailable: this.root.dataset.labelUnavailable || this.labels.unavailable,
      languageEn: this.root.dataset.labelLanguageEn || this.labels.languageEn,
      languageNl: this.root.dataset.labelLanguageNl || this.labels.languageNl,
    };

    this.form = this.root.querySelector<HTMLFormElement>("[data-search-form]");
    this.input = this.root.querySelector<HTMLInputElement>("[data-search-input]");
    this.status = this.root.querySelector<HTMLElement>("[data-search-status]");
    this.resultsList = this.root.querySelector<HTMLElement>("[data-search-results]");
    this.more = this.root.querySelector<HTMLButtonElement>("[data-search-more]");
    this.filters = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>("[data-search-language]"),
    );
    this.pageSize = Number(this.root.dataset.pageSize) || PAGE_SIZE_FALLBACK;
    this.excerptLength = Number(this.root.dataset.excerptLength) || 28;

    this.bind();
    this.restoreFromQuery();
  }

  private t(key: keyof SearchLabels): string {
    return this.labels[key];
  }

  private bind(): void {
    this.form?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.search(this.input?.value || "");
    });

    this.input?.addEventListener("input", () => {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.search(this.input?.value || "");
      }, DEBOUNCE_MS);
    });

    this.input?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.search("");
      }
    });

    this.more?.addEventListener("click", () => {
      void this.renderNext();
    });

    this.filters.forEach((button) => {
      button.addEventListener("click", () => {
        this.language = button.dataset.searchLanguage || "all";

        this.filters.forEach((other) => {
          other.setAttribute("aria-pressed", String(other === button));
        });

        if (this.query) {
          void this.search(this.query);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement;

      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }

      event.preventDefault();
      this.input?.focus();
    });
  }

  private restoreFromQuery(): void {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("q") || "";

    if (initial) {
      if (this.input) {
        this.input.value = initial;
      }

      void this.search(initial);
      return;
    }

    this.input?.focus();
  }

  private async load(): Promise<PagefindModule | null> {
    if (this.pagefind) {
      return this.pagefind;
    }

    const path = "/pagefind/pagefind.js";

    try {
      const module = (await import(/* @vite-ignore */ path)) as PagefindModule;
      await module.options({ excerptLength: this.excerptLength });
      this.pagefind = module;
    } catch (error) {
      this.setStatus(this.t("unavailable"));

      if (this.input) {
        this.input.disabled = true;
      }
    }

    return this.pagefind;
  }

  private async search(query: string): Promise<void> {
    const requestId = ++this.requestId;
    const term = query.trim();
    this.query = term;
    this.rendered = 0;
    this.results = [];

    if (this.resultsList) {
      this.resultsList.innerHTML = "";
    }

    if (this.more) {
      this.more.hidden = true;
    }

    if (!term) {
      this.setStatus("");
      this.updateUrl("");
      return;
    }

    this.setStatus(this.t("loading"));
    const pagefind = await this.load();

    if (!pagefind || requestId !== this.requestId) {
      return;
    }

    const options =
      this.language === "all"
        ? undefined
        : { filters: { language: this.language } };

    try {
      const response = await pagefind.search(term, options);

      if (requestId !== this.requestId) {
        return;
      }

      this.results = response.results;
      this.updateUrl(term);

      if (!this.results.length) {
        this.setStatus(this.t("none"));
        return;
      }

      this.refreshStatus();
      await this.renderNext(requestId);
    } catch (error) {
      this.setStatus(this.t("unavailable"));
    }
  }

  private async renderNext(requestId = this.requestId): Promise<void> {
    if (!this.resultsList) {
      return;
    }

    const next = this.results.slice(this.rendered, this.rendered + this.pageSize);
    const items = await Promise.all(next.map((result) => result.data()));

    if (requestId !== this.requestId) {
      return;
    }

    items.forEach((item) => {
      this.resultsList?.appendChild(this.createResult(item));
    });

    this.rendered += items.length;

    if (this.more) {
      this.more.hidden = this.rendered >= this.results.length;
    }
  }

  private createResult(data: PagefindData): HTMLLIElement {
    const item = document.createElement("li");
    item.className = "search-result";

    const title = data.meta?.title || data.url;

    const heading = document.createElement("h2");
    heading.className = "search-result-title";

    heading.textContent = title;

    const headingLink = document.createElement("a");
    headingLink.className = "header-link";
    headingLink.href = data.url;
    headingLink.appendChild(heading);

    const card = document.createElement("div");
    card.className = "search-result-card sketchy-box";

    const image = data.meta?.image ? this.toLocalPath(data.meta.image) : "";
    if (image) {
      const media = document.createElement("div");
      media.className = "search-result-media";

      const img = document.createElement("img");
      img.src = image;
      img.alt = title;
      img.loading = "lazy";
      img.decoding = "async";
      img.className = "no-click";
      media.appendChild(img);
      card.appendChild(media);
    }

    const body = document.createElement("div");
    body.className = "search-result-body";

    const date = this.formatDate(data.meta?.date || "", data.filters?.language?.[0] || "");
    const language = this.languageLabel(data.filters?.language?.[0] || "");
    const metaText = [date, language].filter(Boolean).join(" · ");

    if (metaText) {
      const meta = document.createElement("p");
      meta.className = "search-result-meta";
      meta.textContent = metaText;
      body.appendChild(meta);
    }

    const excerpt = document.createElement("p");
    excerpt.className = "search-result-excerpt";
    excerpt.innerHTML = data.excerpt;

    body.appendChild(excerpt);
    card.appendChild(body);
    item.append(headingLink, card);
    return item;
  }

  private formatDate(value: string, language: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) {
      return value;
    }

    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const locale = language === "nl" ? "nl-NL" : "en-US";
    return date.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  }

  private languageLabel(code: string): string {
    if (code === "en") { return this.t("languageEn"); }
    if (code === "nl") { return this.t("languageNl"); }
    return "";
  }

  private toLocalPath(url: string): string {
    try {
      return new URL(url, window.location.origin).pathname;
    } catch (error) {
      return url;
    }
  }

  private refreshStatus(): void {
    if (!this.query || !this.results.length) {
      return;
    }

    const key = this.results.length === 1 ? "result" : "results";
    this.setStatus(`${this.results.length} ${this.t(key)} “${this.query}”`);
  }

  private setStatus(text: string): void {
    if (this.status) {
      this.status.textContent = text;
    }
  }

  private updateUrl(query: string): void {
    const url = new URL(window.location.href);

    if (query) {
      url.searchParams.set("q", query);
    } else {
      url.searchParams.delete("q");
    }

    window.history.replaceState(null, "", url);
  }
}
