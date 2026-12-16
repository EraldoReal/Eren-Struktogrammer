import React from 'react';

/**
 * Privacy policy for the website, the desktop apps, share links, bug reports and the optional
 * Best-Tools Cloud. Shown in Help → Imprint and on /datenschutz.
 * Keep it in sync with what the servers really do (see docs/06-cloud-integration.md).
 */
export const PRIVACY_UPDATED = 'Dezember 2026';

interface Section {
  title: string;
  body: React.ReactNode[];
}

const mail = (
  <a href="mailto:info@best-tools.app" className="text-blue-600 dark:text-blue-400 hover:underline">
    info@best-tools.app
  </a>
);

function sectionsDe(): Section[] {
  return [
    {
      title: '1. Verantwortlicher',
      body: [
        <>Eren Kazokoglu, Wiesach 13, 73230 Kirchheim unter Teck, E-Mail: {mail}. Ein Datenschutzbeauftragter ist nicht bestellt und gesetzlich nicht vorgeschrieben.</>,
        'Diese Erklärung gilt für die Website struktogrammer.dev (auch erreichbar unter strukto.best-tools.app), die Desktop-Apps „Eren Struktogrammer“ und „Eren Struktogrammer Prüfung“ sowie die freiwillige Best-Tools Cloud (cloud.best-tools.app).',
      ],
    },
    {
      title: '2. Grundsatz: Ihre Struktogramme bleiben auf Ihrem Gerät',
      body: [
        'Struktogramme, Projekte und Einstellungen werden standardmäßig nur lokal in Ihrem Browser (localStorage) bzw. auf Ihrem Gerät gespeichert. Sie werden nur dann an einen Server übertragen, wenn Sie selbst eine der unten beschriebenen Funktionen nutzen (Link teilen, Fehler melden, Cloud). Schriftarten sind lokal eingebunden, es werden keine Tracking-Cookies und keine Werbung eingesetzt. Die Prüfungsversion arbeitet vollständig offline.',
      ],
    },
    {
      title: '3. Hosting, Cloudflare und Server-Protokolle',
      body: [
        'Website, Link-Teilen, Fehlerberichte und Cloud laufen auf einem eigenen Server in Deutschland. Der Server ist nicht direkt aus dem Internet erreichbar, sondern über einen sogenannten Tunnel des Dienstes Cloudflare (Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA). Jeder Aufruf geht deshalb zuerst über Server von Cloudflare. Cloudflare verarbeitet dabei Ihre IP-Adresse, den Zeitpunkt, die aufgerufene Adresse, technische Angaben zu Browser und Betriebssystem sowie die übertragenen Inhalte (verschlüsselt per HTTPS, von Cloudflare zur Weiterleitung entschlüsselt). Zweck ist die sichere und zuverlässige Auslieferung sowie der Schutz vor Angriffen und Überlastung. Cloudflare kann dafür technisch notwendige Cookies (z. B. „__cf_bm“) setzen.',
        'Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren und stabilen Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Mit Cloudflare besteht ein Auftragsverarbeitungsvertrag. Dabei kann es zu einer Übermittlung in die USA kommen. Cloudflare ist nach dem EU-US Data Privacy Framework zertifiziert (Angemessenheitsbeschluss der EU-Kommission, Art. 45 DSGVO), zusätzlich gelten die Standardvertragsklauseln der EU. Mehr: cloudflare.com/privacypolicy.',
        'Unser eigener Server protokolliert technische Zugriffsdaten (Zeitpunkt, aufgerufene Adresse, Statuscode, Browser-Kennung, verweisende Seite) zur Fehlersuche und Abwehr von Angriffen. Ihre IP-Adresse wird in diesen Protokollen nicht gespeichert. Die Protokolle werden regelmäßig gelöscht.',
      ],
    },
    {
      title: '4. Webanalyse mit selbst betriebenem Umami',
      body: [
        'Auf der Website nutzen wir das Open-Source-Werkzeug Umami auf unserem eigenen Server, um die Nutzung statistisch auszuwerten (z. B. Seitenaufrufe, Herkunftsland, Gerätetyp). Umami setzt keine Cookies und speichert keine IP-Adressen; aus IP-Adresse und Browserangaben wird nur ein regelmäßig wechselnder, nicht umkehrbarer Hash gebildet. Ein Rückschluss auf Ihre Person oder ein Verfolgen über andere Websites ist nicht möglich. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Verbesserung unseres Angebots). In der Desktop-App findet keine Analyse statt.',
      ],
    },
    {
      title: '5. Link teilen (24 Stunden)',
      body: [
        'Wenn Sie „Link zum Teilen erstellen“ wählen, wird das Projekt vorher auf Ihrem Gerät mit AES-GCM verschlüsselt. Der Server speichert nur die verschlüsselten Daten unter einer zufälligen Kennung und löscht sie spätestens nach 24 Stunden. Der Schlüssel steht nur hinter dem „#“ im Link und wird nie an den Server übertragen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (von Ihnen angeforderte Funktion).',
      ],
    },
    {
      title: '6. Fehler melden und Übersetzung melden',
      body: [
        'Wenn Sie aktiv einen Fehlerbericht senden, speichern wir Ihre Beschreibung, App-Version, Plattform, Sprache, Fenstergröße und Browser-Kennung sowie – nur falls angegeben – Ihre E-Mail-Adresse für Rückfragen. Ihre IP-Adresse wird nicht gespeichert, sondern nur kurz als anonymisierter Hash zur Spam-Abwehr genutzt. Ihre Struktogramme werden nicht übertragen; nur bei „Falsche Übersetzung melden“ im Python-Fenster zusätzlich die umgewandelten Struktogramme, der erzeugte Python-Code und die Warnungen. Berichte werden nur zur Fehlerbehebung verwendet und spätestens nach 12 Monaten gelöscht. Rechtsgrundlage: Art. 6 Abs. 1 lit. a und f DSGVO.',
      ],
    },
    {
      title: '7. Downloads und Updates (GitHub)',
      body: [
        'Die Installationsdateien liegen bei GitHub (GitHub, Inc., USA, ein Unternehmen von Microsoft). Beim Download und bei der Update-Prüfung der Desktop-App (beim Start, in den Einstellungen abschaltbar) verbindet sich Ihr Gerät direkt mit GitHub; dabei wird Ihre IP-Adresse an GitHub übermittelt. GitHub ist nach dem EU-US Data Privacy Framework zertifiziert. Rechtsgrundlage: Art. 6 Abs. 1 lit. b und f DSGVO.',
      ],
    },
    {
      title: '8. Python im Browser (jsDelivr, nur mit Einwilligung)',
      body: [
        'Wenn Sie auf der Website ein Python-Programm ausführen möchten, fragen wir vorher um Ihre Einwilligung. Erst danach lädt Ihr Browser den Python-Interpreter Pyodide (ca. 10 MB) vom Content-Delivery-Netzwerk jsDelivr (betrieben von Prospect One, Polen, über die Netzwerke von Cloudflare und Fastly, auch in den USA). Dabei werden Ihre IP-Adresse und technische Browserdaten an jsDelivr übermittelt. Ihr Programm, Ihre Eingaben und Ihre Struktogramme werden nicht übertragen; Python läuft vollständig auf Ihrem Gerät. Die Einwilligung wird nur lokal in Ihrem Browser gespeichert und kann jederzeit in den Einstellungen widerrufen werden. In der Desktop-App ist Python enthalten, dort findet keine Übertragung statt. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO; Übermittlung in die USA auf Grundlage des EU-US Data Privacy Framework bzw. Ihrer Einwilligung (Art. 49 Abs. 1 lit. a DSGVO). Pyodide ist ein eigenständiges Open-Source-Projekt Dritter; für Inhalt, Verfügbarkeit und Datenverarbeitung der von jsDelivr geladenen Dateien sind wir nicht verantwortlich.',
      ],
    },
    {
      title: '8a. Java und .NET herunterladen (Desktop-App, nur mit Einwilligung)',
      body: [
        'Wenn Sie in der Desktop-App ein Java-Programm ausführen möchten und auf Ihrem Gerät kein Java (JDK ab Version 11) gefunden wird, bieten wir Ihnen an, Java herunterzuladen. Erst nach Ihrer ausdrücklichen Zustimmung lädt die App die Prüfsumme und das Java-Paket (Eclipse Temurin 21, ca. 200 MB) über die Schnittstelle von Adoptium (adoptium.net, Eclipse Foundation) und von GitHub herunter. Dabei werden Ihre IP-Adresse und technische Verbindungsdaten an diese Dienste übermittelt. Ihre Programme, Eingaben und Struktogramme werden nicht übertragen. Die App prüft die Datei mit einer SHA-256-Prüfsumme, bevor sie sie entpackt, und legt Java nur im eigenen Datenordner der App ab. Sie können es jederzeit in den Einstellungen wieder entfernen. In der Prüfungsversion gibt es diesen Download nicht. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO. Temurin ist ein eigenständiges Open-Source-Projekt (GPLv2 mit Classpath-Ausnahme); für Inhalt und Verfügbarkeit der Dateien sind wir nicht verantwortlich.',
        'Entsprechend gilt für C#: Wird in der Desktop-App kein .NET SDK (ab Version 6) gefunden, bieten wir an, es herunterzuladen (ca. 230 MB, entpackt etwa das Doppelte). Erst nach Ihrer ausdrücklichen Zustimmung lädt die App die Prüfsumme und das Paket von Microsoft (dotnet.microsoft.com bzw. builds.dotnet.microsoft.com) herunter; Ihre IP-Adresse und technische Verbindungsdaten werden dabei an Microsoft übermittelt, Ihre Programme, Eingaben und Struktogramme nicht. Die App prüft die Datei mit der veröffentlichten SHA-512-Prüfsumme und legt das SDK nur im eigenen Datenordner ab; in den Einstellungen können Sie es wieder entfernen. In der Prüfungsversion gibt es diesen Download nicht. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO. .NET ist ein Produkt von Microsoft bzw. der .NET Foundation; für Inhalt und Verfügbarkeit der Dateien sind wir nicht verantwortlich.',
      ],
    },
    {
      title: '9. Best-Tools Cloud (freiwillig)',
      body: [
        'Die Cloud ist ein kostenloses Zusatzangebot. Ohne Konto funktioniert alles wie bisher. Wenn Sie ein Konto anlegen, verarbeiten wir:',
        <ul className="list-disc space-y-1 pl-5">
          <li>Benutzername und Anzeigename, freiwillig eine E-Mail-Adresse,</li>
          <li>Ihr Passwort nur als nicht umkehrbaren Hash (Argon2) – wir können es nicht lesen,</li>
          <li>Ihre Dateien und Ordner samt Namen, Größe und Zeitpunkten sowie bis zu 15 ältere Versionen je Datei,</li>
          <li>Links, die Sie zum Teilen von Cloud-Dateien erstellen, und Meldungen zu solchen Links,</li>
          <li>den Zeitpunkt, zu dem Sie bei der Registrierung die Datenschutzerklärung akzeptiert haben (Nachweis nach Art. 7 Abs. 1 DSGVO),</li>
          <li>Anmeldesitzungen: ein zufälliges Token mit Geräte-Bezeichnung (z. B. „Eren Struktogrammer (Web)“), gültig 30 Tage bzw. bis zum Abmelden. Das Token liegt in Ihrem Browser (localStorage), nicht in einem Cookie.</li>
        </ul>,
        'Ihre IP-Adresse wird nur im Arbeitsspeicher und für etwa eine Stunde (höchstens 65 Minuten) verwendet, um zu häufige Anmelde- und Registrierungsversuche zu begrenzen. Sie wird nicht in der Datenbank gespeichert.',
        'Zweck ist allein die Bereitstellung der Cloud (Speichern, Öffnen, Synchronisieren, Teilen). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Nutzungsverhältnis), für die Begrenzung von Anmeldeversuchen Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch). Es gibt keine Weitergabe an Dritte, keine Werbung und keine Auswertung Ihrer Inhalte. Außer Cloudflare (Abschnitt 3) setzen wir keine Dienstleister ein.',
        'Speicherdauer: Ihre Daten bleiben gespeichert, bis Sie Dateien oder Ihr Konto löschen. Beim Löschen des Kontos werden Konto, Dateien, Versionen und Links sofort endgültig entfernt; in den täglichen Sicherungskopien auf unserem Server sind sie danach noch höchstens 14 Tage enthalten. Konto löschen und den Export aller Daten als ZIP finden Sie im Cloud-Portal unter „Meine Cloud → Konto & Daten“ (aus dem Struktogrammer erreichbar über „Konto“ im Cloud-Fenster). Für das Löschen ist Ihr Passwort nötig.',
        'Die Cloud richtet sich an Personen ab 16 Jahren. Jüngere dürfen sie nur mit Zustimmung ihrer Eltern nutzen.',
        'Die Funktionen für Schulen, Klassen und Lehrkräfte sind derzeit abgeschaltet.',
      ],
    },
    {
      title: '10. Wichtig: Die Cloud ist kein garantiert sicherer Speicher',
      body: [
        'Die Cloud wird privat und kostenlos betrieben. Wir geben uns Mühe und sichern die Daten täglich, können aber nicht garantieren, dass sie jederzeit erreichbar ist oder dass Daten nie verloren gehen (z. B. durch Hardware-Defekt, Fehler oder Einstellung des Angebots). Bewahren Sie von wichtigen Projekten immer auch eine Kopie auf Ihrem Gerät auf („Datei → Speichern“). Ein Anspruch auf Verfügbarkeit oder Wiederherstellung besteht nicht.',
        'Es gibt derzeit kein „Passwort vergessen“. Wenn Sie Ihr Passwort vergessen, können wir Ihr Konto nicht wiederherstellen, weil wir nicht prüfen können, ob es Ihnen gehört. Das Konto und seine Daten sind dann nicht mehr zugänglich. Notieren Sie Ihr Passwort sicher, z. B. in einem Passwort-Manager.',
      ],
    },
    {
      title: '11. Ihre Rechte',
      body: [
        <>Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine erteilte Einwilligung können Sie jederzeit für die Zukunft widerrufen. Schreiben Sie dazu formlos an {mail}. Konto löschen und Datenexport können Sie in der Cloud auch selbst erledigen.</>,
        'Sie können sich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der für uns zuständigen: Der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart, www.baden-wuerttemberg.datenschutz.de.',
        'Sie sind nicht verpflichtet, Daten bereitzustellen; ohne Konto steht die Cloud lediglich nicht zur Verfügung. Eine automatisierte Entscheidungsfindung oder Profilbildung findet nicht statt.',
      ],
    },
  ];
}

