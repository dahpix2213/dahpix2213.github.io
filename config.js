// Swipe & Decide – Konfiguration
// --------------------------------------------------------------------------
// Diese Datei ist öffentlich (liegt im GitHub-Repo). Sie enthält KEINE
// Geheimnisse im Klartext:
//  - publicKey  : öffentlicher Schlüssel, damit Browser Antworten verschlüsseln
//  - adminKey   : privater Schlüssel, selbst verschlüsselt mit dem Admin-Passwort
//  - readSalt   : Salt, aus dem admin.html das Lese-Token für das Apps Script ableitet
// Erzeugt wird der Inhalt über admin.html -> "Ersteinrichtung" (siehe SETUP.md).
// Solange publicKey leer ist, läuft das Spiel, speichert aber keine Fragebögen.
window.SD_CONFIG = {
  endpoint: "",          // URL der Google-Apps-Script-Web-App (…/exec)
  publicKey: "",
  adminKey: null,
  readSalt: "",
  studyId: "dt-forschung-ws26",
  // false: erst Rückblick (Profil + Erklärung), dann Abschlussbefragung
  // true : erst Abschlussbefragung, dann Rückblick
  surveyBeforeDebrief: true
};
