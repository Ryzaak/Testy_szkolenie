<?php
declare(strict_types=1);
require __DIR__ . '/lib.php'; naglowki(); sesja();
$post = $_SERVER['REQUEST_METHOD'] === 'POST'; if ($post && !$_POST && !$_FILES) { $_SESSION['zle'] = 'Plik jest za duży dla tego serwera. Zmniejsz zdjęcie i spróbuj ponownie.'; header('Location: ?s=zdjecia', true, 303); exit; }
if ($post) sprawdzCsrf(); $akcja = pole('akcja', 30);
function wroc(string $do, string $ok = '', string $zle = ''): never { if ($ok) $_SESSION['ok'] = $ok; if ($zle) $_SESSION['zle'] = $zle; header('Location: ?' . $do, true, 303); exit; }
function komunikaty(): void { foreach (['ok', 'zle'] as $k) if (!empty($_SESSION[$k])) { echo '<p class="info ' . $k . '" role="' . ($k === 'ok' ? 'status' : 'alert') . '">' . h($_SESSION[$k]) . '</p>'; unset($_SESSION[$k]); } }
function noweHaslo(string $n): string { $p = $_POST[$n] ?? ''; return is_string($p) && mb_strlen($p) >= 10 && strlen($p) <= 72 ? $p : ''; }
const HASLO_INFO = 'Hasło musi mieć od 10 do 72 znaków.';
function zaloguj(array $u): void { session_regenerate_id(true); $_SESSION = ['csrf' => bin2hex(random_bytes(16)), 'uid' => $u['id'], 'wersja' => $u['wersja'], 'czas' => time()]; }

