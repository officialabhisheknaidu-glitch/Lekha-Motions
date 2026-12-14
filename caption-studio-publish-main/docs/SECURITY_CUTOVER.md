# Security checks before hosting cutover

Run these checks in staging before connecting production to the new repository.

## Existing hosting project

- **Restore the current Railway release first.** The frontend publishes `57b7b92491805998cd31daf36ebff1b463f76cd0`. Use the corresponding retained deployment records for the existing API, workers, and cron to identify the matching release before redeploying. Preserve the existing Redis service and its volume. Verify readiness, the API version, and an authenticated editor journey before switching any production source. Check that Railway no longer reports an over-limit workspace and confirm whether it can restore the image or needs to rebuild it.
- **Review the source change.** The candidate Railway configuration points to `officialabhisheknaidu-glitch/Lekha-Motions` on `main`. Before applying, verify the Railway GitHub App can access that repository and verify the exact target commit. The reviewed plan should change only the intended service sources and approved configuration. Leave the existing app, project, environment, domains, and volumes in place.
- **Keep Netlify's publishing mode.** Both existing sites report Netlify-managed Git metadata rather than a direct link to the old GitHub repository. Confirm this in the dashboard before changing a Git connection. Keep the existing projects, domains, and release procedure. Verify billing access before scheduling any publication.

## Security checks

- **Proxy trust.** Verify the immediate API ingress and the client-IP header it overwrites. Set `TRUSTED_PROXY_CIDRS` only for verified ingress networks. Use `TRUSTED_PROXY_CLIENT_IP_HEADER=x-real-ip` when the trusted ingress overwrites that header, or `x-forwarded-for` for a verified proxy chain. Keep Uvicorn's `FORWARDED_ALLOW_IPS` empty on deployments that use the application allowlist. If the host cannot distinguish public proxy connections from other callers, keep forwarded headers disabled and verify that shared ingress quotas can handle staging traffic.
- **Media logs.** Confirm that a staging upload and download leave no query-string tokens in application, proxy, or log-drain output. The application redacts its Uvicorn access logs. The hosting proxy's log configuration requires a separate check.
- **Renderer.** Verify the actual staging worker can launch sandboxed Chromium. Complete one upload, transcription, render, and download against the candidate image. Keep the container running as the non-root user and scan the image digest for vulnerabilities. A build smoke with a fixed fixture does not verify that the hosting platform allows the browser sandbox at runtime.
- **Firebase.** The deployed Firestore and Storage rules matched the reviewed versions on December 14, 2026, and App Check was enforced for both services. Firebase Authentication had App Check enforcement off. Test sign-in and attestation on the editor and Auth helper origins before enabling Authentication enforcement. Test website referrers and the required Firebase API allowlist on a staging browser key before adjusting the active key. Keep server credentials out of browser configuration and Git.
- **GitHub.** Dependabot alerts and security updates, CodeQL default setup, and commit SHA pinning for Actions are configured in the new repository. GitHub rules block force pushes and deletion on `main`. Review the first CodeQL run and establish the appropriate required CI checks before making them a merge requirement.

Keep the current deployment source and rollback release available until the staging checks pass.
