# DateCom -- Technical Product Specification (MVP)

## 1. Overview

DateCom is a **location-based marketplace application** that connects:

-   **Renters (Customers)** --- users who want to find someone to
    accompany them.
-   **Providers (Companions)** --- users who offer companionship
    services.

The platform supports two main interactions:

1.  Renters can browse **nearby providers** and start a chat.
2.  Renters can **create a rental request**, and nearby providers can
    apply and start chatting.

There is **no approval workflow**. Renters only **view applicants and
chat with them**.

------------------------------------------------------------------------

# 2. System Architecture

## Backend Stack

-   **Supabase**
    -   PostgreSQL database
    -   Authentication
    -   Realtime subscriptions
    -   Storage (profile images)
-   **Supabase Edge Functions**
    -   Business logic
    -   Geolocation queries
    -   Request limits
    -   Chat creation logic

## Architecture Diagram

Client (React Native) \| \| REST / RPC v Supabase Edge Functions \| v
Supabase Postgres \| + Auth + Realtime (Chat) + Storage

------------------------------------------------------------------------

# 3. User Roles

During registration, the user must choose their role:

-   **Renter**
-   **Provider**

This determines navigation and available features.

------------------------------------------------------------------------

# 4. Navigation Structure

## 4.1 Renter Navigation

Bottom Navigation Bar:

-   Nearby
-   Your Requests
-   Chat
-   Settings

### Nearby

Shows providers around the renter.

Default radius: **10 km** (user can increase).

Displayed data:

-   Profile photo
-   Name
-   Age
-   Distance
-   Short bio

Actions:

-   View profile
-   Start chat

### Your Requests

Displays requests created by the renter.

Business rule:

Maximum active requests per user: **3**

Actions:

-   Create request
-   Edit request
-   Delete request
-   View applicants

### Chat

Shows all conversations with providers.

Uses **Supabase Realtime**.

### Settings

Users can:

-   Edit profile
-   Upload photos
-   Update location
-   Logout

------------------------------------------------------------------------

## 4.2 Provider Navigation

Bottom Navigation:

-   Nearby Requests
-   Your Schedule
-   Chat
-   Settings

### Nearby Requests

Displays rental requests around the provider.

Default radius: **10 km**.

Displayed data:

-   Request title
-   Time
-   Location
-   Price
-   Description
-   Requirements

Actions:

-   View request
-   Apply
-   Send message

### Your Schedule

Provider availability calendar.

Types of entries:

-   Available
-   Booked

Users can:

-   Create availability
-   Edit availability
-   Delete availability

### Chat

List of conversations with renters.

### Settings

Providers can update:

-   Profile
-   Bio
-   Interests
-   Appearance info
-   Images

------------------------------------------------------------------------

# 5. Registration Flow

The **registration screen should only ask for basic information**.

Additional profile data can be completed later in **Settings**.

### Required fields

-   Name
-   Age
-   Gender
-   Location
-   Role selection

Role selection:

-   I am a **Renter**
-   I am a **Provider**

Users can later add:

-   bio
-   interests
-   profile images
-   physical attributes
-   additional personal info

------------------------------------------------------------------------

# 6. Rental Request System

## Request Structure

Each request contains:

-   id
-   user_id
-   title
-   description
-   latitude
-   longitude
-   time_start
-   time_end
-   price
-   requirements
-   status
-   created_at

Status values:

-   active
-   closed
-   expired

------------------------------------------------------------------------

## Business Rules

Maximum active requests per user:

3

This rule is enforced by **Supabase Edge Functions**.

------------------------------------------------------------------------

# 7. Request Applications

Providers can apply to requests.

Application structure:

-   id
-   request_id
-   provider_id
-   message
-   created_at

After applying:

-   Provider appears in **applicant list**
-   Renter can view profile
-   Renter can start chat

There is **no approve / reject step**.

------------------------------------------------------------------------

# 8. Chat System

Chat is created when:

