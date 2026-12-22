# Canteen receipt pilot

Run the offline preview from this directory in Windows PowerShell:

    .\Print-Receipts.ps1 -Preview

At the shop, first check the TP queue with Notepad while billing is open. Then run
` .\Print-Receipts.ps1 -TestPrint -Printer TP ` and verify the slip fits the 80 mm roll.
This sends one clearly marked sample to the printer. Neither sample mode contacts the backend.

The automated flow needs internet access from the printer host to Railway. The
USB printer itself works offline. Orders confirmed while the agent is offline
remain pending on the backend and can print when the agent reconnects.

For the integrated pilot:

1. Apply the included migration through the project's normal migration process and rebuild the backend. Configure both the API and payment worker with the same RECEIPT_CANTEEN_ID (outlet UUID) and RECEIPT_AGENT_TOKEN (a private, randomly generated secret of at least 32 characters). Restart both. Only subsequently confirmed payments for this outlet are queued.
2. On the approved printer host, confirm Windows PowerShell 5.1, the TP print queue, and working HTTPS/TLS 1.2 access to the backend. Have the technician review the Windows 7 host before connecting it. Set RECEIPT_API_ORIGIN and RECEIPT_AGENT_TOKEN privately for the Windows account running the agent. Keep the token out of browser code, shortcuts, and screenshots.
3. Run Print-Receipts.ps1 as that account. For automatic startup use Task Scheduler at user logon with Windows PowerShell, the script's absolute path as the -File argument, and the “Do not start a new instance” setting. Keep the terminal online during service.
4. Make one Razorpay test payment. Verify one TEST PAYMENT slip with the correct code, items and total, and print a regular counter bill afterwards. This project currently uses Razorpay test checkout.

For a supervised first run, copy the script to a local folder such as
`C:\SpoonAtePrint` and run the following in Windows PowerShell. Replace the
origin with the approved Railway endpoint that proxies `/api/receipt-agent`.
Enter the shared token at the hidden prompt.

```powershell
Set-Location C:\SpoonAtePrint
$env:RECEIPT_API_ORIGIN = 'https://student-production-4edff2d7.up.railway.app'
$credential = Get-Credential -UserName 'receipt-agent' -Message 'Enter the receipt agent token as the password'
$env:RECEIPT_AGENT_TOKEN = $credential.GetNetworkCredential().Password
.\Print-Receipts.ps1 -Printer TP
```

Keep this PowerShell window open during the test. For automatic startup, the
technician must configure the origin and token for the scheduled task's Windows
account. Values entered for this supervised run apply only to this session.

The backend reserves one order before returning it. A disconnected printer can leave work in the Windows spooler. “submitted” means accepted by the print command. Check the paper and the Windows queue to confirm physical output.
If the agent stops or a claim response is lost, a technician can list unresolved jobs with
`SELECT id, order_code FROM orders WHERE receipt_state = 'claimed' ORDER BY payment_paid_at`.
Stop the agent and check the spooler and physical slips before recovery. For a verified missing slip reset only its row with
`UPDATE orders SET receipt_state = 'pending' WHERE id = '<order UUID>' AND receipt_state = 'claimed'`.
For a verified printed slip set it to 'submitted' instead. Restart the agent. This manual recovery avoids automatically printing a second copy after an ambiguous failure.
