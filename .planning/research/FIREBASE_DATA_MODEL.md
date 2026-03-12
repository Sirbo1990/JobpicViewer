# Firebase Data Model - essence-prod

## Project Configuration

- **Project ID:** `essence-prod`
- **Auth Domain:** `essence-prod.firebaseapp.com`
- **Storage Bucket:** `essence-prod.firebasestorage.app`
- **Firestore Location:** `europe-west10`
- **Firestore Database:** `(default)`
- **Messaging Sender ID:** `926795830410`
- **App ID:** `1:926795830410:web:89080dc0b5427f72b58973`
- **Measurement ID:** `G-5P3FZ94MMY`
- **Service Account Email:** `firebase-adminsdk-fbsvc@essence-prod.iam.gserviceaccount.com`
- **Service Account Key File:** `01_MySmile_Files/essence-prod-firebase-adminsdk-fbsvc-c2006e1bd7.json`
- **Source Codebase:** `/Users/sun/Documents/04_APPs/01_MySmile`

---

## Firestore Collections

### 1. `users/{uid}` (Top-level Collection)

User profile documents. Created by `beforeUserCreated` trigger (not by client).

| Field                | Type        | Description                                      | Client-writable? |
|----------------------|-------------|--------------------------------------------------|-------------------|
| `email`              | `string`    | User's email (lowercase)                         | No (protected)    |
| `credits`            | `number`    | Current credit balance (starts at 1)             | No (protected)    |
| `status`             | `string`    | `"active"` or `"suspended"`                      | No (protected)    |
| `onboardingCompleted`| `boolean`   | Whether user completed onboarding                | Yes               |
| `createdAt`          | `Timestamp` | Account creation time                            | No                |
| `updatedAt`          | `Timestamp` | Last update time                                 | Yes (auto)        |

**Protected fields (Cloud Functions only):** `credits`, `usage_stats`, `is_active`, `subscription_tier`, `stripe_customer_id`

---

### 2. `users/{uid}/sessions/{sessionId}` (Subcollection)

Photo generation sessions. Session ID = `Date.now().toString()` (timestamp-based).

| Field               | Type        | Description                                              | Client-writable? |
|---------------------|-------------|----------------------------------------------------------|-------------------|
| `id`                | `string`    | Session ID (same as document ID)                         | No                |
| `name`              | `string`    | User-given session name                                  | Yes               |
| `status`            | `string`    | `"pending"` / `"generating"` / `"complete"` / `"error"`  | No (CF only)      |
| `style`             | `string`    | `"professional"` or `"casual"`                           | No                |
| `inputs`            | `map`       | Input configuration (see below)                          | No                |
| `inputs.originalImage` | `string` | Storage download URL for original photo                  | -                 |
| `inputs.outfit`     | `map`       | Outfit selection                                         | -                 |
| `inputs.outfit.type`| `string`    | `"keep_original"` / `"preset"` / `"custom"`              | -                 |
| `inputs.outfit.presetId` | `string?` | Reference to `presets/garments/items/{id}`             | -                 |
| `inputs.outfit.customImage` | `string?` | Storage URL for custom outfit upload                | -                 |
| `inputs.outfit.description` | `string?` | Text description of outfit                          | -                 |
| `inputs.scene`      | `map`       | Scene/background selection                               | -                 |
| `inputs.scene.type` | `string`    | `"preset"` / `"custom"`                                  | -                 |
| `inputs.scene.presetId` | `string?` | Reference to `presets/scenes/items/{id}`               | -                 |
| `inputs.scene.customImage` | `string?` | Storage URL for custom scene upload                  | -                 |
| `inputs.scene.description` | `string?` | Text description of scene                            | -                 |
| `results`           | `array?`    | Array of `{ index: number, imageUrl: string }`           | No (CF only)      |
| `starredIndex`      | `number`    | Index of user's favorite result (-1 = none)              | Yes               |
| `prompt`            | `string?`   | AI prompt used (or null)                                 | No                |
| `is_deleted`        | `boolean`   | Soft-delete flag (default: false)                        | No (CF only)      |
| `is_shared`         | `boolean`   | Whether session is shared publicly                       | Yes               |
| `credits_used`      | `number`    | Credits charged (1 on success, 0 on error/refund)        | No (CF only)      |
| `generation_token`  | `string?`   | Short-lived token for API validation (deleted on complete)| No (CF only)     |
| `token_expires_at`  | `Timestamp?`| Token expiry (10 min from creation, deleted on complete)  | No (CF only)      |
| `error_message`     | `string?`   | Error description (only when status = "error")           | No (CF only)      |
| `completed_at`      | `Timestamp?`| When generation finished (success or error)              | No (CF only)      |
| `created_at`        | `Timestamp` | Session creation time                                    | No                |