-   renter messages provider
-   provider applies to request

Chat data model:

Conversations Messages Participants

Uses **Supabase Realtime**.

------------------------------------------------------------------------

# 9. Geolocation System

Locations stored as:

-   latitude
-   longitude

Nearby queries performed using distance calculations.

Example logic:

SELECT \* FROM providers WHERE distance(user_location,
provider_location) \< radius

Default radius:

10 km

------------------------------------------------------------------------

# 10. Database Tables

Core tables:

-   users
-   profiles
-   requests
-   applications
-   conversations
-   messages
-   schedules

## profiles

Fields:

-   id
-   user_id
-   role
-   name
-   age
-   gender
-   bio
-   height
-   weight
-   interests
-   latitude
-   longitude
-   created_at

## requests

-   id
-   user_id
-   title
-   description
-   latitude
-   longitude
-   time_start
-   time_end
-   price
-   requirements
-   status
-   created_at

## applications

-   id
-   request_id
-   provider_id
-   message
-   created_at

## conversations

-   id
-   created_at

## messages

-   id
-   conversation_id
-   sender_id
-   content
-   created_at

## schedules

-   id
-   provider_id
-   start_time
-   end_time
-   status

Schedule status:

-   available
-   booked

------------------------------------------------------------------------

# 11. Supabase Edge Functions

Edge functions handle business logic.

Examples:

### create_request

Logic:

If active requests \>= 3 Reject request

Else Create request

### nearby_providers

Input:

-   latitude
-   longitude
-   radius

Returns nearby providers.

### nearby_requests

Input:

-   latitude
-   longitude
-   radius

Returns nearby rental requests.

### apply_request

Creates application entry and optionally initializes chat.

------------------------------------------------------------------------

# 12. UI Requirements (Strict)

The frontend must use:

**React Native Reusables**

Documentation: https://reactnativereusables.com/docs

This library provides reusable UI primitives similar to shadcn for React
Native.

Mandatory rule:

All primary UI components must be based on React Native Reusables:

-   Button
-   Input
-   Label
-   Card
-   Dialog
-   Sheet
-   Tabs
-   Avatar
-   Menu
-   Select
-   Form controls

If a component does not exist in the library, a custom component may be
created but must follow the same design tokens and conventions.

------------------------------------------------------------------------

# 13. Project Setup

Initialize project with:

npx @react-native-reusables/cli@latest init

Add components with:

npx @react-native-reusables/cli@latest add button

Run setup check:

npx @react-native-reusables/cli@latest doctor

------------------------------------------------------------------------

# 14. Root App Requirements

Root app must include:

-   Auth provider
-   Theme provider
-   SafeAreaProvider
-   NavigationContainer
-   PortalHost (required for dialogs, selects, overlays)
-   Data/query provider if needed

------------------------------------------------------------------------

# 15. Design System Rules

UI must follow a consistent system.

### Spacing

Single spacing scale used across entire app.

### Typography

Single type scale.

### Radius

Consistent corner radius for cards, inputs, buttons.

### Colors

All colors must come from centralized theme tokens.

Hardcoded colors should be avoided.

### Theme

Support:

-   Light mode
-   Dark mode

------------------------------------------------------------------------

# 16. List and Card Requirements

Shared reusable components must exist for:

-   Provider card
-   Request card
-   Applicant card
-   Chat message bubble
-   Skeleton loader
-   Empty state
-   Error state

Duplicate implementations are not allowed.

------------------------------------------------------------------------

# 17. Accessibility

Minimum accessibility requirements:

-   Large touch targets
-   Readable typography
-   Adequate color contrast
-   Accessible labels for icon buttons
-   Screen reader labels

------------------------------------------------------------------------

# 18. MVP Feature Scope

Core features included in MVP:

-   Authentication
-   Role selection
-   Profile management
-   Nearby providers
-   Nearby requests
-   Request creation
-   Request application
-   Chat system
-   Provider schedule management
