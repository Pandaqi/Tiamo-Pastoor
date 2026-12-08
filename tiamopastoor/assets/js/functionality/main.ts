import Navigation from "./navigation"
import TOC from "./toc"
import ThemeSwitcher from "./themeSwitcher";
import Images from "./images";
import I18n from "./i18n";
import Search from "./search";
import Animations from "./animations";

const i18n = new I18n();
const navigation = new Navigation();
const toc = new TOC();
const themeSwitcher = new ThemeSwitcher();
const images = new Images();
const animations = new Animations();
const search = new Search(i18n);

// @ts-ignore
window.TIAMO_TOOLS = {
    navigation: navigation,
    toc: toc,
    themeSwitcher: themeSwitcher,
    images: images,
    animations: animations,
    i18n: i18n,
    search: search
}
