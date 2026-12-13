# Security checks before hosting cutover

Run these checks in staging before connecting production to the new repository.

- **Proxy trust.** Verify the immediate API ingress and the client-IP header it overwrites. Set `TRUSTED_PROXY_CIDRS` only for verified ingress networks. Use `TRUSTED_PROXY_CLIENT_IP_HEADER=x-real-ip` when the trusted ingress overwrites that header, or `x-forwarded-for` for a verified proxy chain. Keep Uvicorn's `FORWARDED_ALLOW_IPS` empty on deployments that use the application allowlist. If the host cannot distinguish public proxy connections from other callers, keep forwarded headers disabled and verify that shared ingress quotas can handle staging traffic.
- **Media logs.** Confirm that a staging upload and download leave no query-string tokens in application, proxy, or log-drain output. The application redacts its Uvicorn access logs. The hosting proxy's log configuration requires a separate check.
- **Renderer.** Verify the actual staging worker can launch sandboxed Chromium. Complete one upload, transcription, render, and download against the candidate image. Keep the container running as the non-root user and scan the image digest for vulnerabilities. A build smoke with a fixed fixture does not verify that the hosting platform allows the browser sandbox at runtime.
- **Firebase.** Test website referrers and the required Firebase API allowlist on a staging browser key before adjusting the active key. Verify sign-in and App Check on the editor and Auth helper origins. Confirm that deployed Firestore and Storage rules match the reviewed versions. Keep server credentials out of browser configuration and Git.
- **GitHub.** Review CodeQL and CI results. Enable Dependabot alerts and security updates and protect the default branch with the required checks and review rules. Enforce commit SHA pinning for Actions. These repository settings require an explicit administrative change.

Keep the current deployment source and rollback release available until the staging checks pass.
