---
title: "Hulpmiddelen voor Wie is de Mol?-feesten!"
author: tiamopastoor
date: 2026-12-09
language: en
categories: ["Updates"]
---

Ik heb al vaker geschreven op dit blog over de vele Wie is de Mol?-activiteiten die ik in mijn leven heb georganiseerd. 

Nou ja, veel, het zullen uiteindelijk iets van tien feesten zijn geweest. Het is in ieder geval vaak genoeg dat ik over tijd **mijn eigen hulpmiddelen begon te programmeren**!

Ik maakte een simpel executiescherm: groen scherm als je op knop 1 drukte, rood scherm als je op knop 2 drukte.

Ik maakte een testprogramma. Ik voelde me heel slim als 14-jarige toen ik het ontwerp van WIDM wist na te maken, je antwoorden kon opslaan in de browser, en vervolgens een grafiek met uitslagen kon laten zien.

Even later maakte ik een simpele "slot" (kraak-de-code) website. Spelers konden daar X codes proberen. Als je de juiste raadde, kreeg je de informatie die je nodig had om het geld te vinden. Als je de pogingen had verbruikt, ging het scherm op zwart en was je klaar.

Op een gegeven moment (eind vorig jaar) keek ik naar de lijst tools die ik had gemaakt en dacht: wat een rommeltje. Dat moet ik even opruimen. Mijn 12-jarige zelf kon écht niet programmeren. Jeetje wat een rotzooi ;)

Mijn tweede gedachte was: kan ik dit niet netjes afmaken, wat meer tools toevoegen, en aanbieden aan andere mensen?

Dus dat heb ik gedaan!

## Wat is het?

Lang geleden begon ik met al mijn tools ("frameworks") een naam geven die begint met `pq-`. Dat is kort voor Pandaqi, mijn pseudoniem als programmeur en video game designer. 

Zodoende heet deze toolset dus **pq-widm**! Pandaqi Wie is de Mol, als je wilt.

