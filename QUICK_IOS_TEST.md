# Brzo testiranje PWA na iOS-u

## Najlakši način - ngrok (2 minuta)

### 1. Preuzmi ngrok
- Idite na: https://ngrok.com/download
- Preuzmite za Windows
- Raspakujte `ngrok.exe` u folder projekta

### 2. Pokreni server
```bash
npm start
```

### 3. Pokreni ngrok (u novom terminalu)
```bash
ngrok http 3005
```

Ili pokreni `start-ngrok.bat` fajl.

### 4. Koristi HTTPS URL
- ngrok će prikazati URL (npr. `https://abc123.ngrok-free.app`)
- **Kopiraj ovaj URL**
- Otvori ga na iOS Safari
- PWA će raditi!

### 5. Instaliraj PWA na iOS
1. Otvori Safari na iPhone/iPad
2. Idite na ngrok URL
3. Klikni Share (ikonica sa strelicom)
4. Scrolluj dole → "Dodaj na početni ekran"
5. Gotovo! 🎉

---

## Alternativa: Lokalna mreža (bez HTTPS)

Ako samo testiraš funkcionalnost (ne instalaciju PWA):

1. Pronađi IP adresu:
   ```bash
   ipconfig
   ```
   (Traži IPv4 Address, npr. `192.168.1.100`)

2. Na iOS Safari otvori:
   ```
   http://192.168.1.100:3005
   ```

**NAPOMENA:** PWA instalacija neće raditi bez HTTPS, ali možeš testirati funkcionalnost.

---

## Troubleshooting

**ngrok ne radi?**
- Proveri da li je server pokrenut
- Proveri da li koristiš pravi port (3005)

**PWA se ne instalira?**
- ✅ Koristi HTTPS (ngrok URL)
- ✅ Proveri da li su ikone generisane
- ✅ Proveri Console u Safari Developer Tools


