# Röst Local for Homey Pro

An independent community integration for the Hegel Röst integrated amplifier.
Not affiliated with Hegel or Athom. Local TCP control on port 50001.
Version 0.3.1 is the first stable GitHub release. The app has not been certified by Athom.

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

Stop competing Hegel controllers before pairing. Add Hegel Röst Local in Homey,
then choose your amplifier from the Bonjour/SSDP results. Homey must be on
the same multicast network. Search again after startup or use manual IPv4
entry if discovery is blocked. Paired units appear disabled.
The probe reads power status without changing any controls. It checks
the protocol, not the exact model. Reserve the address in DHCP.
Existing installations with app ID no.schjetne.rost can be updated in place.
Do not uninstall or use --clean if you want to retain your devices.

## Controls

Power, mute, volume, input and Flow support. Try Input and volume, Active input or Volume level
in the tile status indicator menu. Input and volume also shows mute and power off.
Volume level retains the last reading in standby. The Homey client controls tile options.
Existing devices keep their class. If the selector is missing, try Advanced settings >
Device class for tile > Amplifier, or Other. Check class-dependent Flows before
switching because Homey may break them. New pairings use Amplifier. The default polling interval is 10 seconds.
The volume buttons request one percentage point from the current reading.
The amplifier can round values. Homey limits requested increases to 60% by
default (configurable 1–99%). This is not a hardware limiter. Previously
configured 30% limits from 0.1.0 move to 60% once. Check settings after upgrade.
Test inputs at low volume. Only use the app on a trusted private network.
The driver communicates directly with the configured IP and has no analytics.
Remove addresses and login codes from bug reports.

[Hegel Röst IP control protocol](https://support.hegel.com/component/jdownloads/send/3-files/16-roest-ip-control-codes)

## Install a release

Download the named Rost-Lokal ZIP from Releases and extract it completely.
On Windows run Installer.cmd with Node.js 24 and npm installed. Confirm the
selected Homey before installing. Alternatively, use the commands above from
the extracted Rost directory. SHA256SUMS.txt contains the ZIP checksum.

## CI and releases

Pushes and pull requests run the TCP simulator tests, package the app and
validate and build the extracted ZIP with Homey CLI 4.10.0. Download the
rost-local artifact from a successful Actions run for 14 days. Run workflow
(manual) checks the selected ref without publishing.

To release, commit matching numeric X.Y.Z versions in app.json and package.json.
After the checks pass on main, tag that commit and push the tag. For example:

```sh
git tag v0.3.2-rc1
git push origin v0.3.2-rc1
```

Use a fresh tag for every release. The optional -alpha1, -beta1 and -rc1
suffixes (also with a dot before the number) produce GitHub prereleases.
A plain vX.Y.Z creates a regular release. A mismatched tag fails packaging.
Only the tag release job gets write access. It uses the built-in GitHub token.
No Homey credentials are needed. Releases do not install on your hub or
submit to the Homey App Store.
