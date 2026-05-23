# Fina — Mis Finanzas

PWA de finanzas personales. Offline-first, datos en tu dispositivo.

## Publicar en GitHub Pages (URL fija para iPhone)

1. Crea un repo en GitHub llamado `fina` (público).
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. En tu Mac:

```bash
cd ~/Projects/fina
git add .
git commit -m "Fina PWA con onboarding guiado"
git remote add origin https://github.com/TU_USUARIO/fina.git
git push -u origin main
```

4. Espera 1–2 min a que termine el workflow **Deploy Fina to GitHub Pages**.
5. Tu app quedará en: `https://TU_USUARIO.github.io/fina/`

## Instalar en iPhone

1. Abre la URL en **Safari**.
2. **Compartir → Añadir a pantalla de inicio**.

## Desarrollo local

```bash
npm start
# http://localhost:3000
```

## Regenerar íconos

```bash
npm run icons
```
