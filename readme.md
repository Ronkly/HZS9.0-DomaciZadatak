# Maratonska prodavnica

Web prodavnica merch-a za Belgrade Marathon. Korisnici mogu da pregledaju artikle, pretražuju ih i sortiraju, naprave nalog, dodaju artikle u korpu i plate preko Stripe-a. Administrator kroz poseban panel upravlja artiklima i slikama, a nakon uspešne uplate porudžbina se šalje na Telegram.

GitHub: https://github.com/Ronkly/HZS9.0-DomaciZadatak

Hostovano rešenje: http://104.128.128.92/

U nastavku su navedeni obavezni i bonus zahtevi zadatka i način na koji su rešeni u aplikaciji.

## Funkcionalnosti

### Osnovni zahtevi

| Zahtev | Status | Kako je rešeno |
| --- | --- | --- |
| Responsivan dizajn svih stranica | Ispunjeno | CSS media queries, mobilna navigacija i prilagođen raspored elemenata |
| Najmanje 3 web stranice | Ispunjeno | Prodavnica, Korpa, Nalog, Registracija i Admin panel |
| Putanje ka svakoj stranici iz UI-a | Ispunjeno | Zajednički `Layout` sa navigacijom i linkovima |
| Korpa dostupna na svakoj stranici | Ispunjeno | Dugme Korpa sa brojem artikala u zaglavlju svake stranice |
| Relaciona baza sa najmanje dve tabele | Ispunjeno | SQLite baza sa tabelama `User`, `Item`, `Basket` i `Order` |
| CRUD funkcionalnost | Ispunjeno | Admin panel za artikle sa dodavanjem, pregledom, izmenom i brisanjem, kao i API za korisnike i korpu |
| Projekat postavljen na GitHub sa smislenim komitovima | Ispunjeno | Repozitorijum je dostupan na GitHub-u, sa opisnim porukama komitova |
| Forma sa više polja i JavaScript validacijom | Ispunjeno | Registracija, prijava i forma za artikle. JavaScript proverava obavezna polja, poklapanje lozinki i ispravnost cene |
| Pozicioniranje pomoću flexbox-a i grid-a | Ispunjeno | Raspored je urađen CSS flexbox i grid pravilima |

### Bonus zahtevi

| Zahtev | Status | Kako je rešeno |
| --- | --- | --- |
| Hostovanje sajta | Ispunjeno | Aplikacija može da se hostuje preko servera |
| Integracija spoljnog API-ja | Ispunjeno | Stripe Checkout za plaćanje i Telegram Bot API za obaveštenja |
| Autentifikacija i autorizacija | Ispunjeno | Registracija, prijava putem JWT-a i admin uloga |
| Cookie, localStorage ili sessionStorage | Ispunjeno | `localStorage` čuva JWT, sesiju korisnika i podatke o checkout-u |

## Tehnologije

| Deo | Tehnologije |
| --- | --- |
| Frontend | React, Vite, React Router, Axios |
| Backend | Python, Flask, Peewee, SQLite |
| Autentifikacija | JWT |
| Plaćanje | Stripe Checkout |
| Obaveštenja | Telegram Bot API |

## Struktura koda

```
HZS9.0-DomaciZadatak/
  backend/
    main.py              Flask aplikacija i API rute
    database.py          Modeli i rad sa SQLite bazom
    stripe_service.py    Stripe Checkout integracija
    config.py.example    Primer konfiguracije
    requirements.txt     Python zavisnosti
    test_api.py          Testovi API-ja
    test_stripe_service.py
  frontend/
    src/
      api/               Funkcije za komunikaciju sa backendom
      Assets/            Ikone i slike
      Components/        Zajedničke React komponente
      styles/            CSS stilovi
      App.jsx            Prodavnica
      Artikli.jsx        Admin panel za artikle
      Korpa.jsx          Korpa i plaćanje
      Prijava.jsx        Prijava i nalog
      Registracija.jsx   Registracija
      Store.jsx          Stanje korpe i sesije
    index.html
    vite.config.js
  docs/
    screenshots/         Slike projekta
  readme.md
```

## Pokretanje

### Backend

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python main.py
```

Na Linuxu ili macOS-u umesto `copy` koristi `cp`.

### Konfiguracija

Pre pokretanja popuni `config.py`.

| Promenljiva | Obavezno | Čemu služi |
| --- | --- | --- |
| `JWT_SECRET` | Da | Potpisivanje JWT tokena |
| `STRIPE_SECRET_KEY` | Da za plaćanje | Stripe Checkout |
| `TELEGRAM_BOT_TOKEN` | Ne | Telegram obaveštenja |
| `TELEGRAM_USER_ID` | Ne | Telegram obaveštenja |

> Za plaćanje je obavezan `STRIPE_SECRET_KEY`. Bez njega Stripe Checkout ne može da se pokrene.

 Telegram ključevi su opcioni i koriste se samo za obaveštenja o novim porudžbinama.

Backend se pokreće na `http://127.0.0.1:5000`. Pri prvom pokretanju kreira se baza i administratorski nalog `admin@email.com` sa lozinkom `admin`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend se pokreće na `http://localhost:5173` i preko Vite proxy-ja komunicira sa backendom.

## Slike projekta

Slike se nalaze u folderu `docs/screenshots`. Za zamenu je dovoljno da nove slike sačuvaš pod istim imenima.

| Prodavnica | Korpa |
| --- | --- |
| ![Prodavnica](docs/screenshots/prodavnica.png) | ![Korpa](docs/screenshots/korpa.png) |

| Nalog | Admin panel |
| --- | --- |
| ![Nalog](docs/screenshots/nalog.png) | ![Admin panel](docs/screenshots/artikli.png) |

## Napomene

- `config.py` i baza `database.db` se ne čuvaju u repozitorijumu.
- `STRIPE_SECRET_KEY` je obavezan za plaćanje, a Telegram ključevi su opcioni.
