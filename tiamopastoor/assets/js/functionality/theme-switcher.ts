/* Light / Dark / High Contrast / Auto — cycles on click, remembers the choice */
export default class ThemeSwitcher
{
    localStorageKey: string;
    currentTheme: string;
    buttons: HTMLElement[];
    themes: string[];
    mediaQuery: MediaQueryList | null;

    static readonly allThemes = ["light", "dark", "high-contrast", "auto"];

    constructor()
    {
        this.localStorageKey = "tiamo-pastoor-theme";
        this.themes = ThemeSwitcher.allThemes.filter((theme) =>
            theme !== "high-contrast" || document.documentElement.dataset.highContrast !== "false"
        );
        this.currentTheme = this.readTheme();
        this.buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-theme-toggle]"));
        this.mediaQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

        this.apply();

        for (const button of this.buttons) {
            button.addEventListener("click", () => this.cycle());
        }

        if (this.mediaQuery) {
            const onSchemeChange = () => {
                if (this.currentTheme === "auto") { this.apply(); }
            };

            if (this.mediaQuery.addEventListener) {
                this.mediaQuery.addEventListener("change", onSchemeChange);
            } else {
                this.mediaQuery.addListener(onSchemeChange);
            }
        }
    }

    readTheme()
    {
        let saved = "";
        try {
            saved = window.localStorage.getItem(this.localStorageKey) || "";
        } catch (error) {
            saved = "";
        }

        if (this.themes.indexOf(saved) !== -1) { return saved; }

        const fallback = document.documentElement.dataset.defaultTheme || "light";
        return this.themes.indexOf(fallback) === -1 ? this.themes[0] : fallback;
    }

    writeTheme()
    {
        try {
            window.localStorage.setItem(this.localStorageKey, this.currentTheme);
        } catch (error) {
            // Storage can be unavailable (private browsing); the switch still works.
        }
    }

    cycle()
    {
        const currentIndex = this.themes.indexOf(this.currentTheme);
        this.currentTheme = this.themes[(currentIndex + 1) % this.themes.length];
        this.writeTheme();
        this.apply();
    }

    resolvedTheme()
    {
        if (this.currentTheme !== "auto") { return this.currentTheme; }
        return this.mediaQuery?.matches ? "dark" : "light";
    }

    apply()
    {
        const root = document.documentElement;
        for (const theme of ThemeSwitcher.allThemes) {
            root.classList.remove("theme-" + theme);
        }
        root.classList.add("theme-" + this.resolvedTheme());
        root.dataset.themeChoice = this.currentTheme;

        for (const button of this.buttons) {
            const label = button.querySelector("[data-theme-label]");
            if (!label) { continue; }

            const text = button.getAttribute("data-label-" + this.currentTheme);
            if (text) { label.textContent = text; }
        }

        document.dispatchEvent(new CustomEvent("ui-theme-changed"));
    }
}
