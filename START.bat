@echo off
echo ========================================
echo   Aplikacija za Rezervaciju Stolova
echo ========================================
echo.

echo [1/3] Proveravam Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js nije instaliran!
    echo Preuzmi sa: https://nodejs.org/
    pause
    exit /b 1
)
echo OK: Node.js je instaliran
echo.

echo [2/3] Instaliram pakete...
call npm install
if errorlevel 1 (
    echo ERROR: Instalacija paketa nije uspela!
    pause
    exit /b 1
)
echo OK: Paketi su instalirani
echo.

echo [3/3] Proveravam .env fajl...
if not exist .env (
    echo WARNING: .env fajl ne postoji!
    echo Kopiraj .env.example u .env i promeni MySQL lozinku
    copy .env.example .env
    echo .env fajl je kreiran - promeni MySQL lozinku ako je imas!
    echo.
    pause
)
echo OK: .env fajl postoji
echo.

echo ========================================
echo   Sledeci koraci:
echo ========================================
echo.
echo 1. Proveri da li je MySQL pokrenut (XAMPP/WAMP)
echo 2. Pokreni: npm run setup  (kreira bazu)
echo 3. Pokreni: npm start      (pokrece server)
echo.
echo ========================================
pause


