<?php
declare(strict_types=1);
require __DIR__ . '/lib.php'; naglowki(); sesja();
$k = is_string($_GET['k'] ?? null) ? $_GET['k'] : ''; $z = null; $info = '';
if (preg_match('/^[a-f0-9]{40}$/', $k)) foreach (czytaj('zapytania') as $x) if (hash_equals($x['klucz'], $k)) $z = $x;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  sprawdzCsrf();
  if ($z) {
    $t = pole('tresc', 4000, true);
    if ($t !== '' && $z['status'] !== 'zamkniete' && limit('klient' . $k, 20, 3600)) {
      zmien('zapytania', function (array &$d) use ($k, $t) { foreach ($d as &$x) if ($x['klucz'] === $k) { $x['watek'][] = ['od' => 'klient', 'kto' => $x['imie'], 'czas' => time(), 'tresc' => $t]; $x['nieczyt'] = true; } });
      $u = czytaj('ustawienia'); if (!empty($u['powiadom'])) wyslij($u['powiadom'], "Nowa wiadomość do {$z['numer']}: {$z['imie']}", $t . "\n\nPanel: " . adresStrony() . '/panel/', $z['email']);
    }
    header('Location: klient.php?k=' . $k . '#koniec', true, 303); exit;
  }
  $m = mb_strtolower(pole('email', 120)); $n = pole('numer', 12);
  if (limit('link' . ip(), 5, 3600)) foreach (czytaj('zapytania') as $x) if ($x['numer'] === $n && mb_strtolower($x['email']) === $m) wyslij($x['email'], "Link do zapytania $n", "Dzień dobry,\n\nTwoje zapytanie otworzysz tutaj:\n" . linkKlienta($x) . "\n\n" . firma());
  $info = 'Jeśli numer i e-mail się zgadzają, link jest już w drodze na Twoją skrzynkę.';
}
gora($z ? 'Zapytanie ' . $z['numer'] : 'Panel klienta', 'waski'); ?>
<header class="pg"><a class="znak" href="../"><?= h(firma()) ?></a></header><main>
<?php if ($z): $i = array_search($z['status'], array_keys(STATUSY), true); ?>
<h1>Zapytanie <?= h($z['numer']) ?></h1>
<?php if ($z['status'] !== 'zamkniete'): ?><ol class="droga"><?php $j = 0; foreach (STATUSY as $s => $n) if ($s !== 'zamkniete') { echo '<li class="' . ($j < $i ? 'po' : ($j === $i ? 'tu' : '')) . '"' . ($j === $i ? ' aria-current="step"' : '') . '>' . h($n) . '</li>'; $j++; } ?></ol><?php else: ?><p class="info">To zapytanie jest zamknięte.</p><?php endif ?>
<?php if ($z['projekt']): ?><p class="info"><b>Projekt:</b> <?= h($z['projekt']) ?></p><?php endif; rozmowa($z, true); ?>
<?php if ($z['status'] !== 'zamkniete'): ?><form method="post" id="koniec"><?= csrf() ?><label>Twoja wiadomość<textarea name="tresc" rows="4" required maxlength="4000"></textarea></label><button class="deska">Wyślij</button></form><?php endif ?>
<p class="drobne">Każdy, kto ma ten link, zobaczy tę rozmowę. Nie przekazuj go dalej.</p>
<?php else: ?>
<h1>Panel klienta</h1><p>Podaj numer zapytania i e-mail z formularza. Wyślemy Ci link, bez zakładania konta i hasła.</p>
<?php if ($info): ?><p class="info" role="status"><?= h($info) ?></p><?php endif; if ($k): ?><p class="info zle" role="alert">Ten link jest niepoprawny albo zapytanie usunięto.</p><?php endif ?>
<form method="post" action="klient.php"><?= csrf() ?><label>Numer zapytania<input name="numer" placeholder="np. 12-<?= date('Y') ?>" required maxlength="12"></label><label>E-mail<input type="email" name="email" autocomplete="email" required maxlength="120"></label><button class="deska">Wyślij link</button></form>
<?php endif ?></main></body></html>
