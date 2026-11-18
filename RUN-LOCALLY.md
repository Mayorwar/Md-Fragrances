# Run MD Store locally

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL 17 installed as the Windows service `postgresql-x64-17`

The local database connection is in `.env.local` and `.env`. Keep those files private; they contain the database and admin credentials.

## Start the database and site

In PowerShell, from the project folder:

```powershell
Get-Service postgresql-x64-17
```

If PostgreSQL is stopped, start it from an elevated PowerShell window:

```powershell
Start-Service postgresql-x64-17
```

Install project dependencies if needed, synchronize the Prisma schema, and seed the local catalog and CMS defaults:

```powershell
npm install
npm run db:push
npm run db:seed
```

Build and start the production server on all local network interfaces:

```powershell
npm run build
npm start -- -H 0.0.0.0
```

Open [http://localhost:3000](http://localhost:3000) on this computer. To stop the site, press **Ctrl+C** in the terminal running `npm start`.

## Open it on a phone

Connect the phone and computer to the same Wi-Fi, then open:

```text
http://10.56.14.149:3000
```

The local IP can change; run `ipconfig` and use the IPv4 address under the connected Wi-Fi adapter if the URL stops working. The server must be started with `-H 0.0.0.0` for other devices to connect.

If Windows Firewall blocks the connection, allow Node.js on **Private networks** when prompted. Or run this in PowerShell as Administrator:

```powershell
New-NetFirewallRule -DisplayName "MD Store local test TCP 3000" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private
```

## Admin

Open [http://localhost:3000/admin/login](http://localhost:3000/admin/login). The login email and password are `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local` (also mirrored in `.env`).

## Reset the local database

This deletes local orders and edits, then recreates the schema and starter data:

```powershell
npx prisma db push --force-reset
npm run db:seed
```

Restart the site after changing environment variables. PostgreSQL can be stopped separately from an elevated PowerShell window with:

```powershell
Stop-Service postgresql-x64-17
```
