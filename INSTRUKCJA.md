# Uruchomienie strony krok po kroku

GitHub pokazuje podgląd strony, ale nie uruchamia PHP. Formularz i panele zaczną działać dopiero na hostingu z PHP 8.0 lub nowszym.

## 1. Wybierz wariant

Ceny i warunki sprawdzone 23.12.2026. Przed zakupem zerknij, czy się nie zmieniły.

| | Domena .pl w OVHcloud | InfinityFree | Płatny hosting |
|---|---|---|---|
| Koszt | 16,69 zł netto za pierwszy rok, potem 58,99 zł netto rocznie | 0 zł | w OVHcloud Perso promocyjnie 12,79 zł netto/mies., potem 25,59 zł |
| Adres | własny, np. bumacompany.pl (sprawdź, czy jest wolny) | darmowa subdomena | własny |
| Miejsce | 100 MB | 5 GB | 100 GB |
| Poczta firmowa | 1 skrzynka 5 GB | brak | 10 skrzynek |
| Uwaga | przed zakupem zapytaj obsługę, czy darmowy hosting 100M uruchamia PHP 8 | funkcja mail() wyłączona, a co do SMTP źródła są sprzeczne | najmniej ograniczeń |

**Na próbę:** InfinityFree. **Dla prawdziwej firmy:** własna domena, bo adres i poczta zostają z Tobą nawet po zmianie hostingu.

## 2. Załóż konto i domenę

1. Zarejestruj konto na firmę, dla której powstaje strona, a nie na siebie. Właścicielem domeny ma być ona.
2. Kup domenę i włącz automatyczne odnawianie.
3. OVHcloud: w panelu klienta wejdź w domenę i włącz „Darmowy hosting i konto e-mail”.
4. InfinityFree: utwórz konto hostingowe i wybierz darmową subdomenę.

## 3. Wgraj stronę

1. Rozpakuj plik `strona-na-hosting.zip` na komputerze.
2. Otwórz menedżer plików hostingu albo program FileZilla z danymi FTP z panelu.
3. Wgraj **zawartość** rozpakowanego katalogu do `www` (OVHcloud) lub `htdocs` (InfinityFree). Włącz pokazywanie ukrytych plików, żeby wgrały się też pliki `.htaccess`.
4. Ustaw w panelu hostingu PHP 8.0 lub nowsze.
5. Włącz certyfikat SSL. Gdy adres z `https://` działa, otwórz `.htaccess` i usuń znaki `#` z trzech ostatnich linii.

## 4. Załóż konto administratora

1. Wejdź na `https://TWOJA-DOMENA/panel/`.
2. W menedżerze plików otwórz `dane/prywatne/kod-instalacji.php` i przepisz kod.
3. Ustaw login i hasło. Kod przestaje działać po założeniu konta.

Jeśli zobaczysz błąd zapisu, nadaj katalogom `dane`, `dane/prywatne` i `zdjecia` prawa 755, a gdy to nie pomoże, 775.

## 5. Podłącz pocztę

W panelu wejdź w **Ustawienia** i wpisz serwer, port, login i hasło skrzynki. Potem kliknij **Wyślij wiadomość testową**.

- **Skrzynka firmowa:** serwer SMTP i port poda dostawca.
- **Gmail:** serwer `smtp.gmail.com`, port `587`. Włącz weryfikację dwuetapową na koncie Google i utwórz „hasło do aplikacji”.

Bez poczty panel też działa: zapytania są w nim widoczne, tylko nie przychodzą na e-mail.

## 6. Zanim pokażesz stronę klientom

- [ ] Panel → Treści strony: telefon, e-mail, adres, obszar działania
- [ ] Sprawdź teksty razem z właścicielem. Opisują typowy przebieg prac, a on musi potwierdzić, że tak właśnie robi.
- [ ] Panel → Zdjęcia: prawdziwe realizacje
- [ ] `polityka-prywatnosci.html`: uzupełnij żółte pola
- [ ] `index.html`: usuń linię `<meta name="robots" content="noindex">`, inaczej Google nie pokaże strony
- [ ] `index.html`: w `og:image` wpisz pełny adres, np. `https://TWOJA-DOMENA/assets/img/og.jpg`
- [ ] Wyślij próbne zapytanie i odpowiedz na nie z panelu
- [ ] Załóż wizytówkę w Profilu Firmy Google

## Na co dzień

- **Zapytania:** odpowiedź z panelu trafia do klienta e-mailem i do jego podglądu. Klient widzi też status, a notatki nie.
- **Klient** wchodzi przez link, który dostaje po wysłaniu formularza. Hasła nie potrzebuje.
- **Skrzynka e-mail:** pełną pocztę czytasz u dostawcy skrzynki. W Ustawieniach możesz dodać do niej link w menu.
- **Kopia:** Ustawienia → Pobierz kopię treści i zapytań. Zdjęcia skopiuj osobno z katalogu `zdjecia`.
- **Aktualizacja strony:** wgrywając nową wersję, nie nadpisuj katalogów `dane` i `zdjecia`.