* Lees de [Uitleg & Documentatie](https://pandaqi.github.io/pq-widm/).
* Of bekijk/download de [broncode op GitHub](https://github.com/Pandaqi/pq-widm/)

Ik heb mijn uiterste best gedaan om de uitleg toegankelijk maken voor de gemiddelde gebruiker. Je hoeft niks te weten van programmeren of computers. Je hoeft geen ingewikkelde tool te leren. Je kan (hopelijk) dit programmaatje meteen openen in je browser en gebruiken.

Dat was soms wel lastig, moet ik zeggen, want dit systeem kan _heel erg veel_.

* Tests afnemen
* Alles omtrent executies
* Jokers, vrijstellingen, en andere troeven regelen
* Timers
* Hints
* Digitale opdrachten uitzetten en regelen
* Al deze onderdelen fysiek printen (als je dat nodig hebt of geen schermen erbij wil betrekken!)
* Al deze onderdelen over meerdere apparaten verdelen (bijv. zodat alle spelers tegelijk de test kunnen doen op hun eigen apparaat!)
* En nog veel meer

Gebruik het als hulpje voor dat ene ding wat je nodig hebt. Of gebruik het om je hele activiteit te runnen en te managen. 

Zet het in voor een mooie test en executie, niets meer. Of gebruik alle moderne snufjes voor gave creatieve opdrachten, met camerawerk en privéchats, met codes om te kraken en hints om te kopen van molgeld, en kijk aan het einde van de avond de opgeslagen Herinneringen terug als afterparty!

## Hoe werkt dat PRECIES?

Na twintig jaar projecten en software maken heb ik in mijn ogen de "beste" manier ontdekt om dit te doen. (Totdat ik over tien jaar weer nieuwe inzichten heb en het bijschaaf, vanzelfsprekend.)

Weet je wat altijd en overal werkt? Tekstbestanden. Weet je wat elke computer of mobiel op aarde super goedkoop kan bewerken, opslaan, kopiëren, uploaden? **Tekstbestanden!**

Oftewel, alles in dit systeem kan je ontwerpen of vastleggen door het simpelweg in een tekstbestand te schrijven. Je opent de tools in je browser, gooit je tekstbestand(en) erin, en hij tovert het om tot de hele WIDM ervaring.

Bijvoorbeeld, een simpele opdracht met een timer vastleggen. Je maakt een bestand, je typt er wat in, en klaar is de molkees:

```
# Opdracht
Geld => 100
Jokers => 2
Voorbereiding => Leg vier dobbelstenen op tafel.

## Tool: Timer
Duratie => 60s

Enzovoort
```

Je hoeft niks te installeren. Je hoeft geen zware software te draaien. Al je werk is overal te lezen en te bewerken; je zit niet vast aan een bepaalde software of account. Veruit het meest flexibel, goedkoop (gratis zelfs!), universeel, geen internet nodig, alles.

Ik gebruik hetzelfde systeem voor al mijn andere frameworks, zoals die voor het maken van (pub) quizzen en (digitale) escape rooms. Het is altijd het beste gebleken van alles dat ik heb geprobeerd.

Maar ... mijn ervaringen met die frameworks leerden ook dat sommige mensen een soort diepe zielshekel hebben aan tekstbestanden en dat ze gewoon op het scherm zelf dingen willen klikken en instellen. Daarom heb ik dit ook mogelijk gemaakt. Je kan in de browser zelf je gewenste activiteit samenstellen door de juiste knoppen in te drukken en dingen in te stellen. Er moet wel bij gezegd dat dit minder krachtig is en, in mijn ogen, veel minder snel of handig ;)

Die "UI" (User Interface) voor het systeem kan nog wel eens een flinke update krijgen in de toekomst. _Als_ gebruikers graag willen dat dit precies even krachtig is als de tekstbestanden schrijven. 

(Het is veel extra werk om alle features ook in de UI te krijgen, vooral omdat UI _moeilijk is_. Voeg een paar extra knoppen toe, en het is plotseling overweldigend of moeilijk om te vinden wat je zoekt. Dus je moet weer iets nieuws verzinnen, dingen in secties opdelen, kiezen welke knoppen je in eerste instantie verbergt, bla bla. Na al die jaren durf ik te zeggen dat UI design hét voorbeeld is van "maximaal werk, minimaal resultaat".)

## Waarom kan het zoveel?

Het eerste idee was om een modern, snel systeem af te leveren voor de belangrijkste zaken. **Een mol kiezen, een test afnemen, een executie/eliminatie uitvoeren.**

Maar mijn ambitie is altijd veel te groot. Ik vond het altijd vervelend in mijn WIDM activiteiten als iedereen om de beurt de test moet doen. Dat kost gewoon te veel tijd, en ondertussen heeft de rest eigenlijk niks te doen. Dus ik wilde dat het _tegelijkertijd_ kon. Ik vond uiteindelijk een manier om dit gratis en makkelijk aan te bieden, en zo ontstonden allerlei **digitale tools**. 

* Zoals **portofoons**: verbind de mobieltjes van alle spelers met elkaar zodat ze direct kunnen chatten/audio/video gesprekken uitvoeren.
* Of het **hoofdkwartier**: zet de camera's van een paar mobieltjes aan, en al die video feeds verschijnen in het hoofdkwartier (als een soort bewakingsscherm).

Mijn ambitie was nóg groter. Ik ben zelf eigenlijk meer van de fysieke spellen en activiteiten, dus ik wilde dat de tool makkelijk **printbare versies of materieel kon maken**.

Zoals je merkt is het compleet uit de hand gelopen ;) Ik durf wel te zeggen dat dit de meest complete toolset is voor het organiseren van elke activiteit die ook maar een beetje lijkt op _Wie is de Mol?_ 

Die grootte heeft natuurlijk ook nadelen ...

## Hoe is het gemaakt?

In eerste instantie was er dus mijn eigen code. Geschreven toen ik 12 was, en 14, en 18 jaar oud. Eerst Nederlands, daarna ineens Engels. Vaak niet al te best geprogrammeerd, en zeker niet op elkaar afgestemd.

Naast deze code was er mijn ambitieuze plan. Vele bestanden vol notities over tools die ik wilde hebben. Over dat het offline en online moest werken, over hoe dat praktisch eruit moest zien, en nog meer.

Deze beide onderdelen---opzet voor code, gedetailleerd plan---heb ik toen aan een AI programmeeragent gegeven. Een gratis agent, ik had geen abonnement of iets. Dat is precies het hele punt: ik ga hier nooit geld voor vragen of iets aan verdienen :/ Ik moet inzetten op projecten die mij een beetje inkomen geven, dus dit is een hobbyproject dat ik ernaast heb gedaan in mijn vrije tijd.

Uiteindelijk heeft het iets van 5 dagen geduurd voordat AI door mijn hele plan heen was. Het had sneller gekund, maar AI verpestte het de hele tijd en ik moest het bijsturen. 

