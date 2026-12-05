# CertVerify frontend API guide

This guide follows the backend's documented frontend flows. Required fields, error bodies, and response schemas that the README does not specify are called out below. Confirm those details against the target environment's Swagger UI before defining shared TypeScript contracts. [Backend API reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#-api-endpoints-reference)

## 1. Connect to the API

- **Local origin** is `http://localhost:8000`. Swagger UI is at `/docs` and ReDoc is at `/redoc` on that origin. Confirm the deployed origin and the allowed frontend origins for CORS. [Backend setup and documentation](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#-access-documentation)
- **Health checks** are public. `GET /` returns service metadata and a docs link. `GET /health` checks service health and database connectivity. [Health and status](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#1-health--status-)
- **Authenticated requests** use `Authorization: Bearer <access_token>`, where `access_token` is the Firebase ID token returned by login. Paths are shown in full and preserve the capitalization of `/AI_pipeline`. [Authentication](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#2-authentication-auth)

## 2. Sign in and keep the session active

| Method and path | Auth | What it does and what the frontend uses |
| --- | --- | --- |
| `POST /auth/register` | Public | Creates a Firebase account. The JSON example includes `email`, `password`, and `full_name`. The walkthrough calls login after registration. The registration response shape is unspecified. |
| `POST /auth/login` | Public | Signs in with email and password. The response example contains `access_token`, `refresh_token`, `expires_in` (3600 seconds in the example), `token_type`, `uid`, `email`, and `display_name`. |
| `POST /auth/refresh` | Public | Exchanges a refresh token for a new ID token. Confirm the JSON field names and whether the response rotates the refresh token. |
| `POST /auth/forgot-password` | Public | Sends a password reset email. Confirm the JSON body and success response. |
| `GET /auth/me` | Bearer | Returns the current user's profile and claims. The README does not list the response fields. |

[Backend authentication reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#2-authentication-auth)

## 3. Pay with Squad and track payment

The backend walkthrough completes Squad checkout **before** uploading a certificate with a payment reference. The frontend project notes place payment after the result. Resolve this ordering before wiring the screens. For the documented paid flow, keep the `transaction_ref` returned when starting checkout across the redirect and use it to check payment and submit the certificate. The credit endpoint exists, but the docs do not spell out when a scan may proceed with credits and no payment reference. [Documented verification walkthrough](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#complete-verification-flow)

| Method and path | Auth | What it does and what the frontend uses |
| --- | --- | --- |
| `POST /payment/pay/initiate` | Optional Bearer per README | Starts a Squad checkout. The JSON example sends `amount_naira`, `email`, and `plan`. The response contains `checkout_url` and `transaction_ref`. For signed-in users, send the bearer token. |
| `GET /payment/pay/verify/{ref}` | Bearer | Checks the payment with Squad using its reference. Confirm the response fields and which statuses the UI should treat as final. |
| `GET /payment/history` | Bearer | Lists the user's payment transactions. Confirm the response envelope and pagination before wiring the history screen. |
| `GET /payment/paymentsuccess` | Public | Backend route Squad returns to after checkout. Confirm the destination and query parameters for the frontend. A redirect alone does not establish payment success. |
| `POST /payment/webhook` | Squad HMAC | Receives the payment confirmation from Squad. Squad calls this endpoint directly. |

The README lists two plans. `user_monthly` costs NGN 5,000 and provides 20 verifications per day for 30 days. `b2b_monthly` costs NGN 20,000, provides 1,000 per day for 30 days, and requires `api_key` in the request. Repeat payments extend an active subscription by 30 days. Confirm pricing against the deployed backend before displaying or submitting it. [Backend payments reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#3-payments-payment)

## 4. Upload a certificate and poll for the result

### Start verification

`POST /AI_pipeline/verify/analyse` requires Bearer auth and accepts a multipart form. Append the selected file as `file`, send `cert_type` as `WAEC` or `NECO`, and pass the payment reference as `transaction_ref` for the documented paid flow. When using `fetch` with `FormData`, let the browser set the multipart `Content-Type` and boundary. Confirm allowed MIME types, maximum file size, and whether `transaction_ref` can be omitted. [Backend verification reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify)

The documented **`202 Accepted`** response contains `task_id`, `status` (`pending` in the example), `transaction_ref`, and `message`. Use `task_id` to poll progress and `transaction_ref` to retrieve the saved report. A `202` means the scan has been queued. [Backend verification reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify)

### Check progress

`GET /AI_pipeline/verify/status/{task_id}` requires Bearer auth. The processing example shows `task_id`, `status`, `created_at`, and `updated_at`. The success example includes `completed_at` and `result`. The README lists `pending`, `started`, `success`, and `failure` as task statuses. It does not show the failed polling response body. [Backend task statuses](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#-database-schema) · [Polling examples](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify)

Use a TanStack Query keyed by `task_id`. Poll while the status is `pending` or `started` and stop at `success` or `failure`. Handle a failed scan separately from an HTTP request error so a transport failure does not display as a forensic verdict.

## 5. Show the result, history, and credits

| Method and path | Auth | What it does and what the frontend uses |
| --- | --- | --- |
| `GET /AI_pipeline/verify/report/{ref}` | Bearer | Loads the detailed report for a transaction reference. Use it to reopen a saved result. |
| `GET /AI_pipeline/verify/history` | Bearer | Lists the signed-in user's verification reports. Confirm the response envelope, item fields, and pagination. |
| `GET /AI_pipeline/verify/credits` | Bearer | Returns remaining verification credits. Confirm field names and when the balance is decremented. |

[Backend verification reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify)

The poll success and saved report examples both show `transaction_ref`, `final_verdict`, `final_trust_score`, `document_score`, `extracted_info`, `flagged_issues`, `triggered_flags`, and `tampering_signs`. The saved report example also includes `cert_type` and `created_at`. Display the backend verdict (`AUTHENTIC`, `SUSPICIOUS`, or `HIGH_RISK`) and the returned 0–100 score. [Backend verification reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify)

Two details need confirmation before sharing result types across screens. The poll example uses strings for `extracted_info.subjects`, while the saved report example uses objects with `subject`, `grade`, and `remark`. The poll example includes `knowledge_score`, but the README describes the assessment as planned and says current scoring uses document analysis alone. Confirm the deployed shape and field nullability. [Result examples](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#4-ai-certificate-verification-ai_pipelineverify) · [Backend scoring notes](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#verification-scoring)

## 6. B2B endpoints for the business flow

All paths in this section begin with `/third_party/api/v1`.

| Method and path suffix | Auth | What it does |
| --- | --- | --- |
| `POST /keys/generate` | Bearer | Creates a named key. The request example sends `name`. The response includes `id`, `api_key`, `masked_key`, `name`, `credits`, `is_active`, `created_at`, and `message`. The full secret is displayed once. |
| `GET /keys` | Bearer | Lists keys as `{ count, api_keys }`, with masked keys, credits, status, and metadata. |
| `POST /keys/{id}/rotate` | Bearer | Issues a new secret and invalidates the old one. Confirm the response shape. |
| `POST /keys/{id}/revoke` or `DELETE /keys/{id}` | Bearer | Deactivates the key. Confirm the success response. |
| `POST /verify` | `X-API-Key` | Queues a B2B scan and deducts a credit atomically. The multipart form sends `file` and `cert_type`. The `202` example contains `task_id`, `status`, `credits_remaining`, and `message`. |
| `GET /tasks/{task_id}` | `X-API-Key` | Checks the status and result of a B2B scan. Confirm the response shape. |

Keep reusable B2B keys out of the public Next.js bundle. The backend also documents a separate `/admin` surface requiring a Firebase admin claim. [B2B API reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#5-b2b-third-party-api-third_partyapiv1) · [Admin API reference](https://github.com/Shench35/CertVerify-Backend/blob/main/README.md#6-admin-panel-admin)

## Confirm before wiring the screens

- Check the target Swagger UI for required fields, HTTP status codes, error bodies, and nullable fields. Confirm the login refresh contract, both history response envelopes, and the polling failure body.
- Confirm the payment return flow, the credit-only scan path, accepted upload types and limits, and the result schema differences above.
- Check backend coverage for frontend settings and support screens. The README's endpoint reference lists `/auth/me` for profile reads and does not specify settings updates or a support API. Keep server data in TanStack Query and place HTTP calls in the corresponding feature's `services.ts`.
