/* Light / Dark / High Contrast — cycles on click, remembers the choice */
export default class ThemeSwitcher
{
    localStorageKey: string;
    currentTheme: string;
    buttons: HTMLElement[];
    themes: string[];

    static readonly allThemes = ["light", "dark", "high-contrast"];
    static readonly labelKeys: Record<string, string> = {
        "light": "footer.themeLight",
        "dark": "footer.themeDark",
        "high-contrast": "footer.themeHighContrast",
    };

    constructor()
    {
        this.localStorageKey = "tiamo-pastoor-theme";
        this.themes = ThemeSwitcher.allThemes.filter((theme) =>
            theme !== "high-contrast" || document.documentElement.dataset.highContrast !== "false"
        );
        this.currentTheme = this.readTheme();
        this.buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-theme-toggle]"));

        this.apply();

        for (const button of this.buttons) {
            button.addEventListener("click", () => this.cycle());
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

        let fallback = document.documentElement.dataset.defaultTheme || "light";
        if (fallback === "auto") {
            const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
            fallback = prefersDark ? "dark" : "light";
        }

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

    apply()
    {
        const root = document.documentElement;
        for (const theme of ThemeSwitcher.allThemes) {
            root.classList.remove("theme-" + theme);
        }
        root.classList.add("theme-" + this.currentTheme);

        const labelKey = ThemeSwitcher.labelKeys[this.currentTheme];
        for (const button of this.buttons) {
            const label = button.querySelector("[data-theme-label]");
            if (label) { label.setAttribute("data-i18n", labelKey); }
        }

        document.dispatchEvent(new CustomEvent("ui-theme-changed"));
    }
}
