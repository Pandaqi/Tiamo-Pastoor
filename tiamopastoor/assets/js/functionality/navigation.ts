/* the dynamic buttons: go to top, go to bottom, go to random, menu dropdown */
export default class Navigation
{
    bottomBtns: HTMLButtonElement[];
    topBtns: HTMLButtonElement[];
    footer: HTMLElement;
    header: HTMLElement;
    randBtn: HTMLElement;
    menus: HTMLDetailsElement[];

    constructor()
    {
        this.bottomBtns = Array.from(document.getElementsByClassName('gotoBottomButton')) as HTMLButtonElement[];
        this.footer = document.getElementsByTagName("footer")[0];
        this.setupBottomButton();

        this.topBtns = Array.from(document.getElementsByClassName('gotoTopButton')) as HTMLButtonElement[];
        this.header = document.getElementsByTagName("header")[0];
        this.setupTopButton();

        this.randBtn = document.getElementById('randomProjectButton');
        this.setupRandomButton();

        this.menus = Array.from(document.querySelectorAll<HTMLDetailsElement>("[data-menu-dropdown]"));
        this.setupMenuDropdown();

        this.setupSmoothScroll();
    }
    
    setupBottomButton()
    {
        if(!this.bottomBtns || !this.footer) { return; }

        for(const btn of this.bottomBtns)
        {
            btn.addEventListener('click', (ev) => {
                this.footer.scrollIntoView({'behavior': 'smooth'}); 
                const menu = btn.closest("details");
                if(menu) { menu.open = false; }
                ev.preventDefault();
                return false;
            })
        }
    }
    
    setupTopButton()
    {
        if(!this.topBtns || !this.header) { return; }

        for(const btn of this.topBtns)
        {
            btn.addEventListener('click', (ev) => {
                this.header.scrollIntoView({'behavior': 'smooth'}); 
                ev.preventDefault();
                return false;
            })
        }
    }

    setupRandomButton()
    {
        if(!this.randBtn) { return; }
        this.randBtn.addEventListener('click', (ev) => {
            const metadataNode = document.getElementById("hidden-hugo-metadata");
            if(!metadataNode || !metadataNode.dataset.pages) { return false; }
            
            const projectList = metadataNode.dataset.pages.split(",");
            const randIdx = Math.floor(Math.random() * projectList.length);
            const randURL = projectList[randIdx];
            window.location.href = randURL;
            ev.preventDefault();
            return false;
        })
    }

    setupMenuDropdown()
    {
        if(!this.menus.length) { return; }

        document.addEventListener("click", (event) => {
            const target = event.target as Node;
            for(const menu of this.menus) {
                if(menu.open && !menu.contains(target)) { menu.open = false; }
            }
        });

        document.addEventListener("keydown", (event) => {
            if(event.key !== "Escape") { return; }
            for(const menu of this.menus) {
                if(!menu.open) { continue; }
                menu.open = false;
                const summary = menu.querySelector<HTMLElement>("summary");
                summary?.focus();
            }
        });
    }

    /* Smooth scroll for all in-page links */
    setupSmoothScroll()
    {
        document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (ev) => {
                const href = anchor.getAttribute("href");
                if(!href || href === "#") { return; }
                const target = document.querySelector(href);
                if(!target) { return; }

                target.scrollIntoView({ behavior: "smooth" });
                ev.preventDefault();
            });
        });
    }
}