* Het wilde extreem strenge beveiliging toevoegen aan het systeem, alsof ik iets aan het maken was voor het Ministerie van Defensie.
* Het kon maar niet begrijpen dat ik het gewoon gratis en open source ging weggeven, dus het maakte zonder mijn weten allerlei plannen om het te "monetizen" en weet ik veel. Bleh.
* Het is belachelijk slecht in visueel ontwerp en web design. Dus de meeste tijd ging zitten in mijn boze instructies dat hij moest kijken naar _mijn handgemaakte ontwerp van vijf jaar geleden_, in plaats van dat compleet te negeren en iets superlelijks te doen.
* Het had sommige concepten van _Wie is de Mol?_ niet helemaal helder ;) Sommige tools waren zodanig ingebouwd dat ze de mol meteen weggaven. De onderdelen die je juist het snelste bij de hand wilde hebben had de AI helemaal diep in de instellingen verstopt. Voor dat soort dingen heb je zeker een mens nodig die begrijpt hoe mensen denken en hoe de praktische wereld in elkaar steekt.

Enerzijds is AI briljant en een geweldige uitkomst om dit soort hobbyprojecten van de grond te krijgen en af te krijgen. Anderzijds is het ongelofelijk dom en een gevecht om het op één lijn te krijgen met wat de gemiddelde _menselijke gebruiker_ wil.

Nog een paar grappige dingen:

* Mijn allereerste codes waren dus in het Nederlands. Ik kon toen nauwelijks Engels; ik kon pas net programmeren. AI heeft dit doodleuk overgenomen, dus dit is het enige project ter wereld volgens mij waarbij de code helemaal Nederlands is.
* Ik heb wel tien keer tegen AI moeten zeggen dat dit een leuke tool voor feestjes met familie en vrienden is. Hij _bleef_ maar zaniken over eindeloze privacyregels, en alles mocht niet, en niks mocht opgeslagen, en eigenlijk wilde hij gewoon niet dat de hele tool bestond. Hij had zelfs opgeschreven dat _chats_ tussen spelers (dat "Portofoon" gedeelte van mij) automatisch na twee minuten moesten worden verwijderd. Alsof het geen feestje met bekenden is maar een of andere superserieuze zaak waar staatsgeheimen worden uitgewisseld. Als ik hier niet tegenin was gegaan, dan had hij gewoon 90% van mijn plan niet gebouwd---en er 10 dagen langer over gedaan.
* Ergens heeft mijn naam in al die documenten van mij gestaan. Want AI had opgepikt dat ik Tiamo heet én dat mijn pseudoniem voor games Pandaqi is, dus die twee namen worden in _alle_ voorbeelden, documentatie, en demos gebruikt. (Naast namen zoals "Noor" en "Ada", wat natuurlijk de eerste twee namen zijn waar ik aan denk. Lekker op alfabetische volgorde ook.)

## Neee! Geen AIiiii!

Ik ga het kort houden en even mijn specifieke ervaring met dit project vertellen.

Als ik geen hulp had gehad van AI codeeragenten, dan was dit hele framework er nooit gekomen. Die ~5 handmatige tools die ik over de jaren had geschreven waren echt duizend mijl verwijderd van een bruikbaar product voor anderen. Zoiets maken en dan gratis weggeven zou maanden full-time werk zijn geweest zonder beloning. 

En nu denk je misschien dat het allemaal regenbogen en zonneschijn was. Ik had een strak plan, ik had al een begin aan de code/tools, en AI maakte dat mooi af.

Nou, nee. Het was best wel een nachtmerrie. 

Het hebben van een strak plan betekent niet dat AI zin heeft om het op te volgen. Na wekenlang gebruik ben ik nog steeds compleet verbaasd over welke beslissingen die modellen maken. Soms leveren ze geweldig werk in een mum van tijd. En soms zeg je expliciet "Doe X, Nooit Y" ... en wat denk je? AI doet vol overgave Y en absoluut geen X.

Mijn grootste les van dit project was dat AI geen mens is en dus letterlijk niet begrijpt hoe mensen denken. Het begrijpt echt niet wat praktisch is. Het voert heel letterlijk een deel van je instructie uit en stopt daar, zelfs als het een compleet onbruikbaar extreem onhandig programma oplevert.

Bijvoorbeeld, de eerste versie van AI had "technisch gezien" alle functionaliteit. Top! Maar toen ik het checkte ... 

