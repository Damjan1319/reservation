# Kako testirati PWA na iOS-u (Development)

## Opcija 1: ngrok (NAJLAKŠE - Preporučeno)

### Koraci:

1. **Instaliraj ngrok:**
   - Idite na https://ngrok.com/download
   - Preuzmite za Windows
   - Raspakujte i dodajte u PATH ili koristite direktno

2. **Pokreni server:**
   ```bash
   npm start
   ```

3. **Pokreni ngrok tunel:**
   ```bash
   ngrok http 3005
   ```

4. **Koristi HTTPS URL:**
   - ngrok će dati HTTPS URL (npr. `https://abc123.ngrok.io`)
   - Otvori ovaj URL na iOS Safari
   - PWA će raditi normalno!

### Prednosti:
- ✅ Besplatno
- ✅ HTTPS automatski
- ✅ Radi odmah
- ✅ Ne zahteva dodatnu konfiguraciju

---

## Opcija 2: Lokalna mreža (LAN)

### Koraci:

1. **Pronađi IP adresu računara:**
   ```bash
   ipconfig
   ```
   - Traži "IPv4 Address" (npr. `192.168.1.100`)

2. **Ažuriraj server.js da sluša na svim interfejsima:**
   ```javascript
   app.listen(PORT, '0.0.0.0', () => {
       console.log(`Server running on http://localhost:${PORT}`);
       console.log(`Also accessible at http://YOUR_IP:${PORT}`);
   });
   ```

3. **Na iOS uređaju:**
   - Otvori Safari
   - Idite na `http://YOUR_IP:3005`
   - **NAPOMENA:** iOS Safari zahteva HTTPS za PWA instalaciju!
   - Ovo radi samo za testiranje, ne za instalaciju PWA

### Prednosti:
- ✅ Brzo
- ✅ Ne zahteva dodatne servise

### Mane:
- ❌ Ne radi PWA instalacija (zahteva HTTPS)
- ❌ Radi samo za osnovno testiranje

---

## Opcija 3: Xcode Simulator (Samo Mac)

### Koraci:

1. **Instaliraj Xcode** (App Store)

2. **Pokreni Simulator:**
   ```bash
   open -a Simulator
   ```

3. **Otvori Safari u Simulatoru:**
   - Idite na `http://localhost:3005`

### Prednosti:
- ✅ Radi sa localhost
- ✅ Pravi iOS Safari

### Mane:
- ❌ Zahteva Mac
- ❌ Ne može da testira na pravom uređaju

---

## Opcija 4: mkcert (Lokalni HTTPS)

### Koraci:

1. **Instaliraj mkcert:**
   ```bash
   choco install mkcert
   # ili
   # Preuzmi sa https://github.com/FiloSottile/mkcert
   ```

2. **Kreiraj lokalni CA:**
   ```bash
   mkcert -install
   ```

3. **Kreiraj sertifikat:**
   ```bash
   mkcert localhost 192.168.1.100
   ```
   (zameni sa tvojom IP adresom)

4. **Ažuriraj server.js da koristi HTTPS:**
   ```javascript
   const https = require('https');
   const fs = require('fs');
   
   const options = {
     key: fs.readFileSync('localhost+2-key.pem'),
     cert: fs.readFileSync('localhost+2.pem')
   };
   
   https.createServer(options, app).listen(PORT, () => {
     console.log(`HTTPS Server running on https://localhost:${PORT}`);
   });
   ```

5. **Na iOS uređaju:**
   - Instaliraj CA sertifikat (otvori .pem fajl na iOS)
   - Idite na `https://YOUR_IP:3005`

### Prednosti:
- ✅ Pravi HTTPS
- ✅ PWA instalacija radi

### Mane:
- ❌ Komplikovanije setup
- ❌ Zahteva instalaciju sertifikata na iOS

---

## Preporuka

**Za brzo testiranje:** Koristi **ngrok** (Opcija 1)
- Najlakše i najbrže
- Radi odmah
- HTTPS automatski

**Za produkciju:** Koristi pravi HTTPS sertifikat na serveru

---

## Provera PWA na iOS

1. Otvori Safari na iOS
2. Idite na aplikaciju (preko ngrok URL-a)
3. Klikni Share dugme (ikonica sa strelicom)
4. Scrolluj dole i klikni "Dodaj na početni ekran"
5. Aplikacija će se instalirati kao PWA!

---

## Troubleshooting

### PWA se ne instalira:
- ✅ Proveri da li koristiš HTTPS (ne HTTP)
- ✅ Proveri da li je manifest.json validan
- ✅ Proveri da li su ikone dostupne
- ✅ Otvori Developer Tools u Safari (Settings → Advanced → Web Inspector)

### Service Worker ne radi:
- ✅ Proveri Console u Safari Developer Tools
- ✅ Proveri da li je sw.js dostupan
- ✅ Proveri da li koristiš HTTPS


