# Arch Summit 2027

Static event website for **Arch Summit 2027** ("Architects, Roll Out!"), January 20–21, 2027 at Centene University (Clayton, St. Louis) and virtually on MS Teams.

## Local Preview

```bash
python3 -m http.server 8000 --directory public
```

Then open <http://localhost:8000>.

## Hosting

- **GitLab Pages**: Configured via `.gitlab-ci.yml` to publish `public/` on the default branch. For an internal-only site, set **Settings > General > Visibility > Pages** to **Only project members**.
- **Vercel / Netlify / Cloudflare Pages**: Point the output/publish directory to `public` (no build step required).
