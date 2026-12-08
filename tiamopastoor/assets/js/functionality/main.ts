import Navigation from "./navigation"
import TOC from "./toc"
import ThemeSwitcher from "./theme-switcher";
import Images from "./images";
import Animations from "./animations";
import Search from "./search";

const navigation = new Navigation();
const toc = new TOC();
const themeSwitcher = new ThemeSwitcher();
const images = new Images();
const animations = new Animations();
const search = new Search();

// @ts-ignore
window.TIAMO_TOOLS = {
    navigation: navigation,
    toc: toc,
    themeSwitcher: themeSwitcher,
    images: images,
    animations: animations,
    search: search
}
