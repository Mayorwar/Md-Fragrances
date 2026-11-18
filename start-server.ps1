$env:PATH = "C:\Users\HP\nodejs;$env:PATH"
Set-Location "C:\Users\HP\Desktop\md perfumes"
& "C:\Users\HP\nodejs\node.exe" "./node_modules/next/dist/bin/next" dev -H 0.0.0.0 -p 3000 *>&1 > "C:\Users\HP\Desktop\md perfumes\server.log"
