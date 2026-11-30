# Security policy

## Reporting a vulnerability

Please use GitHub's private reporting: open the **Security** tab of this repository and choose **Report a vulnerability**. If that is unavailable, open an issue that says you have a security report, without exploit details, and I will follow up.

## What counts

Anything that makes secretscan report "no problems" when there are some (a fail-open), prints a secret or untrusted text unsafely, or executes code from the files it scans.

secretscan never uploads what it scans anywhere. Findings are masked so full secrets are not printed.
