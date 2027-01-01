# Homey App Store submission for Hegel Röst Local

## Reviewer notes

This community integration is specific to the Hegel Röst. It is independently implemented from Hegel’s published IP control protocol. It does not include source code from another Homey app.

The existing [Hegel app](https://homey.app/en-us/app/nl.robinnoort.hegel/) lists Röst support. On the Röst used for testing, power, mute and input eventually worked with push disabled, but both volume fields remained empty. A direct volume query returned 20%, and a single decrease returned 19%. The same amplifier then worked with this implementation. These observations concern one tested unit.

We could not find a public repository to submit a patch to, and the existing listing states that direct support is unavailable. A separate integration gives Röst owners a tested option with short, serialized TCP sessions and no persistent push connection. Discovery uses Bonjour and SSDP with manual IPv4 entry as a fallback. The app also provides a combined input and volume reading. No Hegel account is needed.

## Verification on hardware

1. Connect a Röst to the same LAN as Homey Pro. Stop competing Hegel control apps.
2. Add Hegel Röst. Select the device from the list or enter its private IPv4 address. Pairing reads power without changing it.
3. With the amplifier on at low volume, compare the input and volume readings. Test mute and lower the volume one step. Change the input with the remote and wait one polling interval.
4. Select Input and volume in the status indicator menu. The default class for newly paired units is Amplifier.
5. Test the Select input and Refresh status Flow actions. The default volume increase limit applies only to this app.

## Maintainer checklist

Check that the source and issue links are accessible. Review the current [store guidelines](https://apps.developer.homey.app/app-store/guidelines), especially the section on duplicate integrations. Update the reviewer notes if a collaboration channel becomes available.

Use the tagged project root containing app.json, README.txt, README.no.txt and .homeychangelog.json. On Windows run the following commands individually in PowerShell.

```powershell
npx.cmd --yes homey@4.10.0 whoami
npx.cmd --yes homey@4.10.0 app validate --level publish
npx.cmd --yes homey@4.10.0 app publish
```

Verify the developer account before upload. Keep version 0.3.1 for the first submission if unused. Review the uploaded draft under [My Apps](https://tools.developer.homey.app/). Include the reviewer notes when requesting certification. Keep automatic publication disabled if a separate test phase is intended.