**Composite indexes:**
- `is_deleted` ASC + `created_at` DESC
- `status` ASC + `created_at` DESC
- `is_shared` ASC + `created_at` DESC

---

### 3. `users/{uid}/transactions/{transactionId}` (Subcollection)

Credit transaction history. Read-only for clients; all writes via Cloud Functions.

| Field                       | Type        | Description                                        |
|-----------------------------|-------------|----------------------------------------------------|
| `id`                        | `string`    | Transaction ID (same as document ID)               |
| `type`                      | `string`    | `"usage"` / `"purchase"` / `"bonus"`               |
| `amount`                    | `number`    | Credit change (+N for purchase/bonus, -1 for usage) |
| `balanceAfter`              | `number`    | Credit balance after this transaction              |
| `sessionId`                 | `string?`   | Associated session ID (for usage transactions)     |
| `description`               | `string`    | Human-readable description                         |
| `status`                    | `string`    | `"pending"` / `"confirmed"` / `"refunded"`         |
| `planId`                    | `string?`   | `"starter"` / `"plus"` / `"pro"` (purchases only)  |
| `price`                     | `number?`   | Stripe amount_total in cents (purchases only)      |
| `currency`                  | `string?`   | Currency code e.g. `"eur"` (purchases only)        |
| `stripeCheckoutSessionId`   | `string?`   | Stripe checkout session ID (purchases only)        |
| `stripePaymentIntentId`     | `string?`   | Stripe payment intent ID (purchases only)          |
| `created_at`                | `Timestamp` | Transaction creation time                          |

**Composite index:** `type` ASC + `created_at` DESC

**Credit plans:**
- `starter` = 3 credits
- `plus` = 5 credits
- `pro` = 10 credits

---

### 4. `analytics/{eventId}` (Top-level Collection)

Write-only analytics events from clients. No client reads.

| Field        | Type        | Description                          |
|--------------|-------------|--------------------------------------|
| `user_id`    | `string`    | Firebase Auth UID                    |
| `event_type` | `string`    | Event type identifier                |
| `created_at` | `Timestamp` | Event timestamp                      |
| `metadata`   | `map?`      | Additional event data (not indexed)  |

**Composite indexes:**
- `user_id` ASC + `created_at` DESC
- `event_type` ASC + `created_at` DESC

---

### 5. `presets/garments/items/{garmentId}` (Nested under `presets` document)

Garment/outfit presets. Public read, admin-write only.

| Field          | Type        | Description                                   |
|----------------|-------------|-----------------------------------------------|
| `id`           | `string`    | Garment ID                                    |
| `name`         | `string`    | Display name                                  |
| `description`  | `string`    | Description text                              |
| `imageUrl`     | `string`    | Storage URL for garment image                 |
| `gender`       | `string`    | `"men"` or `"women"`                          |
| `order`        | `number`    | Sort order                                    |
| `active`       | `boolean`   | Whether visible to users                      |
| `translations` | `map?`      | Locale-keyed translations (e.g. `{ de: { name, description } }`) |
| `createdAt`    | `Timestamp` | Creation time                                 |
| `updatedAt`    | `Timestamp` | Last update time                              |

### 6. `presets/scenes/categories/{categoryId}`

Scene category groupings. Public read, admin-write only.

| Field           | Type        | Description                         |
|-----------------|-------------|-------------------------------------|
| `id`            | `string`    | Category ID                         |
| `name`          | `string`    | Display name                        |
| `coverImageUrl` | `string`    | Storage URL for category cover      |
| `order`         | `number`    | Sort order                          |
| `active`        | `boolean`   | Whether visible to users            |
| `translations`  | `map?`      | Locale-keyed translations           |

