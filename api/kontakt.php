<?php
declare(strict_types=1);
require __DIR__ . '/../panel/lib.php';
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
function koniec(int $kod, array $d): never { http_response_code($kod); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') koniec(405, ['blad' => 'Użyj formularza na stronie.']);
$o = $_SERVER['HTTP_ORIGIN'] ?? ''; if ($o && $o !== 'null' && parse_url($o, PHP_URL_HOST) !== parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) koniec(403, ['blad' => 'Wyślij formularz ze strony firmy.']);
if (pole('strona') !== '') koniec(200, ['ok' => true, 'numer' => '—', 'link' => './']); // pułapka na boty
$z = ['imie' => pole('imie', 80), 'email' => pole('email', 120), 'telefon' => pole('telefon', 30), 'miejsce' => pole('miejsce', 100), 'projekt' => pole('projekt', 400)]; $t = pole('wiadomosc', 4000, true);
if ($z['imie'] === '' || $t === '' || !filter_var($z['email'], FILTER_VALIDATE_EMAIL)) koniec(422, ['blad' => 'Uzupełnij imię, poprawny e-mail i wiadomość.']);
if (pole('zgoda') !== '1') koniec(422, ['blad' => 'Zaznacz zgodę pod formularzem.']);
try {
  if (!limit('form' . ip(), 5, 3600)) koniec(429, ['blad' => 'Za dużo wiadomości w krótkim czasie. Spróbuj za godzinę albo zadzwoń.']);
  $z += ['status' => 'nowe', 'czas' => time(), 'klucz' => bin2hex(random_bytes(20)), 'notatka' => '', 'nieczyt' => true, 'watek' => [['od' => 'klient', 'kto' => $z['imie'], 'czas' => time(), 'tresc' => $t]]];
  $z = zmien('zapytania', function (array &$d) use ($z) { $r = date('Y'); $n = 0; foreach ($d as $x) if (str_ends_with($x['numer'], "-$r")) $n = max($n, (int)$x['numer']); $z['numer'] = ($n + 1) . "-$r"; $d[] = $z; return $z; });
} catch (Throwable $e) { error_log((string)$e); koniec(500, ['blad' => 'Serwer nie zapisał wiadomości. Spróbuj później albo zadzwoń.']); }
$u = czytaj('ustawienia');
if (!empty($u['powiadom'])) wyslij($u['powiadom'], "Nowe zapytanie {$z['numer']}: {$z['imie']}", "{$z['imie']}\nE-mail: {$z['email']}\nTelefon: {$z['telefon']}\nMiejscowość: {$z['miejsce']}\nProjekt: {$z['projekt']}\n\n$t\n\nPanel: " . adresStrony() . '/panel/', $z['email']);
if (!empty($u['smtp_host'])) wyslij($z['email'], "Dostaliśmy Twoje zapytanie {$z['numer']}", "Dzień dobry,\n\nzapytanie o numerze {$z['numer']} jest już u nas. Odpowiedź i status zobaczysz pod tym adresem:\n" . linkKlienta($z) . "\n\nTwoja wiadomość:\n$t\n\n" . firma());
koniec(200, ['ok' => true, 'numer' => $z['numer'], 'link' => 'panel/klient.php?k=' . $z['klucz']]);
