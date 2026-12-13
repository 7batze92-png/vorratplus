# VorratPlus PWA

Eine installierbare, offlinefaehige Web-App zur Verwaltung von Kuehlschrank, Gefrierfach und Vorratsschrank. Die Daten bleiben lokal in diesem Browser; persoenliche Vorratsdaten werden nicht an einen Server uebertragen.

## Lokal ansehen
Progressive Web Apps benoetigen fuer Service Worker einen sicheren Kontext (HTTPS oder localhost). Im Projektordner:
`python -m http.server 8000`
Dann http://localhost:8000 oeffnen.

## Mit GitHub Pages veroeffentlichen
1. Dateien in den Branch `main` laden.
2. Unter **Settings > Pages** als Quelle **GitHub Actions** auswaehlen.
3. Der Workflow `.github/workflows/pages.yml` veroeffentlicht die PWA. Die HTTPS-Adresse steht nach dem ersten erfolgreichen Lauf unter Actions und Settings > Pages.
4. Auf dem iPhone in Safari oeffnen und ueber **Teilen > Zum Home-Bildschirm** installieren.

Die Pfade in Manifest und Service Worker sind relativ, damit die App auch unter einer Repository-Adresse funktioniert.

## Sicherung
Ueber **Daten sichern** lassen sich Vorratsdaten als JSON exportieren und spaeter importieren. Browserdaten sind lokal und synchronisieren sich nicht automatisch zwischen Geraeten.

## Barcode-Scan
Der Scanner nutzt die Smartphone-Kamera und sucht Produktnamen und Kategorien in Open Food Facts. Dafuer laedt die App bei Bedarf die ZXing-Bibliothek von unpkg.com. Die Barcode-Nummer wird fuer die Produktabfrage an Open Food Facts gesendet; das Kamerabild bleibt im Browser. Der Kamerazugriff benoetigt HTTPS und eine Kamerafreigabe.