### 7. `presets/scenes/items/{sceneId}`

Individual scene/background presets. Public read, admin-write only.

| Field          | Type        | Description                                   |
|----------------|-------------|-----------------------------------------------|
| `id`           | `string`    | Scene ID                                      |
| `name`         | `string`    | Display name                                  |
| `description`  | `string`    | Description text                              |
| `imageUrl`     | `string`    | Storage URL for scene image                   |
| `categoryId`   | `string`    | Reference to parent category                  |
| `order`        | `number`    | Sort order                                    |
| `active`       | `boolean`   | Whether visible to users                      |
| `translations` | `map?`      | Locale-keyed translations                     |

### 8. `presets/onboarding/items/{stepId}`

Onboarding step presets. Public read, admin-write only.

| Field         | Type      | Description                           |
|---------------|-----------|---------------------------------------|
| `id`          | `string`  | Step ID                               |
| `title`       | `string`  | Step title                            |
| `description` | `string`  | Step description                      |
| `imageUrl`    | `string`  | Storage URL for step illustration     |
| `icon`        | `string`  | Icon identifier                       |
| `order`       | `number`  | Sort order                            |
| `active`      | `boolean` | Whether visible                       |

### 9. `presets/landing/comparison/{itemId}`

Landing page before/after comparison pairs. Public read, admin-write only.

| Field            | Type      | Description                           |
|------------------|-----------|---------------------------------------|
| `id`             | `string`  | Item ID                               |
| `beforeImageUrl` | `string`  | Storage URL for "before" image        |
| `afterImageUrl`  | `string`  | Storage URL for "after" image         |
| `label`          | `string`  | Display label                         |
| `order`          | `number`  | Sort order                            |
| `active`         | `boolean` | Whether visible                       |

### 10. `presets/landing/gallery/{itemId}`

Landing page gallery showcase items. Public read, admin-write only.

| Field         | Type      | Description                           |
|---------------|-----------|---------------------------------------|
| `id`          | `string`  | Item ID                               |
| `title`       | `string`  | Gallery item title                    |
| `description` | `string`  | Gallery item description              |
| `imageUrl`    | `string`  | Storage URL for gallery image         |
| `order`       | `number`  | Sort order                            |
| `active`      | `boolean` | Whether visible                       |
| `translations`| `map?`    | Locale-keyed translations             |

### 11. `presets/landing/howitworks/{stepId}`

Landing page "How It Works" steps. Public read, admin-write only.

| Field         | Type      | Description                           |
|---------------|-----------|---------------------------------------|
| `id`          | `string`  | Step ID                               |
| `title`       | `string`  | Step title                            |
| `imageUrl`    | `string`  | Storage URL for step image            |
| `order`       | `number`  | Sort order                            |
| `active`      | `boolean` | Whether visible                       |
| `translations`| `map?`    | Locale-keyed translations             |

### 12. `shared_images/{shareToken}` (Top-level Collection)

Publicly shareable image links. Defined in security rules but no client code found referencing it yet.

| Field        | Type         | Description                                     |
|--------------|--------------|-------------------------------------------------|
| `user_id`    | `string`     | Owner's Firebase Auth UID                       |
| `is_active`  | `boolean`    | Whether the share link is active                |
| `expires_at` | `Timestamp?` | Optional expiration time (null = never expires) |

---

## Firebase Storage Structure

**Bucket:** `essence-prod.firebasestorage.app`

### User Session Files
```
users/{uid}/sessions/{sessionId}/
  original.jpg          # User's uploaded portrait photo
  outfit.jpg            # Custom outfit upload (optional)
  scene.jpg             # Custom scene/background upload (optional)
  results/
    result_0.png|jpg    # Generated result image #0
    result_1.png|jpg    # Generated result image #1
    result_2.png|jpg    # Generated result image #2
    result_3.png|jpg    # Generated result image #3
    result_4.png|jpg    # Generated result image #4
    result_5.png|jpg    # Generated result image #5
```

- Up to 6 result images generated per session (minimum 4 required for success)
- Result extension is `.png` or `.jpg` depending on Gemini output mime type
- Files use Firebase Storage download tokens for URL access

