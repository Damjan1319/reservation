# 🍽️ Aplikacija za Rezervaciju Stolova

Kompletan sistem za upravljanje rezervacijama stolova sa MySQL bazom podataka, admin panelom i multi-tenant arhitekturom.

## 🚀 Brzi Start

```bash
# 1. Instaliraj pakete
npm install

# 2. Kreiraj .env fajl (kopiraj .env.example)
# Promeni MySQL lozinku ako je imaš

# 3. Kreiraj bazu podataka
npm run setup

# 4. Pokreni server
npm start

# 5. Otvori browser
# http://localhost:3000
```

**Login kao admin:** `admin` / `admin123`

## 📋 Zahtevi

- **Node.js** 14+ (https://nodejs.org/)
- **MySQL** 5.7+ (XAMPP/WAMP)
- **npm** ili **yarn**

## 📁 Struktura Projekta

```
gift-animation/
├── server.js              # Node.js backend server
├── api.js                 # Frontend API client
├── script-api.js          # Frontend aplikacija
├── index.html             # HTML struktura
├── style.css              # Stilovi
├── database.sql           # MySQL schema
├── setup.js               # Setup script
├── package.json           # Node.js dependencies
├── .env.example          # Primer konfiguracije
├── INSTALACIJA.md        # Detaljne instrukcije
├── QUICK_START.md        # Brzi start vodič
└── CHECKLIST.md          # Setup checklist
```

## 🔧 Instalacija

### Korak 1: Instaliraj Node.js i MySQL
- **Node.js**: https://nodejs.org/ (LTS verzija)
- **XAMPP**: https://www.apachefriends.org/ (uključuje MySQL)

### Korak 2: Konfiguriši projekat

1. **Kreiraj `.env` fajl:**
   ```bash
   copy .env.example .env
   ```

2. **Promeni vrednosti u `.env`:**
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=          # Tvoja MySQL lozinka
   DB_NAME=table_reservation_db
   PORT=3000
   JWT_SECRET=moj-tajni-kljuc
   ```

### Korak 3: Instaliraj pakete
```bash
npm install
```

### Korak 4: Kreiraj bazu podataka

**Automatski:**
```bash
npm run setup
```

**Ručno (phpMyAdmin):**
1. Otvori http://localhost/phpmyadmin
2. Klikni "SQL" tab
3. Importuj `database.sql`

### Korak 5: Pokreni server
```bash
npm start
```

Server će raditi na: **http://localhost:3000**

## 👤 Korisnici

### Admin
- **Korisničko ime:** `admin`
- **Lozinka:** `admin123`
- **Mogućnosti:**
  - Kreiranje kafića
  - Brisanje kafića
  - Pregled svih kafića

### Kafić
- Kreira se preko Admin Panel-a
- Svaki kafić ima svoj nalog
- Vidi samo svoje podatke

## 🎯 Funkcionalnosti

### Admin Panel
- ✅ Kreiranje novih kafića
- ✅ Lista svih kafića
- ✅ Brisanje kafića

### Kafić Funkcionalnosti
- ✅ Kreiranje rasporeda stolova (barski, sedenje, separe)
- ✅ Drag & drop stolovi na mapu
- ✅ Rezervacije stolova
- ✅ Automatsko brisanje isteklih rezervacija
- ✅ Responsive dizajn (mobile, tablet, desktop)

## 🔌 API Endpoints

### Autentifikacija
- `POST /api/auth/admin/login` - Admin login
- `POST /api/auth/cafe/login` - Kafić login

### Admin
- `GET /api/admin/cafes` - Lista kafića
- `POST /api/admin/cafes` - Kreiraj kafić
- `DELETE /api/admin/cafes/:id` - Obriši kafić

### Kafić
- `GET /api/cafe/tables` - Uzmi raspored stolova
- `POST /api/cafe/tables` - Sačuvaj raspored
- `DELETE /api/cafe/tables` - Obriši sve stolove
- `GET /api/cafe/reservations` - Uzmi rezervacije
- `POST /api/cafe/reservations` - Kreiraj/Update rezervaciju
- `DELETE /api/cafe/reservations/:tableId` - Obriši rezervaciju
- `POST /api/cafe/reservations/clean-expired` - Obriši istekle

## 🗄️ Baza Podataka

### Tabele
- `admins` - Admin korisnici
- `cafes` - Kafići
- `table_layouts` - Raspored stolova
- `reservations` - Rezervacije

### Relacije
- Svaki kafić ima svoje stolove i rezervacije
- Cascade delete - brisanje kafića briše sve podatke

## 🔒 Bezbednost

- ✅ JWT token autentifikacija
- ✅ Bcrypt hash za lozinke
- ✅ Multi-tenant izolacija podataka
- ✅ CORS zaštita
- ✅ SQL injection zaštita (prepared statements)

## 📱 Responsive Dizajn

- ✅ Desktop (1920px+)
- ✅ Tablet (768px - 1024px)
- ✅ Mobile (320px - 768px)
- ✅ Touch-friendly interakcije

## 🐛 Rešavanje Problema

### "Cannot connect to MySQL"
- Proveri da li je MySQL pokrenut u XAMPP/WAMP
- Proveri lozinku u `.env` fajlu
- Proveri da li je port 3306 slobodan

### "Port 3000 already in use"
- Promeni PORT u `.env` fajlu
- Ili zaustavi drugi proces

### "Module not found"
```bash
npm install
```

### "Database doesn't exist"
```bash
npm run setup
```

## 📝 Napomene

- **Prvi put:** Admin lozinka je `admin123` - promeni je nakon prvog logina!
- **JWT_SECRET:** Promeni u `.env` za produkciju
- **MySQL lozinka:** Ako imaš lozinku, stavi je u `.env`

## 📚 Dokumentacija

- **INSTALACIJA.md** - Detaljne instrukcije
- **QUICK_START.md** - Brzi start vodič
- **CHECKLIST.md** - Setup checklist

## 🎉 Sledeći Koraci

1. ✅ Login kao admin
2. ✅ Kreiraj kafić u Admin Panel-u
3. ✅ Login kao kafić
4. ✅ Kreiraj raspored stolova
5. ✅ Testiraj rezervacije

---

**Napravljeno sa ❤️ za upravljanje rezervacijama stolova**
