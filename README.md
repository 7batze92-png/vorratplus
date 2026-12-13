# VorratPlus PWA

Eine installierbare, offlinefähige Web-App zur Verwaltung von Kühlschrank, Gefrierfach und Vorratsschrank. Die Daten bleiben lokal in `localStorage` dieses Browsers. Es gibt keine Anmeldung und keinen Server für persönliche Vorratsdaten.

## Lokal ansehen

Progressive Web Apps benötigen für Service Worker einen sicheren Kontext (HTTPS oder `localhost`). Im Projektordner beispielsweise:

```sh
python -m http.server 8000
```

Dann `http://localhost:8000` öffnen.

## Mit GitHub Pages veröffentlichen

1. Diesen Ordner als Inhalt eines GitHub-Repositories hochladen oder committen (Branch `main`).
2. Im Repository **Settings → Pages** öffnen und als **Build and deployment** die Quelle **GitHub Actions** wählen.
3. Der Workflow `.github/workflows/pages.yml` veröffentlicht die PWA automatisch. Die HTTPS-Adresse steht nach dem ersten erfolgreichen Lauf unter **Actions** und **Settings → Pages**.
4. Die Adresse auf dem iPhone in Safari öffnen. Über **Teilen → Zum Home-Bildschirm** installieren. Auf Android erscheint je nach Browser **Installieren** oder **Zum Startbildschirm hinzufügen**.

Auf GitHub Pages bleiben die Pfade in Manifest und Service Worker relativ (`./`), damit auch ein Repository unter `benutzername.github.io/repository/` funktioniert.

## Sicherung

Über **Daten sichern** lassen sich Vorräte als JSON exportieren und später wieder importieren. Browserdaten löschen oder ein anderes Gerät verwenden bedeutet andernfalls, dass die lokale Liste nicht mitwandert.

## Barcode-Scan

Der Scanner liest Barcodes per Smartphone-Kamera und sucht Produktnamen und Kategorien in Open Food Facts. Dafür lädt die App bei Bedarf die ZXing-Bibliothek von unpkg.com; nach dem ersten erfolgreichen Download legt der Service Worker sie für weitere Scans offline ab. Für die Produktabfrage wird die Barcode-Nummer an Open Food Facts gesendet; das Kamerabild bleibt im Browser. Nicht gefundene Artikel können ergänzt und mit ihrer Barcode-Nummer gespeichert werden.

Der Kamerazugriff erfordert eine HTTPS-Adresse und eine Kamerafreigabe. Safari auf dem iPhone hat seine eingebaute Barcode-API derzeit standardmäßig deaktiviert; deshalb verwendet die App die ZXing-Bibliothek.
