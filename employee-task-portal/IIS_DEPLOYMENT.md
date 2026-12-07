# Deploying the portal on IIS

This setup has IIS serve the built React frontend and reverse-proxy `/api` requests to the Node.js backend running on the same Windows server.

## Requirements

- Node.js installed on the server
- IIS with the Static Content feature
- IIS URL Rewrite and Application Request Routing (ARR)
- An existing PostgreSQL database reachable from the server

## Build and publish the frontend

From `frontend`, build the IIS version:

```powershell
npm run build:iis
```

Copy the contents of `frontend\dist` to the IIS site's physical directory, for example `C:\inetpub\EmployeeTaskPortal`. The build sets the API base URL to `/api` and includes `web.config` for API proxying and React Router routes.

In IIS Manager, create a website pointing to that directory. Bind it to the server's office IP (or **All Unassigned**) and the intended HTTP/HTTPS port.

## Run the backend

Configure `backend\.env` on the server with the production database credentials and other required backend settings. Do not put backend secrets in the frontend.

Run the backend as a Windows service using an approved service wrapper (for example, NSSM). Configure the service with:

- Application: the installed `node.exe`
- Arguments: `server.js`
- Startup directory: the `backend` directory
- Environment: `HOST=127.0.0.1` and `PORT=5000`

Start the service and verify locally:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/
```

The backend should return `Employee Task Portal API is running`. Setting `HOST` to loopback keeps the backend port private; IIS proxies browser API requests to it.

## Enable IIS reverse proxy

In IIS Manager, select the server, open **Application Request Routing Cache** > **Server Proxy Settings**, select **Enable Proxy**, and apply the change.

Alternatively, run this from an elevated command prompt:

```cmd
%windir%\system32\inetsrv\appcmd.exe set config -section:system.webServer/proxy /enabled:true /commit:apphost
```

The `web.config` in the frontend build sends `/api/...` to `127.0.0.1:5000` and routes other non-file paths to `index.html`.

## Network access

Allow inbound HTTP/HTTPS to IIS from the office network in Windows Firewall; do not expose backend port 5000. For example, on a Public network profile, an elevated PowerShell can add an HTTP rule limited to the local subnet:

```powershell
New-NetFirewallRule -DisplayName "Employee Task Portal IIS (office subnet)" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 80 -RemoteAddress LocalSubnet -Profile Public
```

Add a corresponding rule for port 443 if HTTPS is configured. Use HTTPS for sign-in and normal production use. Colleagues should browse to the IIS server's actual office IP or DNS name. If the intended address is `192.168.1.19`, ensure that address is assigned or reserved for this server before binding IIS to it.
