# Supplier lookup adapters

The authenticated `GET /api/v1/products/supplier-offers` endpoint provides
read-only lookups for catalogue staff with the existing product catalogue
management permission. It does not create products, publish catalogue rows,
change MITRA prices or stock, or persist distributor responses. Results are
labelled with provider and retrieval timestamps; supplier availability is
separate from MITRA inventory.

Provider access is optional and server-only:

| Provider | Required environment | Official access |
| --- | --- | --- |
| Mouser | `MOUSER_SEARCH_API_KEY` | Request a Search API key from [Mouser API access](https://www.mouser.com/en/api-search/). |
| DigiKey | `DIGIKEY_CLIENT_ID`, `DIGIKEY_CLIENT_SECRET` | Create an OAuth application in the [DigiKey developer portal](https://developer.digikey.com/). Optional locale: `DIGIKEY_SITE`, `DIGIKEY_LANGUAGE`, `DIGIKEY_CURRENCY`. |
| LCSC | `LCSC_API_KEY`, `LCSC_API_SECRET`, `LCSC_API_BASE_URL` | LCSC partner API access must be approved; use its [official API application and documentation](https://www.lcsc.com/agent/). |

Unset credentials return `not_configured`. Provider timeouts, rejected
credentials, rate limits that exceed retry policy, and upstream failures return
`unavailable` without exposing secret values or provider response bodies. The
adapter uses a 60-second process cache, spaces calls to each provider, applies
bounded retry/backoff to transient failures, and times out requests after 12
seconds. Credentials and responses remain in API process memory only.

Supplier pricing and availability are point-in-time source data. Review the
provider's terms before using or retaining the results. Do not copy supplier
images or datasheets into the catalogue through this adapter. A lookup is not
manufacturer verification, technical verification, a publication approval, a
MITRA quote, or inventory evidence.

The endpoint and provider parsing have mocked unit coverage. Live integration
remains unverified until provider access is approved and credentials are set in
the private API environment.
