# tools

Two helpers for the one-profile-per-account setup described in
[`../dsh-trae-multi/README.md`](../dsh-trae-multi/README.md). Run them from
PowerShell.

## Start a Trae client on its own profile

```powershell
.\launch-profile.ps1 -Profile "D:\Trae profiles\work"
```

The script defaults to the per-user install path
(`%LOCALAPPDATA%\Programs\Trae CN\Trae CN.exe`). Point it elsewhere with `-Exe`:

```powershell
.\launch-profile.ps1 -Profile "D:\Trae profiles\work" -Exe "D:\Apps\Trae CN\Trae CN.exe"
```

The first time a **new** directory is used, sign in inside that window. Signing in
once per directory is what puts each account on its own device id, and that is what
keeps the accounts from cancelling each other.

You do not have to register the directory by hand afterwards: the plugin scans
`$DSH_HOME/trae-multi/profiles` and copies each login into its own tree. Add the
directory on the settings page (or via `scanRoots`) if it lives outside that folder.

## Stop only that profile's processes

```powershell
.\kill-profile.ps1 -Profile "D:\Trae profiles\work"
```

It matches on the command line, so other Trae windows are left alone.

## Giving a brand-new directory its own device id

A fresh directory can be pre-seeded before the very first launch, so the login is
minted on a device id of your choosing instead of this machine's:

```powershell
$dir = "D:\Trae profiles\third"
New-Item -ItemType Directory -Force "$dir\User\globalStorage" | Out-Null
'{"device_id":"<a number no other profile uses>","has_device_id_updated_to_aha":"false"}' |
  Set-Content -Encoding ascii "$dir\User\globalStorage\storage.json"
```

Use a fresh 16-digit number — do not copy a device id another profile already
uses, or the two logins will share one slot again.

Only works while `has_device_id_updated_to_aha` is not yet `"true"` in that
directory — the client flips it and deletes `device_id` on the first launch — and
`state.vscdb` in that directory must not already carry the same flag as `true`.
