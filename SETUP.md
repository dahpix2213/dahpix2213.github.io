# Swipe & Decide – Evaluation einrichten (kostenlos)

Die App läuft weiter als statische Seite auf GitHub Pages. GitHub Pages kann selbst nichts speichern, deshalb landen die Fragebögen in einer **Google-Tabelle** (über ein Google Apps Script, kostenlos). Damit dort niemand mitlesen kann, werden die Antworten **schon im Browser verschlüsselt**. Entschlüsseln kann nur, wer das **Admin-Passwort** kennt, und zwar ausschließlich auf `admin.html`.

```
Browser (index.html)  ──verschlüsselt──▶  Apps Script  ──▶  Google-Tabelle (nur Chiffretext)
admin.html  ◀──Chiffretext + Lese-Token──  Apps Script
admin.html  ──Passwort──▶ entschlüsselt lokal ──▶ Auswertung + CSV
```

**Technik:** pro Datensatz AES-256-GCM, der AES-Schlüssel ist mit RSA-OAEP-3072 verschlüsselt. Der private RSA-Schlüssel liegt in `config.js`, selbst mit AES-GCM verschlüsselt (Schlüssel per PBKDF2-SHA-256 mit 600.000 Iterationen aus dem Passwort abgeleitet). Wie sicher das ist, hängt deshalb an der **Stärke des Passworts**: Nehmt eine Passphrase aus mindestens vier zufälligen Wörtern.

---

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Spiel + Vorher-/Nachher-Fragebogen |
| `admin.html` | Ersteinrichtung (Schlüssel erzeugen) und Auswertung (Passwort-Login, Statistik, CSV-Export) |
| `config.js` | Öffentliche Konfiguration (Endpoint-URL, öffentlicher Schlüssel, verschlüsselter privater Schlüssel) |
| `apps-script/Code.gs` | Backend-Code für Google Apps Script (gehört **nicht** zwingend ins Repo, schadet aber nicht) |

---

## Einrichtung (ca. 15 Minuten, einmalig)

### 1. Google-Tabelle + Apps Script
1. Mit einem **privaten Google-Konto** (Gmail) eine neue Google-Tabelle anlegen, z. B. „Swipe & Decide Evaluation“.
   Uni-Konten erlauben die Freigabe für „Jeder“ oft nicht.
2. In der Tabelle: **Erweiterungen → Apps Script**.
3. Den Inhalt von `apps-script/Code.gs` hineinkopieren (den Beispielcode ersetzen) und speichern.
4. **Bereitstellen → Neue Bereitstellung** → Typ **Web-App**
   - Ausführen als: **Ich**
   - Zugriff: **Jeder**
5. Die Berechtigungen bestätigen (Google warnt: „App nicht verifiziert“ → Erweitert → Zu … wechseln. Das ist euer eigenes Script.)
6. Die **Web-App-URL** kopieren (endet auf `/exec`).

### 2. Schlüssel erzeugen
1. `admin.html` öffnen, lokal oder auf GitHub Pages. Solange `config.js` leer ist, startet automatisch die **Ersteinrichtung**.
2. Admin-Passwort zweimal eingeben und die Web-App-URL eintragen → **Schlüssel erzeugen**.
3. Die angezeigte **config.js** herunterladen und im Repo die alte `config.js` ersetzen.
4. Das **Lese-Token** in `Code.gs` bei `READ_TOKEN` eintragen → speichern → **Bereitstellen → Bereitstellungen verwalten → Bearbeiten → Version: Neue Version → Bereitstellen**. Die URL bleibt dabei gleich.

> ⚠️ Das Passwort wird nirgends gespeichert. Wer es vergisst, kann die Daten nicht mehr lesen. Teilt es nur im Team (nicht im Repo, nicht in WhatsApp-Gruppen).

### 3. Hochladen & testen
1. `index.html`, `admin.html`, `config.js` committen und pushen.
2. Testlauf: `https://dahpix2213.github.io/?test=1` (bzw. euer Pfad) einmal komplett durchspielen.
   `?test=1` markiert Datensätze als **Test**; in der Auswertung sind sie standardmäßig ausgeblendet.
3. `admin.html` öffnen → Passwort → **Entschlüsseln & laden**. Der Testeintrag sollte erscheinen (Haken „Testeinträge einbeziehen“).
4. In der Google-Tabelle seht ihr nur Zeitstempel und Chiffretext. So soll es sein.

In der Vorlesung den Link **ohne** `?test=1` verteilen.

---

## Was gespeichert wird

Pro Person zwei verschlüsselte Datensätze mit derselben zufälligen Session-ID:

- **pre** (beim Spielstart): Alter (Kategorie), Geschlecht, Studiengang, Fachsemester, Bildungsabschluss, Vorwissen, Q1–Q3
- **post** (am Ende): Q1–Q4, Freitext, verborgenes Spielprofil (Soziales/Komfort/Souveränität 0–100), die 10 Entscheidungen, Spieldauer

Keine Namen, keine IP im Datensatz, Zeitstempel nur auf die Stunde genau. Google sieht beim Senden technisch die IP-Adresse; darauf weist die Einwilligung hin. Wer nur die Vorher-Befragung ausfüllt, taucht als Abbruch in der Abschlussquote auf.

**Ohne Netz:** Kann ein Datensatz nicht gesendet werden, bleibt er verschlüsselt im Browser und wird beim nächsten Öffnen automatisch erneut gesendet.

**Spam-Schutz:** Das Script nimmt nur korrekt formatierte Datensätze an und höchstens `MAX_ROWS` = 1000 Zeilen (bei 50 Personen braucht ihr ~100).

---

## Auswertung

`admin.html` zeigt:
- Abschlussquote und gepaarte Fälle
- Q1–Q3 vorher/nachher: Mittelwert (SD), gepaarte Differenz, Effektstärke dz, Anzahl ↑/=/↓
- Q4 (nur nachher)
- **Selbsteinschätzung vs. Spielverhalten**: Korrelation und Anzahl „hohe Selbsteinschätzung, niedrige Spiel-Souveränität“ als Hinweis auf Fehleinschätzungen (Hypothese des Profs)
- Demografie, Freitexte, Einzeldaten
- **CSV-Export** (Semikolon, UTF-8, Excel-tauglich) mit einer Zeile pro Person, plus Rohdaten als JSON

Hinweis zur CSV: `entscheidung_X` = A/B/C bezieht sich auf die **Reihenfolge im Code** (die Optionen werden im Spiel gemischt angezeigt). Die Spalten `entscheidung_X_text` enthalten den Wortlaut.

---

## Einstellungen in `config.js`

- `surveyBeforeDebrief: false` (Standard): Spiel → Rückblick mit Erklärung → Abschlussbefragung.
  `true`: Spiel → Abschlussbefragung → Rückblick. Damit misst die Nachher-Befragung nur den Effekt des Spielens, ohne die Erklärung am Ende.
- `studyId`: wird in jeden Datensatz geschrieben (z. B. für einen zweiten Durchgang ändern).

## Nach dem Projekt
Tabelle in Google Drive löschen und die Apps-Script-Bereitstellung archivieren, so wie in der Einwilligung zugesagt.
