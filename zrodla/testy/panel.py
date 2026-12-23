# Test całego obiegu na lokalnym serwerze: python3 testy/panel.py http://localhost:8099 KATALOG_STRONY
import sys,re,json,io,subprocess,urllib.request
import requests
from PIL import Image
B,K=sys.argv[1],sys.argv[2]; ok=0
def t(n,w):
    global ok; print(('OK  ' if w else 'BŁĄD'),n); ok+=(not w)
def tok(s,u): return re.search(r'name="csrf" value="(\w+)"',s.get(B+u).text)[1]
def post(s,u,d,**k): return s.post(B+u,data={'csrf':tok(s,u),**d},**k)
A=requests.Session(); r=A.get(B+'/panel/'); t('pierwsze uruchomienie',"Kod instalacji" in r.text)
t('zły kod odrzucony','nie zgadza' in post(A,'/panel/',{'akcja':'start','kod':'X','login':'szef','haslo':'bardzo-tajne-1'}).text)
kod=json.loads(open(K+'/dane/prywatne/kod-instalacji.php').read().split('\n',1)[1])['kod']
t('kod niewidoczny z sieci',requests.get(B+'/dane/prywatne/kod-instalacji.php').text=='')
t('konto admina','Konto administratora gotowe' in post(A,'/panel/',{'akcja':'start','kod':kod,'login':'Szef','imie':'Szef Test','haslo':'bardzo-tajne-1'}).text)
F={'imie':'Jan <script>x</script>','email':'jan@example.com','telefon':'500','miejsce':'Reda','wiadomosc':'Altana & "stół"\nl2','projekt':'Altana 5×4','zgoda':'1'}
r=requests.post(B+'/api/kontakt.php',data=F).json(); t('formularz',r.get('ok') and r['numer'].startswith('1-')); L=r['link']
t('zły e-mail',requests.post(B+'/api/kontakt.php',data={**F,'email':'x'}).status_code==422); t('brak zgody',requests.post(B+'/api/kontakt.php',data={**F,'zgoda':''}).status_code==422)
t('obca strona zablokowana',requests.post(B+'/api/kontakt.php',data=F,headers={'Origin':'https://zla.example'}).status_code==403)
requests.post(B+'/api/kontakt.php',data={**F,'strona':'spam'}); 
x=A.get(B+'/panel/?s=zapytania').text; t('lista i filtr na boty',x.count('&nbsp;')==0 and x.count('<li><a')==1); t('kod w treści unieszkodliwiony','<script>x' not in x and '&lt;script&gt;' in x)
N=r['numer']; r=post(A,'/panel/?s=zapytania&nr='+N,{'akcja':'odpowiedz','nr':N,'tresc':'Dzień dobry, przyjedziemy.'}); t('odpowiedź','przyjedziemy' in r.text)
post(A,'/panel/?s=zapytania&nr='+N,{'akcja':'status','nr':N,'status':'wycena','notatka':'TAJNA'})
C=requests.Session(); c=C.get(B+'/'+L).text; t('klient widzi odpowiedź i status','przyjedziemy' in c and 'aria-current="step">Wycena' in c); t('klient nie widzi notatki','TAJNA' not in c)
post(C,'/'+L,{'tresc':'Super'}); t('wiadomość klienta','nieprzeczytane' in A.get(B+'/panel/').text); t('zły link klienta','niepoprawny' in C.get(B+'/panel/klient.php?k='+'0'*40).text)
t('brak tokenu CSRF',A.post(B+'/panel/',data={'akcja':'usunZapytanie','nr':N}).status_code==400)
post(A,'/panel/?s=konta',{'akcja':'konto+','login':'majster','imie':'M','haslo':'inne-tajne-22','rola':'pracownik'}); P=requests.Session(); r=post(P,'/panel/',{'akcja':'loguj','login':'majster','haslo':'inne-tajne-22'}); t('pracownik zalogowany','Wyloguj' in r.text and 'Ustawienia' not in r.text)
for a in ['ustawienia','konto+','usunZapytanie','kopia','tresci']: t('pracownik bez prawa: '+a,post(P,'/panel/',{'akcja':a}).status_code==403)
r=post(A,'/panel/?s=tresci',{'akcja':'tresci','f_nazwa':'BumaCompany','f_telefon':'500 100 200','t[film.0.tytul]':'Stawiamy <b>altany</b>'}); j=requests.get(B+'/dane/strona.json').json(); t('edycja treści',j['firma']['telefon']=='500 100 200' and j['teksty']['film.0.tytul']=='Stawiamy <b>altany</b>' and len(j['teksty'])>25)
b=io.BytesIO(); Image.new('RGB',(3000,2000),(180,120,60)).save(b,'JPEG'); r=post(P,'/panel/?s=zdjecia',{'akcja':'zdjecie+'},files=[('zdjecia[]',('a.jpg',b.getvalue(),'image/jpeg')),('zdjecia[]',('zly.php',b'<?php echo 1;','image/jpeg'))]); j=requests.get(B+'/dane/strona.json').json()['realizacje']; t('zdjęcie zmniejszone, plik PHP odrzucony',len(j)==1 and j[0]['w']==1800 and 'tylko pliki' in r.text and requests.get(B+'/'+j[0]['plik']).status_code==200)
k=j[0]['plik'].split('/')[1]; post(P,'/panel/?s=zdjecia',{'akcja':'zdjecia',f'opis[{k}]':'Altana',f'kol[{k}]':'1'}); t('opis zdjęcia',requests.get(B+'/dane/strona.json').json()['realizacje'][0]['opis']=='Altana')
t('kopia danych','zapytania' in post(A,'/panel/',{'akcja':'kopia'}).json())
W=requests.Session(); [post(W,'/panel/',{'akcja':'loguj','login':'szef','haslo':'zle'}) for _ in range(8)]; t('blokada zgadywania hasła','Za dużo' in post(W,'/panel/',{'akcja':'loguj','login':'szef','haslo':'bardzo-tajne-1'}).text)
post(A,'/panel/?s=haslo',{'akcja':'haslo','stare':'bardzo-tajne-1','haslo':'nowe-tajne-333'}); t('zmiana hasła nie wylogowuje','Wyloguj' in A.get(B+'/panel/').text)
for i in range(6): r=requests.post(B+'/api/kontakt.php',data=F)
t('limit formularza',r.status_code==429)
A.get(B+'/panel/'); post(A,'/panel/',{'akcja':'wyloguj'}); t('wylogowanie','Logowanie' in A.get(B+'/panel/').text)
print('Błędów:',ok); sys.exit(ok>0)
