# AquaTrack: Master Blueprint

AquaTrack is a professional business management suite designed for water distribution agencies.

## Core Pillars

1.  **Smart Daily Entries**: Unified logging of salesman journeys, including sales, expenses, and returns.
2.  **Centralized Ledger**: live-updated `creditBalance` and `gpayBalance` stored directly on customer records for instant access.
3.  **Real-Time Analytics**: High-performance dashboard utilizing aggregated statistics for near-zero loading times.
4.  **Operational Inventory**: Dynamic tracking of "In Warehouse" vs "With Customer" cans.
5.  **Professional Reporting**: Automated monthly report aggregation with PDF invoice generation.

## Technical Stack

-   **Framework**: Next.js 15 (App Router)
-   **UI**: React 19, Tailwind CSS, ShadCN UI
-   **Database**: Firebase Firestore (optimized with atomic summary documents)
-   **Auth**: Firebase Authentication (Role-based: Manager/Salesman)
-   **Deployment**: Firebase App Hosting (Standalone optimized)
-   **Stability**: Sharp-optimized image handling and PWA support.

## Stability & Performance Optimizations

-   **Aggregated State**: Total revenue/expenses are updated atomically during writes, eliminating the need to scan full history on dashboard load.
-   **Batch Processing**: All sales and balance updates occur in Firestore `writeBatch` blocks to ensure data integrity.
-   **Selective Fetching**: Activity feeds and charts only fetch the most recent data required.
-   **Production Ready**: Integrated `sharp` for image processing and `standalone` output for reliable server-side hosting.

---
*Created with care by the AquaTrack Development Team.*# aquatrack