### Preset Files
```
presets/
  garments/...          # Garment preset images
  scenes/...            # Scene preset images
  landing/...           # Landing page assets (comparisons, gallery, how-it-works)
  onboarding/...        # Onboarding step illustrations
```

- Preset images are publicly readable (no auth required)
- All preset writes are admin-only

### Storage URL Format
```
https://firebasestorage.googleapis.com/v0/b/essence-prod.firebasestorage.app/o/{encodedPath}?alt=media&token={downloadToken}
```

---

## Relationships

```
Firebase Auth User (uid)
  |
  +-- users/{uid}                          # User profile (1:1)
  |     |
  |     +-- sessions/{sessionId}           # Generation sessions (1:many)
  |     |     |
  |     |     +-- inputs.outfit.presetId ---> presets/garments/items/{id}  (optional ref)
  |     |     +-- inputs.scene.presetId  ---> presets/scenes/items/{id}    (optional ref)
  |     |     +-- results[].imageUrl     ---> Storage: users/{uid}/sessions/{id}/results/
  |     |     +-- inputs.originalImage   ---> Storage: users/{uid}/sessions/{id}/original.jpg
  |     |
  |     +-- transactions/{transactionId}   # Credit history (1:many)
  |           +-- sessionId              ---> sessions/{sessionId}  (for usage type)
  |
  +-- analytics/{eventId}                  # Write-only events (user_id field)

presets (document)
  +-- garments/items/{garmentId}           # Outfit presets
  +-- scenes/categories/{categoryId}       # Scene categories
  +-- scenes/items/{sceneId}               # Scene presets
  |     +-- categoryId                   ---> scenes/categories/{id}
  +-- onboarding/items/{stepId}            # Onboarding steps
  +-- landing/comparison/{itemId}          # Before/after pairs
  +-- landing/gallery/{itemId}             # Gallery showcase
  +-- landing/howitworks/{stepId}          # How-it-works steps

shared_images/{shareToken}                 # Public share links (references user_id)
```

---

## Cloud Functions

| Function               | Type                | Description                                   |
|------------------------|---------------------|-----------------------------------------------|
| `onUserCreated`        | `beforeUserCreated` | Creates user profile + welcome bonus (1 credit)|
| `initSession`          | `onCall`            | Creates session, deducts 1 credit, returns token|
| `generatePhotos`       | `onCall`            | Downloads images, calls Gemini AI, uploads results|
| `completeSession`      | `onCall`            | Finalizes session status, confirms or refunds  |
| `deleteSession`        | `onCall`            | Hard deletes session + Storage files           |
| `deleteAccount`        | `onCall`            | Deletes all user data + disables auth          |
| `createCheckoutSession`| `onCall`            | Creates Stripe checkout for credit purchase    |
| `stripeWebhook`        | `onRequest`         | Handles Stripe payment webhooks, adds credits  |
| `checkQuality`         | `onCall`            | Analyzes image quality via Gemini before gen   |

---

## Generation Flow

1. Client calls `initSession` -> deducts 1 credit, creates session (status: `pending`), returns `generationToken`
2. Client uploads original image (+ optional outfit/scene) to Storage
3. Client calls `generatePhotos` with sessionId + token -> status becomes `generating`
4. Cloud Function downloads images from Storage, calls Gemini API, generates 6 images in parallel
5. Results uploaded to Storage at `users/{uid}/sessions/{sessionId}/results/result_N.ext`
6. Session updated to status `complete` with result URLs, token deleted
7. On failure: credit refunded, session status set to `error`, transaction marked `refunded`

---

## Security Rules Summary

- **Default:** All access denied
- **Users:** Can read/update own profile (except protected fields like credits)
- **Sessions:** Can read own sessions; can only update `name`, `starredIndex`, `is_shared`
- **Transactions:** Read-only for owner; all writes via Cloud Functions
- **Analytics:** Authenticated users can create events (write-only)
- **Presets:** Public read for all preset collections; admin-write only
- **Shared Images:** Public read if `is_active == true` and not expired; owner can toggle `is_active`
- **Storage:** User session files read/write by owner only; presets publicly readable