function sectionsEn(): Section[] {
  return [
    {
      title: '1. Controller',
      body: [
        <>Eren Kazokoglu, Wiesach 13, 73230 Kirchheim unter Teck, Germany, e-mail: {mail}. No data protection officer is appointed or legally required.</>,
        'This policy covers the website struktogrammer.dev (also strukto.best-tools.app), the desktop apps and the optional Best-Tools Cloud (cloud.best-tools.app). The German version is authoritative.',
      ],
    },
    {
      title: '2. Your structograms stay on your device',
      body: [
        'Diagrams, projects and settings are stored only locally in your browser or on your device. They are sent to a server only when you use one of the features below (share link, bug report, cloud). Fonts are bundled locally; there are no tracking cookies and no ads. The exam edition works fully offline.',
      ],
    },
    {
      title: '3. Hosting, Cloudflare and server logs',
      body: [
        'Website, share links, bug reports and the cloud run on our own server in Germany, reachable only through a tunnel of Cloudflare, Inc. (101 Townsend St., San Francisco, CA 94107, USA). Every request passes Cloudflare first, which processes your IP address, time, requested address, browser details and the transferred content to deliver it securely and protect against attacks. Cloudflare may set technically necessary cookies (e.g. "__cf_bm"). Legal basis: Art. 6(1)(f) GDPR. A data processing agreement is in place; transfers to the USA rely on the EU-US Data Privacy Framework and the EU Standard Contractual Clauses.',
        'Our own server logs technical access data (time, address, status code, browser identifier, referrer) without your IP address for troubleshooting and security; these logs are deleted regularly.',
      ],
    },
    {
      title: '4. Web analytics (self-hosted Umami)',
      body: [
        'The website uses the open-source tool Umami on our own server for usage statistics. No cookies, no stored IP addresses, only a regularly changing irreversible hash. Legal basis: Art. 6(1)(f) GDPR. The desktop app has no analytics.',
      ],
    },
    {
      title: '5. Share links (24 hours)',
      body: [
        'Projects are encrypted on your device (AES-GCM) before upload; the server stores only encrypted data and deletes it after at most 24 hours. The key stays after the "#" in the link and never reaches the server. Legal basis: Art. 6(1)(b) GDPR.',
      ],
    },
    {
      title: '6. Bug and translation reports',
      body: [
        'When you send a report we store your description, app version, platform, language, window size, browser identifier and – only if provided – your e-mail address. Your IP address is not stored. Diagrams are only included for "Report a wrong translation". Reports are deleted after at most 12 months. Legal basis: Art. 6(1)(a) and (f) GDPR.',
      ],
    },
    {
      title: '7. Downloads and updates (GitHub)',
      body: [
        'Installers are hosted on GitHub (GitHub, Inc., USA). Downloads and the desktop update check (can be turned off) connect your device directly to GitHub, which receives your IP address. GitHub is certified under the EU-US Data Privacy Framework.',
      ],
    },
    {
      title: '8. Python in the browser (jsDelivr, only with consent)',
      body: [
        'Before you run a Python program on the website we ask for your consent. Only then does your browser load the Pyodide interpreter (about 10 MB) from the jsDelivr CDN (operated by Prospect One, Poland, via the Cloudflare and Fastly networks, including in the USA). Your IP address and technical browser data are sent to jsDelivr. Your program, input and diagrams are not transmitted; Python runs entirely on your device. Consent is stored only in your browser and can be withdrawn in the settings at any time. The desktop app ships Python, so nothing is transmitted there. Legal basis: Art. 6(1)(a) GDPR. Pyodide is an independent third-party open-source project; we are not responsible for the content, availability or data processing of the files loaded from jsDelivr.',
      ],
    },
    {
      title: '8a. Downloading Java and .NET (desktop app, only with consent)',
      body: [
        'If you want to run a Java program in the desktop app and no Java (JDK 11 or newer) is found on your device, we offer to download Java. Only after your explicit consent does the app fetch the checksum and the Java package (Eclipse Temurin 21, about 200 MB) through the Adoptium API (adoptium.net, Eclipse Foundation) and GitHub. Your IP address and technical connection data are sent to these services. Your programs, input and diagrams are not transmitted. The app verifies the file with a SHA-256 checksum before unpacking it and stores Java only in the app’s own data folder. You can remove it again in the settings at any time. The exam edition has no such download. Legal basis: Art. 6(1)(a) GDPR. Temurin is an independent open-source project (GPLv2 with Classpath exception); we are not responsible for the content or availability of the files.',
        'The same applies to C#: if no .NET SDK (version 6 or newer) is found in the desktop app, we offer to download it (about 230 MB, roughly twice that unpacked). Only after your explicit consent does the app fetch the checksum and the package from Microsoft (dotnet.microsoft.com and builds.dotnet.microsoft.com); your IP address and technical connection data are sent to Microsoft, your programs, input and diagrams are not. The app verifies the file with the published SHA-512 checksum and stores the SDK only in its own data folder; you can remove it in the settings. The exam edition has no such download. Legal basis: Art. 6(1)(a) GDPR. .NET is a product of Microsoft and the .NET Foundation; we are not responsible for the content or availability of the files.',
      ],
    },
    {
      title: '9. Best-Tools Cloud (optional)',
      body: [
        'The cloud is a free add-on. With an account we process your username and display name, optionally an e-mail address, your password only as an Argon2 hash, your files and folders with up to 15 older versions each, share links you create and reports about them, the time you accepted this policy at registration, and login sessions (random token with a device label, valid 30 days, stored in your browser\'s localStorage). Your IP address is kept in memory for about one hour (at most 65 minutes) to limit login attempts and is not stored in the database.',
        'Purpose: providing the cloud. Legal basis: Art. 6(1)(b) GDPR; rate limiting Art. 6(1)(f). No sharing with third parties, no ads, no analysis of your content; no processors besides Cloudflare.',
        'Data is kept until you delete files or your account. Deleting the account removes everything immediately; daily backups contain it for at most 14 more days. Account deletion and a ZIP export of all your data are available in the cloud portal under “My cloud → Account & data” (linked as “Account” in the cloud window). The cloud is meant for people aged 16 or older; younger users need their parents\' consent. School, class and teacher features are currently switched off.',
      ],
    },
    {
      title: '10. Important: the cloud is not guaranteed storage',
      body: [
        'The cloud is run privately and free of charge. We back it up daily but cannot guarantee availability or that data is never lost. Always keep a copy of important projects on your device. There is no claim to availability or recovery.',
        'There is currently no password reset. If you forget your password we cannot restore your account, because we cannot verify that it is yours. Store your password safely, e.g. in a password manager.',
      ],
    },
    {
      title: '11. Your rights',
      body: [
        <>You have the right of access, rectification, erasure, restriction, data portability and objection (Art. 15–21 GDPR) and may withdraw consent at any time. Contact {mail}. You may also lodge a complaint with a supervisory authority, e.g. the State Commissioner for Data Protection Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart. There is no automated decision-making or profiling.</>,
      ],
    },
  ];
}

export const PrivacyPolicy: React.FC<{ lang: 'de' | 'en'; headingClassName?: string }> = ({ lang, headingClassName }) => {
  const sections = lang === 'de' ? sectionsDe() : sectionsEn();
  return (
    <div className="space-y-4" data-testid="privacy-policy">
      {sections.map((s) => (
        <section key={s.title} className="space-y-1.5">
          <h4 className={headingClassName ?? 'font-semibold text-sm text-slate-800 dark:text-slate-100'}>{s.title}</h4>
          {s.body.map((b, i) => (typeof b === 'string' ? <p key={i}>{b}</p> : <div key={i}>{b}</div>))}
        </section>
      ))}
      <p className="opacity-70">{lang === 'de' ? `Stand: ${PRIVACY_UPDATED}` : 'Last updated: December 2026'}</p>
    </div>
  );
};
