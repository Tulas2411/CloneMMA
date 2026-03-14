# Supabase Edge Functions (DateCom MVP)

Implemented functions under `supabase/functions`:

- `create_request`: create a renter request, auto-fill some fields from the current profile, enforce max 3 active requests.
- `list_my_requests`: list the authenticated renter's requests with applicant counts.
- `get_request`: return one owned request for edit/view.
- `update_request`: update an owned renter request.
- `delete_request`: delete an owned renter request.
- `nearby_providers`: return nearby providers within `radius` km (default 10).
- `nearby_requests`: return nearby active requests within `radius` km (default 10).
- `apply_request`: provider applies to a request and attempts to initialize chat.
- `get_profile`: return the authenticated user's merged profile data.
- `update_profile`: authenticated profile upsert/update across `profiles` + `profile_details`, and auto-create a missing `profiles` row from auth metadata when possible.

## Database

Migrations:

- `supabase/migrations/20260310163000_profile_details.sql`
- `supabase/migrations/20260310191500_avatar_storage.sql`
- `supabase/migrations/20260310184500_requests_crud.sql`

The request migration adds:

- `requests`
- `applications`
- `conversations`
- `participants`
- request fields:
  - `location_label`
  - `pricing`
  - `about_self`
  - `strengths`
  - `limits`
  - `notes`
  - `benefits`
- `updated_at` trigger support
- RLS policies for owner CRUD and authenticated visibility of active requests

Apply schema changes before deploying functions:

```bash
supabase db push
```

## Shared helpers

- `_shared/cors.ts`: CORS + JSON response helper.
- `_shared/supabase.ts`: auth token verification + admin Supabase client.
- `_shared/geo.ts`: haversine distance calculation.
- `_shared/profile.ts`: merged profile fetch/normalize helper for edge functions.
- `_shared/request.ts`: renter request validation, active-count checks, applicant counts.

## Deploy

```bash
supabase functions deploy create_request
supabase functions deploy list_my_requests
supabase functions deploy get_request
supabase functions deploy update_request
supabase functions deploy delete_request
supabase functions deploy nearby_providers
supabase functions deploy nearby_requests
supabase functions deploy apply_request
supabase functions deploy get_profile
supabase functions deploy update_profile
```

## Invoke examples

```bash
supabase functions invoke create_request --data '{
  "title": "Tìm bạn đồng hành đi study cafe",
  "description": "Mình muốn một buổi date nhẹ nhàng, yên tĩnh và nhiều ảnh đẹp.",
  "location_label": "Hà Nội",
  "latitude": 21.028,
  "longitude": 105.854,
  "time_start": "2026-03-14T11:00:00.000Z",
  "time_end": "2026-03-14T14:00:00.000Z",
  "price": 500000,
  "pricing": "Có thể tip thêm nếu hợp vibe.",
  "requirements": "Dáng thư sinh, roleplay tốt, skinship nhẹ.",
  "about_self": "Mình thích buổi hẹn nhẹ nhàng và yên tĩnh.",
  "limits": "Không đi địa điểm riêng tư.",
  "notes": "Nếu xa vui lòng chủ động phương tiện di chuyển.",
  "benefits": "Mình hỗ trợ ý tưởng concept và quà nhỏ.",
  "status": "active"
}'
```

```bash
supabase functions invoke list_my_requests --data '{}'
supabase functions invoke get_request --data '{"request_id":"<request-id>"}'
supabase functions invoke update_request --data '{
  "request_id":"<request-id>",
  "title":"Cập nhật yêu cầu",
  "description":"Đổi lại mô tả buổi hẹn.",
  "location_label":"TP.HCM",
  "latitude":10.776,
  "longitude":106.700,
  "time_start":"2026-03-20T09:00:00.000Z",
  "time_end":"2026-03-20T12:00:00.000Z",
  "price":700000,
  "requirements":"Đúng giờ, giao tiếp tốt.",
  "status":"closed"
}'
supabase functions invoke delete_request --data '{"request_id":"<request-id>"}'
supabase functions invoke nearby_providers --data '{"latitude":10.776,"longitude":106.700,"radius":10}'
supabase functions invoke nearby_requests --data '{"latitude":10.776,"longitude":106.700,"radius":10}'
supabase functions invoke apply_request --data '{"request_id":"<request-id>","message":"I am available"}'
supabase functions invoke get_profile --data '{}'
supabase functions invoke update_profile --data '{
  "name": "Alex",
  "phone_number": "0987654321",
  "is_anonymous": true,
  "avatar_path": "<user-id>/avatar-123456.jpg",
  "about_self": "Mình thích những buổi hẹn nhẹ nhàng và đúng giờ.",
  "strengths": "Biết tạo không khí, nói chuyện dễ chịu, đúng giờ.",
  "limits": "Không đi địa điểm riêng tư.",
  "notes": "Cần báo trước 1 tuần nếu book cuối tuần.",
  "benefits": "Có thể hỗ trợ chuẩn bị concept và quà nhỏ.",
  "pricing": "Tùy thời lượng và yêu cầu char."
}'
```
