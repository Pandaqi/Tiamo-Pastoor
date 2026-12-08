/* Small scroll-in reveals. The CSS only hides elements that get [data-reveal],
   so the page stays readable if this script never runs. */
export default class Animations
{
    private observer: IntersectionObserver | null = null;
    readonly enabled: boolean;

    constructor()
    {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.enabled = !reduceMotion && "IntersectionObserver" in window;

        if (!this.enabled) { return; }

        const selector = [
            ".entry-grid-item",
            ".minimal-grid-item",
            ".standalone-element",
            ".book-progress",
            ".related-posts",
            ".not-found-actions",
            "footer .footer-content > aside",
        ].join(",");

        this.observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) { continue; }
                (entry.target as HTMLElement).classList.add("is-visible");
                this.observer?.unobserve(entry.target);
            }
        }, { rootMargin: "0px 0px -4% 0px", threshold: 0.05 });

        document.querySelectorAll<HTMLElement>(selector).forEach((element, index) => {
            const rect = element.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.92) { return; }

            element.dataset.reveal = "";
            element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 35}ms`);
            this.observer?.observe(element);
        });
    }
}
