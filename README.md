# Röst Local for Homey Pro

An independent community integration for the Hegel Röst integrated amplifier.
Not affiliated with Hegel or Athom. Local TCP control on port 50001.
The first community build is a candidate for testing. It has not been certified by Athom.

## Install from source

Use Node.js 24 and npm on a computer on the same network as Homey Pro (Homey 12.4+).
From the directory containing app.json run these commands separately.
On Windows PowerShell, use npx.cmd in place of npx.

```sh
node --test test/rost.js
npx --yes homey@4.10.0 app validate --level publish
npx --yes homey@4.10.0 login
npx --yes homey@4.10.0 select
npx --yes homey@4.10.0 app install
```

Stop competing Hegel controllers before pairing. Add Röst Local in Homey,
enter the amplifier's private IPv4 address and select the detected device.
The probe reads power status without changing any controls. It checks
the protocol, not the exact model. Reserve the address in DHCP.
Existing installations with app ID no.schjetne.rost can be updated in place.
Do not uninstall or use --clean if you want to retain your devices.

## Controls

Power, mute, volume, input and Flow support. Choose Active input as the
status indicator in device settings. The default polling interval is 10 seconds.
The volume buttons request one percentage point from the current reading.
The amplifier can round values. Homey limits requested increases to 60% by
default (configurable 1–99%). This is not a hardware limiter. Previously
configured 30% limits from 0.1.0 move to 60% once. Check settings after upgrade.
Test inputs at low volume. Only use the app on a trusted private network.
The driver communicates directly with the configured IP and has no analytics.
Remove addresses and login codes from bug reports.

[Hegel Röst IP control protocol](https://support.hegel.com/component/jdownloads/send/3-files/16-roest-ip-control-codes)
