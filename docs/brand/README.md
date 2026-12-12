# PAGALBA prekės ženklas

Logotipo idėja – „raidė p, kuri kalba“. Raidė p nubraižyta kaip kalbos burbulas: apskritimas, iš kurio krašto liestine nusileidžia stiebas su 45° kirčiu. Tai ir burbulo uodega, ir išdrožto pieštuko smaigalys. Žodženklis „pagalba“ nubraižytas iš tų pačių modulių (x aukštis = 100 vienetų, stiebas 23, apvalus šonas 25, horizontalūs brūkšniai 20,5, apvalių formų perlipimas 2).

## Failai

| Failas | Kam naudoti |
| --- | --- |
| `pagalba-logotipas.svg` | Pagrindinis logotipas šviesiems fonams |
| `pagalba-logotipas-tamsiam-fonui.svg` | Tamsiems fonams: baltos raidės, p – „Dangaus“ spalva |
| `pagalba-logotipas-baltas.svg` | Kobalto ir kitiems sodriems fonams |
| `pagalba-logotipas-juodas.svg` | Vienspalvei spaudai ir dokumentams |
| `pagalba-zenklas.svg` | Ženklas atskirai |
| `pagalba-ikona.svg`, `pagalba-ikona-512.png` | Programėlės ikona |
| `pagalba-ikona-tamsi.svg` | Tamsi ikonos versija |
| `favicon.svg` | Mažų dydžių (16–32 px) versija: storesnis brūkšnys, trumpesnė uodega |

Programoje ženklas naudojamas komponente `src/components/layout/brand.tsx`. Favicon ir telefono ikona yra `public/icon.svg`, `public/favicon-32.png` ir `public/apple-touch-icon.png`.

Jei nustatymuose pakeičiamas platformos pavadinimas, vietoj žodženklio rodomas ženklas ir naujas pavadinimas. Įkeltas savas logotipas turi pirmenybę.

## Spalvos

| Pavadinimas | HEX | Paskirtis | Kontrastas |
| --- | --- | --- | --- |
| Kobaltas | `#2D5BD8` | Ženklas, mygtukai, nuorodos | baltas tekstas 5,83:1 |
| Tamsus kobaltas | `#2349B8` | Užvedimo ir paspaudimo būsenos | baltas tekstas 7,73:1 |
| Rašalas | `#171C28` | Žodženklis ir tekstas | ant popieriaus 15,73:1 |
| Dangus | `#8DA8F6` | Ženklas tamsiame fone | ant rašalo 7,35:1 |
| Popierius | `#F6F6F3` | Pagrindinis fonas | su rašalu 15,73:1 |
| Rūkas | `#EDF1FC` | Švelnūs paviršiai ir žymos | su rašalu 15,07:1 |

Šriftai: Manrope (antraštės) ir Inter (tekstas ir sąsaja).

## Taisyklės

- Aplink logotipą palikite laisvą plotą, ne mažesnį nei x – raidės „a“ aukštis.
- Mažiausias dydis: žodženklis 80 px pločio ekrane ir 20 mm spaudoje; ženklas 16 px ir 5 mm (naudokite mažų dydžių versiją).
- Netempkite, nepasukite, nekeiskite spalvų, nedėkite šešėlių ar kitų efektų ir neperrinkite logotipo kitu šriftu.
- Nedėkite logotipo ant panašios spalvos fono: kontrastas tarp ženklo ir fono turi būti ne mažesnis nei 4,5:1.
