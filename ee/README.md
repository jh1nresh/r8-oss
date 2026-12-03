# r8 Enterprise & Cloud Pro (`ee/`)

This directory defines the clean Open-Core boundary for **r8**.

## Licensing

- **Core (`src/`, `public/`, `db/`)**: Licensed under **GNU AGPL-3.0** (`LICENSE`).
- **Enterprise (`ee/`)**: Commercial add-on modules for **r8 Cloud Pro ($19/mo)** and self-hosted Enterprise deployments.

## Enterprise / Pro Capabilities

| Feature | Community (AGPL-3.0) | Cloud Pro ($19/mo) | Enterprise |
| --- | :---: | :---: | :---: |
| Unlimited testimonials & forms | Yes | Yes | Yes |
| All 4 Wall of Love layouts | Yes | Yes | Yes |
| Social import (X, LinkedIn, PH) | Yes | Yes | Yes |
| Video & audio uploads | Yes | Yes | Yes |
| Remove `Collected with r8` badge | — | Yes | Yes |
| Custom domains (`love.acme.com`) | — | Yes | Yes |
| Auto-sync social mentions | — | Yes | Yes |
| Team seats & approval roles | 1 seat | Up to 3 seats | Unlimited |

To activate Pro or Enterprise features on a self-hosted instance, set `R8_LICENSE_KEY` in `.env`.
