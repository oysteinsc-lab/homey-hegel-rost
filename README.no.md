# Röst Lokal for Homey Pro

Uavhengig app for Hegel Röst. Styr volum, inngang, demping og av/på over lokalnettet.
Ved parkobling søker appen automatisk via Bonjour og SSDP. Velg forsterkeren
fra listen. Homey og Röst må være på samme nett med multicast. Velg Søk på nytt
eller oppgi IP-adressen manuelt hvis du ikke får treff. Enheter som allerede
er lagt til vises uten å kunne velges på nytt. Appen tester forbindelsen på
TCP-port 50001. Stopp andre styringsapper for Hegel hvis forbindelsen avvises.
Se etter Inngang og volum, Aktiv inngang eller Volumnivå under Statusindikator.
Kombinert status viser også demping og Av. Volumnivå beholder siste verdi i hvile.
Homey avgjør hvilke felt som kan vises. Hvis valget mangler, prøv Avanserte
innstillinger → Enhetsklasse for kortet → Forsterker, eventuelt Annet.
Sjekk først Flows som er knyttet til klassen. Klassebytte kan bryte disse.
Oppdateringen beholder eksisterende klasse. Nye enheter bruker Forsterker.

Standardgrensen for volumøkninger fra Homey er 60 %. Den kan justeres fra 1 til 99 %.
Grensen gjelder bare kommandoer fra appen. Test inngangene med lavt volum.
Se README.md for installasjonskommandoer. Versjon 0.3.1 er første ordinære GitHub-utgivelse. Appen er ennå ikke sertifisert av Athom.

## Installasjon fra GitHub Releases

Last ned Rost-Lokal-filen med versjonsnummer og pakk ut hele ZIP-filen.
Installer Node.js 24 med npm fra https://nodejs.org/ på Windows.
Dobbeltklikk på Installer.cmd, logg inn ved behov og velg riktig Homey.
Kontroller navnet før du bekrefter med Y. Ved oppdatering beholder du
eksisterende enhet. For manuell installasjon åpner du terminalen i
undermappen Rost og følger README.md.

## Automatiske tester og utgivelser

GitHub Actions tester og bygger pakken ved push og pull requests.
Pakken kan lastes ned fra Actions i 14 dager. En tagg som v0.3.2-rc1
gir en forhåndsutgave under Releases. Bruk v0.3.2 for ordinær utgivelse.
Tallene må samsvare med app.json og package.json. Se README.md for kommandoer.
