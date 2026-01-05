# PWA Setup Uputstva

## Kako generisati ikone

1. Otvori `generate-icons.html` u browseru
2. Klikni na dugme "Generiši Ikone"
3. Klikni na svaku ikonu da je preuzmeš
4. Preuzete ikone sačuvaj u root direktorijumu projekta

## Instalacija PWA

### Na Desktop (Chrome/Edge):
1. Otvori aplikaciju u browseru
2. Klikni na ikonu "Instaliraj" u address baru
3. Ili idite na meni → "Instaliraj aplikaciju"

### Na Android:
1. Otvori aplikaciju u Chrome browseru
2. Klikni na meni (3 tačke)
3. Izaberi "Dodaj na početni ekran" ili "Instaliraj aplikaciju"

### Na iOS (Safari):
1. Otvori aplikaciju u Safari browseru
2. Klikni na Share dugme
3. Izaberi "Dodaj na početni ekran"

## Provera PWA funkcionalnosti

1. Otvori Developer Tools (F12)
2. Idite na tab "Application" ili "Aplikacija"
3. Proverite:
   - Service Worker je registrovan
   - Manifest je učitan
   - Cache je aktivan

## Offline funkcionalnost

Service Worker će keširati statičke fajlove (HTML, CSS, JS) za offline pristup.
API pozivi će uvek ići preko mreže.


