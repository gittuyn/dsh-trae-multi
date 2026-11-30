param([Parameter(Mandatory=$true)][string]$Profile)
$needle = $Profile.TrimEnd('\')
Get-CimInstance Win32_Process -Filter "Name='Trae CN.exe'" | ForEach-Object {
  $cl = $_.CommandLine
  if ($cl -and $cl -like "*$needle*") { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; Write-Output "killed $($_.ProcessId)" }
}
