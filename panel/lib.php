<?php
declare(strict_types=1);
// Wspólne funkcje panelu i formularza. Dane trzymane w plikach, baza nie jest potrzebna.
if (PHP_VERSION_ID < 80000) { http_response_code(500); exit('Panel wymaga PHP 8.0 lub nowszego. Zmień wersję PHP w panelu hostingu.'); }
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Warsaw');
const PRYW = __DIR__ . '/../dane/prywatne', STRONA = __DIR__ . '/../dane/strona.json', ZDJ = __DIR__ . '/../zdjecia';
// Pierwsza linia pliku danych kończy skrypt, więc otwarcie go w przeglądarce nic nie pokaże
const STRAZ = "<?php http_response_code(404); exit; ?>\n";
const STATUSY = ['nowe' => 'Nowe', 'rozmowa' => 'W rozmowie', 'wycena' => 'Wycena', 'budowa' => 'W budowie', 'gotowe' => 'Gotowe', 'zamkniete' => 'Zamknięte'];
mb_internal_encoding('UTF-8');

function h(mixed $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function naglowki(): void {
  header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  header('X-Content-Type-Options: nosniff'); header('X-Frame-Options: DENY'); header('Referrer-Policy: no-referrer'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow');
}
function plik(string $n): string { return PRYW . '/' . $n . '.php'; }
function rozbierz(string $s): array { $s = str_starts_with($s, STRAZ) ? substr($s, strlen(STRAZ)) : $s; return $s === '' ? [] : json_decode($s, true, 64, JSON_THROW_ON_ERROR); }
function czytaj(string $n): array {
  if (!is_file(plik($n)) || !($f = fopen(plik($n), 'r'))) return [];
  flock($f, LOCK_SH); $s = (string)stream_get_contents($f); fclose($f); return rozbierz($s);
}
/** Zmiana danych pod blokadą: $fn dostaje tablicę przez referencję */
function zmien(string $n, callable $fn): mixed {
  if (!is_dir(PRYW)) mkdir(PRYW, 0700, true);
  $f = fopen(plik($n), 'c+'); if (!$f || !flock($f, LOCK_EX)) throw new RuntimeException('Brak zapisu w dane/prywatne');
  $d = rozbierz((string)stream_get_contents($f)); $w = $fn($d);
  $s = STRAZ . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_THROW_ON_ERROR);
  rewind($f); fwrite($f, $s); ftruncate($f, strlen($s)); fflush($f); flock($f, LOCK_UN); fclose($f); return $w;
}
function strona(): array { return json_decode((string)@file_get_contents(STRONA), true) ?: ['firma' => [], 'teksty' => [], 'faq' => [], 'realizacje' => []]; }
function zmienStrone(callable $fn): void {
  $b = fopen(plik('blokada'), 'c'); if (!$b || !flock($b, LOCK_EX)) throw new RuntimeException('Brak zapisu');
  $d = strona(); $fn($d); $t = STRONA . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($t, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)) === false || !rename($t, STRONA)) throw new RuntimeException('Brak zapisu w dane/strona.json');
  fclose($b);
}
function firma(): string { return (string)(strona()['firma']['nazwa'] ?? '') ?: 'BumaCompany'; }
function pole(string $n, int $max = 200, bool $linie = false): string {
  $s = $_POST[$n] ?? ''; if (!is_string($s) || !mb_check_encoding($s, 'UTF-8')) return '';
  $s = str_replace("\r\n", "\n", $s); $s = preg_replace($linie ? '/[^\P{C}\n\t]/u' : '/\p{C}/u', '', $s) ?? '';
  return mb_substr(trim($s), 0, $max);
}
function sesja(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  session_name('buma'); session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => $https, 'path' => '/']);
  ini_set('session.use_strict_mode', '1'); session_start();
  $_SESSION['csrf'] ??= bin2hex(random_bytes(16));
}
function csrf(): string { return '<input type="hidden" name="csrf" value="' . h($_SESSION['csrf']) . '">'; }
function sprawdzCsrf(): void { if (!is_string($_POST['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) { http_response_code(400); exit('Formularz wygasł. Wróć, odśwież stronę i spróbuj ponownie.'); } }
/** Limit prób: true, gdy wolno. $dodaj=false tylko sprawdza */
function limit(string $co, int $ile, int $sek, bool $dodaj = true): bool {
  $k = hash('sha256', $co); $t = time();
  return zmien('limity', function (array &$d) use ($k, $ile, $sek, $t, $dodaj) {
    foreach ($d as $a => $v) if (($v['do'] ?? 0) < $t) unset($d[$a]);
    $c = array_values(array_filter($d[$k]['c'] ?? [], fn($x) => $x > $t - $sek)); if (count($c) >= $ile) return false;
    if ($dodaj) { $c[] = $t; $d[$k] = ['c' => $c, 'do' => $t + $sek]; } return true;
  });
}
function ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '?'; }
function ja(): ?array {
  if (empty($_SESSION['uid']) || time() - ($_SESSION['czas'] ?? 0) > 7200) return null;
  foreach (czytaj('konta') as $u) if ($u['id'] === $_SESSION['uid'] && ($u['wersja'] ?? 1) === ($_SESSION['wersja'] ?? 0)) { $_SESSION['czas'] = time(); return $u; }
  return null;
}
function adresStrony(): string { return rtrim((string)(czytaj('ustawienia')['adres'] ?? ''), '/'); }
function linkKlienta(array $z): string { return adresStrony() . '/panel/klient.php?k=' . $z['klucz']; }
/** Zwraca '' albo opis błędu */
function wyslij(string $do, string $temat, string $tresc, string $odpowiedzDo = ''): string {
  if (!filter_var($do, FILTER_VALIDATE_EMAIL)) return 'Niepoprawny adres odbiorcy.';
  foreach (['Exception', 'PHPMailer', 'SMTP'] as $f) require_once __DIR__ . "/poczta/$f.php";
  $u = czytaj('ustawienia'); $m = new PHPMailer\PHPMailer\PHPMailer(true);
  try {
    $m->CharSet = 'UTF-8'; $m->Timeout = 12;
    if (!empty($u['smtp_host'])) {
      $m->isSMTP(); $m->Host = $u['smtp_host']; $m->Port = (int)($u['smtp_port'] ?? 587); $m->SMTPAuth = true; $m->Username = $u['smtp_login'] ?? ''; $m->Password = $u['smtp_haslo'] ?? '';
      $m->SMTPSecure = $m->Port === 465 ? 'ssl' : 'tls';
    }
    $od = ($u['smtp_od'] ?? '') ?: ($u['smtp_login'] ?? ''); if (!$od) return 'Najpierw uzupełnij pocztę w Ustawieniach.';
    $m->setFrom($od, firma()); $m->addAddress($do); if ($odpowiedzDo && filter_var($odpowiedzDo, FILTER_VALIDATE_EMAIL)) $m->addReplyTo($odpowiedzDo);
    $m->Subject = $temat; $m->Body = $tresc; $m->send(); return '';
  } catch (Throwable $e) { error_log('Poczta: ' . $e->getMessage()); return 'Wiadomość nie wyszła. Sprawdź serwer, login i hasło poczty w Ustawieniach.'; }
}
function data(int $t): string { return date('d.m.Y, H:i', $t); }
function gora(string $tytul, string $klasa = ''): void { ?>
<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title><?= h($tytul) ?> – <?= h(firma()) ?></title><link rel="icon" href="../assets/img/ikona.svg"><link rel="stylesheet" href="../assets/style.css"><link rel="stylesheet" href="panel.css"><script src="panel.js" defer></script></head><body class="p <?= h($klasa) ?>">
<?php }
function rozmowa(array $z, bool $klient): void {
  echo '<ol class="watek">';
  foreach ($z['watek'] as $w) { $moje = ($w['od'] === 'klient') === $klient; echo '<li class="' . ($moje ? 'moje' : '') . '"><b>' . h($w['od'] === 'klient' ? $z['imie'] : ($klient ? firma() : $w['kto'])) . '</b> <time>' . data($w['czas']) . '</time><p>' . nl2br(h($w['tresc'])) . '</p></li>'; }
  echo '</ol>';
}
