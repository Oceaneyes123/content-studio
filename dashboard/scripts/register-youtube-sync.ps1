param(
    [datetime]$FirstRun = (Get-Date).AddMinutes(1),
    [switch]$Run,
    [string]$NodePath,
    [string]$DatabasePath
)

$ErrorActionPreference = 'Stop'
$dashboard = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $dashboard
try {
    if ($Run) {
        if (-not $NodePath -or -not $DatabasePath) { throw 'The scheduled action requires Node and database paths.' }
        $env:CONTENT_STUDIO_DB = $DatabasePath
        & $NodePath --import tsx scripts/sync-youtube.ts --scheduled
        exit $LASTEXITCODE
    }

    $taskName = 'Content Studio YouTube Sync'
    $node = (Get-Command node.exe -CommandType Application -TotalCount 1).Source
    $database = & $node --import tsx scripts/sync-youtube.ts --database-path
    if ($LASTEXITCODE -ne 0 -or -not [io.path]::IsPathRooted($database) -or -not (Test-Path -LiteralPath $database -PathType Leaf)) {
        throw 'The dashboard database path could not be verified. Run the dashboard migrations first.'
    }

    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    $principal = New-ScheduledTaskPrincipal -UserId $sid -LogonType Interactive -RunLevel Limited
    $clock = New-ScheduledTaskTrigger -Once -At $FirstRun -RepetitionInterval (New-TimeSpan -Hours 6)
    $logon = New-ScheduledTaskTrigger -AtLogOn -User $sid
    $powershell = Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/powershell.exe'
    $arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "{0}" -Run -NodePath "{1}" -DatabasePath "{2}"' -f $PSCommandPath, $node, $database
    $action = New-ScheduledTaskAction -Execute $powershell -Argument $arguments -WorkingDirectory $dashboard
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2)
    $description = 'Refreshes YouTube Analytics for the local Content Studio database when this Windows user is signed in.'
    $task = New-ScheduledTask -Action $action -Trigger @($clock, $logon) -Principal $principal -Settings $settings -Description $description
    Register-ScheduledTask -TaskName $taskName -InputObject $task -Force | Out-Null
    Get-ScheduledTaskInfo -TaskName $taskName | Select-Object TaskName, NextRunTime
} finally {
    Pop-Location
}