* ... was de interface een gigantische chaos. Twintig panelen die allemaal tegelijkertijd open stonden, en driekwart daarvan zei "Dit hulpmiddel is niet in gebruik. Laadt een ander pakket!" Ik mocht AI gaan uitleggen dat het extreem zinloos is om twintig keer te herhalen dat iets _niet_ in de huidige activiteit zat.
* Nadat je een pakket/activiteit had geladen moest je héél goed zoeken om je opdrachten terug te vinden. Zo goed dat, zeg maar, _niet_ te vinden waren. AI had gewoon _nergens_ een knop of zelfs maar verwijzing naar de opdrachten die je had voorbereid. Dus het was letterlijk onmogelijk om iets te spelen. 
* Vrij cruciale onderdelen, zoals de pot of het kiezen van de mol, waren weggemoffeld in een optioneel hoekje ergens. Een spelleider zou de hele tijd vier knoppen moeten indrukken om opnieuw te ontdekken hoeveel geld er ook alweer in de pot zat, of wie ook alweer de mol was. Als je ook maar iets verkeerd deed, werd er überhaupt geen mol gekozen! (Dan kwam er weer z'n geweldig behulpzame tekst als "De Mol-tool zit niet in dit pakket." en dat was het.)

Ik had AI net dagenlang mijn hele plan laten inbouwen. Ik had alle "best practices" gevolgd om de kwaliteit van de code te garanderen, en zelf regelmatig gekeken of hij wel het juiste deed en de code er goed uitzag, en uiteindelijk een andere AI gevraagd om een kritische review te doen. Al die AIs waren heel blij met zichzelf. Die zeiden dat ze _alle_ taken hadden gedaan, en dat _alle_ tests groen waren, en dat de screenshots die ze hadden gemaakt er goed uitzagen. En _technisch gezien_ hebben ze gelijk.

Maar een mens (ik!) kijkt drie seconden naar het resultaat en weet al meteen dat het super onpraktisch en onbruikbaar is.

Ik heb meermaals een halve roman geschreven met alle fouten die moesten worden opgelost. Een eindeloze lijst aan dingen die AI had ingebouwd, maar op zo'n onhandige manier dat het er beter niet had kunnen zijn. Eindeloze voorbeelden om AI te "leren" wat praktisch is voor een mens, en dat mensen lui zijn en dus de belangrijkste dingen als eerste willen kunnen klikken, en dat mensen de pagina snel scannen en dus een duidelijke visuele hiërarchie nodig hebben.

Al die data gaat vast en zeker naar China ofzo. Soms vroeg ik me af of de AI _mij_ niet moest gaan betalen :p

Het was erg veel werk en erg frustrerend soms. Het was ook erg leerzaam: hoe design je goede praktische interfaces, en hoe communiceer je jouw ideeën/visie met een domme robot die maar niet begrijpt dat mensen niet gewoon even de code van de website uitlezen om de juiste knop te vinden.

Ja, AI maakte dit framework mogelijk, en veel sneller dan als ik het zelf had gedaan. Maar dagenlang AI bijsturen en boos toespreken alsof het een losgeslagen kind is dat wil losbreken, _hopen_ dat elke verandering de code weer wat dichter bij een werkbaar product krijgt, is niet heel plezant. Dat proces wil ik zeker niet voor elk project gebruiken.

## Opmerkingen & Toekomst

Het **nadeel** van dat AI het grootste deel heeft geprogrammeerd is dat niet alles getest is in een echt feest. Ik heb zoveel gebouwd en zelfs de dingen die getest waren zijn ingrijpend veranderd.

Het **voordeel** is dat dit systeem nu bestaat---duh---en dat fouten aanpassen ook snel is. Als je een probleem vindt, laat het weten, en waarschijnlijk kan ik het heel snel aanpassen.

Ik organiseer "slechts" ongeveer eens paar jaar zo'n activiteit. Dat is het moment waarop ik de tools zal gebruiken en in de praktijk zal testen, en alle fouten of gemiste kansen oplossen. Ik ben niet elk weekend WIDM feestjes aan het doen en zodoende alles uitgebreid aan het testen :p

Ik heb vrijwel alles gebouwd wat ik kon bedenken. Alles wat ik nodig heb gehad in het verleden _of_ toen had willen hebben. 

Ik heb dus niet een plan om nog meer toe te voegen in de toekomst, en afgaand op de paar zinnen hierboven is dat ook een slecht idee. Er moet juist tijd gestoken in het afwerken en verfijnen van wat er al is: mooiere layout, alle fouten eruit, zo praktisch en bruikbaar mogelijk. Dus dáár probeer ik op in te zetten.

Zo, nu heb ik denk ik alles wel gezegd. Gebruik mijn tools en maak mooie feesten! Laat me weten hoe het ging, goed of slecht!

Tiamo