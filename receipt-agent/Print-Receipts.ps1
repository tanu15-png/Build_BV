#requires -Version 5.1
[CmdletBinding()]
param(
    [switch]$Preview,
    [switch]$TestPrint,
    [Guid]$PreviewOrder,
    [string]$Printer = 'TP',
    [string]$ApiOrigin = $env:RECEIPT_API_ORIGIN
)
$ErrorActionPreference = 'Stop'

function Format-Slip($receipt) {
    'ONLINE PICKUP'
    if ($receipt.executionMode -eq 'RAZORPAY_TEST') { 'TEST PAYMENT' }
    "Pickup code: $($receipt.orderCode)"
    '------------------------'
    foreach ($item in $receipt.items) {
        "$($item.quantity) x $($item.name)"
    }
    '------------------------'
    'Paid: INR {0:F2}' -f ($receipt.totalPaise / 100)
}

if ($Preview -or $TestPrint) {
    $sample = @{ executionMode = 'RAZORPAY_TEST'; orderCode = 'T01'; totalPaise = 10000
        items = @(@{ quantity = 2; name = 'Sandwich' }) }
    if ($Preview) { Format-Slip $sample } else { Format-Slip $sample | Out-Printer -Name $Printer }
    return
}

$origin = [uri]$ApiOrigin
if (!$origin.IsAbsoluteUri -or !($origin.Scheme -eq 'https' -or ($origin.Scheme -eq 'http' -and $origin.IsLoopback)) -or $origin.AbsolutePath -ne '/' -or $origin.Query -or $origin.Fragment -or $origin.UserInfo) {
    throw 'Set RECEIPT_API_ORIGIN to the HTTPS address of the website backend.'
}
if (!$env:RECEIPT_AGENT_TOKEN) { throw 'Set RECEIPT_AGENT_TOKEN for this Windows user.' }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$headers = @{ Authorization = 'Bearer ' + $env:RECEIPT_AGENT_TOKEN }
$base = $origin.GetLeftPart([UriPartial]::Authority) + '/api/receipt-agent'
if ($PSBoundParameters.ContainsKey('PreviewOrder')) {
    $result = Invoke-RestMethod -Method Get -Uri "$base/preview/$PreviewOrder" -Headers $headers -TimeoutSec 15 -MaximumRedirection 0
    Format-Slip $result.receipt
    return
}
Add-Type -AssemblyName System.Drawing
if ([Drawing.Printing.PrinterSettings]::InstalledPrinters -notcontains $Printer) { throw "Printer unavailable: $Printer" }
function Send-Request($path) {
    Invoke-RestMethod -Method Post -Uri ($base + $path) -Headers $headers -TimeoutSec 15 -MaximumRedirection 0
}
while ($true) {
    try { $receipt = (Send-Request '/next').receipt }
    catch { Write-Warning "Could not retrieve receipt: $($_.Exception.Message)"; Start-Sleep 10; continue }
    if (!$receipt) { Start-Sleep 2; continue }
    # A spooler failure can happen after submission. Leave the job claimed for staff review.
    try { Format-Slip $receipt | Out-Printer -Name $Printer }
    catch { throw "Check printer and review claimed order $($receipt.id) before retrying. $($_.Exception.Message)" }
    do {
        try { $null = Send-Request ("/" + $receipt.id + "/submitted"); break }
        catch { Write-Warning "Receipt sent to printer; retrying acknowledgement for $($receipt.id)"; Start-Sleep 10 }
    } while ($true)
}