/* ---------- pierwsze uruchomienie ---------- */
if (!czytaj('konta')) {
  try { $kod = zmien('kod-instalacji', function (array &$d) { return $d['kod'] ??= strtoupper(bin2hex(random_bytes(5))); }); } catch (Throwable) { http_response_code(500); exit('Serwer nie może zapisywać w katalogu dane. W menedżerze plików nadaj katalogom „dane” i „zdjecia” prawa 755 (lub 775).'); }
  if ($akcja === 'start') {
    $p = noweHaslo('haslo'); $l = mb_strtolower(pole('login', 60));
    if (!limit('start' . ip(), 10, 900)) wroc('', '', 'Za dużo prób. Odczekaj 15 minut.');
    if (!hash_equals($kod, strtoupper(pole('kod', 20)))) wroc('', '', 'Kod instalacji się nie zgadza.');
    if (!$p || strlen($l) < 3) wroc('', '', HASLO_INFO . ' Login: co najmniej 3 znaki.');
    $u = ['id' => bin2hex(random_bytes(8)), 'login' => $l, 'imie' => pole('imie', 80) ?: $l, 'rola' => 'admin', 'hash' => password_hash($p, PASSWORD_DEFAULT), 'wersja' => 1];
    if (!zmien('konta', function (array &$d) use ($u) { if ($d) return false; $d[] = $u; return true; })) wroc('');
    $hs = preg_replace('/[^\w.:-]/', '', $_SERVER['HTTP_HOST'] ?? ''); $sc = ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') ? 'https' : 'http';
    zmien('ustawienia', function (array &$d) use ($hs, $sc) { $d['adres'] ??= "$sc://$hs" . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/\\'); });
    @unlink(plik('kod-instalacji')); zaloguj($u); wroc('s=ustawienia', 'Konto administratora gotowe. Teraz ustaw pocztę, żeby dostawać zapytania na e-mail.');
  }
  gora('Pierwsze uruchomienie', 'waski'); ?>
<header class="pg"><span class="znak"><?= h(firma()) ?></span></header><main><h1>Pierwsze uruchomienie</h1><?php komunikaty() ?>
<p>Otwórz na hostingu plik <b>dane/prywatne/kod-instalacji.php</b> i przepisz z niego kod. Dzięki temu konto administratora założy tylko właściciel serwera.</p>
<form method="post"><?= csrf() ?><input type="hidden" name="akcja" value="start"><label>Kod instalacji<input name="kod" required autocomplete="off"></label><label>Imię i nazwisko<input name="imie" autocomplete="name"></label><label>Login<input name="login" required minlength="3" autocomplete="username"></label><label>Hasło<input type="password" name="haslo" required minlength="10" autocomplete="new-password"></label><p class="drobne"><?= HASLO_INFO ?></p><button class="deska">Utwórz konto</button></form></main></body></html>
<?php exit; }

/* ---------- logowanie ---------- */
$ja = ja();
if (!$ja) {
  if ($akcja === 'loguj') {
    $l = mb_strtolower(pole('login', 60)); $p = is_string($_POST['haslo'] ?? null) ? $_POST['haslo'] : ''; $u = null;
    if (!limit('log' . ip(), 8, 900, false) || !limit('log' . $l, 20, 900, false)) wroc('', '', 'Za dużo nieudanych prób. Odczekaj 15 minut.');
    foreach (czytaj('konta') as $x) if ($x['login'] === $l) $u = $x;
    $dobre = password_verify($p, $u['hash'] ?? '$2y$10$6hWX9Ue4TTxeCh1xyzKiiOxdTGmwaj3skrTMyz6paVHvnzKibBJ1y'); // stały czas odpowiedzi
    if ($u && $dobre) { zaloguj($u); wroc('s=zapytania'); }
    limit('log' . ip(), 8, 900); limit('log' . $l, 20, 900); wroc('', '', 'Login lub hasło się nie zgadza.');
  }
  gora('Logowanie', 'waski'); ?>
<header class="pg"><a class="znak" href="../"><?= h(firma()) ?></a></header><main><h1>Logowanie</h1><?php komunikaty() ?>
<form method="post"><?= csrf() ?><input type="hidden" name="akcja" value="loguj"><label>Login<input name="login" required autocomplete="username" autofocus></label><label>Hasło<input type="password" name="haslo" required autocomplete="current-password"></label><button class="deska">Zaloguj</button></form><p>Jesteś klientem? <a href="klient.php">Otwórz swoje zapytanie</a>.</p></main></body></html>
<?php exit; }

$admin = $ja['rola'] === 'admin';
$MENU = ['zapytania' => 'Zapytania', 'zdjecia' => 'Zdjęcia'] + ($admin ? ['tresci' => 'Treści strony', 'konta' => 'Konta', 'ustawienia' => 'Ustawienia'] : []) + ['haslo' => 'Moje hasło'];
$s = is_string($_GET['s'] ?? null) && isset($MENU[$_GET['s']]) ? $_GET['s'] : 'zapytania'; $nr = is_string($_GET['nr'] ?? null) ? $_GET['nr'] : '';
$tylkoAdmin = ['tresci', 'faq', 'konto+', 'konto-', 'reset', 'ustawienia', 'test', 'usunZapytanie', 'kopia'];
if ($post && in_array($akcja, $tylkoAdmin, true) && !$admin) { http_response_code(403); exit('Tę zmianę może zrobić tylko administrator.'); }

if ($post) try { switch ($akcja) {
  case 'wyloguj': $_SESSION = []; session_destroy(); header('Location: ./', true, 303); exit;
  case 'odpowiedz': $t = pole('tresc', 6000, true); $n = pole('nr', 12); if ($t === '') wroc('s=zapytania&nr=' . urlencode($n), '', 'Wpisz treść odpowiedzi.');
    $z = zmien('zapytania', function (array &$d) use ($n, $t, $ja) { foreach ($d as &$x) if ($x['numer'] === $n) { $x['watek'][] = ['od' => 'firma', 'kto' => $ja['imie'], 'czas' => time(), 'tresc' => $t]; if ($x['status'] === 'nowe') $x['status'] = 'rozmowa'; return $x; } return null; }); if (!$z) wroc('s=zapytania');
    $b = wyslij($z['email'], "Odpowiedź na zapytanie $n", "$t\n\n{$ja['imie']}, " . firma() . "\n\nCała rozmowa i status: " . linkKlienta($z), (string)(strona()['firma']['email'] ?? ''));
    wroc('s=zapytania&nr=' . urlencode($n), $b ? '' : 'Odpowiedź zapisana i wysłana e-mailem.', $b ? 'Klient widzi odpowiedź w swoim panelu, ale e-mail nie wyszedł. ' . $b : '');
  case 'status': $n = pole('nr', 12); $st = pole('status', 20); $no = pole('notatka', 3000, true); if (isset(STATUSY[$st])) zmien('zapytania', function (array &$d) use ($n, $st, $no) { foreach ($d as &$x) if ($x['numer'] === $n) { $x['status'] = $st; $x['notatka'] = $no; } }); wroc('s=zapytania&nr=' . urlencode($n), 'Zapisano.');
  case 'usunZapytanie': $n = pole('nr', 12); zmien('zapytania', function (array &$d) use ($n) { $d = array_values(array_filter($d, fn($x) => $x['numer'] !== $n)); }); wroc('s=zapytania', "Usunięto zapytanie $n.");
  case 'tresci': $f = []; foreach (['nazwa' => 80, 'telefon' => 30, 'email' => 120, 'adres' => 160, 'obszar' => 160, 'godziny' => 120, 'nip' => 20, 'facebook' => 200, 'instagram' => 200] as $k => $m) $f[$k] = pole("f_$k", $m);
    if ($f['email'] && !filter_var($f['email'], FILTER_VALIDATE_EMAIL)) wroc('s=tresci', '', 'Adres e-mail firmy jest niepoprawny.');
    $te = is_array($_POST['t'] ?? null) ? $_POST['t'] : []; zmienStrone(function (array &$d) use ($f, $te) { $d['firma'] = $f; foreach ($d['teksty'] as $k => $_) if (is_string($te[$k] ?? null) && trim($te[$k]) !== '' && mb_check_encoding($te[$k], 'UTF-8')) $d['teksty'][$k] = mb_substr(trim(preg_replace('/\s*\R\s*/u', ' ', $te[$k])), 0, 600); }); wroc('s=tresci', 'Zapisano. Zmiany są już na stronie.');
  case 'faq': $q = []; foreach ((array)($_POST['p'] ?? []) as $i => $p) { $o = $_POST['o'][$i] ?? ''; if (is_string($p) && is_string($o) && trim($p) !== '' && trim($o) !== '') $q[] = ['p' => mb_substr(trim($p), 0, 200), 'o' => mb_substr(trim($o), 0, 1500)]; } zmienStrone(function (array &$d) use ($q) { $d['faq'] = $q; }); wroc('s=tresci', 'Zapisano pytania.');
  case 'zdjecie+': $ile = 0; $bl = ''; $F = $_FILES['zdjecia'] ?? null; if (!$F || !is_array($F['tmp_name'])) wroc('s=zdjecia'); if (!is_dir(ZDJ)) mkdir(ZDJ, 0755, true);
    foreach (array_slice($F['tmp_name'], 0, 20) as $i => $tmp) {
      if ($F['error'][$i] !== UPLOAD_ERR_OK) { if ($F['error'][$i] !== UPLOAD_ERR_NO_FILE) $bl = 'Część zdjęć była za duża dla serwera.'; continue; }
      $g = @getimagesize($tmp); $r = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$g[2] ?? 0] ?? null; if (!$r) { $bl = 'Przyjmujemy tylko pliki JPG, PNG i WebP.'; continue; }
      if (!function_exists('imagecreatefromstring')) { $bl = 'Ten serwer nie ma rozszerzenia GD. Włącz je w ustawieniach PHP.'; continue; }
      if ($g[0] * $g[1] > 40e6) { $bl = 'Zdjęcie ma ponad 40 megapikseli. Zmniejsz je.'; continue; }
      @ini_set('memory_limit', '384M'); $im = @imagecreatefromstring((string)file_get_contents($tmp)); if (!$im) { $bl = 'Nie udało się odczytać jednego ze zdjęć.'; continue; }
      if ($r === 'jpg' && function_exists('exif_read_data')) { $o = @exif_read_data($tmp)['Orientation'] ?? 1; $k = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0; if ($k) $im = imagerotate($im, $k, 0); }
      $w = imagesx($im); $h = imagesy($im); $sk = min(1, 1800 / max($w, $h)); $nw = max(1, (int)round($w * $sk)); $nh = max(1, (int)round($h * $sk)); $n = imagecreatetruecolor($nw, $nh); imagefill($n, 0, 0, imagecolorallocate($n, 255, 255, 255)); imagecopyresampled($n, $im, 0, 0, 0, 0, $nw, $nh, $w, $h);
      $pl = date('Ymd') . '-' . bin2hex(random_bytes(5)) . '.jpg'; if (!imagejpeg($n, ZDJ . '/' . $pl, 82)) { $bl = 'Brak zapisu w katalogu zdjecia.'; continue; } // zapis od nowa usuwa też GPS i ukryty kod
      zmienStrone(function (array &$d) use ($pl, $nw, $nh) { $d['realizacje'][] = ['plik' => 'zdjecia/' . $pl, 'opis' => '', 'w' => $nw, 'h' => $nh]; }); $ile++;
    } wroc('s=zdjecia', $ile ? "Dodano zdjęcia: $ile." : '', $bl);
  case 'zdjecia': $op = (array)($_POST['opis'] ?? []); $ko = (array)($_POST['kol'] ?? []); $us = (array)($_POST['usun'] ?? []); $won = [];
    zmienStrone(function (array &$d) use ($op, $ko, $us, &$won) { $r = []; foreach ($d['realizacje'] as $i => $x) { $k = basename($x['plik']); if (isset($us[$k])) { $won[] = $k; continue; } if (is_string($op[$k] ?? null) && mb_check_encoding($op[$k], 'UTF-8')) $x['opis'] = mb_substr(trim($op[$k]), 0, 160); $r[] = [(int)(is_string($ko[$k] ?? null) ? $ko[$k] : $i + 1), $i, $x]; } sort($r); $d['realizacje'] = array_column($r, 2); });
    foreach ($won as $k) if (preg_match('/^[\w.-]+\.jpg$/', $k)) @unlink(ZDJ . '/' . $k); wroc('s=zdjecia', 'Zapisano.');
  case 'konto+': $l = mb_strtolower(pole('login', 60)); $p = noweHaslo('haslo'); $r = pole('rola', 10) === 'admin' ? 'admin' : 'pracownik'; if (strlen($l) < 3 || !$p) wroc('s=konta', '', HASLO_INFO . ' Login: co najmniej 3 znaki.');
    $u = ['id' => bin2hex(random_bytes(8)), 'login' => $l, 'imie' => pole('imie', 80) ?: $l, 'rola' => $r, 'hash' => password_hash($p, PASSWORD_DEFAULT), 'wersja' => 1];
    $ok = zmien('konta', function (array &$d) use ($u) { foreach ($d as $x) if ($x['login'] === $u['login']) return false; $d[] = $u; return true; }); wroc('s=konta', $ok ? "Dodano konto $l." : '', $ok ? '' : 'Taki login już istnieje.');
  case 'konto-': $id = pole('id', 20); if ($id === $ja['id']) wroc('s=konta', '', 'Nie możesz usunąć własnego konta.'); zmien('konta', function (array &$d) use ($id) { $d = array_values(array_filter($d, fn($x) => $x['id'] !== $id)); }); wroc('s=konta', 'Usunięto konto.');
  case 'reset': $id = pole('id', 20); $p = noweHaslo('haslo'); if (!$p) wroc('s=konta', '', HASLO_INFO); if ($id === $ja['id']) wroc('s=haslo'); zmien('konta', function (array &$d) use ($id, $p) { foreach ($d as &$x) if ($x['id'] === $id) { $x['hash'] = password_hash($p, PASSWORD_DEFAULT); $x['wersja']++; } }); wroc('s=konta', 'Zmieniono hasło. Ta osoba musi zalogować się ponownie.');
  case 'haslo': $st = $_POST['stare'] ?? ''; $p = noweHaslo('haslo'); if (!limit('zm' . $ja['id'], 8, 900)) wroc('s=haslo', '', 'Za dużo prób. Odczekaj 15 minut.'); if (!is_string($st) || !password_verify($st, $ja['hash'])) wroc('s=haslo', '', 'Obecne hasło się nie zgadza.'); if (!$p) wroc('s=haslo', '', HASLO_INFO);
    $_SESSION['wersja'] = zmien('konta', function (array &$d) use ($ja, $p) { foreach ($d as &$x) if ($x['id'] === $ja['id']) { $x['hash'] = password_hash($p, PASSWORD_DEFAULT); return ++$x['wersja']; } }); wroc('s=haslo', 'Hasło zmienione. Inne urządzenia zostały wylogowane.');
  case 'ustawienia': $n = ['adres' => pole('adres', 200), 'powiadom' => pole('powiadom', 120), 'smtp_host' => pole('smtp_host', 120), 'smtp_port' => (int)pole('smtp_port', 5) ?: 587, 'smtp_login' => pole('smtp_login', 120), 'smtp_od' => pole('smtp_od', 120), 'poczta_url' => pole('poczta_url', 200)];
    foreach (['adres', 'poczta_url'] as $k) if ($n[$k] && !preg_match('~^https?://[^\s]+$~', $n[$k])) wroc('s=ustawienia', '', 'Adresy stron muszą zaczynać się od https://'); foreach (['powiadom', 'smtp_od'] as $k) if ($n[$k] && !filter_var($n[$k], FILTER_VALIDATE_EMAIL)) wroc('s=ustawienia', '', 'Sprawdź adresy e-mail.');
    $hp = is_string($_POST['smtp_haslo'] ?? null) ? $_POST['smtp_haslo'] : ''; zmien('ustawienia', function (array &$d) use ($n, $hp) { $d = array_merge($d, $n); if ($hp !== '') $d['smtp_haslo'] = $hp; }); wroc('s=ustawienia', 'Zapisano ustawienia.');
  case 'test': $do = (string)(czytaj('ustawienia')['powiadom'] ?? ''); $b = wyslij($do, 'Test poczty ze strony', 'Jeśli to czytasz, poczta działa.'); wroc('s=ustawienia', $b ? '' : "Wysłano wiadomość testową na $do.", $b);
  case 'kopia': header('Content-Type: application/json'); header('Content-Disposition: attachment; filename="kopia-' . date('Y-m-d') . '.json"'); echo json_encode(['strona' => strona(), 'zapytania' => czytaj('zapytania')], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT); exit;
  default: wroc('s=' . $s);
} } catch (Throwable $e) { error_log((string)$e); wroc('s=' . $s, '', 'Serwer nie zapisał zmian. Sprawdź prawa zapisu do katalogów „dane” i „zdjecia”.'); }

$wsz = czytaj('zapytania'); $now = count(array_filter($wsz, fn($x) => $x['nieczyt'])); $ust = czytaj('ustawienia');
gora($MENU[$s]); ?>
<header class="pg"><a class="znak" href="../" target="_blank" rel="noopener"><?= h(firma()) ?></a><nav aria-label="Panel"><?php foreach ($MENU as $k => $n) echo '<a href="?s=' . $k . '"' . ($k === $s ? ' aria-current="page"' : '') . '>' . h($n) . ($k === 'zapytania' && $now ? " <b class=\"ile\">$now</b>" : '') . '</a>'; if (!empty($ust['poczta_url'])) echo '<a href="' . h($ust['poczta_url']) . '" target="_blank" rel="noopener">Skrzynka e-mail</a>'; ?></nav><form method="post"><?= csrf() ?><button class="link" name="akcja" value="wyloguj">Wyloguj</button></form></header><main>
<?php komunikaty();
if ($s === 'zapytania') {
  $z = null; foreach ($wsz as $x) if ($x['numer'] === $nr) $z = $x;
  if ($z) {
    if ($z['nieczyt']) zmien('zapytania', function (array &$d) use ($nr) { foreach ($d as &$x) if ($x['numer'] === $nr) $x['nieczyt'] = false; }); ?>
<p><a href="?s=zapytania">Wszystkie zapytania</a></p><h1><?= h($z['imie']) ?></h1><div class="dwie"><div>
<?php if ($z['projekt']): ?><p class="info"><b>Projekt z konfiguratora:</b> <?= h($z['projekt']) ?></p><?php endif; rozmowa($z, false) ?>
<form method="post"><?= csrf() ?><input type="hidden" name="nr" value="<?= h($nr) ?>"><label>Odpowiedź do klienta<textarea name="tresc" rows="6" required maxlength="6000"></textarea></label><button class="deska" name="akcja" value="odpowiedz">Wyślij odpowiedź</button></form></div>
<aside><dl><dt>Numer</dt><dd><?= h($nr) ?></dd><dt>E-mail</dt><dd><a href="mailto:<?= h($z['email']) ?>"><?= h($z['email']) ?></a></dd><?php if ($z['telefon']): ?><dt>Telefon</dt><dd><a href="tel:<?= h(preg_replace('/[^\d+]/', '', $z['telefon'])) ?>"><?= h($z['telefon']) ?></a></dd><?php endif; if ($z['miejsce']): ?><dt>Miejscowość</dt><dd><?= h($z['miejsce']) ?></dd><?php endif ?><dt>Dodano</dt><dd><?= data($z['czas']) ?></dd></dl>
<form method="post"><?= csrf() ?><input type="hidden" name="nr" value="<?= h($nr) ?>"><label>Status (widzi go klient)<select name="status"><?php foreach (STATUSY as $k => $n) echo "<option value=\"$k\"" . ($k === $z['status'] ? ' selected' : '') . '>' . h($n) . '</option>' ?></select></label><label>Notatka (tylko dla firmy)<textarea name="notatka" rows="4" maxlength="3000"><?= h($z['notatka']) ?></textarea></label><button class="deska" name="akcja" value="status">Zapisz</button></form>
<?php if ($admin): ?><form method="post" data-pytaj="Usunąć zapytanie <?= h($nr) ?> razem z całą rozmową? Tego nie da się cofnąć."><?= csrf() ?><input type="hidden" name="nr" value="<?= h($nr) ?>"><button class="link zle" name="akcja" value="usunZapytanie">Usuń zapytanie</button></form><?php endif ?></aside></div>
<?php } else { $f = is_string($_GET['f'] ?? null) && isset(STATUSY[$_GET['f']]) ? $_GET['f'] : ''; $l = array_reverse(array_filter($wsz, fn($x) => !$f || $x['status'] === $f)); ?>
<h1>Zapytania</h1><nav class="filtry" aria-label="Filtr statusu"><a href="?s=zapytania"<?= $f ? '' : ' aria-current="true"' ?>>Wszystkie</a><?php foreach (STATUSY as $k => $n) echo "<a href=\"?s=zapytania&amp;f=$k\"" . ($k === $f ? ' aria-current="true"' : '') . '>' . h($n) . '</a>' ?></nav>
<?php if (!$l): ?><p class="info"><?= $f ? 'Brak zapytań o tym statusie.' : 'Nie ma jeszcze zapytań. Pojawią się tu, gdy ktoś wyśle formularz ze strony.' ?></p><?php else: ?><ul class="lista"><?php foreach ($l as $x): $o = end($x['watek']); ?><li><a class="<?= $x['nieczyt'] ? 'nowa' : '' ?>" href="?s=zapytania&amp;nr=<?= h(urlencode($x['numer'])) ?>"><span><b><?= h($x['imie']) ?></b><?= $x['nieczyt'] ? ' <em>nieprzeczytane</em>' : '' ?><small><?= h($x['miejsce']) ?></small></span><span class="skrot"><?= h(mb_strimwidth($o['tresc'], 0, 120, '…')) ?></span><span><?= h(STATUSY[$x['status']]) ?><small><?= data($o['czas']) ?></small></span></a></li><?php endforeach ?></ul><?php endif;
  }
} elseif ($s === 'zdjecia') { $r = strona()['realizacje'] ?? []; ?>
<h1>Zdjęcia realizacji</h1><p>Dział „Realizacje” pojawia się na stronie, gdy dodasz pierwsze zdjęcie. Zdjęcia zmniejszamy automatycznie i usuwamy z nich dane o lokalizacji.</p>
<form method="post" enctype="multipart/form-data" class="wrzut"><?= csrf() ?><input type="hidden" name="akcja" value="zdjecie+"><label>Wybierz zdjęcia (JPG, PNG, WebP)<input type="file" name="zdjecia[]" accept="image/jpeg,image/png,image/webp" multiple required></label><button class="deska">Dodaj zdjęcia</button></form>
<?php if ($r): ?><form method="post"><?= csrf() ?><ul class="fotki"><?php foreach ($r as $i => $x): $k = basename($x['plik']); ?><li><img src="../<?= h($x['plik']) ?>" alt="" loading="lazy"><label>Opis<input name="opis[<?= h($k) ?>]" value="<?= h($x['opis']) ?>" maxlength="160" placeholder="np. Altana 5 × 4 m, Kartuzy"></label><label>Kolejność<input type="number" name="kol[<?= h($k) ?>]" value="<?= $i + 1 ?>"></label><label class="wiersz"><input type="checkbox" name="usun[<?= h($k) ?>]" value="1"> Usuń przy zapisie</label></li><?php endforeach ?></ul><button class="deska" name="akcja" value="zdjecia">Zapisz zmiany</button></form><?php endif;
} elseif ($s === 'tresci') { $d = strona(); $f = $d['firma']; $et = ['nazwa' => 'Nazwa firmy', 'telefon' => 'Telefon', 'email' => 'E-mail', 'adres' => 'Adres', 'obszar' => 'Obszar działania', 'godziny' => 'Godziny pracy', 'nip' => 'NIP', 'facebook' => 'Adres Facebooka', 'instagram' => 'Adres Instagrama']; $gr = ['film' => 'Film na górze strony', 'oferta' => 'Co budujemy', 'zlacza' => 'Złącza', 'praca' => 'Jak pracujemy', 'pytania' => 'Pytania', 'kontakt' => 'Kontakt']; ?>
<h1>Treści strony</h1><form method="post"><?= csrf() ?><h2>Dane firmy</h2><p>Puste pola nie pokazują się na stronie.</p><div class="siatka"><?php foreach ($et as $k => $n) echo '<label>' . $n . '<input name="f_' . $k . '" value="' . h($f[$k] ?? '') . '"></label>' ?></div>
<?php foreach ($gr as $g => $n) { echo '<details><summary>' . $n . '</summary>'; foreach ($d['teksty'] as $k => $t) if (str_starts_with($k, "$g.")) { $ty = str_ends_with($k, 'tytul'); echo '<label>' . ($ty ? 'Tytuł' : 'Tekst') . '<textarea name="t[' . h($k) . ']" rows="' . ($ty ? 1 : 3) . '" maxlength="600">' . h($t) . '</textarea></label>'; } echo '</details>'; } ?><button class="deska" name="akcja" value="tresci">Zapisz treści</button></form>
<form method="post"><?= csrf() ?><h2>Pytania i odpowiedzi</h2><p>Żeby usunąć pytanie, wyczyść jego pole. Na końcu są dwa wolne miejsca.</p><?php foreach (array_merge($d['faq'], [['p' => '', 'o' => ''], ['p' => '', 'o' => '']]) as $q) echo '<div class="qa"><label>Pytanie<input name="p[]" value="' . h($q['p']) . '" maxlength="200"></label><label>Odpowiedź<textarea name="o[]" rows="3" maxlength="1500">' . h($q['o']) . '</textarea></label></div>' ?><button class="deska" name="akcja" value="faq">Zapisz pytania</button></form>
<?php } elseif ($s === 'konta') { ?>
<h1>Konta</h1><p>Administrator może wszystko. Pracownik odpowiada na zapytania i dodaje zdjęcia. Klienci nie potrzebują konta, bo wchodzą przez link do swojego zapytania.</p><ul class="lista konta"><?php foreach (czytaj('konta') as $u): ?><li><div><span><b><?= h($u['imie']) ?></b><small><?= h($u['login']) ?></small></span><span><?= $u['rola'] === 'admin' ? 'Administrator' : 'Pracownik' ?></span><?php if ($u['id'] !== $ja['id']): ?><form method="post"><?= csrf() ?><input type="hidden" name="id" value="<?= h($u['id']) ?>"><label>Nowe hasło<input type="password" name="haslo" minlength="10" required autocomplete="new-password"></label><button class="link" name="akcja" value="reset">Zmień hasło</button></form><form method="post" data-pytaj="Usunąć konto <?= h($u['login']) ?>?"><?= csrf() ?><input type="hidden" name="id" value="<?= h($u['id']) ?>"><button class="link zle" name="akcja" value="konto-">Usuń</button></form><?php else: ?><span>To Ty</span><?php endif ?></div></li><?php endforeach ?></ul>
<h2>Dodaj konto</h2><form method="post"><?= csrf() ?><div class="siatka"><label>Imię i nazwisko<input name="imie" maxlength="80"></label><label>Login<input name="login" required minlength="3" autocomplete="off"></label><label>Hasło<input type="password" name="haslo" required minlength="10" autocomplete="new-password"></label><label>Rola<select name="rola"><option value="pracownik">Pracownik</option><option value="admin">Administrator</option></select></label></div><button class="deska" name="akcja" value="konto+">Dodaj konto</button></form>
<?php } elseif ($s === 'ustawienia') { $p = fn($k) => h($ust[$k] ?? ''); ?>
<h1>Ustawienia</h1><form method="post"><?= csrf() ?><h2>Poczta</h2><p>Dane serwera SMTP znajdziesz u dostawcy skrzynki. Dla Gmaila potrzebne jest osobne „hasło do aplikacji”, a nie zwykłe hasło.</p><div class="siatka"><label>Zapytania wysyłaj na<input type="email" name="powiadom" value="<?= $p('powiadom') ?>"></label><label>Serwer SMTP<input name="smtp_host" value="<?= $p('smtp_host') ?>" placeholder="np. smtp.gmail.com"></label><label>Port<input type="number" name="smtp_port" value="<?= $p('smtp_port') ?: 587 ?>"></label><label>Login skrzynki<input name="smtp_login" value="<?= $p('smtp_login') ?>" autocomplete="off"></label><label>Hasło skrzynki<input type="password" name="smtp_haslo" autocomplete="new-password" placeholder="<?= empty($ust['smtp_haslo']) ? '' : 'zapisane, wpisz tylko nowe' ?>"></label><label>Adres nadawcy, jeśli inny niż login<input type="email" name="smtp_od" value="<?= $p('smtp_od') ?>"></label><label>Adres poczty przez przeglądarkę (link w menu)<input type="url" name="poczta_url" value="<?= $p('poczta_url') ?>" placeholder="https://mail.google.com"></label></div><h2>Strona</h2><label>Adres strony, używany w linkach do klientów<input type="url" name="adres" value="<?= $p('adres') ?>" required></label><button class="deska" name="akcja" value="ustawienia">Zapisz ustawienia</button></form>
<form method="post" class="rzad"><?= csrf() ?><button class="link" name="akcja" value="test">Wyślij wiadomość testową</button><button class="link" name="akcja" value="kopia">Pobierz kopię treści i zapytań</button></form>
<?php } else { ?><h1>Moje hasło</h1><form method="post" class="wrzut"><?= csrf() ?><input type="hidden" name="akcja" value="haslo"><label>Obecne hasło<input type="password" name="stare" required autocomplete="current-password"></label><label>Nowe hasło<input type="password" name="haslo" required minlength="10" autocomplete="new-password"></label><p class="drobne"><?= HASLO_INFO ?></p><button class="deska">Zmień hasło</button></form><?php } ?>
</main></body></html>
