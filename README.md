# BumaCompany – strona firmy ciesielskiej

Podgląd: https://ryzaak.github.io/Testy_szkolenie/

- Film 3D sterowany przewijaniem, konfigurator konstrukcji, model złączy ciesielskich
- Panel administratora i pracownika (`panel/`) oraz panel klienta (`panel/klient.php`), PHP 8, bez bazy danych
- Formularz (`api/kontakt.php`), poczta przez SMTP (PHPMailer)

Uruchomienie na hostingu opisuje [INSTRUKCJA.md](INSTRUKCJA.md).

## Praca nad kodem

```
cd zrodla
npm install
npm run build
```

Edytuj pliki w `zrodla/src`. `index.html` i `assets/` w katalogu głównym powstają z budowania. `dane/strona.json` budowanie tylko uzupełnia, nie nadpisuje zmian z panelu.

Test panelu na świeżej kopii strony (wymaga Pythona z `requests` i `Pillow`):

```
php -S localhost:8099 -t KOPIA
python3 zrodla/testy/panel.py http://localhost:8099 KOPIA
```

Biblioteki: Three.js (MIT), PHPMailer (LGPL 2.1), krój Archivo (OFL).
