# Röst Lokal for Homey Pro

Uavhengig app for Hegel Röst. Styr volum, inngang, demping og av/på over lokalnettet.
Legg til enheten med forsterkerens lokale IPv4-adresse. Appen tester forbindelsen på
TCP-port 50001. Stopp andre styringsapper for Hegel hvis forbindelsen avvises.
Velg Aktiv inngang som statusindikator i enhetsinnstillingene.

Standardgrensen for volumøkninger fra Homey er 60 %. Den kan justeres fra 1 til 99 %.
Grensen gjelder bare kommandoer fra appen. Test inngangene med lavt volum.
Se README.md for installasjonskommandoer. Dette er en testversjon.

## Installasjon fra GitHub Releases

Last ned Rost-Lokal-filen med versjonsnummer og pakk ut hele ZIP-filen.
Installer Node.js 24 med npm fra https://nodejs.org/ på Windows.
Dobbeltklikk på Installer.cmd, logg inn ved behov og velg riktig Homey.
Kontroller navnet før du bekrefter med Y. Ved oppdatering beholder du
eksisterende enhet. For manuell installasjon åpner du terminalen i
undermappen Rost og følger README.md.

## Automatiske tester og utgivelser

GitHub Actions tester og bygger pakken ved push og pull requests.
Pakken kan lastes ned fra Actions i 14 dager. En tagg som v0.3.0-rc1
gir en forhåndsutgave under Releases. Bruk v0.3.0 for ordinær utgivelse.
Tallene må samsvare med app.json og package.json. Se README.md for kommandoer.
