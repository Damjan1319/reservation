# 📋 Instalacija - Aplikacija za Rezervaciju Stolova

## Korak 1: Instaliraj potrebne programe

### 1.1 Node.js
1. Preuzmi sa: https://nodejs.org/
2. Instaliraj (preporučeno: LTS verzija)
3. Proveri instalaciju:
   ```bash
   node --version
   npm --version
   ```

### 1.2 MySQL (XAMPP ili WAMP)
**Opcija A: XAMPP (preporučeno)**
1. Preuzmi sa: https://www.apachefriends.org/
2. Instaliraj XAMPP
3. Pokreni XAMPP Control Panel
4. Startuj **MySQL** i **Apache**

**Opcija B: WAMP**
1. Preuzmi sa: https://www.wampserver.com/
2. Instaliraj WAMP
3. Pokreni WAMP
4. Klikni na ikonu i startuj MySQL

## Korak 2: Konfiguriši projekat

### 2.1 Otvori terminal u folderu projekta
```bash
cd C:\Users\Damjan\gift-animation
```

### 2.2 Instaliraj Node.js pakete
```bash
npm install
```

### 2.3 Kreiraj .env fajl
Kopiraj `.env.example` u `.env` i promeni vrednosti:
```bash
copy .env.example .env
```

Ili ručno kreiraj `.env` fajl sa:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=          # Tvoja MySQL lozinka (prazno ako nema)
DB_NAME=table_reservation_db
PORT=3000
JWT_SECRET=moj-tajni-kljuc-promeni-ovo
```

## Korak 3: Kreiraj bazu podataka

### Opcija A: Automatski (preporučeno)
```bash
npm run setup
```

### Opcija B: Ručno preko phpMyAdmin
1. Otvori: http://localhost/phpmyadmin
2. Klikni na "SQL" tab
3. Kopiraj sadržaj iz `database.sql` fajla
4. Paste i klikni "Go"

### Opcija C: Ručno preko MySQL komandne linije
```bash
mysql -u root -p < database.sql
```

## Korak 4: Pokreni server

```bash
npm start
```

Trebalo bi da vidiš:
```
Connected to MySQL database
Server running on http://localhost:3000
```

## Korak 5: Otvori aplikaciju

1. Otvori browser
2. Idi na: http://localhost:3000
3. Login kao admin:
   - Korisničko ime: `admin`
   - Lozinka: `admin123`

## ✅ Provera da li sve radi

1. **MySQL radi?**
   - XAMPP/WAMP Control Panel → MySQL je zeleno

2. **Server radi?**
   - Terminal pokazuje: "Server running on http://localhost:3000"

3. **Baza postoji?**
   - phpMyAdmin → vidiš `table_reservation_db` bazu

4. **Aplikacija radi?**
   - Browser → login stranica se pojavljuje

## 🔧 Rešavanje problema

### Problem: "Cannot connect to MySQL"
**Rešenje:**
- Proveri da li je MySQL pokrenut u XAMPP/WAMP
- Proveri lozinku u `.env` fajlu
- Proveri da li je port 3306 slobodan

### Problem: "Port 3000 already in use"
**Rešenje:**
- Promeni PORT u `.env` fajlu
- Ili zaustavi drugi proces na portu 3000

### Problem: "Database doesn't exist"
**Rešenje:**
- Pokreni `npm run setup` ponovo
- Ili ručno kreiraj bazu preko phpMyAdmin

### Problem: "Module not found"
**Rešenje:**
```bash
npm install
```

## 📝 Napomene

- **Prvi put**: Admin lozinka je `admin123` - promeni je nakon prvog logina!
- **JWT_SECRET**: Promeni u `.env` za produkciju
- **MySQL lozinka**: Ako imaš lozinku za MySQL, stavi je u `.env`

## 🎯 Sledeći koraci

1. ✅ Login kao admin
2. ✅ Kreiraj kafić u Admin Panel-u
3. ✅ Login kao kafić
4. ✅ Kreiraj raspored stolova
5. ✅ Testiraj rezervacije

---

**Pomoć?** Proveri `README.md` za više informacija.


